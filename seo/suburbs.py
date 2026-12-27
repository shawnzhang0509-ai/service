#!/usr/bin/env python3
"""Works out seo/data/suburbs.json from open data. No AI and no guessing: a number missing at the source stays null.

  python3 seo/suburbs.py

Stats NZ, 2023 Census by statistical area 2 (CC BY 4.0) and Auckland Council, Special Character Areas Overlay (CC BY 4.0).
"""
import datetime, json, math, os, unicodedata, urllib.parse, urllib.request

STATS = 'https://services2.arcgis.com/vKb0s8tBIA3bdocZ/arcgis/rest/services'
COUNCIL = 'https://services1.arcgis.com/n4yPwebTjJCmXB6W/arcgis/rest/services'
AUCKLAND = '174.55,-37.10,175.05,-36.70'

# The 20 suburbs: the start of their area names, and areas that start the same but are somewhere else.
SUBURBS = {
    'Papatoetoe': [], 'Mount Roskill': [], 'Māngere': ['Māngere Bridge'], 'Mount Wellington': [], 'Remuera': [],
    'Henderson': ['Henderson Valley'], 'Papakura': [], 'Avondale': [], 'Glen Eden': [], 'Takanini': [],
    'New Lynn': [], 'Glenfield': [], 'Epsom': [], 'Te Atatū South': [], 'Mount Eden': [], 'Ōtāhuhu': [],
    'Te Atatū Peninsula': [], 'Ōtara': [], 'Blockhouse Bay': [], 'Ponsonby': [],
}
# Over the harbour from the rest, so next to none of them.
NORTH_SHORE = {'glenfield'}
SHORT = {'Mount Roskill': 'Mt Roskill', 'Mount Wellington': 'Mt Wellington', 'Mount Eden': 'Mt Eden'}


def get(url, **params):
    data = urllib.parse.urlencode(params | {'f': 'json'}).encode()
    r = json.load(urllib.request.urlopen(urllib.request.Request(url, data, {'User-Agent': 'Mozilla/5.0'}), timeout=120))
    if 'error' in r:
        raise SystemExit(f'{url}: {r["error"]}')
    return r


def rows(url, **params):
    out = []
    while True:
        r = get(url + '/query', outSR=4326, resultOffset=len(out), resultRecordCount=200, **params)
        out += r['features']
        if not r.get('exceededTransferLimit'):
            return out


def layer(name, n):
    """Every Auckland area of a census layer, its columns under their full names."""
    url = f'{STATS}/{name}/FeatureServer/{n}'
    names = {f['name']: f['alias'] for f in get(url)['fields']}
    found = rows(url, where='1=1', geometry=AUCKLAND, geometryType='esriGeometryEnvelope', inSR=4326,
                 outFields='*', returnGeometry='false')
    return {f['attributes']['SA22023_V1_00']: {names[k]: v for k, v in f['attributes'].items()} for f in found}


def column(table, codes, subject, topic, value):
    """The 2023 count, summed over the suburb's areas. None when an area is missing or suppressed."""
    want = f'Subject pop: {subject}, Year: 2023, Measure: Count, Var1: {topic} ({value})'
    got = [table[c][want] for c in codes]
    return None if any(v is None or v < 0 for v in got) else sum(got)


def inside(x, y, rings):
    odd = False
    for ring in rings:
        for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                odd = not odd
    return odd


def box(rings):
    xs, ys = [p[0] for r in rings for p in r], [p[1] for r in rings for p in r]
    return min(xs), min(ys), max(xs), max(ys)


def covered(areas, zones, step=0.0006):
    """Share of the suburb's land under the overlay, and its middle, from a grid of points about 60 m apart."""
    hits = total = sx = sy = 0
    zones = [(z, box(z)) for z in zones]
    for rings in areas:
        x0, y0, x1, y1 = box(rings)
        for i in range(int((x1 - x0) / step) + 1):
            for j in range(int((y1 - y0) / step) + 1):
                x, y = x0 + (i + .5) * step, y0 + (j + .5) * step
                if inside(x, y, rings):
                    total += 1; sx += x; sy += y
                    hits += any(b[0] <= x <= b[2] and b[1] <= y <= b[3] and inside(x, y, z) for z, b in zones)
    return hits / total, (sx / total, sy / total)


