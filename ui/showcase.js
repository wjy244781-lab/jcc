import {trial} from './skill-preview.js'
import {exhibitStage} from './stage.js'
import {palette} from './rig.js'
import {icon,portrait,traitIcon,rarity,fullArt} from './art.js'
import {HEROES,TRAITS,skillText} from '../game/content.js'
import {user} from './profile.js'

const actions={idle:'待机',walk:'行走',attack:'普攻',skill:'施法'}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const button=(key,title,glyph)=>`<button class="ib" data-view="${key}" title="${title}" aria-label="${title}">${icon(glyph)}</button>`

export function openModel(initial,art=false){
  if(document.querySelector('.showcase'))return
  const root=document.createElement('dialog')
  root.className='showcase'
  root.setAttribute('aria-label','弈子 3D 赏鉴')
  root.innerHTML=`<div class="vista"></div><div class="mist"></div>
    <header><button data-view="close" autofocus>${icon('back')} 返回</button><span>弈子赏鉴</span>
      <div class="art-toggle"><button data-view="3d">3D 模型</button><button data-view="face">头像</button><button data-view="art">全身像</button></div>
      <select class="filter-cost" aria-label="按费用筛选">
        <option value="0">全部费用</option>${[1,2,3,4,5,6].map(c=>`<option value="${c}">${c} 费</option>`).join('')}
      </select><small></small></header>
    <div class="turntable">
      <div class="orbit"></div><div class="plinth"></div>
      <div class="doll"></div>
      <span class="orbit-hint">拖动旋转　·　上下调整视角</span>
    </div>
    <div class="gallery-art"></div>
    <div class="model-zoom">${button('plus','放大','plus')}${button('minus','缩小','minus')}${button('reset','恢复视角','roll')}${button('closeup','面部特写','eye')}</div>
    <div class="bio"><div class="story"></div>
      <div class="perform">${Object.entries(actions).map(([k,v])=>`<button data-view="${k}">${v}</button>`).join('')}</div>
      <button data-view="spin">${icon('roll')} 自动旋转</button>
    </div>
    <footer>${button('prev','上一位','left')}<div class="reel">${HEROES.map(h=>`<button data-hero="${h.id}" style="--color:${rarity[h.cost-1]}" aria-label="${h.name}" title="${h.name}">${portrait(h.id)}</button>`).join('')}</div>${button('next','下一位','right')}</footer>`
  document.body.append(root)
  root.showModal()
  const select=s=>root.querySelector(s)
  const view=select('.turntable'),stage=exhibitStage()
  stage.attach(select('.doll'))
  const preview=trial(view)
  let roster=HEROES.map(h=>h.id)
  let id,frame=0,angle,tilt,zoom,spin=false,hold=null,mode='idle',start=0,last=0,dirty=false
  let blend=null,combatView=0
  const closeup=select('[data-view=closeup]')
  function limit(){return id===53?5.35:1.85}
  function switchAction(next){
    const actor=stage.actors.get(0)
    const now=performance.now()
    if(actor&&user.motion&&!art){
      const pose=actor.rig.bones.map(b=>({position:b.position.clone(),rotation:b.quaternion.clone()}))
      blend={pose,start:now,from:combatView}
    }
    mode=next
    if(id===53&&zoom>2.55&&(mode==='attack'||mode==='skill'))zoom=1
    start=now
    art=false
  }
  function paint(now){
    if(art)return
    const dt=clamp((now-last)*.001,0,.1)
    last=now
    if(spin)angle+=dt*.68
    const w=stage.width,h=stage.height
    const elapsed=Math.max(0,(now-start)*.001)
    const attacking=mode==='attack'||mode==='skill'
    const progress=blend?clamp((now-blend.start)/215,0,1):1
    const mix=progress*progress*(3-2*progress)
    if(progress===1)blend=null
    combatView=blend?blend.from*(1-mix)+Number(attacking)*mix:Number(attacking)
    const fullHeight=id===53?.358:[0,11,22,26,34,41,45].includes(id)?.432:[60,57,17,35].includes(id)?.34:.379
    const standing=Math.min(w*.425,h*fullHeight)
    const scale=standing+(Math.min(w*.32,h*.326)-standing)*combatView
    const aimOffset=id===53?.62:id===54?.59:id===44?-.47:0
    const heading=angle+aimOffset*combatView
    const y=h*.856+scale*(zoom-1)*(id===53?1.86:1.55)
    const shift=id===53||id===54?Math.sin(heading)*combatView*.115*w:0
    const x=w*.5-shift
    const spell=preview({id,mode,elapsed,w,h,x,y,angle:heading,size:scale*zoom})
    const action=spell?.action??(mode==='attack'?Math.min(1,elapsed%1.7/.97):0)
    if(view.style.getPropertyValue('--foot')!==y+'px')view.style.setProperty('--foot',y+'px')
    const focus=id===53?clamp((zoom-1.45)/2.1,0,1):0
    stage.draw([{id,key:0,x,y,size:scale*zoom,heading,tilt,action,blend:blend?.pose,mix,
      faceFocus:focus*focus*(3-2*focus),
      offHand:mode==='attack'&&Math.floor(elapsed/1.7)%2===1,phase:id*.31,time:user.motion||mode!=='idle'?now*.001:0,move:mode==='walk'?1:0,cast:!!spell,castTint:spell?.ink}])
    const current=stage.actors.get(0)
    spell?.paint(current)
    if(id===53&&current&&!current.loadingMaps){
      current.loadingMaps=true
      const maps=Object.values(current.mesh.material.uniforms)
        .map(u=>u.value?.userData?.ready).filter(Boolean)
      if(maps.length)Promise.all(maps).then(()=>{
        if(root.open&&stage.actors.get(0)===current){dirty=true;schedule()}
      })
    }
  }
  function schedule(){
    if(!frame&&!art&&!document.hidden&&(dirty||user.motion||mode!=='idle'||spin))
      frame=requestAnimationFrame(animate)
  }
  function animate(t){
    frame=0
    // Spend fewer shadow passes on breathing poses. Keep touch rotation
    // responsive and coalesce all pointer samples into one visible frame.
    const interval=!stage.renderer?45:mode==='idle'&&!spin?30:12
    if(dirty||t-last>interval)paint(t)
    dirty=false
    schedule()
  }
  function visibility(){
    if(document.hidden){
      cancelAnimationFrame(frame)
      frame=0
    }else schedule()
  }
  function controls(){
    root.classList.toggle('art-open',!!art)
    root.classList.toggle('face-open',art==='face')
    for(const btn of root.querySelectorAll('.art-toggle button'))btn.setAttribute('aria-pressed',String(btn.dataset.view===(art==='face'?'face':art?'art':'3d')))
    select('[data-view=spin]').setAttribute('aria-pressed',String(spin))
    for(const el of root.querySelectorAll('.perform button'))el.setAttribute('aria-pressed',!art&&el.dataset.view===mode?'true':'false')
    select('.orbit-hint').hidden=zoom>1.02
    closeup.hidden=id!==53
    closeup.setAttribute('aria-pressed',String(zoom>=3.55))
    closeup.title=zoom>=3.55?'全身视角':'面部特写'
    closeup.setAttribute('aria-label',closeup.title)
    select('[data-view=plus]').disabled=zoom>=limit()
    select('[data-view=minus]').disabled=zoom<=.66
    paint(performance.now())
    schedule()
  }
  function startingAngle(hero){
    if(hero===53)return 0
    if(hero===54)return .18
    if([5,22,47].includes(hero))return .5
    return [6,11,49,61].includes(hero)?-.095:-.29
  }
  function reset(){
    angle=startingAngle(id);tilt=id===53?.054:.115;zoom=1;spin=false
    controls()
  }
  function change(next){
    blend=null
    if(tilt===(id===53?.054:.115))tilt=next===53?.054:.115
    if(!spin&&angle===startingAngle(id))angle=startingAngle(next)
    id=next
    if(id!==53)zoom=zoom>2.55?1:Math.min(zoom,1.85)
    const hero=HEROES[id],style=palette(id)
    select('.gallery-art').innerHTML=fullArt(id)+portrait(id)
    select('.gallery-art').style.setProperty('--border',rarity[hero.cost-1])
    root.style.setProperty('--gem',style.gem)
    root.style.setProperty('--tone',style.primary)
    select('header small').textContent=String(roster.indexOf(id)+1).padStart(2,'0')+' / '+roster.length
    const skills=(hero.back?[hero,hero.back]:[hero]).map((form,i)=>
      `<h3>${icon('gem')} ${hero.back?(i?'后排 · ':'前排 · '):''}${form.skill}</h3><p>${skillText(hero,1,i*14)}</p>`).join('')
    select('.story').innerHTML=`<div class="model-name"><h2>${hero.name}</h2><b style="color:${rarity[hero.cost-1]}">${hero.cost} 费</b></div>
      <div class="faction">${hero.traits.map(i=>`<span>${traitIcon(i)} ${TRAITS[i].name}</span>`).join('')}</div>
      ${skills}`
    select('.bio').scrollTop=0
    select('.story').scrollTop=0
    select('[aria-current]')?.removeAttribute('aria-current')
    const active=select('[data-hero="'+id+'"]')
    active.setAttribute('aria-current','true')
    centerHero()
    start=performance.now()
    controls()
  }
  function centerHero(){
    const active=select('[aria-current]'),reel=select('.reel')
    reel.scrollLeft=active.offsetLeft+(active.offsetWidth-reel.clientWidth)/2
  }
  function magnify(step){
    const rate=id===53?Math.max(1,zoom*.92):1
    zoom=clamp(zoom+step*rate,.66,limit())
    controls()
  }
  select('.filter-cost').addEventListener('change',e=>{
    const cost=Number(e.target.value)
    roster=HEROES.filter(h=>!cost||h.cost===cost).map(h=>h.id)
    for(const b of root.querySelectorAll('[data-hero]'))b.hidden=!roster.includes(+b.dataset.hero)
    change(roster.includes(id)?id:roster[0])
  })
  function step(delta){
    change(roster[(roster.indexOf(id)+delta+roster.length)%roster.length])
  }
  function key(e){
    if(e.target===select('.filter-cost'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      step(e.key==='ArrowLeft'?-1:1)
    }
  }
  root.addEventListener('click',e=>{
    e.stopPropagation()
    const b=e.target.closest('button')
    if(!b)return
    const k=b.dataset.view
    if('hero' in b.dataset)return change(+b.dataset.hero)
    if(k==='close')return root.close()
    if(k==='art'||k==='3d'||k==='face'){
      art=k==='face'?'face':k==='art'
      start=performance.now()
      return controls()
    }
    if(k==='prev'||k==='next')return step(k==='prev'?-1:1)
    if(k==='reset')return reset()
    if(k==='closeup'&&id===53){
      if(zoom>=3.55)return reset()
      if(mode==='attack'||mode==='skill')switchAction('idle')
      angle=0;tilt=.054;zoom=limit();spin=false
      return controls()
    }
    if(k==='plus'||k==='minus')return magnify(k==='plus'?.17:-.17)
    if(k==='spin')spin=!spin
    if(k in actions)switchAction(k)
    controls()
  })
  select('.reel').addEventListener('wheel',e=>{
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();e.currentTarget.scrollLeft+=e.deltaY}
  },{passive:false})
  const print=select('.gallery-art')
  let swipe
  print.onpointerdown=e=>{
    swipe={x:e.clientX,y:e.clientY}
    print.setPointerCapture(e.pointerId)
  }
  print.onpointerup=e=>{
    if(!swipe)return
    const dx=e.clientX-swipe.x
    if(Math.abs(dx)>Math.max(35,Math.abs(e.clientY-swipe.y)))step(dx<0?1:-1)
    swipe=null
  }
  print.onlostpointercapture=()=>{swipe=null}
  view.onpointerdown=e=>{
    if(hold||e.button!==0)return
    view.setPointerCapture(e.pointerId)
    hold={x:e.clientX,y:e.clientY,angle,tilt,pointer:e.pointerId}
    spin=false;controls()
  }
  view.onpointermove=e=>{
    if(hold?.pointer!==e.pointerId)return
    angle=hold.angle+(e.clientX-hold.x)*.013
    tilt=clamp(hold.tilt-(e.clientY-hold.y)*.005,id===53?-.26:0,.73)
    dirty=true
    schedule()
  }
  view.onlostpointercapture=()=>{hold=null}
  view.addEventListener('wheel',e=>{e.preventDefault();magnify(-Math.sign(e.deltaY)*.09)},{passive:false})
  const resize=new ResizeObserver(()=>{stage.resize();centerHero();paint(performance.now())})
  resize.observe(view)
  window.addEventListener('keydown',key,true)
  document.addEventListener('visibilitychange',visibility)
  root.addEventListener('close',()=>{
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('keydown',key,true)
    resize.disconnect()
    stage.clear()
    root.remove()
  },{once:true})
  id=HEROES[initial]?initial:11
  reset();change(id)
}
