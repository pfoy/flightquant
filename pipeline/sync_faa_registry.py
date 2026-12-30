#!/usr/bin/env python3
"""
Sync official FAA Aircraft Registration Master Database (ReleasableAircraft.zip).
Filters active (Status V) U.S. commercial & heavy turbine aircraft (Weight Class 3: 20,000+ lbs
and Turbo-fan/Turbo-jet/Turbo-prop airliners & business jets) for instant client-side N-number lookup.

Source: https://registry.faa.gov/database/ReleasableAircraft.zip
Outputs:
  - public/api/v1/tail-lookup.json (full searchable index of active commercial & heavy turbine N-numbers)
  - src/data/tail-lookup-summary.json (summary stats + top featured commercial/airline aircraft sample for SSR)
"""

import csv
import datetime
import io
import json
import pathlib
import tempfile
import urllib.request
import zipfile

FAA_ZIP_URL = "https://registry.faa.gov/database/ReleasableAircraft.zip"

ENGINE_TYPE_MAP = {
    "0": "None",
    "1": "Reciprocating",
    "2": "Turbo-prop",
    "3": "Turbo-shaft",
    "4": "Turbo-jet",
    "5": "Turbo-fan",
    "6": "Ramjet",
    "7": "2-Cycle",
    "8": "4-Cycle",
    "9": "Unknown",
    "10": "Electric",
    "11": "Rotary",
}


def clean(s: str) -> str:
    return " ".join((s or "").replace("\u2014", "-").strip().split())


