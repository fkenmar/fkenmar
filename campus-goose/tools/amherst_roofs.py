"""Fit pitched roofs, stepped wings and roof plant to Amherst 3DEP returns.

Run after amherst.py with the same LAZ cache. Coordinates are local metres.
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
import shapely as sh
from shapely import affinity
from py_straight_skeleton import compute_skeleton
from roof_heights import SRC, X, Y, points, tiles

rows = json.loads((SRC / "amherst.json").read_text())["structures"]
polys = [sh.Polygon(s[3], s[5]) for s in rows]
residential = {"house", "residential", "detached", "apartments"}
# For large mixed roofs, cut between distinct plateaus in the height histogram.
# Each threshold produces its own plan from point positions, not a bounding box.
steps = {
    "94190814": [6, 15], "639167198": [5.8, 9.4], "108283365": [5],
    "489966307": [6.7, 9.4], "724020356": [9, 16], "379491687": [6, 10],
    "478636041": [6], "949763830": [6.2], "591219246": [6.1],
    "1561712500": [8.6], "637001695": [5.7], "639173926": [5.4, 9.8],
    "724020364": [6.5, 9.7], "639175963": [6], "639157541": [5.3],
    "639157673": [7], "690818109": [5.6], "639157107": [5.8]
}


def samples(cache, expanded=False):
    tree = sh.STRtree(polys)
    def relevant(depth, x, y, size):
        if depth <= 9:
            return True
        area = sh.box((x-X)*.732-24, (Y-y-size)*.73-24,
                      (x+size-X)*.732+24, (Y-y)*.73+24)
        return len(tree.query(area)) > 0

    window = (X-2590, Y-2040, X+2100, Y+2410)
    extent = (-1860, -1750, 1520, 1470)
    if expanded:
        window = (X-4675, Y-2870, X+2670, Y+2410)
        extent = (-3320, -1750, 1900, 2050)
    paths = sorted(tiles(cache, window, 10, relevant))
    arrays = [points(path, extent).astype(np.float32) for path in paths]
    cloud = np.column_stack(arrays)
    del arrays
    cells = np.floor(cloud[0]/50).astype('int32')*100 + np.floor(cloud[1]/50).astype('int32')
    order = cells.argsort(kind='stable')
    keys, cloud = cells[order], cloud[:, order]
    del order, cells
    crops = {}
    for s, poly in zip(rows, polys):
        surround = poly.buffer(15)
        x0, z0, x1, z1 = [int(t//50) for t in surround.bounds]
        ids = [i*100+j for i in range(x0, x1+1) for j in range(z0, z1+1)]
        x, z, h, c = np.column_stack([cloud[:, a:b] for a, b in
            zip(keys.searchsorted(ids), keys.searchsorted(ids, side='right'))])
        ground = h[(c == 2) & sh.contains_xy(surround.difference(poly), x, z)]
        if len(ground) < 12:
            continue
        h -= np.median(ground)
        valid = (c == 1) & sh.contains_xy(poly.buffer(-.7), x, z) & (h > 1.8) & (h < 55)
        if valid.sum() >= max(18, poly.area*.35):
            crops[s[4]] = np.array([x[valid], z[valid], h[valid]]).T
    return crops


def rnd(n):
    return round(float(n), 2)


def contour(p):
    return [[rnd(x), rnd(y)] for x, y in list(p.coords)[:-1]]


def tiers(poly, cloud, limits):
    # Align a one-metre grid to the longest wall. Use local medians to remove
    # high outliers, then close small gaps around vents and other obstructions.
    ring = np.array(poly.exterior.coords)
    diff = np.diff(ring, axis=0)
    dx, dz = diff[np.argmax(np.linalg.norm(diff, axis=1))]
    angle = math.atan2(dz, dx)
    u, v = math.cos(angle), math.sin(angle)
    matrix = np.array([[u, -v], [v, u]])
    uv = cloud[:, :2] @ matrix
    mn = np.floor(uv.min(axis=0))-5
    width, depth = np.ceil(uv.max(axis=0)-mn+5).astype(int)
    grid = np.indices((depth, width))[::-1].reshape(2, -1).T + mn + .5
    d, ix = cKDTree(uv).query(grid, k=7)
    field = np.median(cloud[ix, 2], axis=1)
    field[d[:, 0] > 2.6] = 0
    y = cloud[:, 2]
    heights = [y[(y > lo) & (y <= hi)] for lo, hi in zip([0]+limits, limits+[60])]
    base = rnd(np.median(heights[0]))
    out = []
    # Insets avoid z-fighting against the lower shell. Preserve courtyards.
    boundary = poly.buffer(-.06)
    for threshold, values in zip(limits, heights[1:]):
        if len(values) < 60:
            continue
        top = rnd(np.median(values))
        mask = (field > threshold).reshape(depth, width)
        mask = ndimage.binary_opening(ndimage.binary_closing(mask, iterations=2), iterations=2)
        strips = []
        for j, line in enumerate(mask):
            for a, b in np.where(np.diff(np.r_[False, line, False]))[0].reshape(-1, 2):
                strips.append(sh.box(mn[0]+a, mn[1]+j, mn[0]+b, mn[1]+j+1))
        if not strips:
            continue
        shape = sh.union_all(strips)
        shape = affinity.rotate(shape.simplify(1.25), angle, origin=(0, 0), use_radians=True)
        shape = sh.set_precision(boundary.intersection(shape).simplify(.18), .01)
        for piece in sh.get_parts(shape):
            if piece.area < 52:
                continue
            piece = sh.orient_polygons(piece)
            out.append([top, contour(piece.exterior), [contour(h) for h in piece.interiors if sh.Polygon(h).area > 3]])
        boundary = boundary.intersection(shape).buffer(-.06)
    return [base, out]


def planes(p, holes):
    # Straight skeleton facets meet at hips, valleys and ridges. Reject
    # degenerate solutions instead of drawing triangles across a courtyard.
    sk = compute_skeleton(exterior=p, holes=holes)
    nodes = sk.nodes
    outline = sum([p, *holes], [])
    vertices = [(n.position.x, n.position.y) for n in nodes]
    if not np.allclose(vertices[:len(outline)], outline):
        return
    peak = max(n.time for n in nodes)
    if peak < 1.6:
        return
    faces = [face[:-1] for face in sk.get_faces()]
    total = 0
    for face in faces:
        area = sh.Polygon([vertices[i] for i in face])
        if not area.is_valid or area.area < .0001:
            return
        total += area.area
    if abs(total-sh.Polygon(p, holes).area) > .02:
        return
    # Rounding can flip a thin valley into a self-intersecting face. Check
    # the final coordinates that the client will actually triangulate.
    for digits in (3, 5, 8):
        ridges = [[round(n.position.x, digits), round(n.position.y, digits), round(n.time/peak, 4)]
                  for n in nodes[len(outline):]]
        points = outline + [v[:2] for v in ridges]
        if all(sh.Polygon([points[i] for i in f]).is_valid for f in faces):
            return ridges, faces


def equipment(poly, cloud, h):
    # Only compact clusters sitting above a verified flat roof. Avoid trees
    # near edges and omit anything unsupported by the surrounding returns.
    peaks = cloud[(cloud[:, 2] > h+.6) & (cloud[:, 2] < h+3.3)]
    mask = sh.contains_xy(poly.buffer(-2), *peaks[:, :2].T)
    peaks = peaks[mask]
    if len(peaks) < 8:
        return []
    patches = sh.union_all(sh.buffer(sh.points(peaks[:, :2]), .94, quad_segs=1))
    units = []
    for patch in sorted(sh.get_parts(patches), key=lambda p: -p.area):
        if not 5 < patch.area < 110:
            continue
        cluster = peaks[sh.contains_xy(patch, *peaks[:, :2].T)]
        if len(cluster) < 8:
            continue
        x, z, y = np.median(cluster, axis=0)
        if poly.contains(sh.Point(x, z).buffer(2)) and np.std(cluster[:, 2]) < .55:
            units.append([rnd(x), rnd(z), rnd(y-h), rnd(min(3.8, math.sqrt(patch.area)*.65))])
        if len(units) >= 12:
            break
    return units


def generate(crops):
    result = dict(slopes={}, steps={}, plant={}, flat={})
    for (name, levels, _, p, key, holes, kind, measured), poly in zip(rows, polys):
        if key not in crops or kind in ("shed", "roof"):
            continue
        cloud = crops[key]
        if key in steps:
            result["steps"][key] = tiers(poly, cloud, steps[key])
            continue
        low, q1, mid, q3, high = np.percentile(cloud[:, 2], [10, 25, 50, 75, 93])
        # Ignore isolated tree crowns and points inconsistent with the mapped
        # floor count. The survey predates a number of new apartment blocks.
        if levels and (mid < levels*2.35 or mid > 5*levels+3):
            continue
        if key.startswith("10954811") or mid < 2.65:
            continue
        pitch = kind in residential or (kind in ("hotel", "office", "yes", "commercial") and poly.area < 2100)
        if pitch and .38 < q3-q1 < 3.6 and 1 <= high-low <= 7 and len(p) < 135:
            floor = max(2.55, mid-(high-mid)*1.22, low-.23)
            ridge = min(high+.22, mid+max(1.25, (mid-q1)*2.6))
            if ridge-floor < .95:
                continue
            try:
                roof = planes(p, holes)
            except (RuntimeError, ValueError, AssertionError, IndexError, TypeError, ZeroDivisionError):
                roof = None
            if roof:
                result["slopes"][key] = [rnd(floor), rnd(ridge), *roof]
        elif q3-q1 < .64:
            result["flat"][key] = rnd(mid)
            if poly.area > 320:
                units = equipment(poly, cloud, mid)
                if units:
                    result["plant"][key] = units
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument('--expand', action='store_true', help='Fit the adjoining districts using 3DEP depth 10')
    args = parser.parse_args()
    if args.expand:
        rows = json.loads((SRC / 'district.json').read_text())['structures']
        polys = [sh.Polygon(s[3], s[5]) for s in rows]
    name = 'district-roofs' if args.expand else 'amherst-roofs'
    cache = args.cache
    cache.mkdir(exist_ok=True, parents=True)
    subset = cache / (name+'.npz')
    if not subset.exists():
        np.savez(subset, **samples(cache, args.expand))
    with np.load(subset) as crops:
        result = generate(crops)
    print({k: len(v) for k, v in result.items()})
    (SRC / (name+'.json')).write_text(json.dumps(result, separators=(',', ':'))+'\n')
