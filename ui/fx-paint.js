// All effect geometry is a pure function of replay time. No timer, physics
// accumulator or random state is advanced by a draw or a resize.
export const TAU=Math.PI*2
export const clamp=t=>Math.min(1,Math.max(0,t))
export const interval=(t,l,r)=>clamp((t-l)/(r-l))
export const ease=t=>1-(1-clamp(t))**3
export const pulse=(t,l,peak,r)=>interval(t,l,peak)*(1-interval(t,peak,r))
export const at=(a,b,t,bend=0)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-4*bend*t*(1-t)})
export const shift=(a,x=0,y=0)=>({x:a.x+x,y:a.y+y})
export const polar=(a,r,theta,h=1)=>shift(a,r*Math.cos(theta),r*h*Math.sin(theta))
export const randomAt=(i,seed)=>{
  let n=Math.imul(i+17,0x45d9f3b)^Math.imul(seed+113,0x6c8e9cf5)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}

export function flare(c,a,r,ink,ratio=1,alpha=1){
  if(!(r>0&&alpha>0))return
  c.save()
  c.globalAlpha*=clamp(alpha)
  c.translate(a.x,a.y)
  c.scale(1,ratio)
  const fill=c.createRadialGradient(0,0,0,0,0,r)
  fill.addColorStop(0,'#ffffef')
  fill.addColorStop(.12,ink+'e0')
  fill.addColorStop(.4,ink+'58')
  fill.addColorStop(1,ink+'00')
  c.fillStyle=fill
  c.fillRect(-r,-r,2*r,2*r)
  c.restore()
}

export function diamond(c,a,len,w,angle,ink,alpha=1){
  if(!(len>0&&w>0&&alpha>0))return
  const x=Math.cos(angle),y=Math.sin(angle)
  const prev=c.globalAlpha
  c.globalAlpha*=clamp(alpha)
  c.fillStyle=ink
  c.beginPath()
  c.moveTo(a.x-x*len,a.y-y*len)
  c.lineTo(a.x-y*w,a.y+x*w)
  c.lineTo(a.x+x*len,a.y+y*len)
  c.lineTo(a.x+y*w,a.y-x*w)
  c.closePath()
  c.fill()
  c.globalAlpha=prev
}
export function glint(c,a,r,ink,rot=0){
  diamond(c,a,r,r*.094,rot,ink)
  diamond(c,a,r*.56,r*.09,rot+Math.PI/2,'#fffde6')
  diamond(c,a,r*.23,r*.14,rot,'#ffffff')
}

export function ring(c,a,r,h,ink,w,alpha=1,l=0,end=TAU){
  if(!(r>0&&w>0&&alpha>0))return
  const prev=c.globalAlpha
  c.globalAlpha*=clamp(alpha)
  c.strokeStyle=ink
  c.lineWidth=w
  c.beginPath()
  c.ellipse(a.x,a.y,r,r*h,0,l,end)
  c.stroke()
  c.globalAlpha=prev
}

export function filament(c,list,w,ink,alpha=1){
  if(!(w>0&&alpha>0)||list.length<2)return
  c.save()
  c.globalAlpha*=clamp(alpha)
  c.beginPath()
  c.moveTo(list[0].x,list[0].y)
  for(let i=1;i<list.length;i++)c.lineTo(list[i].x,list[i].y)
  c.strokeStyle=ink+'55'
  c.lineWidth=w*2.8
  c.stroke()
  c.strokeStyle=ink
  c.lineWidth=w
  c.stroke()
  c.strokeStyle='#fffdec'
  c.lineWidth=Math.max(.48,w*.32)
  c.stroke()
  c.restore()
}

// Tapered, curving brush trail. Vary the path in both axes for fan volleys.
export function trail(c,fn,t,tail,w,ink,accent,kind='orb'){
  const head=clamp(t),lo=clamp(t-tail)
  if(head<=lo || w<=0)return
  const pts=[]
  for(let i=0;i<=10;i++) pts.push(fn(lo+(head-lo)*i/10))
  const tip=pts[10],origin=pts[0]
  const angle=Math.atan2(tip.y-pts[9].y,tip.x-pts[9].x)
  const fill=c.createLinearGradient(origin.x,origin.y,tip.x,tip.y)
  fill.addColorStop(0,ink+'00')
  fill.addColorStop(.52,ink+'c0')
  fill.addColorStop(.88,accent)
  fill.addColorStop(1,'#fffff2')
  const scale=1-interval(t,1,1+tail)
  c.save()
  c.globalAlpha*=scale
  for(const n of [2.3,1,.32]){
    c.fillStyle=n>2?ink+'40':n<1?'#fffee1':fill
    c.beginPath()
    for(const dir of [-1,1])for(let j=0;j<=10;j++) {
      const i=dir<0?j:10-j,b=pts[i],a=pts[i-1]||pts[1]
      const size=w*n*(i/10)**1.2*dir/Math.max(.01,Math.hypot(a.x-b.x,a.y-b.y))
      c.lineTo(b.x+(a.y-b.y)*size,b.y+(b.x-a.x)*size)
    }
    c.closePath()
    c.fill()
  }
  if(t<1.08){
    flare(c,tip,w*5.5,ink)
    if(kind==='card'){
      c.translate(tip.x,tip.y)
      c.rotate(angle+t*6)
      c.fillStyle=ink
      c.strokeStyle='#fff5bd'
      c.lineWidth=w*.27
      c.fillRect(-w*1.4,-w*2.1,w*2.8,w*4.2)
      c.strokeRect(-w*1.4,-w*2.1,w*2.8,w*4.2)
      diamond(c,{x:0,y:0},w*1.4,w*.7,1.57,'#ffffff')
    }else if(kind==='star'){
      glint(c,tip,w*4.5,accent,t*7)
      glint(c,tip,w*2.6,'#fffdee',t*7+.785)
    }else diamond(c,tip,w*2.6,w,angle,'#fffbea')
  }
  c.restore()
}

// Sharp crescent, with a softer band outside and a gold inner cutting edge.
export function crescent(c,a,r,angle,sweep,ink,h=1,width=.22){
  if(r<=0)return
  c.save()
  c.translate(a.x,a.y)
  c.scale(1,h)
  c.rotate(angle)
  c.scale(r,r)
  const l=-sweep*.5,end=-l
  for(const k of [1.75,1,.28]){
    c.beginPath()
    c.arc(0,0,1,l,end)
    for(let i=20;i>=0;i--){
      const t=i/20,q=1-width*k*Math.sin(t*Math.PI),v=l+sweep*t
      c.lineTo(Math.cos(v)*q,Math.sin(v)*q)
    }
    c.closePath()
    c.fillStyle=k>1?ink+'48':k===1?ink:'#fffce0'
    c.fill()
  }
  c.restore()
}

export function arcBolt(c,a,b,d,ink,seed,alpha=1){
  const dir=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2
  const pts=[a]
  for(let i=1;i<8;i++)pts.push(polar(at(a,b,i/8),d*(randomAt(i,seed)-.5)*.4,dir))
  filament(c,[...pts,b],d*.043,ink,alpha)
}
