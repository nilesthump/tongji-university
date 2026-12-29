"""Render the actual glTF interior at eye level with Blender Cycles.
blender -b -P walk/render-interiors.py -- siping 1600 48
"""
import bpy
import json
import math
import random
import sys
from mathutils import Vector, Matrix
from pathlib import Path

campus, width, samples = sys.argv[sys.argv.index('--') + 1:]
root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
src = root / 'models' / (campus + '-interior.glb')
# For builds without native Draco support use compress-interiors.mjs --decode.
if campus.endswith('-decoded'):
    src = root / 'models' / (campus + '.glb')
    campus = campus.removesuffix('-decoded')
bpy.ops.import_scene.gltf(filepath=str(src))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(samples)
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 4
scene.cycles.sample_clamp_indirect = 4
scene.cycles.adaptive_threshold = .022
scene.render.resolution_x, scene.render.resolution_y = int(width), int(int(width)*.625)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.render.filepath = str(root / 'previews' / (campus + '-interior.jpg'))
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .38
scene.world = bpy.data.worlds.new('日光')
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (.63, .82, 1, 1)
bg.inputs[1].default_value = 1.42
camera = scene.camera = next(o for o in scene.objects if o.type == 'CAMERA' and '教室' in o.name)
center = camera.location.copy()
center.x -= 5.35
camera.data.lens = 22.5
camera.data.sensor_width = 36
camera.location.y -= 1.87 if campus == 'siping' else 2.36
camera.location.x += .26
camera.rotation_euler = (center + Vector((-1.6,.55,-.41)) - camera.location).to_track_quat('-Z','Y').to_euler()

for ob in list(scene.objects):
    if ob.type != 'MESH':
        continue
    pos = ob.matrix_world.translation
    if pos.z > 2 or abs(pos.x-center.x) > 26:
        ob.hide_render = True

for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    bs = mat.node_tree.nodes.get('Principled BSDF')
    if not bs:
        continue
    if mat.name == 'glass':
        bs.inputs['Alpha'].default_value = .028
    if mat.name == 'light':
        bs.inputs['Emission Strength'].default_value = 5.6
    if mat.name.startswith('导视'):
        bs.inputs['Emission Strength'].default_value = .32

def light(kind, pos, direction, power, color, size, length=None):
    data = bpy.data.lights.new(kind, type=kind)
    data.energy, data.color = power, color
    ob = bpy.data.objects.new(kind, data)
    scene.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = Vector(direction).to_track_quat('-Z','Y').to_euler()
    if kind == 'SUN':
        data.angle = size
    else:
        data.shape = 'RECTANGLE'
        data.size = size
        data.size_y = length

light('SUN', (0,0,35), (-.49,-1,-.355), 5.2, (1,.84,.65), .045)
wide = campus == 'jiading'
light('AREA', (center.x,center.y+(5.57 if wide else 3.97),2.44),
      (0,-1,-.15), 600, (.69,.83,1), 10, 2.5)
for x in (-3.75,0,3.75):
    light('AREA', (center.x+x,center.y-.71,3.27), (0,0,-1), 95 if wide else 60,
          (1,.969,.942), 2.6, 5 if wide else 3.4)

# Preview-only surroundings. Sample the same tree positions as the walk-through.
def surface(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb,1)
    return m

bpy.ops.mesh.primitive_plane_add(size=560,location=(0,0,-.34))
bpy.context.object.data.materials.append(surface('草地',(.17,.28,.12)))
rng = random.Random(1912)
data = json.loads((root/'walk'/(campus+'.json')).read_text())
b = data['schools'][0]
s,c = math.sin(math.radians(b['angle'])),math.cos(math.radians(b['angle']))
leaf = [surface('树叶',rgb) for rgb in [(.058,.17,.049),(.14,.30,.05),(.11,.228,.041),(.22,.36,.047)]]
wood = surface('枝干',(.11,.072,.044))
# Place the outdoor campus at the world transform of this interior.
previous = set(scene.objects)
bpy.ops.import_scene.gltf(filepath=str(root / 'models' / (campus + '.glb')))
offset = Matrix.Rotation(math.radians(b['angle']),4,'Z') @ Matrix.Translation((-b['x'],b['z'],-.17))
for obj in set(scene.objects) - previous:
    if obj.name == b['name'] or obj.get('layer') != 'buildings' or obj.name == '教学楼连廊':
        obj.hide_render = True
    elif not obj.parent:
        obj.matrix_world = offset @ obj.matrix_world
vertices,faces,ids = [],[],[]
for x,z,h in data['trees']:
    x,z = (x-b['x'])*c+(z-b['z'])*s,(x-b['x'])*s-(z-b['z'])*c
    if z < 0 or x > center.x+4 or math.hypot(x-center.x,z-center.y) > 95:
        continue
    bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=h*.022,radius2=.04,depth=h*.78,location=(x,z,h*.39-.34))
    bpy.context.object.data.materials.append(wood)
    for k in range(40):
        phase = 2.399*k
        r = h*rng.uniform(.08,.28)
        pos = Vector((x+math.cos(phase)*r,z+math.sin(phase)*r,h*(.39+.0135*k)))
        for i in range(120):
            a = pos+Vector((rng.gauss(0,.068*h),rng.gauss(0,.068*h),rng.gauss(0,.064*h)))
            u = Vector((rng.uniform(-.3,.3),rng.uniform(-.3,.3),rng.uniform(-.18,.18)))
            v = Vector((-u.y*.66,u.x*.66,rng.uniform(-.09,.09)))
            j = len(vertices)
            vertices.extend((a-u,a+v,a+u,a-v))
            faces.append((j,j+1,j+2,j+3))
            ids.append(rng.randrange(len(leaf)))
mesh = bpy.data.meshes.new('树冠')
mesh.from_pydata(vertices,[],faces)
for m in leaf:
    mesh.materials.append(m)
mesh.polygons.foreach_set('material_index',ids)
scene.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
bpy.ops.render.render(write_still=True)
