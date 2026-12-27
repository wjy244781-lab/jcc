import * as T from 'three'
import {patchUV} from './jinx-surface.js'

// Local sculpt coordinates in thousandths of the rig unit, +Z toward the viewer.
const {PI,sin,cos,exp,abs,sqrt,pow}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t))
const bell=(x,y=0)=>exp(-x*x-y*y)
const rgb=h=>[(h>>16)/255,((h>>8)&255)/255,(h&255)/255]
const V=(...a)=>new T.Vector3(...a)
function spline(rows,y){
  let i=0
  while(i<rows.length-2 && rows[i+1][0]<y)i++
  const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)]
  const h=c[0]-b[0],t=clamp((y-b[0])/h)
  return b.map((v,k)=>v+(c[k]-v)*t*t*(3-2*t)+h*t*(1-t)*(
    (1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-v)/(d[0]-b[0])))
}
// Width, profile at the centre of the face and back of the cranium.
const skull=[
  [-136,.2,52,51],[-133,13,66,29],[-127,23,78,8],[-116,36,84,-14],
  [-101,50,86,-38],[-86,63,89,-65],[-68,75,94,-84],[-45,90,96,-99],
  [-23,98,95,-110],[0,99,93,-116],[22,98,96,-118],[43,99,96,-116],
  [68,96,91,-109],[90,87,79,-98],[110,74,63,-86],[126,53,43,-63],[136,33,22,-43],[141,.2,-10,-11]
]
function relief(x,y){
  const a=abs(x)
  const nostril=clamp((a-4.4)/10)
  const sill=-26.55+1.21*nostril+1.46*sin(PI*nostril)
  // Malar plane, orbital hollow, rounded dorsum and the two nasal wings.
  // The philtrum flows into the muzzle below the curved nasal sill.
  return 8.1*bell((a-59)/29,(y+24)/21)-8.6*bell((a-43)/30,(y-7)/17)
    +4.4*bell((a-37)/29,(y-31)/12)-4.2*bell((a-68)/17,(y+55)/24)
    +11.5*bell(a/12,(y-2)/35)+18.6*bell(a/13,(y+16.8)/10)
    +12.9*bell((a-13)/6.9,(y+23.7)/7.9)+8.4*bell(a/5.6,(y+26)/6.2)
    -2.46*bell((a-9.1)/4.4,(y-sill)/2.36)+.95*bell((a-10.3)/7.9,(y-sill-3.25)/2.68)
    -1.75*bell((a-20)/3.4,(y+25)/8)+1.7*bell((a-5)/3.8,(y+36)/8)
    +3.3*bell(a/32,(y+52)/21)-3*bell((a-48)/8,(y+49)/8)
    -2.5*bell(a/21,(y+77)/8)+3*bell(a/24,(y+96)/14)
}
function face(x,y,row=spline(skull,y)){
  const [,w,f,b]=row,c=sqrt(Math.max(0,1-(x/w)**2))
  return (f+b)/2+(f-b)/2*c+clamp(4*c)*relief(x,y)
}

