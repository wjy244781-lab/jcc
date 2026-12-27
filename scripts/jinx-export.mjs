// node scripts/jinx-export.mjs [output-directory]
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import * as T from 'three'
import {HEROES} from '../game/content.js'
import {modelData} from '../ui/figures.js'
import {createRig,pose} from '../ui/rig.js'
import * as face from '../ui/deform.js'

const out=process.argv[2]??fileURLToPath(new URL('../dist/jinx/',import.meta.url))
const source=process.argv.includes('--source')
const id=Number(process.argv.find(arg=>arg.startsWith('--hero='))?.slice(7)??53)
if(!HEROES[id])throw Error('Invalid character id')
const title=id===53?'Jinx':String(id).padStart(2,'0')+'-'+HEROES[id].name
const {geo,p,type}=modelData(id,source)
const a=geo.attributes
const rig=createRig(id)
rig.root.updateMatrixWorld(true)
const rest=rig.bones.map(b=>b.matrixWorld.clone())
const normalMatrix=rest.map(m=>new T.Matrix3().getNormalMatrix(m))
const grip=rig.bones.indexOf(rig.hands[1]),hinge=rig.bones.indexOf(rig.foregrip)

// Typed arrays are packed into aligned buffer views, with a single embedded BIN.
function document(name){
  const json={asset:{version:'2.0',generator:'Yunhai Yijing / '+title},scene:0,
    scenes:[{name,nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[]}
  if(source)json.asset.extras={vertexCount:a.position.count}
  const blocks=[]
  let size=0
  function view(array){
    const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength)
    const i=json.bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.length})-1
    const pad=(-bytes.length)&3
    blocks.push(bytes,Buffer.alloc(pad))
    size+=bytes.length+pad
    return i
  }
  function accessor(data,type,bounds=false,normalized=false,vertexData=false){
    const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type]
    const componentType=data instanceof Float32Array?5126:data instanceof Uint32Array?5125:
      data instanceof Uint16Array?5123:5121
    const entry={bufferView:view(data),componentType,count:data.length/width,type}
    if(vertexData)json.bufferViews[entry.bufferView].target=type==='SCALAR'?34963:34962
    if(normalized)entry.normalized=true
    if(bounds){
      entry.min=Array(width).fill(Infinity)
      entry.max=Array(width).fill(-Infinity)
      for(let i=0;i<data.length;i++){
        const k=i%width
        entry.min[k]=Math.min(entry.min[k],data[i])
        entry.max[k]=Math.max(entry.max[k],data[i])
      }
      if(!entry.min.every(Number.isFinite)||!entry.max.every(Number.isFinite))throw Error('Invalid '+type)
    }
    return json.accessors.push(entry)-1
  }
  function save(){
    json.buffers=[{byteLength:size}]
    const meta=Buffer.from(JSON.stringify(json))
    const pad=Buffer.alloc((-meta.length)&3,32)
    const n=meta.length+pad.length,total=28+n+size
    const header=Buffer.from(new Uint32Array([0x46546c67,2,total,n,0x4e4f534a]).buffer)
    const bin=Buffer.from(new Uint32Array([size,0x004e4942]).buffer)
    const path=join(out,name+'.glb')
    writeFileSync(path,Buffer.concat([header,meta,pad,bin,...blocks]))
    console.log(path,total,'bytes',json.meshes.length,'meshes',json.materials.length,'materials')
  }
  return {json,view,accessor,save}
}

