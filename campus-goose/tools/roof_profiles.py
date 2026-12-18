"""Measure distinct roof surfaces traced in the full-density UB 3DEP tiles.

Each patch lies within a flat part of the roof. Footprints and the Union
sweep are modeled in buildings.js, not extruded from these sampling boxes.
Coordinates are local east/south metres, as in north.json.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from roof_heights import SRC, points, tiles

# The Spine is above Lee Road. Use a nearby apron on the side of the building
# facing the player as the height datum for each group in the level game map.
GROUPS = [
    ((-200, -224, 95, 115), {
        'union': [(-115, -124, 24, 17), (-115, -149, 18, 3),
                  (-115, -160, 19, 1.2), (-115, -166, 19, 1.2)],
        'davis': [(-185, -308, 28, 9)],
        'bell': [(-177, -170, 16, 16)],
        'jarvis': [(-171, -251, 28, 10)],
        'furnas': [(-152, -215, 4, 8)],
        'ketter': [(-264, -309, 31, 12)],
        'fronczak': [(-523, -141, 12, 15), (-437, -141, 9, 15)],
        'computing': [(-555, -147, 20, 12)]
    }),
    ((-368, -46, 62, 25), {
        'capen': [(-391, -62, 10, 5), (-371, -134, 6, 9),
                  (-391, -104, 10, 30), (-371, -100, 24, 41)],
        'obrian': [(-270, -42, 7, 21), (-215, -48, 5, 21)],
        'baldy': [(-189, -44, 5, 26)],
        'lockwood': [(-106, -45, 7, 30)],
        'jacobs': [(-157, 48, 42, 19)],
        'cooke': [(-524, 0, 25, 16), (-525, -27, 9, 6), (-525, 28, 10, 8), (-497.5, 0, 8, 11)],
        'hochstetter': [(-470, 0, 25, 16), (-470, -27, 9, 6), (-470, 28, 10, 8)]
    }),
    ((143, -173, 49, 10), {
        'arts': [(139, -105, 19, 54), (190, -138, 36, 27),
                 (217, -138, 11, 27), (200, -111, 9, 16)],
        'arena': [(305, 15, 75, 65), (287, -40, 42, 35), (304, -80, 70, 24)]
    })
]


def measure(cache):
    x, z, h, c = np.column_stack([points(path) for path in tiles(cache)])

    def patch(center, classification):
        u, v, w, d = center
        near = (abs(x-u) < w/2) & (abs(z-v) < d/2) & (c == classification)
        heights = h[near]
        if len(heights) < 30 or np.mean(abs(heights-np.median(heights)) < .75) < .55:
            raise ValueError(f'Check roof or ground patch {center}')
        return np.median(heights)

    profiles = {}
    for apron, buildings in GROUPS:
        ground = patch(apron, 2)
        for name, samples in buildings.items():
            profiles[name] = [round(float(patch(box, 1)-ground), 1) for box in samples]
    return profiles


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    result = measure(args.cache)
    (SRC/'roof-profiles.json').write_text(json.dumps(result, indent=2) + '\n')
