"""Blender 4.5: edit the source rig, bake the corrections and render review cameras.

node scripts/jinx-export.mjs dist/jinx/blender/source --source
blender -b -t 8 -P scripts/jinx-blender.py -- 7
"""
import base64
import math
import json
import re
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
stage = int(args[0])
review = next((v[7:] for v in args[1:] if v.startswith('--pass=')), '')
if review and not re.fullmatch(r'[a-zA-Z0-9_-]+', review):
    raise ValueError('Invalid pass directory')
draft = '--draft' in args
root = Path('dist/jinx-polish/blender' if review else 'dist/jinx/blender').resolve()
out = root.parent/review if review else root / f'{stage:02d}'
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 48
bpy.ops.import_scene.gltf(filepath=str(root/'source/Jinx.glb'), import_shading='NORMALS')
rig = bpy.data.objects['Jinx rig']
launcher = bpy.data.objects['Fishbones']
handle = bpy.data.objects.get('Folding grip')
body = bpy.data.objects['Jinx']
eyes = next(o for o in scene.objects if o.type == 'MESH' and o.name.startswith('Eyelids'))
head = rig.data.bones['head'].head_local
scene.frame_start = 0
scene.frame_end = 128
scene.frame_set(0)
rig.show_in_front = False
rig.data.display_type = 'STICK'

# Work in millimetres relative to the skull. Move the eye, lash and lip
# surfaces together with their respective local planes, including shape keys.
def falloff(x, y=0):
    return math.exp(-x*x-y*y)


def expression(j, point):
    if j != 2:
        return
    x, depth, h = (point - head) * 1000
    z = -depth
    a = abs(x)
    if z < -30 or h > 70 or a > 107:
        return
    front = min(1, max(0, (z+28)/76))
    chin = falloff((h+101)/29, a/68)
    cheek = falloff((h+24)/17, (a-57)/24)
    socket = falloff((h-5)/14, (a-43)/23)
    brow = falloff((h-27)/13, (a-35)/31)
    smile = falloff((h+51)/16, (a-43)/13)
    # Flatten the submalar plane and sharpen the asymmetric smile.
    point.x += .001*(-.105*x*chin - .046*x*falloff((h+60)/24) + .018*x*cheek)*front
    point.z += .001*((.035*x-.65)*smile + .023*x*brow + 1.5*chin)*front
    point.y -= .001*(3.1*cheek - 2.55*socket + 2.05*brow + .85*chin
                     - 2.3*falloff((a-63)/24, (h+61)/20)
                     + 1.8*falloff(a/10, (h+16)/21))*front


def silhouette(j, point):
    x, depth, h = point * 1000
    if j == 1:
        y = h-1085.7
        # Scapula and a soft clavicular hollow. Pull the abdomen in below
        # the belt without moving the waistband or the neck joint.
        clavicle = falloff((y-530-.13*abs(x))/22, (abs(x)-84)/71)
        waist = falloff((y-174)/89)
        point.x -= .001*x*(.043*waist+.022*falloff((y-405)/117))
        point.y += .001*(2.7*clavicle-2.4*falloff((y-507)/45, x/48)) if depth < 0 else 0
        point.y -= .000024*depth*waist
        point.z -= .000016*max(y-66, 0)*falloff((y-355)/214)
    elif j in (4, 9):
        sign = 1 if j == 9 else -1
        level = h-1613.7
        triceps = falloff((level+146)/82, (depth-26)/31)
        elbow = falloff((level+293)/41)
        point.x += .001*sign*(1.8*triceps-1.65*elbow)
        point.y += .001*(2.7*triceps+2.9*elbow*math.tanh(depth/21))
    elif j in (7, 12):
        knee = falloff((h-605)/47)
        calf = falloff((h-478)/85)
        point.y -= .001*(3.8*knee*falloff((depth+44)/32) - 2.4*calf)
        if j == 12:
            point.x += .000035*(x-97)*calf
    elif j in (6, 38):
        # Fold the last two fingers slightly further under the palm.
        t = max(0, min(1, (938-h)/64))
        point.x += .001*(8+4*math.tanh(depth/22))*t
        point.z += .001*5*t*t


