import {shadeMesh,expression} from './atelier.js'
import {forge} from './relics.js'
import {hareId,poseHare,sculptHare} from './spirit.js'
import * as T from 'three'
import {createRig,palette,pose} from './rig.js'
import {atlasChart,cleanTopology,applySculpt} from './jinx-surface.js'
import {deform,eyelidPose,gazePose,smirkPose} from './deform.js'
import {sculptBody} from './sculpt.js'
import {sculptHead} from './heads.js'
import {equipModel} from './arsenal.js'
import {jinxMaps,jinxFragment} from './jinx-material.js'
import {jinxHead,expressionAt} from './jinx-head.js'
import {jinxBody} from './jinx-body.js'
import {jinxLegs} from './jinx-legs.js'
import {jinxLauncher} from './jinx-launcher.js'
import {jinxBraids,updateBraids} from './jinx-braids.js'

const cache=new Map()
// Keep a recent line-up warm, but do not retain 64 GPU buffers in each
// renderer after browsing the gallery. A mesh may be live on multiple stages.
const maxCached=24
const users=new WeakMap()
function trimCache(keep){
  if(cache.size<=maxCached)return
  for(const [id,{geo}] of cache){
    if(geo===keep||users.get(geo))continue
    cache.delete(id)
    geo.dispose()
    if(cache.size<=maxCached)break
  }
}
// Positions are joint-local. Keep the whole unit, weapon and ornaments in one
// draw, including the extra weights for blinking and trailing locks.
export function modelData(id,source=false,detail=true) {
  const roster=id>=0 && id<63 && id!==53
  const high=roster && detail
  const key=high?~id:id
  if(!source&&cache.has(key)){
    const data=cache.get(key)
    cache.delete(key)
    cache.set(key,data)
    return data
  }
  const p=palette(id), r=createRig(id)
  p.detail=high
  let type='magic'
  if(id===hareId||id===hareId+1)sculptHare(r,p)
  else if (id===64) forge(r,p)
  else if(id===53){
    jinxHead(r,p)
    jinxBody(r,p)
    jinxLegs(r,p)
    const weapon=new T.Group()
    r.hands[1].add(weapon)
    weapon.userData.weapon=true
    const folding=new T.Group()
    folding.userData.weapon=true
    r.foregrip.add(folding)
    jinxLauncher(weapon,folding)
    jinxBraids(r)
    type='gun'
  }else{
    sculptBody(r,p)
    sculptHead(r,p)
    type=equipModel(r,p) || 'sword'
  }
  r.root.updateMatrixWorld(true)
  const parts=[]
  let n=0, count=0
  for(const [joint,bone] of r.bones.entries()){
    const inverse=bone.matrixWorld.clone().invert()
    for(const subtree of bone.children) if(!subtree.isBone)subtree.traverseVisible(o=>{
      if(!o.isMesh)return
      const g=o.geometry
      if(!g.attributes.normal)g.computeVertexNormals()
      const matrix=inverse.clone().multiply(o.matrixWorld)
      parts.push({g,chain:subtree.userData.chain,joint,matrix,color:o.material.color,eye:o.userData.eyelid,mood:o.userData.mood,cloth:subtree.userData.cloth,material:o.userData.finish,gaze:o.userData.gaze,weapon:subtree.userData.weapon})
      n+=g.attributes.position.count
      count+=g.index?.count??g.attributes.position.count
    })
  }
  const xyz=new Float32Array(3*n),orient=new Int16Array(3*n),joints=new Uint8Array(n)
  const flex=new Float32Array(n),lids=[]
  const jinx=id===53?{gaze:new Float32Array(n),expression:new Float32Array(n),
    uv:new Float32Array(2*n),weapon:new Uint8Array(n),chain:new Float32Array(n)}:null
  const actor=roster?{gaze:new Float32Array(n),expression:new Float32Array(n)}:null
  if(high){
    actor.uv=new Float32Array(2*n)
    actor.weapon=new Uint8Array(n)
  }
  const sole={heel:0,toe:0}
  let lidTop=-Infinity,lidBottom=Infinity
  const rgb=new Uint8Array(4*n),tri=n>65535?new Uint32Array(count):new Uint16Array(count)
  const vec=new T.Vector3(),norm=new T.Matrix3(),gold=new T.Color(p.gold)
  const gem=new T.Color(p.gem),skin=new T.Color(p.skin),hair=new T.Color(p.hair)
  let vi=0,ii=0
  for(const {g,chain,joint,matrix,color,eye,mood,cloth,material,gaze,weapon} of parts){
    const {position,normal,tint}=g.attributes
    const srgb=color.clone().convertLinearToSRGB()
    // The fourth byte indexes material response, independent of brightness.
    const finish=high&&gaze&&material!==255?35:material??(color.equals(gem)?255:color.equals(skin)?62:color.equals(hair)?124:
      color.equals(gold)||srgb.r>.79&&srgb.g>.46&&srgb.b<srgb.g*.74?188:0)
    const chart=(jinx||high)&&atlasChart(g,finish,high)
    norm.getNormalMatrix(matrix)
    const offset=vi
    for(let i=0;i<position.count;i++,vi++){
      vec.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(xyz,3*vi)
      let blush=0
      if(id!==53 && joint===2 && finish===62){
        const dx=(Math.abs(vec.x)-.076)/.052,dy=(vec.y+.064)/.034
        blush=.16*Math.exp(-dx*dx-dy*dy)*T.MathUtils.smoothstep(vec.z,.01,.079)
      }
      if(joint===14 && id!==41 && id!==53)flex[vi]=T.MathUtils.smoothstep(-vec.y,.12,1.43)
      if(actor){
        if(high){
          chart(i,actor.uv,vi)
          actor.weapon[vi]=Number(!!weapon)
        }
        if(joint===2){
          actor.gaze[vi]=(gaze??0)*.0023
          if(mood)actor.expression[vi]=expression(mood,vec,p)
        }
      }
      if(jinx){
        chart(i,jinx.uv,vi)
        jinx.gaze[vi]=gaze??0
        if(joint===2&&finish!==124)jinx.expression[vi]=expressionAt(vec)
        jinx.weapon[vi]=Number(!!weapon)
        if(joint===14)flex[vi]=.064*T.MathUtils.smoothstep(-vec.y,.025,.19)
        if(joint===4||joint===9)flex[vi]=T.MathUtils.smoothstep(-vec.y,.24,.35)
        if(joint===7||joint===12)flex[vi]=T.MathUtils.smoothstep(-vec.y,.395,.56)
        if(g.attributes.hip?.getX(i)>0)flex[vi]=-g.attributes.hip.getX(i)
        if(joint===38)flex[vi]=T.MathUtils.smoothstep(-vec.y,.025,.05)
        if(joint===18)jinx.chain[vi]=g.attributes.chain?.getX(i)??chain??0
      }
      if(joint===15||joint===16){
        sole.heel=Math.min(sole.heel,vec.z)
        sole.toe=Math.max(sole.toe,vec.z)
      }
      if(cloth)flex[vi]=T.MathUtils.smoothstep(-vec.y,.05,1.38)
      if(joint===2 && eye){
        lids.push(vi)
        lidTop=Math.max(lidTop,vec.y)
        lidBottom=Math.min(lidBottom,vec.y)
      }
      vec.fromBufferAttribute(normal,i).applyNormalMatrix(norm)
      orient[vi*3]=vec.x*32767
      orient[vi*3+1]=vec.y*32767
      orient[vi*3+2]=vec.z*32767
      joints[vi]=joint
      if(tint){
        for(let k=0;k<3;k++)rgb[vi*4+k]=Math.round(255*T.MathUtils.clamp(tint.getComponent(i,k),0,1))
      }else{
        rgb[vi*4]=Math.round(srgb.r*255)
        rgb[vi*4+1]=Math.round(srgb.g*(1-blush)*255)
        rgb[vi*4+2]=Math.round(srgb.b*(1-blush*.52)*255)
      }
      rgb[vi*4+3]=finish
    }
    const start=ii
    if(g.index)for(const i of g.index.array)tri[ii++]=offset+i
    else for(let i=0;i<position.count;i++)tri[ii++]=offset+i
    // Reflections reverse winding. Keep outward normals and the tangent
    // frame on the same side when flattening mirrored parts to rig space.
    if(roster&&matrix.determinant()<0){
      for(let k=start;k<ii;k+=3){
        const swap=tri[k+1]
        tri[k+1]=tri[k+2]
        tri[k+2]=swap
      }
    }
  }
  // Cull the original collapsed poles first, before rounding sculpt
  // corrections can re-open a sliver at the tip of a strand.
  let triangles=roster?cleanTopology(tri,xyz,orient):tri
  if(jinx){
    triangles=cleanTopology(tri,xyz,orient)
    if(!source){
      applySculpt(xyz)
      triangles=cleanTopology(triangles,xyz,orient)
    }
  }
  const geo=new T.BufferGeometry()
  const lidLine=lidBottom*.58+lidTop*.42
  for(const i of lids){
    const x=Math.abs(xyz[i*3])
    const line=jinx?.0007+.109*(x-.018)-.0031*Math.sin(Math.PI*(x-.018)/.046):lidLine
    flex[i]=(line-xyz[i*3+1])*(jinx?.99:.94)
  }
  if(jinx||actor)for(const [key,array] of Object.entries(jinx||actor)){
    geo.setAttribute(key,new T.BufferAttribute(array,key==='uv'?2:1))
  }
  if(high&&!source)geo.userData.baked=shadeMesh(id,xyz,rgb)
  geo.setIndex(new T.BufferAttribute(triangles,1))
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.BufferAttribute(orient,3,true))
  geo.setAttribute('paint',new T.BufferAttribute(rgb,4,true))
  geo.setAttribute('joint',new T.BufferAttribute(joints,1))
  geo.setAttribute('flex',new T.BufferAttribute(flex,1))
  const data={geo,p:{...p,id,skinId:p.id,sole},type}
  if(!source){
    cache.set(key,data)
    trimCache(geo)
  }
  return data
}

