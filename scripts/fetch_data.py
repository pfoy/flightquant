#!/usr/bin/env python3
"""
Fetch live primary-source aviation & travel intelligence for FlightQuant:
1. FAA National Airspace System Live Airport Status & Delays (nasstatus.faa.gov)
2. NOAA Aviation Weather Center Live METARs across 15 Major US Hub Airports (aviationweather.gov)
3. TSA Official Daily Checkpoint Passenger Volumes (tsa.gov)
4. SEC EDGAR 10-K Financials for 12 Major Public Airlines, Cruises & Travel Giants (data.sec.gov)
"""
import json
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "src", "data")
os.makedirs(DATA_DIR, exist_ok=True)

HEADERS = {"User-Agent": "FlightQuant/1.0 (editorial@flightquant.com)"}


def fetch_text(url, timeout=15):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def fetch_json(url, timeout=15):
    return json.loads(fetch_text(url, timeout=timeout))


def clean(s):
    if not s:
        return ""
    return s.replace("\u2014", " - ").replace("\u2013", "-").strip()


def faa_kind(e):
    """delay | closure | restriction | scheduled. Only 'delay' and 'closure' affect airline flights."""
    t = e.get("type", "")
    if "Closure" not in t:
        return "delay"
    r = e.get("reason", "").upper()
    if re.search(r"\bCLSD TO\b", r) or re.search(r"\b(PPR|TRANSIENT|NON SKED|GA ACFT|VTOL)\b", r):
        return "restriction"
    if re.search(r"\bCLSD DLY\b|\bDLY \d{4}-\d{4}\b", r):
        return "scheduled"
    return "closure"


def pull_faa_nas():
    print("Fetching FAA NAS live airport status...")
    xml_text = fetch_text("https://nasstatus.faa.gov/api/airport-status-information", timeout=15)
    root = ET.fromstring(xml_text)
    update_time = clean(root.findtext("Update_Time") or "")
    events = []

    for dt in root.findall("Delay_type"):
        dtype = clean(dt.findtext("Name") or "NAS Advisory")
        # Ground Stops
        for prog in dt.findall(".//Program"):
            arpt = clean(prog.findtext("ARPT"))
            reason = clean(prog.findtext("Reason"))
            end_t = clean(prog.findtext("End_Time"))
            if arpt:
                events.append({
                    "airport": arpt,
                    "type": "Ground Stop",
                    "reason": reason or "FAA Traffic Management",
                    "minDelay": "Ground Stop",
                    "maxDelay": end_t or "Until further notice",
                    "trend": "Active",
                })
        # Ground Delay Programs
        for gd in dt.findall(".//Ground_Delay"):
            arpt = clean(gd.findtext("ARPT"))
            reason = clean(gd.findtext("Reason"))
            avg_d = clean(gd.findtext("Avg"))
            max_d = clean(gd.findtext("Max"))
            if arpt:
                events.append({
                    "airport": arpt,
                    "type": "Ground Delay",
                    "reason": reason or "Volume / Weather",
                    "minDelay": f"Avg {avg_d}" if avg_d else "Delayed",
                    "maxDelay": f"Max {max_d}" if max_d else "",
                    "trend": "Active",
                })
        # General Arrival/Departure Delays
        for d in dt.findall(".//Delay"):
            arpt = clean(d.findtext("ARPT"))
            reason = clean(d.findtext("Reason"))
            ad = d.find("Arrival_Departure")
            ad_type = ad.attrib.get("Type", "Delay") if ad is not None else "Delay"
            min_d = clean(ad.findtext("Min") if ad is not None else "")
            max_d = clean(ad.findtext("Max") if ad is not None else "")
            trend = clean(ad.findtext("Trend") if ad is not None else "")
            if arpt:
                events.append({
                    "airport": arpt,
                    "type": f"{ad_type} Delay",
                    "reason": reason or "ATC Traffic Management",
                    "minDelay": min_d or "15 min",
                    "maxDelay": max_d or "",
                    "trend": trend or "Steady",
                })
        # Airport Closures
        for cl in dt.findall(".//Airport"):
            arpt = clean(cl.findtext("ARPT"))
            reason = clean(cl.findtext("Reason"))
            reopen = clean(cl.findtext("Reopen"))
            if arpt:
                events.append({
                    "airport": arpt,
                    "type": "Airport Closure",
                    "reason": reason or "Closed",
                    "minDelay": "Closed",
                    "maxDelay": f"Reopen {reopen}" if reopen else "",
                    "trend": "Closed",
                })

    for e in events:
        e["kind"] = faa_kind(e)
    kinds = [e["kind"] for e in events]
    out = {
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "faaUpdateTime": update_time,
        "source": "FAA National Airspace System Status (nasstatus.faa.gov)",
        "activeCount": len(events),
        # Real disruption: ground stops, ground delay programs, arrival/departure delays
        "delayProgramCount": kinds.count("delay"),
        # Full unscheduled airport closures (rare; count as disruption too)
        "closureCount": kinds.count("closure"),
        # NOTAM closures that do not touch airline schedules: closed TO a subset (transient GA, PPR,
        # V-22/F-35 VTOL) or a daily recurring curfew window ("DLY")
        "restrictionCount": kinds.count("restriction") + kinds.count("scheduled"),
        "events": events,
    }
    with open(os.path.join(DATA_DIR, "faa_status.json"), "w") as fp:
        json.dump(out, fp, indent=2)
    print(f"Saved {len(events)} live FAA NAS events (update: {update_time})")
    return out


