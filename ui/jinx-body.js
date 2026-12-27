import {Vector3} from 'three'
import {box,group,poly} from './mini.js'
import {ball,tube,rivet} from './jinx-detail.js'
import {patchUV} from './jinx-surface.js'

const {sin,cos,PI,abs,exp,asin}=Math
const tau=PI*2,black=0x201923,leather=0x312630,trim=0x59414a,rose=0xcf5393
const brass=0xd7a05d,bright=0xffda94
const bump=t=>exp(-t*t)

// Continuous sections let the stitching, ink and hardware follow the same
// curved surface as the garment or arm underneath.
function profile(rows){
  return y=>{
    let j=1
    while(j<rows.length-1 && rows[j][0]<y)j++
    const a=rows[Math.max(0,j-2)],b=rows[j-1],c=rows[j],d=rows[Math.min(rows.length-1,j+1)]
    const h=c[0]-b[0],t=(y-b[0])/h
    return b.slice(1).map((v,k)=>{
      const m=(c[k+1]-a[k+1])*h/(c[0]-a[0]),n=(d[k+1]-v)*h/(d[0]-b[0])
      return v+t*t*(3-2*t)*(c[k+1]-v)+t*(1-t)*((1-t)*m-t*n)
    })
  }
}
function grid(node,color,n,m,fn,wrap=false,flip=false){
  const points=[],faces=[],stride=wrap?n:n+1
  for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
    const a=points.length,b=a+1-(i===stride-1?stride:0)
    points.push(fn(i/n,j/m))
    if(i<n && j<m)faces.push(flip?[a,a+stride,b+stride,b]:[a,b,b+stride,a+stride])
  }
  const mesh=poly(node,color,points,faces,true)
  patchUV(mesh.geometry,stride)
  if([black,leather,trim,0x251e28].includes(color))mesh.userData.finish=94
  return mesh
}
// Hand-painted occlusion at the edges of tight clothing.
function tint(mesh,shade){
  const {geometry:g}=mesh,c=mesh.material.color.clone().convertLinearToSRGB()
  const pos=g.attributes.position,colors=pos.clone()
  for(let i=0;i<pos.count;i++){
    const t=shade(pos.getX(i),pos.getY(i),pos.getZ(i),i)
    colors.setXYZ(i,c.r*(1-.15*t),c.g*(1-.32*t),c.b*(1-.25*t))
  }
  g.setAttribute('tint',colors)
}

function band(node,color,surf,low,high,d,n=16,roll=.002){
  const steps=[[0,-d-.001],[0,-roll],[.05,0],[.27,roll*.3],[.72,roll*.3],[.95,0],[1,-roll],[1,-d-.001]]
  grid(node,color,n,7,(u,v)=>{
    const [t,offset]=steps[Math.round(v*7)]
    return surf(u*tau,low+(high-low)*t,d+offset)
  },true)
}
function edge(node,col,surf,y,d,r=.0016,n=18){
  tube(node,col,Array.from({length:n+1},(_,i)=>surf(tau*i/n,y,d)),r,5)
}
function buckle(node,w,h,k){
  for(const s of [-1,1]){
    box(node,brass,s*w/2,0,0,k,h+k,k).userData.finish=188
    box(node,brass,0,s*h/2,0,w,k,k).userData.finish=188
  }
  box(node,bright,-w*.24,0,k*.51,w*.62,k*.58,k*.61)
}
// Place the seam on the inside of the limb. Duplicate the seam vertices
// so filtering never interpolates the ink across the entire skin atlas.
function tattooSkin(node,color,n,m,low,high,surface,region){
  const layer=grid(node,color,n,m,(u,v)=>surface(tau*(u-.5),low+(high-low)*v))
  const geo=layer.geometry
  geo.userData.inkRegion=region
  const normals=geo.attributes.normal
  for(let j=0;j<=m;j++){
    const a=j*(n+1),b=a+n
    const x=normals.getX(a)+normals.getX(b),y=normals.getY(a)+normals.getY(b),z=normals.getZ(a)+normals.getZ(b)
    const len=Math.hypot(x,y,z)||1
    for(const i of [a,b])normals.setXYZ(i,x/len,y/len,z/len)
  }
  return layer
}

