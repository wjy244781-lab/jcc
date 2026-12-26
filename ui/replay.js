import { actorId } from './appearance.js'
import { battleStage } from './stage.js'
import { HEROES } from '../game/content.js'

// Each faction has a different spell ink. Teams keep the same life-bar colors
// through movement, leaps and side switches.
const inks = ['#77ffdc','#ff8159','#55cbff','#ffda76','#db8dff','#abf2ff','#b5fb68','#b8a3ff','#ffc474','#8fbcff']
const colorOf = h => inks[h.traits[0]%inks.length]
function castShape(u) {
  if (u.id===32) return u.back?'rain':'beam'
  if (u.id===37 || u.id===43) return u.back?'rain':'nova'
  if ([5,20,21,53,57].includes(u.id)) return 'beam'
  if ([0,1,3,11,19,27,28,36,44,50,51,60].includes(u.id)) return 'nova'
  if ([7,13,23,26,31,39,41,42,46,54,55,56,61].includes(u.id)) return 'rain'
  return 'single'
}
const tau = Math.PI*2
const clamp = n => Math.max(0,Math.min(1,n))
const mix = (a,b,k) => a + (b-a)*k
const smooth = k => k*k*(3-2*k)
const rate = n => Math.max(.1,Math.min(12,Number(n)||1))

function token(u) {
  const el = document.createElement('div')
  el.className = 'yh-token' + (u.side ? ' is-foe' : '')
  el.innerHTML = `<div class="yh-foot"></div>
    <div class="yh-grade">${'★'.repeat(u.star)}</div>
    <div class="yh-gauge">
      <span><i class="yh-life"></i><i class="yh-protect"></i></span>
      <span><i class="yh-power"></i></span>
    </div>
    ${u.mutation!=null?'<i class="yh-awake"></i>':''}`
  return {
    el, life:el.querySelector('.yh-life'), shield:el.querySelector('.yh-protect'),
    mana:el.querySelector('.yh-power'), gauge:el.querySelector('.yh-gauge'),
    death:Infinity, lastHit:-2, lastAct:-2, motion:null, lastTransform:'',heading:u.side?.35:Math.PI-.35,turnedAt:-1
  }
}

// The replay clock is the only source of motion. Pausing freezes everything,
// including the lifetime of particles and damage labels.
function compile(frames) {
  const cues = []
  for (const f of frames) {
    const numbers = new Map()
    const casts = new Set(f.events.filter(e=>e.type==='cast').map(e=>e.from))
    for (const e of f.events) {
      const a = f.units[e.from], b = f.units[e.to]
      const h = HEROES[a.id], cast = e.type === 'cast'
      const ink = cast || casts.has(e.from) ? colorOf(h) : a.side ? '#ff9e6b' : '#8fffea'
      const args = {a:a.pos,b:b.pos,from:e.from,to:e.to,ink,hero:h,shape:castShape(a),reach:a.back?h.back?.range:h.range}
      if (e.type === 'attack' || cast) {
        // A short windup puts the projectile at its destination when HP changes.
        const windup = cast ? .19 : .145
        cues.push({...args, type:'strike', start:f.t-windup, life:windup+.16, windup, cast})
        if (cast) cues.push({...args, type:'seal', start:f.t-.17, life:.86})
      } else if (e.type === 'death') {
        cues.push({...args,type:'death',start:f.t,life:.58})
      } else if (['hit','shield','heal'].includes(e.type)) {
        const id = e.to + e.type
        let n = numbers.get(id)
        if (!n) {
          n = {...args,type:e.type,start:f.t,life:.71,crit:false,amount:0,magic:false,spell:false}
          numbers.set(id,n)
        }
        n.amount += e.amount
        n.crit ||= e.crit
        n.magic ||= e.magic
        n.spell ||= casts.has(e.from)
        if (casts.has(e.from)) n.ink = ink
      }
    }
    cues.push(...numbers.values())
  }
  return cues.sort((a,b)=>a.start-b.start)
}

function disc(c,x,y,r,color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}

function glow(c,x,y,r,color) {
  const fill = c.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,'#fffbd8')
  fill.addColorStop(.25,color+'bd')
  fill.addColorStop(1,color+'00')
  disc(c,x,y,r,fill)
}

function star(c,x,y,r,color) {
  c.save()
  c.translate(x,y)
  c.fillStyle = color
  c.beginPath()
  for (let i=0;i<8;i++) {
    const angle = i*tau/8, radial = i%2 ? r*.25 : r
    c.lineTo(Math.cos(angle)*radial*.76,Math.sin(angle)*radial)
  }
  c.fill()
  c.restore()
}