def main() -> int:
    repo = pathlib.Path(__file__).resolve().parent.parent
    print(f"Downloading official FAA Registry ZIP from {FAA_ZIP_URL} ...")
    req = urllib.request.Request(
        FAA_ZIP_URL,
        headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        },
    )

    with tempfile.NamedTemporaryFile(suffix=".zip", delete=True) as tmp:
        with urllib.request.urlopen(req, timeout=120) as resp:
            while True:
                chunk = resp.read(1024 * 512)
                if not chunk:
                    break
                tmp.write(chunk)
        tmp.flush()
        print("Downloaded FAA Registry ZIP. Extracting ACFTREF, ENGINE, and MASTER...")

        with zipfile.ZipFile(tmp.name, "r") as zf:
            # 1. Parse ACFTREF.txt
            acftref: dict[str, dict] = {}
            with zf.open("ACFTREF.txt") as f:
                reader = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="ignore"))
                for row in reader:
                    code = clean(row.get("CODE", ""))
                    if not code:
                        continue
                    acftref[code] = {
                        "mfr": clean(row.get("MFR", "")),
                        "model": clean(row.get("MODEL", "")),
                        "weightClass": clean(row.get("AC-WEIGHT", "")),
                        "seats": clean(row.get("NO-SEATS", "")),
                        "engines": clean(row.get("NO-ENG", "")),
                    }

            # 2. Parse ENGINE.txt
            engref: dict[str, str] = {}
            with zf.open("ENGINE.txt") as f:
                reader = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="ignore"))
                for row in reader:
                    code = clean(row.get("CODE", ""))
                    if not code:
                        continue
                    mfr = clean(row.get("MFR", ""))
                    mdl = clean(row.get("MODEL", ""))
                    engref[code] = f"{mfr} {mdl}".strip()

            # 3. Parse MASTER.txt
            total_active = 0
            records: list[dict] = []
            mfr_counts: dict[str, int] = {}
            owner_counts: dict[str, int] = {}

            with zf.open("MASTER.txt") as f:
                reader = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="ignore"))
                for row in reader:
                    status = clean(row.get("STATUS CODE", ""))
                    if status != "V":
                        continue
                    total_active += 1

                    eng_type_code = clean(row.get("TYPE ENGINE", ""))
                    # Focus on turbine aircraft: 2=Turbo-prop, 4=Turbo-jet, 5=Turbo-fan
                    if eng_type_code not in ("2", "4", "5"):
                        continue

                    mfr_mdl_code = clean(row.get("MFR MDL CODE", ""))
                    ac = acftref.get(mfr_mdl_code, {})
                    wt_class = ac.get("weightClass", "")
                    seats_str = ac.get("seats", "")
                    seats = int(seats_str) if seats_str.isdigit() else 0

                    # Keep heavy/commercial turbine aircraft (Class 3 = 20,000+ lbs, or >= 19 seats, or Turbo-fan jets)
                    if wt_class != "CLASS 3" and seats < 19 and eng_type_code != "5":
                        continue

                    n_num = "N" + clean(row.get("N-NUMBER", ""))
                    mfr = ac.get("mfr", "UNKNOWN")
                    model = ac.get("model", "UNKNOWN")
                    eng_code = clean(row.get("ENG MFR MDL", ""))
                    eng_model = engref.get(eng_code, "")
                    eng_type = ENGINE_TYPE_MAP.get(eng_type_code, "Turbine")
                    year_str = clean(row.get("YEAR MFR", ""))
                    year = int(year_str) if year_str.isdigit() else None
                    owner = clean(row.get("NAME", ""))
                    city = clean(row.get("CITY", ""))
                    state = clean(row.get("STATE", ""))
                    mode_s = clean(row.get("MODE S CODE HEX", ""))

                    mfr_counts[mfr] = mfr_counts.get(mfr, 0) + 1
                    if owner:
                        owner_counts[owner] = owner_counts.get(owner, 0) + 1

                    # Compact keys for fast browser search on /tail-lookup/
                    records.append(
                        {
                            "n": n_num,
                            "m": mfr,
                            "d": model,
                            "e": eng_type,
                            "em": eng_model,
                            "y": year,
                            "s": seats if seats > 0 else None,
                            "o": owner,
                            "c": city,
                            "st": state,
                            "hex": mode_s,
                        }
                    )

    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    top_mfrs = sorted(mfr_counts.items(), key=lambda kv: kv[1], reverse=True)[:15]
    top_owners = sorted(owner_counts.items(), key=lambda kv: kv[1], reverse=True)[:20]

    # Pick 30 representative commercial airline aircraft for SSR preview table
    major_airlines = ("DELTA AIR LINES", "UNITED AIRLINES", "AMERICAN AIRLINES", "SOUTHWEST AIRLINES", "ALASKA AIRLINES", "JETBLUE AIRWAYS", "FEDEX", "UNITED PARCEL SERVICE")
    featured = []
    seen_owner = {}
    for r in records:
        own_u = r["o"].upper()
        for ma in major_airlines:
            if ma in own_u and seen_owner.get(ma, 0) < 4 and r["y"] and r["y"] >= 2015:
                featured.append(r)
                seen_owner[ma] = seen_owner.get(ma, 0) + 1
                break
        if len(featured) >= 32:
            break

    api_payload = {
        "schemaVersion": "1.0",
        "dataset": "FAA U.S. Commercial & Heavy Turbine Aircraft Registration Index",
        "source": "Federal Aviation Administration Aircraft Registry (registry.faa.gov)",
        "sourceUrl": FAA_ZIP_URL,
        "syncedAt": now_iso,
        "totalActiveUsRegistry": total_active,
        "indexedTurbineCount": len(records),
        "fieldKey": {
            "n": "N-Number",
            "m": "Manufacturer",
            "d": "Model",
            "e": "Engine Type",
            "em": "Engine Model",
            "y": "Year Built",
            "s": "Certified Seats",
            "o": "Registered Owner",
            "c": "City",
            "st": "State",
            "hex": "ICAO Mode-S Hex",
        },
        "aircraft": records,
    }

    summary_payload = {
        "schemaVersion": "1.0",
        "source": "Federal Aviation Administration Aircraft Registry (registry.faa.gov)",
        "sourceUrl": FAA_ZIP_URL,
        "syncedAt": now_iso,
        "totalActiveUsRegistry": total_active,
        "indexedTurbineCount": len(records),
        "topManufacturers": [{"name": k, "count": v} for k, v in top_mfrs],
        "topRegisteredOwners": [{"name": k, "count": v} for k, v in top_owners],
        "featuredAircraft": featured,
    }

    api_out = repo / "public" / "api" / "v1" / "tail-lookup.json"
    api_out.parent.mkdir(parents=True, exist_ok=True)
    api_json = json.dumps(api_payload, separators=(",", ":"), ensure_ascii=False)
    assert "\u2014" not in api_json, "Em dash detected in tail-lookup.json"
    api_out.write_text(api_json + "\n", encoding="utf-8")

    sum_out = repo / "src" / "data" / "tail-lookup-summary.json"
    sum_json = json.dumps(summary_payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in sum_json, "Em dash detected in tail-lookup-summary.json"
    sum_out.write_text(sum_json + "\n", encoding="utf-8")

    mb = api_out.stat().st_size / (1024 * 1024)
    print(
        f"Synced FAA Registry: {total_active:,} total active U.S. aircraft -> "
        f"{len(records):,} commercial & heavy turbine aircraft indexed ({mb:.2f} MB) -> {api_out.relative_to(repo)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
