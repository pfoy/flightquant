#!/usr/bin/env python3
"""
Sync official U.S. CBP Global Entry Enrollment Centers and Enrollment on Arrival (EoA) locations.
Primary sources:
  - CBP Enrollment Centers directory: https://www.cbp.gov/travel/trusted-traveler-programs/global-entry/enrollment-centers
  - CBP Enrollment on Arrival directory: https://www.cbp.gov/travel/trusted-traveler-programs/global-entry/enrollment-arrival
Outputs:
  - src/data/global-entry-centers.json
  - public/api/v1/global-entry-centers.json
"""

import concurrent.futures
import datetime
import html as html_lib
import json
import pathlib
import re
import urllib.request

BASE_URL = "https://www.cbp.gov"
EC_INDEX_URL = f"{BASE_URL}/travel/trusted-traveler-programs/global-entry/enrollment-centers"
EOA_URL = f"{BASE_URL}/travel/trusted-traveler-programs/global-entry/enrollment-arrival"

STATE_SLUG_TO_ABBR = {
    "alabama": ("AL", "Alabama"),
    "alaska": ("AK", "Alaska"),
    "arizona": ("AZ", "Arizona"),
    "arkansas": ("AR", "Arkansas"),
    "california": ("CA", "California"),
    "colorado": ("CO", "Colorado"),
    "connecticut": ("CT", "Connecticut"),
    "delaware": ("DE", "Delaware"),
    "district-columbia": ("DC", "District of Columbia"),
    "florida": ("FL", "Florida"),
    "georgia": ("GA", "Georgia"),
    "guam": ("GU", "Guam"),
    "hawaii": ("HI", "Hawaii"),
    "idaho": ("ID", "Idaho"),
    "illinois": ("IL", "Illinois"),
    "indiana": ("IN", "Indiana"),
    "iowa": ("IA", "Iowa"),
    "kansas": ("KS", "Kansas"),
    "kentucky": ("KY", "Kentucky"),
    "louisiana": ("LA", "Louisiana"),
    "maine": ("ME", "Maine"),
    "maryland": ("MD", "Maryland"),
    "massachusetts": ("MA", "Massachusetts"),
    "michigan": ("MI", "Michigan"),
    "minnesota": ("MN", "Minnesota"),
    "mississippi": ("MS", "Mississippi"),
    "missouri": ("MO", "Missouri"),
    "montana": ("MT", "Montana"),
    "nebraska": ("NE", "Nebraska"),
    "nevada": ("NV", "Nevada"),
    "new-hampshire": ("NH", "New Hampshire"),
    "new-jersey": ("NJ", "New Jersey"),
    "new-mexico": ("NM", "New Mexico"),
    "new-york": ("NY", "New York"),
    "north-carolina": ("NC", "North Carolina"),
    "north-dakota": ("ND", "North Dakota"),
    "ohio": ("OH", "Ohio"),
    "oklahoma": ("OK", "Oklahoma"),
    "oregon": ("OR", "Oregon"),
    "pennsylvania": ("PA", "Pennsylvania"),
    "puerto-rico": ("PR", "Puerto Rico"),
    "rhode-island": ("RI", "Rhode Island"),
    "south-carolina": ("SC", "South Carolina"),
    "south-dakota": ("SD", "South Dakota"),
    "tennessee": ("TN", "Tennessee"),
    "texas": ("TX", "Texas"),
    "utah": ("UT", "Utah"),
    "vermont": ("VT", "Vermont"),
    "virgin-islands": ("VI", "U.S. Virgin Islands"),
    "virginia": ("VA", "Virginia"),
    "washington": ("WA", "Washington"),
    "west-virginia": ("WV", "West Virginia"),
    "wisconsin": ("WI", "Wisconsin"),
    "wyoming": ("WY", "Wyoming"),
}


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "FlightQuant/1.0 (+https://flightquant.com)"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def clean_cell(raw_html: str) -> str:
    s = re.sub(r"<br\s*/?>", " | ", raw_html, flags=re.I)
    s = re.sub(r"</p>\s*<p[^>]*>", " | ", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html_lib.unescape(s)
    # Replace em dashes and en dashes with standard ASCII hyphen
    s = s.replace("\u2014", " - ").replace("\u2013", "-").replace("\u00a0", " ")
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"(?:\s*\|\s*)+", " | ", s).strip(" |")
    return s


def extract_iata(name: str) -> str | None:
    m = re.search(r"\(([A-Z]{3})\)", name)
    if m:
        return m.group(1)
    return None


def parse_tables(page_html: str) -> list[dict]:
    body = page_html[page_html.find("<body"):] if "<body" in page_html else page_html
    tables = re.findall(r"<table[^>]*>(.*?)</table>", body, flags=re.S | re.I)
    records = []
    for tbl in tables:
        th_m = re.search(r"<th[^>]*>(.*?)</th>", tbl, flags=re.S | re.I)
        if not th_m:
            continue
        title = clean_cell(th_m.group(1))
        if not title or len(title) < 3:
            continue
        rows = re.findall(r"<tr[^>]*>(.*?)</tr>", tbl, flags=re.S | re.I)
        fields: dict[str, str] = {}
        for r in rows:
            cells = re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", r, flags=re.S | re.I)
            if len(cells) >= 2:
                k = clean_cell(cells[0]).rstrip(":").lower()
                v = clean_cell(cells[1])
                if k and v:
                    fields[k] = v
        if fields:
            records.append({"title": title, "fields": fields})
    return records


