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
  bridge=t['building']=='bridge' or (t.get('layer')=='1' and not name) or int(t.get('building:min_level','0'))>0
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
# Evans is a building relation with a courtyard, not a tagged building way.
for t,members in rels:
 if not t.get('building') or t.get('type')!='multipolygon':continue
 outer=[(j,ways[j][0]) for j,role in members if role=='outer' and j in ways]
 holes=[ways[j][0] for j,role in members if role=='inner' and j in ways]
 for oid,out in outer:
  poly=Polygon(out,[h for h in holes if Polygon(out).covers(Polygon(h))])
  if not clip.intersects(poly):continue
  for ring in polys(poly.buffer(0).simplify(.26)):
   D['structures'].append([t.get('name',''),int(t.get('building:levels',0)),0,ring[0],oid,ring[1:]])

# The maximum level tag on each Ellicott quad refers to its tower. Approximate
# the upper floors from aerial views, clipped to each mapped building outline.
towers={'Fargo':(-58,-874,-33,-849),'Richmond':(-49,-1056,-24,-1025),
 'Spaulding':(29,-1054,57,-1025),'Red Jacket':(-105,-989,-81,-965),
 'Wilkeson':(77,-1006,102,-978),'Evans':(-106,-916,-81,-889)}
for name,levels,bridge,p,i,*rest in D['structures']:
 if not name.endswith(' Quadrangle') or name.removesuffix(' Quadrangle') not in towers:continue
 g=Polygon(p,rest[0] if rest else [])
 tower=box(*towers[name.removesuffix(' Quadrangle')])
 # Four-storey wings, a shoulder around the tower and a recessed service core.
 for h,mask in [(2,tower.buffer(7,join_style='mitre')),(4,tower),(1,tower.buffer(-6,join_style='mitre'))]:
  for r in polys(g.intersection(mask)):
   D['towers'].append([i,h,r[0]])
outlines=[(i,LineString([*p,p[0]])) for _,_,bridge,p,i,*rest in D['structures'] if not bridge]
for n in data.findall('node'):
 x,z=xy(n);t=tags(n)
 if not -835<x<821 or not -1140<z<310:continue
 if t.get('entrance') in ('main','yes','secondary'):
  point=Point(x,z)
  distance,i=min((wall.distance(point),i) for i,wall in outlines)
  if distance<.32:D['entries'].append([i,x,z,t.get('entrance')=='main'])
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
# Extend the walking surface into the recessed entrances and along the
# arcades. These aprons connect the modelled doors to the mapped paths.
for x1,z1,x2,z2 in [(-46,-990,35,-982),(-45,-982,-38,-912),(-45,-980,-24,-962),(-195,-64,-114,-58),(-114,-70,-58,-64),(-192,-80,-184,-63),
 (-94,-79,-84,-65),(-249,-100,-221,-87),(-315,-102,-302,-84),
 (-403,-62,-351,-40),(-353,-87,-312,-62),(-372,-142,-341,-151),(63,-77,99,-65),(146,-58,168,-46),
 (146,-179,167,-163),(10,-338,31,-315),(-37,-741,29,-730),
 (-157,-207,-144,-187),(-19,-76,3,-65),(-74,-158,-61,-145),
 (-196,-156,-179,-143),(-119,-100,-94,-86),(-214,-335,-190,-324),
 (-191,-295,-181,-289),(215,-18,243,20)]:
 areas['paving'].append(box(x1,z1,x2,z2))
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
