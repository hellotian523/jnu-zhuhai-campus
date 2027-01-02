"""Administration building exterior from OSM outline and official A02 photo 3.

Run from the project root with a fresh output prefix, for example
`python modeling/admin.py .work/admin-candidate/admin`.
The Blender origin compensates for the campus model's 18.85 degree local axis.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from kit import Mesh, material, palette, scene, export, point

OUT = Path(sys.argv[-1]).resolve()
ASSET = "admin"
YAW = math.radians(18.85)
CX, CZ = -161.0, 237.0  # Existing admin model's front-elevation centre, in rotated campus coordinates.
ORIGIN = (CX * math.cos(YAW) - CZ * math.sin(YAW),
          CX * math.sin(YAW) + CZ * math.cos(YAW))


def campus_local(point):
    x, z = point
    u, v = x * math.cos(YAW) + z * math.sin(YAW), z * math.cos(YAW) - x * math.sin(YAW)
    return u - CX, v - CZ


scene("JNU Zhuhai | Administration exterior")
palette()
for spec in [
    ("AdminGlass", "1f5c8d", .24, .13), ("LobbyGlass", "304b56", .35, .08),
    ("AdminFrame", "9da9aa", .42, .3), ("Fascia", "d2d2c9", .55),
    ("EntryStone", "8a8d89", .72), ("EntryStep", "b1a69a", .78),
    ("OfficeLite", "6a9bac", .27, .06), ("OfficeShade", "385b70", .3, .05),
]:
    material(*spec)

features = json.loads(Path("evidence/osm.json").read_text(encoding="utf8"))
footprint = next(f for f in features if f["id"] == "w538784851")["points"]
poly = [campus_local(p) for p in footprint]

shell = Mesh("Admin_Shell")
shell.loft([[(x, y, z) for x, z in poly] for y in (0, 24.3)], "Porcelain", "Pearl")
shell.finish()

facade = Mesh("Admin_Facade")

# The entrance faces the west drive, towards negative local Z.
left, right = poly[1][0], poly[2][0]
front_slope = (poly[2][1] - poly[1][1]) / (right - left)

def front_z(x):
    return poly[1][1] + (x - left) * front_slope

# A02 photo 3 shows white piers, compact windows above two wider lower rows.
def office_wing(a, b, bays):
    ax, az = a
    bx, bz = b
    dx, dz = bx - ax, bz - az
    length = math.hypot(dx, dz)
    ux, uz = dx / length, dz / length
    pitch = length / bays
    def panel(t, y, w, h, projection, paint):
        facade.box(ax + ux*t, y, az + uz*t, w, h, projection*2, paint, math.atan2(uz, ux))
    for i in range(bays):
        t = (i + .5) * pitch
        panel(i*pitch, .08, .38, 24.26, .37, "Pearl")
        for row in range(6):
            y = row * 4.05 + (.44 if row < 2 else .93)
            w = pitch - (.54 if row < 2 else 1.38)
            h = 3.08 if row < 2 else 1.96
            panel(t, y, w, h, .092, "OfficeShade" if (i+row)%4 else "OfficeLite")
            for side in (-1, 1):
                panel(t+side*w/6, y-.015, .074, h+.03, .126, "Pearl")
            panel(t, y+h-.46, w+.046, .075, .132, "Pearl")
            panel(t, y-.13, w+.13, .15, .26, "Pearl")
    panel(length/2, 7.86, length-.1, .32, .51, "Porcelain")
    panel(length/2, 24.14, length-.1, .38, .5, "Porcelain")

front_segments = [(poly[0], poly[1], 8), (poly[1], (-9,front_z(-9)), 8),
                  ((9,front_z(9)), poly[2], 9), (poly[2], poly[3], 6), (poly[3], poly[4], 5)]
for a,b,bays in front_segments:
    office_wing(a,b,bays)
for row in range(12):
    for col in range(10):
        x = -8.1 + col * 1.8
        facade.box(x, .025+row*2.06, front_z(x)-.12, 1.767, 2.025, .32,
                   "AdminGlass", math.atan(front_slope))
facade.box(0, 24.68, front_z(0), 18.2, .43, 1.42, "Porcelain", math.atan(front_slope))
facade.finish()

lobby = Mesh("Near_CurvedLobby")
# A02 shows a grey drum with a narrow upper window band above glazed doors.
angles = [math.pi * i / 64 for i in range(65)]
levels = [.002,.61,4.13,5.21,6.73,8.32,8.37,8.68,8.81]
bands = ["EntryStone","LobbyGlass","EntryStone","OfficeShade","EntryStone","EntryStone","Frame","Fascia"]
verts,faces,paints = [],[],[]
for i,y in enumerate(levels):
    r = 15 if i<6 else 15.95
    d = 12.1 if i<6 else 13.05
    start = len(verts)
    verts.extend((r*math.cos(a), y, .35-d*math.sin(a)) for a in angles)
    if i:
        for j in range(len(angles)):
            a,b = start+j,start+(j+1)%len(angles)
            faces.append([a-len(angles),b-len(angles),b,a])
            paints.append(bands[i-1])
faces.extend([list(range(len(angles))),list(range(start,len(verts)))])
lobby.geometry(verts,faces,paints+["EntryStone","Fascia"])
for i,a in enumerate(angles[::2]):
    x,z = 15*math.cos(a), .35-12.1*math.sin(a)
    if i%4 == 0 and i != 16:
        lobby.lathe(x,z,[(.01,.31),(8.2,.31)],"EntryStone",12)
    else:
        lobby.box(x,.58,z,.104,3.61,.12,"AdminFrame",a)
        lobby.box(x,5.16,z,.13,1.66,.14,"Frame",a)
lobby.finish()

entry = Mesh("Near_EntryApproach")
# Match the walkable landing and four treads registered in arch-admin.js.
profile = [(0,-10.55),(0,-16.32)]
for i in range(4):
    profile.extend([((i+1)*.15, -16.32+i*.4), ((i+1)*.15, -15.92+i*.4)])
profile[-1] = (.6,-10.55)
entry.loft([[(x,y,z) for y,z in profile] for x in (-6.3,6.3)], "EntryStep", "EntryStone")
entry.box(0, 4.18, -12.7, 12.76, .34, 6.1, "Fascia")
entry.box(0, 4.51, -12.7, 12.85, .09, 6.15, "Frame")
for sign in (-1, 1):
    entry.lathe(sign*5.95,-13.95,[(.59,.24),(4.21,.24)],"EntryStone")
    entry.box(sign*.13, 1.42, -11.78, .046, .69, .13, "Silver")
entry.finish()

roof = Mesh("Near_RoofLattice")
# Follow the front parapet so the lattice does not project from the rear courtyard.
for (ax,az),(bx,bz),bays in front_segments[:4]:
    dx,dz = bx-ax,bz-az
    length = math.hypot(dx,dz)
    def at(t,y,d):
        return (ax+dx*t-dz*d/length,y,az+dz*t+dx*d/length)
    for d in (.48,8.44):
        roof.beam(at(.01,27.13,d),at(.99,27.13,d),.41,.51,"Porcelain")
    for i in range(bays+1):
        t = .02+.96*i/bays
        roof.beam(at(t,27.33,.29),at(t,27.33,8.6),.33,.36,"Porcelain")
        for d in (.48,8.44):
            roof.beam(at(t,24.22,d),at(t,27.08,d),.31,.35,"Porcelain")
roof.finish()

print("ADMIN_PLACEMENT", json.dumps({"rawOrigin": ORIGIN, "yawDegrees": -18.85,
                                      "sourceWay": "w538784851", "boundsCampus": [
                                          min(p[0] for p in footprint), min(p[1] for p in footprint),
                                          max(p[0] for p in footprint), max(p[1] for p in footprint)]}))
# Keep meshes at this local origin so every Near_ part is a top-level object and
# the browser can apply its existing per-object LOD. The caller places the GLB
# group at rawOrigin and rotates it by yawDegrees.
export(OUT)

# Render a local review image after the deliverable is saved. Camera and lights
# are deliberately not part of the production blend or exported GLB.
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1200, 900, 100
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = str(OUT.with_name("admin-review.png"))
sc.render.film_transparent = False
sc.world = bpy.data.worlds.new("AdminReviewWorld")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.17, .20, .24, 1)
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = 0
cam_data = bpy.data.cameras.new("ReviewCamera")
cam = bpy.data.objects.new("ReviewCamera", cam_data)
sc.collection.objects.link(cam)
cam.location = point((0, 48, -220))
from mathutils import Vector
target = point((0, 12, 0))
direction = target - Vector(cam.location)
cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 48
sc.camera = cam
for name, loc, power, size in [
    ("Key", point((-35, 65, -35)), 3600, 55), ("Fill", point((45, 37, -8)), 1800, 42),
    ("Rim", point((-12, 46, 55)), 2200, 45),
]:
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.shape, data.size = power, "DISK", size
    ob = bpy.data.objects.new(name, data)
    sc.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (target - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
bpy.ops.render.render(write_still=True)
# A second review view is framed at pedestrian scale to inspect the entrance.
sc.render.resolution_x, sc.render.resolution_y = 1000, 800
sc.render.filepath = str(OUT.with_name("admin-entry-review.png"))
cam.location = point((0, 20, -68))
target = point((0, 4, 0))
cam.rotation_euler = (target - Vector(cam.location)).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 48
for ob in [bpy.data.objects.get(name) for name in ("Key", "Fill", "Rim")]:
    if ob:
        loc = ob.location.copy()
        ob.rotation_euler = (target - loc).to_track_quat("-Z", "Y").to_euler()
bpy.ops.render.render(write_still=True)