function oval(c,x,y,r,aspect,color,width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.ellipse(x,y,r,r*aspect,0,0,tau)
  c.stroke()
}

function text(c,label,x,y,size,color,skill=false) {
  c.save()
  c.font = skill ? `700 ${size}px "Noto Serif CJK SC","Songti SC",serif` : `italic 900 ${size}px Arial,sans-serif`
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (skill) {
    const w = c.measureText(label).width*.5+size
    const fill = c.createLinearGradient(x-w,0,x+w,0)
    fill.addColorStop(0,'#04101a00')
    fill.addColorStop(.19,'#04101adb')
    fill.addColorStop(.81,'#04101adb')
    fill.addColorStop(1,'#04101a00')
    c.fillStyle = fill
    c.fillRect(x-w,y-size*.73,2*w,size*1.43)
    for(const s of [-1,1]) star(c,x+s*w*.83,y,size*.23,color)
  }
  c.lineWidth = Math.max(2,size*.18)
  c.strokeStyle = '#061421ed'
  c.strokeText(label,x,y)
  c.fillStyle = color
  c.fillText(label,x,y)
  c.restore()
}

// A slightly asymmetric tapered crescent for sword attacks.
function slash(c,x,y,angle,size,ink,p) {
  c.save()
  c.translate(x,y)
  c.rotate(angle-.72+p*1.75)
  c.scale(size,size)
  c.fillStyle = ink
  c.beginPath()
  c.moveTo(-.5,-.56)
  c.quadraticCurveTo(.89,-.15,-.22,.59)
  c.quadraticCurveTo(.39,-.2,-.5,-.56)
  c.fill()
  c.strokeStyle='#fff9db'
  c.lineWidth=.028
  c.beginPath()
  c.moveTo(-.49,-.55)
  c.quadraticCurveTo(.89,-.15,-.21,.59)
  c.stroke()
  c.restore()
}

function strike(c,e,a,b,d,age) {
  const p = clamp(age/e.windup)
  const alpha = 1-clamp((age-e.windup)/.16)
  const dx=b.x-a.x, dy=b.y-a.y, dist=Math.hypot(dx,dy)
  const angle = Math.atan2(dy,dx)
  const beam = e.cast && e.shape==='beam'
  const melee = !beam && dist < d*2.05 && (!e.cast || e.reach<=2)
  c.save()
  c.globalAlpha = alpha
  if (melee) {
    if(p>.3) slash(c,b.x,b.y,angle,e.cast?d*1.65:d,e.ink,(p-.3)/.7)
  } else if (dist>0) {
    const travel = beam ? Math.min(1.3,p*2) : p
    const tail = beam ? 0 : Math.max(0,p-.56)
    const arc = beam ? 0 : Math.min(d*.5,dist*.11)
    const x=mix(a.x,b.x,travel), y=mix(a.y,b.y,travel)-arc*Math.sin(travel*Math.PI)
    const trail = c.createLinearGradient(a.x+dx*tail,a.y+dy*tail,x,y)
    trail.addColorStop(0,e.ink+'00')
    trail.addColorStop(.62,e.ink)
    trail.addColorStop(1,'#fffbdd')
    c.beginPath()
    for(let i=0;i<=8;i++){
      const t = mix(tail,travel,i/8)
      c.lineTo(a.x+dx*t,a.y+dy*t-arc*Math.sin(t*Math.PI))
    }
    c.lineCap='round'
    c.strokeStyle=e.ink+'70'
    c.lineWidth=d*(beam?.21:e.cast?.134:.08)
    c.stroke()
    c.strokeStyle=trail
    c.lineWidth=d*(beam?.084:e.cast?.055:.033)
    c.stroke()
    glow(c,x,y,d*(e.cast?.36:.22),e.ink)
    star(c,x,y,d*(e.cast?.19:.095),'white')
  }
  c.restore()
}

