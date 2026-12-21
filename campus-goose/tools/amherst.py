"""Build the area around UB North from four OSM XML extracts and USGS 3DEP.
See README for bounding boxes, dependencies, sources and reproduction steps.
"""
import argparse
from collections import defaultdict
import json
import math
from pathlib import Path
from osm import read_osm

import numpy as np
import shapely as sh
from roof_heights import SRC, X, Y, tiles, points

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('maps', type=Path)
parser.add_argument('lidar', type=Path)
parser.add_argument('--expand', action='store_true', help='Build the outer districts after amherst.json')
args = parser.parse_args()
clip = sh.box(-1860, -1750, 1520, 1470)
core = sh.box(-807, -1140, 766, 259)
old = json.loads((SRC / 'north.json').read_text())
if args.expand:
    core = clip
    clip = sh.box(-3320, -1750, 1900, 2050)
    inner = json.loads((SRC / 'amherst.json').read_text())
    for k in ('structures', 'roads', 'paving', 'woods', 'lake', 'trees', 'lamps', 'seats', 'lots'):
        old[k] += inner[k]
outside = clip.difference(core)
seen = {s[4] for s in old['structures']}
output = defaultdict(list)


nodes, ways, rels, landmarks = read_osm(args.maps, args.expand)


def polygons(g, tolerance=.18, minimum=1):
    for poly in sh.get_parts(sh.set_precision(g.simplify(tolerance), .01)):
        if poly.geom_type != 'Polygon' or poly.area < minimum:
            continue
        poly = sh.orient_polygons(poly)
        yield [list(r.coords)[:-1] for r in [poly.exterior, *poly.interiors]]


# Reuse the campus height workflow at a lower density. Group by 100 m tiles
# so many small footprints don't each have to scan the entire cloud.
args.lidar.mkdir(parents=True, exist_ok=True)
window = (X-2590, Y-2040, X+2100, Y+2410)
if args.expand:
    window = (X-4675, Y-2870, X+2670, Y+2410)


def crop(tile):
    points4 = points(tile, clip.bounds)
    if args.expand:
        # Retain a strip inside the old boundary for local ground levels.
        u, v = points4[:2]
        points4 = points4[:, (u < -1825) | (u > 1485) | (v > 1435)]
    return points4


cloud = np.column_stack([crop(f) for f in tiles(args.lidar, window, 9)])
cells = np.floor(cloud[:2] / 100).astype(int)
keys = cells[0] * 100 + cells[1]
order = np.argsort(keys)
keys = keys[order]
cloud = cloud[:, order]
del order, cells


def height(poly, levels):
    outer = poly.buffer(12).difference(poly)
    x0, z0, x1, z1 = [math.floor(p/100) for p in outer.bounds]
    ids = [i*100+j for i in range(x0, x1+1) for j in range(z0, z1+1)]
    x, z, h, c = np.column_stack([cloud[:, a:b] for a, b in
        zip(keys.searchsorted(ids), keys.searchsorted(ids, side='right'))])
    ground = h[(c == 2) & sh.contains_xy(outer, x, z)]
    roof = h[(c == 1) & sh.contains_xy(poly.buffer(-1.3), x, z)]
    if len(ground) < 12 or len(roof) < 18:
        return None
    middle = np.median(roof)
    value = middle - np.median(ground)
    if not 2.8 <= value <= 60 or np.mean(abs(roof-middle) < 1.1) < .6:
        return None
    if levels and not 2.45*levels <= value <= 5*levels+3:
        return None
    return round(float(value), 1)


def building(key, t, poly):
    if key in seen or not clip.intersects(poly):
        return
    if args.expand and not outside.intersects(poly):
        return
    kind = t['building']
    if kind in ['no', 'construction']:
        return
    name = t.get('name', '')
    if key == '639167198':
        name = 'Sweet Home High School'
    if t.get('tourism') == 'hotel' or 'Suites' in name or 'Marriott' in name:
        kind = 'hotel'
    if args.expand and ('shop' in t or t.get('amenity') in ['restaurant', 'fast_food', 'cafe']):
        kind = 'retail'
    if kind == 'yes' and poly.area < 260:
        kind = 'house' if poly.area > 70 else 'shed'
    levels = int(float(t.get('building:levels', 0)))
    for p, *holes in polygons(poly, .15, 4):
        # Keep the complete footprint even where it extends beyond the playable edge.
        h = height(sh.Polygon(p, holes), levels)
        output['structures'].append([name, levels, 0, p, key, holes, kind, h])
    seen.add(key)


for t, members in rels.values():
    if not t.get('building') or t.get('type') != 'multipolygon':
        continue
    holes = [ways[i][0] for i, role in members if role == 'inner' and i in ways]
    for i, role in members:
        if i in ways and role == 'outer':
            p = ways[i][0]
            building(i, t, sh.Polygon(p, [h for h in holes if sh.Polygon(p).covers(sh.Polygon(h))]).buffer(0))