def couture(j, point):
    x, depth, h = point * 1000
    if j in (14, 2):
        z = h-1870.7
        if j == 2 and z < 65 and abs(x) < 101:
            return
        # Curl the long swept fringe out from the cheek at its tip.
        wave = falloff((x+142)/56, (z+54)/107)
        front = max(0, min(1, (24-depth)/94))
        point.x -= .001*front*wave*(8+9*math.sin((z-18)/47))
        point.y -= .001*front*wave*10
        if z > 67:
            point.z += .001*falloff((z-134)/54)*(9*falloff((x+48)/46)-4*falloff((x-39)/57))
    elif j == 18:
        # Keep the roots behind the shoulder and split the two silhouettes
        # at the level of the hip. Gather the tips inwards under each cuff.
        point.x -= .001*math.copysign(20*falloff((h-602)/183), x)
        point.y += .001*falloff((h-1484)/133)*18
        point.z += .001*falloff((h-324)/215)*(18 if x > 0 else 9)
    elif j == 17:
        # The crossed belt sits high on the raised hip.
        point.z += .001*(14+4*math.sin(x/75))
    elif j in (7,12) and h > 1000:
        point.z += .001*min(15,max(0,(h-1000)*.124))
    elif j == 7:
        fold = falloff((h-546)/68)
        point.z += .001*fold*(7*math.sin((x+depth)/41)-4*math.sin(depth/19))
        point.x += .001*fold*2.8*math.sin(h/19)
    elif j == 1 and 1350 < h < 1530:
        # Ease the side panel of the leather without a break at the hem.
        pull = falloff((h-1440)/57, (abs(x)-115)/30)
        point.x += .001*pull*math.copysign(2*math.cos((h+depth*.47)/14), x)


def machinery(j, point):
    x, depth, h = point * 1000
    b = h-184
    z = -depth
    # Flare the upper shell toward the brow. Tilt the steel nose just beyond
    # the hot lower jaw. The slide and the main grip remain on the bore axis.
    t = min(1, max(0, (z-122)/240))
    top = min(1, max(0, (b+3)/61))
    point.y -= .001*(18*top-6*(1-top))*t*t
    point.z += .001*t*(9*top*top-3*(1-top))
    point.x += .001*.035*(x-14)*falloff((z-202)/68)*top


def sculpt(obj, name, brush):
    mesh = obj.data
    if not mesh.shape_keys:
        obj.shape_key_add(name='Basis')
    sculpt_key = obj.shape_key_add(name=name, from_mix=True)
    joints = mesh.attributes['_JOINTID'].data
    for i, v in enumerate(sculpt_key.data):
        brush(round(joints[i].value), v.co)
    # Absolute mixed mesh above becomes a relative correction, additive to
    # blink and the other editable art passes.
    for k in list(mesh.shape_keys.key_blocks)[1:-1]:
        if k.value:
            for i, v in enumerate(sculpt_key.data):
                v.co -= (k.data[i].co - k.relative_key.data[i].co) * k.value
    sculpt_key.value = 1
    bpy.context.view_layer.update()


def bake():
    # The GLB carries source IDs solely during authoring. Store sparse offsets
    # in 0.01 mm increments. Position axes are converted back to Three.js.
    records = {}
    for obj in [body, eyes, launcher]:
        mesh = obj.data
        if not mesh.shape_keys:
            continue
        keys = list(mesh.shape_keys.key_blocks)
        edit = [k for k in keys if k.name.startswith('Sculpt')]
        for i, attr in enumerate(mesh.attributes['_SOURCEID'].data):
            delta = Vector((0, 0, 0))
            for key in edit:
                delta += key.data[i].co - keys[0].data[i].co
            offset = tuple(round(q*100000) for q in (delta.x, delta.z, -delta.y))
            if any(offset):
                records[round(attr.value)] = offset
    packed = b''.join(struct.pack('<Ihhh', index, *offset) for index, offset in sorted(records.items()))
    data = base64.b64encode(packed).decode('ascii')
    with (root/'source/Jinx.glb').open('rb') as src:
        src.seek(12)
        size, _ = struct.unpack('<II',src.read(8))
        count = json.loads(src.read(size))['asset']['extras']['vertexCount']
    Path('ui/jinx-corrections.js').write_text(
        '// Generated by scripts/jinx-blender.py from the editable Blender sculpt keys.\n'
        + f"export const vertexCount={count}\n"
        + "export const corrections='" + data + "'\n")
    print('Corrected vertices', len(records))


