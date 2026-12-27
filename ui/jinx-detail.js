import * as T from 'three'
import {rod as pin,loft as turn,group} from './mini.js'

// Round fasteners and seams are smaller than a finger, and share one
// representation. Save close-up geometry for silhouettes and curved panels.
const bead=new T.SphereGeometry(1,6,4)
const materials=new Map()
function detail(parent,color,geo){
  if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color}))
  const part=new T.Mesh(geo,materials.get(color))
  parent.add(part)
  return part
}
export function ball(parent,color,x,y,z,rx,ry=rx,rz=rx){
  const o=detail(parent,color,bead)
  o.position.set(x,y,z)
  o.scale.set(rx,ry,rz)
  return o
}
export function tube(parent,color,points,radius,n=5){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const segments=Math.max(3,points.length-1)
  return detail(parent,color,new T.TubeGeometry(path,segments,radius,Math.min(n,4)))
}
export function rod(parent,color,start,end,r,tip=r,n=8){
  return pin(parent,color,start,end,r,tip,Math.max(5,Math.ceil(n*.56)))
}
export function loft(parent,color,rows,n=14){
  return turn(parent,color,rows,Math.max(8,Math.ceil(n*.55)))
}
export function rivet(parent,x,y,z,size){
  const stud=group(parent,x,y,z)
  rod(stud,0xac815b,[0,0,0],[0,0,size*.5],size,size*.88,9).userData.finish=188
  rod(stud,0x3b2936,[0,0,size*.5],[0,0,size*.51],size*.44,size*.44,6)
}