areas = defaultdict(list)
for t, members in rels.values():
    if t.get('amenity') == 'parking':
        holes = [ways[i][0] for i, role in members if role == 'inner' and i in ways]
        for i, role in members:
            if role == 'outer' and i in ways:
                areas['lots'].append(sh.Polygon(ways[i][0], holes).buffer(0))
water = defaultdict(list)
footpaths = {'footway', 'path', 'cycleway', 'steps', 'pedestrian'}
roads = {'secondary', 'tertiary', 'unclassified', 'service', 'residential',
         'motorway', 'trunk', 'primary', 'living_street', 'track'}
for key, (p, t) in ways.items():
    if len(p) < 2 or not clip.intersects(sh.LineString(p)):
        continue
    closed = len(p) > 3 and p[0] == p[-1]
    if closed:
        poly = sh.Polygon(p).buffer(0)
        if 'building' in t:
            building(key, t, poly)
            continue
        if t.get('natural') == 'water' or key == '914518291':
            water[t.get('name', 'Pond')].append(poly)
        if t.get('natural') == 'wood' or t.get('landuse') == 'forest':
            areas['woods'].append(poly)
        if t.get('amenity') == 'parking' or t.get('landuse') == 'retail':
            areas['lots'].append(poly)
        if t.get('landuse') == 'grass':
            areas['grass'].append(poly)
        if t.get('leisure') == 'pitch' and outside.covers(poly):
            sport = t.get('sport', 'field')
            for shape in polygons(poly, .12):
                output['fields'].append([sport, shape])
        if not args.expand and (t.get('golf') in ('green', 'bunker', 'tee') or t.get('leisure') == 'golf_course'):
            for shape in polygons(poly.intersection(clip), .3):
                output['golf'].append([t.get('golf', 'course'), shape])
    h = t.get('highway', '')
    if not h or t.get('indoor') == 'yes' or t.get('tunnel') or t.get('layer') == '1' and t.get('covered') == 'yes':
        continue
    if closed and t.get('area') == 'yes':
        areas['paving'].append(poly)
    elif h in roads or h in footpaths or h.endswith('_link'):
        width = 10.8
        if h in footpaths:
            width = 2.55
        elif h == 'service' or h.endswith('_link'):
            width = 5 if t.get('service') == 'parking_aisle' else 6.6
        elif h in ['track', 'living_street']:
            width = 4
        elif h == 'residential':
            width = 7.8
        elif h in ['motorway', 'primary', 'trunk']:
            width = max(9, 3.6*int(t.get('lanes', 3)))
        line = sh.LineString(p)
        # A mapped aisle also implies a row of parking bays on either side.
        if t.get('service') == 'parking_aisle' and not core.intersects(line):
            areas['lots'].append(line.buffer(7.5, cap_style='flat'))
        areas['paving' if h in footpaths else 'roads'].append(line.buffer(width/2, quad_segs=3))
        if h in ('primary', 'secondary', 'tertiary') and t.get('oneway') != 'yes':
            for part in sh.get_parts(line.intersection(outside)):
                if part.length > .3:
                    output['lines'].append(list(part.simplify(.25).coords))

def original(k):
    return sh.union_all([sh.Polygon(p, holes).buffer(0) for p, *holes in old[k]])


# Subtract the original surfaces before triangulation to keep plaza edits and
# avoid coplanar layers. Subdivide long connected roads for frustum culling.
merged = {k: sh.union_all(v).intersection(outside) for k, v in areas.items()}
merged['lots'] = merged['lots'].difference(merged['grass'])
merged['paving'] = merged['paving'].difference(merged['roads'])
for k in ['roads', 'paving', 'lots', 'woods']:
    delta = merged[k].difference(original(k)).simplify(.16)
    for x in range(-3600 if args.expand else -2000, 2000 if args.expand else 1600, 400):
        for z in range(-2000, 2400 if args.expand else 1600, 400):
            tile = delta.intersection(sh.box(x, z, x+400, z+400))
            output[k].extend(polygons(tile, .08, .5))

# Both banks of the creek in OSM relation 4056804 meet downstream. Close
# them upstream beyond the extract, then keep all the bridge decks dry.
bank = []
for i in ['1059397962', '1059397958', '100541050', '1059397959']:
    segment = ways[i][0][::-1]
    assert not bank or bank[-1] == segment[0]
    bank.extend(segment[1:] if bank else segment)
water['Ellicott Creek'].append(sh.Polygon(bank).buffer(0))
dry = sh.union_all([original('lake'), original('roads'), original('paving'),
                    merged['roads'], merged['paving']]).buffer(.28)
