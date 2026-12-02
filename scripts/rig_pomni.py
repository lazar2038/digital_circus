"""Run from project root: blender -b -t 2 -P scripts/rig_pomni.py"""
from pathlib import Path
import bpy
from mathutils import Vector
from math import radians

ROOT = Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT / 'art/pomni-source.glb'))
parts = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')

def xyz(x, y, z):
    return Vector((x, -z, y))

rig = bpy.data.objects.new('Pomni costume rig', bpy.data.armatures.new('Pomni'))
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')

def bone(name, x, y, z, parent=None):
    b = rig.data.edit_bones.new(name)
    b.head = xyz(x, y, z)
    b.tail = b.head + Vector((0, 0, .32))
    if parent:
        b.parent = rig.data.edit_bones[parent]

bone('body', 0, 1.48, 0)
bone('head', 0, 2.73, 0, 'body')
bone('hat', -.18, 4.08, 0, 'head')
bone('smile', .835, 2.93, 0, 'head')
for side, sign in [('r', 1), ('l', -1)]:
    bone('eye_' + side, .65, 3.50, sign*.40, 'head')
    bone('upper_' + side, 0, 2.42, sign*.68, 'body')
    bone('fore_' + side, 0, 1.83, sign*.76, 'upper_' + side)
    bone('palm_' + side, .14, .89, sign*.83, 'fore_' + side)
    bone('hip_' + side, 0, 1.49, sign*.39, 'body')
    bone('knee_' + side, 0, .83, sign*.39, 'hip_' + side)
    bone('shoe_' + side, 0, .26, sign*.39, 'knee_' + side)
bpy.ops.object.mode_set(mode='OBJECT')
rig.select_set(False)

for obj in parts:
    name = obj.name
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    if 'el_bogum' in name and len(obj.data.polygons) > 1500:
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new('Simplify cuff', 'DECIMATE')
        modifier.ratio = .19
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    lookup = {
        'kafa':'head', 'sac':'head', 'sapka':'hat', 'zil':'hat', 'zil_2':'hat',
        'agiz':'smile', 'goz_sag':'eye_r', 'goz_sol':'eye_l',
        'sol_ayak.001':'shoe_r', 'sol_ayak':'shoe_l',
    }
    side = 'r' if name.startswith('sag_') else 'l'
    target = lookup.get(name, 'body')
    if 'ayak_bacak' in name:
        target = 'knee_' + side
    elif 'bacak' in name:
        target = 'hip_' + side
    elif name in ('sag_el', 'sag_el.001'):
        side = 'r' if name == 'sag_el' else 'l'
        target = 'fore_' + side
    elif 'el_bogum' in name:
        target = 'fore_' + side
    elif 'kol' in name or name in ('sol_bogum','sag_bogum'):
        target = 'upper_' + side
    primary = obj.vertex_groups.new(name=target)
    if name in ('sag_el', 'sag_el.001'):
        palm = obj.vertex_groups.new(name='palm_' + side)
        for vertex in obj.data.vertices:
            height = (obj.matrix_world @ vertex.co).z
            weight = max(0, min(1, (.94-height)/.24))
            if weight:
                palm.add([vertex.index], weight, 'REPLACE')
            if weight < 1:
                primary.add([vertex.index], 1-weight, 'REPLACE')
    else:
        primary.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')
    color = obj.data.color_attributes.new(name='Costume', type='FLOAT_COLOR', domain='CORNER')
    for polygon in obj.data.polygons:
        base = obj.material_slots[polygon.material_index].material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value
        for index in polygon.loop_indices:
            color.data[index].color = base
    obj.select_set(True)

bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join()
model = bpy.context.object
model.name = 'Pomni'
model.data.materials.clear()
mat = bpy.data.materials.new('Costume')
mat.use_nodes = True
attr = mat.node_tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'Costume'
shader = mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .69
shader.inputs['Metallic'].default_value = 0
mat.node_tree.links.new(attr.outputs['Color'], shader.inputs['Base Color'])
model.data.materials.append(mat)
model.parent = rig
mod = model.modifiers.new('Skin', 'ARMATURE')
mod.object = rig
bpy.context.view_layer.objects.active = rig

for name in ('head', 'eye_r', 'eye_l', 'hat'):
    rig.pose.bones[name].rotation_mode = 'XYZ'

def clip(name, poses, end):
    for bone_name, property_name, frames in poses:
        part = rig.pose.bones[bone_name]
        for frame, value in frames:
            setattr(part, property_name, value)
            part.keyframe_insert(data_path=property_name, frame=frame)
    action = rig.animation_data.action
    action.name = name
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 1, action)
    track.mute = True
    rig.animation_data.action = None
    for part in rig.pose.bones:
        part.rotation_euler = (0,0,0)
        part.scale = (1,1,1)

clip('Look', [('head','rotation_euler',[(1,(0,0,0)),(14,(0,radians(-18),radians(20))),(32,(0,0,0))])], 32)
clip('Blink', [(eye,'scale',[(1,(1,1,1)),(5,(1,.08,1)),(10,(1,1,1))]) for eye in ('eye_r','eye_l')], 10)
for tr in rig.animation_data.nla_tracks:
    tr.mute = False
bpy.context.scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(ROOT / 'public/assets/pomni.glb'), export_format='GLB',
                         export_animations=True, export_animation_mode='NLA_TRACKS')
