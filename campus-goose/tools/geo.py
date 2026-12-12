import xml.etree.ElementTree as et, math,collections,sys
data=et.parse(sys.argv[1] if len(sys.argv)>1 else '/tmp/map.osm')
def tags(o):return {t.get('k'):t.get('v') for t in o.findall('tag')}
def xy(n):return round((float(n.get('lon'))+78.785)*81540,2),round((43-float(n.get('lat')))*111090,2)
nodes={n.get('id'):xy(n) for n in data.findall("node")}
ways={w.get('id'):([nodes[n.get('ref')] for n in w.findall('nd')],tags(w)) for w in data.findall("way")}
rels=[(tags(w),[(n.get('ref'),n.get('role')) for n in w.findall('member')]) for w in data.findall("relation")]
def bounds(pts):
 x,y=zip(*pts);return [round(v) for v in (min(x),min(y),max(x),max(y))]
