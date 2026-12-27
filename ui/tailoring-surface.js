import {Color, Float32BufferAttribute} from 'three'
import {loft} from './mini.js'
import {patch,tau} from './cuts.js'

const {sin,cos,PI}=Math

// Tint is stored in display space, just like the packed colours in figures.js.
// Only write attributes on the individually constructed pattern pieces.
export function dye(mesh,finish,sample) {
  const g=mesh.geometry,pos=g.attributes.position
  const {r,g:green,b}=mesh.material.color.clone().convertLinearToSRGB()
  const colors=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
    const k=sample(i,pos.getX(i),pos.getY(i),pos.getZ(i))
    colors[3*i]=r*k
    colors[3*i+1]=green*(k+(1-k)*(finish===62?-.14:.04))
    colors[3*i+2]=b*(k+(1-k)*(finish===62?-.22:.17))
  }
  g.setAttribute('tint',new Float32BufferAttribute(colors,3))
  if(finish!==undefined)mesh.userData.finish=finish
  return mesh
}

export function weave(node,color,n,m,sample,finish=0,shade){
  const mesh=patch(node,color,n,m,sample)
  return dye(mesh,finish,i=>{
    const u=i%(n+1)/n,t=Math.floor(i/(n+1))/m
    return shade?shade(u,t):.78+.19*sin(t*PI)+.09*sin(u*PI)
  })
}

// Curved cross sections. At a local extremum the derivative vanishes to keep
// the cut within the measurements, including the very narrow ankle and wrist.
function rows(profile){
  const rings=[]
  for(let j=0;j<profile.length-1;j++){
    const a=profile[j],b=profile[j+1]
    const k=profile[j-1]??a,l=profile[j+2]??b
    const mid=[(a[0]+b[0])*.5]
    for(let i=1;i<5;i++){
      const x=a[i]??0,y=b[i]??0,dx=x-(k[i]??0),dy=(l[i]??0)-y
      const tangent=v=>v*(y-x)>0?2*v*(y-x)/(v+y-x):0
      mid.push(.5*(x+y)+.125*(tangent(dx)-tangent(dy)))
    }
    rings.push(a,mid)
  }
  return rings.concat([profile.at(-1)])
}

// Keep the duplicated cap perimeter coincident after shaping the side wall.
// Fold amplitude is specified in bone-local units. Tension falls to zero at
// the edges of the garment so a bound cuff never opens when the joint bends.
export function shaped(node,p,color,profile,{finish,fold=0,side=1,n=18,section=1,hard=false}={}){
  const detail=p.detail!==false
  const rings=detail&&!hard?rows(profile):profile
  const count=detail?n:Math.min(10,n)
  const mesh=loft(node,color,rings,count)
  const g=mesh.geometry,pos=g.attributes.position
  const start=rings[0][0],length=rings.at(-1)[0]-start
  const index=i=>i<rings.length*count?Math.floor(i/count):i<(rings.length+1)*count?0:rings.length-1
  const power=x=>Math.sign(x)*Math.abs(x)**section
  const shades=[]
  for(let i=0;i<pos.count;i++){
    const [y,rx,rz,cx=0,cz=0]=rings[index(i)]
    const a=tau*(i%count)/count,t=(y-start)/length
    const slack=sin(PI*t)**2
    const crease=fold?(sin(4*a+side*3*t)+.42*cos(7*a-5*t)+.77*sin(14*t+side*3*cos(a)))*slack:0
    pos.setXYZ(i,cx+(rx+fold*crease)*power(sin(a)),y,cz+(rz+fold*crease)*power(cos(a)))
    shades.push(.8+.18*sin(PI*t)+.057*t+.044*cos(a)+.056*crease)
  }
  g.computeVertexNormals()
  return dye(mesh,finish??(color===p.skin?62:0),i=>shades[i])
}

// Roll both lips inward, retaining a full-width central strip for reflections.
export function rim(node,p,color,y,rx,rz,h,x=0,z=0,finish=188){
  return shaped(node,p,color,[[y-h*.5,rx*.94,rz*.94,x,z],[y-h*.31,rx,rz,x,z],
    [y+h*.31,rx,rz,x,z],[y+h*.5,rx*.94,rz*.94,x,z]],{finish,hard:true,n:16})
}

export function ombre(mesh,from,to,finish=0) {
  const g=mesh.geometry, pos=g.attributes.position
  const a=new Color(from).convertLinearToSRGB(),b=new Color(to).convertLinearToSRGB()
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const colors=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
    const t=(pos.getY(i)-min.y)/Math.max(.0001,max.y-min.y)
    colors.set([a.r*(1-t)+b.r*t,a.g*(1-t)+b.g*t,a.b*(1-t)+b.b*t],3*i)
  }
  g.setAttribute('tint',new Float32BufferAttribute(colors,3))
  mesh.userData.finish=finish
  return mesh
}
