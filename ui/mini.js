// The sculpting helpers operate in joint-local coordinates. Meshes are later
// baked into one indexed, articulated surface per distinct character.
import * as T from 'three'
const colors = new Map()
const orb = new T.SphereGeometry(1,12,9)
const block = new T.BoxGeometry()
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function mesh(parent,color,geometry,x=0,y=0,z=0){
  if(!colors.has(color)) colors.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  const shape=new T.Mesh(geometry,colors.get(color))
  shape.position.set(x,y,z)
  parent.add(shape)
  return shape
}
export function ball(parent,color,x,y,z,rx,ry=rx,rz=rx){
  const o=mesh(parent,color,orb,x,y,z)
  o.scale.set(rx,ry,rz)
  return o
}
export function box(parent,color,x,y,z,w,h,d){
  const o=mesh(parent,color,block,x,y,z)
  o.scale.set(w,h,d)
  return o
}
const up=new T.Vector3(0,1,0)
export function rod(parent,color,from,to,r0,r1=r0,n=8){
  const a=new T.Vector3(...from),b=new T.Vector3(...to)
  const v=b.clone().sub(a),mid=a.lerp(b,.5)
  const o=mesh(parent,color,new T.CylinderGeometry(r1,r0,v.length(),n),mid.x,mid.y,mid.z)
  o.quaternion.setFromUnitVectors(up,v.normalize())
  return o
}
export function tube(parent,color,points,radius,n=6){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(parent,color,new T.TubeGeometry(curve,Math.max(4,2*(points.length-1)),radius,n,false))
}
function surface(vertices,indices){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
export function loft(parent,color,rings,n=12){
  const verts=[], indices=[]
  for(const [y,rx,rz,cx=0,cz=0] of rings) {
    for(let i=0;i<n;i++) {
      const a=i*Math.PI*2/n
      verts.push(cx+rx*Math.sin(a),y,cz+rz*Math.cos(a))
    }
  }
  const top=(rings.length-1)*n
  for(let j=0;j<top;j+=n)for(let k=0;k<n;k++){
    const a=j+k,b=j+(k+1)%n
    indices.push(a,b,a+n,b,b+n,a+n)
  }
  for(const row of [0,top]){
    const start=verts.length/3
    verts.push(...verts.slice(3*row,3*(row+n)))
    for(let k=1;k<n-1;k++){
      if(row)indices.push(start,start+k,start+k+1)
      else indices.push(start,start+k+1,start+k)
    }
  }
  return mesh(parent,color,surface(verts,indices))
}
export function poly(parent,color,vertices,faces,smooth=false){
  const indices=[]
  for(const f of faces)for(let i=1;i<f.length-1;i++)indices.push(f[0],f[i],f[i+1])
  if(smooth)return mesh(parent,color,surface(vertices.flat(),indices))
  const g=surface(vertices.flat(),indices).toNonIndexed()
  g.computeVertexNormals()
  return mesh(parent,color,g)
}
