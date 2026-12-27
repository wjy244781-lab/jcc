import {Float32BufferAttribute} from 'three'
import {box,group,poly} from './mini.js'
import {rod,loft,tube} from './jinx-detail.js'
import {patchUV} from './jinx-surface.js'

const {PI,sin,cos,abs,sign,pow}=Math
const brass=0xd59a60,bronze=0x996844,edge=0x966955,hide=0x382833,black=0x241d28
const tau=2*PI
function local(bone){
  const g=group(bone)
  g.scale.setScalar(.001)
  return g
}
function metal(o){
  o.userData.finish=188
  return o
}
// Cross-sections are in millimetres, bottom to top. Allow the height of
// each section to vary with azimuth so folds run across the grain.
function surface(g,color,rows,point,n=32){
  const vertices=[],faces=[],tints=[]
  for(let j=0;j<rows.length;j++)for(let k=0;k<n;k++){
    const [x,y,z,tint]=point(rows[j],tau*k/n,k)
    vertices.push([x,y,z])
    if(tint)tints.push(...tint)
    const a=j*n+k,b=j*n+(k+1)%n
    if(j)faces.push([a-n,b-n,b,a])
  }
  const o=poly(g,color,vertices,faces,true)
  patchUV(o.geometry,n)
  o.userData.finish=rows.length&&color!==0xffffff?94:0
  if(tints.length)o.geometry.setAttribute('tint',new Float32BufferAttribute(tints,3))
  return o
}
function denim(g,rows,pairs=6,phase=0,side=0){
  const hip=[]
  const cloth=surface(g,0xffffff,rows,([y,x,z,dx=0,dz=0,bias=0,wrinkle=2,shade=1],_,k)=>{
    const i=k%4
    const a=(Math.floor(k/4)+[.012,.488,.512,.988][i])*PI/pairs+phase
    const b=a+.065*sin(y*.018+a)+.03*cos(y*.027-2*a)
    const ripple=sin(3*a+.02*y)+.54*sin(5*a-.017*y)
    const fold=side&&y<-385&&y>-600?Math.max(0,cos(3*b+y*.035))**4:0
    const w=wrinkle*(ripple-1.12*fold)
    const tuck=side<0?Math.max(0,1-abs(y+560)/86):0
    const gain=(shade+.027*ripple-.075*fold)*(i===0||i===3?.92:1)/255
    const tint=(Math.floor(k/4)%2?[101,44,77]:[172,77,125]).map(v=>v*gain)
    let X=dx+(x+w)*sin(b),Y=y+bias*sin(a+.41)+wrinkle*cos(3*a-y*.023),Z=dz+(z+w)*cos(b)
    if(tuck){
      // The compression ridges gather towards the inside of the knee.
      Y+=tuck*(23*sin(a)-10*cos(2*a+.3))
      X-=tuck*5*cos(2*a)
    }
    if(side){
      // Each trouser leg opens into half of the waistband. Pin the inner
      // seam to the pelvis but let the outside follow the swinging thigh.
      const t=((PI/2-side*b+3*PI)%tau)-PI
      const inner=abs(t)>2*PI/3
      const v=inner?1.5*t-sign(t)*PI/2:.75*t
      const fullness=Math.max(0,Math.min(1,(y+157)/110))
      const blend=fullness*fullness*(3-2*fullness)
      const width=inner?-1.5:(x*2+w)*cos(v)
      X+=(side*(width-97.37)-X)*blend
      Z+=((z+w)*sin(v)-Z)*blend
      Y+=blend*(side*12*cos(v)-bias*sin(a+.41)-wrinkle*cos(3*a-y*.023))
      const outer=Math.max(0,cos(t))
      const travel=Math.max(0,Math.min(1,(y+220)/238))
      hip.push(blend+(travel-blend)*outer)
    }
    return [X,Y,Z,tint]
  },pairs*8)
  if(side)cloth.geometry.setAttribute('hip',new Float32BufferAttribute(hip,1))
}
function band(g,c,y,x,z,h,slope=0,bow=0,depth=7){
  const at=a=>y+slope*sin(a)+bow*cos(2*a)
  const profile=(dy,d,a)=>{
    const h=at(a)+dy
    const taper=x>160?Math.max(0,h)*.31:0
    return [(x+d-taper)*sin(a),h,(z+d-.48*taper)*cos(a)]
  }
  surface(g,c,[[-h/2, -depth],[-h/2, -2],[-h/2+2,0],[h/2-2,0],[h/2,-2],[h/2,-depth],[-h/2,-depth]],
    ([dy,d],a)=>profile(dy,d,a),x>160?26:16)
  for(const dy of [-1,1]){
    const points=Array.from({length:15},(_,i)=>{
      const a=tau*i/14
      return profile(dy*(h/2-4),0,a)
    })
    tube(g,edge,points,1.25,4)
  }
}
function buckle(g,x,y,z,yaw,roll,w,h,c=brass){
  const b=group(g,x,y,z)
  b.rotation.set(0,yaw,roll,'YXZ')
  const d=Math.min(7,w*.145)
  box(b,hide,0,0,-3,w,h,8)
  for(const s of [-1,1]){
    metal(box(b,c,w*s/2,0,1,d,h,8))
    metal(box(b,c,0,h*s/2,1,w+d,d,8))
    if(w>31){
      metal(rod(b,0xf6cd88,[s*w/2,-h/2,5],[s*w/2,h/2,5],.9,.9,5))
      metal(rod(b,bronze,[-w/2,s*h*.24,1],[-w/2,s*h*.4,1],d*.88,d*.88,8))
    }
  }
  rod(b,0x19141b,[0,0,1],[0,0,2],d*.8,d*.8)
  metal(rod(b,bronze,[-w/2,-d,2],[-w/2,d,2],d*.86,d*.86,10))
  metal(box(b,c,-w*.23,0,5,w*.57,d*.73,5))
  return b
}
function tail(g,c,sections){
  const v=[],f=[]
  for(const [x,y,z,w,a] of sections){
    const k=v.length
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])
      v.push([x+s*w*cos(a)+t*3*sin(a),y,z-s*w*sin(a)+t*3*cos(a)])
    if(k)for(let i=0;i<4;i++){
      const j=k+(i+1)%4
      f.push([k+i-4,j-4,j,k+i])
    }
  }
  poly(g,c,v,f)
}
function hip(g){
  tube(g,0x43263d,[[7,32,124],[3,-20,128],[-4,-50,125],[-8,-80,110]],3)
  band(g,hide,17,190,141,51,-4,-7,27)
  buckle(g,-178,21,45,-1.22,.1,31,45,bronze)
  for(const a of [-.69,-.91]){
    const loop=group(g,185*sin(a),17,139*cos(a))
    loop.rotation.set(-.22,a,-.12,'YXZ')
    box(loop,0x46343d,0,0,0,21,60,9)
    metal(rod(loop,bronze,[0,18,4],[0,18,8],4,4))
  }
  band(g,black,1,208,152,56,76,7,28)
  buckle(g,44,26,148,.18,.34,67,53)
  const clasp=buckle(g,-83,-25,142,-.36,.43,55,49)
  metal(box(clasp,bronze,0,0,8,14,29,4))
  metal(box(clasp,brass,0,0,11,15,15,4)).rotation.z=.785
  rod(clasp,hide,[0,0,13],[0,0,15],4,3,6)
  buckle(g,-161,-55,99,-.8,.44,40,43,0xb99887)
  buckle(g,178,14,71,1.05,-.21,41,43,bronze)
  for(const a of [-.06,.56,.72,1.09,1.29,2.25,2.66,3.14,3.62,4.07,4.52,5.05,5.59,6.08]){
    const h=1+76*sin(a)+7*cos(2*a),d=Math.max(0,h)*.31
    const v=group(g,(208-d)*sin(a),h,(152-.48*d)*cos(a))
    v.rotation.y=a
    metal(rod(v,bronze,[0,0,-3],[0,0,3],6,5,10))
    rod(v,black,[0,0,3],[0,0,4],2.8)
  }
  tail(g,hide,[[124,41,123,22,.36],[158,-36,123,23,.74],[209,-97,95,23,.77],[235,-153,64,19,.57],[249,-174,46,2,.4]])
  tail(g,black,[[161,31,91,19,.81],[201,-30,90,20,1.1],[247,-75,51,18,1.7],[278,-106,-12,16,2.2],[283,-135,-18,5,2.5]])
  tail(g,hide,[[-156,-46,111,13,-.74],[-199,-117,93,15,-1],[-211,-171,68,5,-1]])
  buckle(g,158,-30,128,.81,.53,34,25,bronze)
}
function canisters(g){
  band(g,hide,-265,104,109,42,22)
  band(g,black,-307,99,101,28,-13)
  tail(g,hide,[[82,-242,62,13,1.1],[92,-292,47,14,1.2],[96,-341,39,13,1.5],[90,-395,30,3,1.73]])
  buckle(g,92,-271,49,1.13,.09,24,27,bronze)
  const tether=group(g,-20,-202,113)
  tether.rotation.z=-.19
  box(tether,hide,0,0,0,33,85,9)
  buckle(tether,0,15,6,0,.05,31,29,bronze)
  metal(rod(tether,brass,[0,-9,4],[0,-9,9],4,4))
  for(const [i,a] of [-1.08,-.585,-.09].entries()){
    const c=group(g,128*sin(a),-299+i*5,132*cos(a))
    c.rotation.set(.07,a,.135,'YXZ')
    c.scale.set(.998,1.105,.998)
    loft(c,i===2?0xd53690:0x844b98,[[-62,21,21],[-44,22,22],[38,22,22],[59,20,20]],20)
    for(const s of [-1,1]){
      const cap=group(c,0,s*52,0)
      if(s<0)cap.rotation.z=PI
      metal(loft(cap,brass,[[-14,24,24],[-12,27,27],[12,28,28],[16,26,26],[16,21,21],[13,20,20]],20))
      metal(loft(cap,bronze,[[13,18,18],[17,17,17]],16))
      metal(loft(cap,0xffcf87,[[-13,26,26],[-11,28,28],[-8,28,28]],20))
      if(s>0){
        metal(loft(cap,bronze,[[15,12,12],[21,12,12],[24,10,10]],14))
        metal(loft(cap,0xc78256,[[24,10,10],[30,9,9],[36,6,6],[40,1,1]],14))
      }
    }
    loft(c,hide,[[4,22,22],[6,25,25],[18,25,25],[20,22,22]],16)
    metal(rod(c,brass,[0,12,23],[0,12,27],5,4))
    tube(c,0xff9acc,[[-11,-30,19],[-10,-8,20],[-11,0,19]],1.7,5)
    metal(rod(c,0xeabb79,[0,-69,0],[0,-72,0],8,6,10))
    for(const d of [-1,1]){
      tube(c,bronze,[[d*21,-37,8],[d*21,3,8],[d*21,41,8]],1.5,4)
      metal(rod(c,0x895338,[d*13,43,22],[d*14,43,25],2.7,2.1))
    }
    if(i===2){
      const bolt=poly(c,0xff83d0,[[-2,-4,23],[-8,-20,21],[0,-20,23],[-2,-32,23],[9,-16,21],[2,-16,23],[7,-4,22]],[[0,1,2],[0,2,5],[0,5,6],[2,3,4],[2,4,5]])
      bolt.userData.finish=255
    }
  }
}
function trousers(g){
  denim(g,[[-623,55,55,0,0,10],[-629,83,89,1,-9,16,4,.65],[-619,85,94,1,-9,16,4],
    [-599,83,84,4,-4,20,6],[-577,78,78,4,1,21,4,.76],[-570,85,81,4,1,22,4,.89],[-562,98,91,5,1,23,5],
    [-555,104,93,5,2,24,6],[-536,88,82,4,1,23,5],[-521,78,75,1,1,21,4,.79],
    [-505,87,83,-6,1,15,5],[-494,102,92,-8,0,12,5],[-486,107,94,-9,0,8,5],[-477,105,92,-7,0,3,5],[-461,97,86,-4,0,-6,5],[-427,81,86,-3,2,2,3,.86],
    [-411,88,86,-5,1,17,6],[-397,79,77,-3,1,16,4,.83],[-354,89,88,0,1,11,3],
    [-308,92,94],[-254,98,100],[-206,97,107],[-154,100,110],[-132,101,111],[-109,101,113],
    [-88,99,117],[-70,97,121],[-49,95,125],[-23,94,126],[6,91,123],[33,85,117],[49,78,106],[54,72,99]],6,.05,-1)
  canisters(g)
  tail(g,0x562339,[[1,-604,85,14,0],[-8,-637,83,11,.42],[-17,-663,75,1,.71]])
  tail(g,0x863e64,[[-64,-621,48,8,-.79],[-71,-644,44,6,-.82],[-77,-655,43,1,-.98]])
  tube(g,0x592943,[[-53,-620,56],[-62,-643,55],[-64,-661,51]],1.6)
  tube(g,0x522437,[[37,-601,70],[52,-618,58],[61,-641,52]],1.8)
}
function shorts(g){
  denim(g,[[-387,60,63],[-395,80,85,0,0,8,3,.76],[-390,85,88,0,0,8,3],[-384,84,87,0,0,9,4],[-360,78,80,0,0,7],
    [-332,74,81,0,0,5,3,.78],[-315,84,90,0,2,-9,5],[-304,83,89,0,3,-4,3,.92],[-295,89,91,0,3,3,4],[-271,83,88,0,3,7,2,.97],
    [-237,88,97,0,2,8,3],[-214,91,101,0,1,11,2],[-151,98,108],[-132,100,111],[-109,100,113],[-88,99,117],[-70,97,121],
    [-49,95,125],[-23,94,126],[6,91,123],[33,85,117],[49,78,106],[54,72,99]],6,-.19,1)
  band(g,hide,-350,85,89,29,9)
  buckle(g,76,-341,44,1.05,.09,39,30,bronze)
  for(const a of [-.75,-.41,-.07,.27,.61]){
    const stud=group(g,85*sin(a),-350+9*sin(a),89*cos(a))
    stud.rotation.y=a
    metal(rod(stud,bronze,[0,0,-1],[0,0,2],3.4,3,7))
    rod(stud,black,[0,0,2],[0,0,3],1.6)
  }
  tail(g,hide,[[69,-336,56,13,.87],[81,-382,49,11,1.1],[79,-437,41,2,1.5]])
}
// Section centres follow the kneecap, calf and Achilles instead of the
// straight line connecting the joints.
const calf=[
  [-770,42,43,0,-4],[-720,47,53,-1,-11],[-667,52,60,-2,-16],[-633,55,64,-1,-17],
  [-599,58,66,1,-16],[-566,54,60,2,-12],[-537,46,53,1,-4],[-518,45,51,1,0],
  [-497,47,52,0,3],[-482,49,54,-1,6],[-467,50,54,-1,5],[-450,49,55,0,1],
  [-424,54,60,0,-1],[-398,59,65,0,-2],[-361,64,71,0,-2],[-341,66,72,0,-1]]
