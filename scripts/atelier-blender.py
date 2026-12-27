"""Blender 4.5 batch bake and editable rig import. IDs are zero-based."""
from pathlib import Path
import sys
import base64
import json
from math import sin,cos,sqrt,pi
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

out=Path('dist/atelier').resolve()
mode,*args=sys.argv[sys.argv.index('--')+1:]
heroes=list(map(int,args)) or [i for i in range(63) if i!=53]

def bake(i):
    raw=(out/'input'/f'{i}.mesh').read_bytes()
    n,m,sig=map(int,np.frombuffer(raw,'<u4',3))
    points=np.frombuffer(raw,'<f4',n*3,12).reshape(n,3)
    normals=np.frombuffer(raw,'<i2',n*3,12+n*12).reshape(n,3)/32767.
    joint=np.frombuffer(raw,'u1',n,12+n*18)
    tri=np.frombuffer(raw,'<u4',m,12+n*19).reshape(-1,3)
    # A stratified cosine hemisphere. Starting just above the surface avoids
    # self hits. At the cheek use a much shorter reach than on armour.
    rays=[]
    for s in range(10):
        r=sqrt((s+.5)/10)
        rays.append((r*cos(2.399963*s),r*sin(2.399963*s),sqrt(1-r*r)))
    darkness=np.zeros(n)
    up=Vector((0,1,0))
    side=Vector((1,0,0))
    for j in np.unique(joint):
        indices=np.where(joint==j)[0]
        faces=tri[joint[tri[:,0]]==j]-indices[0]
        bvh=BVHTree.FromPolygons(points[indices].tolist(),faces.tolist(),all_triangles=True)
        reach=.024 if j==2 else .052
        for k in indices.tolist():
            norm=Vector(normals[k])
            u=norm.cross(up if abs(norm.y)<.92 else side).normalized()
            v=norm.cross(u)
            p=Vector(points[k])+norm*.00055
            shadow=0.
            for a,b,c in rays:
                distance=bvh.ray_cast(p,u*a+v*b+norm*c,reach)[3]
                if distance is not None:
                    shadow+=(1-distance/reach)**1.5
            darkness[k]=min(15,shadow*2.45)
    # Diffusion along the original edges keeps skin soft without bleeding
    # detail across separate cloth panels, teeth or eyes.
    edges=np.vstack((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]))
    left,right=edges.T
    total=np.maximum(1,np.bincount(left,minlength=n))
    for _ in range(2):
        darkness=darkness*.53+.47*np.bincount(left,weights=darkness[right],minlength=n)/total
    data=bytearray()
    for val in np.rint(darkness).astype('u1').tolist():
        if data and data[-1]<240 and data[-1]&15==val:data[-1]+=16
        else:data.append(val)
    (out/'shading'/f'{i}.json').write_text(json.dumps([sig,base64.b64encode(data).decode()]))
    print('baked',i,n,len(data),flush=True)