// Each faction writes a separate spell pattern inside its summoning circle.
function motif(c,hero,r,p,color) {
  c.save()
  c.scale(r,r)
  c.rotate(p*1.15)
  c.strokeStyle=color
  c.fillStyle=color+'8a'
  c.lineWidth=.028
  const family=hero.traits[0]%inks.length
  const n=[4,8,3,6,4,6,8,5,8,5][family]||12
  for(let i=0;i<n;i++) {
    c.rotate(tau/n)
    c.beginPath()
    if(family===0) { // Wind blades
      c.moveTo(-.45,-.74)
      c.quadraticCurveTo(.88,-.6,.4,.3)
      c.quadraticCurveTo(.55,-.45,-.45,-.74)
    } else if (family===1) { // Flame licks
      c.moveTo(-.17,-.32)
      c.quadraticCurveTo(.03,-.54,-.12,-.84)
      c.quadraticCurveTo(.3,-.45,.12,-.29)
    } else if(family===2) { // Rippling tides
      c.arc(.19,0,.58,0,Math.PI)
      c.arc(.11,0,.48,Math.PI,0,true)
    } else if(family===3 || family===20) { // Golden spears
      c.moveTo(.4,0); c.lineTo(.67,-.08); c.lineTo(.93,0); c.lineTo(.67,.08)
      c.closePath()
    } else if(family===4) { // Twin crescents
      c.arc(0,0,.8,-.74,.74)
      c.quadraticCurveTo(.75,0,.8*Math.cos(.74),-.8*Math.sin(.74))
    } else if(family===5) { // Ice crystals
      c.moveTo(.12,0); c.lineTo(.82,0)
      c.moveTo(.68,-.17); c.lineTo(.5,0); c.lineTo(.68,.17)
    } else if(family===6) { // Lotus petals
      c.ellipse(.49,0,.32,.125,0,0,tau)
    } else if(family===7) { // Branching lightning
      c.moveTo(.14,0); c.lineTo(.52,-.16); c.lineTo(.48,.04); c.lineTo(.91,-.09)
      c.lineTo(.4,.17); c.lineTo(.47,-.02); c.closePath()
    } else if(family===8) { // Brass cog
      c.moveTo(.6,-.25); c.lineTo(.6,-.14); c.lineTo(.82,-.12)
      c.lineTo(.82,.12); c.lineTo(.6,.14); c.lineTo(.6,.25)
    } else { // Interlocking star
      c.moveTo(.79,0); c.lineTo(.79*Math.cos(2*tau/n),.79*Math.sin(2*tau/n))
    }
    if(family!==5 && family!==9)c.fill()
    c.stroke()
  }
  c.restore()
}

// Rotating rings underneath the board pieces and a tracery of radial runes.
function seal(c,e,a,b,d,p) {
  const kind = e.shape
  const center = ['self','nova','all'].includes(kind) ? a : b
  const wide = ['self','nova','wave','ring','rain','all'].includes(kind)
  const radius = d*(wide ? 2.12 : 1.38)*(.35+Math.pow(p,.5)*.7)
  c.save()
  c.globalAlpha=Math.sin(Math.PI*Math.pow(p,.68))*.92
  c.translate(center.x,center.y+d*.22)
  c.scale(1,.68)
  c.rotate(p*(e.from%2===0?1:-1))
  glow(c,0,0,radius*1.22,e.ink)
  motif(c,e.hero,radius,p,e.ink)
  oval(c,0,0,radius,1,e.ink,d*.028)
  oval(c,0,0,radius*.87,1,'#fff5cd',d*.011)
  for(let i=0;i<8;i++){
    star(c,radius*.94,0,d*(i%2?.058:.108),'#fff4b7')
    c.rotate(tau/8)
  }
  c.restore()
}

function impact(c,e,b,d,p) {
  const out = e.type==='death', heal = e.type==='heal', block=e.type==='shield'
  const ink = heal ? '#75ffac' : block ? '#fff8c1' : out ? '#fff0bc' : e.ink
  const life = out ? 1 : .58
  if (p>=life || (heal && e.amount<20)) return
  const t = p/life
  c.save()
  c.globalAlpha=(1-t)**1.25
  c.translate(b.x,b.y)
  if (out || block || e.spell || e.crit) {
    const radius=d*(.26+.7*t)
    oval(c,0,0,radius,block?1:.68,ink,d*.038)
    glow(c,0,0,d*.67,ink)
  }
  const n=out?16:e.spell?9:5
  for(let i=0;i<n;i++){
    const angle=i*tau/n+e.to
    const s=d*(.28+t*(.23+(i%4)*.11))
    const x=Math.cos(angle)*s
    const y=Math.sin(angle)*s - (out||heal ? t*d*.6 : 0)
    star(c,x,y,d*(out?.13:.075),i%2 ? ink : '#fff1bc')
  }
  c.restore()
}