def pull_awc_metars():
    print("Fetching NOAA Aviation Weather Center live METARs for 15 US hubs...")
    hubs = [
        ("KATL", "ATL", "Atlanta Hartsfield-Jackson", "GA"),
        ("KDFW", "DFW", "Dallas/Fort Worth", "TX"),
        ("KDEN", "DEN", "Denver International", "CO"),
        ("KORD", "ORD", "Chicago O'Hare", "IL"),
        ("KLAX", "LAX", "Los Angeles International", "CA"),
        ("KJFK", "JFK", "New York JFK", "NY"),
        ("KLGA", "LGA", "New York LaGuardia", "NY"),
        ("KEWR", "EWR", "Newark Liberty", "NJ"),
        ("KLAS", "LAS", "Las Vegas Harry Reid", "NV"),
        ("KMCO", "MCO", "Orlando International", "FL"),
        ("KMIA", "MIA", "Miami International", "FL"),
        ("KCLT", "CLT", "Charlotte Douglas", "NC"),
        ("KSEA", "SEA", "Seattle-Tacoma", "WA"),
        ("KSFO", "SFO", "San Francisco International", "CA"),
        ("KBOS", "BOS", "Boston Logan", "MA"),
    ]
    ids = ",".join(h[0] for h in hubs)
    url = f"https://aviationweather.gov/api/data/metar?ids={ids}&format=json"
    raw = fetch_json(url, timeout=15)
    by_icao = {item.get("icaoId"): item for item in raw if isinstance(item, dict)}

    rows = []
    for icao, iata, name, state in hubs:
        m = by_icao.get(icao) or {}
        temp_c = m.get("temp")
        temp_f = round((float(temp_c) * 9 / 5) + 32, 1) if temp_c is not None else None
        wspd_kt = int(m.get("wspd") or 0)
        wgst_kt = m.get("wgst")
        vis = str(m.get("visib") or "10+")
        flt_cat = m.get("fltCat") or "VFR"
        altim_hpa = round(float(m.get("altim") or 1013.2), 1)
        rows.append({
            "icao": icao,
            "iata": iata,
            "name": name,
            "state": state,
            "flightCategory": flt_cat,
            "tempC": round(float(temp_c), 1) if temp_c is not None else None,
            "tempF": temp_f,
            "windDir": m.get("wdir"),
            "windKt": wspd_kt,
            "gustKt": int(wgst_kt) if wgst_kt is not None else None,
            "visibilitySm": vis,
            "altimeterHpa": altim_hpa,
            "reportTime": m.get("reportTime") or "",
            "rawMetar": clean(m.get("rawOb") or ""),
        })

    non_vfr = sum(1 for r in rows if r["flightCategory"] != "VFR")
    windiest = max(rows, key=lambda r: r["gustKt"] or r["windKt"])
    out = {
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "NOAA Aviation Weather Center METAR API (aviationweather.gov)",
        "hubCount": len(rows),
        "nonVfrCount": non_vfr,
        "windiestHub": windiest,
        "hubs": rows,
    }
    with open(os.path.join(DATA_DIR, "metars.json"), "w") as fp:
        json.dump(out, fp, indent=2)
    print(f"Saved {len(rows)} hub METARs ({non_vfr} non-VFR, windiest: {windiest['iata']} {windiest['windKt']}kt)")
    return out


