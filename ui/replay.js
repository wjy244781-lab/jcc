import { actorId } from './appearance.js'
import { battleStage } from './stage.js'
import { boardPoint } from './board-space.js'
import { HEROES, heirloom } from '../game/content.js'
import { headHeight,overheadItems,gauge,division } from './nameplate.js'
import { walks,walkPose } from './stride.js'

import { castCue, spellStyle } from './incantations.js'
import { finishers } from './mythic.js'
import { drawSpell, drawProc } from './spell-fx.js'

const tau = Math.PI*2
const clamp = n => Math.max(0,Math.min(1,n))
const mix = (a,b,k) => a + (b-a)*k
const smooth = k => k*k*(3-2*k)
const rate = n => Math.max(.1,Math.min(12,Number(n)||1))

function token(u) {
  const el = document.createElement('div')
  el.className = 'yh-token' + (u.side ? ' is-foe' : '')
  if(u.heirloom)el.dataset.heirloom=u.id
  el.innerHTML = `<div class="yh-foot"></div>
    ${u.summon?'<div class="yh-grade"></div>':''}
    <div class="yh-loadout">${gauge(u.star,u.maxHp)}<div class="piece-items">${overheadItems(u.items)}</div></div>
    ${u.mutation!=null?'<i class="yh-awake"></i>':''}`
  return {
    el, life:el.querySelector('.yh-life'), shield:el.querySelector('.yh-protect'), trail:el.querySelector('.yh-trail'),
    loadout:el.querySelector('.yh-loadout'),height:headHeight(actorId(u)),segment:0,
    items:el.querySelector('.piece-items'),itemKey:u.items.join(','),
    mana:el.querySelector('.yh-power'), gauge:el.querySelector('.yh-gauge'),
    death:Infinity, lastHit:-2, lastAct:-2, motion:null, lastTransform:'',heading:u.side?.35:Math.PI-.35,turnedAt:-1
  }
}

