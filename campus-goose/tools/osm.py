"""Read UB North and Amherst map extracts into local metres."""
import xml.etree.ElementTree as et


def read_osm(maps, expanded=False):
    def tags(item):
        return {t.get('k'): t.get('v') for t in item.findall('tag')}

    nodes, ways, rels, landmarks = {}, {}, {}, {}
    regions = ['northwest', 'northeast', 'southwest', 'southeast']
    if expanded:
        regions.extend(['w1', 'w2', 'w3', 's1', 's2', 'e1', 'e2'])
    for region in regions:
        osm = et.parse(maps / (region + '.osm'))
        for node in osm.findall('node'):
            key = node.get('id')
            nodes[key] = (round((float(node.get('lon'))+78.785)*81540, 2),
                          round((43-float(node.get('lat')))*111090, 2))
            if node.find('tag') is not None:
                landmarks[key] = tags(node)
        for w in osm.findall('way'):
            ways[w.get('id')] = ([nodes[n.get('ref')] for n in w.findall('nd')], tags(w))
        for rel in osm.findall('relation'):
            rels[rel.get('id')] = (tags(rel), [(n.get('ref'), n.get('role'))
                                   for n in rel.findall('member') if n.get('type') == 'way'])
    return nodes, ways, rels, landmarks
