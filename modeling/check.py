"""Inspect saved Blender assets and re-import their GLBs, in a disposable process."""
import argparse
import hashlib
import json
import struct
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
            socket = bsdf.inputs['Base Color']
            images = sorted((tuple(link.from_node.image.size),
                             link.from_node.image.colorspace_settings.name)
                            for link in socket.links
                            if link.from_node.type=='TEX_IMAGE' and link.from_node.image)
            mats[m.name] = {'factor':tuple(socket.default_value),'images':images}
        assert mats
        tris = len(obj.data.loop_triangles)
        assert tris>0 and all(f.area>1e-10 for f in obj.data.polygons), obj.name
        data[obj.name] = (bounds,tris,mats)
    assert data
    return data

def gltf_materials(path):
    data = path.read_bytes()
    assert data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data), path
    length,kind = struct.unpack_from('<II',data,12)
    assert kind==0x4E4F534A, path
    gltf = json.loads(data[20:20+length].decode('utf8').rstrip(' \t\r\n\x00'))
    return {m.get('name',''):m.get('pbrMetallicRoughness',{}) for m in gltf.get('materials',[])}

for path in args.files:
    blend = path.resolve(strict=True)
    web = blend.with_suffix('.glb')
    assert blend.suffix=='.blend'
    assert bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False,use_scripts=False)=={'FINISHED'}
    base = inspect()
    info = {'blender':bpy.app.version_string,'asset':blend.stem,'objects':list(base),
            'triangles':sum(v[1] for v in base.values()),'bytes':web.stat().st_size,
            'sha256':hashlib.sha256(web.read_bytes()).hexdigest()}
    report = blend.with_suffix('.qa.json')
    recorded = json.loads(report.read_text(encoding='utf8')) if report.exists() else None
    if args.skills:
        groups = recorded.get('coherentGroups') if recorded else None
        if groups:
            coverage = {name for result in groups.values() for name in result['objects']}
            assert coverage==set(base), (coverage,set(base))
            checks = {}
            for group,result in groups.items():
                check = qa_check.run(objects=result['objects'],profile='game',eps=.0005,tol=.003)
                checks[group] = {'objects':result['objects'],**{k:check[k] for k in ('pass','errors','warnings','skipped')}}
                print(group,'errors',len(check['errors']),'warnings',len(check['warnings']),'skipped',len(check['skipped']))
                assert check['ok'] and check['pass'] and not check['skipped'], (group,check['errors'][:5])
            info['coherentGroups'] = checks
            info['qa'] = {'pass':all(c['pass'] for c in checks.values()),
                          'errors':[e for c in checks.values() for e in c['errors']],
                          'warnings':[e for c in checks.values() for e in c['warnings']],
                          'skipped':[e for c in checks.values() for e in c['skipped']]}
        else:
            check = qa_check.run(objects=list(base),profile='game',eps=.0005,tol=.003)
            for key in ('errors','warnings','skipped'):
                print(key,len(check[key]),check[key][:20])
            info['qa'] = {k:check[k] for k in ('pass','errors','warnings','skipped')}
            assert check['ok'] and check['pass'] and not check['skipped'], check['errors'][:5]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(web))=={'FINISHED'}
    other = inspect()
    exported = gltf_materials(web)
    assert base.keys()==other.keys(),(list(base),list(other))
    for name,(bounds,count,materials) in base.items():
        abox,n,paints = other[name]
        assert max(abs(a-b) for a,b in zip(abox,bounds))<.0002, (name,bounds,abox)
        assert n==count and paints.keys()==materials.keys(), (name,n,count,list(paints),list(materials))
        for key,source in materials.items():
            assert key in exported,(name,key,exported.keys())
            pbr=exported[key]
            factor=tuple(pbr.get('baseColorFactor',(1,1,1,1)))
            # Blender can export a material's viewport alpha as glTF blend alpha
            # for transparent surfaces. Preserve the color check and only require
            # alpha equality when the authored material intentionally uses alpha.
            assert max(abs(a-b) for a,b in zip(source['factor'][:3],factor[:3]))<.001,(name,key,source['factor'],factor)
            if source['factor'][3] < .999:
                assert abs(source['factor'][3]-factor[3])<.001,(name,key,source['factor'],factor)
            expected_texture='baseColorTexture' in pbr
            assert bool(source['images'])==expected_texture,(name,key,source['images'],pbr)
            actual=paints[key]
            assert bool(actual['images'])==expected_texture,(name,key,actual['images'],pbr)
            if expected_texture:
                assert sorted(size for size,_ in source['images'])==sorted(size for size,_ in actual['images']),(name,key,source['images'],actual['images'])
            else:
                assert max(abs(a-b) for a,b in zip(source['factor'],actual['factor']))<.001,(name,key,source['factor'],actual['factor'])
    print('PASS',info)
    if args.skills:
        if recorded:
            for key in ('blender','asset','objects','triangles','bytes','sha256','qa'):
                assert recorded.get(key)==info.get(key),(report,key,recorded.get(key),info.get(key))
            if 'coherentGroups' in info:
                assert recorded.get('coherentGroups')==info['coherentGroups'],report
        else:
            content = json.dumps(info,indent=2)+'\n'
            with report.open('x',encoding='utf8',newline='\n') as f:
                f.write(content)