function bodice(node,skin){
  const shape=profile([
    [-.03,.156,.114,0],[.04,.158,.112,0],[.08,.15,.108,0],[.13,.131,.097,-.001],
    [.18,.115,.092,-.003],[.22,.116,.094,-.004],[.27,.128,.102,-.004],
    [.32,.144,.107,-.002],[.36,.15,.114,.002],[.41,.156,.119,.005],
    [.46,.159,.112,.002],[.51,.171,.1,0],[.55,.202,.091,-.004],
    [.575,.198,.082,-.006],[.597,.165,.073,-.008],[.614,.107,.066,-.009],
    [.635,.073,.061,-.01],[.66,.061,.058,-.004],[.708,.055,.055,.002],
    [.737,.058,.056,.009],[.76,.066,.064,.014],[.807,.069,.067,.011]
  ])
  function torso(a,y,d=0){
    const [w,r,z]=shape(y),s=sin(a),c=cos(a),x=s*w
    const front=.035*bump((abs(x)-.061)/.057)*bump((y-.425)/.064)
      +.005*bump((abs(x)-.04)/.035)*bump((y-.217)/.111)
      -.005*bump(x/.009)*bump((y-.143)/.014)
      +.004*bump((y-.563-.145*abs(x))/.012)*bump((abs(x)-.09)/.077)
    const tendon=.0051*bump((y-.682)/.095)*bump((abs(x)-.030-(y-.65)*.22)/.013)
    const back=.009*bump((abs(x)-.082)/.053)*bump((y-.523)/.076)
      -.004*bump(x/.011)*bump((y-.504)/.13)
    return [(w+d)*s,y,z+(r+d)*c+(front+tendon)*Math.max(c,0)+back*Math.min(c,0)]
  }
  const body=tattooSkin(node,skin,36,58,-.03,.807,torso,[.34,.65])
  tint(body,(x,y,z)=>.44*bump((y-.285)/.037)+.41*bump((y-.64)/.015)
    +.38*bump((y-.711)/.014)+1.14*bump((y-.75)/.033)+.3*bump((y-.076)/.023)
    +.28*bump((y-.708)/.084)*bump((abs(x)-.023-(y-.65)*.19)/.012)
    +.19*bump((y-.545)/.036)*bump((abs(x)-.12)/.052)
    +.13*bump((y-.21)/.08)*bump(x/.015)*Math.max(z,0)*10)
  // Warm reflected light under the chin fades into the choker shadow.
  const {position,tint:paint}=body.geometry.attributes
  for(let i=0;i<position.count;i++){
    const y=position.getY(i),x=position.getX(i)
    const shadow=bump((y-.746)/.041)
    const relief=shadow*bump((x+.022-(y-.714)*.22)/.011)
    paint.setXYZ(i,paint.getX(i)*(1-.135*shadow+.055*relief),
      paint.getY(i)*(1+.078*relief),paint.getZ(i)*(1-.195*shadow+.046*relief))
  }
  ball(node,0xc58d88,0,.143,.089,.0035,.008,.0026).userData.finish=62
  for(const [a,b] of [[.643,.657],[.665,.702]]){
    band(node,black,torso,a,b,.005)
    for(const y of [a,b])edge(node,trim,torso,y,.004,.00135)
  }
  for(const s of [-1,1]){
    ball(node,brass,s*.051,.649,.033,.005)
    // Shoulder strap returns over the trapezius to the back panel.
    const path=[[.49,.112,.111],[.512,.111,.099],[.541,.108,.081],
      [.561,.105,.074],[.595,.098,.058],[.619,.094,.033],[.626,.093,-.009],
      [.617,.094,-.05],[.594,.102,-.075],[.556,.113,-.09],[.5,.123,-.085],[.43,.13,-.079]]
    const strap=profile(path.map((p,i)=>[i,...p]))
    function ribbon(u,v,d=0){
      const t=v*(path.length-1),[y,x,z]=strap(t)
      const [y0,,z0]=strap(t-.01),[y1,,z1]=strap(t+.01),angle=Math.atan2(z1-z0,y1-y0)
      const spread=(u-.5)*.039
      const lateral=s*(x+spread)
      if(t<=4.01 || t>=7.99){
        const depth=.005+d+.007*Math.max(0,Math.min(1,(.58-y)*35))
        const a=asin(lateral/(shape(y)[0]+depth))
        return torso(t<=4.01?a:PI-a,y,depth)
      }
      return [lateral,y-sin(angle)*(d-.38*spread),z+cos(angle)*(d-.46*spread)]
    }
    grid(node,black,5,44,ribbon,false,s<0)
    for(const v of [0,1]){
      tube(node,trim,Array.from({length:7},(_,j)=>ribbon(j/6,v)),.0022)
    }
    for(const u of [0,1])tube(node,trim,Array.from({length:18},(_,i)=>ribbon(u,i/17)),.0022)
    ball(node,brass,...ribbon(.5,.037,.003),.005)
    ball(node,brass,...ribbon(.5,.967,.003),.005)
    const fastener=group(node,...ribbon(.5,.241,.006))
    fastener.rotation.set(-.36,s*.442,s*.17)
    buckle(fastener,.042,.046,.0053)
    rivet(fastener,0,-.035,-.008,.004)
  }
  function hem(a){
    const front=Math.max(0,cos(a))
    return .412+.13*front**1.65+.053*bump((cos(a)-.797)/.18)+.07*Math.max(0,-cos(a))
  }
  const panel=grid(node,0x251e28,40,15,(u,t)=>{
    const a=tau*u
    return torso(a,.289+(hem(a)-.289)*t,.006+.002*sin(t*PI)+.0031*bump((t-.51+.09*sin(4*a))/.09)*sin(5*a+6*t))
  },true)
  tint(panel,(x,y,z)=>.97*bump((y-.359)/.028)+.63*bump((abs(x)-.123)/.019)*Math.max(z,0)*10)
  tube(node,trim,Array.from({length:65},(_,i)=>torso(tau*i/64,hem(tau*i/64),.006)),.0028)
  for(const s of [-1,1]){
    tube(node,0x473441,Array.from({length:10},(_,j)=>torso(s*(1.03-.35*j/9),.345+.133*j/9,.008)),.002)
    ball(node,brass,...torso(s*.41,hem(.41)-.018,.008),.0055)
    const tape=grid(node,rose,4,18,(u,t)=>{
      const edge=(2*u-1)**2
      const v=.5+(t-.5)*(1-.066*edge)
      const a=s*(v-.5)*.925+(u-.5)*.066
      const lift=sin(PI*t)
      const d=.009+(.0052+s*.00175)*Math.pow(lift,.49)+.0011*(1-edge)
      return torso(a,.411+.076*v-(u-.5)*s*.017,d)
    })
    tint(tape,(_,y,z,i)=>.33*bump((y-.449)/.012)*(1-s)+(i%5===0||i%5===4 ? .35 : 0))
  }
  band(node,leather,torso,.284,.355,.015,27,.004)
  for(const y of [.287,.351])edge(node,trim,torso,y,.014,.0027,27)
  // Saddle stitches are short spans running along both edges of the leather.
  for(const y of [.296,.342])for(let i=0;i<54;i++){
    const start=tau*i/54
    const strip=[torso(start,y,.0162),torso(start+.063,y,.0162)]
    const [a,b]=strip
    const stitch=grid(node,0x976b62,2,1,(u,v)=>[
      a[0]+u*(b[0]-a[0]),y+.0024*v,a[2]+u*(b[2]-a[2])])
    stitch.userData.finish=0
  }
  const clasp=group(node,...torso(-.58,.32,.022))
  clasp.rotation.set(.12,-.47,.052)
  buckle(clasp,.078,.066,.009)
  for(const a of [-1.33,-1.15,.03,.24,.45,.66,.87]){
    const g=group(node,...torso(a,.319,.016))
    g.rotation.y=a*.86
    ball(g,0x8a6250,0,0,0,.006,.006,.0028)
    ball(g,black,0,0,.002,.0039,.0039,.0019)
  }
  for(const a of [-1.02,.98,2.85]){
    grid(node,0x422e35,4,6,(u,t)=>torso(a+.132*(u-.5),.282+.077*t,.018+.003*sin(t*PI)))
  }
}

