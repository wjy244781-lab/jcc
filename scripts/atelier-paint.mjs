// Reusable material swatches. Hero-specific colour, facial painting and
// embroidery live on the meshes. Coordinates use the eight PBR atlas slots.
import {writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
const N=2048,K=N*3+1,rows=Buffer.alloc(K*N)
const {sin,cos,exp,PI}=Math
for(let slot=0;slot<8;slot++){
  const tile=slot===2?1024:256
  for(let j=0;j<512;j++){
    const y=j*PI/128
    const start=(j+(slot>>1)*512)*K+1+3072*(slot%2)
    for(let i=0;i<tile;i++){
      const x=i*PI/128, u=x+.046*sin(3*x+2*y)
      const cloud=sin(x)*cos(2*y)+.38*cos(4*x-y)
      let d=0,warm=0
      if(slot===0){
        // Alternating threads, broad dyed bands and diagonal twill.
        d=9+2.2*cloud+3*sin(16*x)*sin(16*y)+3.2*cos(24*(x-y)+2*cloud)
      }else if(slot===1){
        d=2.8+1.3*cloud+.52*sin(48*u+5*y)
        warm=.82
      }else if(slot===2){
        const a=x/4,t=y/2
        const s=a+.039*sin(5*a+.84*t)+.023*cos(8*a-2*t)+.012*sin(2*t)
        const band=.5+.5*cos(13*s+.74*sin(3*t+8*s))
        const fiber=.5+.5*sin(s*77+1.3*sin(t+11*s))
        const fine=.5+.5*sin(135*s+sin(37*s+2*t))
        d=4+35*band**3+24*fiber**5+17*fine**4+9*(1+cos(21*s-t))
        warm=-d*.06
      }else if(slot===3){
        d=6+1.8*cloud+2*sin(52*y+3*sin(2*u))+9*exp(-230*(sin(5*y+.18*x+.06*cloud))**2)
        warm=-1.6
      }else if(slot===5){
        d=9+3*cloud+2.1*sin(26*u+1.6*cos(13*y))*cos(24*y)+3*sin(12*y-3*x)
        warm=2.4
      }else if(slot===6)d=5+3*cos(27*(x+y))+.8*cloud
      else if(slot===7)d=3+2*sin(7*x+8*y+.8*cloud)
      const k=start+3*i
      for(let c=0;c<3;c++)rows[k+c]=Math.max(0,Math.min(255,Math.round(255-d+(1-c)*warm)))
    }
    if(tile<1024)rows.fill(rows.subarray(start,start+3*tile),start+3*tile,start+3072)
  }
}
function chunk(name,data){
  const buf=Buffer.alloc(data.length+12)
  buf.writeUInt32BE(data.length)
  buf.write(name,4)
  data.copy(buf,8)
  let crc=-1
  for(const byte of buf.subarray(4,-4)){
    crc^=byte
    for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  buf.writeUInt32BE(~crc>>>0,buf.length-4)
  return buf
}
const header=Buffer.alloc(13)
header.writeUInt32BE(N)
header.writeUInt32BE(N,4)
header.set([8,2],8)
writeFileSync('assets/atelier-paint.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]))
