// node scripts/jinx-maps.mjs — linear RGB data, OpenGL tangent space.
// Each 1024×512 slot repeats a smaller periodic field for lossless compression.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const size=2048, width=256, tau=2*Math.PI
const normal=Buffer.alloc(size*size*3), orm=Buffer.alloc(normal.length)
const {sin,cos,floor,round,max,min,exp}=Math
const clamp=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
let seed=54
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}

// Continuous periodic value noise. Coordinates use texel units.
function noise(nx,ny,height){
  const grid=Float32Array.from({length:nx*ny},()=>random()*2-1)
  const sample=(x,y)=>grid[((y+ny)%ny)*nx+(x+nx)%nx]
  return (u,v)=>{
    u*=nx/width
    v*=ny/height
    const x=floor(u), y=floor(v), a=smooth(u-x), b=smooth(v-y)
    return (1-b)*((1-a)*sample(x,y)+a*sample(x+1,y))
      +b*((1-a)*sample(x,y+1)+a*sample(x+1,y+1))
  }
}

// Distances to the two closest leather grain centres on a torus.
function grain(){
  const n=16, centres=Array.from({length:n*n},()=>[random(),random()])
  return (u,v)=>{
    let first=Infinity,second=Infinity
    for(let y=floor(v)-1;y<=floor(v)+1;y++)for(let x=floor(u)-1;x<=floor(u)+1;x++){
      const [a,b]=centres[((y+n)%n)*n+(x+n)%n]
      const d=(u-x-a)**2+(v-y-b)**2
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    return exp(-9*(Math.sqrt(second)-Math.sqrt(first)))
  }
}

function bake(slot){
  const height=slot===2?512:256
  const index=(x,y)=>((y+height)%height)*width+(x+width)%width
  const relief=new Float32Array(width*height), marks=new Float32Array(relief.length)
  const cloud=noise(6,6,height), grainy=noise(97,93,height), mid=noise(22,24,height)
  const brushed=noise(4,108,height), strand=noise(77,5,height), lock=noise(14,3,height)
  const creases=grain()

  // Elliptical pits and tapered tool marks, wrapping across all four edges.
  function stamp(count,length,radius,angle){
    for(let i=0;i<count;i++){
      const cx=random()*width,cy=random()*height,a=angle()
      const l=length*(.4+.6*random()), r=radius*(.55+.45*random())
      const depth=.4+.6*random(), c=cos(a),s=sin(a)
      const w=Math.ceil(Math.abs(l*c)+r), h=Math.ceil(Math.abs(l*s)+r)
      for(let y=floor(cy)-h;y<=cy+h;y++)for(let x=floor(cx)-w;x<=cx+w;x++){
        const dx=x-cx,dy=y-cy
        const d=((dx*c+dy*s)/l)**2+((dy*c-dx*s)/r)**2
        if(d<1)marks[index(x,y)]+=depth*(1-d)**2
      }
    }
  }
  if(slot===1)stamp(1130,2.9,2.1,()=>random()*tau)
  if(slot===3)stamp(55,42,1.5,()=>random()<.75?random()*.4-.2:random()*tau)
  if(slot===5)stamp(18,30,1.8,()=>random()*tau)
  if(slot===6)stamp(400,2.6,2,()=>random()*tau)

  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=index(x,y),u=tau*x/width,v=tau*y/height
    const a=cloud(x,y),b=mid(x,y),f=grainy(x,y),m=marks[i]
    let z,rough,metal=0,cavity
    switch(slot){
      case 0:{ // Warp/weft crossing, alternating over and under.
        const p=16*u+.14*b,q=16*v+.12*a
        const weave=cos(p)*cos(q)
        z=.19*weave+.073*(cos(2*p)+cos(2*q))+.034*sin(72*u+8*v)+.036*f
        rough=.77-.036*weave+.025*b+.014*f
        break
      }
      case 1:
        z=.055*a+.036*b+.018*f-.135*m
        rough=.55+.03*a+.016*b+.012*f+.065*m
        break
      case 2:{ // Shared curved coordinate keeps the fine fibres inside the locks.
        const t=x+4*sin(v+.6*sin(2*u))+1.3*sin(3*v+sin(3*u))+1.5*lock(x,y)
        const bundle=lock(t,y),hair=strand(t,y)
        z=.65*bundle+.24*hair+.137*sin(37*t*tau/width+2*bundle)+.012*f
        rough=.525-.059*bundle-.083*hair+.014*f
        break
      }
      case 3:{
        const brush=brushed(x,y)
        z=.042*brush+.018*f+.05*a-.26*m
        rough=.31+.038*a+.045*brush+.21*m
        metal=.91-.19*m
        break
      }
      case 4: // Nearly smooth corneal surface.
        z=.036*a+.009*b+.003*f
        rough=.25+.012*a+.006*b
        break
      case 5:{
        const seam=creases((x+2*b+.65*f)/16,(y+2*a+.7*f)/16)
        z=.105*b+.053*f-.25*seam-.12*m
        rough=.49+.038*b+.022*f+.085*seam+.08*m
        break
      }
      case 6:
        z=.07*f+.044*b+.02*cos(40*(u+v))-.094*m
        rough=.68+.023*f+.024*b+.04*m
        break
      case 7:
        z=.016*cos(32*v+.4*sin(2*u))+.018*a+.007*f
        rough=.24+.014*a+.008*cos(32*v)
        break
    }
    relief[i]=z
    cavity=clamp(-z*.44)
    const k=3*((floor(slot/2)*512+y)*size+(slot%2)*1024+x)
    orm[k]=255-3*round(cavity*25)
    orm[k+1]=2*round(clamp(rough)*127)
    orm[k+2]=round(clamp(metal)*255)
  }

  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    // V increases upward while PNG scanlines advance downward.
    const dx=(relief[index(x-1,y)]-relief[index(x+1,y)])*.5
    const dy=(relief[index(x,y+1)]-relief[index(x,y-1)])*.5
    const scale=127.5/Math.hypot(dx,dy,1)
    const k=3*((floor(slot/2)*512+y)*size+(slot%2)*1024+x)
    normal[k]=round(127.5+scale*dx)
    normal[k+1]=round(127.5+scale*dy)
    normal[k+2]=round(127.5+scale)
  }
  for(const pixels of [normal,orm])for(let y=0;y<512;y++){
    const row=3*((floor(slot/2)*512+y)*size+(slot%2)*1024)
    const source=row-3*size*(y-y%height)
    pixels.fill(pixels.subarray(source,source+3*width),row+3*(y<height?width:0),row+3*1024)
  }
}