// The long leg is gathered tight inside the rolled hem.
const coveredCalf=[...calf.slice(0,3),[-644,53,58,-1,-10],[-627,53,54,-1,-6],
  [-599,49,49,0,-2],[-561,45,45,0,0]]
function calfSkin(parent,skin){
  const n=24,pts=[],faces=[],uv=[]
  for(const [y,w,d,x,z] of calf)for(let i=0;i<=n;i++){
    const u=i/n,a=tau*(u-.5),j=pts.length
    pts.push([x+w*sin(a),y,z+d*cos(a)])
    uv.push(u,(y+770)/429)
    if(j>n&&i)faces.push([j-n-2,j-n-1,j,j-1])
  }
  const part=poly(parent,skin,pts,faces,true)
  part.geometry.userData.inkRegion=[.67,.84]
  part.geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  return part
}
function bootShaft(g,s){
  // The turned-down cuff has an oval opening, a split hem and a rolled lip.
  const tilt=s>0?24:15
  surface(g,black,[[-292,70,72],[-293,100,98],[-289,103,102],[-272,99,97],[-242,93,92],
    [-230,93,92],[-224,86,86],[-222,77,76],[-226,68,67],[-238,62,61],[-262,60,60]],
    ([y,x,z],a)=>{
      const w=sin(4*a+.8)
      const slit=Math.max(0,1-abs(a-.53)/.21)*Math.max(0,-y-245)*.64
      return [sin(a)*(x+2*w),y+tilt*sin(a)+7*cos(a)+slit,cos(a)*(z+3*w)-7]
    },24)
  loft(g,0x1b141e,[[-265,68,68,0,-6],[-241,60,63,0,-7]],28)
  const lip=Array.from({length:33},(_,i)=>{
    const a=tau*i/32
    return [88*sin(a),-225+tilt*sin(a)+7*cos(a),88*cos(a)-7]
  })
  tube(g,0x846252,lip,2.6,6)
  for(const a of [-1.5,-.6,1.37,2.52,3.59]){
    const trim=group(g,95*sin(a),-259+tilt*sin(a)+7*cos(a),95*cos(a)-7)
    trim.rotation.set(-.14,a,.17,'YXZ')
    box(trim,hide,0,0,0,10,60,4)
    metal(rod(trim,bronze,[0,17,0],[0,17,5],4.5,4,8))
    metal(rod(trim,bronze,[0,-16,0],[0,-16,5],4.5,4,8))
  }
  for(const a of [-2.09,-1.01,.18,1.9,2.98]){
    const slit=group(g,98*sin(a),-273+tilt*sin(a)+7*cos(a),98*cos(a)-7)
    slit.rotation.set(-.17,a,.18,'YXZ')
    box(slit,0x17131b,0,-6,1,3,26,3)
  }
  const keeper=group(g,49,-251+tilt*.54,75)
  keeper.rotation.set(-.19,.57,.2,'YXZ')
  box(keeper,hide,0,0,0,31,63,11)
  for(const y of [-20,20])metal(rod(keeper,bronze,[0,y,4],[0,y,10],5,4,10))
  loft(g,0x2d202d,[[-510,50,58],[-485,57,64],[-455,58,63],[-435,56,62],[-417,59,62],
    [-395,55,60],[-377,57,61],[-365,55,57],[-339,61,62],[-321,58,65],[-297,67,70],
    [-270,72,73],[-248,62,65]],28)
  if(s>0){
    denim(g,[[-364,54,58],[-351,63,68],[-335,65,68],[-302,69,72],[-270,73,75]],7)
    band(g,hide,-355,67,73,28,7)
  }else band(g,hide,-335,67,73,28,7)
  band(g,hide,-402,63,69,26,-7)
  band(g,black,-445,64,69,22,4)
  for(const a of [-.51,.51]){
    tube(g,0x78554c,[[71*sin(a),-281,70*cos(a)],[61*sin(a),-379,61*cos(a)],[61*sin(a),-466,63*cos(a)]],2.3)
  }
  for(const [y,x,z] of [[s>0?-355:-335,67,73],[-402,63,69],[-445,64,69]]){
    buckle(g,x*s*.74,y,z*.7,s*.79,y===-402?-.12:.1,26,20,bronze)
    for(const d of [-1,1])metal(rod(g,bronze,[d*14,y,0],[d*14,y,z],3.1,3.1,8))
  }
  tail(g,hide,[[s*76,-272,34,10,1.4],[s*81,-307,24,10,1.5],[s*78,-367,17,2,1.69]])
}
function shoe(g,s){
  const curve=(v,p)=>sign(v)*pow(abs(v),p)
  // Squared toe box with a narrower heel and a hollow under the arch.
  const last=([y,x,z,cz,p=.69],a)=>{
    const t=curve(cos(a),p),v=curve(sin(a),p)
    const u=cz+t*z
    const arch=Math.max(0,1-abs(u-52)/40)
    return [x*v*(.91+.09*t)-s*5*t,y+(y<-109?14*arch:0),u]
  }
  const sole=[[-122,1,1,69],[-124,79,142,69],[-124,82,144,69],[-121,85,146,69],[-99,85,146,69],[-96,84,146,69],
    [-95,86,148,69],[-90,86,148,69],[-86,82,144,69],[-86,74,135,69]]
  surface(g,0x28212a,sole,last,21).userData.finish=159
  for(const y of [-98,-88])surface(g,y===-88?0x886656:0x4a3435,[[y,86,149,69],[y+3,86,149,69]],last,24)
  for(const [z,w,d] of [[-60,48,22],[-34,57,20],[-9,58,20],[12,56,17],
    [94,67,17],[116,71,17],[139,73,18],[162,72,18],[183,66,16],[202,43,13]]){
    for(const dir of [-1,1]){
      const tread=box(g,0x201b23,dir*(w*.5+4)-s*(z>60?4:-4),-120,z,w+4,21,d)
      tread.userData.finish=159
      tread.rotation.y=dir*.094
    }
  }
  surface(g,0xffffff,[[-92,81,143,68],[-80,83,141,68],[-61,82,136,67],[-48,80,132,67],
    [-40,77,123,62],[-34,71,106,49],[-23,66,89,32,.76],[-5,63,76,17,.85],
    [17,62,67,4,.95],[33,59,62,2,1],[32,43,49,2,1]],(row,a)=>{
    const [x,y,z]=last(row,a)
    const patina=Math.max(0,(z-135)/76)*Math.max(0,1-abs(y+52)/27)
    const tint=[57+32*patina,44+25*patina,55+26*patina].map(v=>v/255)
    return [x,y,z,tint]
  },24).userData.finish=94
  // Polished toe guard and two lines of stitching across the vamp.
  for(const [z,y] of [[141,-34],[151,-35]]){
    tube(g,0x75514b,[[-74,-85,z-20],[-66,-53,z-14],[-39,y-4,z-4],[0,y,z],[39,y-4,z-4],[65,-53,z-14],[73,-85,z-20]],2.4)
  }
  for(const dir of [-1,1]){
    tube(g,0x8b6554,[[dir*54,21,-30],[dir*59,-24,-19],[dir*71,-73,56],[dir*74,-84,77]],2)
    tube(g,0x5c413d,[[dir*26,18,63],[dir*33,-8,85],[dir*36,-22,117],[dir*40,-38,145]],5)
  }
  for(const dir of [-1,1]){
    const plate=group(g,dir*60,-44,-29)
    plate.rotation.y=dir*2
    box(plate,black,0,0,0,34,79,9)
    metal(rod(plate,bronze,[0,19,4],[0,19,9],9,8,10))
    metal(rod(plate,brass,[0,19,9],[0,19,10],5,4,8))
    metal(rod(plate,bronze,[0,-21,4],[0,-21,8],6,5,10))
  }
  const tongue=group(g,0,0,0)
  tail(tongue,0x352837,[[0,31,65,24,0],[0,15,72,24,0],[0,-8,96,30,0],[0,-27,131,33,0]])
  const laces=[[18,65,23],[3,78,26],[-10,94,29],[-20,112,30],[-29,130,32]]
  for(let i=0;i<laces.length;i++){
    const [y,z,x]=laces[i]
    for(const dir of [-1,1]){
      metal(rod(g,brass,[dir*x,y-4,z-6],[dir*x,y+2,z+3],5.2,4.8,10))
      if(i){
        const [v,u,w]=laces[i-1]
        tube(g,0xb69887,[[dir*x,y+3,z+4],[0,(v+y)/2+6+dir*1.7,(u+z)/2+7+dir*1.7],[-dir*w,v+3,u+4]],2.55,5)
      }
    }
  }
}
export function jinxLegs(r,p){
  hip(local(r.skirt))
  for(const i of [0,1]){
    const thigh=local(r.legs[i]),s=i*2-1
    const skin=i?calfSkin(thigh,p.skin):loft(thigh,p.skin,coveredCalf,28)
    skin.userData.finish=62
    if(i){
      shorts(thigh)
    }else trousers(thigh)
    bootShaft(local(r.knees[i]),s)
    shoe(local(r.feet[i]),s)
  }
}
