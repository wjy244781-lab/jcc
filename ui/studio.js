import {deform} from './deform.js'
import * as T from 'three'

// Hand-local firing points match the geometry of each barrel in arsenal.js.
const barrels=new Map([
  [5,[0,-.064,.098,.87]],[22,[0,-.158,-.183,.66]],
  [23,[0,0,0,.478]],[25,[0,0,.095,.39]],
  [53,[1,.014,.184,.39]],[54,[0,-.064,.098,1.08]],[55,[0,0,0,.59]]
])

export function firingPoint(actor,point,axis){
  const barrel=barrels.get(actor.p.hero)
  if(!barrel)return false
  const [hand,x,y,z]=barrel
  const frame=actor.rig.hands[hand].matrixWorld
  point.set(x,y,z).applyMatrix4(frame)
  axis?.set(0,0,1).transformDirection(frame)
  return true
}

// The inspection camera can get quite close to inlaid armour and layered hair.
// Cast the moving silhouette into the light's depth map before the colour pass.
// The board keeps a single render pass for large teams and slower devices.
export class Studio {
  constructor(){
    this.fx=sparks()
    this.footShadows=[]
    const depthTarget=size=>new T.WebGLRenderTarget(size,size,{
      depthTexture:new T.DepthTexture(size,size),
      minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
    this.target=depthTarget(1024)
    this.contact=depthTarget(768)
    this.scale=new T.Vector3()
    this.lightCamera=new T.OrthographicCamera()
    this.matrix=new T.Matrix4()
    this.center=new T.Vector3()
    this.sun=new T.Vector3(-.6,.85,.75).normalize()
    this.shade=new T.ShaderMaterial({
      uniforms:{bones:{value:null},blink:{value:0},gazeOffset:{value:0},smirk:{value:0},breeze:{value:null}},
      vertexShader:`
        ${deform}
        void main(){
          gl_Position=projectionMatrix*modelViewMatrix*jointTransform()*localVertex();
        }`,
      fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
      colorWrite:false,side:T.DoubleSide
    })
  }
  light(stage,state){
    const {renderer,scene,actors}=stage
    const actor=actors.get(state.key)
    const {mesh,rig}=actor
    const cam=this.lightCamera, size=state.size, radius=1.89*size
    const center=this.center.copy(mesh.position)
    center.y+=.96*size
    cam.position.copy(center).addScaledVector(this.sun,4*size)
    cam.lookAt(center)
    Object.assign(cam,{top:radius,right:radius,bottom:-radius,left:-radius,near:1,far:size*8})
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const braids=mesh.material.uniforms.braidMatrices
    if(!!braids!==!!this.shade.defines.JINX){
      this.shade.defines=braids?{JINX:1}:{}
      this.shade.needsUpdate=true
    }
    if(braids)this.shade.uniforms.braidMatrices=braids
    this.shade.uniforms.bones.value=mesh.material.uniforms.bones.value
    this.shade.uniforms.blink.value=mesh.material.uniforms.blink.value
    this.shade.uniforms.gazeOffset.value=mesh.material.uniforms.gazeOffset.value
    this.shade.uniforms.smirk.value=mesh.material.uniforms.smirk.value
    this.shade.uniforms.breeze.value=mesh.material.uniforms.breeze.value
    this.scale.set(size/stage.width,size/stage.height,(stage.camera.far-stage.camera.near)/size)
    this.fx.visible=false
    for(const shadow of this.footShadows)shadow.visible=false
    scene.overrideMaterial=this.shade
    renderer.setRenderTarget(this.target)
    renderer.render(scene,cam)
    renderer.setRenderTarget(this.contact)
    renderer.render(scene,stage.camera)
    renderer.setRenderTarget(null)
    scene.overrideMaterial=null
    if(![6,17,23,29,35,41,57,60].includes(actor.p.hero)){
      // Project both soles onto the plinth. A lifted heel softens the
      // shadow and shortens its dark core while the other boot is planted.
      for(let i=0;i<2;i++){
        if(!this.footShadows[i]){
          const shadow=contactShadow()
          scene.add(shadow)
          this.footShadows.push(shadow)
        }
        const shadow=this.footShadows[i]
        const ankle=rig.feet[i].matrixWorld
        const pos=shadow.position.set(0,-.13,.062).applyMatrix4(ankle)
        const lift=Math.max(0,pos.y)
        pos.y=0
        pos.applyMatrix4(mesh.matrixWorld)
        pos.z=mesh.position.z-size
        const width=.42+.39*Math.abs(Math.sin((state.heading??0)+rig.targets[i].yaw))
        shadow.scale.set(size*(width+lift),size*(.12+lift*.33),1)
        shadow.material.uniforms.density.value=.84*Math.exp(-7*lift)
        shadow.visible=true
      }
    }
    if(state.action>0&&state.action<1){
      const fx=this.fx,u=fx.material.uniforms
      if(!fx.parent)scene.add(fx)
      fx.visible=true
      fx.position.copy(mesh.position)
      fx.quaternion.copy(mesh.quaternion)
      fx.scale.copy(mesh.scale)
      u.age.value=state.action
      u.spell.value=Number(state.cast)
      u.tint.value.copy(mesh.material.uniforms.accent.value)
      u.unit.value=state.size*stage.ratio
      for(let i=0;i<2;i++)u.grip.value[i].setFromMatrixPosition(rig.hands[i].matrixWorld)
      u.firearm.value=firingPoint(actor,u.muzzle.value,u.axis.value)
    }
  }
}

function contactShadow(){
  const material=new T.ShaderMaterial({
    uniforms:{density:{value:0}},
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 disk;
    void main(){
      disk=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 disk;
    uniform float density;
    void main(){
      float radius=dot(disk,disk);
      float falloff=exp(-4.8*radius)*(1.-smoothstep(.7,1.,radius));
      gl_FragColor=vec4(.008,.013,.026,density*falloff);
    }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(),material)
  mesh.renderOrder=-1
  return mesh
}

// Two streams of sparks follow the moving wrists, so the mesh itself hides
// the far particles as the player turns the camera. No sprite textures.
function sparks(){
  const geo=new T.BufferGeometry()
  const seeds=new Float32Array(192*3)
  for(let i=0;i<192;i++){
    seeds[i*3]=i/192
    seeds[i*3+1]=(i*.618034)%1
    seeds[i*3+2]=(i*.803173)%1
  }
  geo.setAttribute('position',new T.BufferAttribute(seeds,3))
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{
      grip:{value:[new T.Vector3(),new T.Vector3()]},tint:{value:new T.Color()},
      firearm:{value:false},muzzle:{value:new T.Vector3()},axis:{value:new T.Vector3()},
      age:{value:0},unit:{value:0},spell:{value:0}
    },
    vertexShader:`
      uniform vec3 grip[2];
      uniform bool firearm;
      uniform vec3 muzzle,axis;
      uniform float age,unit,spell;
      varying float pulse;
      void main(){
        float wing=step(.5,position.y)*spell;
        float side=wing*2.-1.;
        float t=position.x;
        float life=smoothstep(.13,.43,age)*(1.-smoothstep(.53,.95,age));
        float phase=age*11.+t*6.28318;
        float a=phase*side;
        vec3 hand=mix(grip[0],grip[1],wing);
        float burst=smoothstep(.35,.91,age);
        float radius=.11+(.07+burst*.55)*position.z;
        vec3 p=hand+radius*vec3(cos(a),sin(a),sin(phase*3.));
        p.z+=burst*(.45+position.y);
        if(firearm){
          float delay=age-.351-.056*position.y;
          float reach=clamp(delay*4.,0.,1.);
          life=smoothstep(0.,.052,delay)*(1.-smoothstep(.067,.29,delay));
          vec3 spray=vec3(cos(a),sin(a),sin(phase*3.));
          p=muzzle+axis*(.024+reach*(.22+position.y*.89))
            +spray*(.015+reach*.32)*position.z;
        }else if(spell>.5 && t>.55){
          float phi=(t-.55)*14.+age*6.;
          float r=.56+burst*.36;
          p=vec3(cos(phi)*r,.08+(t-.55)*2.6+age*.7+wing*.03,sin(phi)*r);
        }
        pulse=life*(.51+position.y*.45);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.,unit*(.027+.085*pow(position.z,3.))*pulse*(firearm?2.:1.));
      }`,
    fragmentShader:`
      varying float pulse;
      uniform vec3 tint;
      void main(){
        vec2 uv=abs(gl_PointCoord-.5)*2.;
        float d=length(uv);
        float sparkle=pow(max(0.,1.-min(uv.x,uv.y)*10.-d),2.);
        float core=pow(max(0.,1.-d),3.);
        gl_FragColor=vec4(mix(tint,vec3(1.),core),pulse*(sparkle+core));
      }`
  })
  const points=new T.Points(geo,material)
  points.frustumCulled=false
  return points
}