// Reserve label space once, rather than asking the browser for text metrics
// every frame or pushing a flying damage number around as new casts appear.
function placeLabels(cues,points,d,width,height) {
  const reserved=[]
  for (const e of cues) {
    const skill=e.type==='seal'
    if (!skill && (!e.amount || (e.type==='heal' && e.amount<12))) continue
    const damage=e.type==='hit', shield=e.type==='shield'
    const color = skill ? e.ink : e.crit ? '#ffe25e' : !damage ? shield ? '#fffbd5' : '#85ffae' :
      e.magic ? '#94eaff' : '#ffcd91'
    const str = skill ? e.hero.skill : (damage?'':'+') + e.amount + (e.crit?'!':'')
    const size = skill ? Math.max(12,d*.265) : Math.max(11,d*(e.crit?.37:e.spell?.318:.275))
    const b = points[skill ? e.a : e.b]
    const side = skill ? 0 : damage ? 1 : -1
    const lift = b.y < d*1.5 ? 1 : -1
    const w = size*(skill ? .5*str.length+.9 : .32*str.length+.18)
    const h = size*(skill ? .76 : .6)
    const x = Math.min(width-w, Math.max(w,b.x+side*d*.47))
    const desired = b.y+lift*d*(skill ? .98 : shield ? 1.09 : .76)
    let y=desired
    for(let i=reserved.length-1;i>=0;i--) if(reserved[i].until<=e.start) reserved.splice(i,1)
    for(const offset of [0,-1,1,-2,2,-3,3]) {
      const test=desired+offset*size*1.38
      if(test<h || test>height-h) continue
      if(!reserved.some(r=>Math.abs(r.x-x)<r.w+w && Math.abs(r.y-test)<r.h+h)) {
        y=test
        break
      }
    }
    y=Math.max(h,Math.min(height-h,y))
    e.label={x,y,str,color,size,skill,lift}
    reserved.push({x,y,w,h,until:e.start+e.life*.87})
  }
}

function conditions(c,u,x,y,d,t) {
  if(u.shield>0) {
    oval(c,x,y,d*.55,1,'#fff7b1c2',Math.max(1,d*.024))
    star(c,x+Math.cos(t*3)*d*.55,y+Math.sin(t*3)*d*.55,d*.09,'#fff8c0')
  }
  if(u.stun) {
    oval(c,x,y-d*.25,d*.48,.28,'#f5d978af',1.2)
    for(let j=0;j<3;j++){
      const a=t*5+j*tau/3
      star(c,x+Math.cos(a)*d*.48,y-d*.25+Math.sin(a)*d*.13,d*.13,'#fff170')
    }
  }
  if(u.burn) {
    for(let i=0;i<4;i++){
      const k=(t*1.8+i*.25)%1
      glow(c,x+d*(.24+i*.05),y+d*(.4-.65*k),d*(.2-k*.09),'#ff6f2e')
    }
  }
  if(u.slow) oval(c,x,y+d*.4,d*.57,.35,'#94f7ff',d*.04)
  if(u.shred) {
    c.strokeStyle='#ec91ff'
    c.lineWidth=d*.038
    c.beginPath()
    c.moveTo(x-d*.53,y)
    c.lineTo(x-d*.48,y+d*.17)
    c.lineTo(x-d*.35,y+d*.05)
    c.stroke()
  }
}

