"""Build photo-referenced library workstation and display props with Blender 5.3."""
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from kit import Mesh, export, material, palette, scene

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else '.work/library-candidate').resolve()
OUT.mkdir(parents=True, exist_ok=True)
for stem in ('library-bay', 'library-display', 'library-pouf'):
    if any(OUT.joinpath(stem + ext).exists() for ext in ('.blend', '.glb', '.qa.json')):
        raise FileExistsError(OUT / stem)


def pbr(name, color, roughness=.55, metal=0.0, sheen=0.0, emission=None):
    material(name, color, roughness, metal)
    m = bpy.data.materials[name]
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if 'Sheen Weight' in bsdf.inputs:
        bsdf.inputs['Sheen Weight'].default_value = sheen
    if emission:
        bsdf.inputs['Emission Color'].default_value = tuple(int(emission[i:i+2], 16)/255 for i in (0, 2, 4)) + (1,)
        bsdf.inputs['Emission Strength'].default_value = .22
    return m


def wood_texture():
    image = bpy.data.images.new('Procedural_Oak_Grain', 256, 256, alpha=False)
    image.colorspace_settings.name = 'sRGB'
    pixels = []
    for y in range(256):
        v = y / 256
        for x in range(256):
            u = x / 256
            wave = math.sin(math.tau * (u * 9 + .12 * math.sin(math.tau * v * 2)))
            fine = math.sin(math.tau * (u * 29 + .19 * math.sin(math.tau * v * 5)))
            fleck = math.sin(math.tau * (u * 71 + v * 17)) * math.sin(math.tau * (v * 37 - u * 11))
            shade = .92 + .055 * wave + .018 * fine + .007 * fleck
            # Photo-matched medium-dark oak.  The prior pass rendered too bright
            # and too orange under the review lights, so the red channel is
            # reduced more than green and blue while retaining visible grain.
            rgb = (146 * shade, 111 * shade, 90 * shade)
            pixels.extend(((c / 255 / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in rgb))
            pixels.append(1)
    image.pixels.foreach_set(pixels)
    return image


def oak(name, image):
    m = pbr(name, 'bc8952', .38)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = image
    tex.interpolation = 'Linear'
    tex.extension = 'REPEAT'
    tex.location = (-300, 80)
    bsdf = nodes.get('Principled BSDF')
    # glTF multiplies its sRGB base-colour texture by a linear RGBA factor.
    # White keeps the procedural oak grain's authored colour intact on export.
    bsdf.inputs['Base Color'].default_value = (1, 1, 1, 1)
    links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return m


def make_materials():
    palette()
    wood = wood_texture()
    oak('Oak', wood)
    pbr('Laminate', 'd7d6d0', .29)
    pbr('Aluminum', 'aab2b4', .31, .48)
    pbr('BlueFelt', '1d4e91', .77, sheen=.14)
    pbr('BlueTrim', '8094a8', .35, .48)
    pbr('Monitor', '202a30', .35, .18)
    pbr('Display', '102d39', .2, .08, emission='234e64')
    pbr('Keys', '5b6568', .34)
    pbr('Mouse', '34393b', .31)
    pbr('GreenFabric', '75c83c', .82, sheen=.3)
    pbr('SoftShadow', '25272a', .6)
    pbr('Tile', 'dedbd4', .18)
    pbr('Grout', '97948c', .8)


def rounded(m, x, y, z, w, h, d, mat, bevel=.006, angle=0):
    m.box(x, y, z, w, h, d, mat, angle)
    # Per-part bevel is applied to the completed assembly to keep the authored seams sharp.


def make_chair(cx, cz, yaw, name):
    m = Mesh(name)
    c, s = math.cos(yaw), math.sin(yaw)

    def xy(x, z):
        return cx + x*c - z*s, cz + x*s + z*c

    def box(x, y, z, w, h, d, mat, angle=0):
        xx, zz = xy(x, z)
        m.box(xx, y, zz, w, h, d, mat, yaw + angle)

    def beam(a, b, w, d, mat):
        aa, az = xy(a[0], a[2]); bb, bz = xy(b[0], b[2])
        m.beam((aa, a[1], az), (bb, b[1], bz), w, d, mat)

    oakmat = 'Oak'
    for sx in (-1, 1):
        for sz in (-1, 1):
            top = (.218*sx, .49, .195*sz)
            bottom = (.258*sx, .018, .249*sz)
            beam(bottom, top, .047, .047, oakmat)
    # Five individual seat boards rest on two continuous cross rails.
    for x in (-.187, .187):
        box(x, .425, 0, .057, .055, .44, oakmat)
    for k in range(5):
        box(0, .466, -.193 + k*.0965, .49, .034, .078, oakmat)
    for sz in (-.242, .242):
        box(0, .46, sz, .48, .055, .10, oakmat)
    # The rear uprights continue from the legs and carry a three-slat curved back.
    for sx in (-1, 1):
        beam((.218*sx, .42, -.195), (.252*sx, 1.12, -.262), .075, .075, oakmat)
    for y, width in ((.68, .43), (.825, .46), (.966, .48)):
        box(0, y, -.278, width, .073, .047, oakmat)
    # The side stretchers are set below the seat and terminate inside the legs.
    for sz in (-.242, .242):
        box(0, .205, sz, .52, .045, .06, oakmat)
    for sx in (-.242, .242):
        box(sx, .205, 0, .06, .045, .52, oakmat)
    obj = m.finish(.0025)
    obj.name = name
    return obj


def make_keyboard(cx, cz, name):
    """Watertight keyboard shell with key blocks represented in its top-face grid."""
    width, depth = .49, .175
    bottom, top = .825, .849
    x0, x1 = cx-width/2, cx+width/2
    z0, z1 = cz-depth/2, cz+depth/2
    key_w, x_gap, key_d, z_gap = .028, .006, .026, .008
    x_margin = (width-(13*key_w+12*x_gap))/2
    z_margin = (depth-(4*key_d+3*z_gap))/2
    x_edges, x_keys = [x0], []
    cursor = x0+x_margin
    x_edges.append(cursor)
    for i in range(13):
        x_edges.append(cursor+key_w)
        x_keys.append(len(x_edges)-2)
        cursor += key_w
        if i < 12:
            x_edges.append(cursor+x_gap)
            cursor += x_gap
    x_edges[-1] = x1-x_margin
    x_edges.append(x1)
    z_edges, z_keys = [z0], []
    cursor = z0+z_margin
    z_edges.append(cursor)
    for j in range(4):
        z_edges.append(cursor+key_d)
        z_keys.append(len(z_edges)-2)
        cursor += key_d
        if j < 3:
            z_edges.append(cursor+z_gap)
            cursor += z_gap
    z_edges[-1] = z1-z_margin
    z_edges.append(z1)

    nx, nz = len(x_edges), len(z_edges)
    verts = [(xx, yy, zz) for yy in (bottom, top)
             for zz in z_edges for xx in x_edges]
    layer = nx*nz
    faces, paint = [], []
    for j in range(nz-1):
        for i in range(nx-1):
            a = j*nx+i
            b, c, d = a+1, a+nx+1, a+nx
            faces.append((a, d, c, b))
            paint.append('Laminate')
            faces.append((layer+a, layer+b, layer+c, layer+d))
            row = z_keys.index(j) if j in z_keys else -1
            col = x_keys.index(i) if i in x_keys else -1
            is_key = row >= 0 and col >= 0 and (row < 3 or 2 <= col < 10)
            paint.append('Keys' if is_key else 'Laminate')
    for i in range(nx-1):
        faces.append((i, i+1, layer+i+1, layer+i))
        paint.append('Laminate')
        a, b = (nz-1)*nx+i, (nz-1)*nx+i+1
        faces.append((a, layer+a, layer+b, b))
        paint.append('Laminate')
    for j in range(nz-1):
        a, b = j*nx, (j+1)*nx
        faces.append((a, layer+a, layer+b, b))
        paint.append('Laminate')
        a, b = j*nx+nx-1, (j+1)*nx+nx-1
        faces.append((a, b, layer+b, layer+a))
        paint.append('Laminate')
    m = Mesh(name)
    m.geometry(verts, faces, paint)
    obj = m.finish(.001)
    obj.name = name
    return obj


def render_preview(path, target, distance=5.0):
    floor = Mesh('ReviewOnly_TileFloor')
    floor.box(0, -.028, 0, 12, .056, 12, 'Tile')
    floor.finish()
    # Tile joints belong only to this review render, not the delivered scene asset.
    joints = Mesh('ReviewOnly_Grout')
    for i in range(-10, 11):
        joints.box(i*.6, .0015, 0, .008, .003, 12, 'Grout')
        joints.box(0, .0015, i*.6, 12, .003, .008, 'Grout')
    joints.finish()
    cam_data = bpy.data.cameras.new('ReviewCamera')
    cam = bpy.data.objects.new('ReviewCamera', cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = (distance*.75, -distance*1.2, distance*.78)
    aim = Vector((target[0], -target[2], target[1]))
    cam.rotation_euler = (aim - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 48
    bpy.context.scene.camera = cam
    lights = []
    for name, loc, power, size in [('Key', (1.5, -2.5, 4.8), 620, 4), ('Fill', (-3.8, -1.1, 3.4), 360, 3), ('Rim', (0, 3.0, 4.0), 520, 3)]:
        data = bpy.data.lights.new(name, 'AREA')
        data.energy, data.shape, data.size = power, 'DISK', size
        ob = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector((0, .6, 0)) - ob.location).to_track_quat('-Z', 'Y').to_euler()
        lights.append(ob)
    world = bpy.context.scene.world or bpy.data.worlds.new('ReviewWorld')
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.55, .64, .72, 1)
    world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .32
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 32
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1200, 900, 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    # Remove all camera, lights, review floor and grout before GLB/Blend delivery.
    for ob in list(bpy.context.scene.objects):
        if ob.type != 'MESH' or ob.name.startswith('ReviewOnly_'):
            bpy.data.objects.remove(ob, do_unlink=True)


def attach_report(prefix, coherent_groups, evidence, rendered):
    folder = Path(__file__).resolve().parent.parent
    skill_dir = folder / '.research/blender-skills/skills/blender-asset-qa/scripts'
    checks = {}
    if skill_dir.exists():
        sys.path.insert(0, str(skill_dir))
        import qa_check
        for group, names in coherent_groups.items():
            result = qa_check.run(objects=names, profile='game', eps=.0005, tol=.003)
            checks[group] = {'objects': names, **{k: result[k] for k in ('pass', 'errors', 'warnings', 'skipped')}}
            if not result['ok'] or not result['pass'] or result['skipped']:
                raise RuntimeError((group, checks[group]))
    else:
        raise FileNotFoundError(skill_dir)
    glb = prefix.with_suffix('.glb')
    blend = prefix.with_suffix('.blend')
    triangles = sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects)
    report = {
        'blender': bpy.app.version_string,
        'asset': prefix.name,
        'objects': [o.name for o in bpy.context.scene.objects],
        'triangles': triangles,
        'bytes': glb.stat().st_size,
        'sha256': hashlib.sha256(glb.read_bytes()).hexdigest(),
        'qa': {'pass': True, 'errors': [], 'warnings': [w for q in checks.values() for w in q['warnings']], 'skipped': []},
        'coherentGroups': checks,
        'evidence': evidence,
        'render': str(rendered),
        'blendBytes': blend.stat().st_size,
    }
    with prefix.with_suffix('.qa.json').open('x', encoding='utf8', newline='\n') as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
        f.write('\n')
    print(json.dumps(report, ensure_ascii=False))


