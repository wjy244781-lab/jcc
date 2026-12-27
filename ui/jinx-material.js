import * as T from 'three'

const maps=new Map()
function atlas(src,fallback){
  if(maps.has(src))return maps.get(src)
  const field=new T.DataTexture(new Uint8Array([...fallback,255]),1,1)
  field.needsUpdate=true
  const sampler={value:field}
  if(typeof document!=='undefined'){
    field.userData.ready=new Promise(resolve=>{
      new T.TextureLoader().load(src,texture=>{
        texture.flipY=false
        texture.anisotropy=4
        sampler.value=texture
        field.dispose()
        resolve()
      },undefined,()=>resolve())
    })
  }
  maps.set(src,sampler)
  return sampler
}

export function jinxMaps(studio,collection=false){
  const inkMap=atlas(collection?'assets/atelier-paint.png':'assets/jinx-paint.png',[255,255,255])
  if(!studio)return {inkMap}
  return {
    inkMap,
    ormMap:atlas('assets/jinx-orm.png',[255,142,0]),
    normalMap:atlas('assets/jinx-normal.png',[128,128,255])
  }
}

export const jinxFragment=`
varying vec4 dye;
varying vec2 surfaceUV;
varying vec3 surface,eyePosition;
varying float altitude;
uniform sampler2D inkMap;
uniform vec3 accent;
uniform float highlight,flash,charge,muted;

float finish(float id){return 1.-step(.5,abs(dye.a*255.-id));}
float sat(float v){return clamp(v,0.,1.);}
vec3 linearPaint(vec3 c){
  return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));
}
vec3 displayPaint(vec3 c){
  // Keep painted midtones intact and roll bright reflections into the display range.
  vec3 x=max(c-.62,0.);
  c=min(c,vec3(.62))+.38*x/(x+.38);
  return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
}
#ifdef EXHIBIT
  uniform sampler2D ormMap,normalMap,viewDepth,shadeMap;
  varying vec3 sunUV,viewUV;
  uniform vec3 projectionScale;
  const mat2 spiral=mat2(-.737369,.67549,-.67549,-.737369);

  // Recover a frame after skeletal deformation. Mirrored charts keep their
  // handedness and degenerate UVs fall back to the smooth geometric normal.
  mat3 frame(vec3 n){
    vec3 dx=dFdx(eyePosition),dy=dFdy(eyePosition);
    vec2 a=dFdx(surfaceUV),b=dFdy(surfaceUV);
    float signUV=sign(a.x*b.y-a.y*b.x);
    vec3 t=(dx*b.y-dy*a.y)*signUV;
    t-=n*dot(n,t);
    t*=inversesqrt(max(dot(t,t),1.e-20));
    vec3 v=cross(n,t);
    return mat3(t,v*sign(dot(v,(dy*a.x-dx*b.x)*signUV)),n);
  }
  float ambientVisibility(vec3 n){
    vec2 dir=vec2(.8660254,.5);
    float blocked=0.;
    for(int i=0;i<20;i++){
      float t=(float(i)+.5)/20.;
      vec2 offset=(.006+.135*t*t)*dir;
      vec2 uv=viewUV.xy+offset*projectionScale.xy;
      float depth=texture2D(viewDepth,uv).r;
      vec3 delta=vec3(offset,(viewUV.z-depth)*projectionScale.z);
      float d=length(delta);
      float valid=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.);
      blocked+=valid*sat((dot(n,delta)-.0027)/d-.05)*(1.-smoothstep(.046,.19,d));
      dir=spiral*dir;
    }
    return max(.31,1.-blocked*.103);
  }
  float sunlight(float incidence){
    // Estimate blocker distance first so contact shadows stay tight.
    float bias=.00062+.00112*(1.-sat(incidence));
    float z=sunUV.z-bias;
    vec2 dir=vec2(.8,.6);
    float blockers=0.,distanceSum=0.;
    for(int i=0;i<8;i++){
      float dz=z-texture2D(shadeMap,sunUV.xy+dir*(.00085+.00072*float(i))).r;
      blockers+=step(.0006,dz);
      distanceSum+=max(dz-.0006,0.);
      dir=spiral*dir;
    }
    float radius=.00135+min(.007,distanceSum*.21/max(blockers,1.));
    float sum=0.;
    for(int i=0;i<20;i++){
      vec2 uv=sunUV.xy+dir*radius*sqrt((float(i)+.5)/20.);
      sum+=smoothstep(z-.0014,z+.00032,texture2D(shadeMap,uv).r);
      dir=spiral*dir;
    }
    return sum*.05;
  }
#endif

void main(){
  vec3 base=linearPaint(dye.rgb)*linearPaint(texture2D(inkMap,surfaceUV).rgb);
  vec3 geom=normalize(surface+vec3(0.,0.,1.e-8));
  if(geom.z<0.)geom=-geom;
  vec3 n=geom;
  vec3 l=normalize(vec3(-.6,.85,.75));
  vec3 v=vec3(0.,0.,1.);
  vec3 h=normalize(l+v);
  float skin=finish(62.),hair=finish(124.),eye=finish(35.);
  float leather=finish(94.),glow=finish(255.);
  float metal=.91*finish(188.);
  float rough=.76-.21*skin-.24*hair-.58*eye-.25*leather-.48*metal;
  float ao=1.,sun=1.;
  vec3 strand=vec3(0.,1.,0.);
  #ifdef EXHIBIT
    mat3 basis=frame(geom);
    vec3 normalTS=texture2D(normalMap,surfaceUV).xyz*2.-1.;
    n=normalize(basis*normalTS);
    strand=basis[1];
    vec3 orm=texture2D(ormMap,surfaceUV).rgb;
    ao=orm.r*ambientVisibility(geom);
    rough=orm.g;
    metal=orm.b;
    sun=sunlight(dot(geom,l));
  #endif
  float ndl=dot(n,l),ndh=sat(dot(n,h));
  float rim=pow(1.-sat(n.z),2.6);
  float face=skin*smoothstep(1.56,1.74,altitude);
  float wrap=.14+.29*skin;
  float key=sat((ndl+wrap)/(1.+wrap));
  vec3 fill=mix(vec3(.27,.20,.265),vec3(.48,.59,.86),n.y*.5+.5);
  fill+=skin*vec3(.105,.052,.014)+face*vec3(.045,.036,.028);
  vec3 diffuse=fill*ao+vec3(1.04,.96,.88)*key*mix(.11+.27*skin,1.,sun)*mix(.64,1.,ao);
  diffuse+=skin*vec3(.15,.036,.017)*ao*(1.-key*sun);
  vec3 color=base*diffuse*(1.-metal)*(1.-.085*skin);
  // Broad tinted highlights for hide and fabric. An elongated second lobe
  // follows the local V coordinate running along each painted lock.
  float gloss=pow(ndh,2./max(.011,rough*rough));
  float spec=.012+.038*leather+.009*skin+.069*eye;
  color+=spec*vec3(1.,.91,.87)*gloss*sun*ao*(1.-metal)*mix(1.,.43,eye);
  float along=dot(strand,h);
  float drift=along+.14*ndh;
  float silk=exp(-drift*drift*7.8/max(.04,rough*rough))*smoothstep(.2,.96,ndh);
  float sheen=exp(-41.*(along-.29)*(along-.29))*smoothstep(.04,.76,ndh);
  #ifdef ATELIER
    // Preserve each hair colour under key light, especially black and red hair.
    vec3 fiber=mix(vec3(.045,.052,.072),sqrt(base)*vec3(.49,.48,.54),.57);
    color+=hair*fiber*(silk+.29*sheen)*(.14+.86*sun)*ao;
  #else
    color+=hair*(vec3(.013,.054,.122)+base*.47)*(silk+.34*sheen)*(.12+.88*sun)*ao;
  #endif
  vec3 r=reflect(-v,n);
  float strip=1.-smoothstep(.035,.13+rough*.31,abs(r.y+.1));
  vec3 reflection=mix(vec3(.19,.125,.18),vec3(.92,1.08,1.4),smoothstep(-.12,.55,r.y));
  reflection+=vec3(.78,.69,.59)*strip+vec3(3.2,2.86,2.46)*gloss*sun;
  color+=metal*mix(base,vec3(1.),rim*.24)*reflection*ao;
  float blue=smoothstep(.22,1.,-n.x+.35*n.y-.44*n.z);
  float violet=smoothstep(.28,1.,n.x+.43*n.y-.52*n.z);
  color+=(vec3(.055,.25,.52)*blue+vec3(.23,.104,.39)*violet)
    *ao*(.55+.62*metal+.28*hair+.52*rim)*(1.-.49*skin);
  color*=.79+.21*smoothstep(-.06,1.18,altitude);
  color+=glow*base*1.5;
  color+=linearPaint(accent)*(rim*(highlight*.67+charge*.81)+charge*.087)
    +flash*vec3(.78,.32,.23);
  color=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),muted);
  gl_FragColor=vec4(displayPaint(color),1.);
}`
