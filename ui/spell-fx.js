import { drawLegend } from './legend-fx.js'
import { drawMythic } from './mythic-fx.js'
import { TAU, at, shift, polar, clamp, interval, ease, pulse, randomAt, flare, diamond, glint, ring, crescent, filament, trail, arcBolt } from './fx-paint.js'

// Ground light and seal geometry remain behind the 3D actors. One-, two-
// and three-cost units gain halos, inlaid marks and moving satellites in turn.
function sigil(c,f){
  const {d,p,a,cost,orbits,ink,accent,radius,preview,detail,brightness}=f
  const foot=shift(f.caster||a,0,preview?d*1.06:d*.49)
  const r=d*radius*(.54+.46*ease(p/.34)+.11*interval(p,.33,1))
  const breathe=pulse(p,0,.23,.91)
  if(!breathe)return
  c.save()
  c.globalAlpha*=Math.sqrt(breathe)
  flare(c,foot,r*1.45,ink,.44,.86)
  c.translate(foot.x,foot.y)
  c.scale(r,(preview?.3:.49)*r)
  const center={x:0,y:0}
  const weight=Math.max(.013,1/r)
  c.rotate((f.seed%2===0?-1:1)*p*(cost>=4?1.2:2.3))
  ring(c,center,.89,1,ink,.115,.4)
  ring(c,center,.9,1,accent,weight*1.65)
  if(cost>1){
    ring(c,center,.78,1,ink,weight,.9)
    for(let i=0;i<cost+2;i++){
      const t=i*TAU/(cost+2)
      crescent(c,center,1,t,TAU/(cost+2)*.83,ink,1,.085)
      diamond(c,polar(center,.78,t),.14,.046,t,'#fff6c2')
    }
  }
  if(cost>=3){
    const n=orbits+3
    c.rotate(-p*2.2)
    for(let i=0;i<n;i++){
      const t=i*TAU/n
      diamond(c,polar(center,.64,t),.21,.08,t,ink+'9d')
      if(cost>=4) {
        c.strokeStyle=accent
        c.lineWidth=weight
        c.beginPath()
        for(const delta of [-1,0,1]){
          const pt=polar(center,delta===0?1.21:.93,t+delta*.14)
          c.lineTo(pt.x,pt.y)
        }
        c.stroke()
      }
    }
    if(cost>=5 && detail>.6){
      ring(c,center,1.12,1,accent,weight,.55)
      for(let i=0;i<n*5;i++){
        const t=i*TAU/(n*5)
        diamond(c,polar(center,1.05,t),i%5?.035:.065,.012,t,accent)
      }
    }
  }
  c.restore()
  // Rays rise from the sigil while charging, then dissolve from the roots.
  if(cost<3 || p>.59)return
  const height=d*(.52+brightness*1.32)*ease(p/.36)
  c.save()
  c.globalAlpha*=pulse(p,.02,.25,.59)*.58
  for(let i=0;i<orbits*2;i++){
    const t=i*Math.PI/orbits+p*.9
    const root=polar(foot,r*.77,t,.4)
    const top=shift(root,0,-height*(.5+randomAt(i,f.seed)*.5))
    const grad=c.createLinearGradient(root.x,root.y,top.x,top.y)
    grad.addColorStop(0,ink+'05')
    grad.addColorStop(.23,ink+'99')
    grad.addColorStop(1,accent+'00')
    c.fillStyle=grad
    c.fillRect(root.x-d*.064,top.y,d*.128,root.y-top.y)
    diamond(c,at(root,top,.54),height*.38,.014*d,Math.PI/2,accent)
  }
  c.restore()
}

