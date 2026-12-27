import {battleStage,previewStage} from './stage.js'
import {HEROES,ITEMS} from '../game/content.js'
import {rarity,itemIcon} from './art.js'
import {canCopy,wearPlan} from '../game/match.js'
import {canUseConsumable} from '../game/gear.js'
import {headHeight,overheadItems} from './nameplate.js'
import {hexDistance,openingReach} from '../game/combat.js'
import {user} from './profile.js'

let lastStop,held=null
let previous
export function showGearTargets(player,id){
  const layer=document.querySelector('.prep-3d')
  if(!layer)return
  layer.classList.toggle('equipping',id!=null)
  for(const el of layer.querySelectorAll('.piece-info:not(.rival)')){
    el.querySelector('.wear-preview')?.remove()
    if(id==null)continue
    const pos=Number(el.dataset.pos)
    const unit=pos<28?player.board[pos]:player.bench[pos-28]
    const consumable=ITEMS[id].consumable
    const plan=consumable?null:wearPlan(unit,id)
    const label=document.createElement('span')
    label.className='wear-preview'
    if(consumable?!canUseConsumable(player,unit,id,canCopy):!plan){
      label.classList.add('blocked')
      label.textContent=consumable?'不可使用':'不可装备'
    }else{
      const item=plan?.result??id
      const title=consumable?'使用':plan.slot>=0?'合成':'装备'
      if(plan?.slot>=0)label.classList.add('fusing')
      label.innerHTML=itemIcon(item)+'<span>'+title+'<b> · '+ITEMS[item].name+'</b></span>'
    }
    el.append(label)
  }
}
// Only schedule idle poses while their layer is visible. All modal roots
// are direct children of body or #overlay; ignore internal HUD mutations.
function idlePoses(paint,delay,cover,activeUntil=0){
  let timeout,frame
  function schedule(){
    timeout=setTimeout(()=>{
      frame=requestAnimationFrame(now=>{
        if(!held)paint(now)
        schedule()
      })
    },performance.now()<activeUntil?0:delay)
  }
  function cancel(){
    clearTimeout(timeout)
    cancelAnimationFrame(frame)
  }
  function update(){
    cancel()
    if(!document.hidden&&user.motion&&!document.querySelector(cover))schedule()
  }
  const observer=new MutationObserver(update)
  observer.observe(document.body,{childList:true,attributeFilter:['class']})
  observer.observe(document.getElementById('overlay'),{childList:true})
  document.addEventListener('visibilitychange',update)
  update()
  return ()=>{
    cancel()
    observer.disconnect()
    document.removeEventListener('visibilitychange',update)
  }
}
export function dragModel(k,x,y){
  held=k==null?null:{k,x,y}
  document.querySelector('.prep-3d')?.dispatchEvent(new Event('hold'))
}

export function showRange(unit,target,g){
  const field=document.querySelector('.field')
  if(!field)return
  const center=target>=0&&target<28?target+28:null
  const value=center!=null&&unit?center+'-'+unit.uid:''
  if((field.dataset.range||'')===value)return
  field.dataset.range=value
  const range=value?openingReach(g.players[0],g.enemy,unit,target):0
  const readout=document.querySelector('.unit-info [data-reach]')
  if(value&&readout?.dataset.reach===String(unit.uid))readout.textContent='射程 '+range
  field.querySelectorAll('.hexrow .slot').forEach((slot,i)=>{
    const active=!!value&&i!==center&&hexDistance(center,i)<=range
    slot.classList.toggle('reachable',active)
    slot.classList.toggle('range-center',!!value&&i===center)
  })
}

