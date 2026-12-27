import {group,poly,box as block,rod,loft,tube} from './mini.js'

const tau=2*Math.PI, iron='#473e48', gold='#c9924d', pale='#ffe6ae'
const refined=new WeakSet()
export function mount(parent,p){
  const node=group(parent)
  node.userData.weapon=true
  if(p.detail!==false&&p.hero!==53&&p.hero<63)refined.add(node)
  return node
}
export function detailed(node){
  while(node){
    if(refined.has(node))return true
    if(node.isBone)return false
    node=node.parent
  }
  return false
}
export function finish(o,f=188){o.userData.finish=f;return o}

// Cut all twelve edges, keeping the broad faces planar. The end rings
// leave a flat for the heads of fasteners on even the smallest fittings.
export function box(g,c,x,y,z,w,h,d){
  if(!detailed(g)||Math.min(w,h,d)<.009)return block(g,c,x,y,z,w,h,d)
  const k=Math.min(w,h,d)*.16,a=w*.5,b=h*.5,e=d*.5
  const v=[],f=[]
  for(const [height,bevel] of [[-b,k*.75],[-b+k,0],[b-k,0],[b,k*.75]]){
    const l=a-bevel,r=e-bevel,t=k-bevel
    const offset=v.length
    for(const [u,vz] of [[-l+t,r],[l-t,r],[l,r-t],[l,-r+t],[l-t,-r],[-l+t,-r],[-l,-r+t],[-l,r-t]]){
      const i=v.length,j=offset+(i+1)%8
      v.push([u,height,vz])
      if(offset)f.push([i-8,j-8,j,i])
    }
  }
  f.push([7,6,5,4,3,2,1,0],[24,25,26,27,28,29,30,31])
  const mesh=poly(g,c,v,f)
  mesh.position.set(x,y,z)
  return mesh
}

// Fold a secondary bevel along both cutting edges and grind a fuller down
// the centre. Keep each facet's normal separate across every sharpening line.
export function forged(g,coat,edge,rows,depth){
  const v=[],flat=[],honed=[],groove=[]
  const section=[[-1,0],[-.79,.48],[-.22,1],[0,.86],[.22,1],[.79,.48],
    [1,0],[.79,-.48],[.22,-1],[0,-.86],[-.22,-1],[-.79,-.48]]
  const n=section.length
  for(const [x,y,w,z=0] of rows){
    const h=Math.min(depth,w*1.24),offset=v.length
    for(const [u,d] of section){
      const i=v.length,j=offset+(i+1)%n
      v.push([x+u*w,y,z+d*h])
      if(!offset)continue
      const face=[i-n,j-n,j,i]
      if(Math.abs(u)===1||Math.abs(section[(i+1)%n][0])===1)honed.push(face)
      else if(Math.abs(d)===.86||Math.abs(section[(i+1)%n][1])===.86)groove.push(face)
      else flat.push(face)
    }
  }
  const cap=section.map((_,i)=>i)
  flat.push(cap.slice().reverse(),cap.map(i=>v.length-n+i))
  finish(poly(g,coat,v,flat))
  finish(poly(g,edge,v,honed))
  finish(poly(g,iron,v,groove))
}

// Radial profile with a recessed bore. Walk back down the inner wall so
// the front silhouette never looks like a painted black disc.
export function bore(g,y,r,h,c=gold,liner=iron){
  const cut=group(g,0,y)
  const n=detailed(g)?20:10
  const v=[],f=[],wall=[]
  for(const [a,b] of [[0,.96],[.14,1.06],[.68,1.06],[.91,1],[1,.94],[1,.75],[.85,.67],[.08,.65],[0,.96]]){
    const offset=v.length
    for(let i=0;i<n;i++){
      const t=tau*i/n,k=offset+i,j=offset+(i+1)%n
      v.push([Math.sin(t)*b*r,a*h,Math.cos(t)*b*r])
      if(offset)(offset>=6*n?wall:f).push([k-n,j-n,j,k])
    }
  }
  finish(poly(cut,c,v,f))
  finish(poly(cut,liner,v,wall))
  finish(rod(cut,'#100f1c',[0,0,0],[0,.09*h,0],.71*r,.71*r,n))
}
export function stud(g,x,y,z,r,c=gold){
  const anchor=group(g,x,y,z)
  finish(rod(anchor,iron,[0,0,-r*.29],[0,0,r*.14],r*1.19,r*1.12,10))
  finish(rod(anchor,c,[0,0,.1*r],[0,0,.51*r],r,.87*r,6))
  finish(block(anchor,'#362c30',0,0,r*.52,r*1.31,r*.19,r*.07)).rotation.z=x*27+y*14
}
export function wear(g,x,y,z,size,angle,c=pale){
  const a=group(g,x,y,z)
  a.rotation.z=angle
  for(let i=0;i<3;i++){
    const l=size*[.77,1,.41][i],t=size*i*.127
    finish(poly(a,i===2?iron:c,[[-l*.4,t,0],[l*.59,t+l*.042,0],[l*.18,t+l*.065,0],[-l*.18,t+.043*l,0]],[[0,1,2,3]]))
  }
}
export function braid(g,r,from,to,turns,c='#98654d'){
  if(!detailed(g))return
  const path=[]
  for(let i=0;i<=turns*8;i++){
    const t=i*tau/8
    path.push([Math.sin(t)*r,from+(to-from)*i/(turns*8),Math.cos(t)*r])
  }
  finish(tube(g,c,path,Math.min(r*.125,.0048),5),94)
}
export function collar(g,y,r,color=gold){
  const h=r*.37
  finish(loft(g,color,[[-1,.87],[-.74,1],[-.54,1],[-.31,.92],[.31,.92],[.54,1],[.74,1],[1,.87]].map(([a,b])=>[y+a*h,r*b,r*b]),detailed(g)?16:8))
}
export function face(g,s,x=0,y=0,z=0){
  const a=group(g,x,y,z)
  a.rotation.y=s*Math.PI/2
  return a
}
