import * as T from 'three'

// The inspection camera can get quite close to inlaid armour and layered hair.
// Cast the moving silhouette into the light's depth map before the colour pass.
// The board keeps a single render pass for large teams and slower devices.
export class Studio {
  constructor(){
    this.fx=sparks()
    const size=1024
    this.target=new T.WebGLRenderTarget(size,size,{
      depthTexture:new T.DepthTexture(size,size),
      minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
    this.lightCamera=new T.OrthographicCamera()
    this.matrix=new T.Matrix4()
    this.center=new T.Vector3()
    this.sun=new T.Vector3(-.6,.85,.75).normalize()
    this.shade=new T.ShaderMaterial({
      uniforms:{bones:{value:null}},
      vertexShader:`
        uniform mat4 bones[15];
        attribute float joint;
        void main(){
          gl_Position=projectionMatrix*modelViewMatrix*bones[int(joint)]*vec4(position,1.);
        }`,
      fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
      colorWrite:false,side:T.DoubleSide
    })
  }
  light(stage,state){
    const {renderer,scene,actors}=stage
    const {mesh,rig}=actors.get(state.key)
    const cam=this.lightCamera, size=state.size, radius=1.89*size
    const center=this.center.copy(mesh.position)
    center.y+=.96*size
    cam.position.copy(center).addScaledVector(this.sun,4*size)
    cam.lookAt(center)
    Object.assign(cam,{top:radius,right:radius,bottom:-radius,left:-radius,near:1,far:size*8})
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.shade.uniforms.bones.value=mesh.material.uniforms.bones.value
    this.fx.visible=false
    scene.overrideMaterial=this.shade
    renderer.setRenderTarget(this.target)
    renderer.render(scene,cam)
    renderer.setRenderTarget(null)
    scene.overrideMaterial=null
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
    }
  }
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
      age:{value:0},unit:{value:0},spell:{value:0}
    },
    vertexShader:`
      uniform vec3 grip[2];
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
        if(spell>.5 && t>.55){
          float phi=(t-.55)*14.+age*6.;
          float r=.56+burst*.36;
          p=vec3(cos(phi)*r,.08+(t-.55)*2.6+age*.7+wing*.03,sin(phi)*r);
        }
        pulse=life*(.51+position.y*.45);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.,unit*(.027+.085*pow(position.z,3.))*pulse);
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