def _tsa_table(html):
    """Rows of (date, count) from a tsa.gov passenger-volumes table (Date | Numbers)."""
    out = {}
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", html, re.S | re.I):
        tds = [re.sub(r"<[^>]+>", "", td).strip() for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S | re.I)]
        if len(tds) >= 2 and re.match(r"^\d{1,2}/\d{1,2}/\d{4}$", tds[0]):
            n = tds[1].replace(",", "")
            if n.isdigit() and int(n) > 0:
                m, d, y = (int(x) for x in tds[0].split("/"))
                out[date(y, m, d)] = int(n)
    return out


def pull_tsa_volumes():
    """TSA checkpoint counts. Since 2025 tsa.gov/travel/passenger-volumes shows only the current year
    (Date | Numbers); earlier years live at /travel/passenger-volumes/<year>. We fetch both so every day
    gets a prior-year comparison on the same weekday (364 days earlier, TSA's own convention)."""
    print("Fetching TSA daily checkpoint passenger volumes (current + prior year)...")
    cur = _tsa_table(fetch_text("https://www.tsa.gov/travel/passenger-volumes", timeout=20))
    if not cur:
        raise RuntimeError("TSA table not found")
    cur_year = max(cur).year
    prior = {}
    try:
        prior = _tsa_table(fetch_text(f"https://www.tsa.gov/travel/passenger-volumes/{cur_year - 1}", timeout=20))
    except Exception as e:  # keep the current-year data if the archive page fails
        print(f"  TSA {cur_year - 1} archive failed: {e}")

    days = sorted(cur, reverse=True)
    rows = []
    for d in days:
        pd = d - timedelta(days=364)
        pv = prior.get(pd)
        rows.append({
            "date": f"{d.month}/{d.day}/{d.year}",
            "passengers": cur[d],
            "priorYear": pv,
            "priorYearDate": f"{pd.month}/{pd.day}/{pd.year}" if pv else None,
            "yoyPct": round((cur[d] - pv) / pv * 100, 2) if pv else None,
        })

    recent = rows[:21]
    latest = recent[0] if recent else None
    last7 = recent[:7]
    avg_7d = round(sum(r["passengers"] for r in last7) / len(last7)) if last7 else 0
    p7 = [r["priorYear"] for r in last7 if r["priorYear"]]
    avg_7d_prior = round(sum(p7) / len(p7)) if len(p7) == len(last7) and p7 else None
    peak_row = max(rows, key=lambda r: r["passengers"]) if rows else None
    # Year to date vs the same span of the prior year (same weekday alignment)
    ytd = sum(cur.values())
    ytd_prior = sum(prior.get(d - timedelta(days=364), 0) for d in cur) if prior else None

    out = {
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "Transportation Security Administration (tsa.gov)",
        "sourceUrl": "https://www.tsa.gov/travel/passenger-volumes",
        "priorYearUrl": f"https://www.tsa.gov/travel/passenger-volumes/{cur_year - 1}",
        "comparison": "Prior year = same weekday 364 days earlier",
        "currentYearLabel": str(cur_year),
        "priorYearLabel": str(cur_year - 1),
        "totalDaysTracked": len(rows),
        "latest": latest,
        "avg7Day": avg_7d,
        "avg7DayPriorYear": avg_7d_prior,
        "avg7DayYoyPct": round((avg_7d - avg_7d_prior) / avg_7d_prior * 100, 2) if avg_7d_prior else None,
        "ytdTotal": ytd,
        "ytdPriorYear": ytd_prior or None,
        "ytdYoyPct": round((ytd - ytd_prior) / ytd_prior * 100, 2) if ytd_prior else None,
        "ytdPeak": peak_row,
        "recentDays": recent,
    }
    with open(os.path.join(DATA_DIR, "tsa_volumes.json"), "w") as fp:
        json.dump(out, fp, indent=2)
    # Full daily series for the TSA tracker: current + prior year (refetched every run) plus fixed
    # archive years (two years back and 2019 as the pre-pandemic baseline). Archive years never change,
    # so they are kept from the existing file and fetched only when missing.
    years = {
        str(cur_year): [[d.isoformat(), cur[d]] for d in sorted(cur)],
        str(cur_year - 1): [[d.isoformat(), prior[d]] for d in sorted(prior)],
    }
    daily_path = os.path.join(DATA_DIR, "tsa_daily.json")
    try:
        old_years = json.load(open(daily_path)).get("years", {})
    except Exception:
        old_years = {}
    for y in (cur_year - 2, 2019):
        key = str(y)
        if len(old_years.get(key, [])) >= 365:
            years[key] = old_years[key]
            continue
        try:
            arc = _tsa_table(fetch_text(f"https://www.tsa.gov/travel/passenger-volumes/{y}", timeout=20))
            if len(arc) >= 365:
                years[key] = [[d.isoformat(), arc[d]] for d in sorted(arc)]
            else:
                print(f"  TSA {y} archive incomplete ({len(arc)} days); skipped")
        except Exception as e:
            print(f"  TSA {y} archive failed: {e}")
            if key in old_years:
                years[key] = old_years[key]
    daily = {
        "fetchedAt": out["fetchedAt"],
        "source": out["source"],
        "archiveUrl": "https://www.tsa.gov/travel/passenger-volumes/<year>",
        "years": dict(sorted(years.items(), reverse=True)),
    }
    with open(daily_path, "w") as fp:
        json.dump(daily, fp, separators=(",", ":"))
    print(f"Saved {len(rows)} TSA days ({len(prior)} prior-year days). Latest: {latest}, 7d avg: {avg_7d:,} (prior {avg_7d_prior})")
    return out


