// node scripts/jinx-paint.mjs — sRGB albedo multiplier, Three.js flipY=false.
// The former curved strips are evaluated on the unwrapped skin, in model units.
import {writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
const {sin,cos,PI,floor,ceil,min,max,abs,round}=Math
const size=2048, aa=4, stride=1024*aa
const pixels=Buffer.alloc(size*size*3,255)
const ink=new Float32Array(stride*512*aa)
function zone(left,right,low,high){
  return (angle,y)=>[
    stride*(left+(right-left)*(.5+angle/(2*PI))),
    512*aa*(.04+.92*(y-low)/(high-low))
  ]
}
const arm=zone(.01,.32,-.59,.063)
const waist=zone(.34,.65,-.03,.807)
const calf=zone(.67,.84,-.770,-.341)

// Rasterise both sides of a variable-width brush. Interpolating signed
// distance across each stroke gives a fine ink rim and a translucent centre.
function triangle([x,y,r,t],[x1,y1,r1,t1],[x2,y2,r2,t2],lift){
  const a=x1-x,b=y1-y,c=x2-x,d=y2-y,det=a*d-b*c
  if(abs(det)<1e-8)return
  for(let j=floor(min(y,y1,y2));j<ceil(max(y,y1,y2));j++){
    for(let i=floor(min(x,x1,x2));i<ceil(max(x,x1,x2));i++){
      const u=((i+.5-x)*d-(j+.5-y)*c)/det
      const v=((j+.5-y)*a-(i+.5-x)*b)/det
      if(u<0||v<0||u+v>1)continue
      const s=r+u*(r1-r)+v*(r2-r), f=t+u*(t1-t)+v*(t2-t)
      const rim=max(0,(abs(s)-.72)/.28)
      ink[j*stride+i]=1+.23*rim+.06*s-.065*sin(PI*f)-lift
    }
  }
}
function ribbon(steps,point,lift=0){
  let left,right
  for(let i=0;i<=steps;i++){
    const t=i/steps,l=[...point(t,-1),-1,t],r=[...point(t,1),1,t]
    if(i){
      triangle(left,right,l,lift)
      triangle(l,right,r,lift)
    }
    left=l
    right=r
  }
}
function cloud(zone,a,y,w,h,dir,tilt){
  function stroke(rows,lift=0){
    const last=rows.length-1
    function sample(v){
      const i=min(last-1,floor(v)),t=v-i
      const p=rows[max(0,i-1)],q=rows[i],r=rows[i+1],s=rows[min(last,i+2)]
      return q.map((x,j)=>{
        const m=(r[j]-p[j])/(i===0?1:2),n=(s[j]-x)/(i===last-1?1:2)
        return x+t*t*(3-2*t)*(r[j]-x)+t*(1-t)*((1-t)*m-t*n)
      })
    }
    ribbon(last*20,(t,side)=>{
      const v=t*last,[x,z,r]=sample(v)
      const [x1,z1]=sample(max(0,v-.002)),[x2,z2]=sample(min(last,v+.002))
      const angle=Math.atan2(z2-z1,x2-x1)
      const dx=x-sin(angle)*side*r,dz=z+cos(angle)*side*r
      return zone(a+dir*w*(dx*cos(tilt)-dz*sin(tilt)),y+h*(dz*cos(tilt)+dx*sin(tilt)))
    },lift)
  }
  stroke([[-.8,-.83,.006],[-.64,-.56,.085],[-.56,-.14,.14],[-.38,.29,.125],
    [.04,.64,.11],[.5,.63,.16],[.71,.34,.23],[.55,.06,.194],[.19,.015,.09],[.05,.19,.009]])
  if(abs(tilt)>.6){
    stroke([[.22,.05,.004],[.04,.006,.073],[-.13,.14,.112],[-.085,.36,.123],
      [.088,.41,.084],[.157,.29,.063],[.119,.218,.003]],.12)
  }else stroke([[-.51,.08,.01],[-.19,.28,.12],[.03,.24,.113],[.07,.09,.091],[-.11,-.065,.105],
    [-.4,-.1,.06],[-.55,-.2,.005]],.1)
  if(tilt>.2&&tilt<.5){
    stroke([[.25,.014,.002],[.36,-.18,.095],[.23,-.36,.14],[-.12,-.29,.18],
      [-.37,-.38,.17],[-.34,-.58,.108],[-.15,-.62,.06],[-.09,-.51,.007]])
  }else stroke([[-.35,-.07,.01],[-.15,-.26,.077],[-.17,-.57,.148],[-.39,-.79,.159],
    [-.61,-.82,.085],[-.75,-.65,.001]])
  stroke([[-.2,.47,.001],[.1,.65,.018],[.41,.68,.027],[.66,.5,.018],[.73,.26,.001]],.33)
}
cloud(arm,-.82,-.011,1.04,.056,1,.12)
cloud(arm,-1.05,-.108,1.21,.061,-1,-.82)
cloud(arm,-.72,-.212,1.37,.068,1,.33)
cloud(arm,-1.19,-.347,1.25,.071,-1,.69)
cloud(waist,-.81,.087,.86,.084,-1,-.12)
for(const [x,y,r,start,end,width] of [[2,-631,39,-1.54,4.64,37],[36,-652,25,-2.2,3.97,23],
  [-42,-607,21,-2.27,4.76,19],[-23,-658,36,.26,5.15,26]]){
  ribbon(160,(t,side)=>{
    const a=start+t*(end-start), radius=r*(1-.82*t)+side*width*(1-t)*.5
    return calf((x+radius*cos(a))/54-.47,(y+radius*sin(a)-18)/1000)
  })
}

// Convert the desired ink colour to a multiplier in linear light. Resolve
// coverage before encoding so filtered edges remain soft against pale skin.
const linear=x=>((x/255+.055)/1.055)**2.4
const encode=x=>round(255*(1.055*x**(1/2.4)-.055))
const base=[242,199,191]
const target=[120,139,175]
for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
  let n=0,tone=0
  for(let v=0;v<aa;v++)for(let u=0;u<aa;u++){
    const s=ink[(y*aa+v)*stride+x*aa+u]
    if(s){n++;tone+=s}
  }
  if(!n)continue
  const shade=1-tone/n+.04*sin(x*.13+y*.06)+.025*cos(y*.32-x*.06)
  for(let c=0;c<3;c++){
    const value=min(base[c],target[c]+shade*[100,73,46][c])
    const factor=linear(value)/linear(base[c])
    pixels[3*(y*size+1024+x)+c]=encode(1+(factor-1)*n/(aa*aa))
  }
}

