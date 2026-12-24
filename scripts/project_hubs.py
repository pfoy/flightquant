"""Generate offline map geometry from reviewed FAA, NOAA and Natural Earth downloads."""
import csv
import hashlib
import io
import zipfile
import json
import math
from pathlib import Path
import sys


def load(filename, digest):
    data = Path(filename).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Unreviewed source: {filename}')
    return json.loads(data)


def project(lon, lat):
    # Spherical Albers equal-area, standard parallels 29.5 and 45.5.
    sin = lambda angle: math.sin(math.radians(angle))
    n = (sin(29.5) + sin(45.5)) / 2
    c = 1 + sin(29.5) * sin(45.5)
    radius = lambda phi: 1060 * math.sqrt(c - 2 * n * sin(phi)) / n
    angle = n * math.radians(lon + 96)
    return [round(494 + radius(lat) * math.sin(angle), 1),
            round(266 + radius(lat) * math.cos(angle) - radius(38), 1)]


def generate(stations, states, airports):
    paths = {}
    for feature in states['features']:
        code = feature['properties']['postal']
        if code in ('AK', 'HI'):
            continue
        shape = feature['geometry']
        polygons = shape['coordinates']
        if shape['type'] == 'Polygon':
            polygons = [polygons]
        paths[code] = ''.join('M' + ' '.join('%g,%g' % tuple(project(*p)) for p in ring) + 'Z'
                              for polygon in polygons for ring in polygon)
    points = {}
    for row in stations:
        code = row['iataId']
        if row['icaoId'] != 'K' + code or 'METAR' not in row['siteType'] or row['country'] != 'US':
            raise ValueError(code)
        airport = airports[code]
        lat, lon = float(airport['LAT_DECIMAL']), float(airport['LONG_DECIMAL'])
        if (airport['ICAO_ID'] != row['icaoId'] or airport['STATE_CODE'] != row['state']
                or airport['EFF_DATE'] != '2026/11/26'
                or max(abs(lat-row['lat']), abs(lon-row['lon'])) > 0.05):
            raise ValueError(f'Check station match for {code}')
        points[code] = project(lon, lat)
    if len(points) != 15 or len(paths) != 49:
        raise ValueError('Check map coverage')
    return dict(points=points, states=paths)


if __name__ == '__main__':
    stations = load(sys.argv[1], '666473f44127d3d91bb1fd557adf934dccef4f486baf18984c850027a1177786')
    states = load(sys.argv[2], '0067dec6a2c4f9c7a644bf7a9a46163d8d881595953326d0c67d89934190aefe')
    raw = Path(sys.argv[3]).read_bytes()
    if hashlib.sha256(raw).hexdigest() != 'a533327422b14975c7b6a0987df4071cb8615351335e6a7bcf1a24d3b1daaa5e':
        raise ValueError('Unreviewed NASR release')
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        rows = csv.DictReader(io.TextIOWrapper(archive.open('APT_BASE.csv'), encoding='latin1'))
        airports = {r['ARPT_ID']:r for r in rows if r['ICAO_ID']}
    print(json.dumps(generate(stations, states, airports), indent=2, sort_keys=True))