def bay(prefix):
    scene('JNU Zhuhai | Photographed library computer bay')
    make_materials()
    desk = Mesh('StudyDesk')
    # Existing Web module table dimensions are 3.43 × 1.39 m. Coordinates remain centered.
    desk.box(0, .739, 0, 3.43, .086, 1.39, 'Laminate')
    # Two powder-coated pedestal T supports, an under-desk tray and cable spine.
    for x in (-1.18, 1.18):
        desk.box(x, .55, 0, .86, .055, .92, 'Aluminum')
        desk.box(x, .035, 0, .075, .71, .075, 'Aluminum')
        desk.box(x, .045, 0, .98, .05, .14, 'Aluminum')
        for side in (-1, 1):
            desk.box(x + side*.43, .019, 0, .045, .038, .21, 'SoftShadow')
    desk.box(0, .604, 0, 2.38, .09, .30, 'Monitor')
    desk.box(0, .623, 0, 2.12, .025, .20, 'Aluminum')
    # Four cobalt-acoustic study bays, framed and supported directly by the desktop.
    desk.box(0, .825, 0, 3.30, .45, .055, 'BlueFelt')
    for x in (-1.65, 0, 1.65):
        desk.box(x, .825, 0, .055, .45, .70, 'BlueFelt')
        for side in (-1, 1):
            desk.box(x, 1.252, side*.35, .061, .026, .035, 'BlueTrim')
    for z in (-.035, .035):
        desk.box(0, 1.252, z, 3.30, .024, .024, 'BlueTrim')
    desk_obj = desk.finish(.003)
    desk_obj.name = 'StudyDesk'
    groups = {'Desk': ['StudyDesk']}
    detail_objects = []
    for x in (-.82, .82):
        for side in (-1, 1):
            identity = f'{"L" if x < 0 else "R"}{"N" if side > 0 else "S"}'
            z = side*.258
            detail = Mesh('Near_Monitor_' + identity)
            # A compact stand, thick-bezel monitor and blue-gray emissive display.
            detail.box(x, .825, z, .29, .028, .19, 'Monitor')
            detail.box(x, .851, z, .046, .138, .045, 'Aluminum')
            detail.box(x, .989, z, .58, .36, .065, 'Monitor')
            face_z = z + side*.034
            detail.box(x, .996, face_z, .526, .306, .004, 'Display')
            monitor_name = 'Near_Monitor_' + identity
            mon = detail.finish(.001)
            mon.name = monitor_name
            detail_objects.append(mon)
            groups['Monitor_' + identity] = [monitor_name]
            # Keyboard is one watertight shell with a subdivided key grid on its top surface.
            kz = side*.535
            keyboard_name = 'Near_Keyboard_' + identity
            kb = make_keyboard(x, kz, keyboard_name)
            detail_objects.append(kb)
            groups['Keyboard_' + identity] = [keyboard_name]
            # The two-piece mouse is joined by a subtle scroll strip.
            detail = Mesh('Near_Mouse_' + identity)
            mx = x + side*.32
            detail.box(mx, .825, kz, .095, .031, .145, 'Mouse')
            detail.box(mx, .855, kz-side*.01, .006, .004, .048, 'Aluminum')
            mouse_name = 'Near_Mouse_' + identity
            mouse = detail.finish(.001)
            mouse.name = mouse_name
            detail_objects.append(mouse)
            groups['Mouse_' + identity] = [mouse_name]
    chairs = {}
    index = 0
    for x in (-.82, .82):
        for side in (-1, 1):
            index += 1
            name = f'Near_WoodChair_{index}'
            chairs[name] = make_chair(x, side*1.02, math.pi if side > 0 else 0, name)
    # This asset intentionally covers one 4-station computer bay only, without room-wide counts.
    rendered = OUT / 'library-bay.png'
    render_preview(rendered, (0, .70, 0), distance=5.1)
    export(prefix)
    return {**groups, **{n: [n] for n in chairs}}, rendered