function sparks(c,f){
  const {p,cost,d,ink,accent,detail,seed,sparks:n}=f
  const a=f.caster||f.a
  if(p<.30){
    const k=ease(p/.33)
    for(let i=0;i<Math.ceil(n*detail*.54);i++){
      const t=TAU*randomAt(i,seed)+k*1.47
      const root=shift(a,0,-.12*d)
      const r=(1.15-k)*(.45+randomAt(i+1,seed))*d
      diamond(c,polar(root,r,t),d*.16*k,d*.018,t,i%3?accent:'#ffffff',pulse(p,0,.17,.3))
    }
    return
  }
  const b=f.impact||f.b
  const t=interval(p,.30,.99)
  if(t<.52){
    flare(c,b,d*(.9+cost*.114)*(1-t),ink,.91,(1-t/.52)**2*.89)
    glint(c,b,d*(.62+cost*.086)*(1-t/.52)**2,accent,-.24)
  }
  const scale=(.5+cost*.13)*d
  for(let i=0;i<Math.ceil(n*detail);i++){
    const theta=randomAt(i,seed)*TAU
    const v=randomAt(i+12,seed)
    const k=clamp(t*(1.06+.55*v))
    if(k>=1)continue
    const pos=polar(b,scale*(.2+ease(k)*(.56+v)),theta,.81)
    pos.y+=scale*(k*k-.53*k)
    const alpha=(1-k)**.72
    const hue=i%4===1?'#fff8de':i%2?ink:accent
    diamond(c,pos,scale*(.026+.195*alpha**3),scale*(.011+v*.014),theta,hue,alpha)
    if(i%5===0 && cost>=3)glint(c,pos,d*.119*alpha,'#fff6c4',theta+3*k)
  }
}

const centered=new Set(['spark','spin','axe','ward','sunshield','blades','guard','coil','wings','nova','pulse','tentacles','hunt'])
const shielded=new Set(['ward','guard','sunshield','prism','rampart','coil'])
const heavy=new Set(['judgement','slam','breaker','cannon','crush','bomb','scatter','tentacles','web','vial','nova','echo'])
const swings=new Set(['spin','axe','scissor','cleave','blades','reaper','cuts','punch','fang','crush','breaker'])
const bursts={salvo:6,twin:2,cards:3,flock:8,scatter:3,volley:8,rockets:6,swarm:4,echo:3}
const selfCast=f=>centered.has(f.gesture)||f.gesture==='rampart'||(f.id===47&&!f.proc)
function ground(c,f){
  const {p,d,b,ink,accent,radius,gesture:k}=f
  const center=f.impact
  if(heavy.has(k)||k==='mist'||k==='vortex'){
    const t=interval(p,.19,.98),r=d*radius*(.26+ease(t)*1.11)
    const aim=shift(center,0,d*.26)
    c.save()
    c.globalAlpha*=pulse(t,0,.21,1)
    flare(c,aim,r*1.27,ink,.68,.7)
    ring(c,aim,r,.65,ink,.073*d,.5)
    ring(c,aim,r*.94,.65,accent,.021*d)
    for(let j=0;j<7;j++){
      const angle=j*TAU/7+1.65*t
      if(k==='web'){
        filament(c,[aim,polar(aim,r,angle,.65)],.015*d,accent)
        for(const rad of [.41,.72,1])filament(c,[polar(aim,r*rad,angle,.65),polar(aim,r*rad*.82,angle+TAU/14,.65),polar(aim,r*rad,angle+TAU/7,.65)],d*.012,ink)
      }else if(k==='mist'||k==='vortex') {
        crescent(c,aim,r*(1-j/12),angle+t*2,1.25,ink,.63,.12)
      }else if(f.cost>2){
        const end=polar(aim,r,angle,.65)
        filament(c,[polar(aim,r*.4,angle,.65),polar(aim,r*.68,angle+.16,.65),end],.02*d,ink)
      }
    }
    c.restore()
  }
  if(k==='echo'||k==='comet'||k==='salvo'||k==='judgement'){
    const alpha=pulse(p,0,.26,.54),r=d*(.85-interval(p,0,.33)*.33)
    ring(c,b,r,1,ink,d*.025,alpha)
    for(let i=0;i<4;i++)diamond(c,polar(b,r,i*TAU/4+p),.19*d,.031*d,i*TAU/4+p,accent,alpha)
  }
}