const vertexShader=`
${deform}
attribute vec4 paint;
varying vec4 dye;
#if defined(JINX) || defined(ATELIER)
  varying vec2 surfaceUV;
  varying vec3 eyePosition;
#endif
varying vec3 surface;
varying float altitude;
#ifdef EXHIBIT
uniform mat4 fromSun;
varying vec3 sunUV;
varying vec3 viewUV;
#endif
void main(){
  mat4 bone = jointTransform();
  vec4 point = bone * localVertex();
  surface=normalMatrix * mat3(bone) * normal;
  dye=paint;
  #if defined(JINX) || defined(ATELIER)
    surfaceUV=uv;
    eyePosition=(modelViewMatrix*point).xyz;
  #endif
  altitude=point.y;
  #ifdef EXHIBIT
    sunUV=(fromSun * modelMatrix * point).xyz*.5+.5;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * point;
  #ifdef EXHIBIT
    viewUV=gl_Position.xyz*.5+.5;
  #endif
}`
const fragmentShader=`
varying vec4 dye;
#if defined(JINX) || defined(ATELIER)
  varying vec2 surfaceUV;
  varying vec3 eyePosition;
#endif
varying vec3 surface;
varying float altitude;
uniform vec3 accent;
uniform float highlight;
uniform float flash;
uniform float charge;
uniform float muted;
#ifdef EXHIBIT
  varying vec3 sunUV;
  varying vec3 viewUV;
  uniform vec3 projectionScale;
  uniform sampler2D viewDepth;
  // Reconstruct distances in model space so zooming in preserves the size
  // of seams and contact shadows. Only neighbours above the tangent plane
  // occlude the surface, and distant parts fade out of the calculation.
  float contact(vec3 n){
    vec2 direction=vec2(.92388,.38268);
    float sum=0.;
    for(int i=0;i<12;i++){
      vec2 offset=(.014+float(i)*.009)*direction;
      float sampleDepth=texture2D(viewDepth,viewUV.xy+offset*projectionScale.xy).r;
      vec3 delta=vec3(offset,(viewUV.z-sampleDepth)*projectionScale.z);
      float d=length(delta);
      sum+=max(0.,(dot(n,delta)-.004)/d)*(1.-smoothstep(.044,.211,d));
      direction=mat2(-.73737,.67549,-.67549,-.73737)*direction;
    }
    return clamp(sum*.13,0.,.58);
  }
  uniform sampler2D shadeMap;
  float visibility(float incidence){
    vec3 uvw=sunUV;
    float bias=.0009+.0013*(1.-max(0.,incidence));
    float sum=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      float depth=texture2D(shadeMap,uvw.xy+vec2(float(i),float(j))*.0014).r;
      sum+=smoothstep(uvw.z-bias-.0015,uvw.z-bias,depth);
    }
    return sum/9.;
  }
#endif
// Baked paint is sRGB. Light the lacquer, silk and metal in the same palette
// as the hand painted board; gold has a more concentrated white glint.
void main(){
  vec3 N=normalize(surface+vec3(0.,0.,.000001));
  if(N.z<0.)N=-N;
  vec3 light=normalize(vec3(-.6,.85,.75));
  float sun=dot(N,light);
  float direct=1.;
  #ifdef EXHIBIT
    direct=visibility(sun);
  #endif
  float sky=smoothstep(-.26,.57,sun);
  float edge=pow(1.-N.z,2.65);
  float spec=max(0.,dot(N,normalize(light+vec3(0.,0.,1.))));
  float metal=1.-step(.1,abs(dye.a-.74));
  float crystal=step(.95,dye.a);
  float skin=1.-step(.1,abs(dye.a-.24));
  float hair=1.-step(.1,abs(dye.a-.49));
  vec3 shade=mix(vec3(.46,.48,.67),vec3(.91,.89,.87),sky)+max(0.,sun)*vec3(.22,.21,.16);
  shade+=skin*vec3(.24,.10,.055)*(1.-sky);
  shade+=vec3(.088,.036,.012)*max(0.,-N.y);
  vec3 ink=dye.rgb*shade;
  float hairBand=N.y+.14*N.x-.37;
  float sheen=exp(-hairBand*hairBand*67.)*hair;
  ink+=mix(vec3(.094,.12,.16),vec3(.11,.065,.049),skin)*pow(spec,17.);
  ink+=sheen*(dye.rgb*.12+vec3(.064,.084,.13));
  vec3 reflection=reflect(vec3(0.,0.,-1.),N);
  float horizon=smoothstep(-.22,-.16,reflection.y)-smoothstep(-.16,.23,reflection.y);
  ink+=metal*(vec3(.84,.75,.55)*pow(spec,43.)+dye.rgb*(
    .22*smoothstep(.06,.29,N.y)+.17*horizon-.18*smoothstep(.2,.28,-reflection.y)));
  #ifdef EXHIBIT
    vec3 shadow=mix(vec3(.60,.59,.73),vec3(.84,.73,.79),skin);
    ink*=mix(shadow,vec3(1.),direct);
    ink*=1.-vec3(.9,1.,.86)*contact(N);
    ink+=.14*vec3(.6,.87,1.)*max(0.,-N.x-N.z*.86)*(.9+edge);
  #endif
  ink+=vec3(.35,.218,.11)*smoothstep(.57,.95,N.x+N.y*.5)*(.51+metal*.57);
  ink+=vec3(.078,.14,.21)*smoothstep(.51,.95,-N.x-N.z*.6);
  ink*=.77+.23*smoothstep(-.05,1.12,altitude);
  ink+=edge*(vec3(.084,.13,.17)+accent*(highlight*.56+charge*.7));
  ink+=crystal*(dye.rgb*.61+vec3(.39)*pow(spec,5.));
  ink+=charge*.16*accent+flash*vec3(.58,.31,.25);
  ink=mix(ink,vec3(dot(ink,vec3(.3,.6,.1))),muted);
  gl_FragColor=vec4(ink,1.);
}`

