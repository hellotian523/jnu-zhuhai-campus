"""Extract a local campus subset from an OSM API 0.6 XML export. No tiles."""
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from shapely.geometry import Polygon, LineString, Point

root = ET.parse(sys.argv[1]).getroot()
def tags(e):
    return {v.get("k"): v.get("v") for v in e.findall("tag")}

nodes = {e.get("id"): [round((float(e.get("lon")) - 113.53) * 103068, 2),
                       round((22.253 - float(e.get("lat"))) * 110734, 2)]
         for e in root.findall("node")}
ways = {e.get("id"): [nodes[v.get("ref")] for v in e.findall("nd")]
        for e in root.findall("way")}
campus = Polygon(ways["538784850"])
extra = {"1352688014","1352688015","1352688016","1352688018","1352688019",
         "1381654068","1381654069","1381654070","1381654071","1381654072","1381654073",
         "1381654074","1381654075","1381654076","1381654078",
         "1519793956","1519793959","1519798560","1519798561","1519798562","154533953",
         "954223723","954223724","954223725","954223726","954223727","954223728",
         "954223729","954223730","954223731","954223734","954223735","954223736",
         "954223737","954223738","954223741","954223742"}
features = []
def add(e, points, holes=()):
    xy = points[:-1] if len(points) > 2 and points[-1]==points[0] else points
    features.append(dict(id=e.tag[0]+e.get("id"), tags=tags(e), points=xy,
                         holes=[p[:-1] for p in holes]))

for e in root.findall("node"):
    t, p = tags(e), nodes[e.get("id")]
    if t and campus.buffer(3).contains(Point(p)) and ("entrance" in t or "barrier" in t or "name" in t):
        add(e, [p])
for e in root.findall("way"):
    t, p = tags(e), ways[e.get("id")]
    if not t or len(p)<2 or t.get("highway")=="cycleway":
        continue
    if not (e.get("id") in extra or campus.buffer(3).contains(LineString(p).centroid) or
            ("highway" in t and campus.intersection(LineString(p)).length > 5)):
        continue
    add(e, p)
for e in root.findall("relation"):
    t = tags(e)
    if t.get("type")!="multipolygon":
        continue
    members = e.findall("member")
    outside = [ways[m.get("ref")] for m in members if m.get("role")=="outer" and m.get("ref") in ways]
    if len(outside)==1 and campus.contains(Polygon(outside[0]).centroid):
        add(e, outside[0], [ways[m.get("ref")] for m in members if m.get("role")=="inner"])

Path("evidence/osm.json").write_text(json.dumps(features, ensure_ascii=False, separators=(",",":"))+"\n", encoding="utf8")
print(round(campus.area), "m²;", len(features), "OSM features")
for f in features:
    t, p = f["tags"], f["points"]
    if "highway" not in t or "name" in t:
        x,z=zip(*p)
        print(f["id"], "x",round(min(x)),round(max(x)),"z",round(min(z)),round(max(z)),len(p),t)