function shield(c,f){
  const {d,p,ink,accent,gesture:k}=f
  const t=interval(p,.11,.99),a=f.impact
  if(!t)return
  const r=d*(f.preview?1.32:.8)*(.2+.8*ease(3.2*t))
  c.save()
  c.globalAlpha*=pulse(t,0,.25,1)
  const grad=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r)
  grad.addColorStop(0,ink+'00')
  grad.addColorStop(.72,ink+'14')
  grad.addColorStop(.93,ink+'67')
  grad.addColorStop(1,accent+'a8')
  c.fillStyle=grad
  c.beginPath()
  c.arc(a.x,a.y,r,0,TAU)
  c.fill()
  ring(c,a,r,1,accent,d*.021)
  const n=k==='sunshield'?12:6
  for(let i=0;i<n;i++){
    const angle=i*TAU/n+t*.98
    if(k==='coil')arcBolt(c,polar(a,r,angle),polar(a,r*1.15,angle+.5),d,ink,i)
    else if(k==='sunshield')diamond(c,polar(a,r*1.1,angle),r*.275,r*.059,angle,accent)
    else crescent(c,a,r*1.08,angle,.79,ink,1,.088)
  }
  if(k==='rampart'||k==='guard'||k==='ward'){
    const dir=Math.atan2(f.b.y-f.a.y,f.b.x-f.a.x)
    c.translate(a.x,a.y)
    c.rotate(dir)
    c.scale(r,r)
    for(let j=-1;j<=1;j++){
      const phi=j*.58
      const root=polar({x:0,y:0},.92,phi)
      const pts=Array.from({length:7},(_,n)=>polar(root,.302,n*TAU/6))
      filament(c,pts,.017,accent)
    }
  }
  c.restore()
}

function blades(c,f){
  const {a,b,p,d,gesture:k,ink,accent,castNo}=f
  const theta=Math.atan2(b.y-a.y,b.x-a.x)
  const dual=k==='scissor'||k==='fang'||k==='crush'||k==='blades'
  const count=dual?2:k==='punch'||k==='cuts'?3:k==='spin'?2:1
  const center=k==='spin'||k==='blades'||k==='axe'?a:b
  for(let i=0;i<count;i++){
    const t=interval(p,.08+(dual?0:i*.12),.74+(dual?0:i*.09))
    if(!t||t>=1)continue
    const dir=i%2?-1:1
    c.save()
    c.globalAlpha*=pulse(t,0,.27,1)
    const r=d*(k==='spin'||k==='reaper'?1.24:k==='punch'?.48:.86)*(.5+ease(t*2)*.65)
    const angle=theta+(k==='spin'||k==='axe'?i*Math.PI+t*4.7:
      dual?(1-t)*dir*2.25:(ease(t)-.5)*dir*3+i*1.27)
    crescent(c,center,r,angle,k==='spin'?3:2,ink,k==='spin'?.56:.95,.19)
    crescent(c,center,r*1.12,angle-.24,1.52,accent,k==='spin'?.56:.95,.043)
    if(k==='reaper'||k==='cleave'||k==='breaker'){
      const path=at(a,b,ease(t*2))
      filament(c,[a,path],.091*d,accent)
      if(k==='reaper'&&castNo%2===1){
        for(let n=1;n<9;n++)ring(c,at(a,path,n/9),d*.11,n%2?.38:1,ink,.021*d)
      }
      if(k==='breaker')for(const side of [-1,1])filament(c,[b,shift(b,side*d*ease(t)*1.7)],d*.064,ink)
    }
    if(k==='fang')for(let j=0;j<4;j++){
      const v=angle+(j-1.5)*.37
      diamond(c,polar(b,r*.69,v),r*.26,r*.07,v,'#ffefbf')
    }
    c.restore()
  }
}

