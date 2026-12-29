"""Render the GLB geometry in Blender 4.3+. Usage in README."""

import sys
from pathlib import Path
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index("--") + 1 :]
school = args[0]
width = int(args[1]) if len(args) > 1 else 1800
close = "detail" in args
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / "models" / f"{school}.glb"))
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 9 if width < 1350 else 24
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 1
scene.cycles.sample_clamp_indirect = 2.0
scene.render.resolution_x = width
scene.render.resolution_y = int(width * 0.689)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 93
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - High Contrast"
scene.view_settings.exposure = -0.04
for m in bpy.data.materials:
    if m.use_nodes:
        for node in m.node_tree.nodes:
            if node.type == "BSDF_PRINCIPLED":
                node.inputs["Specular IOR Level"].default_value = 0.17
world = bpy.data.worlds.new("Softbox")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.73, 0.827, 1, 1)
bg.inputs[1].default_value = 0.61
points = [
    obj.matrix_world @ v.co
    for obj in list(scene.objects)
    if obj.type == "MESH" and obj.name.startswith("场地")
    for v in obj.data.vertices
]
bpy.ops.mesh.primitive_plane_add(size=30000, location=(0, 0, -10.25))
mat = bpy.data.materials.new("Porcelain")
mat.diffuse_color = (0.805, 0.823, 0.813, 1)
bpy.context.object.data.materials.append(mat)
bpy.ops.object.light_add(type="SUN")
sun = bpy.context.object
sun.data.energy = 3.95
sun.data.angle = 0.122
sun.data.color = (1, 0.907, 0.766)
sun.rotation_euler = Vector((1.20, 0.36, -1.04)).to_track_quat("-Z", "Y").to_euler()
cam = bpy.data.cameras.new("Orthographic")
obj = bpy.data.objects.new("View", cam)
scene.collection.objects.link(obj)
scene.camera = obj
cam.type = "ORTHO"
cam.clip_end = 12000
cam.clip_start = 1
direction = Vector((-0.32, -1, 1.26) if school == "siping" else (-0.64, -1, 1.13))
if close:
    direction = Vector((1, -0.33, 0.65) if school == "siping" else (0.31, -1, 0.62))
q = (-direction).to_track_quat("-Z", "Y")
obj.rotation_euler = q.to_euler()
locs = [q.inverted() @ v for v in points]
xs, ys = [v.x for v in locs], [v.y for v in locs]
target = q @ Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, 0))
cam.ortho_scale = max(max(xs) - min(xs), (max(ys) - min(ys)) / 0.689) * 1.074
if close:
    target = Vector((107, 247, 16)) if school == "siping" else Vector((-110, 174, 12))
    cam.ortho_scale = 363 if school == "siping" else 565
obj.location = target + direction.normalized() * 4600
dest = root / "previews"
dest.mkdir(exist_ok=True)
scene.render.filepath = str(dest / (school + ("-detail" if close else "") + ".jpg"))
bpy.ops.render.render(write_still=True)
