"""Compile mapped roadside details and derive bay rows along campus parking aisles."""
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

import shapely as sh
from osm import read_osm

src = Path(__file__).resolve().parents[1] / 'src'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('maps', type=Path)
parser.add_argument('--expand', action='store_true')
args = parser.parse_args()
nodes, ways, relations, landmarks = read_osm(args.maps, args.expand)
amherst = json.loads((src / 'amherst.json').read_text())
campus = json.loads((src / 'north.json').read_text())
out = defaultdict(list)
center = sh.box(-807, -1140, 766, 259)
extent = sh.box(-1810, -1670, 1440, 1340)


if args.expand:
    extent = sh.box(-3260, -1670, 1840, 1980)
    district = json.loads((src / 'district.json').read_text())
    for key in ['structures','roads','paving','lots']:
        amherst[key] += district[key]


def area(key):
    return sh.union_all([sh.Polygon(p, holes).buffer(0) for p, *holes in campus[key]+amherst[key]])


roads = area('roads')
walks = area('paving')
lots = area('lots')
streets = []
aisles = []
outer = []
arterial = []
for points, tags in ways.values():
    kind = tags.get('highway')
    if not kind or len(points) < 2 or tags.get('tunnel') or tags.get('area') == 'yes':
        continue
    line = sh.LineString(points)
    if tags.get('service') == 'parking_aisle':
        if center.covers(line):
            aisles.append(line)
        elif extent.intersects(line):
            outer.append(line)
    elif kind in ('motorway', 'trunk') or (kind in ('primary','secondary') and tags.get('oneway') == 'yes'):
        # Draw lane dividers only on mapped one-way carriageways. Keep
        # divided roads distinct from two-way streets and ramps.
        count = int(tags.get('lanes', 3))
        if 2 <= count <= 5:
            arterial.append((line, count))
    if kind in ('primary', 'secondary', 'tertiary', 'residential', 'service', 'unclassified') and tags.get('service') != 'parking_aisle':
        streets.append(line)

# Preserve both surveyed rings of the UB Stadium track, with lane lines
# at equal offsets from its inner edge.
track = {role: sh.Polygon(ways[key][0]) for key, role in relations['3665936'][1]}
for shape in [track['outer'], track['inner']]:
    out['track'].append(list(shape.exterior.coords)[:-1])
for lane in range(1, 8):
    edge = track['inner'].buffer(lane*1.22).intersection(track['outer'].buffer(-.22))
    out['lanes'].append([[round(x, 2), round(z, 2)]
                         for x, z in list(edge.simplify(.13).exterior.coords)[:-1]])

# Keep the active Agrusa site clear of the Lee Loop platform and sidewalk.
for points, tags in ways.values():
    if tags.get('name') == 'Agrusa Hall' and tags.get('landuse') == 'construction':
        site = sh.Polygon(points).intersection(sh.box(-140, -335, -85, -200))
        out['worksite'] = [[round(x, 2), round(z, 2)]
                           for x, z in list(site.simplify(.4).exterior.coords)[:-1]]

