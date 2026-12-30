#!/usr/bin/env python3
"""
Sync official U.S. Aviation Safety & Forecast feeds:
  1. Recent U.S. NTSB Aviation Accident/Incident investigations via official NTSB CAROL API (data.ntsb.gov)
  2. Recent FAA Airworthiness Directives (ADs) via official Federal Register API (federalregister.gov)
  3. Live NOAA Aviation Weather Center TAFs for the Top 100 U.S. airports (aviationweather.gov)

Outputs:
  - src/data/safety.json & public/api/v1/safety.json
  - src/data/tafs.json & public/api/v1/tafs.json
"""

import datetime
import json
import pathlib
import urllib.parse
import urllib.request


def clean(s: str) -> str:
    return " ".join((s or "").replace("\u2014", " - ").replace("\u2013", "-").strip().split())


def fetch_ntsb_investigations(limit: int = 120) -> list[dict]:
    # Query recent U.S. aviation investigations from official NTSB CAROL API
    payload = {
        "ResultSetSize": 250,
        "ResultSetOffset": 0,
        "QueryGroups": [
            {
                "QueryRules": [
                    {
                        "RuleType": "Simple",
                        "Values": ["2026-09-01"],
                        "Columns": ["Event.EventDate"],
                        "Operator": "is on or after",
                        "overrideColumn": "",
                    },
                    {
                        "RuleType": "Simple",
                        "Values": ["Aviation"],
                        "Columns": ["Event.Mode"],
                        "Operator": "is",
                        "overrideColumn": "",
                    },
                ],
                "AndOr": "and",
                "inhibitSearch": False,
            }
        ],
        "AndOr": "and",
        "TargetCollection": "cases",
        "SessionId": 424242,
    }
    req = urllib.request.Request(
        "https://data.ntsb.gov/carol-main-public/api/Query/Main",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "FlightQuant/1.0 (+https://flightquant.com)",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    out = []
    for r in data.get("Results", []):
        f = {x["FieldName"]: x.get("Values", []) for x in r.get("Fields", [])}

        def first(key: str) -> str:
            vals = f.get(key) or []
            return clean(str(vals[0])) if vals else ""

        country = first("Country")
        if country and country.lower() not in ("united states", "usa", "us"):
            continue
        mkey = first("Mkey")
        ev_date = first("EventDate")[:10]
        out.append(
            {
                "ntsbNo": first("NtsbNo"),
                "mkey": mkey,
                "eventDate": ev_date,
                "eventType": first("EventType") or "Accident",
                "city": first("City"),
                "state": first("State"),
                "make": first("Make"),
                "model": first("Model"),
                "nNumber": first("NNumber"),
                "highestInjury": first("HighestInjuryLevel") or "None",
                "fatalCount": int(first("FatalInjuryCount")) if first("FatalInjuryCount").isdigit() else 0,
                "status": first("CompletionStatus") or "In Work",
                "farPart": first("FAR") or first("AirCraftCategory"),
                "reportUrl": f"https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/{mkey}/pdf"
                if mkey
                else "https://data.ntsb.gov/carol-main-public/basic-search",
            }
        )
    # Sort newest first and cap at limit
    out.sort(key=lambda x: (x["eventDate"], x["ntsbNo"]), reverse=True)
    return out[:limit]


def fetch_faa_ads(limit: int = 80) -> list[dict]:
    params = urllib.parse.urlencode(
        {
            "conditions[agencies][]": "federal-aviation-administration",
            "conditions[term]": '"Airworthiness Directives"',
            "per_page": str(limit),
            "order": "newest",
        }
    )
    url = f"https://www.federalregister.gov/api/v1/documents.json?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "FlightQuant/1.0 (+https://flightquant.com)"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    ads = []
    for doc in data.get("results", []):
        title = clean(doc.get("title", ""))
        if "airworthiness directive" not in title.lower():
            continue
        abstract = clean(doc.get("abstract") or "")
        ads.append(
            {
                "documentNumber": clean(doc.get("document_number", "")),
                "publicationDate": clean(doc.get("publication_date", "")),
                "type": clean(doc.get("type", "Rule")),
                "title": title,
                "abstract": abstract[:320] + ("..." if len(abstract) > 320 else ""),
                "htmlUrl": doc.get("html_url", ""),
                "pdfUrl": doc.get("pdf_url", ""),
            }
        )
    return ads


def fetch_tafs_for_top100(repo: pathlib.Path) -> dict:
    top100 = json.loads((repo / "src" / "data" / "airports-top100.json").read_text(encoding="utf-8"))
    icaos = [a["icao"] for a in top100["airports"]]
    tafs: dict[str, dict] = {}
    for i in range(0, len(icaos), 50):
        chunk = icaos[i : i + 50]
        url = f"https://aviationweather.gov/api/data/taf?ids={','.join(chunk)}&format=json"
        req = urllib.request.Request(url, headers={"User-Agent": "FlightQuant/1.0 (+https://flightquant.com)"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            items = json.loads(resp.read().decode("utf-8"))
        for it in items:
            icao = it.get("icaoId")
            if icao and icao not in tafs:
                tafs[icao] = {
                    "icao": icao,
                    "issueTime": it.get("issueTime", ""),
                    "rawTaf": clean(it.get("rawTAF", "")),
                }
    return tafs


def main() -> int:
    repo = pathlib.Path(__file__).resolve().parent.parent
    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    print("Fetching recent U.S. NTSB aviation investigations from data.ntsb.gov...")
    ntsb = fetch_ntsb_investigations(100)
    print(f"Fetched {len(ntsb)} U.S. NTSB investigations")

    print("Fetching recent FAA Airworthiness Directives from federalregister.gov...")
    ads = fetch_faa_ads(80)
    print(f"Fetched {len(ads)} FAA Airworthiness Directives")

    safety_payload = {
        "schemaVersion": "1.0",
        "dataset": "U.S. NTSB Aviation Investigations & FAA Airworthiness Directives",
        "syncedAt": now_iso,
        "ntsbSource": "National Transportation Safety Board CAROL API (data.ntsb.gov)",
        "faaAdSource": "Federal Register API - Federal Aviation Administration (federalregister.gov)",
        "ntsbCount": len(ntsb),
        "ntsbFatalEvents": sum(1 for x in ntsb if x["fatalCount"] > 0),
        "faaAdCount": len(ads),
        "ntsbInvestigations": ntsb,
        "faaAirworthinessDirectives": ads,
    }
    safety_json = json.dumps(safety_payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in safety_json, "Em dash detected in safety.json"
    (repo / "src" / "data" / "safety.json").write_text(safety_json + "\n", encoding="utf-8")
    api_safety = repo / "public" / "api" / "v1" / "safety.json"
    api_safety.parent.mkdir(parents=True, exist_ok=True)
    api_safety.write_text(safety_json + "\n", encoding="utf-8")

    print("Fetching live NOAA AWC TAFs for Top 100 U.S. airports...")
    tafs = fetch_tafs_for_top100(repo)
    taf_payload = {
        "schemaVersion": "1.0",
        "source": "NOAA Aviation Weather Center TAF API (aviationweather.gov)",
        "syncedAt": now_iso,
        "count": len(tafs),
        "tafs": tafs,
    }
    taf_json = json.dumps(taf_payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in taf_json, "Em dash detected in tafs.json"
    (repo / "src" / "data" / "tafs.json").write_text(taf_json + "\n", encoding="utf-8")
    (repo / "public" / "api" / "v1" / "tafs.json").write_text(taf_json + "\n", encoding="utf-8")

    print(
        f"Wrote safety.json ({len(ntsb)} NTSB + {len(ads)} FAA ADs) & tafs.json ({len(tafs)} live TAFs)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