for step, title, brush in [(1, 'expression', expression), (2, 'anatomy', silhouette),
                           (3, 'costume', couture), (4, 'receiver', machinery)]:
    if step <= stage:
        for obj in ([launcher] if step == 4 else [body, eyes] if step in (1,3) else [body]):
            sculpt(obj, 'Sculpt ' + title, brush)
if stage >= 4:
    bevel = launcher.modifiers.new('Machined edges', 'BEVEL')
    bevel.width = .0011
    bevel.segments = 2
    bevel.limit_method = 'ANGLE'
    bevel.angle_limit = math.radians(39)
    bevel.harden_normals = True
    bevel.use_clamp_overlap = True
if stage == 7 and (not review or '--save' in args):
    bake()

scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.refresh_devices()
for device in prefs.devices:
    device.use = device.type == 'OPTIX'
scene.cycles.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'
scene.cycles.samples = 12 if stage >= 5 else 6
if review:
    scene.cycles.samples = 7 if draft else 28
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 2
scene.cycles.use_denoising = True
if scene.cycles.device == 'GPU':
    scene.cycles.denoiser = 'OPTIX'
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_animated_seed = False
scene.render.use_persistent_data = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Dusk')
scene.world.use_nodes = True
world = scene.world.node_tree
world.nodes['Background'].inputs[0].default_value = (.058, .094, .14, 1)
world.nodes['Background'].inputs[1].default_value = .76

def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z', 'Y').to_euler()


def softbox(name, pos, color, power, width):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.shape, data.size, data.color = power, 'DISK', width, color
    data.use_shadow = True
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = pos
    aim(light, (0,0,1.32))


softbox('Key', (-2.9,-3.7,4.7), (1,.84,.76), 365, 3.1)
softbox('Window', (2.7,-3.5,2.2), (.67,.8,1), 180, 3.6)
softbox('Rim', (-2.4,2,3.2), (.32,.64,1), 475, 2)
softbox('Kicker', (2,1.5,3.5), (1,.58,.77), 180, 2)

# A seamless cyclorama rotates with the inspection camera. It receives real
# soft shadows and a dark gradient without a horizon cutting through the model.
def cyclorama():
    rows = [(-7, -.001), (0,-.001), (1.0,-.001)]
    for index in range(1,17):
        theta = math.pi*index/32
        rows.append((1+math.sin(theta),1-math.cos(theta)-.001))
    rows.append((2, 8))
    verts = [(x,y,z) for y,z in rows for x in (-9,9)]
    faces = [(i, i+1, i+3, i+2) for i in range(0,len(verts)-2,2)]
    mesh = bpy.data.meshes.new('Seamless ground')
    mesh.from_pydata(verts,[],faces)
    for poly in mesh.polygons:
        poly.use_smooth=True
    obj=bpy.data.objects.new('Cyclorama',mesh)
    scene.collection.objects.link(obj)
    mat=bpy.data.materials.new('Slate')
    mat.use_nodes=True
    shader=mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value=(.024,.046,.063,1)
    shader.inputs['Roughness'].default_value=.91
    shader.inputs['Specular IOR Level'].default_value=.09
    mesh.materials.append(mat)
    return obj


