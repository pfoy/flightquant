#!/usr/bin/env python3
"""
Sync the Top 100 U.S. Commercial Airports by FAA annual enplanement ranking:
  - Joins official FAA NASR identifiers (src/data/airportCodes.json)
  - Pulls live NOAA Aviation Weather Center METARs (aviationweather.gov/api/data/metar)
  - Joins DOT BTS 12-month on-time performance (src/data/ontime.json, 30 core hubs)
  - Joins CBP Global Entry Enrollment Center & EoA status (src/data/global-entry-centers.json)
  - Attaches FAA hub tier, dominant hub/focus carriers, TSA PreCheck, and CLEAR flags.

Outputs:
  - src/data/metars.json (upgraded from 15 hubs -> 100 hubs, backward-compatible schema)
  - src/data/airports-top100.json
  - public/api/v1/airports-top100.json
"""

import datetime
import json
import pathlib
import urllib.request

# Top 100 U.S. commercial airports ordered by FAA CY enplanement rankings
# Format: (rank, iata, faa_hub_tier, annual_enplanements_m, dominant_carriers, has_clear)
TOP_100_US_AIRPORTS = [
    (1, "ATL", "Large Hub", 50.9, ["Delta Air Lines (Fortress Hub)", "Southwest Airlines", "Frontier Airlines"], True),
    (2, "DFW", "Large Hub", 39.2, ["American Airlines (Mega Hub)", "Frontier Airlines"], True),
    (3, "DEN", "Large Hub", 37.9, ["United Airlines (Hub)", "Southwest Airlines", "Frontier Airlines"], True),
    (4, "LAX", "Large Hub", 36.7, ["Delta Air Lines", "United Airlines", "American Airlines", "Alaska Airlines"], True),
    (5, "ORD", "Large Hub", 35.9, ["United Airlines (Mega Hub)", "American Airlines (Hub)"], True),
    (6, "JFK", "Large Hub", 30.8, ["Delta Air Lines (Hub)", "JetBlue Airways (Hub)", "American Airlines"], True),
    (7, "MCO", "Large Hub", 28.0, ["Southwest Airlines", "JetBlue Airways", "Frontier Airlines", "Delta Air Lines"], True),
    (8, "LAS", "Large Hub", 27.9, ["Southwest Airlines (Base)", "Frontier Airlines", "Allegiant Air"], True),
    (9, "CLT", "Large Hub", 25.9, ["American Airlines (Fortress Hub)"], False),
    (10, "MIA", "Large Hub", 24.7, ["American Airlines (Latin America Hub)", "LATAM Airlines"], True),
    (11, "SEA", "Large Hub", 24.6, ["Alaska Airlines (Fortress Hub)", "Delta Air Lines (Hub)"], True),
    (12, "EWR", "Large Hub", 24.5, ["United Airlines (Transatlantic Hub)"], True),
    (13, "SFO", "Large Hub", 24.2, ["United Airlines (Transpacific Hub)", "Alaska Airlines"], True),
    (14, "PHX", "Large Hub", 23.9, ["American Airlines (Hub)", "Southwest Airlines (Base)"], True),
    (15, "IAH", "Large Hub", 22.2, ["United Airlines (Mega Hub)"], True),
    (16, "BOS", "Large Hub", 19.9, ["Delta Air Lines (Hub)", "JetBlue Airways (Focus City)"], True),
    (17, "FLL", "Large Hub", 17.1, ["JetBlue Airways", "Southwest Airlines", "Delta Air Lines"], True),
    (18, "MSP", "Large Hub", 17.0, ["Delta Air Lines (Fortress Hub)", "Sun Country Airlines (Hub)"], True),
    (19, "LGA", "Large Hub", 16.2, ["Delta Air Lines (Hub)", "American Airlines (Hub)"], True),
    (20, "DTW", "Large Hub", 15.4, ["Delta Air Lines (Fortress Hub)"], True),
    (21, "PHL", "Large Hub", 13.7, ["American Airlines (Transatlantic Hub)", "Frontier Airlines"], True),
    (22, "SLC", "Large Hub", 13.0, ["Delta Air Lines (Hub)", "Southwest Airlines"], True),
    (23, "BWI", "Large Hub", 12.8, ["Southwest Airlines (Mega Base)"], True),
    (24, "DCA", "Large Hub", 12.4, ["American Airlines (Hub)", "Delta Air Lines"], True),
    (25, "SAN", "Large Hub", 12.2, ["Southwest Airlines", "Alaska Airlines", "Delta Air Lines"], True),
    (26, "IAD", "Large Hub", 12.1, ["United Airlines (International Hub)"], True),
    (27, "TPA", "Large Hub", 11.7, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], True),
    (28, "BNA", "Large Hub", 11.2, ["Southwest Airlines (Focus City)", "American Airlines", "Delta Air Lines"], True),
    (29, "AUS", "Large Hub", 10.9, ["Southwest Airlines", "Delta Air Lines (Focus City)", "American Airlines"], True),
    (30, "MDW", "Large Hub", 10.6, ["Southwest Airlines (Mega Base)"], True),
    (31, "HNL", "Large Hub", 10.1, ["Hawaiian Airlines (Hub)", "Alaska Airlines", "United Airlines"], True),
    (32, "DAL", "Medium Hub", 8.6, ["Southwest Airlines (Headquarters Base)"], True),
    (33, "PDX", "Medium Hub", 8.1, ["Alaska Airlines (Hub)", "Delta Air Lines", "Southwest Airlines"], True),
    (34, "STL", "Medium Hub", 7.3, ["Southwest Airlines (Focus City)", "American Airlines", "Delta Air Lines"], True),
    (35, "RDU", "Medium Hub", 7.1, ["Delta Air Lines (Focus City)", "American Airlines", "Southwest Airlines"], True),
    (36, "HOU", "Medium Hub", 6.8, ["Southwest Airlines (International Base)"], True),
    (37, "SMF", "Medium Hub", 6.4, ["Southwest Airlines", "Alaska Airlines", "Delta Air Lines"], True),
    (38, "MSY", "Medium Hub", 6.3, ["Southwest Airlines", "Delta Air Lines", "United Airlines"], True),
    (39, "SJU", "Medium Hub", 6.0, ["JetBlue Airways (Focus City)", "Frontier Airlines", "American Airlines"], True),
    (40, "SJC", "Medium Hub", 5.9, ["Southwest Airlines", "Alaska Airlines"], True),
    (41, "SNA", "Medium Hub", 5.7, ["Southwest Airlines", "American Airlines", "Alaska Airlines"], False),
    (42, "MCI", "Medium Hub", 5.7, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], True),
    (43, "OAK", "Medium Hub", 5.5, ["Southwest Airlines (Base)"], True),
    (44, "SAT", "Medium Hub", 5.3, ["Southwest Airlines", "American Airlines", "United Airlines"], True),
    (45, "RSW", "Medium Hub", 5.0, ["Southwest Airlines", "Delta Air Lines", "United Airlines"], False),
    (46, "CLE", "Medium Hub", 4.8, ["United Airlines", "Frontier Airlines", "Southwest Airlines"], True),
    (47, "IND", "Medium Hub", 4.8, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], False),
    (48, "PIT", "Medium Hub", 4.6, ["Southwest Airlines", "American Airlines", "Delta Air Lines"], True),
    (49, "CVG", "Medium Hub", 4.3, ["Delta Air Lines", "Allegiant Air", "Frontier Airlines"], True),
    (50, "CMH", "Medium Hub", 4.1, ["Southwest Airlines", "American Airlines", "Delta Air Lines"], False),
    (51, "PBI", "Medium Hub", 3.9, ["JetBlue Airways", "Delta Air Lines", "American Airlines"], True),
    (52, "OGG", "Medium Hub", 3.8, ["Hawaiian Airlines", "Southwest Airlines", "Alaska Airlines"], False),
    (53, "JAX", "Medium Hub", 3.6, ["Delta Air Lines", "American Airlines", "Southwest Airlines"], False),
    (54, "ONT", "Medium Hub", 3.2, ["Southwest Airlines", "American Airlines", "Frontier Airlines"], True),
    (55, "BUR", "Medium Hub", 3.1, ["Southwest Airlines", "Alaska Airlines", "Avelo Airlines"], False),
    (56, "BDL", "Medium Hub", 3.1, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], False),
    (57, "CHS", "Medium Hub", 3.0, ["Delta Air Lines", "American Airlines", "Breeze Airways"], False),
    (58, "MKE", "Medium Hub", 3.0, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], True),
    (59, "ANC", "Medium Hub", 2.7, ["Alaska Airlines (Hub)", "Delta Air Lines"], False),
    (60, "ABQ", "Medium Hub", 2.6, ["Southwest Airlines", "American Airlines", "United Airlines"], False),
    (61, "OMA", "Medium Hub", 2.5, ["Southwest Airlines", "Delta Air Lines", "United Airlines"], False),
    (62, "MEM", "Medium Hub", 2.4, ["Delta Air Lines", "American Airlines", "Southwest Airlines"], False),
    (63, "RIC", "Medium Hub", 2.4, ["American Airlines", "Delta Air Lines", "United Airlines"], False),
    (64, "BOI", "Medium Hub", 2.4, ["Alaska Airlines", "Southwest Airlines", "Delta Air Lines"], False),
    (65, "RNO", "Small Hub", 2.3, ["Southwest Airlines", "American Airlines", "United Airlines"], False),
    (66, "ORF", "Small Hub", 2.3, ["American Airlines", "Delta Air Lines", "Southwest Airlines"], False),
    (67, "BUF", "Small Hub", 2.2, ["Southwest Airlines", "JetBlue Airways", "Delta Air Lines"], False),
    (68, "SDF", "Small Hub", 2.2, ["Southwest Airlines", "American Airlines", "Delta Air Lines"], False),
    (69, "KOA", "Small Hub", 2.2, ["Hawaiian Airlines", "Southwest Airlines", "Alaska Airlines"], False),
    (70, "SRQ", "Small Hub", 2.1, ["Delta Air Lines", "Southwest Airlines", "Allegiant Air"], False),
    (71, "SAV", "Small Hub", 2.0, ["Delta Air Lines", "American Airlines", "Allegiant Air"], False),
    (72, "ELP", "Small Hub", 1.9, ["Southwest Airlines", "American Airlines", "United Airlines"], False),
    (73, "LGB", "Small Hub", 1.9, ["Southwest Airlines (Base)", "Hawaiian Airlines"], False),
    (74, "LIH", "Small Hub", 1.9, ["Hawaiian Airlines", "Southwest Airlines", "Alaska Airlines"], False),
    (75, "TUS", "Small Hub", 1.9, ["American Airlines", "Southwest Airlines", "United Airlines"], False),
    (76, "PVD", "Small Hub", 1.8, ["Southwest Airlines", "Breeze Airways", "American Airlines"], True),
    (77, "OKC", "Small Hub", 2.2, ["Southwest Airlines", "American Airlines", "United Airlines"], True),
    (78, "PSP", "Small Hub", 1.6, ["Alaska Airlines", "Southwest Airlines", "United Airlines"], True),
    (79, "BHM", "Small Hub", 1.5, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], True),
    (80, "TUL", "Small Hub", 1.6, ["Southwest Airlines", "American Airlines", "United Airlines"], True),
    (81, "GRR", "Small Hub", 1.9, ["Delta Air Lines", "Allegiant Air", "American Airlines"], False),
    (82, "GEG", "Small Hub", 2.0, ["Alaska Airlines", "Southwest Airlines", "Delta Air Lines"], False),
    (83, "DSM", "Small Hub", 1.5, ["American Airlines", "Allegiant Air", "Delta Air Lines"], False),
    (84, "SYR", "Small Hub", 1.4, ["Delta Air Lines", "American Airlines", "JetBlue Airways"], False),
    (85, "ALB", "Small Hub", 1.4, ["Southwest Airlines", "Delta Air Lines", "American Airlines"], False),
    (86, "ROC", "Small Hub", 1.3, ["Delta Air Lines", "American Airlines", "Southwest Airlines"], False),
    (87, "MYR", "Small Hub", 1.7, ["Southwest Airlines", "Allegiant Air", "American Airlines"], False),
    (88, "PNS", "Small Hub", 1.4, ["Delta Air Lines", "American Airlines", "Southwest Airlines"], False),
    (89, "GSP", "Small Hub", 1.3, ["American Airlines", "Delta Air Lines", "Southwest Airlines"], False),
    (90, "TYS", "Small Hub", 1.4, ["Allegiant Air", "American Airlines", "Delta Air Lines"], False),
    (91, "PWM", "Small Hub", 1.1, ["American Airlines", "Delta Air Lines", "United Airlines"], False),
    (92, "BZN", "Small Hub", 1.2, ["Delta Air Lines", "United Airlines", "Alaska Airlines"], False),
    (93, "MSN", "Small Hub", 1.1, ["Delta Air Lines", "United Airlines", "American Airlines"], False),
    (94, "LIT", "Small Hub", 1.1, ["American Airlines", "Southwest Airlines", "Delta Air Lines"], False),
    (95, "XNA", "Small Hub", 1.0, ["American Airlines", "Delta Air Lines", "United Airlines"], False),
    (96, "AVL", "Small Hub", 1.1, ["Allegiant Air", "American Airlines", "Delta Air Lines"], False),
    (97, "SFB", "Small Hub", 1.4, ["Allegiant Air (Mega Base)"], False),
    (98, "PIE", "Small Hub", 1.2, ["Allegiant Air (Base)"], False),
    (99, "HPN", "Small Hub", 1.1, ["JetBlue Airways", "Delta Air Lines", "American Airlines"], True),
    (100, "SBA", "Small Hub", 0.7, ["Southwest Airlines", "United Airlines", "Alaska Airlines"], False),
]