export function createReplay(el,battle,{speed=1,motion=true,onFinish,onTick,sound}={}) {
  const frames=battle.frames
  const end=battle.duration
  const root=document.createElement('div')
  root.className='yh-replay'
  root.setAttribute('aria-hidden','true')
  root.innerHTML='<canvas></canvas><div class="yh-roster"></div><canvas></canvas>'
  const under=root.firstElementChild.getContext('2d')
  const over=root.lastElementChild.getContext('2d')
  const roster=root.children[1]
  // 召唤单位可能在战斗中途出现，预建所有槽位，首次出场前保持隐藏。
  const views=frames.at(-1).units.map(u=>{
    const view=token(u)
    view.el.hidden=true
    if (!u.maxMana) view.mana.parentElement.hidden=true
    if (u.summon) view.el.querySelector('.yh-grade').textContent=u.name
    return view
  })
  for(const view of views) roster.append(view.el)
  const miniatures=battleStage()
  const layer=document.createElement('div')
  layer.className='combat-3d'
  root.insertBefore(layer,roster)
  el.replaceChildren(root)
  miniatures.attach(layer)

  let width,height,d,points,marginX,marginY
  let clock=0, multiplier=rate(speed), last=null, index=0, applied=-1
  let paused=false, closed=false, ended=false, raf=0, lastTick=-1, audioAt=-1
  const cues=compile(frames)
  const active=[]
  let cueIndex=0

  function effects(now) {
    let chime=''
    while(cueIndex<cues.length && cues[cueIndex].start<=clock) {
      const e=cues[cueIndex++], v=views[e.to]
      if(e.type==='death') v.death=e.start
      if(e.type==='hit') {
        v.lastHit=e.start
        chime ||= 'hit'
      }
      if(e.type==='strike') {
        views[e.from].lastAct=e.start
        views[e.from].motion=e
        if (e.cast) chime='cast'
      }
      active.push(e)
    }
    if(chime && (audioAt<0 || now-audioAt>=85)) {
      sound?.(chime)
      audioAt=now
    }
    for(let i=active.length-1;i>=0;i--){
      if(clock-active[i].start>=active[i].life) active.splice(i,1)
    }
  }

  function draw(force=false) {
    // In reduced-motion mode only the combat labels change between ticks.
    // Redraw status icons on their overlay but keep the rendered models.
    const updateModels=force||motion||applied!==index
    if(updateModels)under.clearRect(0,0,width,height)
    over.clearRect(0,0,width,height)
    const frame=frames[index], next=frames[index+1]
    const models=[]
    const step=motion && next ? smooth(clamp((clock-frame.t)/(next.t-frame.t))) : 0
    for(const u of frame.units) {
      if(!updateModels){
        const {x,y}=points[u.pos]
        if(u.hp>0)conditions(over,u,x,y,d,0)
        continue
      }
      const v=views[u.key], style=v.el.style
      const dead=u.hp<=0
      const fall=dead ? (motion ? clamp((clock-v.death)/.45) : 1) : 0
      if (fall===1 || (dead && v.death===Infinity)) { v.el.hidden=true; continue }
      v.el.hidden=false
      if(index!==applied) {
        style.opacity=String(1-fall)
        const capacity=Math.max(u.maxHp,u.hp+u.shield)
        v.life.style.transform='scaleX('+u.hp/capacity+')'
        v.shield.style.transform='scaleX('+u.shield/capacity+')'
        v.mana.style.transform='scaleX('+u.mana/Math.max(1,u.maxMana)+')'
        v.gauge.hidden=dead
        v.el.classList.toggle('is-stunned',u.stun)
        style.zIndex=String(10+Math.floor(u.pos/7))
      }
      const a=points[u.pos], b=next ? points[next.units[u.key].pos] : a
      let x=mix(a.x,b.x,step), y=mix(a.y,b.y,step)
      let scale=1, turn=0
      if (motion) {
        if (a!==b) y-=Math.sin(Math.PI*step)*d*.105
        const k=(clock-v.lastAct)/.32
        if(k<1 && v.motion) {
          const target=points[v.motion.b], wave=Math.sin(k*Math.PI)
          const angle=Math.atan2(target.y-y,target.x-x)
          const lunge=u.back||HEROES[u.id].range>1?.052:.173
          x+=Math.cos(angle)*wave*d*lunge
          y+=Math.sin(angle)*wave*d*lunge
          scale+=wave*(v.motion.cast?.11:.05)
        }
        const hit=1-clamp((clock-v.lastHit)/.195)
        if(hit>0) x+=Math.sin(hit*8)*d*.037
      }
      if(dead) {
        style.opacity=String(1-fall)
        y+=d*.45*fall*fall
        scale-=.6*fall
        turn=fall*.75*(u.side?1:-1)
      }
      // Face the target on this attack, or the adjacent hex while walking.
      const age=clock-v.lastAct
      const aiming=v.motion&&age<.58
      const target=aiming?points[v.motion.b]:b
      const dx=target.x-a.x,dy=target.y-a.y
      if(dx||dy){
        const delta=Math.atan2(dx,dy)-v.heading
        const dt=Math.max(0,clock-v.turnedAt)
        v.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(motion?1-Math.exp(-dt*24):1)
      }
      v.turnedAt=clock
      const span=v.motion?.cast?.55:.41
      const action=motion&&v.motion&&age<span?clamp(age/span):0
      models.push({id:actorId(u),key:u.key,x:x-marginX,y:y+d*.56-marginY,
        heading:v.heading,size:d*.816*(1+.044*(u.star-1)),tilt:.485,
        time:motion?clock:0,phase:u.key*1.48,action,cast:!!(action&&v.motion?.cast),fall,stun:u.stun,
        hit:motion?1-clamp((clock-v.lastHit)/.24):0,move:motion&&a!==b?1:0})
      const transform=`translate3d(${(x-d/2).toFixed(2)}px,${(y-d/2).toFixed(2)}px,0) scale(${scale}) rotate(${turn}rad)`
      if(v.lastTransform!==transform) { style.transform=transform; v.lastTransform=transform }
      if(!dead) conditions(over,u,x,y,d,motion?clock:0)
    }
    if(updateModels)miniatures.draw(models)
    applied=index
    for (const e of active) {
      const p=clamp((clock-e.start)/e.life), a=points[e.a], b=points[e.b]
      if (e.type==='seal') {
        if(motion) seal(under,e,a,b,d,p)
      } else if (e.type==='strike') {
        if(motion) strike(over,e,a,b,d,clock-e.start)
      } else if(motion) impact(over,e,b,d,p)
    }
    for(const e of active) {
      if (!e.label) continue
      const p=clamp((clock-e.start)/e.life)
      const {x,y,str,color,size,skill,lift}=e.label
      const drift=motion ? lift*d*(Math.sqrt(p)-.65)*(skill?.2:.55) : 0
      const scale=motion && !skill ? 1+Math.max(0,.22-p) : 1
      over.globalAlpha=clamp((1-p)*3)
      text(over,str,x,y+drift,size*scale,color,skill)
      over.globalAlpha=1
    }
  }

  function resize() {
    if(closed) return
    miniatures.resize()
    marginX=layer.offsetLeft
    marginY=layer.offsetTop
    width=Math.max(1,root.clientWidth)
    height=Math.max(1,root.clientHeight)
    d=Math.max(2,Math.round(Math.min(height/8*.89,width/7.5*.679)/2)*2)
    root.style.setProperty('--piece',d+'px')
    points=Array.from({length:56},(_,i)=>{
      const row=Math.floor(i/7)
      return {x:(i%7+.5+.5*(row%2))*width/7.5, y:(row+.5)*height/8}
    })
    placeLabels(cues,points,d,width,height)
    const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1800000/(width*height)))
    for(const c of [under,over]) {
      c.canvas.width=Math.ceil(width*ratio)
      c.canvas.height=Math.ceil(height*ratio)
      c.setTransform(ratio,0,0,ratio,0,0)
    }
    draw(true)
  }

  function finish() {
    if(closed || ended) return
    ended=true
    cancelAnimationFrame(raf)
    if(lastTick<end) onTick?.(end,frames.at(-1).units)
    onFinish?.()
  }

  function advance(now) {
    if(closed || paused || ended) return
    // Bound software rasterization and avoid over-rendering at 90/120 Hz.
    // Clock time still advances by the full elapsed interval.
    if(last!=null&&now-last<(motion&&miniatures.renderer?12:30)){
      raf=requestAnimationFrame(advance)
      return
    }
    if(last!=null) clock+=Math.min(.15,(now-last)/1000)*multiplier
    last=now
    while(index+1<frames.length && frames[index+1].t<=clock) index++
    effects(now)
    draw()
    const t=Math.min(end,clock)
    if(t-lastTick>=.095 || (t===end && lastTick!==end)) {
      onTick?.(t,frames[index].units)
      lastTick=t
    }
    if(clock>=end+(motion?.55:.18)) finish()
    else if(!closed && !paused && !ended) raf=requestAnimationFrame(advance)
  }

  const observer=new ResizeObserver(resize)
  observer.observe(root)
  resize()
  raf=requestAnimationFrame(advance)
  return {
    pause(value) {
      if(closed || ended || paused===Boolean(value)) return
      paused=Boolean(value)
      last=null
      if(paused) cancelAnimationFrame(raf)
      else raf=requestAnimationFrame(advance)
    },
    speed(value) { multiplier=rate(value) },
    motion(value) {
      if(closed || ended) return
      motion=Boolean(value)
      draw(true)
    },
    skip() {
      if(closed || ended) return
      clock=end+1
      index=frames.length-1
      for(const u of frames[index].units) if(!u.hp) views[u.key].death=end
      active.length=0
      draw(true)
      finish()
    },
    destroy() {
      closed=true
      cancelAnimationFrame(raf)
      observer.disconnect()
      miniatures.clear()
      root.remove()
    }
  }
}