def finish_materials():
    for name,level in [('Skin',.245),('Hair',.145),('Eyes',.113),('Leather',.28),
                       ('Fabric',.19),('Metal',.44),('Rubber',.2)]:
        mat=bpy.data.materials[name]
        nodes=mat.node_tree.nodes
        shader=nodes['Principled BSDF']
        shader.inputs['Specular IOR Level'].default_value=level
        nodes['Normal Map'].inputs['Strength'].default_value=.63 if name!='Hair' else .84
        if name=='Skin':
            shader.inputs['Subsurface Weight'].default_value=.069
            shader.inputs['Subsurface Scale'].default_value=.004
            shader.inputs['Subsurface Radius'].default_value=(1,.51,.35)
            socket=shader.inputs['Base Color']
            source=socket.links[0].from_socket
            pigment=nodes.new('ShaderNodeMixRGB')
            pigment.blend_type='MULTIPLY'
            pigment.inputs[0].default_value=.87
            pigment.inputs[2].default_value=(1,.86,.75,1)
            mat.node_tree.links.new(source,pigment.inputs[1])
            mat.node_tree.links.new(pigment.outputs[0],socket)
        elif name=='Eyes':
            shader.inputs['Coat Weight'].default_value=.023
            shader.inputs['Coat Roughness'].default_value=.28
        elif name=='Hair':
            shader.inputs['Anisotropic'].default_value=.73
            shader.inputs['Anisotropic Rotation'].default_value=.25
            uv_tangent=nodes.new('ShaderNodeTangent')
            uv_tangent.direction_type='UV_MAP'
            mat.node_tree.links.new(uv_tangent.outputs[0],shader.inputs['Tangent'])
            shader.inputs['Sheen Weight'].default_value=.145
            shader.inputs['Sheen Tint'].default_value=(.12,.34,.83,1)
        elif name=='Leather':
            shader.inputs['Sheen Weight'].default_value=.08
    glow=bpy.data.materials['Light'].node_tree.nodes['Principled BSDF']
    glow.inputs['Emission Color'].default_value=(1,.045,.33,1)
    glow.inputs['Emission Strength'].default_value=2.25
    scene.use_nodes=True
    tree=scene.node_tree
    glare=tree.nodes.new('CompositorNodeGlare')
    glare.glare_type='FOG_GLOW'
    glare.quality='HIGH'
    glare.inputs['Threshold'].default_value=1.55
    glare.inputs['Strength'].default_value=.14
    tree.links.new(tree.nodes['Render Layers'].outputs['Image'],glare.inputs['Image'])
    tree.links.new(glare.outputs['Image'],tree.nodes['Composite'].inputs['Image'])


floor=None
if stage>=5:
    finish_materials()
    floor=cyclorama()
    bpy.data.lights['Key'].energy=440
    bpy.data.lights['Window'].energy=116
    bpy.data.lights['Rim'].energy=655
    bpy.data.lights['Kicker'].color=(.65,.43,1)
    bpy.data.lights['Kicker'].energy=215