export function expressionAt(point){
  const x=point.x*1000,y=point.y*1000,z=point.z*1000
  if(z<28||abs(x)>84||y>65||y< -90)return 0
  const innerBrow=bell((abs(x)-24)/23,(y-26)/11)
  const cheek=bell((x-43)/19,(y+45)/17)
  const mouth=bell((x+35)/18,(y+51)/15)
  const delta=(4.9*cheek-1.8*mouth-(x<0?5.4:2.8)*innerBrow)*clamp((z-28)/21)
  return abs(delta)>.012?delta*.001:0
}
export function jinxHead(r,p){
  const mats=new Map()
  function surface(color,m,n,fn,{finish,flip=false,eye=false,gaze=0,parent=r.head}={}){
    const xyz=[],tint=[],idx=[]
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
      const [x,y,z,c]=fn(i/m,j/n)
      xyz.push(x*.001,y*.001,z*.001)
      if(c)tint.push(...c)
      if(i<m&&j<n){
        const a=j*(m+1)+i,b=a+m+1
        if(flip)idx.push(a,b,a+1,b,b+1,a+1)
        else idx.push(a,a+1,b,b,a+1,b+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    if(tint.length)g.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
    patchUV(g,m+1)
    g.setIndex(idx)
    g.computeVertexNormals()
    // Weld the shading normals where a curved surface wraps onto itself.
    const normal=g.attributes.normal
    for(let j=0;j<=n;j++){
      const a=j*(m+1),b=a+m
      if(Math.abs(xyz[a*3]-xyz[b*3])+Math.abs(xyz[a*3+1]-xyz[b*3+1])+Math.abs(xyz[a*3+2]-xyz[b*3+2])>1e-8)continue
      const dir=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
      normal.setXYZ(a,dir.x,dir.y,dir.z)
      normal.setXYZ(b,dir.x,dir.y,dir.z)
    }
    if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
    const o=new T.Mesh(g,mats.get(color))
    o.userData={finish,eyelid:eye,gaze}
    parent.add(o)
    return g
  }
  function oval(color,x,y,z,w,h,d,options={}){
    surface(color,w>5?12:5,w>5?8:3,(u,v)=>{
      const a=u*2*PI,b=(v-.5)*PI
      return [x+sin(a)*cos(b)*w,y+sin(b)*h,z+cos(a)*cos(b)*d]
    },options)
  }
  const skin=rgb(parseInt(p.skin.slice(1),16))
  function complexion(x,y){
    const a=abs(x),dy=y-4-(a-42)*.13
    let c=blend(skin,rgb(0xdc7b7a),.30*bell((a-62)/29,(y+23)/20)+.48*bell(a/19,(y+21)/14))
    c=blend(c,rgb(0xffe1d0),.55*bell((a-46)/26,(y+26)/9)+.36*bell(a/37,(y-49)/26))
    c=blend(c,rgb(0x984576),bell((a-45)/34,(dy-10)/21)*1.42)
    c=blend(c,rgb(0x39142e),bell((a-50)/29,(dy-4)/13)*1.5)
    c=blend(c,rgb(0xc17ab4),.86*bell((a-42)/19,(dy-12)/6))
    c=blend(c,rgb(0xa94a43),.14*bell((a-46)/5,(y+44)/7)+.68*bell(a/19,(y+26)/5))
    c=blend(c,rgb(0x995354),.25*bell(a/17,(y+73)/6)+.52*bell((a-20)/3.8,(y+24)/7))
    c=blend(c,rgb(0xa85542),.28*bell(a/14,(y+24)/6)+.23*bell((a-12)/8,(y+29)/5))
    c=blend(c,rgb(0xac6b62),.38*bell((y+108-abs(x)*.15)/16)+.12*bell((a-74)/21,(y+58)/16))
    return blend(c,rgb(0xfff2ea),.99*bell((x+3)/5,(y+14)/3.7)+.86*bell((x-4)/16,(y+88)/10)+.56*bell(a/5,(y-7)/15))
  }
  // Allocate the densest part of the grid to the nose and eye sockets.
  const head=surface(p.skin,104,79,(u,v)=>{
    const t=2*u-1,a=PI*t*(.30+.7*t*t),k=2*v-1,y=2.5+138.5*(.7*k+.3*k**3)
    const row=spline(skull,y),[,w,f,b]=row,x=w*sin(a)
    const z=cos(a)>0?face(x,y,row):(b+f)/2+(f-b)*cos(a)/2
    // Continuous turn under the mandible. Softly clip the lower surface to
    // the plane between the menton and mandibular angle, not a circular chin.
    const plane=-110+.21*(sqrt(x*x+196)-14)+.216*(83-z)-7*bell((abs(x)-63)/18,(z-33)/46)
    const edge=clamp((49-y)/114),d=plane-y
    const jawY=y+edge*(.5*(d+sqrt(d*d+125))-.057*clamp(d/20)*d)
    const c=cos(a)>0?complexion(x,y):skin
    return [x,jawY,z,blend(c,rgb(0x9a624b),.49*clamp(.42+d/23))]
  },{finish:62})
  head.userData.portrait=true
  function stroke(color,points,opts={},sides=5,steps=14){
    surface(color,Math.min(sides,4),Math.ceil(steps*.53),sweep(points,1,1),opts)
  }
  for(const s of [-1,1]){
    const flip=s<0
    // Continuous helix, concha and lobe. The rear shell bends back into the
    // scalp so that the rim has thickness even in a rear three-quarter view.
    surface(p.skin,27,14,(u,v)=>{
      const a=2*PI*u,t=sin(PI*v),h=sin(a)*t,b=cos(a)*t
      const bowl=bell((t-.30)/.42),rim=bell((t-.82)/.15)
      const lip=6.5*rim-5.3*bowl+2.5*bell((b-.3)/.14,(h-.33)/.36)
      const f=v<.5?1:0
      const x=101.2+18*b*(1+.17*h)+4.4*h
      const d=-.8+10*cos(PI*v)+f*lip-4*b
      let c=blend(rgb(0xe6a18d),rgb(0x712d2b),f*.84*bowl+.28*(1-f))
      c=blend(c,rgb(0xffceaf),.81*rim+.43*bell((h+.7)/.27))
      return [s*x,-32.5+29*h,d,c]
    },{finish:62,flip:!flip})
    stroke(0xe69584,[[96,-43,10,.6],[105,-37,8,2.5],[108,-28,7,2.3],[104,-21,8,1.4],[97,-18,8,.32]].map(([x,...a])=>[s*x,...a]),{finish:62},5,24)
    stroke(0xf3b197,[[94,-43,4,2.5],[98,-36,7,3.1],[96,-32,6,1]].map(([x,...a])=>[s*x,...a]),{finish:62},5,14)
    const lid=(u,v)=>{
      const x=s*(17.8+46.4*u),q=sin(PI*u)**.78
      const y=.75+5.1*u+q*(-4.8+v*(s>0?11.35:10.85)+1.2*sin(PI*u*.92))
      return [x,y,face(x,y)+.7+q*(2.7+1.55*sin(PI*v))]
    }
    const eye={flip,eye:true,finish:35}
    // Fold the eyelid back into the socket, retaining thickness in profile.
    for(const top of [0,1])surface(p.skin,21,3,(u,v)=>{
      const [x,y,z]=lid(u,top)
      const dy=(top?6.4:-4.1)*sin(PI*u)*v
      const shadow=top?0x692044:0x99506c
      return [x,y+dy,z+(face(x,y+dy)-z)*v+1.1*sin(PI*v),blend(rgb(shadow),complexion(x,y+dy),v)]
    },{flip:top?flip:!flip,eye:true,finish:62})
    surface(0xffe6de,28,8,(u,v)=>[...lid(u,v),blend(rgb(0xe0b6b7),rgb(0x502041),
      .71*v*v+.52*(2*u-1)**4)],eye)
    // The two pupils track together. Clip the iris to the lid at both edges,
    // with the dark limbal ring and spokes sharing one corneal curvature.
    const centre=39.95-s*.83
    surface(0xc32caa,30,12,(u,v)=>{
      const [x,y,z]=lid((centre-17.8)/46.4+(u-.5)*.424*sqrt(1-.46*(v-.32)**2),v)
      const d=Math.hypot(abs(x)-centre,y-2.64)
      const ray=Math.atan2(y-2.64,x-s*centre)
      const streak=.51+.27*sin(23*ray+d*.3)+.22*cos(38*ray-d*.45)
      let c=blend(rgb(0xff76dc),rgb(0x962275),.37*v+.49*streak)
      c=blend(c,rgb(0x270e2b),Math.max((d-7.1)/1.13,(4.85-d)*1.34,.84*v*v))
      return [x,y,z+.68+.66*bell(d/6),c]
    },{...eye,gaze:.00135})
    for(const [offset,y,size] of [[-3.7,5.45,1.74],[3.45,2.4,.93]]){
      const x=s*centre+offset
      oval(0xffeeff,x,y,face(x,y)+6.52,size,size,.61,{eye:true,finish:35,gaze:.00135})
    }
    for(const top of [0,1])surface(0x1e0b21,32,3,(u,v)=>{
      const [x,y,z]=lid(u,top)
      return [x,y+(v-.29)*(top?1.4+5.3*u+sin(PI*u)*2.35:-1.28-1.65*u),z+1.3+v*.7]
    },{eye:true,flip:top?flip:!flip})
    surface(0x210d23,12,3,(u,v)=>{
      const x=s*(54+18*u),y=6.7+3.4*u+3.5*u*u+(v-.32)*5.3*(1-u)
      return [x,y,face(x,y)+1.9+1.7*(1-u)]
    },{eye:true,flip})
    for(let i=0;i<11;i++){
      const t=i/10,[x,y,z]=lid(.41+t*.575,1)
      const len=4.65+3.15*sin(t*PI)+1.19*cos(i*2.66)
      stroke(0x220f22,[[x,y+1,z+.8,.85+.36*t],[x+s*(.6+5*t),y+3.3,z+2.8,.79],
        [x+s*(1+11*t),y+len*(1-.44*t),z+4.3,.04]],{eye:true},5,7)
    }
    surface(0x522343,26,2,(u,v)=>{
      const x=s*(19+44*u),y=8.1+6*u+(8+v*1.05)*sin(PI*u)
      return [x,y,face(x,y)+.72,blend(complexion(x,y),rgb(0x521b3c),.78*sin(PI*u))]
    },{flip})
    surface(0x142348,32,5,(u,v)=>{
      const x=s*(10+65*u-2.45*v*(1-u)),y=22+(s>0?4:0)+
        spline([[0,0],[.15,4.1],[.55,12.5],[.67,12.6],[.81,10],[1,-1]],u)[1]+
        (v-.5)*spline([[0,7],[.09,12],[.28,10.6],[.65,5.4],[1,.1]],u)[1]
      return [x,y,face(x,y)+1.13+sin(PI*v)*.87,blend(rgb(0x19162e),rgb(0x496888),v*(.79+.19*cos(68*u-4*v)))]
    },{flip})
    for(let i=0;i<4;i++){
      const x=s*(10+2.5*i),y=18+(s>0?4:0)+1.3*i
      stroke(0x21283e,[[x,y,face(x,y)+1,.72],[x-2*s,y+6,face(x-2*s,y+6)+2,.73],[x+s*(i-5),y+11,face(x+s*(i-5),y+11)+1,.04]],{},4,7)
    }
  }
  smile(surface)
  coiffure(r,p,surface,stroke)
}
function smile(surface){
  function mouth(x){
    const t=abs(x)/46,q=1-t*t
    const smirk=3.2*(x/46)**3+1.25*sin(x*.052)
    const top=-46.4-12.5*t*t+10.6*t**6+smirk,bottom=top-(15.3+x*.018)*q
    return [top,bottom,face(x,-53)+1.25+q*1.7]
  }
  surface(0x30101c,50,5,(u,v)=>{
    const x=92*u-46,[a,b,z]=mouth(x)
    return [x,b+(a-b)*v,z,blend(rgb(0x742039),rgb(0x230b17),v*1.6)]
  })
  for(const s of [-1,1])for(const [l,h] of [[0,10],[10,19],[19,26],[26,31]]){
    surface(0xffecd1,6,4,(u,v)=>{
      const x=s*(l+(h-l)*u),[a,,z]=mouth(x)
      const y=a-2.9-(1-v)*(8.6-5.6*(x/32)**2-1.95*(2*u-1)**6+.38*sin(x/6))
      return [x,y,z+.48+1.4*sin(PI*u),blend(rgb(0xffebcd),rgb(0x8d5449),.78*v*v+.39*(2*u-1)**4+.22*(x/32)**2)]
    },{flip:s<0})
  }
  for(const upper of [true,false])surface(0x89234c,43,7,(u,v)=>{
    const x=92*u-46,t=x/46,q=(1-t*t)**.8,[a,b,z]=mouth(x)
    const y=upper?a+v*q*(8.7-2.15*bell(x/4.2)):b-v*q*9.55
    let c=blend(rgb(0x4a1129),rgb(upper?0x8d3454:0xc4507b),q*sin(PI*v*.83))
    if(!upper)c=blend(c,rgb(0xffbccc),.65*bell((x+7)/9,(v-.48)/.13)+.29*bell((x-8)/5,(v-.48)/.14))
    return [x,y,z*(1-v)+face(x,y)*v+.73+q*(1.1+3.05*sin(PI*v)),c]
  },{flip:!upper})
}
// Transport a cross-section along each strand without twisting at inflections.
// The row-major surface sampler shares one frame between all points in a ring.
function sweep(path,w,d){
  const curve=new T.CatmullRomCurve3(path.map(q=>V(...q)))
  const widths=path.map((q,i)=>[i/(path.length-1),q[3]])
  const side=V(0,0,1),other=V()
  let point,radius
  return (u,v)=>{
    if(u===0){
      point=curve.getPoint(v)
      radius=spline(widths,v)[1]
      const tangent=curve.getTangent(v)
      side.addScaledVector(tangent,-side.dot(tangent)).normalize()
      other.crossVectors(tangent,side)
    }
    const a=2*PI*u
    return point.clone().addScaledVector(side,d*radius*cos(a)).addScaledVector(other,w*radius*sin(a)).toArray()
  }
}
function coiffure(r,p,surface,stroke){
  const opts={finish:124}
  surface(0x10264c,32,11,(u,v)=>{
    const a=u*PI*2,b=1.57*v+(1-v)*(-1.14+1.77*clamp((cos(a)+.22)/.91)**.8-.021*bell(sin(a)/.14))
    const back=clamp(-cos(a)*2+.42),lift=clamp(sin(b)*3)
    const ridge=back*(.5+.5*cos(24*a+3*sin(2*a)*cos(2*b)))
    const radius=110+6*lift+2*ridge
    return [radius*sin(a)*cos(b),(151+3*ridge)*sin(b),-12+(117+back*6+back*7*lift+4*ridge)*cos(a)*cos(b),
      blend(rgb(0x0c1a35),rgb(0x224d99),ridge*.65)]
  },opts)
  function lock(path,w,d,shade=1,parent=r.head,back=false){
    const ring=sweep(path,w,d)
    const fine=w<11
    const phase=path[1][1]*.29
    surface(p.hair,fine?5:back?9:14,fine?17:back?14:26,(u,v)=>{
      const a=2*PI*u,k=a+.48*v+.15*sin(phase+v*5.1)
      const pt=ring(u,v)
      const rootShadow=.14+.86*clamp(v*4.2)
      const h=.63+.19*sin(k*3+phase)+.148*cos(5*k+.24*phase)+.113*sin(7*k)+.08*cos(11*k)
      const light=bell((v-.39+.075*sin(4*k+phase))/.145)+.57*bell((v-.78)/.1)
      const c=blend(rgb(0x071635),rgb(0x2464ce),shade*h*rootShadow)
      return [...pt,blend(c,rgb(0x73daff),shade*(.071+.62*light)*pow(clamp(h),3))]
    },{...opts,parent})
  }
  for(let i=0;i<6;i++){
    lock([[-4,61+i*3,78-i*6,.29],[43+i*2,99+i*4,75-i*9,1],[86+4*cos(i),57+i*6,53-i*12,.91],[105,15,20-i*14,.68],[97,-34,-50-i*6,.05]],19,15,1.13)
  }
  for(let i=0;i<6;i++){
    lock([[12,61+i*3,76-i*6,.25],[-41,115+i*7,91-i*14,1],[-92,79+i*9,64-i*13,1.1],[-106,12+i*5,43-i*17,1],[-98,-61,-8-i*12,.83],[-60,-84,-46-i*7,.2]],22,18,.55+.065*i)
  }
  // The crown divides into two sweeps down to the braid roots.
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const f=i/4
    lock([[s*12,122,32,.4],[s*(12+65*f),148-30*f,-33,.95],
      [s*(18+76*f),86-30*f,-118+58*f,1.2],[s*(46+54*f),-7-19*f,-132+58*f,1.15],
      [s*(57+36*f),-79,-93+23*f,.91],[s*74,-109,-65,.13]],18,12,.72+.18*f,r.head,true)
  }
  // Thin stepped fans tuck into the forelock, hiding the part without a
  // straight hairline. Vary thickness, curl and graduation at each root.
  for(let i=0;i<6;i++){
    const f=i/5
    lock([[7-f*19,65-f*3,79,.085],[-40-f*5,98+45*f,85+7*f,1],
      [-85-f*7,75+46*f,76+14*f,.94],[-106-f*4,26+10*f,44+43*f,.66],
      [-99-f*7,-39,3+74*f,.02]],12-f*4,8,.72+.28*f)
  }
  lock([[8,64,80,.23],[-36,151,89,.98],[-88,125,93,1],[-109,33,98,.68],[-79,-34,101,.02]],15,11,1.1)
  lock([[0,69,79,.18],[-43,163,72,.84],[-107,106,69,1.18],[-129,8,66,.87],[-127,-86,62,.88],[-176,-201,74,.02]],19,15,1.13,r.hair)
  lock([[-26,142,63,.03],[-94,117,67,.85],[-179,79,77,.83],[-226,18,59,.29],[-200,-29,52,.01]],11,9,1.4,r.hair)
  lock([[-65,137,60,.03],[-146,85,76,1],[-184,9,60,.62],[-163,-80,52,.02]],13,10,1.17,r.hair)
  lock([[-49,134,64,.23],[-125,67,62,1],[-153,-24,58,1],[-152,-121,65,.81],[-180,-202,61,.01]],21,16,1.28,r.hair)
  lock([[-65,125,62,.17],[-140,50,69,.97],[-165,-39,72,.75],[-150,-116,79,.53],[-166,-193,81,.01]],12,9,1.4,r.hair)
  for(let i=0;i<5;i++){
    stroke(i%2?0x236dc9:0x529df5,[[-81,100,72,.3],[-143-i*4,48-i*5,76,.6],[-161-i*5,-19-i*7,80,.55],[-148-i*5,-129,82,.32],[-161-i*8,-191+i*5,79,.02]],{...opts,parent:r.hair},4,40)
  }
  for(let j=0;j<3;j++){
    const path=[[-56,124,62,.17],[-126,116-j*6,76,1],[-208-j*5,47,77,.61],
      [-219+j*4,-1-j*14,64,.46],[-193+j*6,-37-j*18,54,.04]]
    stroke(j===1?0x5896e4:0x3279c9,path,{...opts,parent:r.hair},4,33)
  }
  // Thin tapered locks break up the edge of the large temple sweep.
  for(let i=0;i<6;i++){
    const k=i/5
    lock([[-11,101,78,.28],[-49-k*22,134+k*20,103-k*8,.84],
      [-99-k*35,83-9*k,105-k*18,.93],[-116-k*45,12-23*k,99-k*15,.92],
      [-118-k*41,-45-15*k,92-k*16,.48],[-102-k*49,-45-k*113,81-k*12,.01]],
      2.6+1.1*k,1.9,.72+k*.51,r.hair)
    stroke(i%2?0x3874cc:0x1953ab,[[6,64,78,.2],[37,103+21*k,88,.64],
      [82,89+21*k,70,.6],[108+5*k,38+24*k,39,.59],[98,11,-2,.02]],opts,4,32)
  }
  // A fan of finer locks overlapping the forelock and the swept-back temple.
  for(let i=0;i<4;i++){
    const f=i/3
    lock([[3,67,81,.09],[36,89+13*f,84-f*6,.83],[77+f*10,64+f*6,67-f*6,1],[101+f*6,6+f*18,29,.02]],4,3,.9+f*.6)
    lock([[3,65,77,.08],[-48,119+f*41,90+f*8,.8],[-100-f*18,104-f*23,97-f*4,1],[-109-f*9,34-f*38,102-15*f,.62],[-78-f*87,-28-f*126,102-f*33,.02]],4+f*2,4,.63+f*.83,r.hair)
  }
  for(let i=0;i<5;i++){
    stroke(i%2?0x5acfff:0x3488df,[[-12,110,65,.3],[-54,179-i*6,79-i*3,.72],[-120-i*13,101-i*6,81,.68],[-145-i*15,20-i*7,61,.54],[-131-i*13,-65+i*5,53,.04]],{...opts,parent:r.hair},4,32)
  }

  // Loose S-curves around the outside of the swept fringe, plus isolated
  // flyaways. Keep their tips well above the shoulder in the walking pose.
  for(let i=0;i<7;i++){
    const k=i/6
    lock([[-30,140,78,.07],[-103-k*22,118+23*k,86-k*12,.86],
      [-180-7*cos(i),60-k*29,83-k*27,1],[-201+36*k,-7-67*k,83-11*k,.69],
      [-184+26*k,-51-69*k,74,.43],[-167-7*k,-54-119*k,74-32*k,.02]],
      2+4.2*(i%3===0?1:.4),2.3,1.17+.16*sin(i),r.hair)
  }
  for(let i=0;i<6;i++){
    const f=i/5
    stroke(i%2?0x348fdc:0x66caff,[[0,68,83,.2],[-36,144+31*f,92-f*11,.56],[-94-f*22,117-f*15,104,.73],[-116-f*7,40-f*35,107,.61],[-91-f*72,-16-f*143,101-f*30,.02]],{...opts,parent:r.hair},4,32)
    stroke(i%2?0x3a91e0:0x2856a9,[[6,76,83,.15],[37,99+27*f,95-i*2,.64],[90+f*11,61+18*f,72-f*19,.56],[109+6*f,19,27,.02]],opts,4,24)
  }
  // The fringe separates into ribbons before turning inward again. The
  // silhouette is broken by sparse flyaways, never by alpha cards.
  const wisps=[
    [[-27,155,74],[-80,148,92],[-172,102,93],[-202,24,86],[-208,-18,74],[-188,-52,62]],
    [[-11,123,86],[-71,166,61],[-134,158,54],[-188,111,64],[-212,35,50]],
    [[-47,135,84],[-129,106,65],[-198,83,75],[-238,32,48],[-218,-12,38]],
    [[-62,128,69],[-136,78,81],[-177,-9,88],[-180,-89,77],[-219,-130,39],[-208,-166,25]],
    [[-43,128,85],[-121,54,91],[-147,-13,100],[-128,-90,88],[-136,-146,81]],
    [[6,73,89],[39,118,73],[102,88,37],[113,34,1],[105,10,-20]],
    [[-11,100,74],[34,112,79],[102,73,57],[131,21,20],[124,-9,-15]]
  ]
  for(const [i,curve] of wisps.entries()){
    for(let j=0;j<2;j++){
      const path=curve.map(([x,y,z],k)=>{
        const t=k/(curve.length-1),rad=sin(PI*t)**.63
        return [x+6*j*sin(t*6.2+i),y+6*j*cos(t*3.1),z-j*6,.012+rad]
      })
      const width=j?.68:i%2?1.23:2.71
      lock(path,width,.66*width,(j?.92:1.38)+.19*cos(i),i<5?r.hair:r.head)
    }
  }
  // Convex combed sections cross the gap between the temples and crown.
  for(let i=0;i<6;i++){
    const f=i/5
    lock([[5,68+23*f,71-16*f,.05],[45+20*f,119,68-44*f,.97],
      [91,89+14*f,32-66*f,1],[107-8*f,51-24*f,-24-43*f,.81],
      [90-18*f,-12-21*f,-88-14*f,.46],[68,-67,-86,.015]],7+3*f,7,.84+.4*f)
  }
  // Short hairline fans fade into the roots of the long forelock.
  for(let i=0;i<11;i++){
    const f=i/10
    const q=i%2?.66:1.16
    lock([[-9+17*f,65+4*f,84,.05],[-24-8*f,84+25*f,96+5*f,1],
      [-63-5*f,86+49*f,101+2*f,.78],[-99-5*f,58+39*f,94,.05]],q,.78*q,.81+.16*cos(i))
    lock([[6+11*f,66+7*f,83,.12],[47,81+22*f,86,1],[80+8*f,68+12*f,66,.8],
      [103,33+28*f,33,.03]],q,q*.72,1.09+.39*sin(i*1.33))
  }
}