const finishes={
  0:['Fabric',.76,0],62:['Skin',.57,0],124:['Hair',.42,.02],188:['Metal',.32,.9],
  35:['Eyes',.18,0],94:['Leather',.46,.02],159:['Rubber',.82,0],255:['Light',.23,.05]
}
function materials({json,view}){
  function texture(name){
    const path=new URL('../assets/'+(id!==53&&name==='paint'?'atelier-':'jinx-')+name+'.png',import.meta.url)
    if(!existsSync(path)||!a.uv)return
    const source=(json.images??=[]).push({name,mimeType:'image/png',bufferView:view(readFileSync(path))})-1
    return {index:(json.textures??=[]).push({source})-1}
  }
  const orm=texture('orm'),normal=texture('normal'),paint=texture('paint')
  const ids=new Map()
  return key=>{
    if(ids.has(key))return ids.get(key)
    const [name,roughness,metalness]=finishes[key]
    const mat={name,doubleSided:true,pbrMetallicRoughness:{
      baseColorTexture:paint,metallicFactor:orm?1:metalness,roughnessFactor:orm?1:roughness,metallicRoughnessTexture:orm
    },occlusionTexture:orm,normalTexture:normal}
    if(key===255)mat.emissiveFactor=id===53?[.27,.035,.11]:new T.Color(p.gem).multiplyScalar(.32).toArray()
    const index=json.materials.push(mat)-1
    ids.set(key,index)
    return index
  }
}

// Keep shape keys on the moving facial areas only. Each primitive gets compact local
// indices so importers never need to duplicate a whole multi-material body.
function partition(){
  if(id===53&&!a.weapon)throw Error('modelData(53) requires a weapon attribute to separate Fishbones')
  const groups=new Map(),indices=geo.index.array
  for(let t=0;t<indices.length;t+=3){
    const i=indices[t]
    const weapon=id===53&&a.weapon.getX(i)>0
    if(weapon&&![grip,hinge].includes(a.joint.getX(i)))throw Error('Unexpected launcher parent')
    const eye=a.joint.getX(i)===2&&[i,indices[t+1],indices[t+2]].some(v=>a.flex.getX(v)||a.gaze.getX(v)||a.expression.getX(v))
    const part=a.joint.getX(i)===hinge?'Folding grip':weapon?'Fishbones':eye?'Eyelids and eyes':a.weapon.getX(i)?'Equipment':title
    const key=a.paint.array[i*4+3]
    if(!groups.has(part))groups.set(part,new Map())
    const materials=groups.get(part)
    if(!materials.has(key))materials.set(key,[])
    materials.get(key).push(i,indices[t+1],indices[t+2])
  }
  if(id===53&&!groups.has('Fishbones'))throw Error('Missing weapon geometry')
  return groups
}

// A limb vertex starts in the upper bone's local space. Transforming it to
// rest space once lets the lower inverse bind supply the hinge/hip offset.
function influences(i,j,f){
  const chain=a.chain?.getX(i)
  if(chain>0)return [Math.floor(chain),Math.floor(chain)+1,chain%1]
  if(f>0&&[4,9,7,12,38].includes(j))return [j,j+1,f]
  if(f<0&&(j===7||j===12))return [j,17,-f]
  if(j===14&&f>0)return [j,18,f]
  return [j,0,0]
}

function tangents(position,normal,uv,index){
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  for(const [key,array] of Object.entries({position,normal,uv}))
    g.setAttribute(key,new T.BufferAttribute(array,key==='uv'?2:3))
  g.computeTangents()
  const t=g.attributes.tangent.array,n=new T.Vector3(),v=new T.Vector3()
  // At poles a triangle can collapse to one texel. Supply an orthogonal basis.
  for(let i=0;i<t.length;i+=4){
    if(Math.abs(v.fromArray(t,i).lengthSq()-1)<.0001)continue
    n.fromArray(normal,i/4*3)
    v.set(0,1,0)
    if(Math.abs(n.y)>.9)v.set(1,0,0)
    v.cross(n).normalize().toArray(t,i)
  }
  return t
}