function missiles(c,f){
  const {a,b,d,ink,accent,p,gesture:k,targets,detail}=f
  const n=k==='volley'&&f.id===47?3:bursts[k]||1
  const count=n>4?Math.max(3,Math.round(n*detail)):n
  const flying=['rockets','scatter','bomb','vial','cannon','volley','swarm'].includes(k)
  const wide=['cards','flock','swarm','twin','echo'].includes(k)
  const list=[b,...targets]
  for(let i=0;i<count;i++){
    const t=(p-(count>1?i/count*.35:.025))/.285
    if(t<=0||t>=1.67)continue
    const dest=list[i%list.length], side=i%2?1:-1
    const curve=(flying?1:wide?.6:.17)*d
    const path=v=>{
      const j=at(a,dest,v,curve*(.67+i%3*.26)*(wide?side:1))
      j.x+=Math.sin(v*Math.PI)*(wide||flying?side*(.21+i%4*.15):0)*d
      return j
    }
    const color=k==='cards'?['#3bcaff','#ff424b','#ffd847'][i]:i%2?accent:ink
    const w=d*(k==='cards'?.088:k==='salvo'?.031:count>1?.056:.09)
    trail(c,path,t,.61,w,color,accent,k==='cards'?'card':k==='comet'||k==='shuriken'?'star':'orb')
    if(t>=1)continue
    const pos=path(t)
    if(k==='flock'){
      for(const s of [-1,1])crescent(c,shift(pos,s*d*.12),d*.18,-1.57+s*.7*Math.sin(13*t),2.3,color,.75,.41)
    }else if(k==='swarm'||k==='bomb'||k==='vial'){
      ring(c,pos,d*.127,1,accent,d*.026)
      for(let j=0;j<6;j++)diamond(c,polar(pos,d*.165,t*6+j*TAU/6),d*.061,d*.022,j*TAU/6+t*6,ink)
    }else if(k==='echo') {
      // Head, shoulders and trailing silhouette of a time echo.
      flare(c,shift(pos,0,-.32*d),.21*d,accent)
      crescent(c,pos,.35*d,t*3.5,3.2,ink)
      diamond(c,pos,.38*d,.14*d,1.3,ink,.63)
    }
  }
}

function talent(c,f){
  const {a,b,d,p,ink,accent,gesture:k,targets,seed}=f
  if(f.layer==='under')return ground(c,f)
  if(shielded.has(k)) {
    if(k==='prism'||k==='rampart')missiles(c,f)
    return shield(c,f)
  }
  if(swings.has(k))return blades(c,f)
  const t=interval(p,.14,.93)
  const alpha=pulse(t,0,.23,1)
  const dest=f.impact
  const list=[b,...targets]
  if(k==='spark'||k==='chain'){
    for(const end of list.slice(0,5))arcBolt(c,a,end,d,ink,seed,alpha)
    if(k==='spark')ring(c,a,d*ease(t),.62,accent,d*.035,alpha)
  }else if(k==='judgement'||k==='slam') {
    const drop=(1-ease(interval(p,.02,.36)))*3.1
    c.save()
    c.globalAlpha*=pulse(p,.03,.25,.81)
    c.translate(b.x,b.y-d*drop)
    c.scale(d,d)
    c.rotate(.18)
    flare(c,{x:0,y:-.8},.7,ink,2.2,.6)
    diamond(c,{x:0,y:-1.03},1.18,.17,1.57,ink)
    diamond(c,{x:0,y:-.86},1,.064,1.57,'#ffffff')
    diamond(c,{x:0,y:-1.71},k==='slam'?.65:.49,k==='slam'?.28:.09,0,accent)
    diamond(c,{x:0,y:-2.01},.46,.059,1.57,accent)
    glint(c,{x:0,y:-1.71},.4,'#fff3b3',.63)
    for(const dir of [-1,1])crescent(c,{x:dir*.28,y:-2.01},.34,1.6-dir*.59,2.4,ink)
    c.restore()
  }else if(k==='tentacles'||k==='briar'||k==='wings'||k==='nova'){
    c.save()
    c.globalAlpha*=alpha
    const n=k==='wings'?6:k==='tentacles'?5:4
    for(let i=0;i<n;i++){
      const dir=i%2?1:-1
      const r=d*(.25+ease(t*2))*(.97+.19*(i%3))
      const angle=k==='wings'?-1.57+dir*(.8+.16*i):i*TAU/n+t*.5
      const tip=polar(dest,r,angle,k==='wings'?1:.72)
      const mid=shift(at(dest,tip,.55),dir*r*.19,-r*(k==='tentacles'?.96:.43))
      c.beginPath()
      c.moveTo(dest.x,dest.y)
      c.quadraticCurveTo(mid.x,mid.y,tip.x,tip.y)
      c.quadraticCurveTo(mid.x-dir*.38*r,mid.y+r*.43,dest.x,dest.y)
      c.fillStyle=ink+'a3'
      c.strokeStyle=accent
      c.lineWidth=d*.016
      c.fill()
      c.stroke()
      glint(c,tip,d*.17,accent)
    }
    c.restore()
  }else if(k==='drain'||k==='heal'||k==='hex'||k==='pulse'){
    c.save()
    c.globalAlpha*=alpha
    for(let i=0;i<3;i++){
      const v=(t*1.4+i/3)%1
      const pos=polar(dest,d*(.6+.24*t),t*5+TAU*i/3,.58)
      if(k==='heal'||k==='pulse'){
        pos.y-=v*d
        diamond(c,pos,d*.135,d*.034,0,accent)
        diamond(c,pos,d*.135,d*.034,1.57,accent)
      }else if(k==='drain'){
        trail(c,n=>at(b,a,n,d*.33*(i-1)),v,.6,.07*d,ink,accent)
      }else crescent(c,pos,d*.43,TAU*i/3-t*2,3,ink)
    }
    c.restore()
  }else if(k==='comet'||k==='wave'){
    const span=k==='comet'?4:3
    for(let i=0;i<span;i++){
      const end=i===0?b:k==='wave'?(targets[i-1]||b):i%2?(targets[(i-1)/2]||a):b
      const start=i===0?a:k==='wave'?(list[i-1]||b):i%2?b:(targets[(i-2)/2]||a)
      const v=(p-i*.177)/.267
      if(v<=0 || v>1.78)continue
      const path=q=>at(start,end,q,d*(i%2?-.45:.68))
      trail(c,path,v,.7,d*.088,i%2?accent:ink,accent,k==='comet'?'star':'orb')
      if(k==='wave'&&v<1)crescent(c,path(v),d*.46,1.3+v,2.9,ink,.85,.42)
    }
  }else missiles(c,f)
}