def override(name, wire=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    node = tree.nodes['Principled BSDF']
    node.inputs['Base Color'].default_value = (.39,.4,.42,1)
    node.inputs['Roughness'].default_value = .8
    if wire:
        line = tree.nodes.new('ShaderNodeWireframe')
        line.use_pixel_size = True
        line.inputs[0].default_value = .53
        ramp = tree.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (.014,.024,.034,1)
        ramp.color_ramp.elements[1].color = (.29,.62,.78,1)
        tree.links.new(line.outputs['Fac'],ramp.inputs[0])
        tree.links.new(ramp.outputs[0],node.inputs['Base Color'])
    return mat


clay = override('Clay')
wire = override('Triangles', True)
camera = bpy.data.objects.new('Art review', bpy.data.cameras.new('Turntable'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = 'ORTHO'


def shot(name, angle=0):
    clip,frame = {'walk':('walk',6),'attack':('attack',16),'cast':('cast',26),
                  'support':('attack',16),'blink':('idle',62),'aim':('attack',16),
                  'stride':('walk',19),'kick':('cast',23)}.get(name,('idle',0))
    rig.animation_data.action = bpy.data.actions[clip]
    rig.animation_data.action_slot = rig.animation_data.action.slots[0]
    keys=eyes.data.shape_keys
    keys.animation_data.action=bpy.data.actions[clip]
    keys.animation_data.action_slot=next(s for s in keys.animation_data.action.slots if s.target_id_type=='KEY')
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    target = Vector((0,0,1.028))
    width, height, extent = 720, 1000, 2.27
    elevation = .032 if stage<5 else .054
    if name in ('walk','stride','kick'):
        extent=2.39
        target.x=-.06
        if name != 'walk':
            target.x=.105
            extent=2.52
    if name.startswith('face') or name in ('portrait','blink','level','aim','temple','key-art'):
        target = rig.matrix_world @ rig.pose.bones['head'].head
        target.z += .019
        target.x -= .016
        width, height, extent = 850, 805, .505
        elevation = .05 if name == 'face' else .23
        if name in ('portrait','blink','aim','key-art'):
            target.z -= .070
            target.x -= .005
            width, height, extent = 820, 820, .438
            elevation = .052
        if name == 'level':
            elevation = .45
        if name == 'temple':
            elevation = .49
        if name=='key-art':
            target.x -= .008
            target.z -= .008
            extent=.423
            elevation=.031
            backdrop=bpy.data.materials['Slate'].node_tree.nodes['Principled BSDF'].inputs['Base Color']
            backdrop.default_value=(.081,.019,.078,1)
            bpy.data.lights['Kicker'].color=(1,.21,.64)
            bpy.data.lights['Rim'].energy=1050
            bpy.data.lights['Key'].energy=495
            bpy.data.lights['Window'].energy=92
        launcher.hide_render = True
        if handle:
            handle.hide_render = True
    if name in ('grip','free','support'):
        point = 'support palm' if name != 'grip' else 'weaponL'
        target = rig.matrix_world @ rig.pose.bones[point].head
        width, height, extent = 760, 732, .326
        elevation = .16
    if name == 'weapon':
        target = launcher.matrix_world @ Vector((.014,0,.184))
        width, height, extent = 1000, 800, .969
        body.hide_render = eyes.hide_render = True
    if stage == 7:
        width, height = int(width*1.5),int(height*1.5)
    if review and not draft:
        scene.cycles.samples = 64 if name in ('portrait','key-art','face','face-angle','aim','level') else 22
    if draft:
        width, height = round(width*.56),round(height*.56)
    scene.view_layers[0].material_override = {'clay':clay,'wire':wire}.get(name)
    phi = math.radians(angle)
    if floor:
        floor.rotation_euler.z = phi
        floor.hide_render = name in ("wire", "clay")
    camera.location = target + 6*Vector((math.sin(phi), -math.cos(phi), elevation))
    camera.data.ortho_scale = extent
    aim(camera,target)
    scene.render.resolution_x, scene.render.resolution_y = width,height
    scene.render.filepath = str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
    if name=='key-art':
        backdrop.default_value=(.024,.046,.063,1)
        bpy.data.lights['Kicker'].color=(.65,.43,1)
        bpy.data.lights['Rim'].energy=655
        bpy.data.lights['Key'].energy=440
        bpy.data.lights['Window'].energy=116
    body.hide_render = eyes.hide_render = launcher.hide_render = False
    if handle:
        handle.hide_render = False
    scene.view_layers[0].material_override = None
    print('SHOT', stage, name, flush=True)


views = {'face':0, 'front':0, 'three-quarter':45, 'profile':90, 'back':180, 'weapon':-28,
         'clay':-10, 'wire':-18, 'face-angle':45, 'face-profile':93}
if stage >= 6:
    views = {'walk':-35, 'attack':-54, 'cast':-35, **views}
if stage == 7:
    views.pop('front')
    views['front'] = 0
if review:
    views.update({'portrait':0,'face-left':-43,'face-right':63,'level':10,
                  'blink':0,'aim':23,'temple':-91,'grip':63,'free':-38,'support':-48,
                  'reverse':-90,'left':-45,'rear-left':-135,'rear-right':135,'stride':38,'kick':-68,
                  'key-art':-3})
for name, angle in views.items():
    if len(args)==1 or name in args[1:] or (name == 'front' and '--save' in args):
        shot(name, angle)
if stage == 7 and (len(args)==1 or '--save' in args):
    if review:
        # Store the game pose, even after the last close-up was a combat frame.
        for owner, kind in [(rig,'OBJECT'), (eyes.data.shape_keys,'KEY')]:
            owner.animation_data.action = bpy.data.actions['idle']
            owner.animation_data.action_slot = next(s for s in bpy.data.actions['idle'].slots if s.target_id_type==kind)
        scene.frame_set(0)
        camera.data.ortho_scale = 2.27
        camera.location = (0,-6,1.352)
        aim(camera, (0,0,1.028))
        floor.rotation_euler.z = 0
        scene.render.resolution_x,scene.render.resolution_y = 1080,1500
    scene.render.use_persistent_data = False
    scene.render.filepath = '//renders/Jinx-'
    bpy.context.preferences.filepaths.save_version = 0
    for action in bpy.data.actions:
        action.use_fake_user = True
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.region_3d.view_perspective='CAMERA'
                view.overlay.show_overlays=False
                view.shading.color_type='VERTEX'
    scene.cycles.samples = 48
    bpy.ops.file.pack_all()
    bpy.context.view_layer.objects.active = body
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'Jinx.blend'),compress=True)
