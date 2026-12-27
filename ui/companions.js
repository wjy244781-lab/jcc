import {spiritStage} from './stage.js'
import {hareId} from './spirit.js'
import {user} from './profile.js'
import {sound} from './sound.js'
import {lifeVolley} from './life-fx.js'

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const positions=new WeakMap()

function createHare(field,player,side,position){
  const stage=spiritStage(side)
  const el=document.createElement('div')
  el.className='companion'+(side?' visiting':'')
  el.setAttribute('role','img')
  el.innerHTML='<div class="hare-shadow"></div><div class="hare-model"></div><div class="hare-vital"><b></b><span></span><em></em></div>'
  field.append(el)
  const model=el.querySelector('.hare-model'),vital=el.querySelector('.hare-vital')
  vital.querySelector('b').textContent=player.level
  const nickname=document.createElement('strong')
  nickname.textContent=player.name
  vital.append(nickname)
  const name=side?'对手小小英雄 · 霞团':'小小英雄 · 云团'
  function life(hp){
    el.setAttribute('aria-label',name+'　生命 '+hp)
    vital.querySelector('em').textContent=hp
    vital.querySelector('span').style.setProperty('--life',clamp(hp/(player.maxHp??100)*100,0,100)+'%')
  }
  life(player.hp)
  stage.attach(model)
  const state={key:side,id:hareId+side,tilt:.18,phase:side*2,heading:side?-.6:.6}
  let last=0,still=0,heading=state.heading,width,height
  function resize(){
    stage.resize()
    width=field.clientWidth
    height=field.clientHeight
    if(position.home){
      const landscape=innerWidth>innerHeight
      const playing=field.closest('.playing')
      const atBench=playing&&!side&&!player.bench[6]&&!player.board[26]
      const x=side?(landscape?1.012:.875):atBench?.745:landscape?1.025:.945
      position.x=position.tx=x
      position.y=position.ty=side?(landscape?.115:.23):atBench?1.027:.91
    }
    state.size=stage.width*.415
    state.x=stage.width*.5
    state.y=stage.height*.913
  }
  function paint(now,force=false){
    const dt=Math.min(.08,(now-last)/1000)
    const {x,y,tx,ty}=position
    const dx=(tx-x)*width,dy=(ty-y)*height
    const length=Math.hypot(dx,dy)
    const moving=length>.2
    const delay=stage.renderer?(moving||state.hit||state.celebrate?10:32):50
    if(!force&&((!user.motion&&!moving)||now-last<delay))return
    last=now
    if(moving){
      const step=user.motion?Math.min(1,dt*Math.min(11,width*.79/length)):1
      position.x=x+(tx-x)*step
      position.y=y+(ty-y)*step
      if(length<1||!user.motion){position.x=tx;position.y=ty}
      heading=Math.atan2(dx,dy)
      still=0
    }else if((still+=dt)>.22){
      heading=position.x>.5?-.55:.55
    }
    const angle=heading-state.heading
    state.heading+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*14))
    state.move=user.motion?Math.min(1,length/Math.max(1,state.size)) : 0
    state.time=user.motion?now/1000:0
    if(moving||force){
      el.style.left=position.x*100+'%'
      el.style.top=position.y*100+'%'
      el.classList.toggle('vital-below',position.y*height<state.size*.94)
      el.classList.toggle('running',state.move>.05)
    }
    stage.draw([state])
  }
  resize()
  return {position,el,life,state,resize,paint,stage,player}
}

export function companions(g){
  const field=document.querySelector('.field')
  if(!field||g.phase==='end')return
  let position=positions.get(g)
  if(!position){
    const x=innerWidth>innerHeight?-.02:.052
    position={x,y:.994,tx:x,ty:.994,home:true}
    positions.set(g,position)
  }
  const hares=[createHare(field,g.players[0],0,position)]
  if(!g.pve&&g.enemy){
    const x=innerWidth>innerHeight?1.012:.872
    hares.push(createHare(field,g.enemy,1,{x,y:.316,tx:x,ty:.316,home:true}))
  }
  const mark=document.createElement('div')
  mark.className='waypoint'
  mark.hidden=true
  field.append(mark)
  let frame=0,covered=false,markUntil=0
  let volley=null
  function draw(now){
    frame=0
    if(covered||document.hidden)return
    for(const hare of hares)hare.paint(now)
    if(!mark.hidden&&now>=markUntil)mark.hidden=true
    if(user.motion||!mark.hidden)frame=requestAnimationFrame(draw)
  }
  function visibility(){
    covered=!!document.querySelector('.veil,.codex-library,.showcase')
    if(!frame&&!covered&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  const obs=new MutationObserver(visibility)
  obs.observe(document.body,{childList:true,attributeFilter:['class']})
  obs.observe(document.getElementById('overlay'),{childList:true})
  document.addEventListener('visibilitychange',visibility)
  const ro=new ResizeObserver(()=>{
    for(const hare of hares){hare.resize();hare.paint(performance.now(),true)}
    volley?.resize()
  })
  ro.observe(field)
  visibility()
  return {
    move(x,y){
      if(covered||volley?.started)return
      const rect=field.getBoundingClientRect()
      position.home=false
      position.tx=clamp((x-rect.left)/rect.width,0,1)
      position.ty=clamp((y-rect.top)/rect.height,.052,1)
      mark.style.left=position.tx*100+'%'
      mark.style.top=position.ty*100+'%'
      mark.hidden=false
      markUntil=performance.now()+655
      if(user.motion)mark.animate([
        {opacity:1,transform:'translate(-50%,-50%) scale(1.33,.77)'},
        {opacity:.95,transform:'translate(-50%,-50%) scale(.8,.46)',offset:.55},
        {opacity:0,transform:'translate(-50%,-50%) scale(.68,.39)'}
      ],{duration:650})
      sound('waypoint')
      visibility()
    },
    // The outcome may change right up to the final hit.
    settle(progress,skip){
      volley??=lifeVolley(g,hares,field)
      volley?.update(progress,skip)
      return !!volley
    },
    destroy(){
      obs.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange',visibility)
      cancelAnimationFrame(frame)
      volley?.destroy()
      for(const hare of hares)hare.stage.clear(true)
    }
  }
}
