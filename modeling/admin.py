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


def face_mesh(mesh, points, material_name):
    verts = points
    mesh.geometry(verts, [list(range(len(verts)))], material_name)


scene("JNU Zhuhai | Administration exterior")
palette()
for spec in [
    ("AdminGlass", "356b8d", .19, .13), ("LobbyGlass", "557e88", .28, .08),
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

# The southern elevation is the one shown in A02. The front edge follows the
# slight bearing of the two OSM outline vertices rather than a flat guess.
left, right = -43.11, 46.1
front_slope = (.64 - (-.29)) / (right - left)

def front_z(x):
    return -.29 + (x - left) * front_slope

# Window schedule and floor divisions are estimated from the frontal image.
# Recessed, individually separated panes retain the white mullion rhythm and
# follow the three visible folds in the OSM footprint.
def window_bay(ax, az, bx, bz, bay_count, bay_index, y, row, skip_center=False):
    dx, dz = bx - ax, bz - az
    length = math.hypot(dx, dz)
    ux, uz = dx / length, dz / length
    nx, nz = -uz, ux
    bay_width = length / bay_count
    centre_t = (bay_index + .5) * bay_width
    cx, cz = ax + ux * centre_t, az + uz * centre_t
    if skip_center and abs(cx) < 9.2:
        return
    # A02 shows broad white pilasters between compact paired windows.  The
    # previous revision filled almost the entire bay and read as a curtain wall.
    pane_w = bay_width / 3 - .92
    pane_h = 1.04
    for col in range(3):
        offset = (col - 1) * bay_width / 3
        for subrow in range(2):
            px = cx + ux * offset + nx * .12
            pz = cz + uz * offset + nz * .12
            py = y + .34 + subrow * 1.46
            facade.box(px, py, pz, pane_w, pane_h, .28,
                       "OfficeLite" if (row + col + subrow) % 5 == 0 else "AdminGlass",
                       math.atan2(uz, ux))

front_segments = [
    ((-43.11, -.29), (46.10, .64), 11, True),
    ((-69.23, -22.76), (-43.11, -.29), 4, False),
    ((46.10, .64), (63.41, -19.76), 3, False),
    ((63.41, -19.76), (77.30, -4.70), 2, False),
]
for row in range(6):
    y = .35 + row * 4.05
    for (a, b, bays, skip_center) in front_segments:
        for col in range(bays):
            window_bay(*a, *b, bays, col, y, row, skip_center)

# Tall blue glazed centre, assembled from panes with narrow gaps. Exact spacing
# is not published, so the grid is kept restrained and its dimensions estimated.
for row in range(7):
    for col in range(7):
        x = -8.05 + col * 2.68
        y = .56 + row * 3.36
        facade.box(x, y, front_z(x) + .08, 2.04, 2.78, .28,
                   "AdminGlass" if (row + col) % 5 else "OfficeLite")
facade.finish(.012)

lobby = Mesh("Near_CurvedLobby")
# Build the rounded entry hall as one connected, thin curved shell. The material
# changes form the visible vertical mullions and horizontal rails without
# overlapping geometry. This half-round silhouette is measured from A02.
N = 192
angles = [math.pi + math.pi * i / N for i in range(N + 1)]
levels = [.62, .74, 3.55, 3.67, 5.70, 5.82, 7.62, 7.74]
outer_r, inner_r = 14.4, 14.28
verts, faces, paints = [], [], []
stride = N + 1
layer_size = len(levels) * stride

for radius in (outer_r, inner_r):
    for y in levels:
        verts.extend((radius * math.cos(a), y, radius * math.sin(a)) for a in angles)

def wall_index(side, row, step):
    return side * layer_size + row * stride + step

for side in (0, 1):
    for row in range(len(levels) - 1):
        for step in range(N):
            faces.append([wall_index(side, row, step), wall_index(side, row, step + 1),
                          wall_index(side, row + 1, step + 1), wall_index(side, row + 1, step)])
            if row in (0, 2, 4, 6) or step % 8 == 0:
                paints.append("AdminFrame")
            else:
                paints.append("LobbyGlass" if row < 4 else "AdminGlass")

# Close the curved glass shell at both ends and its ground edge. The top edge
# meets the canopy so the feature remains a single connected architectural form.
for row in range(len(levels) - 1):
    faces.append([wall_index(0, row, 0), wall_index(1, row, 0),
                  wall_index(1, row + 1, 0), wall_index(0, row + 1, 0)])
    paints.append("AdminFrame")
    faces.append([wall_index(0, row, N), wall_index(1, row, N),
                  wall_index(1, row + 1, N), wall_index(0, row + 1, N)])
    paints.append("AdminFrame")
for step in range(N):
    faces.append([wall_index(0, 0, step), wall_index(0, 0, step + 1),
                  wall_index(1, 0, step + 1), wall_index(1, 0, step)])
    paints.append("EntryStone")

# The canopy is a thick annular fascia. Its inner edge shares the curved wall's
# top ring, avoiding detached roof strips and keeping the roof read from below.
roof_radii = (13.70, outer_r, 15.35)
roof_levels = (7.74, 8.12)
roof_base = len(verts)
roof_stride = N + 1
roof_level_size = len(roof_radii) * roof_stride
for y in roof_levels:
    for radius in roof_radii:
        for i, a in enumerate(angles):
            if y == roof_levels[0] and radius == outer_r:
                verts.append(verts[wall_index(0, len(levels) - 1, i)])
            else:
                verts.append((radius * math.cos(a), y, radius * math.sin(a)))

def roof_index(top, ring, step):
    return roof_base + top * roof_level_size + ring * roof_stride + step

for top in (0, 1):
    for ring in range(len(roof_radii) - 1):
        for step in range(N):
            faces.append([roof_index(top, ring, step), roof_index(top, ring, step + 1),
                          roof_index(top, ring + 1, step + 1), roof_index(top, ring + 1, step)])
            paints.append("Fascia" if top == 0 else "Pearl")
for step in range(N):
    faces.append([roof_index(0, 2, step), roof_index(0, 2, step + 1),
                  roof_index(1, 2, step + 1), roof_index(1, 2, step)])
    paints.append("Pearl")
for ring in (0, 1):
    for end_step in (0, N):
        faces.append([roof_index(0, ring, end_step), roof_index(0, ring + 1, end_step),
                      roof_index(1, ring + 1, end_step), roof_index(1, ring, end_step)])
        paints.append("Pearl")
lobby.geometry(verts, faces, paints)
lobby.finish()

entry = Mesh("Near_EntryApproach")
# The official image shows an elevated landing and a broad, shallow stair.
entry.box(0, 0, -12.63, 12.6, .6, 4.16, "EntryStone")
for i in range(4):
    # Slightly overlap each tread in depth to keep beveled edges watertight.
    entry.box(0, i * .16, -17.93 + i * .92, 12.6, .16, 1.0, "EntryStep")
for sign in (-1, 1):
    entry.box(sign * 5.95, .6, -13.95, .3, 3.8, .3, "Pearl")
entry.finish()

roof = Mesh("Near_RoofLattice")
# The image shows one nearly continuous white roof trellis.  Keep the three
# wings, then bridge the two short gaps so the rhythm reads as one structure.
roof_sections = [
    (-58.0, -10.5, .712, 24.0),
    (-20.0, 13.0, .20, 14.0),
    (0.0, 30.5, 0.0, 20.0),
    (20.0, 13.0, -.20, 14.0),
    (56.0, -8.5, -.865, 24.0),
]
for x0, z0, angle, half_len in roof_sections:
    ux, uz = math.cos(angle), math.sin(angle)
    px, pz = -uz, ux
    for side in (-1, 1):
        a = (x0 - half_len * ux + 4.3 * side * px, 27.0,
             z0 - half_len * uz + 4.3 * side * pz)
        b = (x0 + half_len * ux + 4.3 * side * px, 27.0,
             z0 + half_len * uz + 4.3 * side * pz)
        roof.beam(a, b, .48, .55, "Porcelain")
    count = int(half_len // 4) * 2 + 1
    for i in range(count):
        t = -half_len + i * 4
        a = (x0 + t * ux - 4.3 * px, 27.4, z0 + t * uz - 4.3 * pz)
        b = (x0 + t * ux + 4.3 * px, 27.4, z0 + t * uz + 4.3 * pz)
        roof.beam(a, b, .38, .46, "Pearl")
    for i in range(count):
        t = -half_len + i * 4
        for side in (-1, 1):
            a = (x0 + t * ux + 4.3 * side * px, 24.0,
                 z0 + t * uz + 4.3 * side * pz)
            b = (x0 + t * ux + 4.3 * side * px, 27.4,
                 z0 + t * uz + 4.3 * side * pz)
            roof.beam(a, b, .32, .36, "Porcelain")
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