def slug(name):
    return unicodedata.normalize('NFD', name).encode('ascii', 'ignore').decode().lower().replace(' ', '-')


def share(part, whole):
    return None if part is None or not whole else round(100 * part / whole)


people = layer('2023_Census_population_change_by_SA2', 2)
homes = layer('2023_Census_totals_by_topic_for_dwellings_by_SA2', 1)
tenure = layer('2023_Census_housing_data_by_SA2', 1)
name_of = 'Statistical area 2 (SA2) 2023 name'
overlay = [f['geometry']['rings'] for f in rows(
    f'{COUNCIL}/Special_Character_Areas_Overlay_Residential_and_Business/FeatureServer/0',
    where='TYPE IN (1,2,3,4,5)', outFields='OBJECTID', returnGeometry='true')]

out = {}
OPD, HH = 'Occupied private dwellings', 'Households in occupied private dwellings'
for full, other in SUBURBS.items():
    codes = [c for c, a in people.items() if a[name_of].startswith(full) and not any(a[name_of].startswith(o) for o in other)
             and 'Industrial' not in a[name_of]]
    pop = sum(people[c]['Subject pop: Census usually resident population, Year: 2023, Measure: Count, Var1: Census usually resident population (Total)'] for c in codes)
    beds = [column(homes, codes, OPD, 'Number of bedrooms', f'{n} bedroom{s}') for n, s in
            (('One', ''), ('Two', 's'), ('Three', 's'), ('Four', 's'), ('Five or more', 's'))]
    stated = column(homes, codes, OPD, 'Number of bedrooms', 'Total stated')
    private = column(homes, codes, 'Occupied dwellings', 'Dwelling type', 'Private dwelling')
    house = column(homes, codes, 'Occupied dwellings', 'Dwelling type', 'Separate house')
    joined = column(homes, codes, 'Occupied dwellings', 'Dwelling type', 'Joined dwelling')
    rented = column(tenure, codes, HH, 'Tenure of household', 'Not owned')
    known = column(tenure, codes, HH, 'Tenure of household', 'Total stated')
    gas = column(homes, codes, OPD, 'Fuel types used to heat dwellings', 'Gas')
    fuel = column(homes, codes, OPD, 'Fuel types used to heat dwellings', 'Total stated')
    shape = [f['geometry']['rings'] for f in rows(f'{STATS}/Statistical_Area_2_2023/FeatureServer/0',
             where='SA22023_V1_00 IN (%s)' % ','.join(f"'{c}'" for c in codes), outFields='OBJECTID', returnGeometry='true')]
    old, middle = covered(shape, overlay)
    name = SHORT.get(full, full)
    out[slug(name)] = {
        'name': name, 'people': pop, 'homes': private,
        'house': share(house, private), 'joined': share(joined, private),
        'beds': [share(b, stated) for b in beds], 'rented': share(rented, known), 'gasHeat': share(gas, fuel),
        'character': round(100 * old), 'middle': [round(middle[0], 4), round(middle[1], 4)],
        'areas': [people[c][name_of] for c in codes],
    }

for s in out.values():
    x, y = s.pop('middle')
    s['_at'] = (x * math.cos(math.radians(36.9)), y)
for k, s in out.items():
    # degrees of latitude: 0.055 is about 6 km
    far = {o: math.dist(s['_at'], out[o]['_at']) for o in out if o != k and (o in NORTH_SHORE) == (k in NORTH_SHORE)}
    s['near'] = sorted((o for o in far if far[o] < 0.055), key=far.get)[:3]
for s in out.values():
    del s['_at']

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'suburbs.json')
json.dump({'read': datetime.date.today().isoformat(), 'suburbs': out}, open(path, 'w'), ensure_ascii=False, indent=1)
for k, s in sorted(out.items(), key=lambda x: -x[1]['people']):
    print(k, s['people'], 'house', s['house'], 'joined', s['joined'], 'beds', s['beds'], 'rent', s['rented'], 'gas', s['gasHeat'], 'char', s['character'], s['near'], len(s['areas']))