for name, shapes in water.items():
    for shape in polygons(sh.union_all(shapes).intersection(outside if args.expand else clip).difference(dry), .15, 5):
        output['lake'].append(shape)
        output['waters'].append(name)

for k, tag, value in [('trees', 'natural', 'tree'), ('lamps', 'highway', 'street_lamp'), ('seats', 'amenity', 'bench')]:
    existing = {tuple(p) for p in old[k]}
    for key, t in landmarks.items():
        pt = nodes[key]
        if t.get(tag) == value and pt not in existing and outside.contains(sh.Point(pt)):
            output[k].append(pt)



# A golf course land-use boundary includes its ponds. The playing surface
# must stop at the actual shoreline so it cannot cover swimmable water.
lakes = sh.union_all([sh.Polygon(p, holes) for p, *holes in output['lake']+old['lake']])
output['golf'] = [[kind, shape] for kind, (p, *holes) in output['golf']
                  for shape in polygons(sh.Polygon(p, holes).difference(lakes.buffer(.2)), .08)]

# Space parked cars beside tagged aisles only. Clear the travel groups and
# skip any candidate bay that intersects a path, building or another car.
lots = merged['lots'].difference(merged['paving']).difference(merged['roads']).difference(lakes)
buildings = sh.STRtree([sh.Polygon(row[3]) for row in output['structures']+old['structures']])
sh.prepare(lots)
used = []
for key, (line, t) in ways.items():
    if args.expand or t.get('service') != 'parking_aisle' or int(key) % 3:
        continue
    for (x, z), (u, v) in zip(line, line[1:]):
        length = math.hypot(u-x, v-z)
        if length < 30 or length > 270:
            continue
        a, b = (u-x)/length, (v-z)/length
        side = 1 if int(key) % 2 else -1
        for dist in range(8, int(length)-7, 18):
            cx, cz = x+dist*a-b*5*side, z+dist*b+a*5*side
            if not outside.contains(sh.Point(cx, cz)):
                continue
            car = sh.Polygon([(cx+i*a-j*b, cz+i*b+j*a) for i, j in
                              [(-1,-2.27), (1,-2.27), (1,2.27), (-1,2.27)]])
            if not lots.covers(car) or len(buildings.query(car)):
                continue
            if any(math.hypot(cx-i, cz-j)<8 for i, j in used):
                continue
            used.append((cx, cz))
            output['parking'].append([round(cx, 2), round(cz, 2), round(math.atan2(-b, a), 4)])

# Much of Amherst has no individual tree tagging. Use clusters of high,
# uneven returns to approximate stands, keeping mapped trees and clearances.
x, z, h, c = cloud
cell = ((x+(3600 if args.expand else 2000))//12*(360 if args.expand else 320)+(z+1800)//12).astype(int)
size = int(cell.max()+1)
def count(mask):
    return np.bincount(cell[mask], minlength=size)

ground = c == 2
low = np.bincount(cell[ground], h[ground], minlength=size) / np.maximum(1, count(ground))
high = (c == 1) & (h-low[cell] > 6) & (h-low[cell] < 23)
n = count(high)
def average(values):
    return np.bincount(cell[high], values[high], minlength=size) / np.maximum(1, n)

ids = (count(ground) >= 3) & (n >= 6) & (average(h*h)-average(h)**2 > 2.25)
trees = sh.points(average(x)[ids], average(z)[ids])
# An upper return from each uneven cluster estimates the crown. Limit
# its height to a plausible range where branches overlap in the cell.
peak = np.zeros(size)
np.maximum.at(peak, cell[high], h[high]-low[cell[high]])
heights = np.minimum(peak, average(h)-low+5)[ids]
clear = sh.union_all([outside.boundary.buffer(8), merged['roads'], merged['paving'],
                      merged['lots'], merged['woods'], original('woods'), original('lake'),
                      *[sh.Polygon(p, holes) for p, *holes in output['lake']],
                      *[sh.Polygon(row[3], row[5] if len(row)>5 else []) for row in old['structures']+output['structures']],
                      *[sh.Polygon(p, holes) for _, (p, *holes) in output['fields']]])
clear = clear.buffer(3)
near = sh.STRtree(sh.points(old['trees']+output['trees']))
sh.prepare(clear)
keep = sh.contains(outside, trees) & ~sh.contains(clear, trees)
for pt, height in zip(trees[keep], heights[keep]):
    if not len(near.query(pt, predicate='dwithin', distance=9)):
        output['stands'].append((round(pt.x, 1), round(pt.y, 1), round(float(height), 1)))

output['credit'] = old['credit'] + ' · Roof estimates from USGS 3DEP, NY_3County_2019'
print({k: len(v) for k, v in output.items()})
print(sum(row[-1] is not None for row in output['structures']), 'roof measurements')
(SRC / ('district.json' if args.expand else 'amherst.json')).write_text(json.dumps(output, separators=(',', ':'))+'\n')
