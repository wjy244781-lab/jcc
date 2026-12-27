import {BufferAttribute,Vector3} from 'three'
import {corrections,vertexCount} from './jinx-corrections.js'

// Blender exports only modified vertices. The signed offsets are relative
// to bind space (10 micrometres), before any skeletal transforms.
export function applySculpt(position){
  if(position.length!==vertexCount*3)throw Error('Rebake the Blender edits after changing Jinx topology')
  const bytes=Uint8Array.from(atob(corrections),c=>c.charCodeAt(0))
  const edits=new DataView(bytes.buffer)
  for(let at=0;at<bytes.length;at+=10){
    const vertex=edits.getUint32(at,true)
    for(let axis=0;axis<3;axis++)
      position[3*vertex+axis]+=edits.getInt16(at+4+2*axis,true)*.00001
  }
}

// Slots share one atlas between the real-time shader and the portable GLB.
export const finishes=[0,62,124,188,35,94,159,255]

export function patchUV(geometry,columns){
  const n=geometry.attributes.position.count,uv=new Float32Array(n*2)
  const rows=n/columns
  for(let i=0;i<n;i++){
    uv[2*i]=(i%columns)/(columns-1)
    uv[2*i+1]=Math.floor(i/columns)/(rows-1)
  }
  geometry.setAttribute('uv',new BufferAttribute(uv,2))
}

// Parametric patches retain their (u,v). Small hard-surface fittings with no
// authored chart use an oblique projection along their two longest axes.
export function atlasChart(geometry,finish,bounded=false){
  const [left,right]=geometry.userData.inkRegion??(finish===62?[.86,.99]:finish===255?[.84,.99]:[.025,.975])
  const slot=finishes.indexOf(finish)
  const {uv,position}=geometry.attributes
  let axes,extent,min
  if(!uv){
    geometry.computeBoundingBox()
    extent=geometry.boundingBox.getSize(new Vector3()).toArray()
    min=geometry.boundingBox.min.toArray()
    axes=[0,1,2].sort((a,b)=>extent[b]-extent[a])
  }
  function project(vertex,k){
    const axis=axes[k]
    return (position.getComponent(vertex,axis)-min[axis])/Math.max(1e-6,extent[axis])
  }
  return (i,dest,at)=>{
    let u=uv?uv.getX(i):project(i,0)
    let v=uv?uv.getY(i):project(i,1)
    if(bounded){
      // Sphere poles can extend beyond the unwrap. Keep the atlas gutter intact.
      u=Math.max(0,Math.min(u,1)); v=Math.max(0,Math.min(v,1))
    }
    if(geometry.userData.portrait){
      dest[2*at]=.505+.39*u
      dest[2*at+1]=.754+.242*v
      return
    }
    dest[2*at]=((slot%2)+left+(right-left)*u)*.5
    dest[2*at+1]=(Math.floor(slot/2)+.04+.92*v)*.25
  }
}

// Remove only collapsed pole faces, before the element buffer is uploaded.
export function cleanTopology(tri,position,normal){
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  let n=0
  for(let i=0;i<tri.length;i+=3){
    const x=tri[i],y=tri[i+1],z=tri[i+2]
    a.fromArray(position,x*3)
    b.fromArray(position,y*3).sub(a)
    c.fromArray(position,z*3).sub(a)
    if(b.cross(c).lengthSq()<1e-26)continue
    tri[n++]=x
    tri[n++]=y
    tri[n++]=z
  }
  for(let i=0;i<normal.length;i+=3){
    if(!normal[i]&&!normal[i+1]&&!normal[i+2])normal[i+1]=position[i+1]<0?-32767:32767
  }
  return tri.subarray(0,n)
}
