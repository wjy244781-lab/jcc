import {forge} from './relics.js'
import {hareId,poseHare,sculptHare} from './spirit.js'
import * as T from 'three'
import {createRig,palette,pose} from './rig.js'
import {sculptBody} from './sculpt.js'
import {sculptHead} from './heads.js'
import {equipModel} from './arsenal.js'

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
// Each vertex has a single, rigid joint. Store it locally instead of repeating
// the mesh every frame. One draw per unit, including its weapon and ornaments.
export function modelData(id) {
  if(cache.has(id)){
    const data=cache.get(id)
    cache.delete(id)
    cache.set(id,data)
    return data
  }
  const p=palette(id), r=createRig(id)
  let type='magic'
  if(id===hareId||id===hareId+1)sculptHare(r,p)
  else if (id===64) forge(r,p)
  else {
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
      parts.push({g,joint,matrix:inverse.clone().multiply(o.matrixWorld),color:o.material.color})
      n+=g.attributes.position.count
      count+=g.index?.count??g.attributes.position.count
    })
  }
  const xyz=new Float32Array(3*n),orient=new Int16Array(3*n),joints=new Uint8Array(n)
  const rgb=new Uint8Array(4*n),tri=n>65535?new Uint32Array(count):new Uint16Array(count)
  const vec=new T.Vector3(),norm=new T.Matrix3(),gold=new T.Color(p.gold)
  const gem=new T.Color(p.gem),skin=new T.Color(p.skin),hair=new T.Color(p.hair)
  let vi=0,ii=0
  for(const {g,joint,matrix,color} of parts){
    const {position,normal}=g.attributes
    const srgb=color.clone().convertLinearToSRGB()
    // The fourth byte indexes material response, independent of brightness.
    const finish=color.equals(gem)?255:color.equals(skin)?62:color.equals(hair)?124:
      color.equals(gold)||srgb.r>.79&&srgb.g>.46&&srgb.b<srgb.g*.74?188:0
    norm.getNormalMatrix(matrix)
    const offset=vi
    for(let i=0;i<position.count;i++,vi++){
      vec.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(xyz,3*vi)
      vec.fromBufferAttribute(normal,i).applyNormalMatrix(norm)
      orient[vi*3]=vec.x*32767
      orient[vi*3+1]=vec.y*32767
      orient[vi*3+2]=vec.z*32767
      joints[vi]=joint
      rgb[vi*4]=Math.round(srgb.r*255)
      rgb[vi*4+1]=Math.round(srgb.g*255)
      rgb[vi*4+2]=Math.round(srgb.b*255)
      rgb[vi*4+3]=finish
    }
    if(g.index)for(const i of g.index.array)tri[ii++]=offset+i
    else for(let i=0;i<position.count;i++)tri[ii++]=offset+i
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(tri,1))
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.BufferAttribute(orient,3,true))
  geo.setAttribute('paint',new T.BufferAttribute(rgb,4,true))
  geo.setAttribute('joint',new T.BufferAttribute(joints,1))
  const data={geo,p:{...p,id,skinId:p.id},type}
  cache.set(id,data)
  trimCache(geo)
  return data
}

const vertexShader=`
uniform mat4 bones[15];
attribute float joint;
attribute vec4 paint;
varying vec4 dye;
varying vec3 surface;
varying float altitude;
#ifdef EXHIBIT
uniform mat4 fromSun;
varying vec3 sunUV;
#endif
void main(){
  mat4 bone = bones[int(joint)];
  vec4 point = bone * vec4(position,1.);
  surface=normalMatrix * mat3(bone) * normal;
  dye=paint;
  altitude=point.y;
  #ifdef EXHIBIT
    sunUV=(fromSun * modelMatrix * point).xyz*.5+.5;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * point;
}`
const fragmentShader=`
varying vec4 dye;
varying vec3 surface;
varying float altitude;
uniform vec3 accent;
uniform float highlight;
uniform float flash;
uniform float charge;
uniform float muted;
#ifdef EXHIBIT
  varying vec3 sunUV;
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
  float sky=smoothstep(-.29,.39,sun);
  float edge=pow(1.-N.z,2.65);
  float spec=max(0.,dot(N,normalize(light+vec3(0.,0.,1.))));
  float metal=1.-step(.1,abs(dye.a-.74));
  float crystal=step(.95,dye.a);
  float skin=1.-step(.1,abs(dye.a-.24));
  float hair=1.-step(.1,abs(dye.a-.49));
  vec3 shade=mix(vec3(.50,.52,.69),vec3(.91,.89,.87),sky)+max(0.,sun)*vec3(.24,.23,.18);
  shade+=skin*vec3(.16,.067,.04)*(1.-sky);
  vec3 ink=dye.rgb*shade;
  float sheen=pow(max(0.,1.-abs(N.y-.41)),8.)*hair;
  ink+=vec3(.09,.1,.12)*(pow(spec,19.)+.8*sheen);
  ink+=metal*(vec3(.83,.73,.49)*pow(spec,32.)+dye.rgb*.22*smoothstep(.1,.25,N.y));
  #ifdef EXHIBIT
    ink*=mix(vec3(.61,.6,.73),vec3(1.),direct);
    ink+=.14*vec3(.6,.87,1.)*max(0.,-N.x-N.z*.86)*(.9+edge);
  #endif
  ink+=vec3(.26,.18,.094)*smoothstep(.56,.82,N.x+N.y*.5)*(.5+metal*.6);
  ink+=vec3(.078,.14,.21)*smoothstep(.51,.95,-N.x-N.z*.6);
  ink*=.77+.23*smoothstep(-.05,1.12,altitude);
  ink+=edge*(vec3(.084,.13,.17)+accent*(highlight*.56+charge*.7));
  ink+=crystal*(dye.rgb*.45+vec3(.31)*pow(spec,5.));
  ink+=charge*.16*accent+flash*vec3(.58,.31,.25);
  ink=mix(ink,vec3(dot(ink,vec3(.3,.6,.1))),muted);
  gl_FragColor=vec4(ink,1.);
}`

export class Figurine {
  constructor(id,studio){
    const {p,type,geo}=modelData(id)
    users.set(geo,(users.get(geo)||0)+1)
    this.p=p
    this.type=type
    this.rig=createRig(id)
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader,side:T.DoubleSide,
      defines:studio?{EXHIBIT:1}:{},

      uniforms:{
        bones:{value:this.rig.bones.map(b=>b.matrixWorld)},
        accent:{value:new T.Color(p.gem).convertLinearToSRGB()},
        highlight:{value:0},flash:{value:0},charge:{value:0},muted:{value:0}
      }
    })
    if(studio){
      material.uniforms.fromSun={value:studio.matrix}
      material.uniforms.shadeMap={value:studio.target.depthTexture}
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
    rig.root.updateMatrixWorld(true)
    const u=mesh.material.uniforms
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
    mesh.rotation.set(tilt,heading,0)
    mesh.scale.setScalar(size*(1-fall*.92))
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