def display(prefix):
    scene('JNU Zhuhai | Photographed library display shelf')
    make_materials()
    m = Mesh('Near_LowBookcase')
    width, depth, height = 2.65, .39, 1.18
    # White waist-high carcass and continuous shelves with visible light-oak cap.
    m.box(0, 0, 0, width, .075, depth, 'Porcelain')
    for x in (-width/2+.038, width/2-.038):
        m.box(x, .075, 0, .076, height-.15, depth, 'Porcelain')
    m.box(0, .425, 0, width-.075, .052, depth-.02, 'Porcelain')
    m.box(0, .79, 0, width-.075, .052, depth-.02, 'Porcelain')
    m.box(0, 1.105, 0, width+.018, .075, depth+.04, 'Oak')
    for x in (-.87, 0, .87):
        m.box(x, .075, 0, .036, height-.15, depth-.025, 'Porcelain')
    # Individual book blocks vary subtly in height, thickness and muted cover color.
    covers = ('BlueFelt', 'Oak', 'Monitor', 'Porcelain', 'BlueTrim', 'SoftShadow')
    for tier, (y, maxh) in enumerate(((.075, .32), (.451, .28), (.816, .23))):
        x = -1.27
        k = 0
        while x < 1.24:
            w = .07 + .022*((k*17 + tier*11) % 5)
            h = min(maxh, .20 + .025*((k*7 + tier*3) % 5))
            z = -.045 if k % 2 else .035
            mat = covers[(k*3 + tier*2) % len(covers)]
            m.box(x+w/2, y, z, w, h, .20, mat)
            # Small cream label band breaks up the spine color without illegible lettering.
            m.box(x+w/2, y+.035, z+.101, w*.72, .024, .004, 'Laminate')
            x += w + .018
            k += 1
    obj = m.finish(.002)
    obj.name = 'Near_LowBookcase'
    rendered = OUT / 'library-display.png'
    render_preview(rendered, (0, .58, 0), distance=4.0)
    export(prefix)
    return {'Bookcase': ['Near_LowBookcase']}, rendered