def title_city(s: str) -> str:
    return " ".join(w.capitalize() for w in s.lower().split()).replace("'S", "'s")


def fetch_metars_batch(icao_list: list[str]) -> dict[str, dict]:
    out: dict[str, dict] = {}
    # Batch 50 stations per request to stay well within URL length limits
    for i in range(0, len(icao_list), 50):
        chunk = icao_list[i : i + 50]
        url = f"https://aviationweather.gov/api/data/metar?ids={','.join(chunk)}&format=json"
        req = urllib.request.Request(url, headers={"User-Agent": "FlightQuant/1.0 (+https://flightquant.com)"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for item in data:
            icao = item.get("icaoId")
            if icao and icao not in out:
                out[icao] = item
    return out


def compute_bts_12mo(ontime_data: dict) -> dict[str, dict]:
    agg: dict[str, dict] = {}
    months = ontime_data.get("months", [])
    for m in months:
        for code, ap in m.get("airports", {}).items():
            if code not in agg:
                agg[code] = {"sched": 0, "canc": 0, "done": 0, "ontime": 0, "late": 0, "lateMin": 0}
            for k in ("sched", "canc", "done", "ontime", "late", "lateMin"):
                agg[code][k] += ap.get(k, 0)
    res: dict[str, dict] = {}
    for code, v in agg.items():
        done = v["done"] or 1
        sched = v["sched"] or 1
        res[code] = {
            "monthsCount": len(months),
            "scheduledFlights": v["sched"],
            "onTimePct": round((v["ontime"] / done) * 100, 1),
            "canceledPct": round((v["canc"] / sched) * 100, 2),
            "avgDelayMin": round(v["lateMin"] / max(1, v["late"]), 1),
        }
    return res


def main() -> int:
    repo = pathlib.Path(__file__).resolve().parent.parent
    assert len(TOP_100_US_AIRPORTS) == 100, f"Expected 100 airports, got {len(TOP_100_US_AIRPORTS)}"
    iatas = [row[1] for row in TOP_100_US_AIRPORTS]
    assert len(iatas) == len(set(iatas)), "Duplicate IATA codes in TOP_100_US_AIRPORTS"

    # Load FAA NASR airportCodes.json
    ac_list = json.loads((repo / "src" / "data" / "airportCodes.json").read_text(encoding="utf-8"))
    ac_by_faa = {a["faa"]: a for a in ac_list}

    # Load BTS ontime.json
    ontime_data = json.loads((repo / "src" / "data" / "ontime.json").read_text(encoding="utf-8"))
    bts_by_iata = compute_bts_12mo(ontime_data)

    # Load CBP Global Entry centers & EoA
    ge_data = json.loads((repo / "src" / "data" / "global-entry-centers.json").read_text(encoding="utf-8"))
    ge_center_by_iata: dict[str, dict] = {}
    for c in ge_data.get("centers", []):
        if c.get("iata") and c["iata"] not in ge_center_by_iata:
            ge_center_by_iata[c["iata"]] = c
    eoa_by_iata = {e["iata"]: e for e in ge_data.get("eoaAirports", []) if e.get("iata")}

    # Resolve ICAO codes
    icao_map: dict[str, str] = {}
    for _, iata, *_ in TOP_100_US_AIRPORTS:
        rec = ac_by_faa.get(iata)
        if rec and rec.get("icao"):
            icao_map[iata] = rec["icao"]
        else:
            # Standard CONUS fallback
            icao_map[iata] = f"K{iata}"

    print(f"Fetching live NOAA AWC METARs for {len(icao_map)} U.S. airports...")
    metar_raw = fetch_metars_batch(list(icao_map.values()))
    print(f"Received live NOAA METAR observations for {len(metar_raw)} / {len(icao_map)} airports")

    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    metar_hubs = []
    top100_records = []

    for rank, iata, hub_tier, enpl_m, carriers, has_clear in TOP_100_US_AIRPORTS:
        ac = ac_by_faa.get(iata, {})
        icao = icao_map[iata]
        m = metar_raw.get(icao, {})

        raw_name = ac.get("name") or m.get("name") or f"{iata} Airport"
        city = title_city(ac.get("city", "")) if ac.get("city") else ""
        state = ac.get("state", "")
        region_name = title_city(ac.get("region", "")) if ac.get("region") else state

        temp_c = m.get("temp")
        temp_f = round((temp_c * 9 / 5) + 32, 1) if isinstance(temp_c, (int, float)) else None
        wind_dir = m.get("wdir") if isinstance(m.get("wdir"), (int, float)) else 0
        wind_kt = m.get("wspd") if isinstance(m.get("wspd"), (int, float)) else 0
        gust_kt = m.get("wgst") if isinstance(m.get("wgst"), (int, float)) else None
        vis_raw = m.get("visib", "10+")
        vis_str = str(vis_raw) if vis_raw is not None else "10+"
        altim = m.get("altim") if isinstance(m.get("altim"), (int, float)) else 1013.2
        flt_cat = m.get("fltCat") or "VFR"
        report_time = m.get("reportTime") or now_iso
        raw_ob = (m.get("rawOb") or f"METAR {icao} UNAVAILABLE").replace("\u2014", "-")
        elev_m = m.get("elev")
        elev_ft = round(elev_m * 3.28084) if isinstance(elev_m, (int, float)) else None

        # Format human-readable airport name
        clean_name = title_city(raw_name).replace("Intl", "International").replace("Rgnl", "Regional").replace("Arpt", "Airport")
        if "Airport" not in clean_name and "Field" not in clean_name:
            clean_name = f"{clean_name} Airport"

        hub_entry = {
            "rank": rank,
            "icao": icao,
            "iata": iata,
            "name": clean_name,
            "city": city,
            "state": state,
            "hubTier": hub_tier,
            "flightCategory": flt_cat,
            "tempC": temp_c if isinstance(temp_c, (int, float)) else None,
            "tempF": temp_f,
            "windDir": int(wind_dir),
            "windKt": int(wind_kt),
            "gustKt": int(gust_kt) if isinstance(gust_kt, (int, float)) else None,
            "visibilitySm": vis_str,
            "altimeterHpa": round(float(altim), 1),
            "reportTime": report_time,
            "rawMetar": raw_ob,
        }
        metar_hubs.append(hub_entry)

        bts = bts_by_iata.get(iata)
        ge_c = ge_center_by_iata.get(iata)
        eoa = eoa_by_iata.get(iata)

        top100_records.append(
            {
                "rank": rank,
                "iata": iata,
                "slug": iata.lower(),
                "icao": icao,
                "name": clean_name,
                "city": city,
                "state": state,
                "region": region_name,
                "hubTier": hub_tier,
                "annualEnplanementsM": enpl_m,
                "elevationFt": elev_ft,
                "lat": m.get("lat"),
                "lon": m.get("lon"),
                "dominantAirlines": carriers,
                "tsaPreCheck": True,
                "clearLane": has_clear,
                "globalEntryCenter": bool(ge_c),
                "globalEntryAddress": ge_c["address"] if ge_c else None,
                "globalEntryHours": ge_c["hours"] if ge_c else None,
                "enrollmentOnArrival": bool(eoa),
                "eoaHours": eoa["hours"] if eoa else None,
                "eoaLocation": eoa["location"] if eoa else None,
                "btsOnTime": bts,
                "liveMetar": {
                    "flightCategory": flt_cat,
                    "tempF": temp_f,
                    "tempC": temp_c if isinstance(temp_c, (int, float)) else None,
                    "windDir": int(wind_dir),
                    "windKt": int(wind_kt),
                    "gustKt": int(gust_kt) if isinstance(gust_kt, (int, float)) else None,
                    "visibilitySm": vis_str,
                    "altimeterHpa": round(float(altim), 1),
                    "reportTime": report_time,
                    "rawMetar": raw_ob,
                },
            }
        )

    windiest = max(metar_hubs, key=lambda h: (h["gustKt"] or h["windKt"], h["windKt"]))
    non_vfr = sum(1 for h in metar_hubs if h["flightCategory"] != "VFR")

    metars_payload = {
        "fetchedAt": now_iso,
        "source": "NOAA Aviation Weather Center METAR API (aviationweather.gov)",
        "hubCount": len(metar_hubs),
        "nonVfrCount": non_vfr,
        "windiestHub": windiest,
        "hubs": metar_hubs,
    }

    top100_payload = {
        "schemaVersion": "1.0",
        "dataset": "FlightQuant Top 100 U.S. Commercial Airports (FAA Enplanements, Live NOAA METAR, DOT BTS On-Time & CBP Global Entry)",
        "syncedAt": now_iso,
        "count": len(top100_records),
        "largeHubCount": sum(1 for a in top100_records if a["hubTier"] == "Large Hub"),
        "mediumHubCount": sum(1 for a in top100_records if a["hubTier"] == "Medium Hub"),
        "smallHubCount": sum(1 for a in top100_records if a["hubTier"] == "Small Hub"),
        "clearCount": sum(1 for a in top100_records if a["clearLane"]),
        "globalEntryCenterCount": sum(1 for a in top100_records if a["globalEntryCenter"]),
        "eoaCount": sum(1 for a in top100_records if a["enrollmentOnArrival"]),
        "btsCoreCount": sum(1 for a in top100_records if a["btsOnTime"] is not None),
        "airports": top100_records,
    }

    metars_json = json.dumps(metars_payload, indent=2, ensure_ascii=False)
    top100_json = json.dumps(top100_payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in metars_json and "\u2014" not in top100_json, "Em dash detected"

    (repo / "src" / "data" / "metars.json").write_text(metars_json + "\n", encoding="utf-8")
    (repo / "src" / "data" / "airports-top100.json").write_text(top100_json + "\n", encoding="utf-8")
    api_out = repo / "public" / "api" / "v1" / "airports-top100.json"
    api_out.parent.mkdir(parents=True, exist_ok=True)
    api_out.write_text(top100_json + "\n", encoding="utf-8")

    print(
        f"Wrote {len(top100_records)} U.S. airports -> src/data/metars.json, src/data/airports-top100.json, public/api/v1/airports-top100.json\n"
        f"  Live METARs: {len(metar_raw)}/100 | Non-VFR: {non_vfr} | Windiest: {windiest['iata']} ({windiest['windKt']} kt)\n"
        f"  BTS Core: {top100_payload['btsCoreCount']} | CLEAR: {top100_payload['clearCount']} | Global Entry: {top100_payload['globalEntryCenterCount']} | EoA: {top100_payload['eoaCount']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
