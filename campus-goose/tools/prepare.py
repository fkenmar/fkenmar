"""Convert the OSM map extract described in README into local metre polygons. Requires shapely 2."""
from geo import *
import json
from shapely import Polygon,Point,LineString,box,union_all,orient_polygons
from collections import defaultdict
clip=box(-850,-1160,960,360)
def pts(ring):return [[round(x,2),round(y,2)] for x,y in list(ring.coords)[:-1]]
def polys(g):
 if g.is_empty:return []
 if g.geom_type=='Polygon':
  g=orient_polygons(g)
  return [[pts(g.exterior),*[pts(i) for i in g.interiors if Polygon(i).area>.25]]] if g.area>.09 else []
 return sum([polys(p) for p in getattr(g,'geoms',[])],[])
D=defaultdict(list)
areas=defaultdict(list)
for out,inner in [('27237145',['80318778','80318779']),('27237154',[]),('27237183',['80318344'])]:
 a=Polygon(ways[out][0],[ways[i][0] for i in inner]).buffer(0)
 D['lake']+=polys(a.simplify(.35))
for i,(p,t) in ways.items():
 if not clip.intersects(LineString(p)):continue
 h=t.get('highway')
 name=t.get('name','')
 if t.get('natural')=='wood' or t.get('landuse')=='forest':
  D['woods']+=polys(Polygon(p).buffer(0).intersection(clip).simplify(1))
 if t.get('building') and t['building']!='no':
  bridge=t['building']=='bridge' or (t.get('layer')=='1' and not name)
  for ring in polys(Polygon(p).buffer(0).simplify(.26)):
   D['structures'].append([name,int(t.get('building:levels',0)),int(bridge),ring[0],i])
 elif t.get('amenity')=='parking' and len(p)>3:
  areas['lots'].append(Polygon(p).buffer(0))
 elif h and t.get('area')=='yes' and len(p)>3:
  areas['paving'].append(Polygon(p).buffer(0))
 elif h in ['footway','path','cycleway','steps','pedestrian','tertiary','service','unclassified','secondary','residential']:
  if t.get('indoor')=='yes' or t.get('tunnel') or t.get('covered')=='yes' and t.get('layer')=='1':continue
  foot=h in ['footway','path','cycleway','steps','pedestrian']
  width=2.55 if foot else 6.6 if h=='service' else 10.8
  if name=='Lee Road':width=10.4
  if i in ['90273894','1092931759','1488864600','90273896','105425746','1292950437']:width=4.1
  if t.get('service')=='parking_aisle':width=5
  areas['paving' if foot else 'roads'].append(LineString(p).buffer(width/2,quad_segs=3))
  if h in ('tertiary','secondary') or name in ('Augspurger Road','Flint Road','Coventry Road'):D['lines'].append(p)
 elif t.get('landuse')=='grass' and len(p)>3:areas['grass'].append(Polygon(p).buffer(0))
for n in data.findall('node'):
 x,z=xy(n);t=tags(n)
 if not -835<x<821 or not -1140<z<310:continue
 if t.get('natural')=='tree':D['trees'].append([x,z])
 if t.get('highway')=='street_lamp':D['lamps'].append([x,z])
 if t.get('amenity')=='bench':D['seats'].append([x,z])
# Pedestrian surfaces at the Union, Commons and the Spine, including the upper crossing by Capen.
for r in [[(-112,-185),(-83,-191),(-53,-179),(-34,-159),(-35,-143),(-48,-122),(-78,-119),(-125,-161)],
 [(-65,-175),(-45,-189),(-35,-171),(-24,-152),(-30,-147)],[(-53,-201),(35,-207),(38,-161),(-40,-159)],
 [(-403,-84),(-338,-90),(-51,-89),(-36,-85),(-35,-79),(-331,-77),(-353,-53),(-404,-55)],
 [(-408,-149),(-349,-147),(-349,-137),(-413,-134)],
 [(110,-72),(126,-74),(127,-35),(106,-35)]]:
 areas['paving'].append(Polygon(r))
areas['paving']+= [LineString(l).buffer(w) for l,w in [([(-25,-152),(-26,-81),(-26,14)],1.9),([(-42,-152),(-38,-133),(-38,-82),(-38,15)],1.8),([(346,-301),(305,-329),(288,-343)],1.7),([(98,-169),(123,-181),(143,-187),(168,-186),(190,-192),(206,-201),(223,-220),(251,-265),(279,-304),(305,-329)],1.05)]]
areas['paving'].append(Polygon([(-124,-150),(-189,-150),(-188,-180),(-125,-180)]))
areas['grass']+=[Polygon([(-56,-129),(-48,-129),(-42,-119),(-41,-108),(-52,-96),(-56,-96)])]
merged={k:union_all(g).intersection(clip) for k,g in areas.items()}
for k in ('paving','roads','lots','grass'):
 g=merged[k]
 if k=='grass':continue
 if k=='lots':g=g.difference(merged['grass'])
 if k=='paving':g=g.difference(merged['roads']).difference(Polygon(ways['27237145'][0]).buffer(.4))
 D[k]=polys(g.simplify(.15))
D['credit']='© OpenStreetMap contributors, ODbL 1.0 · https://www.openstreetmap.org/copyright'
print([(k,len(v))for k,v in D.items()])
json.dump(D,open('src/north.json','w'),separators=(',',':'))
