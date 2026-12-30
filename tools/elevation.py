"""Crop the local portion of a public AWS Terrain Tiles / Skadi HGT cell."""
import gzip
import json
import struct
import sys
from pathlib import Path

c, r = 1908, 2689
grid = []
with gzip.open(sys.argv[1], "rb") as hgt:
    for j in range(r + 101):
        row = hgt.read(7202)
        if j >= r - 100:
            grid.append(struct.unpack_from(">201h", row, (c - 100) * 2))
assert len(grid) == 201 and all(-100 < min(row) <= max(row) < 500 for row in grid)
Path("evidence/elevation.json").write_text(json.dumps(dict(lon=113.53, lat=23-r/3600,
    step=1/3600, grid=grid), separators=(",", ":")), encoding="utf8")
