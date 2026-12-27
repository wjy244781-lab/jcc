"""Render silent, numbered Cycles frames from the delivered character rig.

blender -b --factory-startup --disable-autoexec art/jinx/Jinx.blend \
  --python-exit-code 1 -P scripts/jinx-film.py -- dist/jinx-film
ffmpeg -framerate 24 -i dist/jinx-film/%04d.png -an -c:v libx264 \
  -pix_fmt yuv420p -crf 16 -movflags +faststart dist/Jinx.mp4
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(exist_ok=True,parents=True)
scene=bpy.context.scene
camera=scene.camera
actor=scene.objects['Jinx rig']
eyes=next(o.data.shape_keys for o in scene.objects if o.type=='MESH' and o.name.startswith('Eyelids'))
device=bpy.context.preferences.addons['cycles'].preferences
device.compute_device_type='OPTIX'
device.refresh_devices()
for gpu in device.devices:
    gpu.use=gpu.type=='OPTIX'
scene.cycles.device='GPU' if any(d.use for d in device.devices) else 'CPU'
scene.cycles.denoiser='OPTIX' if scene.cycles.device=='GPU' else 'OPENIMAGEDENOISE'
scene.render.resolution_x,scene.render.resolution_y=720,960
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.compression=10
scene.render.use_persistent_data=True
i=0
print('Rig',len(actor.pose.bones),'bones',list(bpy.data.actions.keys()),
      'images',[(x.name, bool(x.packed_file)) for x in bpy.data.images if x.type=='IMAGE'],flush=True)
for name,count,repeat,start,end,close in [
    ('idle',65,1,-6,29,True),('idle',48,1,-42,4,False),
    ('walk',50,4,-33,12,False),('attack',21,1,-46,-50,False),
    ('cast',32,1,-50,-29,False),('idle',39,1,-29,0,False)]:
    action=bpy.data.actions[name]
    for owner,kind in [(actor,'OBJECT'),(eyes,'KEY')]:
        owner.animation_data.action=action
        owner.animation_data.action_slot=next(slot for slot in action.slots if slot.target_id_type==kind)
    scene.cycles.samples=11 if close else 6
    for k in range(count):
        t=k/count
        f=(repeat*t%1)*action.frame_range[1]
        scene.frame_set(int(f),subframe=f%1)
        bpy.context.view_layer.update()
        ease=.5-.5*math.cos(math.pi*t)
        phi=math.radians(start+(end-start)*ease)
        target=Vector((0,0,1.016))
        extent=2.52 if name=='walk' else 2.34
        tilt=.054
        if close:
            target=actor.matrix_world @ actor.pose.bones['head'].head
            target+=Vector((-.024,0,-.028))
            extent=.638
            tilt+=.245*ease
        scene.objects['Cyclorama'].rotation_euler.z=phi
        camera.location=target+6*Vector((math.sin(phi),-math.cos(phi),tilt))
        camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=extent
        scene.render.filepath=str(out/('%04d.png'%i))
        bpy.ops.render.render(write_still=True)
        i+=1
print('Rendered',i,'frames',flush=True)
