"""Generate directed traffic paths and the covered bus road from the Amherst extracts."""
import argparse
import json
import math
from pathlib import Path

import shapely as sh
from osm import read_osm

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('maps', type=Path)
nodes, ways, relations, pois = read_osm(parser.parse_args().maps)
root = Path(__file__).resolve().parents[1]
north = json.loads((root/'src/north.json').read_text())

# Mapped ways in driving order. Negative IDs traverse a two-way road in
# reverse. Only the Red Line has a whole bus relation within this map.
campus = [12292996, 1190574556, 1190574555, 180513240, 181029410]
red = []
for key, _ in relations['17641274'][1]:
    p = ways[key][0]
    reverse = bool(red) and p[-1] == end
    red.append(-int(key) if reverse else int(key))
    end = p[0] if reverse else p[-1]
west = [672030009, 1288219616, 641932977, 672030010, 88731481, 989022161,
        180513253, -123899523, -1314971948, -1314971958, -1314971957, -672030013,
        -44386384, 396886944, 1299323668, 887620054, -887618763, -1314971951,
        887612582, 1299323664, 147107439, 147107440, 95751881, 1033363475,
        178224820, 378057234, -1289239420, -1076383705, 378054877, 672030008]
east = [641937458, 12272471, 180513254, 672030005, 672127506, 1412957687,
        180513255, 12308213, 1314971938, 1314971952, 1314971953, 80395484,
        105425731, 1375132294, 672127499, 1375132286, 1375132291,
        1375132289, 987503271, 1412957685, 672030004, 180891251]
northwest = [-12316199, -123416140, 12281231, 987572028, 987572030, 987572031,
             639780236, 80965176, 1270290961, 123416128, 624341251, 1270290958,
             1270290956, 639131284, 378057234, -1289239428, -1289239429, -12287737]
# Roundabouts and separated carriageways already have individual centrelines.
single = {987057294, 1287566167, 1287566168, 641937458, 12272471, 987572032}
stops = [(nodes[k], t['name']) for k, t in pois.items()
         if t.get('public_transport') == 'stop_position' and 'name' in t]


def mix(a, b, t):
    return tuple(x+(y-x)*t for x, y in zip(a, b))


def path(label, ids):
    segments = []
    for key in ids:
        p, tags = ways[str(abs(key))]
        one = tags.get('oneway') == 'yes' or tags.get('junction') == 'roundabout'
        if key < 0:
            assert not one, key
            p = p[::-1]
        if label == 'Audubon' and key == 639780236:
            p = p[:p.index(ways['80965176'][0][0])+1]
        if segments:
            assert segments[-1][1] == p[0], (key, segments[-1][1], p[0])
        offset = 0 if one or abs(key) in single else 1.6 if tags['highway'] == 'service' else 2.05
        speed = min(14, .447*float(tags.get('maxspeed', '28 mph').split()[0]))
        if 'Loop' in tags.get('name', ''):
            speed = 5
        if abs(key) in (12292996, 179554268, 123416140):
            speed = 6.65
        for a, b in zip(p, p[1:]):
            length = math.dist(a, b)
            normal = (-(b[1]-a[1])/length, (b[0]-a[0])/length)
            segments.append((a, b, normal, offset, speed))
    assert segments[-1][1] == segments[0][0], label
    line = sh.LineString([s[0] for s in segments]+[segments[0][0]])
    # Miter offset lanes at bends. Smooth sharp turns over several metres so
    # a vehicle can steer through the intersection instead of pivoting.
    corners = []
    for i, (a, b, n, d, v) in enumerate(segments):
        _, _, m, e, _ = segments[i-1]
        dot = n[0]*m[0]+n[1]*m[1]
        if dot < .94:
            den = 1-dot*dot
            pt = [a[k]+(m[k]*(e-d*dot)+n[k]*(d-e*dot))/den for k in (0, 1)]
        else:
            pt = [a[k]+(n[k]*d+m[k]*e)*.5 for k in (0, 1)]
        corners.append((*pt, v))
    points = []
    for i, mid in enumerate(corners):
        left, right = corners[i-1], corners[(i+1) % len(corners)]
        back, front = math.dist(left[:2], mid[:2]), math.dist(mid[:2], right[:2])
        reach = 8.5 if label in ('Shuttle', 'Red Line') else 9
        a, b = mix(mid, left, min(.48, reach/back)), mix(mid, right, min(.48, reach/front))
        count = max(3, round((math.dist(a[:2], mid[:2])+math.dist(b[:2], mid[:2]))/1.8))
        for j in range(count+1):
            t = j/count
            x, z, _ = mix(mix(a, mid, t), mix(mid, b, t), t)
            # The divided approach to Audubon narrows where the two
            # mapped centre lines meet. Keep coach mirrors clear here.
            if -79 < x < -69 and -557 < z < -523:
                x += math.copysign(.86 * math.sin(math.pi*(z+557)/34)**2, x+74.2)
            points.append([round(x, 2), round(z, 2), round(left[2] if t < .5 else mid[2], 1)])
    # Keep exact speed changes and discard redundant points along straights.
    result = []
    for p in points:
        if len(result) > 1 and result[-1][2] == p[2]:
            chord = sh.LineString([result[-2][:2], p[:2]])
            if chord.distance(sh.Point(result[-1][:2])) < .015:
                result.pop()
        result.append(p)
    platforms = [[*pt, name] for pt, name in stops if line.distance(sh.Point(pt)) < .1]
    halt = [nodes[k] for k, t in pois.items() if t.get('highway') == 'stop'
            and line.distance(sh.Point(nodes[k])) < .1]
    print(label, round(line.length), len(result), [n for _, _, n in platforms])
    return dict(label=label, path=result, platforms=platforms, halt=halt)


routes = [path('Shuttle', campus), path('Red Line', red), path('Flint', west),
          path('Maplemere', east), path('Audubon', northwest)]
credit = '// Derived from OpenStreetMap contributors, ODbL 1.0. Generated by tools/traffic.py.\n'
(root/'shared/lanes.js').write_text(credit+'export const lanes='+json.dumps(routes, separators=(',', ':'))+'\n')

# The bus-only portion of Lee Road passes under three parts of Ellicott.
# Keep the floor above it and cut only the ground-floor footprints.
tunnel = sh.LineString([pt for key in [624339637, 987572034, 179554260, 624339635]
                        for pt in ways[str(key)][0]])
cut = tunnel.buffer(5.3, quad_segs=6)
def ring(poly):
    return [[round(x, 2), round(z, 2)] for x, z in list(sh.orient_polygons(poly).exterior.coords)[:-1]]
passage = {'road': ring(tunnel.buffer(4.45, quad_segs=6)), 'credit': north['credit']}
for name, _, _, p, key, *_ in north['structures']:
    if name not in ('Academic Center', 'Fargo Quadrangle', 'Wilkeson Quadrangle'):
        continue
    ground = sh.Polygon(p).difference(cut)
    parts = [ring(piece) for piece in sh.get_parts(ground) if piece.area > 1]
    passage[key] = parts
    print(name, key, [round(sh.Polygon(part).area) for part in parts])
(root/'src/passage.json').write_text(json.dumps(passage, separators=(',', ':'))+'\n')
