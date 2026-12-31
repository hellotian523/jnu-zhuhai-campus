"""Buffer and join the shared road centre lines. Run from the project root with Shapely 2."""
from pathlib import Path
import subprocess
import json
from shapely import union_all, set_precision
from shapely.geometry import Polygon, LineString
from shapely.affinity import rotate

script = """import {roads,water,places} from './src/campus.js'
console.log(JSON.stringify({roads,water,buildings:places.filter(p=>p.poly.length>2&&p.group!=='site').map(p=>p.poly)}))"""
data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script]))
cars, walks, aprons = [], [], []
for r in data['roads']:
    if r.get('id') in ['w539861686','w538879142'] or r['kind']=='steps':
        continue
    line = LineString(r['points'])
    radius = r['width'] / 2
    if r['width'] >= 6.6 and r['kind']!='path':
        cars.append(line.buffer(radius, quad_segs=6))
        aprons.append(line.buffer(radius+1.87, quad_segs=6))
    else:
        walks.append(line.buffer(radius, quad_segs=5))

def union(polys):
    return union_all(polys, grid_size=.01).buffer(0)

def local(points):
    return rotate(Polygon(points),18.85,origin=(0,0))

for u,v,w,d in [(-359,144,37,35),(-169,210,16,14),(28,-193,67,43),
                 (55,39,41,20),(-96,-193,55,35),(-27,105.3,83,13.6),
                 (103,108,57,11),(-54,-286,15,20),(-239,-34,8,113)]:
    walks.append(local([(u,v),(u+w,v),(u+w,v+d),(u,v+d)]))
blocked=union([Polygon(p).buffer(.12) for p in data['water']]+[Polygon(p).buffer(.03) for p in data['buildings']])
asphalt=union(cars).difference(blocked)
paved=union(aprons+walks).difference(union([asphalt,blocked]))
curbs=asphalt.buffer(.19,quad_segs=3).difference(asphalt).intersection(paved)

def pack(shape):
    shape=set_precision(shape.simplify(.026,preserve_topology=True),.01)
    out=[]
    for p in getattr(shape,'geoms',[shape]):
        if p.area < .06: continue
        out.append([[[round(x,2),round(z,2)] for x,z in ring.coords[:-1]] for ring in [p.exterior,*p.interiors]])
    assert out and all(len(p[0])>=3 for p in out)
    return out

surfaces={k:pack(v) for k,v in [('asphalt',asphalt),('paved',paved),('curbs',curbs)]}
print({k:sum(len(r) for p in ps for r in p) for k,ps in surfaces.items()})
Path('evidence/paving.json').write_text(json.dumps(surfaces,separators=(',',':'))+'\n',encoding='utf8')
