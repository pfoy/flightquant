#!/usr/bin/env python3
"""
Build the FlightQuant U.S. Aviation Pay Scales Database:
  1. Official BLS OEWS Aviation Occupations (May 2025 release)
  2. FAA Air Traffic Controller (ATSPP) Facility-Level Pay Bands (Levels 4-12)
  3. Published Major U.S. Airline & Regional Pilot Union Pay Scales (12 carriers)
  4. Published Major U.S. Flight Attendant Pay Scales (8 carriers)

Outputs:
  - src/data/aviation-salaries.json
  - public/api/v1/aviation-salaries.json
"""

import datetime
import json
import pathlib

VERIFIED_DATE = "2026-12-30"

BLS_OCCUPATIONS = [
    {
        "soc": "53-2011",
        "title": "Airline Pilots, Copilots, and Flight Engineers",
        "medianAnnualUsd": 232140,
        "priorYearMedianUsd": 226600,
        "typicalEducation": "Bachelor's degree + FAA ATP Certificate (1,500 hrs)",
        "sourceUrl": "https://www.bls.gov/ooh/transportation-and-material-moving/airline-and-commercial-pilots.htm",
    },
    {
        "soc": "53-2021",
        "title": "Air Traffic Controllers (FAA ATC)",
        "medianAnnualUsd": 148080,
        "priorYearMedianUsd": 144580,
        "typicalEducation": "FAA Academy + Facility CPC Certification",
        "sourceUrl": "https://www.bls.gov/ooh/transportation-and-material-moving/air-traffic-controllers.htm",
    },
    {
        "soc": "17-2011",
        "title": "Aerospace Engineers",
        "medianAnnualUsd": 134830,
        "priorYearMedianUsd": 130720,
        "typicalEducation": "Bachelor's degree in Aerospace Engineering",
        "sourceUrl": "https://www.bls.gov/ooh/architecture-and-engineering/aerospace-engineers.htm",
    },
    {
        "soc": "53-2012",
        "title": "Commercial Pilots (Charter, Cargo, Agricultural)",
        "medianAnnualUsd": 122670,
        "priorYearMedianUsd": 113080,
        "typicalEducation": "FAA Commercial Pilot Certificate",
        "sourceUrl": "https://www.bls.gov/ooh/transportation-and-material-moving/airline-and-commercial-pilots.htm",
    },
    {
        "soc": "49-3011",
        "title": "Aircraft Mechanics and Service Technicians (A&P)",
        "medianAnnualUsd": 79870,
        "priorYearMedianUsd": 75400,
        "typicalEducation": "FAA Airframe & Powerplant (A&P) Certificate",
        "sourceUrl": "https://www.bls.gov/ooh/installation-maintenance-and-repair/aircraft-and-avionics-equipment-mechanics-and-technicians.htm",
    },
    {
        "soc": "49-2091",
        "title": "Avionics Technicians",
        "medianAnnualUsd": 78940,
        "priorYearMedianUsd": 76310,
        "typicalEducation": "Associate degree / FAA Repairman or A&P",
        "sourceUrl": "https://www.bls.gov/ooh/installation-maintenance-and-repair/aircraft-and-avionics-equipment-mechanics-and-technicians.htm",
    },
    {
        "soc": "53-2031",
        "title": "Flight Attendants",
        "medianAnnualUsd": 63580,
        "priorYearMedianUsd": 68370,
        "typicalEducation": "High school diploma + FAA Certificate of Demonstrated Proficiency",
        "sourceUrl": "https://www.bls.gov/ooh/transportation-and-material-moving/flight-attendants.htm",
    },
    {
        "soc": "53-2022",
        "title": "Airfield Operations Specialists",
        "medianAnnualUsd": 62380,
        "priorYearMedianUsd": 59950,
        "typicalEducation": "Associate or Bachelor's degree in Aviation Management",
        "sourceUrl": "https://www.bls.gov/oes/",
    },
]