function primitive(doc,material,triangles,weapon,targets){
  const accessor=(data,type,bounds,normalized)=>doc.accessor(data,type,bounds,normalized,true)
  const map=new Map()
  for(const i of triangles)if(!map.has(i))map.set(i,map.size)
  const n=map.size,index=n>65535?new Uint32Array(triangles.length):new Uint16Array(triangles.length)
  for(let i=0;i<index.length;i++)index[i]=map.get(triangles[i])
  const pos=new Float32Array(n*3),norm=new Float32Array(n*3),color=new Uint16Array(n*4)
  const uv=a.uv?new Float32Array(n*2):null
  const joints=new Uint8Array(n*4),weights=new Uint16Array(n*4)
  const deltas=targets.map(()=>new Float32Array(n*3))
  const v=new T.Vector3(),c=new T.Color()
  for(const [i,k] of map){
    const j=a.joint.getX(i),f=a.flex.getX(i)
    v.fromBufferAttribute(a.position,i)
    if(!weapon)v.applyMatrix4(rest[j])
    v.toArray(pos,k*3)
    v.fromBufferAttribute(a.normal,i)
    if(!v.lengthSq())v.set(0,1,0)
    if(!weapon)v.applyNormalMatrix(normalMatrix[j])
    v.normalize().toArray(norm,k*3)
    if(uv){uv[k*2]=a.uv.getX(i);uv[k*2+1]=a.uv.getY(i)}
    c.fromBufferAttribute(a.paint,i).convertSRGBToLinear()
    color.set([Math.round(c.r*65535),Math.round(c.g*65535),Math.round(c.b*65535),65535],k*4)
    if(weapon)continue
    const [left,right,blend]=influences(i,j,f)
    const w=Math.round(blend*65535)
    if(!rest[left]||(w&&!rest[right])||w<0||w>65535)throw Error('Invalid skin at '+i)
    joints[k*4]=w===65535?right:left
    weights[k*4]=w===65535?65535:65535-w
    if(w&&w<65535){joints[k*4+1]=right;weights[k*4+1]=w}
    if(deltas.length){
      v.set(0,f,0).applyMatrix3(normalMatrix[j]).toArray(deltas[0],k*3)
      if(deltas[1])v.set(a.gaze.getX(i),0,0).applyMatrix3(normalMatrix[j]).toArray(deltas[1],k*3)
      if(deltas[2])v.set(0,a.expression.getX(i),0).applyMatrix3(normalMatrix[j]).toArray(deltas[2],k*3)
    }
  }
  const attributes={POSITION:accessor(pos,'VEC3',true),NORMAL:accessor(norm,'VEC3'),
    COLOR_0:accessor(color,'VEC4',false,true)}
  if(source){
    attributes._SOURCEID=accessor(Float32Array.from(map.keys()),'SCALAR')
    attributes._JOINTID=accessor(Float32Array.from(map.keys(),i=>a.joint.getX(i)),'SCALAR')
  }
  if(uv&&doc.json.textures)attributes.TEXCOORD_0=accessor(uv,'VEC2')
  if(doc.json.materials[material].normalTexture)attributes.TANGENT=accessor(tangents(pos,norm,uv,index),'VEC4')
  if(!weapon){
    attributes.JOINTS_0=accessor(joints,'VEC4')
    attributes.WEIGHTS_0=accessor(weights,'VEC4',false,true)
  }
  const result={material,attributes,indices:accessor(index,'SCALAR')}
  if(deltas.length)result.targets=deltas.map(d=>({POSITION:accessor(d,'VEC3',true)}))
  return result
}

function sample(name,duration,targets){
  const steps=Math.ceil(duration*(name==='idle'?48:96))
  const frames=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,time=t*duration,walk=name==='walk'
    const action=name==='attack'||name==='cast'?t:0
    // Keep constant gait speed through the loop seam. Only the slow
    // breathing and loose hair clocks have a period longer than a step.
    const poseTime=walk?time-duration*T.MathUtils.smoothstep(t,0,1):time
    pose(rig,p,type,{time:poseTime,move:walk?1:0,gait:walk?t*2*Math.PI:0,action,cast:name==='cast'})
    const eyeTime=walk&&id!==53?poseTime:time
    const weights=[face.eyelidPose(eyeTime,0)]
    if(targets.length>1)weights.push(face.gazePose(eyeTime,0)*(1-action))
    if(targets.length>2)weights.push(face.smirkPose(poseTime,0,action,name==='cast'))
    // Long hair, breathing, and gaze have independent periods. Ease them into
    // the first pose over the last part of the cycle for a seamless repeat.
    const close=walk?0:T.MathUtils.smoothstep(t,.87,1)
    const bones=rig.bones.map((b,k)=>{
      const position=b.position.clone(),rotation=b.quaternion.clone().normalize()
      if(close){
        position.lerp(frames[0].bones[k].position,close)
        rotation.slerp(frames[0].bones[k].rotation,close)
      }
      if(i&&rotation.dot(frames[i-1].bones[k].rotation)<0)
        rotation.set(-rotation.x,-rotation.y,-rotation.z,-rotation.w)
      return {position,rotation}
    })
    if(close)for(let k=0;k<weights.length;k++)weights[k]=T.MathUtils.lerp(weights[k],frames[0].weights[k],close)
    frames.push({time,bones,weights})
  }
  return {name,frames}
}