// Minimal RGB PNG encoder compatible with Node 20 (before zlib.crc32).
function chunk(type,data){
  const out=Buffer.alloc(data.length+12)
  out.writeUInt32BE(data.length)
  out.write(type,4)
  data.copy(out,8)
  let crc=-1
  for(const byte of out.subarray(4,-4)){
    crc^=byte
    for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  out.writeUInt32BE(~crc>>>0,out.length-4)
  return out
}
function png(name,pixels){
  const header=Buffer.alloc(13),stride=size*3
  header.writeUInt32BE(size)
  header.writeUInt32BE(size,4)
  header.set([8,2],8)
  const rows=Buffer.alloc((stride+1)*size)
  for(let y=0;y<size;y++)pixels.copy(rows,y*(stride+1)+1,y*stride,(y+1)*stride)
  const data=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))])
  writeFileSync(new URL('../assets/jinx-'+name+'.png',import.meta.url),data)
}
for(let slot=0;slot<8;slot++)bake(slot)
// Reserve most of the final island for the face; the luminous inserts
// sample only the last 16% of it. Fine skin grain under the makeup.
for(let y=0;y<512;y++)for(let x=0;x<826;x++){
  const source=3*(y*size+x+1024),target=source+1536*size*3
  orm[target]=orm[source]
  orm[target+1]=Math.max(0,orm[source+1]-12)
  orm[target+2]=0
  for(let i=0;i<3;i++)normal[target+i]=normal[source+i]
}
png('normal',normal)
png('orm',orm)
