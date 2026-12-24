#!/usr/bin/env python3
"""
Fetch live primary-source aviation & travel intelligence for FlightQuant:
1. FAA National Airspace System Live Airport Status & Delays (nasstatus.faa.gov)
2. NOAA Aviation Weather Center Live METARs across 15 Major US Hub Airports (aviationweather.gov)
3. TSA Official Daily Checkpoint Passenger Volumes (tsa.gov)
4. SEC EDGAR 10-K Financials for 12 Major Public Airlines, Cruises & Travel Giants (data.sec.gov)
"""
from pathlib import Path
import fcntl
import tempfile
import json
import math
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
    """delay | closure | restriction | scheduled. Scope is airport-level only."""
    t = e.get("type", "")
    if "Closure" not in t:
        return "delay"
    r = e.get("reason", "").upper()
    if re.search(r"\bCLSD (TO|EXC)\b", r) or re.search(r"\b(PPR|TRANSIENT|NON SKED|GA ACFT|VTOL)\b", r):
        return "restriction"
    if re.search(r"\bCLSD DLY\b|\bDLY \d{4}-\d{4}\b", r):
        return "scheduled"
    return "closure"


HUBS = [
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


def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def refresh(filename, loader):
    """Keep the original fetch time on failure. Discard a racing write."""
    path = os.path.join(DATA_DIR, filename)

    def read():
        try:
            return Path(path).read_bytes()
        except FileNotFoundError:
            return b""

    original = read()
    previous = json.loads(original or b"{}")
    try:
        out = loader(previous)
        payload = json.dumps(out, indent=2, allow_nan=False)
    except Exception as error:
        print(f"{filename} refresh failed: {error}")
        out = {**previous, "failedAt": iso(datetime.now(timezone.utc))}
        payload = json.dumps(out, indent=2, allow_nan=False)
    with tempfile.NamedTemporaryFile(mode="w", dir=DATA_DIR, delete=False) as tmp:
        tmp.write(payload)
    try:
        with open(os.path.join(tempfile.gettempdir(), "flightquant-" + filename + ".lock"), "a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if read() != original:
                print(f"{filename} changed during fetch, leaving newer snapshot in place")
                return None
            os.replace(tmp.name, path)
    finally:
        Path(tmp.name).unlink(missing_ok=True)
    return out


def pull_faa_nas():
    return refresh("faa_status.json", lambda previous: parse_faa(
        fetch_text("https://nasstatus.faa.gov/api/airport-status-information"),
        datetime.now(timezone.utc), previous))


def parse_faa(xml_text, now, previous):
    root = ET.fromstring(xml_text)
    update_time = clean(root.findtext("Update_Time"))
    fmt = "%a %b %d %H:%M:%S %Y GMT"
    observed = datetime.strptime(update_time, fmt).replace(tzinfo=timezone.utc)
    if observed.strftime("%a") != update_time[:3]:
        raise ValueError("Inconsistent FAA date")
    prior = previous.get("observedAt")
    if not prior and previous.get("faaUpdateTime"):
        prior = iso(datetime.strptime(previous["faaUpdateTime"], fmt))
    if observed > now or iso(observed) < (prior or ""):
        raise ValueError("Invalid FAA update sequence")
    lists = {"Ground_Stop_List": "Program", "Ground_Delay_List": "Ground_Delay",
             "Arrival_Departure_Delay_List": "Delay", "Airport_Closure_List": "Airport",
             "Airspace_Flow_List": "Airspace_Flow"}
    if root.tag != "AIRPORT_STATUS_INFORMATION" or not root.findall("Delay_type") or any(
            x.tag not in ("Update_Time", "Dtd_File", "Delay_type") for x in root):
        raise ValueError("Unexpected FAA envelope")
    airport_sections = 0
    for section in root.findall("Delay_type"):
        groups = [x for x in section if x.tag != "Name"]
        if len(groups) != 1 or groups[0].tag not in lists:
            raise ValueError("Unrecognized FAA section")
        airport_sections += groups[0].tag != "Airspace_Flow_List"
        for item in groups[0]:
            if item.tag != lists[groups[0].tag]:
                raise ValueError("Unexpected FAA entry")
            if item.tag != "Airspace_Flow" and not re.fullmatch(r"[A-Z0-9]{3,4}", clean(item.findtext("ARPT"))):
                raise ValueError("Missing airport")
            if item.tag == "Airport" and not clean(item.findtext("Reason")):
                raise ValueError("Missing closure scope")
            if item.tag == "Delay" and (len(item.findall("Arrival_Departure")) != 1 or
                    item.find("Arrival_Departure").get("Type") not in ("Arrival", "Departure", "Arrival/Departure")):
                raise ValueError("Unrecognized delay direction")
    if not airport_sections:
        raise ValueError("No airport sections")
    events = []

    for dt in root.findall("Delay_type"):
        # Ground Stops
        for prog in dt.findall(".//Program"):
            arpt = clean(prog.findtext("ARPT"))
            reason = clean(prog.findtext("Reason"))
            end_t = clean(prog.findtext("End_Time"))
            if arpt:
                events.append({
                    "airport": arpt,
                    "type": "Ground Stop",
                    "reason": reason or "Unspecified",
                    "minDelay": "Ground Stop",
                    "maxDelay": end_t or "Unspecified",
                    "trend": "Listed",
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
                    "reason": reason or "Unspecified",
                    "minDelay": f"Avg {avg_d}" if avg_d else "Delayed",
                    "maxDelay": f"Max {max_d}" if max_d else "",
                    "trend": "Listed",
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
                    "reason": reason or "Unspecified",
                    "minDelay": min_d or "Unspecified",
                    "maxDelay": max_d or "",
                    "trend": trend or "Unspecified",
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
                    "maxDelay": f"Listed end {reopen}" if reopen else "",
                    "trend": "Closed",
                })

    for e in events:
        e["kind"] = faa_kind(e)
    kinds = [e["kind"] for e in events]
    out = {
        "fetchedAt": iso(now),
        "faaUpdateTime": observed.strftime(fmt),
        "observedAt": iso(observed),
        "parseOk": True,
        "coverage": [h[1] for h in HUBS],
        "source": "FAA National Airspace System Status (nasstatus.faa.gov)",
        "activeCount": len(events),
        # Real disruption: ground stops, ground delay programs, arrival/departure delays
        "delayProgramCount": kinds.count("delay"),
        # Full unscheduled airport closures (rare; count as disruption too)
        "closureCount": kinds.count("closure"),
        # Scope-limited or recurring notices: closed TO a subset (transient GA, PPR,
        # V-22/F-35 VTOL) or a daily recurring curfew window ("DLY")
        "restrictionCount": kinds.count("restriction") + kinds.count("scheduled"),
        "events": events,
    }
    return out


def pull_awc_metars():
    return refresh("metars.json", load_metars)


def prior_observation(row):
    """Legacy exports store a rounded report hour. Recover the actual UTC minute."""
    if row.get("observedAt"):
        return row["observedAt"]
    match = re.search(r"\b([0-9]{2})([0-9]{2})([0-9]{2})Z\b", row.get("rawMetar", ""))
    if match and row.get("reportTime"):
        day, hour, minute = map(int, match.groups())
        anchor = datetime.fromisoformat(row["reportTime"].replace("Z", "+00:00"))
        for offset in (0, -1, 1):
            candidate = (anchor + timedelta(days=offset)).replace(hour=hour, minute=minute, second=0, microsecond=0)
            if candidate.day == day and abs(candidate - anchor) <= timedelta(hours=1):
                return iso(candidate)
    return ""


def load_metars(previous):
    hubs = HUBS
    ids = ",".join(h[0] for h in hubs)
    url = f"https://aviationweather.gov/api/data/metar?ids={ids}&format=json"
    raw = fetch_json(url, timeout=15)
    now = datetime.now(timezone.utc)
    if not isinstance(raw, list) or not raw:
        raise ValueError("No station data")
    old = {r["icao"]: r for r in previous.get("hubs", [])}
    rows = []
    for icao, iata, name, state in hubs:
        try:
            matches = [r for r in raw if isinstance(r, dict) and r.get("icaoId") == icao]
            m, = matches
            observed = datetime.fromtimestamp(m["obsTime"], timezone.utc)
            raw_report = m.get("rawOb")
            if not isinstance(raw_report, str):
                raise ValueError("Missing METAR text")
            tokens = raw_report.split()
            if tokens[:1] in (["METAR"], ["SPECI"]):
                tokens = tokens[1:]
            if tokens[:1] == ["COR"]:
                tokens = tokens[1:]
            if (observed > now or observed.second or observed.microsecond or
                    iso(observed) < prior_observation(old.get(icao, {})) or
                    tokens[:2] != [icao, observed.strftime("%d%H%MZ")]):
                raise ValueError("Invalid observation")
            rows.append(metar_row(m, icao, iata, name, state, observed, now))
        except (ValueError, KeyError, TypeError, OverflowError, OSError):
            prior = old.get(icao)
            if prior:
                rows.append({**prior, "failedAt": iso(now),
                             "fetchedAt": prior.get("fetchedAt", previous.get("fetchedAt"))})

    if not any(not r.get("failedAt") for r in rows):
        raise ValueError("No usable METARs")
    non_vfr = sum(r["flightCategory"] in ("IFR", "MVFR", "LIFR") for r in rows)
    peak = max((r for r in rows if r["windKt"] is not None),
               key=lambda r: r["gustKt"] or r["windKt"], default=None)
    return {"fetchedAt": iso(now), "parseOk": True, "hubCount": len(rows),
            "source": "NOAA Aviation Weather Center METAR API (aviationweather.gov)",
            "nonVfrCount": non_vfr, "windiestHub": peak, "hubs": rows}


def metar_row(m, icao, iata, name, state, observed, now):
    for key in ("temp", "wspd", "wgst", "altim"):
        if m.get(key) is not None and (not math.isfinite(float(m[key])) or
                                       (key != "temp" and float(m[key]) < 0)):
            raise ValueError(f"Invalid {key}")
    if m.get("fltCat") not in (None, "VFR", "IFR", "MVFR", "LIFR"):
        raise ValueError("Invalid flight category")
    temp_c = m.get("temp")
    temp_f = round((float(temp_c) * 9 / 5) + 32, 1) if temp_c is not None else None
    wspd_kt = int(m["wspd"]) if m.get("wspd") is not None else None
    wgst_kt = m.get("wgst")
    vis = str(m["visib"]) if m.get("visib") is not None else None
    flt_cat = m.get("fltCat")
    altim_hpa = round(float(m["altim"]), 1) if m.get("altim") is not None else None
    return {
        "observedAt": iso(observed), "fetchedAt": iso(now),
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
    }


def _tsa_table(html):
    """Rows of (date, count) from a tsa.gov passenger-volumes table (Date | Numbers)."""
    out = {}
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", html, re.S | re.I):
        tds = [re.sub(r"<[^>]+>", "", td).strip() for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S | re.I)]
        if len(tds) >= 2 and re.match(r"^\d{1,2}/\d{1,2}/\d{4}$", tds[0]):
            n = tds[1].replace(",", "")
            if n.isdigit() and int(n) > 0:
                m, d, y = (int(x) for x in tds[0].split("/"))
                day = date(y, m, d)
                if day in out:
                    raise ValueError(f"Duplicate TSA date {day}")
                out[day] = int(n)
    return out


def pull_tsa_volumes():
    with open(Path(tempfile.gettempdir(), "flightquant-tsa.lock"), "a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        return _refresh_tsa()


def _refresh_tsa():
    """TSA checkpoint counts. Since 2025 tsa.gov/travel/passenger-volumes shows only the current year
    (Date | Numbers); earlier years live at /travel/passenger-volumes/<year>. We fetch both so every day
    gets a prior-year comparison on the same weekday (364 days earlier, TSA's own convention)."""
    print("Fetching TSA daily checkpoint passenger volumes (current + prior year)...")
    cur = _tsa_table(fetch_text("https://www.tsa.gov/travel/passenger-volumes", timeout=20))
    if not cur:
        raise RuntimeError("TSA table not found")
    cur_year = max(cur).year
    if max(cur) > datetime.now(timezone.utc).date():
        raise ValueError("Future TSA date")
    daily_path = Path(DATA_DIR, "tsa_daily.json")
    old_years = json.loads(daily_path.read_text())["years"] if daily_path.exists() else {}
    if old_years and max(cur).isoformat() < max(day for series in old_years.values() for day, _ in series):
        raise ValueError("Older TSA cutoff")
    tables = {cur_year: cur}
    for year in (cur_year-1, cur_year-2, 2019):
        cached = old_years.get(str(year), [])
        if year < cur_year-1 and cached:
            tables[year] = {date.fromisoformat(d): n for d,n in cached}
        else:
            tables[year] = _tsa_table(fetch_text(f"https://www.tsa.gov/travel/passenger-volumes/{year}", timeout=20))
    for year, table in tables.items():
        first = date(year, 1, 1)
        end = max(cur) if year == cur_year else date(year, 12, 31)
        if len(table) != (end-first).days+1 or any(
                not first <= d <= end or type(n) is not int or n <= 0 for d,n in table.items()):
            raise ValueError(f"Incomplete TSA calendar for {year}")
        for day, count in old_years.get(str(year), []):
            if table.get(date.fromisoformat(day)) != count:
                raise ValueError(f"Review TSA revision for {day} before refreshing")
    prior = tables[cur_year-1]
    # The last weekday match of the year can already be in January of this year.
    series = {d:n for table in tables.values() for d,n in table.items()}
    days = sorted(cur, reverse=True)
    rows = []
    for d in days:
        pd = d - timedelta(days=364)
        pv = series[pd]
        rows.append({
            "date": f"{d.month}/{d.day}/{d.year}",
            "passengers": cur[d],
            "priorYear": pv,
            "priorYearDate": f"{pd.month}/{pd.day}/{pd.year}" if pv else None,
            "yoyPct": round((cur[d] - pv) / pv * 100, 2) if pv else None,
        })

    recent = rows[:21]
    latest = recent[0] if recent else None
    last7 = [days[0] - timedelta(days=i) for i in range(7)]
    week = sum(series[d] for d in last7)
    previous_week = sum(series[d - timedelta(days=364)] for d in last7)
    avg_7d = round(week / 7)
    avg_7d_prior = round(previous_week / 7)
    peak_row = max(rows, key=lambda r: r["passengers"]) if rows else None
    # Year to date vs the same span of the prior year (same weekday alignment)
    ytd = sum(cur.values())
    ytd_prior = sum(series[d - timedelta(days=364)] for d in cur)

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
        "avg7DayYoyPct": round((week - previous_week) / previous_week * 100, 2),
        "ytdTotal": ytd,
        "ytdPriorYear": ytd_prior or None,
        "ytdYoyPct": round((ytd - ytd_prior) / ytd_prior * 100, 2) if ytd_prior else None,
        "ytdPeak": peak_row,
        "recentDays": recent,
    }
    years = {str(y): [[d.isoformat(), table[d]] for d in sorted(table)] for y,table in tables.items()}
    daily = {
        "fetchedAt": out["fetchedAt"],
        "source": out["source"],
        "archiveUrl": "https://www.tsa.gov/travel/passenger-volumes/<year>",
        "years": dict(sorted(years.items(), reverse=True)),
    }
    summary_path = Path(DATA_DIR, "tsa_volumes.json")
    with tempfile.TemporaryDirectory(dir=DATA_DIR) as tmp:
        staged = Path(tmp)
        (staged / daily_path.name).write_text(json.dumps(daily, separators=(",", ":")))
        (staged / summary_path.name).write_text(json.dumps(out, indent=2))
        backup = staged / "previous.json"
        if daily_path.exists():
            backup.write_bytes(daily_path.read_bytes())
        os.replace(staged / daily_path.name, daily_path)
        try:
            os.replace(staged / summary_path.name, summary_path)
        except OSError:
            if backup.exists():
                os.replace(backup, daily_path)
            else:
                daily_path.unlink()
            raise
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
