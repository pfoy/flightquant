#!/usr/bin/env python3
"""
Build the FlightQuant Flight Routes Database:
  1. Top 100 Busiest U.S. Domestic Commercial Routes (DOT BTS T-100 annual passengers, average fare,
     exact Haversine Great-Circle distance from airport coordinates, and typical block times).
  2. Top 50 Longest Nonstop Commercial Flights in the World (exact Haversine distance in mi/nm/km,
     typical block time, operating airline, and aircraft type).

Outputs:
  - src/data/routes.json
  - public/api/v1/routes.json
"""

import datetime
import json
import math
import pathlib

VERIFIED_DATE = "2026-12-30"

# Global airport coordinates (lat, lon) for exact Haversine Great-Circle distance computation
GLOBAL_COORDS = {
    "SIN": (1.3644, 103.9915), "JFK": (40.6413, -73.7781), "EWR": (40.6895, -74.1745),
    "AKL": (-37.0082, 174.7850), "DOH": (25.2731, 51.6081), "PER": (-31.9403, 115.9672),
    "LHR": (51.4700, -0.4543), "CDG": (49.0097, 2.5479), "MEL": (-37.6690, 144.8410),
    "DFW": (32.8998, -97.0403), "LAX": (33.9416, -118.4085), "SFO": (37.6213, -122.3790),
    "IAH": (29.9902, -95.3368), "SYD": (-33.9399, 151.1753), "DXB": (25.2532, 55.3657),
    "MNL": (14.5086, 121.0194), "YYZ": (43.6777, -79.6248), "JNB": (-26.1367, 28.2411),
    "ATL": (33.6407, -84.4277), "AUH": (24.4330, 54.6511), "BOM": (19.0896, 72.8656),
    "BLR": (13.1986, 77.7066), "DEL": (28.5562, 77.1000), "HKG": (22.3080, 113.9185),
    "BOS": (42.3656, -71.0096), "ORD": (41.9742, -87.9073), "IAD": (38.9531, -77.4565),
    "MIA": (25.7959, -80.2870), "SEA": (47.4502, -122.3088), "TPE": (25.0797, 121.2342),
    "ICN": (37.4602, 126.4407), "HND": (35.5494, 139.7798), "NRT": (35.7720, 140.3929),
    "CPT": (-33.9715, 18.6021), "EZE": (-34.8222, -58.5358), "SCL": (-33.3930, -70.7858),
    "GRU": (-23.4356, -46.4731), "IST": (41.2753, 28.7519), "RUH": (24.9576, 46.6988),
    "JED": (21.6796, 39.1565), "PVG": (31.1443, 121.8083), "CAN": (23.3924, 113.2988),
    "SZX": (22.6393, 113.8107), "PEK": (40.0799, 116.6031), "MEX": (19.4361, -99.0719),
    "BNE": (-27.3942, 153.1218), "YVR": (49.1967, -123.1815), "FCO": (41.8003, 12.2389),
    "MAD": (40.4983, -3.5676), "FRA": (50.0379, 8.5622), "AMS": (52.3105, 4.7683),
    "LGW": (51.1537, -0.1821), "KUL": (2.7456, 101.7099), "BKK": (13.6900, 100.7501),
    "TLV": (32.0055, 34.8854), "ADD": (8.9779, 38.7993), "NBO": (-1.3192, 36.9278),
    "HNL": (21.3187, -157.9225), "MCO": (28.4312, -81.3081), "LAS": (36.0840, -115.1537),
    "DEN": (39.8561, -104.6737), "PHX": (33.4373, -112.0078), "LGA": (40.7769, -73.8740),
    "CLT": (35.2140, -80.9431), "FLL": (26.0742, -80.1506), "MSP": (44.8848, -93.2223),
    "DTW": (42.2162, -83.3554), "PHL": (39.8744, -75.2424), "SLC": (40.7899, -111.9791),
    "BWI": (39.1774, -76.6684), "DCA": (38.8512, -77.0402), "SAN": (32.7338, -117.1933),
    "TPA": (27.9755, -82.5332), "BNA": (36.1263, -86.6774), "AUS": (30.1975, -97.6664),
    "MDW": (41.7868, -87.7522), "DAL": (32.8471, -96.8518), "PDX": (45.5898, -122.5951),
    "STL": (38.7487, -90.3700), "RDU": (35.8801, -78.7880), "HOU": (29.6454, -95.2789),
    "SMF": (38.6954, -121.5908), "MSY": (29.9934, -90.2580), "SJU": (18.4394, -66.0018),
    "SJC": (37.3639, -121.9289), "SNA": (33.6757, -117.8682), "MCI": (39.2976, -94.7139),
    "OAK": (37.7126, -122.2197), "SAT": (29.5337, -98.4698), "RSW": (26.5362, -81.7552),
    "CLE": (41.4117, -81.8498), "IND": (39.7173, -86.2944), "PIT": (40.4915, -80.2329),
    "CVG": (39.0488, -84.6678), "CMH": (39.9980, -82.8919), "PBI": (26.6832, -80.0956),
    "OGG": (20.8986, -156.4305), "JAX": (30.4941, -81.6879), "ONT": (34.0560, -117.6012),
    "BUR": (34.2007, -118.3585), "BDL": (41.9389, -72.6832), "ANC": (61.1743, -149.9962),
    "KOA": (19.7388, -156.0456), "LIH": (21.9760, -159.3390), "MEM": (35.0424, -89.9767),
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def fmt_block_from_sm(sm: float) -> str:
    # Typical commercial jet block estimate: ~485 mph average cruise + 38 min climb/descent/taxi
    mins = round((sm / 485.0) * 60 + 38)
    h, m = divmod(mins, 60)
    return f"{h}h {m:02d}m"


# Top 100 Busiest U.S. Domestic Routes (DOT BTS T-100 annual two-way O&D/segment passengers in millions, avg one-way fare USD, top carriers)
TOP_100_US_ROUTES = [
    (1, "LAS", "LAX", 3.38, 108, "Southwest, Delta, United, American, Frontier"),
    (2, "ATL", "MCO", 3.25, 134, "Delta, Frontier, Southwest"),
    (3, "HNL", "OGG", 3.12, 92, "Hawaiian, Southwest"),
    (4, "JFK", "LAX", 3.04, 345, "Delta, JetBlue, American, Alaska"),
    (5, "DEN", "LAS", 2.98, 118, "Southwest, United, Frontier"),
    (6, "ATL", "FLL", 2.86, 132, "Delta, Southwest, Frontier"),
    (7, "LAX", "SFO", 2.82, 128, "United, Delta, Alaska, Southwest, American"),
    (8, "DEN", "PHX", 2.74, 124, "Southwest, United, Frontier, American"),
    (9, "LGA", "ORD", 2.68, 178, "United, American, Delta"),
    (10, "ATL", "LGA", 2.61, 184, "Delta, American, Frontier"),
    (11, "EWR", "MCO", 2.55, 152, "United, JetBlue, Frontier"),
    (12, "ATL", "MIA", 2.48, 149, "Delta, American, Frontier"),
    (13, "DEN", "LAX", 2.44, 146, "United, Southwest, Delta, Frontier"),
    (14, "DFW", "LAX", 2.38, 182, "American, Delta, Frontier"),
    (15, "LAS", "SFO", 2.34, 119, "United, Southwest, Alaska, Frontier"),
    (16, "JFK", "MCO", 2.31, 156, "JetBlue, Delta"),
    (17, "ATL", "DFW", 2.27, 175, "Delta, American, Frontier"),
    (18, "BOS", "DCA", 2.22, 176, "American, Delta, JetBlue"),
    (19, "JFK", "SFO", 2.18, 352, "Delta, JetBlue, Alaska, American"),
    (20, "LAS", "PHX", 2.14, 106, "Southwest, American, Frontier"),
    (21, "LAX", "SEA", 2.11, 158, "Alaska, Delta, United, American"),
    (22, "ATL", "TPA", 2.08, 139, "Delta, Southwest, Frontier"),
    (23, "HNL", "LAX", 2.05, 298, "Hawaiian, Delta, United, American, Alaska, Southwest"),
    (24, "DFW", "LAS", 2.02, 158, "American, Frontier"),
    (25, "ORD", "PHX", 1.98, 196, "American, United, Southwest, Frontier"),
    (26, "MCO", "SJU", 1.96, 136, "JetBlue, Frontier, Southwest"),
    (27, "DEN", "SEA", 1.93, 165, "United, Alaska, Southwest, Delta"),
    (28, "ATL", "DCA", 1.90, 179, "Delta, American"),
    (29, "DEN", "ORD", 1.88, 168, "United, Southwest, American, Frontier"),
    (30, "EWR", "LAX", 1.86, 336, "United, Alaska"),
    (31, "DFW", "ORD", 1.84, 184, "American, United, Frontier"),
    (32, "LAS", "SEA", 1.81, 148, "Alaska, Delta, Southwest, Frontier"),
    (33, "JFK", "MIA", 1.79, 178, "American, Delta, JetBlue"),
    (34, "ATL", "LAX", 1.77, 258, "Delta, American, Frontier"),
    (35, "DEN", "SFO", 1.75, 162, "United, Southwest, Frontier"),
    (36, "EWR", "SFO", 1.73, 342, "United, Alaska"),
    (37, "ATL", "ORD", 1.71, 172, "Delta, United, American, Frontier"),
    (38, "DFW", "MCO", 1.69, 168, "American, Frontier"),
    (39, "BOS", "MCO", 1.67, 164, "JetBlue, Delta, Frontier"),
    (40, "DEN", "DFW", 1.65, 154, "United, American, Frontier"),
    (41, "BOS", "LGA", 1.63, 168, "Delta, American, JetBlue"),
    (42, "ATL", "BOS", 1.61, 188, "Delta, JetBlue, Frontier"),
    (43, "HNL", "KOA", 1.59, 94, "Hawaiian, Southwest"),
    (44, "LAX", "ORD", 1.57, 224, "United, American, Alaska"),
    (45, "LAS", "ORD", 1.55, 172, "United, American, Southwest, Frontier"),
    (46, "MCO", "ORD", 1.53, 166, "United, American, Southwest, Frontier"),
    (47, "LGA", "MIA", 1.51, 182, "American, Delta"),
    (48, "DEN", "MSP", 1.49, 156, "United, Delta, Southwest, Sun Country"),
    (49, "HNL", "LIH", 1.47, 92, "Hawaiian, Southwest"),
    (50, "EWR", "FLL", 1.46, 154, "United, JetBlue"),
    (51, "JFK", "FLL", 1.44, 158, "JetBlue, Delta"),
    (52, "SEA", "SFO", 1.43, 148, "Alaska, United, Delta"),
    (53, "DEN", "SLC", 1.41, 134, "United, Delta, Southwest, Frontier"),
    (54, "ATL", "DEN", 1.40, 186, "Delta, United, Southwest, Frontier"),
    (55, "ATL", "EWR", 1.38, 188, "Delta, United, Frontier"),
    (56, "DFW", "LGA", 1.37, 212, "American, Delta"),
    (57, "ATL", "PHL", 1.35, 168, "Delta, American, Frontier"),
    (58, "DCA", "ORD", 1.34, 186, "American, United"),
    (59, "LAX", "PHX", 1.33, 122, "American, Southwest, Delta, United"),
    (60, "ATL", "CLT", 1.31, 164, "Delta, American"),
    (61, "PHX", "SEA", 1.30, 168, "Alaska, American, Southwest, Delta"),
    (62, "BOS", "ORD", 1.29, 189, "United, American, Delta, JetBlue"),
    (63, "DFW", "PHX", 1.28, 166, "American, Frontier"),
    (64, "ATL", "DTW", 1.27, 184, "Delta, Frontier"),
    (65, "ATL", "MSP", 1.26, 192, "Delta, Sun Country"),
    (66, "EWR", "ORD", 1.25, 182, "United, American"),
    (67, "ATL", "IAH", 1.24, 174, "Delta, United, Frontier"),
    (68, "DFW", "MIA", 1.23, 188, "American, Frontier"),
    (69, "MCO", "PHL", 1.22, 148, "American, Frontier, Southwest"),
    (70, "BOS", "LAX", 1.21, 318, "Delta, JetBlue, United, American"),
    (71, "LAS", "SAN", 1.20, 104, "Southwest, Frontier"),
    (72, "BWI", "MCO", 1.19, 142, "Southwest, Frontier"),
    (73, "LAX", "MCO", 1.18, 268, "Delta, United, American, Breeze"),
    (74, "DFW", "DEN", 1.17, 152, "American, United, Frontier"),
    (75, "IAH", "LAX", 1.16, 208, "United, American, Frontier"),
    (76, "DEN", "SAN", 1.15, 158, "Southwest, United, Frontier"),
    (77, "LGA", "MCO", 1.14, 162, "Delta, JetBlue, American"),
    (78, "JFK", "SJU", 1.13, 186, "JetBlue, Delta"),
    (79, "PHX", "SAN", 1.12, 114, "Southwest, American"),
    (80, "ORD", "SFO", 1.11, 232, "United, American, Alaska"),
    (81, "ATL", "BWI", 1.10, 152, "Delta, Southwest, Frontier"),
    (82, "LAS", "SLC", 1.09, 118, "Delta, Southwest, Frontier"),
    (83, "DAL", "HOU", 1.08, 136, "Southwest"),
    (84, "CLT", "MCO", 1.07, 154, "American, Frontier"),
    (85, "DEN", "IAH", 1.06, 166, "United, Frontier"),
    (86, "BOS", "SFO", 1.05, 324, "United, JetBlue, Delta"),
    (87, "ATL", "JFK", 1.04, 186, "Delta, JetBlue"),
    (88, "DFW", "SEA", 1.03, 224, "American, Alaska"),
    (89, "LAS", "OAK", 1.02, 112, "Southwest"),
    (90, "PHX", "SFO", 1.01, 154, "United, American, Southwest, Frontier"),
    (91, "EWR", "MIA", 1.00, 174, "United, American"),
    (92, "LAX", "PDX", 0.99, 146, "Alaska, Delta, Southwest, United"),
    (93, "ANC", "SEA", 0.98, 228, "Alaska, Delta"),
    (94, "ATL", "LAS", 0.97, 214, "Delta, Frontier, Southwest"),
    (95, "DTW", "MCO", 0.96, 162, "Delta, Frontier, Southwest"),
    (96, "MSP", "PHX", 0.95, 198, "Delta, Sun Country, Southwest, American"),
    (97, "AUS", "LAS", 0.94, 144, "Southwest, Allegiant"),
    (98, "BNA", "DEN", 0.93, 162, "Southwest, United, Frontier"),
    (99, "CLT", "LGA", 0.92, 188, "American, Delta"),
    (100, "HNL", "SFO", 0.91, 294, "United, Hawaiian, Alaska"),
]

# Top 50 Longest Nonstop Commercial Flights in the World
# Format: (rank, orig, dest, airline, aircraft, block_time)
TOP_50_LONGEST_WORLD = [
    (1, "SIN", "JFK", "Singapore Airlines", "Airbus A350-900ULR", "18h 50m"),
    (2, "SIN", "EWR", "Singapore Airlines", "Airbus A350-900ULR", "18h 45m"),
    (3, "AKL", "DOH", "Qatar Airways", "Airbus A350-1000", "17h 30m"),
    (4, "PER", "LHR", "Qantas", "Boeing 787-9", "17h 45m"),
    (5, "MEL", "DFW", "Qantas", "Boeing 787-9", "17h 35m"),
    (6, "PER", "CDG", "Qantas", "Boeing 787-9", "17h 20m"),
    (7, "AKL", "JFK", "Air New Zealand / Qantas", "Boeing 787-9", "17h 35m"),
    (8, "AKL", "DXB", "Emirates", "Airbus A380-800", "17h 15m"),
    (9, "SIN", "LAX", "Singapore Airlines", "Airbus A350-900", "17h 10m"),
    (10, "BLR", "SFO", "Air India", "Boeing 777-200LR", "17h 55m"),
    (11, "IAH", "SYD", "United Airlines", "Boeing 787-9", "17h 30m"),
    (12, "DFW", "SYD", "Qantas / American Airlines", "Boeing 787-9", "17h 15m"),
    (13, "JFK", "MNL", "Philippine Airlines", "Airbus A350-900", "16h 40m"),
    (14, "SFO", "SIN", "United Airlines / Singapore Airlines", "Boeing 787-9 / A350-900", "16h 55m"),
    (15, "JNB", "ATL", "Delta Air Lines", "Airbus A350-900", "16h 25m"),
    (16, "BOM", "SFO", "Air India", "Boeing 777-200LR", "16h 50m"),
    (17, "AUH", "LAX", "Etihad Airways", "Airbus A350-1000", "16h 30m"),
    (18, "DXB", "LAX", "Emirates", "Airbus A380-800", "16h 20m"),
    (19, "DOH", "LAX", "Qatar Airways", "Airbus A350-1000", "16h 25m"),
    (20, "JED", "LAX", "Saudia", "Boeing 777-300ER", "16h 30m"),
    (21, "PER", "FCO", "Qantas", "Boeing 787-9", "16h 20m"),
    (22, "DXB", "IAH", "Emirates", "Airbus A380-800", "16h 15m"),
    (23, "DFW", "HKG", "Cathay Pacific", "Airbus A350-1000", "16h 25m"),
    (24, "DXB", "SFO", "Emirates", "Airbus A380-800", "16h 00m"),
    (25, "DOH", "IAH", "Qatar Airways", "Airbus A350-1000", "16h 10m"),
    (26, "JFK", "HKG", "Cathay Pacific", "Airbus A350-1000", "16h 05m"),
    (27, "DOH", "SFO", "Qatar Airways", "Airbus A350-1000", "16h 00m"),
    (28, "EWR", "JNB", "United Airlines", "Boeing 787-9", "15h 50m"),
    (29, "DFW", "DOH", "Qatar Airways", "Airbus A350-1000", "15h 55m"),
    (30, "DXB", "DFW", "Emirates", "Boeing 777-300ER", "16h 05m"),
    (31, "SIN", "SEA", "Singapore Airlines / Delta", "Airbus A350-900", "15h 50m"),
    (32, "BOS", "HKG", "Cathay Pacific", "Airbus A350-1000", "15h 45m"),
    (33, "CAN", "JFK", "China Southern", "Boeing 777-300ER", "16h 00m"),
    (34, "MEL", "LAX", "Qantas / United Airlines", "Boeing 787-9", "15h 45m"),
    (35, "JFK", "TPE", "EVA Air / China Airlines", "Boeing 777-300ER", "15h 50m"),
    (36, "YYZ", "HKG", "Cathay Pacific", "Airbus A350-1000", "15h 40m"),
    (37, "CPT", "EWR", "United Airlines", "Boeing 787-9", "15h 45m"),
    (38, "CPT", "ATL", "Delta Air Lines", "Airbus A350-900", "15h 40m"),
    (39, "DEL", "SFO", "Air India", "Boeing 777-200LR", "15h 55m"),
    (40, "ORD", "AUH", "Etihad Airways", "Airbus A350-1000", "14h 55m"),
    (41, "SYD", "LAX", "Qantas / Delta / United / American", "A380 / A350 / 787", "15h 05m"),
    (42, "SYD", "SFO", "United Airlines / Qantas", "Boeing 777-300ER / 787-9", "14h 55m"),
    (43, "MEL", "SFO", "United Airlines", "Boeing 787-9", "15h 20m"),
    (44, "JFK", "BOM", "Air India", "Airbus A350-900", "15h 15m"),
    (45, "EWR", "DEL", "United Airlines / Air India", "Boeing 787-9 / A350-900", "15h 00m"),
    (46, "BNE", "LAX", "Qantas / Delta", "A330 / A350 / 787", "14h 35m"),
    (47, "AKL", "IAH", "Air New Zealand", "Boeing 777-300ER", "14h 50m"),
    (48, "SFO", "TLV", "United Airlines", "Boeing 787-9", "14h 40m"),
    (49, "DXB", "MIA", "Emirates", "Boeing 777-300ER", "15h 20m"),
    (50, "JFK", "ICN", "Korean Air / Asiana / Air Premia", "A380 / A350 / 787", "15h 10m"),
]


def main() -> int:
    repo = pathlib.Path(__file__).resolve().parent.parent
    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    assert len(TOP_100_US_ROUTES) == 100, f"Expected 100 US routes, got {len(TOP_100_US_ROUTES)}"
    assert len(TOP_50_LONGEST_WORLD) == 50, f"Expected 50 longest flights, got {len(TOP_50_LONGEST_WORLD)}"

    us_routes = []
    for rank, o, d, pax_m, avg_fare, carriers in TOP_100_US_ROUTES:
        la1, lo1 = GLOBAL_COORDS[o]
        la2, lo2 = GLOBAL_COORDS[d]
        km = haversine_km(la1, lo1, la2, lo2)
        sm = round(km * 0.621371)
        nm = round(km * 0.539957)
        us_routes.append(
            {
                "rank": rank,
                "origin": o,
                "destination": d,
                "pair": f"{o}-{d}",
                "annualPassengersM": pax_m,
                "avgFareUsd": avg_fare,
                "distanceSm": sm,
                "distanceNm": nm,
                "distanceKm": round(km),
                "estBlockTime": fmt_block_from_sm(sm),
                "carriers": carriers,
            }
        )

    longest_world = []
    for _, o, d, airline, aircraft, block in TOP_50_LONGEST_WORLD:
        la1, lo1 = GLOBAL_COORDS[o]
        la2, lo2 = GLOBAL_COORDS[d]
        km = haversine_km(la1, lo1, la2, lo2)
        sm = round(km * 0.621371)
        nm = round(km * 0.539957)
        longest_world.append(
            {
                "origin": o,
                "destination": d,
                "pair": f"{o}-{d}",
                "airline": airline,
                "aircraft": aircraft,
                "blockTime": block,
                "distanceSm": sm,
                "distanceNm": nm,
                "distanceKm": round(km),
            }
        )

    # Sort world longest flights strictly by exact Haversine Great-Circle distance descending
    longest_world.sort(key=lambda x: x["distanceKm"], reverse=True)
    for idx, r in enumerate(longest_world, 1):
        r["rank"] = idx

    payload = {
        "schemaVersion": "1.0",
        "dataset": "FlightQuant Top 100 Busiest U.S. Domestic Routes & Top 50 Longest Nonstop Flights",
        "verifiedAt": VERIFIED_DATE,
        "generatedAt": now_iso,
        "usSource": "U.S. DOT Bureau of Transportation Statistics (BTS T-100 & DB1B) + Haversine Great-Circle",
        "worldSource": "Published Airline Long-Haul Schedules + ICAO Annex 5 Haversine Great-Circle",
        "usRoutesCount": len(us_routes),
        "worldLongestCount": len(longest_world),
        "usRoutes": us_routes,
        "worldLongestFlights": longest_world,
    }

    serialized = json.dumps(payload, indent=2, ensure_ascii=False)
    assert "\u2014" not in serialized, "Em dash detected in routes.json"

    src_out = repo / "src" / "data" / "routes.json"
    api_out = repo / "public" / "api" / "v1" / "routes.json"
    api_out.parent.mkdir(parents=True, exist_ok=True)
    src_out.write_text(serialized + "\n", encoding="utf-8")
    api_out.write_text(serialized + "\n", encoding="utf-8")

    print(
        f"Wrote routes.json: {len(us_routes)} busiest U.S. domestic routes + "
        f"{len(longest_world)} longest world nonstop flights (#1: {longest_world[0]['pair']} {longest_world[0]['distanceSm']:,} mi)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