function arm(r,i,skin){
  const s=i?1:-1,node=r.arms[i],elbow=r.elbows[i],end=elbow.position.y
  const shape=profile([
    [-.59,.031,.034,0],[-.55,.03,.034,0],[-.498,.031,.035,.001],
    [-.445,.037,.042,.002],[-.39,.045,.051,.004],[-.353,.047,.053,.003],
    [-.319,.042,.045,-.002],[end,.04,.043,-.006],[-.27,.037,.044,-.004],
    [-.227,.041,.049,.001],[-.174,.046,.055,.003],[-.12,.047,.056,0],
    [-.076,.051,.059,0],[-.035,.063,.068,-.002],[.002,.069,.071,-.003],
    [.028,.061,.064,-.003],[.046,.045,.052,-.003],[.058,.025,.03,-.003],[.063,.002,.002,-.003]
  ])
  function surface(a,y,d=0){
    const [w,l,z]=shape(y)
    const rotation=.21*s*bump((y+.385)/.116)
    const ridge=.0032*bump((y+.372)/.093)*sin(2*a+rotation)
      +.0023*bump((y+.168)/.068)*cos(3*a+.66)
    return [(w+d+ridge)*sin(a)-.014*s*bump((y-.037)/.064),y,z+(l+d+ridge)*cos(a)]
  }
  const limb=i?grid(node,skin,16,31,(u,t)=>surface(u*tau,.063-.561*(1-t)**1.38),true)
    :tattooSkin(node,skin,20,43,-.59,.063,surface,[.01,.32])
  tint(limb,(x,y)=>.32*bump((y-end)/.036)+.24*bump((y+.413)/.024)
    +.37*bump((s*x+.043)/.037)*bump((y+.063)/.085))
  function fore(a,y,d){
    const [x,,z]=surface(a,end+y,d)
    return [x,y,z]
  }
  // The primary wrist pivot is at the centre of the handle. Stop the
  // sleeve behind it and round off the lining inside both glove openings.
  const cuff=i?-.207:-.29
  grid(elbow,black,20,4,(u,v)=>{
    const [x,y,z]=fore(u*tau,cuff,i ? .007 : .004)
    return [x*cos(v*PI/2),y-.012*sin(v*PI/2),z*cos(v*PI/2)]
  },true,true)
  if(!i){
    band(elbow,leather,fore,-.294,-.122,.006)
    band(elbow,black,fore,-.152,-.118,.009)
    for(const a of [-.79,1.95])tube(elbow,trim,Array.from({length:8},(_,j)=>fore(a,-.263+j*.02,.007)),.0019)
    band(elbow,black,fore,-.29,-.231,.028,20,.013)
    for(const y of [-.288,-.233])edge(elbow,trim,fore,y,.019,.003)
    for(let j=0;j<7;j++){
      const a=j*tau/7,g=group(elbow,...fore(a,-.26,.032))
      g.rotation.y=a
      box(g,0x986e49,0,0,0,.022,.022,.006).rotation.z=.785
      ball(g,brass,0,0,.005,.009,.009,.004)
    }
  }else{
    band(node,black,surface,-.249,-.203,.006)
    grid(node,0x673049,18,12,(u,t)=>surface(u*tau,-.369+.127*t,.005+.001*sin(PI*t*7)),true)
    band(node,0x913661,surface,-.281,-.247,.007)
    edge(node,rose,surface,-.252,.005)
    band(elbow,0x852655,fore,-.188,-.039,.008)
    for(let j=0;j<8;j++){
      grid(elbow,j%2?0x9e336a:0x6c2048,2,6,(u,t)=>fore((j+u*.49)*tau/8+.18*t,-.184+.141*t,.009))
    }
    for(const y of [-.185,-.063]){
      band(elbow,0xb54a80,fore,y,y+.02,.012)
      edge(elbow,0x5d203d,fore,y,.011,.002)
    }
    band(elbow,black,fore,cuff,-.176,.009)
    band(elbow,leather,fore,-.197,-.181,.013)
  }
}