// Fine brushed patina, shallow flecks of exposed primer and wiped streaks.
// Preserve painted vertex values elsewhere, especially the eyes and emissives.
const wear=new Float32Array(256*256)
let seed=54
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
for(let i=0;i<120;i++){
  const cx=256*random(),cy=256*random(),a=random()*.7-.35
  const length=i<30?10+random()*30:1+random()*5,depth=5+random()*25
  for(let y=-16;y<=16;y++)for(let x=-40;x<=40;x++){
    const k=((floor(cy)+y+256)%256)*256+(floor(cx)+x+256)%256
    const d=((x*cos(a)+y*sin(a))/length)**2+((y*cos(a)-x*sin(a))/.93)**2
    if(d<1)wear[k]=max(wear[k],depth*(1-d))
  }
}
for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
  const k=3*((y+512)*size+1024+x)
  const brush=sin(PI*y/4+sin(PI*x/32))+.7*cos(PI*y/32)
  const patina=round(2+brush+wear[(y%256)*256+x%256])
  pixels.set([255-patina,255-patina,255-round(patina*.82)],k)
}

// RGB PNG with an explicit sRGB rendering intent, including Node 20 support.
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
const header=Buffer.alloc(13),rows=Buffer.alloc((size*3+1)*size)
header.writeUInt32BE(size)
header.writeUInt32BE(size,4)
header.set([8,2],8)
for(let y=0;y<size;y++)pixels.copy(rows,y*(size*3+1)+1,y*size*3,(y+1)*size*3)
writeFileSync(new URL('../assets/jinx-paint.png',import.meta.url),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('sRGB',Buffer.from([0])),
  chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))
]))