function paint(c,fn,f){
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  fn(c,f)
  c.restore()
}

export function drawSpell(under,over,params){
  const {p,d,cost}=params
  if(!(p>0 && p<1 && d>0))return
  const f={...params,layer:'under'}
  f.impact=selfCast(f)?f.landing||f.a:f.b
  const paintSkill=cost===6?drawMythic:cost===5?drawLegend:talent
  paint(under,sigil,f)
  paint(under,paintSkill,f)
  f.layer='over'
  paint(over,paintSkill,f)
  if(f.allies?.length && p>.19 && p<.82){
    const t=interval(p,.19,.82),start=f.forge||f.landing||f.a
    over.save()
    for(const ally of f.allies){
      if(ally!==start)trail(over,k=>at(start,ally,k,d*.4),t*2.1,.54,.053*d,f.ink,f.accent)
      if(t>.32)ring(over,ally,.71*d*ease(t*2),1,f.accent,.026*d,pulse(t,.32,.52,1))
    }
    over.restore()
  }
  paint(over,sparks,f)
}

export function drawProc(c,e,a,b,d,p,points){
  c.save()
  c.lineCap=c.lineJoin='round'
  const fade=pulse(p,0,.28,1)
  c.globalAlpha*=fade
  if(e.proc==='ray'){
    const dist=Math.hypot(b.x-a.x,b.y-a.y)
    const end=at(a,b,Math.min(1.7,(dist+d*.76)/Math.max(1,dist)))
    filament(c,[a,end],.105*d,'#8763ff')
    filament(c,[a,end],.038*d,'#87fdff')
    flare(c,b,d*.31,'#ac80ff')
  }else if(e.proc==='spark'){
    if(e.hero.id===0)ring(c,a,d*ease(p),.7,e.ink,d*.029)
    for(const pt of [b,...(e.targets||[]).map(k=>points[k])])arcBolt(c,a,pt,d,e.ink,e.from+e.to)
  }else if(['axe','smash','bleed','chain','mace'].includes(e.proc)){
    crescent(c,b,d*.83,Math.atan2(b.y-a.y,b.x-a.x)+p*3-1,2.22,e.ink,.72)
  }else trail(c,t=>at(a,b,t,.24*d),p*1.62,.61,.059*d,e.ink,e.accent)
  c.restore()
}