def parse_eoa() -> dict[str, dict]:
    eoa_html = fetch_text(EOA_URL)
    tables = parse_tables(eoa_html)
    eoa_by_iata: dict[str, dict] = {}
    for rec in tables:
        iata = extract_iata(rec["title"])
        if not iata:
            continue
        f = rec["fields"]
        loc = f.get("location", f.get("address", ""))
        hrs = f.get("hours of operation", f.get("hours", ""))
        eoa_by_iata[iata] = {
            "airportName": rec["title"],
            "iata": iata,
            "location": loc,
            "hours": hrs,
        }
    return eoa_by_iata


def fetch_state_centers(slug: str) -> list[dict]:
    if slug not in STATE_SLUG_TO_ABBR:
        return []
    abbr, state_name = STATE_SLUG_TO_ABBR[slug]
    url = f"{EC_INDEX_URL}/{slug}"
    try:
        page_html = fetch_text(url)
    except Exception as exc:
        print(f"  WARN: failed to fetch {url}: {exc}")
        return []
    tables = parse_tables(page_html)
    out = []
    for rec in tables:
        f = rec["fields"]
        address = f.get("address", f.get("location", ""))
        hours = f.get("hours of operation", f.get("hours", "By appointment only"))
        phone = f.get("contact information", f.get("phone", ""))
        if not address and not hours:
            continue
        name = rec["title"]
        iata = extract_iata(name)
        is_airport = bool(iata) or "airport" in name.lower() or "terminal" in address.lower()
        out.append(
            {
                "name": name,
                "iata": iata,
                "state": abbr,
                "stateName": state_name,
                "isAirport": is_airport,
                "address": address,
                "hours": hours,
                "phone": phone,
                "sourceUrl": url,
            }
        )
    return out


def main() -> int:
    repo = pathlib.Path(__file__).resolve().parent.parent
    print("Fetching CBP Global Entry Enrollment Centers index...")
    index_html = fetch_text(EC_INDEX_URL)
    slugs = sorted(
        set(
            re.findall(
                r'href="/travel/trusted-traveler-programs/global-entry/enrollment-centers/([a-z-]+)"',
                index_html,
            )
        )
    )
    us_slugs = [s for s in slugs if s in STATE_SLUG_TO_ABBR]
    print(f"Found {len(us_slugs)} U.S. state/territory pages on cbp.gov")

    print("Fetching CBP Enrollment on Arrival (EoA) locations...")
    eoa_by_iata = parse_eoa()
    print(f"Parsed {len(eoa_by_iata)} Enrollment on Arrival (EoA) airports")

    all_centers: list[dict] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        for batch in ex.map(fetch_state_centers, us_slugs):
            all_centers.extend(batch)

    # Deduplicate by (state, name) and attach EoA status
    seen = set()
    deduped = []
    for c in sorted(all_centers, key=lambda x: (x["state"], x["name"])):
        key = (c["state"], c["name"].lower())
        if key in seen:
            continue
        seen.add(key)
        eoa = eoa_by_iata.get(c["iata"]) if c["iata"] else None
        c["enrollmentOnArrival"] = bool(eoa)
        c["eoaHours"] = eoa["hours"] if eoa else None
        c["eoaLocation"] = eoa["location"] if eoa else None
        deduped.append(c)

    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    payload = {
        "schemaVersion": "1.0",
        "dataset": "U.S. CBP Global Entry Enrollment Centers & Enrollment on Arrival",
        "source": "U.S. Customs and Border Protection (cbp.gov)",
        "sourceUrl": EC_INDEX_URL,
        "eoaSourceUrl": EOA_URL,
        "syncedAt": now_iso,
        "centerCount": len(deduped),
        "stateCount": len({c["state"] for c in deduped}),
        "airportCenterCount": sum(1 for c in deduped if c["isAirport"]),
        "eoaTotalAirportsCount": len(eoa_by_iata),
        "eoaMatchedCentersCount": sum(1 for c in deduped if c["enrollmentOnArrival"]),
        "centers": deduped,
        "eoaAirports": sorted(eoa_by_iata.values(), key=lambda x: x["iata"]),
    }

    serialized = json.dumps(payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in serialized, "Em dash detected in global-entry-centers payload"

    src_out = repo / "src" / "data" / "global-entry-centers.json"
    api_out = repo / "public" / "api" / "v1" / "global-entry-centers.json"
    api_out.parent.mkdir(parents=True, exist_ok=True)
    src_out.write_text(serialized + "\n", encoding="utf-8")
    api_out.write_text(serialized + "\n", encoding="utf-8")

    print(
        f"Wrote {len(deduped)} U.S. Global Entry centers across {payload['stateCount']} states/territories "
        f"({payload['eoaTotalAirportsCount']} total EoA airports) -> {src_out.relative_to(repo)} & {api_out.relative_to(repo)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
