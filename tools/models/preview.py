# Pictures of a model outside the game, with stand-in colours.
import bpy, math, os
from mathutils import Vector
from kit import V
ROLE = dict(paint='#12603a', trim='#f2b61b', hood='#1e1d20', lining='#3a3432', seat='#6d1a20', steel='#c4c8cb', rim='#c4c8cb', cap='#8d9296', lamp='#fff1c9'); HOW = dict(paint=(.0, .28, 1), chrome=(.95, .15, 0), rim=(.8, .3, 0), glass=(.0, .05, 0), light=(0, .12, 1), leather=(0, .42, 0), cloth=(0, .9, 0), tyre=(0, .85, 0), matte=(0, .7, 0))
def show(folder, name, body, wheel, spots, r, views=((3.0, 1.7, 3.4), (-3.0, 1.5, -3.2), (3.9, 1.1, 0), (1.35, 1.75, 1.2)), at=(0, .85, -.15)):
    sc = bpy.context.scene; lin = lambda c: ((c+.055)/1.055)**2.4 if c > .04045 else c/12.92
    for m in bpy.data.materials:
        if '|' not in m.name: continue
        role, kind = m.name.split('|'); h = ROLE.get(role, role); c = [lin(int(h[i:i+2], 16)/255) for i in (1, 3, 5)]; metal, rough, coat = HOW.get(kind, (0, .7, 0)); n = m.node_tree; b = n.nodes['Principled BSDF']; a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[6].default_value = (*c, 1); n.links.new(a.outputs[0], x.inputs[7]); n.links.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat
    for o in bpy.data.objects: o.hide_render = True
    body.hide_render = False
    for x, z in spots: w = wheel.copy(); sc.collection.objects.link(w); w.location = V((x, r, z)); w.hide_render = False
    bpy.ops.mesh.primitive_plane_add(size=40); g = bpy.context.object; m = bpy.data.materials.new('ground'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .27, .22, 1); g.data.materials.append(m)
    w = sc.world; w.use_nodes = True; n = w.node_tree; s = n.nodes.new('ShaderNodeTexSky'); s.sun_elevation = .8; s.sun_rotation = 2.2; n.links.new(s.outputs[0], n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value = .22
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 50; sc.render.resolution_x = 1100; sc.render.resolution_y = 850; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.render.image_settings.file_format = 'JPEG'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]; sc.cycles.device = 'GPU'
    except Exception as e: print('no graphics card', e)
    for i, v in enumerate(views): t = V(at if i < 3 else (0, .95, -.1)); c.location = V(v); c.data.lens = 50 if i < 3 else 24; c.rotation_euler = (t-c.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(folder, f'{name}{i}.jpg'); bpy.ops.render.render(write_still=True)
