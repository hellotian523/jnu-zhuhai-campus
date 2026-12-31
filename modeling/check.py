"""Inspect saved Blender assets and re-import their GLBs, in a disposable process."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('files',nargs='+',type=Path)
parser.add_argument('--skills',type=Path,help='Path to Blender Agent Skills b41afe2')
args = parser.parse_args()
if not __debug__:
    raise RuntimeError('Checks require Python assertions')
if args.skills:
    folder = args.skills.resolve()/'skills/blender-asset-qa/scripts'
    for name,digest in {
        'qa_check.py':'58cd11f14ef45e004b104d5212b97cb8adadecb57ef8ea3557d57a0ffd5c42c6',
        '_bpyx.py':'625f34054e3888603230ee144815790190bd21153af5f38b5cd9f272c3c620a3'
    }.items():
        assert hashlib.sha256((folder/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==digest, name
    sys.path.insert(0,str(folder))
    import qa_check

def inspect():
    bpy.context.view_layer.update()
    assert bpy.context.scene.unit_settings.scale_length==1
    data = {}
    for obj in bpy.context.scene.objects:
        assert obj.type=='MESH' and obj.data.uv_layers.active and obj.data.polygons
        coords = [obj.matrix_world@Vector(p) for p in obj.bound_box]
        bounds = [op(v[i] for v in coords) for op in (min,max) for i in range(3)]
        assert all(abs(n)<1000 for n in bounds)
        mats = {}
        for m in obj.data.materials:
            bsdf = next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
            mats[m.name] = tuple(bsdf.inputs['Base Color'].default_value)
        assert mats
        tris = len(obj.data.loop_triangles)
        assert tris>0 and all(f.area>1e-10 for f in obj.data.polygons), obj.name
        data[obj.name] = (bounds,tris,mats)
    assert data
    return data

for path in args.files:
    blend = path.resolve(strict=True)
    web = blend.with_suffix('.glb')
    assert blend.suffix=='.blend'
    assert bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False,use_scripts=False)=={'FINISHED'}
    base = inspect()
    info = {'blender':bpy.app.version_string,'asset':blend.stem,'objects':list(base),
            'triangles':sum(v[1] for v in base.values()),'bytes':web.stat().st_size,
            'sha256':hashlib.sha256(web.read_bytes()).hexdigest()}
    if args.skills:
        check = qa_check.run(objects=list(base),profile='game',eps=.0005,tol=.003)
        for key in ('errors','warnings','skipped'):
            print(key,len(check[key]),check[key][:20])
        info['qa'] = {k:check[k] for k in ('pass','errors','warnings','skipped')}
        assert check['ok'] and check['pass'] and not check['skipped'], check['errors'][:5]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(web))=={'FINISHED'}
    other = inspect()
    assert base.keys()==other.keys(),(list(base),list(other))
    for name,(bounds,count,materials) in base.items():
        abox,n,paints = other[name]
        assert max(abs(a-b) for a,b in zip(abox,bounds))<.0002, (name,bounds,abox)
        assert n==count and paints.keys()==materials.keys(), (name,n,count,list(paints),list(materials))
        for key,values in materials.items():
            assert max(abs(a-b) for a,b in zip(values,paints[key]))<.001, (name,key,values,paints[key])
    print('PASS',info)
    if args.skills:
        report = blend.with_suffix('.qa.json')
        content = json.dumps(info,indent=2)+'\n'
        if report.exists():
            assert report.read_text(encoding='utf8')==content,report
        else:
            with report.open('x',encoding='utf8',newline='\n') as f:
                f.write(content)
