"""Read-only mesh contact audit for Jinx's Blender project or authoring GLB.

blender -b -t 4 --factory-startup --disable-autoexec art/jinx/Jinx.blend \
  --python-exit-code 1 -P scripts/jinx-audit.py -- --out dist/jinx-polish/audit
For a source GLB omit the blend path and append --glb dist/jinx/blender/source/Jinx.glb.
"""
import argparse
import csv
import itertools
import math
from pathlib import Path
import sys
import time

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out',required=True,type=Path,help='destination for audit.csv and summary.txt')
parser.add_argument('--glb',type=Path,help='import an authoring GLB, exported with --source')
parser.add_argument('--clips',nargs='+',default=['idle','walk','attack','cast'])
parser.add_argument('--step',type=float,default=1,help='frame spacing, e.g. 0.5 for half frames')
parser.add_argument('--frames',nargs='+',type=float,help='use only these frames in each selected clip')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
if not math.isfinite(args.step) or args.step<=0:
    parser.error('step must be finite and positive')
if args.glb:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=48
    bpy.ops.import_scene.gltf(filepath=str(args.glb.resolve()),import_shading='NORMALS')
elif not bpy.data.filepath:
    parser.error('Load the project on the Blender command line or use --glb')
scene=bpy.context.scene
objects=scene.objects
body=objects['Jinx']
rig=objects['Jinx rig']
eyes=next(o for o in objects if o.name.startswith('Eyelids') and o.type=='MESH')
parts=[body,objects['Fishbones'],objects['Folding grip'],eyes]

def vertices(mesh):
    xyz=np.empty((len(mesh.vertices),3),np.float32)
    mesh.vertices.foreach_get('co',xyz.ravel())
    return xyz

def regions(o):
    # The bevel changes the launcher's vertex and triangle indices. Build
    # triangles and vertex coordinates from the same evaluated topology.
    evaluated=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    m=o.data if o==body else evaluated
    if len(m.vertices)!=len(evaluated.vertices):
        raise RuntimeError('Body authoring IDs require topology-preserving modifiers')
    tris=np.empty((len(m.loop_triangles),3),np.int32)
    m.loop_triangles.foreach_get('vertices',tris.ravel())
    if o==eyes: return {'eyes':tris}
    if o.name=='Folding grip': return {'frontGrip':tris}
    xyz=vertices(m)
    x,y,z=xyz[tris].mean(1).T*1000
    if o.name=='Fishbones':
        # The short main handle is aligned with the local Z axis at the origin.
        handle=(np.hypot(x,y)<36)&(z<98)
        return {'launcher':tris[~handle],'mainGrip':tris[handle]}
    if '_JOINTID' not in m.attributes:
        raise RuntimeError('The authoring GLB needs the --source flag for _JOINTID.')
    j=np.empty(len(xyz),np.float32)
    m.attributes['_JOINTID'].data.foreach_get('value',j)
    j=j.round().astype(int)
    # The two braids share an authoring ID. Use the actual chain assignment.
    left={g.index for g in o.vertex_groups if g.name.startswith('braidL.')}
    for i in np.flatnonzero(j==18):
        if any(g.weight>0 and g.group in left for g in m.vertices[i].groups):
            j[i]=28
    if not np.all(j[tris]==j[tris[:,0],None]):
        raise RuntimeError('A triangle crosses an authoring ID or a braid chain')
    c=j[tris[:,0]]
    # The arm and trouser skins each span two bones. Split at the rest joints.
    for region,joint,next_region in [(4,'forearmR',5),(9,'forearmL',10),(7,'shinR',8),(12,'shinL',13)]:
        c[(c==region)&(z<rig.data.bones[joint].head_local.z*1000)]=next_region
    # Include adjacent straps in the ammo test. All remaining thigh faces are
    # tested separately, including against the hands.
    c[(c==7)&(z>670)&(z<945)&(y<0)&(np.hypot(x+97,y)>100)]=40
    names={1:'torso',2:'head',3:'mantle',4:'upperR',5:'foreR',6:'handR',7:'thighR',
           8:'shinR',9:'upperL',10:'foreL',11:'handL',12:'thighL',13:'shinL',
           14:'bangs',15:'bootR',16:'bootL',17:'belt',18:'braidR',28:'braidL',
           38:'handR',39:'handR',40:'ammoZone'}
    result={}
    for a in np.unique(c):
        name=names[a]
        result.setdefault(name,[]).append(tris[c==a])
    return {k:np.concatenate(v) for k,v in result.items()}