FAA_ATC_BANDS = [
    {"level": 4, "cpcBaseMin": 60547, "cpcBaseMax": 81736, "exampleFacilities": "Small VFR Class D towers (e.g., BGM, ERI, LWS)"},
    {"level": 5, "cpcBaseMin": 68721, "cpcBaseMax": 92772, "exampleFacilities": "Regional VFR/up-down towers (e.g., BTV, FSD, MOB)"},
    {"level": 6, "cpcBaseMin": 75939, "cpcBaseMax": 102516, "exampleFacilities": "Mid-size regional towers & approach (e.g., BOI, COS, TUL)"},
    {"level": 7, "cpcBaseMin": 83912, "cpcBaseMax": 113280, "exampleFacilities": "Busy regional Class C facilities (e.g., ABQ, BUF, OMA, RNO)"},
    {"level": 8, "cpcBaseMin": 92723, "cpcBaseMax": 125176, "exampleFacilities": "High-volume Class C & satellite towers (e.g., AUS, BNA, IND, PBI)"},
    {"level": 9, "cpcBaseMin": 102456, "cpcBaseMax": 138315, "exampleFacilities": "Major medium-hub towers & TRACONs (e.g., BWI, MDW, PDX, SAN, TPA)"},
    {"level": 10, "cpcBaseMin": 117827, "cpcBaseMax": 159065, "exampleFacilities": "Large hub towers & en-route centers (e.g., BOS, DCA, FLL, IAD, MSP, SLC)"},
    {"level": 11, "cpcBaseMin": 124007, "cpcBaseMax": 167412, "exampleFacilities": "Top-tier congested hubs & ARTCCs (e.g., CLT, DEN, DTW, EWR, IAH, MIA, PHX, SEA)"},
    {"level": 12, "cpcBaseMin": 130212, "cpcBaseMax": 175785, "exampleFacilities": "Highest-complexity hubs & TRACONs (ATL, DFW, JFK, LAX, ORD, SFO, N90, SCT, ZNY, ZAU)"},
]

# Add Rest-of-US (~17%) and High-Cost Metro (~33%) locality estimates
for band in FAA_ATC_BANDS:
    band["withRusLocalityMin"] = round(band["cpcBaseMin"] * 1.1706)
    band["withMetroLocalityMax"] = min(221900, round(band["cpcBaseMax"] * 1.33))

