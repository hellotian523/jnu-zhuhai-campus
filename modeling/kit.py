"""Jinan University, Zhuhai. Author in local (right, height, front) metres."""
import math
from pathlib import Path
from math import sin, cos, pi
import bpy
import bmesh
from mathutils import Vector

def scene(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = name
    sc.unit_settings.system = 'METRIC'
    sc.unit_settings.scale_length = 1
    sc.render.engine = 'CYCLES'
    sc.view_settings.view_transform = 'AgX'
    for area in bpy.context.screen.areas if bpy.context.screen else ():
        if area.type == 'VIEW_3D':
            area.spaces.active.shading.color_type = 'MATERIAL'
            area.spaces.active.region_3d.view_distance = 33
            area.spaces.active.region_3d.view_location = (0, 0, 6)

def material(name, rgb, rough=.74, metal=0):
    mat = bpy.data.materials.new(name)
    linear = tuple((x/255/12.92 if x <= 10 else ((x/255+.055)/1.055)**2.4)
                   for x in bytes.fromhex(rgb))+(1.,)
    mat.diffuse_color = linear
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    for key, value in [('Base Color', linear), ('Metallic', metal), ('Roughness', rough)]:
        shader.inputs[key].default_value = value

def palette():
    for args in [
        ('Porcelain','f6f5ee'), ('Pearl','e3e3dd'), ('Mortar','96948b'), ('Limestone','d6d3ca'),
        ('Silver','bbc3c4',.31,.46), ('Zinc','7b898c',.35,.41), ('ColdGlass','3e6275',.16,.12),
        ('Frame','505a61',.43,.37), ('Dark','232932'), ('Brass','edbc54',.26,.56),
        ('Bronze','966335',.38,.4), ('Stone','9d9a91'), ('Red','b13c2b'), ('Lamp','ffebc8',.31),
        ('Pale','edece6'), ('Clear','c1e5ee',.1,.08), ('Indigo','264859',.23,.19)
    ]:
        material(*args)

def point(p):
    x,y,z = p
    return Vector((x,-z,y))

class Mesh:
    def __init__(self, name):
        self.name = name
        self.points, self.faces, self.paint = [], [], []

    def geometry(self, verts, faces, mat):
        base = len(self.points)
        self.points.extend(point(p) for p in verts)
        for i, f in enumerate(faces):
            self.faces.append(tuple(base+k for k in f))
            self.paint.append(mat if isinstance(mat,str) else mat[i])

    def loft(self, rings, mat, caps=None):
        """Closed swept profiles. Accept a different finish on each long face."""
        count = len(rings[0])
        assert len(rings)>1 and count>=3 and all(len(r)==count for r in rings)
        paints = [mat]*count if isinstance(mat,str) else list(mat)
        faces = []
        for j in range(len(rings)-1):
            for a in range(count):
                b = (a+1)%count
                faces.append([j*count+a,j*count+b,(j+1)*count+b,(j+1)*count+a])
        faces.extend([list(reversed(range(count))), list(range((len(rings)-1)*count,len(rings)*count))])
        self.geometry([p for row in rings for p in row], faces, paints*(len(rings)-1)+[caps or paints[0]]*2)

    def box(self,x,y,z,w,h,d,mat,angle=0):
        """Base y. Positive yaw turns local x towards the front."""
        assert min(w,h,d)>0
        c,s = cos(angle),sin(angle)
        self.loft([[(x+a*w*c/2-b*d*s/2,t,z+a*w*s/2+b*d*c/2)
                    for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for t in (y,y+h)],mat)

    def lathe(self,x,z,profile,mat,n=20):
        self.loft([[(x+cos(i*math.tau/n)*r,y,z+sin(i*math.tau/n)*r)
                    for i in range(n)] for y,r in profile],mat)

    def beam(self,a,b,w,d,mat,n=4):
        start, end = Vector(a),Vector(b)
        normal = (end-start).normalized()
        right = normal.cross(Vector((0,0,1)) if abs(normal.z)<.98 else Vector((1,0,0))).normalized()
        front = right.cross(normal)
        pts = [(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [
            (cos(k*math.tau/n),sin(k*math.tau/n)) for k in range(n)]
        self.loft([[p+right*(u*w/2)+front*(v*d/2) for u,v in pts] for p in (start,end)],mat)

    def glyph(self,ch,font,x,y,z,h,depth,angle=0,paint='Brass',stretch=1):
        # Only fixed lettering is converted. The typeface itself is not exported.
        fontpath = Path('C:/Windows/Fonts')/font
        curve = bpy.data.curves.new('Letter', 'FONT')
        curve.font = bpy.data.fonts.load(str(fontpath.resolve(strict=True)),check_existing=True)
        curve.body = ch
        curve.resolution_u = 3
        curve.extrude = depth*.5
        ob = bpy.data.objects.new('Letter',curve)
        bpy.context.collection.objects.link(ob)
        bpy.context.view_layer.update()
        mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5)
        bm.verts.index_update()
        xs,ys = [[v.co[k] for v in bm.verts] for k in range(2)]
        assert ys and max(ys)-min(ys)>.01, ch
        scale = h/(max(ys)-min(ys))
        cx,cy = (max(xs)+min(xs))/2,(max(ys)+min(ys))/2
        verts = []
        for v in bm.verts:
            u = (v.co.x-cx)*scale*stretch
            t = (v.co.y-cy)*scale
            verts.append((x+u*cos(angle)+t*sin(angle),y-u*sin(angle)+t*cos(angle),z+v.co.z))
        self.geometry(verts, [[v.index for v in f.verts] for f in bm.faces], paint)
        bm.free()
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.curves.remove(curve)
        bpy.data.meshes.remove(mesh)

    def finish(self,bevel=0):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points,[],self.faces)
        keys = list(dict.fromkeys(self.paint))
        for key in keys:
            mesh.materials.append(bpy.data.materials[key])
        mesh.polygons.foreach_set('material_index',[keys.index(k) for k in self.paint])
        assert not mesh.validate(), self.name
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if bevel:
            edges = [e for e in bm.edges if e.is_manifold and e.calc_face_angle()>.57]
            bmesh.ops.bevel(bm,geom=edges,offset=bevel,segments=1,affect='EDGES',clamp_overlap=True)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
        bm.normal_update()
        uv = bm.loops.layers.uv.new('Metres')
        for face in bm.faces:
            axis = max(range(3),key=lambda i:abs(face.normal[i]))
            for loop in face.loops:
                v = loop.vert.co
                loop[uv].uv = (v[(axis+1)%3]/4,v[(axis+2)%3]/4)
            face.smooth = True
        for edge in bm.edges:
            edge.smooth = edge.is_manifold and edge.calc_face_angle()<.28
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        assert not mesh.validate() and all(f.area>1e-10 for f in mesh.polygons), self.name
        return obj

def export(path):
    path = Path(path).resolve()
    path.parent.mkdir(parents=True,exist_ok=True)
    source, web = path.with_suffix('.blend'),path.with_suffix('.glb')
    if source.exists() or web.exists():
        raise FileExistsError(path)
    assert all(o.type=='MESH' for o in bpy.context.scene.objects)
    for font in list(bpy.data.fonts):
        if font.filepath and not font.filepath.startswith('<'):
            bpy.data.fonts.remove(font,do_unlink=True)
    bpy.context.view_layer.update()
    assert bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True,copy=True)=={'FINISHED'}
    assert bpy.ops.export_scene.gltf(filepath=str(web),export_format='GLB',export_yup=True,
             export_animations=False,export_texcoords=True,export_normals=True,export_cameras=False,
             export_lights=False,export_materials='EXPORT',export_extras=False)=={'FINISHED'}
    print('Wrote',source.name,source.stat().st_size,web.name,web.stat().st_size)
