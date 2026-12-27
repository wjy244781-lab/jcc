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
  [-136,.2,46,45],[-134,12,65,32],[-128,24,79,16],[-116,40,86,-9],
  [-101,56,88,-41],[-86,68,89,-64],[-68,79,92,-84],[-45,91,95,-99],
  [-23,100,95,-110],[0,101,93,-116],[22,99,96,-118],[43,99,96,-116],
  [68,96,91,-109],[90,87,79,-98],[110,74,63,-86],[126,53,43,-63],[136,33,22,-43],[141,.2,-10,-11]
]
function relief(x,y){
  const a=abs(x)
  return 7.5*bell((a-61)/30,(y+23)/19)-8.3*bell((a-43)/29,(y-7)/18)
    +4*bell((a-37)/29,(y-31)/12)-4*bell((a-68)/16,(y+55)/25)
    +14*bell(a/12,(y+4)/34)+18*bell(a/13,(y+20)/10)
    +10.5*bell((a-13)/6,(y+25)/7)+5*bell(a/5,(y+29)/6)
    +2*bell((a-5)/4,(y+40)/8)-4*bell((a-48)/7,(y+51)/9)
    -2.8*bell(a/24,(y+82)/9)+3*bell(a/25,(y+101)/14)
}
function face(x,y,row=spline(skull,y)){
  const [,w,f,b]=row,c=sqrt(Math.max(0,1-(x/w)**2))
  return (f+b)/2+(f-b)/2*c+clamp(4*c)*relief(x,y)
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
    let c=blend(skin,rgb(0xd66f78),.28*bell((a-65)/29,(y+25)/18)+.43*bell(a/20,(y+23)/13))
    c=blend(c,rgb(0x924374),bell((a-47)/34,(dy-10)/23)*1.35)
    c=blend(c,rgb(0x4a183e),bell((a-49)/27,(dy-4)/14)*1.45)
    c=blend(c,rgb(0xd178ad),.75*bell((a-42)/20,(dy-11)/5))
    c=blend(c,rgb(0xac5151),.39*bell((a-48)/4,(y+46)/6))
    c=blend(c,rgb(0xa2524b),.76*bell(a/20,(y+27)/6))
    return blend(c,rgb(0xffede4),.87*bell((x+3)/6,(y+17)/3)+.52*bell((x-4)/15,(y+98)/9))
  }
  // Allocate the densest part of the grid to the nose and eye sockets.
  surface(p.skin,80,62,(u,v)=>{
    const t=2*u-1,a=PI*t*(.34+.66*t*t),y=277*v-136
    const row=spline(skull,y),[,w,f,b]=row,x=w*sin(a)
    const jawY=y+(17-5*cos(a)*clamp((136+y)/15))*clamp((-y-75)/61)**1.25
    return cos(a)>0?[x,jawY,face(x,y,row),complexion(x,y)]:[x,jawY,(b+f)/2+(f-b)*cos(a)/2,skin]
  },{finish:62})
  function stroke(color,points,opts={},sides=5,steps=14){
    surface(color,Math.min(sides,4),Math.ceil(steps*.53),sweep(points,1,1),opts)
  }
  for(const s of [-1,1]){
    const flip=s<0
    oval(p.skin,101*s,-34,-8,17,30,12,{finish:62})
    oval(0xad6055,104*s,-33,1,11,21,5)
    oval(0x6c3630,102*s,-35,4,7,13,4)
    stroke(p.skin,[[99,-48,5,4],[110,-50,4,4],[118,-29,0,3],[112,-10,0,4],[101,-10,4,4],[96,-18,4,2]].map(([x,...a])=>[s*x,...a]),{finish:62},8,22)
    stroke(0xe5a595,[[98,-42,8,3],[108,-35,8,3],[108,-25,8,3],[100,-21,8,2]].map(([x,...a])=>[s*x,...a]))
    // Nostrils curve around the underside of the alae.
    surface(0x682f2b,18,5,(u,v)=>{
      const x=s*(5+11*u),y=-28+1.55*sin(PI*u)+(v-.5)*5.23*sin(PI*u)**.6
      return [x,y,face(x,y)+1.23]
    },{flip})
    const lid=(u,v)=>{
      const x=s*(17+48*u),q=sin(PI*u)**.75
      const y=.4+5.7*u+q*(-5+v*(s>0?12.3:10.9))
      return [x,y,face(x,y)+1+q*(2.6+2.2*sin(PI*v))]
    }
    const eye={flip,eye:true,finish:35}
    // Fold the eyelid back into the socket, retaining thickness in profile.
    for(const top of [0,1])surface(p.skin,21,3,(u,v)=>{
      const [x,y,z]=lid(u,top)
      const dy=(top?6.4:-4.1)*sin(PI*u)*v
      const shadow=top?0x692044:0x99506c
      return [x,y+dy,z+(face(x,y+dy)-z)*v+1.1*sin(PI*v),blend(rgb(shadow),complexion(x,y+dy),v)]
    },{flip:top?flip:!flip,eye:true,finish:62})
    surface(0xffe6de,28,8,(u,v)=>[...lid(u,v),blend(rgb(0xffeaea),rgb(0x8e5c78),v*v*.7)],eye)
    surface(0xc32caa,23,12,(u,v)=>{
      const [x,y,z]=lid(.48+(u-.5)*.37*sqrt(1-.59*v*v),v)
      const d=Math.hypot(abs(x)-40,y-.5)
      const ray=Math.atan2(y-.5,x-s*40)
      const streak=.5+.28*sin(23*ray+d*.3)+.22*cos(38*ray-d*.45)
      let c=blend(rgb(0xff70ce),rgb(0x881772),.23*v+.55*streak)
      c=blend(c,rgb(0x2e092f),Math.max((d-6.9)/1.15,(4.35-d)*1.8))
      return [x,y,z+.97+.86*bell(d/6),c]
    },{...eye,gaze:.0022})
    for(const [x,y,size] of [[37,4,1.68],[44,1,.82]]){
      oval(0xfff4ff,s*x,y,face(x,y)+7.45,size,size,.75,{eye:true,finish:35,gaze:.0022})
    }
    for(const top of [0,1])surface(0x1e0b21,32,3,(u,v)=>{
      const [x,y,z]=lid(u,top)
      return [x,y+(v-.25)*(top?1.2+4*u+sin(PI*u)*2.3:-1.8),z+.9+v*.8]
    },{eye:true,flip:top?flip:!flip})
    for(let i=0;i<6;i++){
      const [x,y,z]=lid(.63+i*.072,1)
      stroke(0x1b0b1f,[[x,y+1,z+1,1.5],[x+s*(3+i),y+4,z+3,1.2],[x+s*(7+1.5*i),y+9-i*.55,z+6,.06]],{eye:true},5,7)
    }
    surface(0x522343,26,2,(u,v)=>{
      const x=s*(19+44*u),y=9+6*u+(9+v*1.4)*sin(PI*u)
      return [x,y,face(x,y)+.8]
    },{flip})
    surface(0x142348,32,5,(u,v)=>{
      const x=s*(9+65*u+1.7*v*(1-u)),y=20+(s>0?5:0)+
        spline([[0,0],[.15,4],[.53,14.4],[.64,15],[.81,11],[1,-.6]],u)[1]+
        (v-.5)*spline([[0,10],[.06,12],[.28,11],[.64,5],[1,.1]],u)[1]
      return [x,y,face(x,y)+1.2+sin(PI*v),blend(rgb(0x12162c),rgb(0x355881),v*(.75+.23*cos(48*u-2*v)))]
    },{flip})
    for(let i=0;i<4;i++){
      const x=s*(9+2.5*i),y=17+(s>0?5:0)+1.3*i
      stroke(0x202b44,[[x,y,face(x,y)+1,.7],[x+s,y+6,face(x+s,y+6)+2,.58],[x+s*(2+i),y+11,face(x+s*(2+i),y+11)+1,.04]],{},4,7)
    }
    for(let i=0;i<13;i++){
      const x=s*(47+((i*13)%32)),y=-9-(i*9)%13+.15*(abs(x)-58)
      oval(0xae716a,x,y,face(x,y)+.15,.79+i%3*.25,.82,.69)
    }
  }
  smile(surface)
  coiffure(r,p,surface,stroke)
}
function smile(surface){
  function mouth(x){
    const t=abs(x)/49,q=1-t*t
    const smirk=4.6*(x/49)**3+1.3*sin(x*.052)
    const top=-49-10*t*t+11*t**6+smirk,bottom=top-(16.7+x*.027)*q
    return [top,bottom,face(x,-56)+1+q*2]
  }
  surface(0x30101c,50,5,(u,v)=>{
    const x=98*u-49,[a,b,z]=mouth(x)
    return [x,b+(a-b)*v,z,blend(rgb(0x742039),rgb(0x230b17),v*1.6)]
  })
  for(const s of [-1,1])for(const [l,h] of [[0,10],[10,19],[19,26],[26,31]]){
    surface(0xffecd1,6,4,(u,v)=>{
      const x=s*(l+(h-l)*u),[a,,z]=mouth(x)
      const y=a-2.2-(1-v)*(9.9-5.2*(x/32)**2-1.62*(2*u-1)**6+.65*sin(x/6))
      return [x,y,z+.6+1.8*sin(PI*u),blend(rgb(0xfff0dc),rgb(0x95564a),.7*v*v+.36*(2*u-1)**4)]
    },{flip:s<0})
  }
  for(const upper of [true,false])surface(0x89234c,43,7,(u,v)=>{
    const x=98*u-49,t=x/49,q=(1-t*t)**.95,[a,b,z]=mouth(x)
    const y=upper?a+v*q*(8-2*bell(x/4)):b-v*q*10.5
    let c=blend(rgb(0x461029),rgb(upper?0x8b1c43:0xb83875),q*sin(PI*v*.83))
    if(!upper)c=blend(c,rgb(0xffbccc),.65*bell((x+7)/9,(v-.48)/.13))
    return [x,y,z*(1-v)+face(x,y)*v+.8+q*(2+4*sin(PI*v)),c]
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
    surface(p.hair,fine?4:back?6:10,fine?14:back?10:21,(u,v)=>{
      const pt=ring(u,v),a=2*PI*u
      const rootShadow=.43+.57*clamp(v*5)
      const h=.46+.23*sin(a*3+v*2)+.17*cos(8*a)+.19*sin(11*a)-.23*bell(v/.18)
      const c=blend(rgb(0x0d1e41),rgb(0x225db4),shade*h*rootShadow)
      return [...pt,blend(c,rgb(0x61caff),shade*(.23+.79*bell((v-.4)/.23))*pow(clamp(h),3))]
    },{...opts,parent})
  }
  for(let i=0;i<6;i++){
    lock([[-4,61+i*3,78-i*6,.26],[43+i*2,100+i*4,75-i*9,1],[86+4*cos(i),57+i*6,53-i*12,.95],[101,15,23-i*14,.6],[89,-35,-43-i*6,.04]],21,16,1.1)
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
  lock([[8,64,80,.23],[-36,151,89,.98],[-88,125,93,1],[-109,33,98,.68],[-79,-34,101,.02]],16,13,1.1)
  lock([[0,69,79,.18],[-43,163,72,.84],[-107,106,69,1.18],[-129,8,66,.87],[-127,-86,62,.88],[-176,-201,74,.02]],19,15,1.13,r.hair)
  lock([[-26,142,63,.03],[-94,117,67,.85],[-179,79,77,.83],[-226,18,59,.29],[-200,-29,52,.01]],11,9,1.4,r.hair)
  lock([[-65,137,60,.03],[-146,85,76,1],[-184,9,60,.62],[-163,-80,52,.02]],13,10,1.17,r.hair)
  lock([[-49,134,64,.23],[-125,67,62,1],[-153,-24,58,1],[-152,-121,65,.81],[-180,-202,61,.01]],21,16,1.28,r.hair)
  lock([[-65,125,62,.17],[-140,50,69,.97],[-165,-39,72,.75],[-150,-116,79,.53],[-166,-193,81,.01]],12,9,1.4,r.hair)
  for(let i=0;i<5;i++){
    stroke(i%2?0x3899fa:0x7cd7ff,[[-81,100,72,.3],[-143-i*4,48-i*5,76,.72],[-161-i*5,-19-i*7,80,.91],[-148-i*5,-129,82,.64],[-161-i*8,-191+i*5,79,.02]],{...opts,parent:r.hair},4,40)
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

  for(let i=0;i<6;i++){
    const f=i/5
    stroke(i%2?0x348fdc:0x66caff,[[0,68,83,.2],[-36,144+31*f,92-f*11,.56],[-94-f*22,117-f*15,104,.73],[-116-f*7,40-f*35,107,.61],[-91-f*72,-16-f*143,101-f*30,.02]],{...opts,parent:r.hair},4,32)
    stroke(i%2?0x3a91e0:0x2856a9,[[6,76,83,.15],[37,99+27*f,95-i*2,.64],[90+f*11,61+18*f,72-f*19,.56],[109+6*f,19,27,.02]],opts,4,24)
  }
}
