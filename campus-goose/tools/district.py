"""Extract real commercial frontages and roadside features in Amherst and Tonawanda."""
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

import shapely as sh
from osm import read_osm

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('maps', type=Path)
nodes, ways, relations, points = read_osm(parser.parse_args().maps, True)
src = Path(__file__).resolve().parents[1]/'src'
outer = json.loads((src/'district.json').read_text())
inner = json.loads((src/'amherst.json').read_text())
area = sh.box(-3320, -1750, 1900, 2050).difference(sh.box(-807, -1140, 766, 259))
out = defaultdict(list)
stores = {}
# Use tagged shop points for multi-tenant plazas. Align larger anchor
# signs with the long wall along the corresponding parking apron.
faces = {
 '167540737': 1, '167540848': 0, '167540850': 0, '167540853': 0, '167540854': 13,
 '167541801': 5, '167552713': 0, '167709519': 23, '169404087': 27, '169405079': 0,
 '207536550': 5, '409897574': 3, '396886942': 5, '107035801': 3, '1065958323': 2,
 '147063246': 1
}
buildings = sh.STRtree([sh.Polygon(row[3], row[5]) for row in outer['structures']+inner['structures']])
surfaces = sh.STRtree([sh.Polygon(p,h) for k in ['roads','lots'] for p,*h in outer[k]+inner[k]])
shop_nodes = [(sh.Point(nodes[k]),t['name']) for k,t in points.items()
              if t.get('name') and ('shop' in t or t.get('amenity') in ('restaurant','cafe','fast_food','bank'))]
shop_index = sh.STRtree([pt for pt,_ in shop_nodes])
for name,_,_,p,key,holes,kind,h in outer['structures']:
    if kind != 'retail':
        continue
    shape=sh.Polygon(p,holes)
    edges=[]
    for j, (a,b) in enumerate(zip(p,p[1:]+p[:1])):
        line=sh.LineString([a,b])
        if line.length<4:
            continue
        x,z=line.centroid.coords[0]
        dx,dz=(b[1]-a[1])/line.length,(a[0]-b[0])/line.length
        apron=sh.LineString([(x+dx,z+dz),(x+dx*35,z+dz*35)])
        if key not in faces and len(buildings.query(apron,predicate='intersects')):
            continue
        facing_lot=bool(len(surfaces.query(apron,predicate='intersects')))
        edges.append((j,line,facing_lot))
    if not edges:
        continue
    labels=defaultdict(list)
    if not name:
        for i in sorted(shop_index.query(shape,predicate='contains')):
            pt,title=shop_nodes[i]
            j,line,_=min(edges,key=lambda r:r[1].distance(pt)+(0 if r[2] else 4))
            if line.distance(pt)<22:
                labels[j].append((line.length/2-line.project(pt),title))
    if not labels:
        j,front,_=max(edges,key=lambda r:(r[0]==faces.get(key),r[2],r[1].length))
        labels[j].append((0,name))
    for j,tenants in labels.items():
        w=sh.LineString([p[j],p[(j+1)%len(p)]]).length
        last=-w/2
        tenants=sorted(tenants)
        for idx,(center,text) in enumerate(tenants):
            end=w/2 if idx==len(tenants)-1 else (center+tenants[idx+1][0])/2
            if end-last>3.2:
                stores.setdefault(key,[]).append([j,round((end+last)/2,2),round(end-last,2),text])
            last=end
out['fronts']=stores
paths=defaultdict(list)
for path,t in ways.values():
    if len(path)<2:
        continue
    kind=t.get('barrier')
    if t.get('power')=='line':
        for a,b in zip(path,path[1:]):
            if area.intersects(sh.LineString([a,b])):
                out['cables'].append([a,b])
    if kind in ('guard_rail','fence','wall','retaining_wall'):
        for segment in sh.get_parts(sh.LineString(path).intersection(area).simplify(.25)):
            if segment.length>2:
                out['rails'].append([kind,[[round(x,2),round(y,2)] for x,y in segment.coords]])
    if t.get('highway') in ('residential','unclassified','primary','secondary','tertiary','service','living_street'):
        for a,b in zip(path,path[1:]):
            paths[a].append((b,t))
            paths[b].append((a,t))
for k,t in points.items():
    x,z=pt=nodes[k]
    if not area.contains(sh.Point(pt)):
        continue
    if t.get('power')=='tower':
        out['towers'].append(pt)
    if t.get('emergency')=='fire_hydrant':
        out['hydrants'].append(pt)
    if t.get('highway')=='stop' and pt in paths:
        (u,v),tags=paths[pt][0]
        if u==x and v==z:
            continue
        a=math.atan2(u-x,v-z)
        if t.get('direction')=='backward':
            a+=math.pi
        width=3.95 if tags.get('highway')=='service' else 4.65
        out['stops'].append([round(x-width*math.cos(a),2),round(z+width*math.sin(a),2),round(a+math.pi,4)])
out['credit']=outer['credit']
print({k:len(v) for k,v in out.items()})
(src/'boulevard.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