// Finger paths are expressed in millimetres. Hold the cross-sections in the
// plane of flexion so that the nail and glove edge rotate with the phalanges.
function digit(node,skin,path,r,axis,edge){
  const curve=profile(path.map((point,i)=>[i,...point]))
  const tip=path.length-1
  const section=t=>{
    const k=Math.min(tip,t),p=new Vector3(...curve(k))
    const along=new Vector3(...curve(k+.01)).sub(new Vector3(...curve(k-.01))).normalize()
    const back=new Vector3().crossVectors(axis,along).normalize()
    const side=new Vector3().crossVectors(along,back)
    const size=r*(1-.159*k/tip+.108*bump((k-2.95)/.43)+.068*bump((k-4.85)/.36)
      -.045*bump((k-3.53)/.23)-.03*bump((k-5.29)/.15))
    if(t>tip)p.addScaledVector(along,size*sin((t-tip)*PI/2))
    const radius=size*(t>tip?cos((t-tip)*PI/2):1)
    return (angle,d=0)=>p.clone().addScaledVector(side,sin(angle)*(.91*radius+d))
      .addScaledVector(back,cos(angle)*(radius+d)).toArray()
  }
  function strip(color,rows){
    const rings=rows.map(([t,d])=>[section(t),d])
    return grid(node,color,10,rings.length-1,(u,v)=>{
      const [ring,d]=rings[Math.round(v*(rings.length-1))]
      return ring(tau*u,d)
    },true)
  }
  // A slight warm flush at each joint and a rolled leather edge. Start the
  // skin underneath that edge, keeping it fully covered over the knuckle.
  const rows=[edge-.24,edge,(edge+2.7)*.5,2.7,2.98,3.1,3.15,3.21,3.53,3.89,4.35,4.85,
    4.95,5,5.06,5.29,5.59,tip,tip+.35,tip+.68,tip+1].map(t=>[t,0])
  const skinMesh=strip(skin,rows)
  tint(skinMesh,(_,y,z,i)=>{
    const t=rows[Math.floor(i/10)][0]
    const crease=(t===3.15||t===5) ? .64*Math.max(0,cos(i*tau/10))**2 : 0
    return crease+.5*bump((t-3)/.46)+.39*bump((t-4.8)/.38)
      +.43*bump((t-tip-.4)/.75)+.55*bump((t-edge)/.18)
  })
  strip(black,[[0,1],[.5,1.3],[1,1.9],[1.4,1.6],[(1.4+edge-.1)*.5,1.4],[edge-.1,1]])
  strip(trim,[[edge-.16,1],[edge-.11,1.6],[edge,1.4],[edge+.04,-.6]])
  // Domed polish follows the actual dorsal surface, including the rounded
  // fingertip. Narrow both shoulders as they meet the cuticle.
  const nail=grid(node,0x903f62,6,6,(u,v)=>{
    const w=2*u-1
    const t=tip-.55+.96*v+.14*w*w*(1-2*v)
    return section(t)(w*(.52+.16*sin(PI*v)),.51+.32*(1-w*w)*sin(PI*v))
  })
  tint(nail,(_,y,z,i)=>.55*bump((i%7-3)/3)*bump(Math.floor(i/7)/1.2))
  nail.userData.finish=35
}

