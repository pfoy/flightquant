"""Offline compiler for the reviewed Q4 2024 to Q3 2026 SEC edition."""
import hashlib
import html
import json
from pathlib import Path
import re
import sys

CIKS = {"AAL": 6201, "DAL": 27904, "UAL": 100517, "LUV": 92380}
ENDS = ["2024-09-30", "2024-12-31", "2025-03-31", "2025-06-30",
        "2025-09-30", "2025-12-31", "2026-03-31", "2026-06-30", "2026-09-30"]
REVIEW = "2026-12-14"


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def capacity(document, ticker, end):
    """Match operating statistics in millions, excluding ESG and change columns."""
    rows = []
    for row in re.findall(r"<tr[ >].*?</tr>", document, re.S | re.I):
        if not re.search("seat miles|ASMs", row, re.I):
            continue
        text = " ".join(html.unescape(re.sub("<[^>]+>", " ", row)).split())
        if re.match(r"Available seat miles.*?\(.*?millions\)", text, re.I) or (
            ticker == "UAL" and re.match(r"ASMs \(millions\) \d", text)):
            values = re.findall(r"\b\d{2,3},\d{3}\b", text)
            if values:
                rows.append([int(n.replace(",", "")) for n in values])
    split = end[5:7] in ("06", "09")
    require(len(rows) == (2 if split and ticker in ("LUV", "UAL") else 1)
            and all(len(r) >= 2 for r in rows), (ticker, end, rows))
    first = rows[0][0]
    ytd = rows[-1][0] if len(rows) == 2 else rows[0][2] if split else first
    return (None if end.endswith("12-31") else first), ytd


def december_releases(recent, ticker, cik):
    """Match directly reported December quarters to SEC results filings."""
    evidence = json.loads(Path(__file__).with_name("issuer_december.json").read_text())
    require(evidence["checked"] <= REVIEW, "Check December release dates")
    output = {}
    for entry in evidence["releases"]:
        if entry["ticker"] != ticker:
            continue
        end, accession = entry["end"], entry["accession"]
        require(entry["cik"] == cik and end not in output and
                recent["accessionNumber"].count(accession) == 1, (ticker, end, accession))
        idx = recent["accessionNumber"].index(accession)
        require(recent["form"][idx] == "8-K" and
                "2.02" in recent["items"][idx].split(",") and
                recent["filingDate"][idx] == entry["filed"] and
                end < entry["filed"] <= evidence["checked"], "Review 8-K " + accession)
        output[end] = dict(entry, checked=evidence["checked"])
    require(sorted(output) == ["2024-12-31", "2025-12-31"], ticker+" missing Q4 release")
    return output


def compile_issuer(folder, ticker, cik):
    facts = json.loads((folder / f"{ticker}.json").read_text())
    sub = json.loads((folder / f"{ticker}.sub.json").read_text())
    require(int(facts["cik"]) == int(sub["cik"]) == cik and ticker in sub["tickers"], ticker)
    recent = sub["filings"]["recent"]
    filings = {}
    observations = {}
    for i, form in enumerate(recent["form"]):
        end = recent["reportDate"][i]
        filed = recent["filingDate"][i]
        if end not in ENDS or filed > REVIEW or form not in ("10-K", "10-Q", "10-K/A", "10-Q/A"):
            continue
        accession = recent["accessionNumber"][i]
        name = recent["primaryDocument"][i]
        url = f"https://www.sec.gov/Archives/edgar/data/{cik}/{accession.replace('-', '')}/{name}"
        amendment = form.endswith("/A")
        filename = ticker + end + ("a" if amendment else "") + ".htm"
        raw = (folder / filename).read_bytes()
        body = raw.decode()
        require(name == ticker.lower()+"-"+end.replace("-", "")+".htm" and
                ticker.lower()+"-"+end.replace("-", "") in body.lower(), filename)
        filing = dict(end=end, filed=filed, accession=accession, form=form, url=url, sha256=hashlib.sha256(raw).hexdigest())
        filings[accession] = filing
        if amendment:
            require(accession == "0000092380-26-000006" and "correct the hyperlink for Exhibit 3.2" in body,
                    "Review amendment " + accession)
            filing["note"] = "Exhibit 3.2 link correction only"
            continue
        require(end not in observations and form == ("10-K" if end.endswith("12-31") else "10-Q"), end)
        quarter, cumulative = capacity(body, ticker, end)
        observations[end] = dict(accession=accession, quarterASM=quarter, cumulativeASM=cumulative)
    require(sorted(observations) == ENDS, ticker+" missing filings")
    tags = dict(revenue="RevenueFromContractWithCustomerExcludingAssessedTax",
                income="OperatingIncomeLoss",
                expense="OperatingCostsAndExpenses" if ticker == "LUV" else "CostsAndExpenses")
    versions = {}
    for key, tag in tags.items():
        for fact in facts["facts"]["us-gaap"][tag]["units"]["USD"]:
            acc = fact["accn"]
            if acc not in filings or fact["end"] not in observations:
                continue
            require(fact["filed"] == filings[acc]["filed"] and fact["form"] == filings[acc]["form"]
                    and fact["val"] % 1000000 == 0, (tag, fact))
            period = fact["start"] + "/" + fact["end"]
            row = versions.setdefault(period, {}).setdefault(acc, {})
            value = fact["val"] // 1000000
            require(row.get(key, value) == value, fact)
            row[key] = value
    for period, editions in versions.items():
        original = observations[period.split("/")[1]]["accession"]
        require(original in editions and set(editions[original]) == set(tags)
                and all(v == editions[original] for v in editions.values()),
                ("Review different or missing comparative", ticker, period, editions))
    return dict(ticker=ticker, cik=cik, name=facts["entityName"], tags=tags,
                filings=filings, observations=observations, versions=versions,
                december=december_releases(recent, ticker, cik))


if __name__ == "__main__":
    issuers = [compile_issuer(Path(sys.argv[1]), t, c) for t, c in CIKS.items()]
    print(json.dumps(dict(reviewed=REVIEW, issuers=issuers), indent=2, sort_keys=True))