# These are adjacent surfaces and expected grip contacts. Keep them in the
# report so that a new extreme overlap near a joint remains discoverable.
seams='''torso head,torso upperL,torso upperR,torso belt,torso thighL,torso thighR,
torso mantle,head bangs,head eyes,bangs eyes,head braidR,head braidL,braidR braidL,
upperL foreL,upperR foreR,foreL handL,foreR handR,thighL thighR,thighL belt,
thighR belt,thighR ammoZone,thighL ammoZone,thighR shinR,thighL shinL,shinL bootL,
shinR bootR,launcher mainGrip,launcher frontGrip,handL mainGrip,handR frontGrip'''
adjacent={frozenset(p.split()) for p in seams.split(',')}
groups={}
topology={}
for o in parts:
    groups[o]=[]
    for name,t in regions(o).items():
        ids,idx=np.unique(t,return_inverse=True)
        groups[o].append((name,ids,idx.reshape((-1,3)).tolist(),t))
    m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    topology[o]=(len(m.vertices),len(m.loop_triangles))
labels=[g[0] for v in groups.values() for g in v]
if len(labels)!=len(set(labels)) or not {'braidR','braidL','handR','handL'}<=set(labels):
    raise RuntimeError('Missing or duplicated region, check the authoring labels')
pairs=list(itertools.combinations(labels,2))
ground=('braidL','braidR','bootL','bootR','shinL','shinR')
rest_body=vertices(body.data)*1000
started=time.monotonic()


def evaluate(f):
    frame=math.floor(f)
    scene.frame_set(frame,subframe=f-frame)
    deps=bpy.context.evaluated_depsgraph_get()
    trees={}
    lows={}
    for o,regions_for_obj in groups.items():
        obj=o.evaluated_get(deps)
        world=np.asarray(obj.matrix_world)
        xyz=vertices(obj.data)
        if (len(xyz),len(obj.data.loop_triangles))!=topology[o]:
            raise RuntimeError('Evaluated topology changed on '+o.name)
        xyz=(xyz@world[:3,:3].T+world[:3,3])*1000
        if not np.isfinite(xyz).all():
            raise RuntimeError('Nonfinite coordinates on '+o.name)
        for name,ids,tri,t in regions_for_obj:
            bvh=BVHTree.FromPolygons(xyz[ids].tolist(),tri,all_triangles=True)
            trees[name]=(bvh,xyz,t)
            if name in ground:
                lows[name]=float(np.min(xyz[ids,2]))
    return trees,lows

def metrics(overlap,one,two):
    # Intersecting triangle AABBs bound the intersecting patch in world space.
    idx=np.array(overlap,dtype=np.int32)
    bbox=[]
    for k,(_,xyz,t) in enumerate((one,two)):
        pts=xyz[t[idx[:,k]]]
        bbox.append((pts.min(1),pts.max(1)))
    lo=np.maximum(bbox[0][0],bbox[1][0]).min(0)
    hi=np.minimum(bbox[0][1],bbox[1][1]).max(0)
    return [round(v,1) for v in [*lo,*hi]]

def ranges(hits,frames):
    if args.frames:
        return ','.join(f'{frames[i]:g}' for i in hits)
    segments=[]
    for k,run in itertools.groupby(enumerate(hits),lambda pair:pair[1]-pair[0]):
        values=[frames[i] for _,i in run]
        segments.append(f'{values[0]:g}' if len(values)==1 else f'{values[0]:g}-{values[-1]:g}')
    return ','.join(segments)