function hand(node,grip,skin){
  node.scale.setScalar(.001)
  if(grip){
    // Form a crescent around the handle. The wrist leans back under the
    // thumb, while the knuckle line rises towards the index finger.
    const cover=profile([[-44,37,37,-.47],[-40,29.8,49,-.46],[-33,29.5,55,-.41],
      [-19,29.5,58,-.42],[4,29.5,57,-.34],[26,29.5,55,-.29],[38,30,52,-.25],[45,37,37,-.24]])
    function palm(u,y,d=0){
      const [inner,outer,tilt]=cover(y),a=tau*u
      const angle=tilt+1.09*sin(a)*Math.min(1,(outer-inner)/14)
      const radius=(outer+inner)/2+((outer-inner)/2+d)*cos(a)
      return [radius*cos(angle),y,radius*sin(angle)]
    }
    grid(node,black,20,15,(u,v)=>palm(u,-44+89*v),true,true)
    // Sloped heel meets the cuff behind the grip without sending the
    // forearm down through the cylinder.
    const heel=profile([[-78,0,0,0,-20],[-69,29,26,0,-20],[-60,34,30,1,-18],
      [-48,35,31,5,-13],[-38,30,27,8,-8],[-35,0,0,10,-4]])
    grid(node,black,20,10,(u,v)=>{
      const z=-35-43*v,[w,h,x,y]=heel(z)
      return [x+w*sin(tau*u),y+h*cos(tau*u),z]
    },true)
    for(const side of [-1,1]){
      const seam=Array.from({length:7},(_,j)=>{
        const z=-64+4*j,[w,h,x,y]=heel(z),a=.5-.081*j
        return [x+side*(w+.34)*cos(a),y-h*sin(a),z]
      })
      tube(node,trim,seam,.93)
    }
    // Pair the finger seams with a curved return over the wrist.
    for(const y of [-31,-10,12,33]){
      tube(node,trim,Array.from({length:7},(_,i)=>palm(-.137+i*.047,y-3+i,.55)),1.06)
    }
    tube(node,trim,Array.from({length:12},(_,i)=>palm(-.137,-34+i*5.8,.6)),1.22)
    for(let i=0;i<4;i++){
      const y=[33,10.7,-10.5,-30.2][i],r=[11.1,11.3,10.5,9.5][i]
      const curl=[.015,.129,.078,-.104][i],slope=[3,1,-1,-2][i]
      const path=[-.17,.36,.85,1.33,1.87,2.32,2.77].map((a,j)=>{
        a+=curl*j/6
        const radius=[43.5,43,41,39.9,39.1,39,38.65][j]-.55*i
        return [radius*cos(a),y+slope*sin(j*.63)-.48*j,radius*sin(a)]
      })
      digit(node,skin,path,r,new Vector3(0,1,0),1.89-.062*i)
    }
    digit(node,skin,[[28,1,-39],[15,7,-45],[0,12,-44],[-15,19,-40],
      [-29,23,-31],[-37,21,-21],[-39,13,-10]],12.5,new Vector3(0,-1,0),2.45)
  }else{
    const palm=profile([[-98,0,0,-2],[-94,13,35,-3],[-91,17,38,-3],[-78,21,39,-4],
      [-58,24,39,-4],[-26,30,38,0],[3,32,36,0],[17,24,27,0],[23,0,0,0]])
    function back(a,y,d=0){
      const [w,l,x]=palm(y)
      return [x+(w+d)*sin(a),y,(l+d)*cos(a)-6*bump((y+84)/37)]
    }
    grid(node,black,20,21,(u,v)=>back(tau*u,-98+121*v),true)
    // The foregrip hinge overhangs the index finger. Stagger the four
    // pads along the usable grip and account for the curl at full draw.
    for(let i=0;i<4;i++){
      const z=[21.5,3.1,-15,-32][i],r=[9.7,9.9,9.5,8.7][i]
      const length=[.5,1.75,1,.7][i],curl=[0,2,-1.5,-8][i]
      const path=[[-4,-63,z*.91],[-3,-89,z],[-.6,-110,z],[8-i,-129,z],
        [14-i*1.3,-150,z],[23-i*1.7,-165-length,z],[38+curl,-175-length,z+[1.7,0,-.5,-1.7][i]]]
      digit(node,skin,path,r,new Vector3(0,0,-1),1.92-.055*i)
      tube(node,trim,Array.from({length:8},(_,j)=>back(-PI/2+(z+5)*(.013+.0017*j),-28-j*8,.55)),1)
    }
    digit(node,skin,[[9,-29,14],[19,-46,16],[32,-60,16],[46,-69,16],
      [56,-78,15],[62,-90,14],[65,-104,12]],11.4,new Vector3(0,0,1),2.52)
    band(node,leather,back,-33,-12,4,20,1.5)
    buckle(group(node,0,-22,43),24,17,4)
  }
}

export function jinxBody(r,p){
  const torso=group(r.body)
  torso.scale.y=.945
  bodice(torso,p.skin)
  // Loose end of the rear harness rotates on the mantle joint.
  const tail=group(r.back,-.056,-.062,.014)
  tail.rotation.z=-.43
  grid(tail,leather,4,9,(u,v)=>[(u-.5)*.036,-v*.262,-.012-.046*v+.01*sin(v*5)])
  rivet(tail,0,-.036,-.021,.006)
  for(const i of [0,1]){
    arm(r,i,p.skin)
    const palm=r.hands[i]
    const handMesh=group(palm)
    if(i===0)handMesh.position.copy(palm.position).negate()
    hand(handMesh,i===1,p.skin)
  }
}