export class Figurine {
  constructor(id,studio,detail=true){
    const {p,type,geo}=modelData(id,false,detail)
    const layered=id===53||p.detail
    users.set(geo,(users.get(geo)||0)+1)
    this.p=p
    this.type=type
    this.rig=createRig(id)
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader:layered?jinxFragment:fragmentShader,side:T.DoubleSide,
      defines:{...(studio?{EXHIBIT:1}:{}),...(id===53?{JINX:1}:p.detail?{ATELIER:1}:{})},

      uniforms:{
        ...(layered?jinxMaps(studio,p.detail):{}),
        ...(id===53?{braidMatrices:{value:this.rig.braids.matrices}}:{}),
        bones:{value:this.rig.bones.map(b=>b.matrixWorld)},
        blink:{value:0},gazeOffset:{value:0},smirk:{value:0},
        breeze:{value:new T.Vector2()},
        accent:{value:new T.Color(p.gem).convertLinearToSRGB()},
        highlight:{value:0},flash:{value:0},charge:{value:0},muted:{value:0}
      }
    })
    if(studio){
      material.uniforms.fromSun={value:studio.matrix}
      material.uniforms.shadeMap={value:studio.target.depthTexture}
      material.uniforms.viewDepth={value:studio.contact.depthTexture}
      material.uniforms.projectionScale={value:studio.scale}
    }
    this.mesh=new T.Mesh(geo,material)
    this.mesh.name='hero-'+id
    this.mesh.frustumCulled=false
  }
  set(state,width,height){
    const {mesh,p,type,rig}=this
    const {x,y,tilt=.46,heading=0,size,selected,hit,action,cast,stun,fall=0}=state
    if(p.hero===hareId||p.hero===hareId+1)poseHare(rig,state)
    else pose(rig,p,type,state)
    if(state.blend){
      for(const [index,bone] of rig.bones.entries()){
        const previous=state.blend[index]
        bone.position.lerp(previous.position,1-state.mix)
        bone.quaternion.slerp(previous.rotation,1-state.mix)
      }
    }
    rig.root.updateMatrixWorld(true)
    if(rig.braids)updateBraids(rig.braids)
    const u=mesh.material.uniforms
    u.blink.value=state.time?eyelidPose(state.time,state.phase??0):0
    if(p.hero<63){
      u.gazeOffset.value=gazePose(state.time??0,state.phase??0)*(1-(action||0))
      u.smirk.value=smirkPose(state.time??0,state.phase??0,action||0,cast)
    }
    u.breeze.value.set((state.time??0)*3.3+(state.phase??0),.042+.069*(state.move??0)+.083*(action?Math.sin(Math.PI*action):0))
    u.flash.value=hit||0
    u.highlight.value=selected?1:0
    u.muted.value=stun?.7:0
    const tint=cast&&state.castTint||p.gem
    if(tint!==this.tint){
      u.accent.value.set(tint).convertLinearToSRGB()
      this.tint=tint
    }
    u.charge.value=cast&&action?Math.sin(Math.PI*action):0
    mesh.position.set(x-width/2,height/2-y,(y-height/2)/Math.tan(Math.max(.27,tilt)))
    if(mesh.material.defines.EXHIBIT||state.faceFocus)mesh.position.z=0
    mesh.rotation.set(tilt,heading,0)
    mesh.scale.setScalar(size*(1-fall*.92))
    if(state.faceFocus){
      // Move the orbit pivot to the posed head. A fixed screen offset would
      // lose the face on profile views, especially during the walking loop.
      const anchor=this.faceAnchor??=new T.Vector3()
      anchor.set(p.hero===53?-.018:0,p.hero===53?-.033:.002,.012).applyMatrix4(rig.head.matrixWorld)
        .applyQuaternion(mesh.quaternion).multiplyScalar(-mesh.scale.x)
      anchor.z=0
      mesh.position.lerp(anchor,state.faceFocus)
    }
    mesh.visible=fall<1
  }
  dispose(){
    if(this.disposed)return
    this.disposed=true
    const {geometry,material}=this.mesh
    material.dispose()
    users.set(geometry,users.get(geometry)-1)
    trimCache()
  }
}
