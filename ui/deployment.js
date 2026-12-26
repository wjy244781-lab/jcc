import {battleStage,previewStage} from './stage.js'
import {HEROES} from '../game/content.js'
import {itemIcon,rarity} from './art.js'
import {user} from './profile.js'

let lastStop,held=null
export function dragModel(k,x,y){
  held=k==null?null:{k,x,y}
  document.querySelector('.prep-3d')?.dispatchEvent(new Event('hold'))
}

export function deployModels(g,selected) {
  lastStop?.()
  lastStop=null
  held=null
  if(!g||g.phase==='battle'||g.phase==='end')return
  const layer=document.querySelector('.prep-3d')
  const stage=battleStage()
  stage.attach(layer)
  const members=[]
  for(const slot of document.querySelectorAll('.slot.occupied')){
    const pos=Number(slot.dataset.i),enemy=slot.dataset.a==='foe',bench=pos>=28
    const u=bench?g.players[0].bench[pos-28]:(enemy?g.enemy:g.players[0]).board[pos]
    const key=(enemy?'e':'p')+u.uid
    const info=document.createElement('div')
    info.className='piece-info'+(enemy?' rival':'')+(bench?' reserve':'')+(u.mutation!=null?' awakened-unit':'')
    info.innerHTML=`<span class="piece-health"></span><span class="piece-stars">${'★'.repeat(u.star)}</span>
      <div class="piece-items">${u.items.map(i=>itemIcon(i)).join('')}</div>`
    info.style.setProperty('--rare',rarity[HEROES[u.id].cost-1])
    const shadow=document.createElement('div')
    shadow.className='mini-base'+(enemy?' rival':'')+(pos===selected&&!enemy?' highlighted':'')
    layer.prepend(shadow)
    layer.append(info)
    members.push({pos,slot,enemy,bench,info,shadow,
      state:{key,id:u.id,phase:u.uid*.72,heading:enemy?-.4:.46,selected:!enemy&&selected===pos,tilt:bench?.24:.44},
      star:u.star})
  }
  let frame=0,origin,last=-1000
  function layout(){
    stage.resize()
    origin=layer.getBoundingClientRect()
    for(const m of members){
      const box=m.slot.getBoundingClientRect()
      const w=box.width,h=box.height
      m.x=box.left+w*.5-origin.left
      m.y=box.top+h*(m.bench?.9:.98)-origin.top
      m.size=(m.bench?Math.min(.432*h,.42*w):Math.min(h*.705,w*.5))*(1+.043*(m.star-1))
      const sz=m.size
      m.info.style.fontSize=sz+'px'
      m.shadow.style.fontSize=sz+'px'
      m.shadow.style.left=m.x+'px';m.shadow.style.top=m.y+'px'
      m.slot.style.setProperty('--model-size',sz+'px')
    }
    paint(performance.now())
  }
  function paint(t){
    const dragging=!!held
    const states=[]
    for(const m of members){
      const state=m.state
      const pick=dragging&&!m.enemy&&m.pos===held.k
      const x=pick?held.x-origin.left:m.x
      const y=pick?held.y-origin.top+m.size*.75:m.y
      state.x=x;state.y=y
      state.time=user.motion?t/1000:0
      state.size=m.size*(pick?1.44:state.selected?1.09:1)
      state.heading=pick?-.44:m.bench?-.29:(m.x<origin.width/2?1:-1)*(m.enemy?.48:.68)
      if(m.lastX!==x||m.lastY!==y||m.info.hidden!==pick){
        m.info.style.left=x+'px';m.info.style.top=y+'px'
        m.info.hidden=pick
        m.lastX=x;m.lastY=y
      }
      states.push(state)
    }
    stage.draw(states)
    last=t
  }
  function idle(t){
    if(!document.hidden&&user.motion&&!held&&t-last>(stage.renderer?58:145)
      &&!document.querySelector('.codex-library,.veil,.showcase'))paint(t)
    frame=requestAnimationFrame(idle)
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
  frame=requestAnimationFrame(idle)
  lastStop=()=>{
    resize.disconnect()
    cancelAnimationFrame(frame)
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
  let states=[], frame, last=0
  const paint=now=>{
    last=now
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
  function loop(now){
    if(!document.hidden&&user.motion&&now-last>(stage.renderer?76:170)
      &&!document.querySelector('.codex-library,.showcase'))paint(now)
    frame=requestAnimationFrame(loop)
  }
  const ro=new ResizeObserver(layout)
  ro.observe(container)
  layout()
  frame=requestAnimationFrame(loop)
  stopPreview=()=>{
    ro.disconnect()
    cancelAnimationFrame(frame)
    stage.clear()
  }
}