def pull_sec_companies():
    print("Fetching SEC EDGAR 10-K filings for 12 airlines & travel giants...")
    companies = [
        ("DAL", "0000027904", "Delta Air Lines", "US Legacy Airline"),
        ("UAL", "0000100517", "United Airlines Holdings", "US Legacy Airline"),
        ("AAL", "0000006201", "American Airlines Group", "US Legacy Airline"),
        ("LUV", "0000092380", "Southwest Airlines", "US Low-Cost Carrier"),
        ("ALK", "0000766421", "Alaska Air Group", "US Network Airline"),
        ("JBLU", "0001158463", "JetBlue Airways", "US Low-Cost Carrier"),
        ("RCL", "0000884887", "Royal Caribbean Group", "Cruise Line"),
        ("CCL", "0000815097", "Carnival Corporation", "Cruise Line"),
        ("MAR", "0001048286", "Marriott International", "Global Hospitality"),
        ("HLT", "0001585689", "Hilton Worldwide", "Global Hospitality"),
        ("ABNB", "0001559720", "Airbnb", "Travel Marketplace"),
        ("BKNG", "0001075531", "Booking Holdings", "Online Travel Agency"),
    ]

    rev_tags = [
        "Revenues",
        "RevenueFromContractWithCustomerExcludingAssessedTax",
        "RevenueFromContractWithCustomerIncludingAssessedTax",
        "SalesRevenueNet",
        "OperatingRevenues",
    ]
    ni_tags = ["NetIncomeLoss", "ProfitLoss", "NetIncomeLossAvailableToCommonStockholdersBasic"]
    ocf_tags = ["NetCashProvidedByUsedInOperatingActivities"]
    cash_tags = ["CashAndCashEquivalentsAtCarryingValue", "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents"]

    def latest_10k(us_gaap, tags, duration_only=True, must_end=None):
        # must_end: only accept facts for this period end, so a tag a company stopped using cannot
        # supply a stale figure from an old fiscal year (Booking NetIncomeLoss stopped in FY2015).
        best = None
        for tag in tags:
            node = us_gaap.get(tag)
            if not node:
                continue
            units = (node.get("units") or {}).get("USD") or []
            for item in units:
                if item.get("form") != "10-K":
                    continue
                if duration_only and item.get("start") and item.get("end"):
                    try:
                        d1 = datetime.strptime(item["start"], "%Y-%m-%d")
                        d2 = datetime.strptime(item["end"], "%Y-%m-%d")
                        if (d2 - d1).days < 300:
                            continue
                    except Exception:
                        continue
                end_dt = item.get("end") or ""
                if must_end and end_dt != must_end:
                    continue
                filed = item.get("filed") or ""
                val = item.get("val")
                if val is None:
                    continue
                cand = (end_dt, filed, float(val))
                if best is None or cand[:2] > best[:2]:
                    best = cand
        return (best[2], best[0]) if best else (None, None)

    results = []
    for ticker, cik, name, sector in companies:
        url = f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json"
        try:
            data = fetch_json(url, timeout=20)
            us_gaap = (data.get("facts") or {}).get("us-gaap") or {}
            rev, rev_end = latest_10k(us_gaap, rev_tags, True)
            ni, _ = latest_10k(us_gaap, ni_tags, True, rev_end)
            ocf, _ = latest_10k(us_gaap, ocf_tags, True, rev_end)
            cash, _ = latest_10k(us_gaap, cash_tags, False, rev_end)
            if ni is None or ocf is None or cash is None:
                print(f"  WARNING {ticker}: missing FY {rev_end} value (ni={ni}, ocf={ocf}, cash={cash})")
            margin = round((ni / rev) * 100, 1) if rev and ni is not None and rev != 0 else None
            results.append({
                "ticker": ticker,
                "cik": cik,
                "name": name,
                "sector": sector,
                "fiscalYearEnd": rev_end or "2025-12-31",
                "revenueB": round(rev / 1e9, 2) if rev else 0.0,
                "netIncomeB": round(ni / 1e9, 2) if ni is not None else 0.0,
                "operatingCashFlowB": round(ocf / 1e9, 2) if ocf is not None else 0.0,
                "cashB": round(cash / 1e9, 2) if cash is not None else 0.0,
                "netMarginPct": margin,
            })
            print(f"  {ticker}: Rev ${round((rev or 0)/1e9, 2)}B | NI ${round((ni or 0)/1e9, 2)}B | FY {rev_end}")
            time.sleep(0.15)
        except Exception as e:
            print(f"  SEC error {ticker}: {e}")

    results.sort(key=lambda r: r["revenueB"], reverse=True)
    total_rev = round(sum(r["revenueB"] for r in results), 1)
    total_ni = round(sum(r["netIncomeB"] for r in results), 1)
    airline_rev = round(sum(r["revenueB"] for r in results if "Airline" in r["sector"] or "Carrier" in r["sector"]), 1)

    out = {
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "SEC EDGAR XBRL CompanyFacts 10-K Filings (data.sec.gov)",
        "companyCount": len(results),
        "combinedRevenueB": total_rev,
        "combinedNetIncomeB": total_ni,
        "usAirlinesRevenueB": airline_rev,
        "companies": results,
    }
    with open(os.path.join(DATA_DIR, "companies.json"), "w") as fp:
        json.dump(out, fp, indent=2)
    print(f"Saved {len(results)} SEC companies! Combined Rev: ${total_rev}B, US Airlines Rev: ${airline_rev}B")
    return out


if __name__ == "__main__":
    import sys
    only = set(sys.argv[1:])  # e.g. `fetch_data.py faa tsa` to refresh a subset
    if not only or "faa" in only:
        pull_faa_nas()
    if not only or "metar" in only:
        pull_awc_metars()
    if not only or "tsa" in only:
        pull_tsa_volumes()
    if not only or "sec" in only:
        pull_sec_companies()
    print("ALL FLIGHTQUANT LIVE DATA FETCHED SUCCESSFULLY.")
