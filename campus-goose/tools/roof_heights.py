"""Estimate selected main roof heights from the public USGS 3DEP point cloud.

Run offline after the initial download by keeping the cache directory.
Dependencies: numpy, laspy[lazrs], shapely>=2
"""
import argparse
import json
import math
from pathlib import Path
from urllib.request import urlopen

import laspy
import numpy as np
import shapely as sh

SOURCE = "https://usgs-lidar-public.s3.amazonaws.com/NY_3County_2019/"
SRC = Path(__file__).resolve().parents[1] / "src"
R = 6378137
# EPSG:3857 window for the academic spine, in projected meters.
X = R * math.radians(-78.785)
Y = R * math.asinh(math.tan(math.radians(43)))
# OSM footprints with a dominant main roof. Do not flatten complex stepped
# roofs like Capen or apply 2019 observations to newly built extensions.
SELECTED = {
    "94480932", "94480935", "640343723", "640343735", "640399451",
    "640399456", "641242699", "641701462", "641916136",
}


def tiles(cache, window=(X-690, Y-110, X+476, Y+474), max_depth=math.inf, relevant=None):
    west, south, east, north = window
    def fetch(path):
        target = cache / path.split("/")[-1]
        if not target.exists():
            with urlopen(SOURCE + path, timeout=40) as response:
                target.write_bytes(response.read())
        return target

    meta = json.loads(fetch("ept.json").read_bytes())
    left, bottom, _, right, *_ = meta["bounds"]

    def visit(root):
        nodes = json.loads(fetch(f"ept-hierarchy/{root}.json").read_bytes())
        for key, count in nodes.items():
            depth, i, j, _ = map(int, key.split("-"))
            size = (right - left) / 2**depth
            x, y = left + size * i, bottom + size * j
            if depth > max_depth or x >= east or x+size <= west or y >= north or y+size <= south:
                continue
            if count == -1:
                yield from visit(key)
            elif depth >= 5 and (relevant is None or relevant(depth, x, y, size)):
                yield fetch(f"ept-data/{key}.laz")

    yield from visit("0-0-0-0")


def points(path, extent=(-570, -375, 400, 90)):
    left, top, right, bottom = extent
    data = laspy.read(path)
    # Match the exact local x/z transformation used for north.json.
    x = (np.degrees(np.asarray(data.x) / R) + 78.785) * 81540
    z = (43 - np.degrees(np.arctan(np.sinh(np.asarray(data.y) / R)))) * 111090
    keep = (x > left) & (x < right) & (z > top) & (z < bottom)
    return np.stack([x[keep], z[keep], np.asarray(data.z)[keep],
                     np.asarray(data.classification)[keep]])


def measure(cache):
    x, z, h, c = np.column_stack([points(path) for path in tiles(cache)])
    heights = {}
    for name, _, bridge, ring, osm_id, *_ in json.loads((SRC / "north.json").read_text())["structures"]:
        if bridge or str(osm_id) not in SELECTED:
            continue
        poly = sh.Polygon(ring).buffer(0)
        outer = poly.buffer(10).difference(poly)
        left, top, right, bottom = outer.bounds
        near = (x >= left) & (x <= right) & (z >= top) & (z <= bottom)
        xx, zz, hh, cc = x[near], z[near], h[near], c[near]
        ground = hh[(cc == 2) & sh.contains_xy(outer, xx, zz)]
        # Inset to avoid trees, walls and registration error. Exclude classified
        # ground and noise. Check that a majority support the main elevation.
        roof = hh[sh.contains_xy(poly.buffer(-2), xx, zz) & ~np.isin(cc, [2, 7, 18])]
        if len(ground) < 50 or len(roof) < 100:
            raise ValueError(f"Insufficient samples at {name}")
        middle = np.median(roof)
        if np.mean(np.abs(roof-middle) < 0.65) < 0.5:
            raise ValueError(f"Check multiple roof elevations at {name}")
        heights[name] = round(float(middle - np.median(ground)), 1)
    if len(heights) != len(SELECTED):
        raise ValueError("Missing or duplicate OSM footprints")
    return heights


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="Directory for the downloaded EPT tiles")
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    result = measure(cache)
    (SRC / "roof-heights.json").write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