def log(msg):
    print(msg,flush=True)
    print(msg,file=summary,flush=True)

args.out.mkdir(parents=True,exist_ok=True)
with (args.out/'audit.csv').open('w',newline='') as report,(args.out/'summary.txt').open('w') as summary:
    writer=csv.writer(report)
    writer.writerow(['clip','frame','class','regionA','regionB','triangle_pairs','xmin_mm','ymin_mm','zmin_mm','xmax_mm','ymax_mm','zmax_mm'])
    log('Input '+str(args.glb or bpy.data.filepath))
    log('World axes Blender XYZ, bounds in mm. Peak counts measure intersecting triangle pairs.')
    log('Surface tests at sampled frames only. Counts depend on tessellation and do not measure depth.')
    log('Every pair of distinct regions is tested. The table omits zero counts.')
    log('The ammo zone also includes neighboring straps. The launcher includes both grip supports.')
    log('Regions '+str({name:len(t) for group in groups.values() for name,_,_,t in group}))
    for clip in args.clips:
        action=bpy.data.actions[clip]
        for target,kind in [(rig,'OBJECT'),(eyes.data.shape_keys,'KEY')]:
            anim=target.animation_data_create()
            anim.action=action
            anim.action_slot=next(s for s in action.slots if s.target_id_type==kind)
        start,end=action.frame_range
        frames=sorted(set(args.frames)) if args.frames else [*np.arange(start,end,args.step),end]
        if frames[0]<start or frames[-1]>end+.0001: raise ValueError(f'Frames outside {clip} range {start}..{end}')
        stats={p:[] for p in pairs}
        floor={k:[] for k in ground if k in labels}
        low_arm={k:[] for k in ('upperL','upperR')}
        for i,f in enumerate(frames):
            trees,lows=evaluate(f)
            for key,value in lows.items():
                floor[key].append(value)
            for a,b in pairs:
                hits=trees[a][0].overlap(trees[b][0])
                if not hits:continue
                status='joint/grip' if frozenset((a,b)) in adjacent else 'inspect'
                # Shoulder surfaces meet normally. Check the lower half of
                # each upper arm independently to expose contact at the ribs.
                if a=='torso' and b in low_arm:
                    side=b[-1]
                    limit=500*sum(rig.data.bones[k+side].head_local.z for k in ('shoulder','forearm'))
                    triangles=trees[b][2][np.asarray(hits)[:,1]]
                    n=int(np.sum(rest_body[triangles,2].mean(axis=1)<limit))
                    if n:
                        low_arm[b].append((i,n))
                box=metrics(hits,trees[a],trees[b]) if status=='inspect' else ['']*6
                writer.writerow([clip,round(f,6),status,a,b,len(hits),*box])
                stats[a,b].append((i,len(hits),box))
        report.flush()
        log(f'\n{clip} | {len(frames)} samples | {len(pairs)} pairs per sample | elapsed {time.monotonic()-started:.1f}s')
        log('Lowest world Z in mm | '+' | '.join(f'{k} {min(v):.1f} at {frames[np.argmin(v)]:g}' for k,v in floor.items()))
        for arm,items in low_arm.items():
            if items:
                idx,n=max(items,key=lambda item:item[1])
                span=ranges([x[0] for x in items],frames)
                log(f'Check torso / lower half of {arm} | {len(items)}/{len(frames)} at {span} | peak {n} frame {frames[idx]:g}')
        for expected in (False,True):
            log('JOINTS / GRIPS' if expected else 'INSPECT')
            for p,items in stats.items():
                if not items or (frozenset(p) in adjacent)!=expected:continue
                idx,n,box=max(items,key=lambda x:x[1])
                span=ranges([x[0] for x in items],frames)
                coords=' bounds mm '+str(box) if not expected else ''
                log(f'{p[0]} / {p[1]} | {len(items)}/{len(frames)} at {span} | peak {n} frame {frames[idx]:g}'+coords)