PILOT_PAY_SCALES = [
    {
        "airline": "Delta Air Lines",
        "ticker": "DAL",
        "segment": "US Legacy",
        "union": "ALPA",
        "foYear1Hr": 125.52,
        "foYear5NbHr": 236.00,
        "caYear12NbHr": 392.00,
        "caYear12WbHr": 483.74,
        "monthlyGuaranteeHrs": 72,
        "dc401kPct": 18,
        "fleetTopTier": "Airbus A350-900 / A330-900neo",
    },
    {
        "airline": "United Airlines",
        "ticker": "UAL",
        "segment": "US Legacy",
        "union": "ALPA",
        "foYear1Hr": 125.52,
        "foYear5NbHr": 234.00,
        "caYear12NbHr": 390.00,
        "caYear12WbHr": 481.00,
        "monthlyGuaranteeHrs": 70,
        "dc401kPct": 18,
        "fleetTopTier": "Boeing 777-300ER / 787-10",
    },
    {
        "airline": "American Airlines",
        "ticker": "AAL",
        "segment": "US Legacy",
        "union": "APA",
        "foYear1Hr": 116.00,
        "foYear5NbHr": 230.00,
        "caYear12NbHr": 388.00,
        "caYear12WbHr": 476.00,
        "monthlyGuaranteeHrs": 73,
        "dc401kPct": 18,
        "fleetTopTier": "Boeing 777-300ER / 787-9",
    },
    {
        "airline": "Southwest Airlines",
        "ticker": "LUV",
        "segment": "US Low-Cost",
        "union": "SWAPA (TFP equiv.)",
        "foYear1Hr": 130.00,
        "foYear5NbHr": 228.00,
        "caYear12NbHr": 394.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 17,
        "fleetTopTier": "All-Boeing 737 Fleet (TFP converted to block hr)",
    },
    {
        "airline": "Alaska Airlines",
        "ticker": "ALK",
        "segment": "US Network",
        "union": "ALPA",
        "foYear1Hr": 129.71,
        "foYear5NbHr": 224.00,
        "caYear12NbHr": 390.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 16,
        "fleetTopTier": "Boeing 737-900ER / MAX 9 (Hawaiian 787 joint CBA pending)",
    },
    {
        "airline": "JetBlue Airways",
        "ticker": "JBLU",
        "segment": "US Low-Cost",
        "union": "ALPA",
        "foYear1Hr": 112.00,
        "foYear5NbHr": 202.00,
        "caYear12NbHr": 340.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 70,
        "dc401kPct": 16,
        "fleetTopTier": "Airbus A321neo / A321LR Mint",
    },
    {
        "airline": "FedEx Express",
        "ticker": None,
        "segment": "Major Cargo",
        "union": "ALPA",
        "foYear1Hr": 110.00,
        "foYear5NbHr": 225.00,
        "caYear12NbHr": 345.00,
        "caYear12WbHr": 398.00,
        "monthlyGuaranteeHrs": 68,
        "dc401kPct": 11,
        "fleetTopTier": "Boeing 777F / MD-11F (plus defined-benefit pension)",
    },
    {
        "airline": "UPS Airlines",
        "ticker": None,
        "segment": "Major Cargo",
        "union": "IPA",
        "foYear1Hr": 108.00,
        "foYear5NbHr": 238.00,
        "caYear12NbHr": 378.00,
        "caYear12WbHr": 415.00,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 12,
        "fleetTopTier": "Boeing 747-8F / 767-300F (plus defined-benefit pension)",
    },
    {
        "airline": "SkyWest Airlines",
        "ticker": None,
        "segment": "US Regional",
        "union": "SAPA (In-house)",
        "foYear1Hr": 95.00,
        "foYear5NbHr": 118.00,
        "caYear12NbHr": 212.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 8,
        "fleetTopTier": "Embraer E175 / CRJ-900",
    },
    {
        "airline": "Republic Airways",
        "ticker": None,
        "segment": "US Regional",
        "union": "IBT Local 357",
        "foYear1Hr": 93.00,
        "foYear5NbHr": 114.00,
        "caYear12NbHr": 208.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 8,
        "fleetTopTier": "Embraer E170 / E175",
    },
    {
        "airline": "Envoy Air (AA Wholly Owned)",
        "ticker": "AAL",
        "segment": "US Regional",
        "union": "ALPA",
        "foYear1Hr": 94.00,
        "foYear5NbHr": 115.00,
        "caYear12NbHr": 215.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 9,
        "fleetTopTier": "Embraer E175 (AA flow-through)",
    },
    {
        "airline": "Endeavor Air (DL Wholly Owned)",
        "ticker": "DAL",
        "segment": "US Regional",
        "union": "ALPA",
        "foYear1Hr": 94.00,
        "foYear5NbHr": 116.00,
        "caYear12NbHr": 215.00,
        "caYear12WbHr": None,
        "monthlyGuaranteeHrs": 75,
        "dc401kPct": 9,
        "fleetTopTier": "CRJ-900 (Delta career progression)",
    },
]

# Compute estimated annual base at standard 900 credit hrs/yr (75 hrs/mo)
for p in PILOT_PAY_SCALES:
    hrs_yr = p["monthlyGuaranteeHrs"] * 12
    p["estFoYear1Annual"] = round(p["foYear1Hr"] * hrs_yr)
    top_hr = p["caYear12WbHr"] or p["caYear12NbHr"]
    p["estSeniorCaAnnual"] = round(top_hr * hrs_yr)