export function deployModels(g,selected,item) {
  lastStop?.()
  lastStop=null
  held=null
  if(!g||g.phase==='battle'||g.phase==='end'){
    previous=null
    return
  }
  const layer=document.querySelector('.prep-3d')
  const stage=battleStage()
  stage.attach(layer)
  const members=[]
  const old=previous?.game===g&&previous.round===g.round&&user.motion?previous.positions:null
  const positions=new Map()
  previous={game:g,round:g.round,positions}
  for(const slot of document.querySelectorAll('.slot.occupied')){
    const pos=Number(slot.dataset.i),enemy=slot.dataset.a==='foe',bench=pos>=28
    const u=bench?g.players[0].bench[pos-28]:(enemy?g.enemy:g.players[0]).board[pos]
    const key=(enemy?'e':'p')+u.uid
    const info=document.createElement('div')
    info.className='piece-info'+(enemy?' rival':'')+(bench?' reserve':'')+(u.mutation!=null?' awakened-unit':'')
    info.dataset.pos=pos
    info.innerHTML=`<span class="piece-stars">${'★'.repeat(u.star)}</span>
      <div class="nameplate"><div class="piece-items">${overheadItems(u.items)}</div><span class="piece-health"></span></div>`
    info.style.setProperty('--rare',rarity[HEROES[u.id].cost-1])
    const shadow=document.createElement('div')
    shadow.className='mini-base'+(enemy?' rival':'')+(pos===selected&&!enemy?' highlighted':'')
    layer.prepend(shadow)
    layer.append(info)
    const prior=old?.get(key)
    const gear=u.items.join(',')
    const upgrade=prior&&prior.star<u.star
    const arrival=old&&!prior
    if(upgrade||arrival)shadow.classList.add(upgrade?'ascend':'summoned')
    if(prior&&gear!==prior.gear)info.classList.add('refit')
    const record={pos,star:u.star,gear}
    positions.set(key,record)
    members.push({pos,slot,enemy,bench,info,shadow,record,prior,upgrade,arrival,
      state:{key,id:u.id,phase:(Number(u.uid)||pos)*.72,heading:enemy?-.4:.46,selected:!enemy&&selected===pos,tilt:bench?.2:.34},
      giant:u.mutation===33,star:u.star})
  }
  const states=members.map(m=>m.state)
  const start=performance.now()
  let origin
  function layout(){
    stage.resize()
    origin=layer.getBoundingClientRect()
    // Finish measuring all slots before applying their styles. Otherwise
    // each read after an earlier style mutation can force a new layout.
    const boxes=members.map(m=>m.slot.getBoundingClientRect())
    for(const [index,m] of members.entries()){
      const box=boxes[index]
      const w=box.width,h=box.height
      m.x=box.left+w*.5-origin.left
      m.y=box.top+h*(m.bench?.6:.98)-origin.top
      m.size=(m.bench?Math.min(.442*h,.477*w):Math.min(h*.797,w*.535))*(1+.043*(m.star-1))
      const sz=m.size
      const height=headHeight(m.state.id)*(m.giant?1.23:1)*(m.state.selected?1.075:1)
      m.info.style.setProperty('--head',height+'em')
      m.info.classList.toggle('first-row',m.enemy&&m.pos>=21)
      m.info.style.fontSize=sz+'px'
      m.shadow.style.fontSize=sz+'px'
      m.shadow.style.left=m.x+'px';m.shadow.style.top=m.y+'px'
      m.slot.style.setProperty('--model-size',sz+'px')
    }
    paint(performance.now())
  }
  function paint(t){
    const dragging=!!held
    for(const m of members){
      const state=m.state
      const pick=dragging&&!m.enemy&&m.pos===held.k
      let x=pick?held.x-origin.left:m.x
      let y=pick?held.y-origin.top+m.size*.75:m.y
      const t0=Math.max(0,t-start)
      const from=m.prior
      const moving=!pick&&from&&from.pos!==m.pos&&t0<245&&user.motion
      if(moving){
        const amount=t0/245
        const k=amount*amount*(3-2*amount)
        x=from.x+(m.x-from.x)*k
        y=from.y+(m.y-from.y)*k-m.size*.61*Math.sin(Math.PI*amount)
      }
      m.record.x=x;m.record.y=y
      state.x=x;state.y=y
      state.time=user.motion?t/1000:0
      state.size=m.size*(m.giant?1.23:1)*(pick?1.44:state.selected?1.09:1)
      if((m.upgrade||m.arrival)&&t0<460&&user.motion){
        const k=t0/460
        state.size*=1+.21*Math.sin(k*Math.PI)
        state.hit=.52*(1-k)**2
        state.y-=m.size*.28*Math.sin(k*Math.PI)
      }else state.hit=0
      state.heading=pick?-.44:m.bench?-.29:(m.x<origin.width/2?1:-1)*(m.enemy?.36:.43)
      if(m.lastX!==x||m.lastY!==y||m.info.hidden!==pick){
        m.info.style.left=x+'px';m.info.style.top=y+'px'
        m.info.hidden=pick
        m.lastX=x;m.lastY=y
      }
    }
    stage.draw(states)
  }
  // Coalesce high-frequency touch samples into a single redraw per frame.
  let requested=0
  const onHold=()=>{
    if(!requested)requested=requestAnimationFrame(t=>{requested=0;paint(t)})
  }
  layer.addEventListener('hold',onHold)
  const resize=new ResizeObserver(layout)
  resize.observe(layer)
  layout()
  showRange(g.players[0].board[selected],selected,g)
  if(item>=0)showGearTargets(g.players[0],g.players[0].items[item])
  const animate=stage.renderer&&members.some(m=>m.arrival||m.upgrade||m.prior&&m.prior.pos!==m.pos)
  const stopIdle=idlePoses(paint,stage.renderer?20:110,'.codex-library,.veil,.showcase',animate?start+490:0)
  lastStop=()=>{
    resize.disconnect()
    stopIdle()
    cancelAnimationFrame(requested)
    layer.removeEventListener('hold',onHold)
    // Keep uploaded geometry and reuse it on the next render.
    if(!document.querySelector('.prep-3d'))stage.clear()
  }
}

// Draft, awakening and scouting can cover a paused battle. Keep the battlefield
// camera and its last pose intact while the smaller formation is being viewed.
let stopPreview
export function previewModels(container){
  stopPreview?.()
  stopPreview=null
  if(!container)return
  const stage=previewStage()
  stage.attach(container)
  const boxes=Array.from(container.querySelectorAll('[data-preview]'))
  const draft=container.classList.contains('draft')
  let states=[]
  const paint=now=>{
    for(const s of states)s.time=user.motion?now/1000:0
    stage.draw(states)
  }
  const layout=()=>{
    stage.resize()
    const rect=container.getBoundingClientRect()
    states=boxes.map((el,i)=>{
      const {left,top,width,height}=el.getBoundingClientRect()
      const id=+el.dataset.preview
      return {id,key:i,phase:i*.69,x:left+width*.5-rect.left,y:top+height*(draft?.97:.85)-rect.top,
        size:Math.min(width*.51,height*(draft?.423:.366)),heading:draft?-.38:.38,tilt:draft?.12:.24}
    })
    paint(performance.now())
  }
  const ro=new ResizeObserver(layout)
  ro.observe(container)
  layout()
  const stopIdle=idlePoses(paint,stage.renderer?76:170,'.codex-library,.showcase')
  stopPreview=()=>{
    ro.disconnect()
    stopIdle()
    stage.clear()
  }
}