def studio(i):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path=next((out/'glb').glob(f'{i:02}-*.glb'))
    bpy.ops.import_scene.gltf(filepath=str(path),import_pack_images=True,merge_vertices=False,
                             bone_heuristic='TEMPERANCE',import_shading='NORMALS')
    scene=bpy.context.scene
    scene.render.fps=48
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    assert len(rig.data.bones)==19,rig.name
    assert len(bpy.data.actions)>=4,path
    for a in bpy.data.actions:a.use_fake_user=True
    scene.frame_start=0
    scene.frame_end=max(1,int(max(a.frame_range.y for a in bpy.data.actions)))
    scene.frame_set(0)
    scene.render.engine='CYCLES'
    scene.cycles.samples=25
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=True
    scene.cycles.use_adaptive_sampling=True
    scene.render.resolution_x=620
    scene.render.resolution_y=820
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Blue ambient')
    scene.world.color=(.225,.31,.45)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.image_settings.file_format='PNG'
    bpy.context.view_layer.update()
    parts=[]
    dg=bpy.context.evaluated_depsgraph_get()
    for obj in scene.objects:
        if obj.type!='MESH':continue
        ob=obj.evaluated_get(dg)
        v=np.empty(len(ob.data.vertices)*3,dtype=np.float32)
        ob.data.vertices.foreach_get('co',v)
        transform=np.array(ob.matrix_world)
        parts.append(v.reshape(-1,3)@transform[:3,:3].T+transform[:3,3])
    points=np.vstack(parts)
    top=points[:,2].max()
    bottom=min(points[:,2].min(),0.)
    focus=Vector((0,0,(top+bottom)/2))
    def point(obj,target=focus):
        obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
    for pos,color,energy,radius in [
        ((-2.2,-3.2,4.1),(1,.81,.69),310,2.55),
        ((2.8,-1.6,2.4),(.61,.79,1),150,2.15),
        ((-1.8,1.8,3),(.29,.71,1),390,1.45),
        ((2.1,1.4,2.8),(.89,.45,1),210,1.28)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.data.energy=energy
        lamp.data.color=color
        lamp.data.size=radius
        lamp.data.shape='DISK'
        point(lamp)
    view_x=-1.65 if i in (5,54) else 1.65
    bpy.ops.object.camera_add(location=(view_x,-6.25,focus.z+.5))
    camera=bpy.context.object
    scene.camera=camera
    camera.data.type='ORTHO'
    point(camera)
    bpy.context.view_layer.update()
    local=np.array(camera.matrix_world.inverted())
    projected=points@local[:3,:3].T+local[:3,3]
    low,high=projected.min(axis=0),projected.max(axis=0)
    diameter=max(top-bottom,(high[0]-low[0])*820/620,1.48)
    camera.location+=camera.rotation_euler.to_matrix()@Vector(((low[0]+high[0])*.5,0.,0.))
    camera.data.ortho_scale=diameter*1.17
    # The studio is excluded from the exported game meshes.
    def surface(label,color,metal,rough):
        m=bpy.data.materials.new(label)
        m.use_nodes=True
        node=m.node_tree.nodes.get('Principled BSDF')
        node.inputs['Base Color'].default_value=(*color,1.)
        node.inputs['Metallic'].default_value=metal
        node.inputs['Roughness'].default_value=rough
        return m
    slate=surface('Blue slate',(.023,.061,.083),.62,.39)
    brass=surface('Brushed rim',(.44,.235,.069),.89,.36)
    for r,z,depth,mat in [(.86,-.029,.056,slate),(.867,-.047,.009,brass),(.913,-.086,.069,slate)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=depth,location=(0,0,bottom+z))
        drum=bpy.context.object
        drum.data.materials.append(mat)
        bevel=drum.modifiers.new('Polished edge','BEVEL')
        bevel.width=.002 if mat==brass else .009
        bevel.segments=3
    bpy.ops.mesh.primitive_torus_add(major_radius=.811,minor_radius=.003,major_segments=128,
                                    minor_segments=8,location=(0,0,bottom-.001))
    bpy.context.object.data.materials.append(brass)
    bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,bottom-.121))
    bpy.context.object.data.materials.append(surface('Ground',(.009,.016,.026),.08,.68))
    # Radial gradient over a single continuous studio backdrop.
    bpy.ops.mesh.primitive_plane_add(size=8,location=(0,3,focus.z+.3),rotation=(pi/2,0,0))
    screen=surface('Portrait gradient',(.04,.08,.13),0.,1.)
    nt=screen.node_tree
    coord=nt.nodes.new('ShaderNodeTexCoord')
    gradient=nt.nodes.new('ShaderNodeVectorMath')
    gradient.operation='DISTANCE'
    gradient.inputs[1].default_value=(.5-view_x*3/6.25/8,.505,0)
    nt.links.new(coord.outputs['UV'],gradient.inputs[0])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(.091,.156,.24,1.)
    ramp.color_ramp.elements[1].position=.237
    ramp.color_ramp.elements[1].color=(.004,.009,.021,1.)
    ramp.color_ramp.interpolation='EASE'
    nt.links.new(gradient.outputs['Value'],ramp.inputs[0])
    emit=nt.nodes.new('ShaderNodeEmission')
    nt.links.new(ramp.outputs['Color'],emit.inputs[0])
    nt.links.new(emit.outputs[0],nt.nodes.get('Material Output').inputs['Surface'])
    bpy.context.object.data.materials.append(screen)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.shading.color_type='VERTEX'
    (out/'blend').mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'blend'/(path.stem+'.blend')),compress=True)
    if mode=='render':
        (out/'cycles').mkdir(exist_ok=True)
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='OPTIX'
        prefs.get_devices()
        if any(d.type=='OPTIX' for d in prefs.devices):
            for d in prefs.devices:d.use=d.type=='OPTIX'
            scene.cycles.device='GPU'
            scene.cycles.denoiser='OPTIX'
        scene.render.filepath=str(out/'cycles'/f'{i:02}.png')
        bpy.ops.render.render(write_still=True)

for i in heroes:
    if mode=='bake':bake(i)
    elif mode in ('studio','render'):studio(i)
    else:raise ValueError(mode)