function skeleton({json,accessor},initial){
  const matrices=new Float32Array(16*rest.length)
  for(const [i,b] of rig.bones.entries()){
    rest[i].clone().invert().toArray(matrices,16*i)
    const {position,rotation}=initial.bones[i]
    const node={name:b.name,translation:position.toArray(),rotation:rotation.toArray()}
    const children=b.children.filter(c=>c.isBone).map(c=>rig.bones.indexOf(c))
    if(children.length)node.children=children
    json.nodes.push(node)
  }
  json.scenes[0].nodes.push(0)
  json.skins=[{name:title+' rig',skeleton:0,joints:rest.map((_,i)=>i),
    inverseBindMatrices:accessor(matrices,'MAT4')}]
}

function animation({json,accessor},{name,frames},eye){
  const input=accessor(Float32Array.from(frames,f=>f.time),'SCALAR',true)
  const channels=[],samplers=[]
  function track(node,path,type,values,defaults){
    // Constant orientations still need keys when the previous action moved
    // the wrist, eyelids or folding grip. Otherwise DCCs retain the last pose.
    if(path==='translation'&&values.every((v,i)=>Math.abs(v-defaults[i%3])<1e-7))return
    const output=accessor(new Float32Array(values),type)
    channels.push({sampler:samplers.length,target:{node,path}})
    samplers.push({input,output,interpolation:'LINEAR'})
  }
  for(let i=0;i<rest.length;i++){
    track(i,'translation','VEC3',frames.flatMap(f=>f.bones[i].position.toArray()),json.nodes[i].translation)
    track(i,'rotation','VEC4',frames.flatMap(f=>f.bones[i].rotation.toArray()),json.nodes[i].rotation)
  }
  if(eye!==undefined)track(eye,'weights','SCALAR',frames.flatMap(f=>f.weights),json.meshes[json.nodes[eye].mesh].weights)
  json.animations??=[]
  json.animations.push({name,channels,samplers})
}

function build(standalone,groups){
  const doc=document(standalone?'Fishbones':title),{json}=doc
  const material=materials(doc)
  const keys=['Blink','Gaze','Smirk']
  const clips=standalone?[]:[['idle',2*Math.PI/(p.heavy?1.93:2.34)],['walk',2/(p.heavy?3.27:3.88)],['attack',.8],['cast',1.2]]
    .map(([name,duration])=>sample(name,duration,keys))
  const first=clips[0]?.frames[0]
  if(!standalone)skeleton(doc,first)
  let eye
  for(const [name,sections] of groups){
    const folded=name==='Folding grip'
    const weapon=folded||name==='Fishbones'
    if(standalone&&!weapon)continue
    const targets=name==='Eyelids and eyes'?keys:[]
    const mesh={name,primitives:[]}
    for(const [key,triangles] of sections)
      mesh.primitives.push(primitive(doc,material(key),triangles,weapon,targets))
    const node={name,mesh:json.meshes.push(mesh)-1}
    const id=json.nodes.push(node)-1
    if(targets.length){
      eye=id
      mesh.extras={targetNames:targets}
      mesh.weights=first.weights
    }
    if(!weapon)node.skin=0
    if(standalone&&folded)node.translation=rig.foregrip.position.toArray()
    if(weapon&&!standalone)(json.nodes[folded?hinge:grip].children??=[]).push(id)
    else json.scenes[0].nodes.push(id)
  }
  for(const clip of clips)animation(doc,clip,eye)
  doc.save()
}

mkdirSync(out,{recursive:true})
const groups=partition()
build(false,groups)
if(id===53)build(true,groups)
