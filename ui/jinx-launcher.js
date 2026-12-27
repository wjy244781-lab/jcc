import * as T from 'three'
import {group,poly,box} from './mini.js'
import {tube,rod,ball,rivet} from './jinx-detail.js'

const {PI,cos,sin}=Math
const dark=0x251b2b, ink=0x160f20, steel=0x59495b, lilac=0x8c768f
const edge=0xc7aeae, gold=0xae7c46, light=0xedc58b, pink=0xf83191
function metal(o,finish=188){
  o.userData.finish=finish
  return o
}
function lathe(g,c,rows,n=24,finish=188){
  const shell=new T.Mesh(new T.LatheGeometry(rows.map(([z,r])=>new T.Vector2(r,z)),n),new T.MeshBasicMaterial({color:c}))
  shell.rotation.x=PI/2
  g.add(shell)
  return metal(shell,finish)
}
function band(g,z,r,w,c){
  lathe(g,c,[[z-3,r-7],[z,r],[z+w,r],[z+w+3,r-7]])
}
// Sweep transverse sections along the bore. The inside uses reversed winding.
function strip(g,c,rows,reverse=false,finish=188,smooth=true){
  const n=rows[0].length,f=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const k=j*n+i,face=[k-n-1,k-n,k,k-1]
    f.push(reverse?face.reverse():face)
  }
  return metal(poly(g,c,rows.flat(),f,smooth),finish)
}
function jaws(g){
  // Station, half breadth, shoulder, crown, cut of the enamel edge.
  const upper=[
    [78,119,0,123,-6],[111,126,5,133,-4],[132,127,12,137,3],
    [151,127,17,140,-18],[171,126,21,143,17],[196,123,29,146,-8],
    [217,121,34,148,30],[245,114,44,150,2],[265,107,50,151,47],
    [292,94,63,152,27],[307,84,69,152,67],[325,69,78,152,55],
    [337,56,86,152,85],[357,33,107,151,105],[376,10,135,150,134],
    [381,0,146,149,145]]
  const lower=[
    [78,118,0,-118,-4],[114,124,-13,-116,-9],[155,122,-27,-112,-23],
    [201,117,-38,-108,-34],[238,109,-45,-104,-41],[264,98,-47,-99,-43],
    [282,81,-45,-94,-41],[295,56,-42,-89,-38],[303,30,-39,-85,-35],
    [306,0,-38,-83,-34]]
  for(const [stations,s] of [[upper,1],[lower,-1]]){
    const up=s===1
    function section([z,r,h,c],d){
      return Array.from({length:17},(_,i)=>{
        const a=i*PI/16
        return [cos(a)*(r-Math.min(r*.55,d)),h+(c-h-s*Math.min(d,.6*Math.abs(c-h)))*sin(a),z]
      })
    }
    const outside=stations.map(v=>section(v,0)),inside=stations.map(v=>section(v,10))
    strip(g,up?0xaa8fa9:0x68566a,outside,!up)
    strip(g,up?0x762743:0x5e1d3e,inside,up,0)
    if(up){
      // A worn red cap wraps the last few sections of the shark's nose.
      const tip=outside.slice(-4).map(row=>row.map(([x,y,z])=>[x*1.014,y+1.2,z+.58]))
      strip(g,0x963f57,tip,false,94)
    }
    for(const side of [1,-1]){
      const k=side===1?0:16
      const seam=stations.map(([z,r,h,c,b])=>[side*(r-Math.min(1.7,r*.2)),b,z])
      const back=stations.map(([z,r,h,c,b])=>[side*(r-Math.min(10,r*.55)),b+s*Math.min(3,Math.abs(b-h)*.5),z])
      const rev=s*side<0
      strip(g,up?0xc9abb4:0x887080,[seam,outside.map(v=>v[k])],rev)
      strip(g,0x762342,[back,inside.map(v=>v[k])],!rev,0)
      strip(g,up?0xf6d5c7:0xc6a39c,[back,seam],rev,188,false)
      tube(g,up?0xeac8c4:0xb29996,seam,up?1.3:2)
    }
    if(!up){
      // Rolled lip follows the curved prow and wraps the open trough.
      const lip=stations.slice(4).map(([z,r,h,c,b])=>[r,b,z])
      tube(g,edge,[...lip,...lip.slice().reverse().map(([x,y,z])=>[-x,y,z])],2)
    }
  }
}
// Inset almond socket, raised brow, lens and split reflection.
function eye(g,s){
  const root=group(g,s*112,77,210)
  root.rotation.set(-.31,s*1.43,-s*.32,'YXZ')
  const shape=[[-53,0],[-34,-12],[-11,-18],[12,-17],[37,-8],[56,6],[24,17],[0,19],[-24,13],[-53,0]]
  const ring=(f,z)=>shape.map(([x,y])=>[s*x*f,y*f,z-.002*x*x*f*f])
  strip(root,steel,[ring(1.15,-8),ring(1.05,3)],s<0)
  strip(root,edge,[ring(1.05,3),ring(.96,5)],s<0)
  strip(root,ink,[ring(.96,5),ring(.02,5)],s<0,0)
  metal(ball(root,0x761d39,-s*2,0,5,28,13,5))
  metal(ball(root,0xf64b67,-s*2,0,8,18,10,4),255)
  ball(root,0x37102b,-s*3,0,12,2,8,1)
  ball(root,0xffe3ca,s*4,4,12,4,2,1.5)
}
// Paired cast cooling vanes, socketed at the base.
function vane(g,w,h){
  const outline=[[-75,0],[-92,h*.82],[-88,h],[-58,h*.94],[47,h*.32],[76,0],[-75,0]]
  const face=(x,k)=>outline.map(([z,y])=>[x,y*k,z*k])
  strip(g,steel,[face(-w,1),face(w,1)],false,188,false)
  for(const s of [-1,1]){
    strip(g,lilac,[face(s*w,1),face(s*(w+3),.89)],s<0,188,false)
    strip(g,steel,[face(s*(w+3),.89),face(s*(w+3),.01)],s<0)
    tube(g,edge,[[s*w,h,-88],[s*w,h*.94,-58],[s*w,h*.32,47],[s*w,0,76]],2)
  }
}
export function jinxLauncher(hand,hinge){
  const grip=group(hand)
  grip.scale.setScalar(.001)
  const g=group(grip,14,184,0)
  lathe(g,dark,[[-384,0],[-384,77],[-370,85],[-310,87],[-259,97],[-90,96],[-60,105],[38,111],[89,117],[93,77]])
  for(const row of [[-378,89,14,lilac],[-348,93,9,steel],[-299,96,8,gold],[-254,106,13,steel],
    [-117,105,8,lilac],[-79,110,18,gold],[24,119,12,gold],[49,127,25,steel],[79,128,7,edge]])band(g,...row)
  for(let i=0;i<12;i++){
    const rib=group(g)
    rib.rotation.z=i*PI/6
    metal(box(rib,i%2?steel:0x46384b,0,94,-177,29,18,116))
    metal(box(rib,ink,0,104,-177,11,2,90))
    metal(box(rib,steel,0,106,-18,36,12,72))
    for(const z of [-319,61])metal(rod(rib,z>0?light:gold,[0,z>0?126:85,z],[0,z>0?130:90,z],5,4,8))
    if(i%3===1)metal(box(rib,pink,0,113,-17,6,2,47),255)
  }
  vane(group(g,0,90,-164),11,108)
  for(const s of [-1,1]){
    const fin=group(g,s*90,3,-211)
    fin.rotation.z=-s*1.29
    vane(fin,8,61)
    eye(g,s)
    const hub=group(g,s*111,-24,95)
    hub.rotation.y=s*PI/2
    lathe(hub,gold,[[-18,0],[-18,33],[15,33],[20,28],[20,0]],16)
    lathe(hub,dark,[[20,22],[23,20],[23,0]],16)
    rivet(hub,0,0,23,14)
    const buckle=group(g,s*109,-26,-37)
    buckle.rotation.y=s*PI/2
    metal(tube(buckle,gold,[[-18,25,0],[19,25,0],[19,-21,0],[-18,-21,0],[-18,25,0]],4))
    rivet(buckle,0,2,3,9)
    for(const j of [-1,1]){
      const path=[[-151,-43],[-111,-58],[-71,-63],[-26,-69],[17,-65],[69,-32]]
      metal(tube(g,j>0?0x875483:dark,path.map(([z,y])=>[s*(99+j*5),y+j*7,z]),6))
    }
    const paint=group(g,s*106,-5,-166)
    paint.rotation.y=s*PI/2
    for(const j of [-1,1])tube(paint,0xe67fac,[[j*9,-9,0],[-j*9,9,0]],2.4)
    tube(paint,0xe67fac,[[-18,-15,-1],[0,-21,-2],[18,-15,-1]],2)
    for(let i=0;i<3;i++){
      const z=-231+i*17
      metal(rod(g,0xe289ad,[s*104,-8,z],[s*104,9,z+11],2,3))
    }
    for(const [z,y,x] of [[139,46,124],[154,44,124],[251,72,108],[266,81,100],[178,-67,110]]){
      rod(g,edge,[s*x,y,z],[s*(x-2),y+5,z+10],1.4,.25)
    }
  }
  // Recessed muzzle, separated coils and an illuminated chamber.
  lathe(g,0x46152e,[[91,115],[110,101],[141,94],[149,87],[149,74],[115,66],[105,58],[105,0]],24,0)
  lathe(g,steel,[[137,95],[145,96],[152,90],[152,79],[146,75]],24)
  lathe(g,pink,[[133,69],[134,70],[142,72],[143,74]],24,255)
  lathe(g,0x551738,[[108,58],[111,42],[111,0]],20,0)
  lathe(g,0xf13890,[[112,49],[115,44],[115,40],[112,37]],20,255)
  lathe(g,ink,[[112,34],[119,29],[119,24],[113,21],[113,0]],20,0)
  for(let i=0;i<10;i++){
    const nozzle=group(g)
    nozzle.rotation.z=i*PI/5
    metal(box(nozzle,0x634350,0,82,152,13,9,4))
  }
  jaws(g)
  for(const s of [-1,1]){
    // Each facet seats in the curved lining and tapers toward the muzzle.
    for(const [x,z,y,h,w,dx,dz] of [[103,188,-63,51,14,0,1],[99,223,-64,67,14,-.16,1],
      [85,252,-66,79,14,-.42,.85],[60,274,-68,95,15,-.81,.55],[22,291,-66,108,17,-1,.18]]){
      const base=[[dx*w,dz*w],[-dz*11,dx*11],[-dx*w,-dz*w],[dz*3,-dx*3]]
      const verts=base.map(([u,v])=>[s*(x+u),y,z+v])
      verts.push([s*(x-6),y+h,z-4])
      const faces=[[0,1,4],[1,2,4],[2,3,4],[3,0,4],[3,2,1,0]]
      if(s>0)faces.forEach(f=>f.reverse())
      metal(poly(g,0xff75c2,verts,faces.slice(0,2)),255)
      metal(poly(g,0xe5489c,verts,faces.slice(2)),255)
    }
  }
  rod(grip,dark,[0,-77,0],[0,96,0],27,29,20)
  for(const y of [-83,-57,49,76])metal(rod(grip,y===49?gold:steel,[0,y,0],[0,y+12,0],34,34,16))
  tube(grip,gold,[[0,35,-21],[0,46,-75],[0,89,-86],[0,111,-52]],8)
  tube(grip,steel,[[0,44,12],[0,75,75],[0,80,123]],12)
  metal(rod(grip,steel,[0,84,152],[0,56,307],18,15,12))
  metal(rod(grip,lilac,[0,77,194],[0,82,274],23,23,14))
  metal(rod(grip,gold,[0,36,315],[0,88,273],23,25,12))
  const handle=group(hinge,0,-.046,-.32)
  handle.scale.setScalar(.001)
  rod(handle,dark,[0,-42,320],[0,45,320],19,22,14)
  metal(rod(grip,steel,[-24,46,310],[24,46,310],15,15,14))
  for(const y of [-45,37])metal(rod(handle,gold,[0,y,320],[0,y+8,320],y<0?19:24,y<0?19:24,14))
}