tree = sh.STRtree(streets)
crossings = []
for key, tags in landmarks.items():
    x, z = nodes[key]
    pt = sh.Point(x, z)
    if not extent.contains(pt):
        continue
    road = streets[tree.nearest(pt)]
    high = tags.get('highway')
    if high == 'crossing' and road.distance(pt) < .25:
        markings = tags.get('crossing:markings')
        if markings == 'no' or tags.get('crossing') == 'unmarked':
            continue
        if not markings and tags.get('crossing') not in ('marked', 'zebra'):
            continue
        # Follow the centreline normal. Clip to the rendered pavement on campus.
        d = road.project(pt)
        u, v = road.interpolate(max(0, d-3)).coords[0]
        i, j = road.interpolate(d+3).coords[0]
        a = math.atan2(i-u, j-v)
        width = 7.8
        if center.contains(pt):
            dx, dz = 8*math.cos(a), -8*math.sin(a)
            cut = roads.intersection(sh.LineString([(x-dx, z-dz), (x+dx, z+dz)]))
            if cut.is_empty:
                continue
            part = min(sh.get_parts(cut), key=lambda l: l.distance(pt))
            if not 3 < part.length < 15:
                continue
            width = part.length
            x, z = part.centroid.coords[0]
        out['crossings'].append([round(x, 2), round(z, 2), round(a, 4),
                                 round(width-.35, 1), int(markings == 'lines')])
        crossings.append(pt)
    if high == 'bus_stop' and tags.get('name') and road.distance(pt) < 17:
        # A platform point faces the closest road. Shelter locations require a tag.
        nearest = road.interpolate(road.project(pt))
        if nearest.distance(pt) < 1:
            continue
        a = math.atan2(nearest.x-x, nearest.y-z)
        out['platforms'].append([x, z, round(a, 4), tags['name'], int(tags.get('shelter') == 'yes')])
    if tags.get('amenity') == 'bicycle_parking':
        out['racks'].append([x, z, int(tags.get('capacity', '6'))])
    if tags.get('amenity') == 'recycling':
        out['recycling'].append([x, z])
    if tags.get('man_made') == 'flagpole':
        out['flags'].append([x, z])

# Short breaks where walking routes meet the kerb. Do not run it through
# parking areas, paths or across junctions.
for line, count in arterial:
    for lane_id in range(1, count):
        curve = line.offset_curve((lane_id-count/2)*3.6)
        for segment in sh.get_parts(curve.intersection(extent.difference(center)).intersection(roads)):
            if segment.length > 8:
                out['dividers'].append([[round(x, 2), round(z, 2)] for x,z in segment.simplify(.25).coords])
lane = roads.boundary.intersection(extent).difference(lots.buffer(.5))
gaps = sh.union_all([walks.buffer(.4), sh.MultiPoint(crossings).buffer(6.5)])
for part in sh.get_parts(lane.difference(gaps).simplify(.23)):
    if part.length > 4:
        out['kerbs'].append([[round(x, 2), round(z, 2)] for x, z in part.coords])

# Reject stalls crossing mapped grass islands, sidewalks or turns in the road.
structures = sh.union_all([sh.Polygon(row[3], row[5]).buffer(.55) for row in amherst['structures']])
usable = lots.difference(roads).difference(walks).difference(structures)
sh.prepare(usable)
occupied = defaultdict(list)
for aisle in aisles + outer:
    for (x, z), (u, v) in zip(aisle.coords, list(aisle.coords)[1:]):
        length = math.hypot(u-x, v-z)
        if length < 13:
            continue
        dx, dz = (u-x)/length, (v-z)/length
        for side in [-1, 1]:
            run = None
            for k in range(int((length-3)/2.85)):
                a = x+dx*(3+2.85*k)-5.3*side*dz
                b = z+dz*(3+2.85*k)+5.3*side*dx
                bay = sh.Polygon([(a+i*dx-j*dz, b+i*dz+j*dx)
                                  for i, j in [(-1.3, -2.3), (1.3, -2.3), (1.3, 2.3), (-1.3, 2.3)]])
                cell = math.floor(a/10), math.floor(b/10)
                if not usable.covers(bay) or any(bay.intersects(other)
                        for i in range(cell[0]-1, cell[0]+2) for j in range(cell[1]-1, cell[1]+2)
                        for other in occupied.get((i, j), [])):
                    run = None
                    continue
                occupied[cell].append(bay)
                if run is None:
                    run = [round(a, 2), round(b, 2), round(math.atan2(-dz, dx), 5), 0]
                    out['bays'].append(run)
                run[3] += 1

out['bays'] = [r for r in out['bays'] if r[3] > 1]
print({k: len(v) for k, v in out.items()}, sum(r[3] for r in out['bays']), 'parking spaces')
out['credit'] = campus['credit']
(src / 'streetscape.json').write_text(json.dumps(out, separators=(',', ':'))+'\n')