def pouf(prefix):
    scene('JNU Zhuhai | Photographed library green pouf')
    make_materials()
    # The photograph shows two close circular seats, modeled as separate seats so they can be instanced.
    names = []
    for cx, name in ((-.36, 'Near_GreenPouf_L'), (.36, 'Near_GreenPouf_R')):
        shell = Mesh(name)
        shell.lathe(cx, 0, [(0.035, .26), (.075, .33), (.15, .355), (.36, .355), (.43, .335), (.465, .28), (.47, .18)], 'GreenFabric', n=24)
        shell.lathe(cx, 0, [(.018, .26), (.035, .26)], 'SoftShadow', n=24)
        shell.lathe(cx, 0, [(.442, .296), (.451, .302)], 'GreenFabric', n=24)
        obj = shell.finish(.004)
        obj.name = name
        names.append(name)
    rendered = OUT / 'library-pouf.png'
    render_preview(rendered, (0, .33, 0), distance=3.0)
    export(prefix)
    return {name: [name] for name in names}, rendered


def main():
    builders = (
        ('bay', 'library-bay', bay, ['B03-2', 'B03-3', 'B03-4']),
        ('display', 'library-display', display, ['B03-5', 'B03-6']),
        ('pouf', 'library-pouf', pouf, ['B03-5']),
    )
    requested = set(sys.argv[2:])
    known = {item[0] for item in builders}
    if requested and not requested <= known:
        raise ValueError(f'choose only from {sorted(known)}')
    for key, stem, builder, evidence in builders:
        if requested and key not in requested:
            continue
        prefix = OUT / stem
        groups, rendered = builder(prefix)
        attach_report(prefix, groups, evidence, rendered)


main()
