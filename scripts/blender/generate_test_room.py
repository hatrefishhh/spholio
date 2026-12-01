"""Blender --background --python scripts/blender/generate_test_room.py [-- --render]."""
import bpy
import json
import sys
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/models/test'
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1

def material(name, color, roughness, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    return mat

wood = material('light_oak', (0.63, 0.43, 0.24), .62)
wall = material('warm_ivory', (.82, .78, .68), .86)
frame = material('window_cream', (.91, .86, .73), .45)
matte = material('cube_matte_sage', (.18, .36, .30), .85)
gloss = material('sphere_gloss_terracotta', (.55, .16, .075), .18, .15)
metal = material('lamp_dark_metal', (.045, .055, .065), .3, .65)
bulb = material('lamp_diffuser', (1, .79, .44), .4)

def box(name, loc, size, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('soft_edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj

# Interior dimensions 5 x 5 x 3 m. Blender Z-up -> glTF Y-up.
box('floor', (0, 0, -.1), (5.4, 5.4, .2), wood, .025)
box('wall_left', (-2.6, 0, 1.5), (.2, 5, 3), wall)
# Four solid pieces leave a REAL opening: x [-1.1, 1.1], z [1.1, 2.6].
box('wall_window_left', (-1.9, 2.6, 1.5), (1.6, .2, 3), wall)
box('wall_window_right', (1.9, 2.6, 1.5), (1.6, .2, 3), wall)
box('wall_window_below', (0, 2.6, .55), (2.2, .2, 1.1), wall)
box('wall_window_above', (0, 2.6, 2.8), (2.2, .2, .4), wall)
for name, loc, size in [
    ('window_frame_left', (-1.06, 2.6, 1.85), (.08, .24, 1.5)),
    ('window_frame_right', (1.06, 2.6, 1.85), (.08, .24, 1.5)),
    ('window_frame_top', (0, 2.6, 2.56), (2.2, .24, .08)),
    ('window_sill', (0, 2.55, 1.14), (2.3, .38, .08)),
    ('window_cross_vertical', (0, 2.6, 1.85), (.075, .24, 1.42)),
    ('window_cross_horizontal', (0, 2.6, 1.85), (2.12, .24, .075)),
]:
    box(name, loc, size, frame, .008)
box('test_cube', (-.8, -.9, .5), (1, 1, 1), matte, .07)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.55, location=(.9, -1.1, .55))
sphere = bpy.context.object
sphere.name = 'test_sphere'
sphere.data.materials.append(gloss)
for poly in sphere.data.polygons:
    poly.use_smooth = True
box('lamp_base', (1.7, 1.3, .06), (.5, .5, .12), metal, .04)
box('lamp_stem', (1.7, 1.3, 1.2), (.045, .045, 2.3), metal)
box('lamp_shade', (1.7, 1.3, 2.4), (.65, .55, .15), metal, .04)
box('lamp_diffuser', (1.7, 1.3, 2.31), (.5, .4, .025), bulb, .01)

meshes = [o for o in scene.objects if o.type == 'MESH']
expected = {o.name for o in meshes}
triangles = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
bpy.ops.export_scene.gltf(filepath=str(OUT/'lighting_test_room.glb'), export_format='GLB', export_cameras=False, export_lights=False, export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'lighting_test_room.blend'))
# Reimport the actual exported GLB, validate names/materials/scale and rays through glassless opening.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(OUT/'lighting_test_room.glb'))
imported = [o for o in scene.objects if o.type == 'MESH']
assert {o.name for o in imported} == expected
assert all(o.data.materials and o.data.materials[0].use_nodes for o in imported)
assert abs(bpy.data.objects['wall_left'].dimensions.z - 3) < .001
deps = bpy.context.evaluated_depsgraph_get()
for x, z in [(-.5, 1.5), (.5, 1.5), (-.5, 2.2), (.5, 2.2)]:
    assert not scene.ray_cast(deps, Vector((x, 3, z)), Vector((0, -1, 0)), distance=.8)[0]
assert scene.ray_cast(deps, Vector((0, 3, 2.2)), Vector((0, -1, 0)), distance=.8)[0]
report = {'triangles': triangles, 'meshes': len(imported), 'glb_bytes': (OUT/'lighting_test_room.glb').stat().st_size, 'interior_meters': [5, 5, 3], 'reimport_names_materials_scale_window_rays': 'passed', 'names': sorted(expected)}
(OUT/'lighting_test_room.validation.json').write_text(json.dumps(report, indent=2)+'\n')
print('ROOM_VALIDATION', json.dumps(report))

if '--render' in sys.argv:
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    bpy.ops.object.camera_add(location=(8, -10, 8))
    camera = bpy.context.object
    camera.rotation_euler = (Vector((0, 0, 1))-camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 9
    scene.camera = camera
    world = bpy.data.worlds.new('reference_world')
    world.use_nodes = True
    scene.world = world
    bpy.ops.object.light_add(type='SUN', location=(-1, 6, 6))
    sun = bpy.context.object
    sun.rotation_euler = Vector((.15, -1, -.8)).to_track_quat('-Z', 'Y').to_euler()
    sun.data.angle = .025
    bpy.ops.object.light_add(type='SPOT', location=(1.7, 1.3, 2.27))
    lamp = bpy.context.object
    lamp.rotation_euler = (Vector((0, 0, 0))-lamp.location).to_track_quat('-Z', 'Y').to_euler()
    lamp.data.color = (1, .65, .3)
    lamp.data.spot_size = 1.9
    lamp.data.spot_blend = .45
    lamp.data.shadow_soft_size = .08
    for mode in ['day', 'night']:
        sun.data.energy = 2.5 if mode == 'day' else 0
        lamp.data.energy = 0 if mode == 'day' else 350
        world.node_tree.nodes['Background'].inputs['Color'].default_value = (.55, .68, 1, 1)
        world.node_tree.nodes['Background'].inputs['Strength'].default_value = .4 if mode == 'day' else .035
        scene.render.filepath = str(OUT/f'lighting_test_room_{mode}.png')
        bpy.ops.render.render(write_still=True)