// All animation time comes from the replay clock, including pre-cast effects.
// Delayed damage uses its own hit event, not the next cast by this actor.
export function compile(frames) {
  const cues = [], ordinals = new Map()
  const styles=HEROES.map(h=>spellStyle(h.id))
  for (const f of frames) {
    const numbers = new Map(), passives = new Map()
    const casts = new Set(f.events.filter(e=>e.type==='cast').map(e=>e.from))
    for (const e of f.events) {
      const a=f.units[e.from], b=f.units[e.to]
      const h=HEROES[a.id],style=styles[a.id]
      const magic=!!(e.skill || e.proc || casts.has(e.from))
      const ink=magic?style.ink:a.side?'#ff9e6b':'#8fffea'
      const args={a:e.origin??a.pos,b:e.target??b.pos,from:e.from,to:e.to,ink,hero:h,accent:style.accent}
      if(e.type==='portal'){
        cues.push({...args,type:'portal',start:f.t,life:1.22,cost:5,name:'★★★ '+HEROES[b.id].name})
      }else if(e.type==='cast'){
        const n=(ordinals.get(e.from)||0)+1
        ordinals.set(e.from,n)
        cues.push(castCue(f,e,n))
        if(e.mythic)cues.push({...args,type:'thunder',start:f.t,life:0})
      }else if (e.type === 'attack') {
        const windup=e.proc ? .185 : .145
        cues.push({...args,type:'strike',proc:e.proc,attackNo:e.attackNo,targets:e.targets,start:f.t-windup,life:windup+(e.proc?.275:.16),windup})
      }else if(e.type==='death') {
        cues.push({...args,type:'death',start:f.t,life:.58})
      }else if(['hit','shield','heal'].includes(e.type)) {
        if(h.id===0 && e.type==='hit' && e.proc==='spark'){
          let spark=passives.get(e.from)
          if(!spark){
            spark={...args,type:'passive',proc:'spark',targets:[],life:.42,start:f.t-.12}
            passives.set(e.from,spark)
          }else spark.targets.push(args.b)
        }
        const key=e.to+e.type
        let n=numbers.get(key)
        if(!n){
          n={...args,type:e.type,start:f.t,life:.71,crit:false,amount:0,magic:false,spell:false}
          numbers.set(key,n)
        }
        n.amount+=e.amount
        n.crit ||= e.crit
        n.magic ||= e.magic
        n.spell ||= magic
        if(magic)n.ink=ink
      }
    }
    cues.push(...numbers.values(),...passives.values())
  }
  cues.sort((a,b)=>a.start-b.start)
  const previous=new Map()
  for(const e of cues){
    if(e.type!=='cast'&&e.type!=='strike')continue
    const last=previous.get(e.from)
    if(last)last.span=Math.min(last.span,e.start-last.start)
    e.span=e.type==='cast'?e.life*.77:e.windup/.395
    previous.set(e.from,e)
  }
  return cues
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
  const melee = dist < d*2.05
  c.save()
  c.globalAlpha = alpha
  if (melee) {
    if(p>.3) slash(c,b.x,b.y,angle,d,e.ink,(p-.3)/.7)
  } else if (dist>0) {
    const travel = p
    const tail = Math.max(0,p-.56)
    const arc = Math.min(d*.5,dist*.11)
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
    c.lineWidth=d*.08
    c.stroke()
    c.strokeStyle=trail
    c.lineWidth=d*.033
    c.stroke()
    glow(c,x,y,d*.22,e.ink)
    star(c,x,y,d*.095,'white')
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
// A small rift tracks the holder. The larger landing glyph stays at the
// recorded destination even after the reinforcement has started moving.
function rift(c,x,y,r,t){
  c.save()
  c.translate(x,y)
  c.scale(1,.46)
  c.rotate(t)
  disc(c,0,0,r*.88,'#351856bb')
  oval(c,0,0,r*.88,1,'#ad78fa',r*.1)
  oval(c,0,0,r*.68,1,'#5ff5d9',r*.04)
  for(let i=0;i<6;i++){
    c.rotate(tau/6)
    c.beginPath()
    c.arc(0,0,r,.08,.68)
    c.strokeStyle='#ffeab6'
    c.lineWidth=r*.065
    c.stroke()
    star(c,0,r,r*.17,'#fff3bd')
  }
  c.restore()
}
function teleport(under,over,point,d,p){
  const x=point.x,y=point.y+.51*d,fade=clamp((1-p)*1.6)
  under.save()
  under.globalAlpha=fade
  const r=d*(.37+.48*smooth(clamp(p*3)))
  rift(under,x,y,r,p*3)
  const beam=under.createLinearGradient(x,y,x,y-d*2.25)
  beam.addColorStop(0,'#effffd')
  beam.addColorStop(.2,'#50ffe6cb')
  beam.addColorStop(.55,'#b391ff8c')
  beam.addColorStop(1,'#753eff00')
  under.fillStyle=beam
  under.fillRect(x-r*.74,y-2.25*d,r*1.48,d*2.25)
  under.restore()
  over.save()
  over.globalAlpha=fade
  oval(over,x,y-d*p*1.35,r*(1-.55*p),.38,'#acfff3',.03*d)
  for(let i=0;i<14;i++){
    const angle=tau*i/14+p*2
    const h=(p+i*.38197)%1
    star(over,x+r*.85*Math.cos(angle),y-d*h*1.65+r*.3*Math.sin(angle),
      d*.105*Math.sin(Math.PI*h),i%2?'#ffeb93':'#baffff')
  }
  over.restore()
}

function placeLabels(cues,points,d,width,height) {
  const reserved=[]
  for (const e of cues) {
    if(e.mythic)continue // The full-screen title already names this skill.
    const skill=e.type==='cast'||e.type==='portal'
    if (!skill && (!e.amount || (e.type==='heal' && e.amount<12))) continue
    const damage=e.type==='hit', shield=e.type==='shield'
    const color = skill ? (e.cost>=5?'#ffe8a7':e.accent) : e.crit ? '#ffe25e' : !damage ? shield ? '#fffbd5' : '#85ffae' :
      e.magic ? '#94eaff' : '#ffcd91'
    const str = skill ? e.name : (damage?'':'+') + e.amount + (e.crit?'!':'')
    const size = skill ? Math.max(12,d*(.242+e.cost*.011)) : Math.max(11,d*(e.crit?.37:e.spell?.318:.275))
    const b = points[e.type==='cast' ? e.a : e.b]
    const side = skill ? 0 : damage ? 1 : -1
    const lift = b.y < d*(skill?2:1.5) ? 1 : -1
    const w = size*(skill ? .5*str.length+.9 : .32*str.length+.18)
    const h = size*(skill ? .76 : .6)
    const x = Math.min(width-w, Math.max(w,b.x+side*d*.47))
    const desired = b.y+lift*d*(skill ? 1.63 : shield ? 1.09 : .76)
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

export function createReplay(el,battle,{speed=1,motion=true,onFinish,onTick,sound,onSalvo,reserves=[],rosterSlots=[],startTick=0}={}) {
  let frames=battle.frames,end=battle.duration,views=[],tail,cues
  const root=document.createElement('div')
  root.className='yh-replay'
  root.innerHTML='<canvas class="ground-fx"></canvas><div class="yh-roster"></div><canvas class="cast-fx"></canvas><canvas class="numbers"></canvas>'
  const under=root.firstElementChild.getContext('2d')
  const over=root.children[2].getContext('2d')
  const labels=root.lastElementChild.getContext('2d')
  const roster=root.children[1]
  // 召唤单位可能在战斗中途出现，预建所有槽位，首次出场前保持隐藏。
  // A combatant's target travels with the animation. A moving unit is still
  // identified by its original roster slot, even after a blink or swap.
  function bindFrames(){
    const paths=walks(frames)
    views=frames.at(-1).units.map(u=>{
      const view=token(u)
      view.path=paths[u.key]
      view.heading=views[u.key]?.heading??view.heading
      view.el.hidden=true
      if(!u.maxMana)view.mana.parentElement.hidden=true
      if(u.summon)view.el.querySelector('.yh-grade').textContent=u.name
      else if(!u.side){
        const slot=rosterSlots.findIndex(unit=>unit?.uid===u.uid)
        if(slot>=0){
          const target=document.createElement('button')
          target.className='combat-target'
          target.dataset.a='cell'
          target.dataset.i=slot
          target.setAttribute('aria-label',HEROES[u.id].name+' · 换装')
          view.el.append(target)
          view.target=target
        }
      }
      return view
    })
    roster.replaceChildren(...views.map(v=>v.el))
    cues=compile(frames)
    tail=cues.reduce((delay,e)=>e.type==='cast'?Math.max(delay,e.start+e.life-end):delay,.55)
  }
  bindFrames()
  const miniatures=battleStage()
  const layer=document.createElement('div')
  layer.className='combat-3d'
  root.insertBefore(layer,roster)
  el.replaceChildren(root)
  const epic=finishers(root,battle)
  miniatures.attach(layer)

  let width,height,d,points,marginX,marginY
  const reserveModels=[]
  let padX=0,padY=0
  let index=frames[startTick]?startTick:0
  let clock=frames[index].t, multiplier=rate(speed), last=null, applied=-1
  if(!index && motion)clock=Math.min(clock,cues.find(e=>e.mythic)?.start??0)
  let paused=false, closed=false, ended=false, raf=0, lastTick=-1, audioAt=-1
  let salvoTime=null
  const active=[]
  let cueIndex=0

  function effects(now,silent=false) {
    let chime=''
    while(cueIndex<cues.length && cues[cueIndex].start<=clock) {
      const e=cues[cueIndex++], v=views[e.to]
      if(e.type==='death') v.death=e.start
      if(e.type==='hit') {
        v.lastHit=e.start
        chime ||= 'hit'
      }
      if(e.type==='strike'||e.type==='cast') {
        views[e.from].lastAct=e.start
        views[e.from].motion=e
        if (e.type==='cast' && chime!=='thunder') chime='cast'
      }
      if(e.type==='thunder')chime='thunder'
      active.push(e)
    }
    if(!silent && chime && (audioAt<0 || now-audioAt>=85)) {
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
    if(updateModels)under.clearRect(-padX,-padY,width+2*padX,height+2*padY)
    over.clearRect(-padX,-padY,width+2*padX,height+2*padY)
    labels.clearRect(0,0,width,height)
    const frame=frames[index]
    const models=[],poses=[]
    for(const u of frame.units) {
      if(!updateModels){
        const {x,y}=points[u.pos]
        if(u.hp>0)conditions(over,u,x,y,d,0)
        continue
      }
      const v=views[u.key], style=v.el.style
      const dead=u.hp<=0, casting=v.motion?.type==='cast'
      const fall=dead ? (motion ? clamp((clock-v.death)/.45) : 1) : 0
      if (fall===1 || (dead && v.death===Infinity)) { v.el.hidden=true; continue }
      v.el.hidden=false
      if(index!==applied) {
        if(v.target)v.target.disabled=dead
        if(v.maxHp!==u.maxHp){
          v.maxHp=u.maxHp
          v.gauge.style.setProperty('--division',division(u.maxHp))
        }
        if(v.star!==u.star){
          v.star=u.star
          v.gauge.dataset.star=u.star
          v.gauge.setAttribute('aria-label',u.star+'星')
        }
        const key=u.items.join(',')
        if(key!==v.itemKey){
          v.itemKey=key
          v.items.innerHTML=overheadItems(u.items)
          if(motion&&applied>=0)v.loadout.classList.add('refit')
        }
        style.opacity=String(1-fall)
        const capacity=Math.max(u.maxHp,u.hp+u.shield)
        const life=clamp(u.hp/capacity)
        v.life.style.transform='scaleX('+life+')'
        v.trail.style.transform=v.life.style.transform
        v.shield.style.transform='translateX('+life*100+'%) scaleX('+u.shield/capacity+')'
        v.mana.style.transform='scaleX('+u.mana/Math.max(1,u.maxMana)+')'
        v.gauge.hidden=dead
        v.el.classList.toggle('is-stunned',u.stun)
        style.zIndex=String(10+Math.floor(u.pos/7))
      }
      const a=points[u.pos]
      const walk=motion?walkPose(v,u,clock,points):{...a,move:0,target:a}
      let {x,y}=walk
      let scale=1, turn=0
      const age=clock-v.lastAct
      const action=motion&&v.motion&&age<v.motion.span?clamp(age/v.motion.span):0
      if (motion) {
        if(walk.jump)y-=walk.jump*d*.295
        if(action) {
          const wave=smooth(clamp((action-.18)/.22))*(1-smooth(clamp((action-.4)/.6)))
          const target=points[v.motion.b]
          const angle=Math.atan2(target.y-y,target.x-x)
          const lunge=u.back||HEROES[u.id].range>1?.052:.173
          x+=Math.cos(angle)*wave*d*lunge
          y+=Math.sin(angle)*wave*d*lunge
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
      const aiming=v.motion&&age<v.motion.span
      const target=aiming?points[v.motion.b]:walk.target
      const dx=target.x-walk.x,dy=target.y-walk.y
      if(dx||dy){
        const delta=Math.atan2(dx,dy)-v.heading
        const dt=Math.min(.095,Math.max(0,clock-v.turnedAt))
        v.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(motion?1-Math.exp(-dt*16):1)
      }
      v.turnedAt=clock
      const size=d*.867*(u.mutation===33?1.23:1)*(1+.044*(u.star-1))
      v.loadout.hidden=dead
      const bottom=size*v.height-.06*d
      if(v.bottom!==bottom){
        v.bottom=bottom
        v.loadout.style.bottom=bottom+'px'
      }
      v.loadout.classList.toggle('first-row',y<1.18*d)
      models.push({id:actorId(u),key:u.key,x:x-marginX,y:y+d*.56-marginY,
        heading:v.heading,size,tilt:.415,offHand:v.motion?.attackNo%2===0,
        time:motion?clock:0,phase:u.key*1.48,action,cast:!!(action&&casting),castTint:casting?v.motion.ink:null,fall,stun:u.stun,
        hit:motion?(1-clamp((clock-v.lastHit)/.245))**2:0,move:walk.move,gait:walk.gait})
      if(!dead){
        poses[u.key]={x,y}
        if(u.items.includes(heirloom.id))rift(under,x,y+d*.53,d*.58,motion?clock:0)
      }
      const transform=`translate3d(${(x-d/2).toFixed(2)}px,${(y-d/2).toFixed(2)}px,0) scale(${scale}) rotate(${turn}rad)`
      if(v.lastTransform!==transform) { style.transform=transform; v.lastTransform=transform }
      if(!dead) conditions(over,u,x,y,d,motion?clock:0)
    }
    if(updateModels){
      for(const m of reserveModels){m.time=motion?clock:0;models.push(m)}
      miniatures.draw(models)
    }
    applied=index
    epic.draw(active,clock,motion,miniatures.renderer?1:.66)
    if(motion){
      let casts=0
      for(const e of active)if(e.type==='cast')casts++
      const detail=Math.max(.4,Math.min(miniatures.renderer?1:.78,3/Math.max(1,casts)))
      for(const e of active){
        const p=clamp((clock-e.start)/e.life), a=points[e.a], b=points[e.b]
        if(e.type==='cast'){
          // Moving auras follow the actor. A missile remains attached to its
          // recorded launch point even when the caster dashes or dies.
          const caster=poses[e.from]||points[e.landing]||a
          const follow=e.id===61||e.id===62||e.a===e.b
          drawSpell(under,over,{...e,a:follow?caster:a,b:follow&&e.a===e.b?caster:b,d,p,detail,caster,
            landing:points[e.landing],forge:points[e.forge],
            targets:e.targets.map(i=>points[i]),allies:e.allies?.map(i=>points[i])})
        }else if(e.type==='portal'){
          teleport(under,over,b,d,p)
        }else if(e.type==='strike'||e.type==='passive'){
          if(e.proc)drawProc(over,e,a,b,d,p,points)
          else strike(over,e,a,b,d,clock-e.start)
        }else impact(over,e,b,d,p)
      }
    }
    for(const e of active) {
      if (!e.label) continue
      const p=clamp((clock-e.start)/e.life)
      const {x,y,str,color,size,skill,lift}=e.label
      const drift=motion ? lift*d*(Math.sqrt(p)-.65)*(skill?.2:.55) : 0
      const scale=motion && !skill ? 1+Math.max(0,.22-p) : 1
      labels.globalAlpha=clamp((1-p)*3)
      text(labels,str,x,y+drift,size*scale,color,skill)
      labels.globalAlpha=1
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
    points=Array.from({length:56},(_,i)=>boardPoint(i,width,height))
    epic.resize(points)
    // The stone bench shares the fighter canvas, but never the combat roster.
    reserveModels.length=0
    if(reserves.length){
      const origin=layer.getBoundingClientRect()
      el.closest('.arena')?.querySelectorAll('.bench .slot').forEach((slot,i)=>{
        const u=reserves[i]
        if(!u)return
        const box=slot.getBoundingClientRect()
        reserveModels.push({id:u.id,key:'reserve'+i,heading:-.29,tilt:.32,phase:i*.41,
          x:box.left+box.width*.5-origin.left,y:box.top+box.height*.6-origin.top,
          size:Math.min(.442*box.height,.477*box.width)*(1+.043*(u.star-1))})
      })
    }
    placeLabels(cues,points,d,width,height)
    padX=Math.ceil(width*.087)
    padY=Math.ceil(height*.132)
    const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1600000/(width*height)))
    for(const c of [under,over,labels]) {
      const x=c===labels?0:padX,y=c===labels?0:padY
      const w=width+2*x,h=height+2*y
      Object.assign(c.canvas.style,{left:-x+'px',top:-y+'px',width:w+'px',height:h+'px'})
      c.canvas.width=Math.ceil(w*ratio)
      c.canvas.height=Math.ceil(h*ratio)
      c.setTransform(ratio,0,0,ratio,x*ratio,y*ratio)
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
    const dt=last==null?0:Math.min(.15,(now-last)/1000)
    last=now
    if(salvoTime!=null){
      salvoTime+=dt*Math.min(multiplier,1.65)
      const p=motion?clamp(salvoTime/1.43):1
      onSalvo(p,!motion)
      if(p>=1)finish()
      else raf=requestAnimationFrame(advance)
      return
    }
    const cinematic=motion&&active.some(e=>e.mythic)
    clock+=dt*(cinematic?Math.min(multiplier,1.5):multiplier)
    while(index+1<frames.length && frames[index+1].t<=clock) index++
    effects(now)
    draw()
    const t=Math.max(0,Math.min(end,clock))
    if(t-lastTick>=.095 || (t===end && lastTick!==end)) {
      onTick?.(t,frames[index].units)
      lastTick=t
    }
    if(clock>=end+(motion?tail:.18)){
      if(!onSalvo)return finish()
      salvoTime=0
      if(onSalvo(0,!motion)===false)return finish()
      raf=requestAnimationFrame(advance)
    }
    else if(!closed && !paused && !ended) raf=requestAnimationFrame(advance)
  }

  const observer=new ResizeObserver(resize)
  observer.observe(root)
  if(index)effects(performance.now(),true)
  resize()
  raf=requestAnimationFrame(advance)
  return {
    get tick(){return index},
    get canEdit(){return !closed&&!ended&&salvoTime==null&&index<frames.length-1},
    // Keep the canvas, 3D rigs, clock (including the fraction of a tick),
    // speed and pause state. Only the simulated future and cues change.
    refresh(){
      if(frames===battle.frames)return
      frames=battle.frames
      end=battle.duration
      bindFrames()
      applied=-1
      active.length=0
      cueIndex=0
      last=null
      placeLabels(cues,points,d,width,height)
      effects(performance.now(),true)
      draw(true)
      onTick?.(Math.max(0,clock),frames[index].units)
    },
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
      onSalvo?.(1,true)
      finish()
    },
    destroy() {
      closed=true
      cancelAnimationFrame(raf)
      observer.disconnect()
      miniatures.clear()
      epic.destroy()
      root.remove()
    }
  }
}