FLIGHT_ATTENDANT_SCALES = [
    {"airline": "Delta Air Lines", "ticker": "DAL", "union": "Non-union", "year1Hr": 36.50, "topScaleHr": 82.00, "topYear": 13, "boardingPay": "Yes (50% hourly rate during boarding)", "monthlyGuaranteeHrs": 75},
    {"airline": "American Airlines", "ticker": "AAL", "union": "APFA", "year1Hr": 36.81, "topScaleHr": 84.50, "topYear": 13, "boardingPay": "Yes (50% hourly rate, 2024 CBA)", "monthlyGuaranteeHrs": 75},
    {"airline": "Southwest Airlines", "ticker": "LUV", "union": "TWU 556", "year1Hr": 37.20, "topScaleHr": 86.00, "topYear": 13, "boardingPay": "TFP-based (2024 CBA)", "monthlyGuaranteeHrs": 75},
    {"airline": "United Airlines", "ticker": "UAL", "union": "AFA-CWA", "year1Hr": 35.50, "topScaleHr": 79.00, "topYear": 13, "boardingPay": "Boarding pay under CBA updates", "monthlyGuaranteeHrs": 71},
    {"airline": "Alaska Airlines", "ticker": "ALK", "union": "AFA-CWA", "year1Hr": 35.00, "topScaleHr": 78.50, "topYear": 13, "boardingPay": "Yes (boarding pay adopted 2025)", "monthlyGuaranteeHrs": 75},
    {"airline": "JetBlue Airways", "ticker": "JBLU", "union": "TWU 579", "year1Hr": 31.50, "topScaleHr": 69.50, "topYear": 13, "boardingPay": "Standard block-hour structure", "monthlyGuaranteeHrs": 70},
    {"airline": "Frontier Airlines", "ticker": None, "union": "AFA-CWA", "year1Hr": 28.00, "topScaleHr": 61.00, "topYear": 13, "boardingPay": "Standard block-hour structure", "monthlyGuaranteeHrs": 75},
    {"airline": "SkyWest Airlines", "ticker": None, "union": "SIA (In-house)", "year1Hr": 29.50, "topScaleHr": 60.00, "topYear": 13, "boardingPay": "Yes (boarding pay included)", "monthlyGuaranteeHrs": 76},
]


def main() -> int:
    repo = pathlib.Path(__file__).resolve().parent.parent
    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    payload = {
        "schemaVersion": "1.0",
        "dataset": "FlightQuant U.S. Aviation Pay Scales (BLS OEWS, FAA ATC Bands & Airline Union Scales)",
        "verifiedAt": VERIFIED_DATE,
        "generatedAt": now_iso,
        "blsRelease": "May 2025 BLS OEWS",
        "counts": {
            "blsOccupations": len(BLS_OCCUPATIONS),
            "faaAtcLevels": len(FAA_ATC_BANDS),
            "pilotAirlines": len(PILOT_PAY_SCALES),
            "flightAttendantAirlines": len(FLIGHT_ATTENDANT_SCALES),
        },
        "blsOccupations": BLS_OCCUPATIONS,
        "faaAtcBands": FAA_ATC_BANDS,
        "pilotPayScales": PILOT_PAY_SCALES,
        "flightAttendantScales": FLIGHT_ATTENDANT_SCALES,
    }

    serialized = json.dumps(payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in serialized, "Em dash detected in aviation-salaries.json"

    src_out = repo / "src" / "data" / "aviation-salaries.json"
    api_out = repo / "public" / "api" / "v1" / "aviation-salaries.json"
    api_out.parent.mkdir(parents=True, exist_ok=True)
    src_out.write_text(serialized + "\n", encoding="utf-8")
    api_out.write_text(serialized + "\n", encoding="utf-8")

    print(
        f"Wrote aviation-salaries.json: {len(BLS_OCCUPATIONS)} BLS roles, {len(FAA_ATC_BANDS)} FAA ATC bands, "
        f"{len(PILOT_PAY_SCALES)} pilot scales, {len(FLIGHT_ATTENDANT_SCALES)} FA scales"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
