import {beforeFight} from '../game/season.js'
import {deployModels,dragModel,previewModels,showRange,showGearTargets} from './deployment.js'
import {openModel} from './showcase.js'
import {validSave} from '../game/save.js'
import { HEROES, ITEMS, marketBonus } from '../game/content.js'
import { railView } from './rail-view.js'
import { isComponent, ensureRemover, isRemover } from '../game/gear.js'
import { createMatch, act, rapidRoll, sellValue, mutationTargets, sortShop } from '../game/match.js'
import { autoSlot, suggestedTeam } from '../game/ai.js'
import { icon, escapeHTML as esc, itemIcon, coin, crystal } from './art.js'
import { openLibrary, getPlan } from './library.js'
import { lobby, user, modes, readSave, writeSave, saveUser, record, themes, packs, btn, profile, history, quests, claim, store, payments } from './profile.js'
import { arena, bench, equipmentFocus, forgePanel, seasonChoice, scout, report, choice, podium, timeline, unitAt, incomeInfo, forgeConfirm, poolDetail } from './arena.js'
import { createReplay } from './replay.js'
import { mountMeter } from './combat-meter.js'
import { sound,volume } from './sound.js'
import { companions } from './companions.js'

const $=s=>document.querySelector(s)
const app=$('#app'),overlay=$('#overlay')
const android=/\bYunhaiAndroid\//.test(navigator.userAgent)
if(android)document.documentElement.classList.add('android-game')
const key='yunhai.match.s13.v2'
let saved=readSave(key),g=null,selected=-1,item=-1,hover=-1,focusPos=-1,drag=null,ignoreClick=0
let replay=null,paused=false,timer,confirmAction,backAction,metric='damage',side=0
let previousDuel,returnMatch
let spirits,updateMeter,rail=0,folded=false,standings=true,rewatching=false
let lastRoll=-Infinity
const rollInterval=1200
let rollTimer=null
function stopRolling(){
  clearTimeout(rollTimer)
  rollTimer=null
}
function rollWhileHeld(){
  if(document.hidden||drag||!active())return stopRolling()
  // Count the shop update and save time inside the 100 ms repeat period.
  const next=performance.now()+(rollTimer===null?350:100)
  if(!action('roll'))return stopRolling()
  rollTimer=setTimeout(rollWhileHeld,Math.max(0,next-performance.now()))
}
const me=()=>g?.players[0]
const active=()=>g?.phase==='prep'&&!overlay.firstChild&&!$('.codex-library,.showcase')
const canGear=()=>active()||g?.phase==='battle'&&replay?.canEdit&&!rewatching&&!overlay.firstChild&&!$('.codex-library,.showcase')
const myUnits=()=>me().board.concat(me().bench)
function toast(msg) {
  const box=$('#toast')
  clearTimeout(timer)
  box.textContent=msg
  box.classList.add('on')
  timer=setTimeout(()=>box.classList.remove('on'),2300)
}
function clear(){selected=item=hover=-1}
function cache(){
  saved=g?.phase==='end'?null:g
  if(!writeSave(key,saved))toast('本地存储空间不足，请保留此页面')
}
function render(){
  document.body.classList.toggle('reduced',!user.motion)
  spirits?.destroy()
  app.innerHTML=g?arena(g,selected,item,rail,folded,standings):lobby(saved)
  deployModels(g,selected,item)
  spirits=g?companions(g):null
  updateGlitch()
}
let glitchTimer,glitchRound
function updateGlitch(){
  if(!me()?.glitch||!g.pve||g.phase!=='prep'){
    clearInterval(glitchTimer)
    glitchTimer=glitchRound=null
  }else if(glitchRound!==g.round){
    glitchRound=g.round
    clearInterval(glitchTimer)
    glitchTimer=setInterval(()=>{
      if(!active()||document.hidden||drag||rollTimer!==null)return
      if(!act(g,'glitch')){lastRoll=-Infinity;cache();render()}
    },2500)
  }
}
function hide(){
  previewModels(null)
  overlay.replaceChildren()
  confirmAction=backAction=null
  replay?.pause(paused)
}
function close(){
  const back=backAction
  hide()
  if(back)back()
}
function panel(title,body,{wide=false,back=null,locked=false}={}){
  stopRolling()
  $('#toast').classList.remove('on')
  replay?.pause(true)
  backAction=back
  overlay.innerHTML=`<div class="veil" data-locked="${locked}"><section role="dialog" aria-modal="true" aria-label="${esc(title)}" class="panel ${wide?'wide':''}">
  <div class="panel-head"><h2>${esc(title)}</h2>${locked?btn('leave','存档并返回大厅','home'):btn('close','关闭','close')}</div>${body}</section></div>`
  previewModels(overlay.querySelector('.formation,.draft,.targets'))
}
function confirm(title,body,action,label='确定',back=null){
  confirmAction=action
  panel(title,body+'<div class="buttons"><button class="soft" data-a="close">取消</button><button data-a="yes" class="primary">'+label+'</button></div>',{back})
}
function checkpoint(){
  if(!rewatching&&g?.battle?.live&&replay?.canEdit){
    g.battle.live.tick=replay.tick
    cache()
  }
}
function home(){
  checkpoint()
  returnMatch=null;rewatching=false
  replay?.destroy();replay=null;paused=false;hide();clear();g=null;render()
}
function enter(game){
  lastRoll=-Infinity
  g=game
  if(previousDuel?.saveId!==g.saveId||!g.lastBattle)previousDuel=null
  ensureRemover(me())
  sortShop(me())
  rail=0;folded=false;standings=true;rewatching=false
  clear();hide();cache();render()
  if(g.phase==='battle') play()
  if(g.phase==='choice')decisions()
  else if(g.phase==='prep'&&me().season.offers.length)panel(...seasonChoice(g),{locked:true,wide:true})
  if(g.round===1&&g.phase==='prep') toast('开局奇遇 · '+g.encounter.name+'　'+g.encounter.desc)
}
function start(){
  const m=createMatch(Date.now(),user.difficulty,user.name)
  m.saveId=String(m.seed)
  enter(m)
}
function decisions(){
  if(g.choice.type==='mutation'){
    const valid=mutationTargets(me(),g.choice.options[0])
    if(!valid.includes(focusPos))focusPos=valid[0]
  }
  panel(...choice(g,focusPos),{locked:true,wide:true})
}
function play(again=false){
  rewatching=again
  replay?.destroy()
  paused=false
  hide()
  $('#toast').classList.remove('on')
  const b=g.battle
  updateMeter=mountMeter($('.arena'),b)
  replay=createReplay($('#replay'),b,{motion:user.motion,speed:user.speed,reserves:me().bench,
    rosterSlots:again?[]:me().board,startTick:again?0:b.live?.tick??0,sound,onSalvo:spirits?.settle,onFinish(){
    if(g?.battle!==b)return
    if(drag)drop({pointerId:drag.pointer,clientX:0,clientY:0,type:'pointercancel'})
    sound('finish')
    if(again){
      // A rewatch is read-only. Restore the current shop and roster exactly.
      replay.destroy();replay=null;rewatching=false;paused=false
      g=returnMatch.game;rail=returnMatch.rail;folded=returnMatch.folded
      returnMatch=null
      clear();render()
      if(g.phase==='end')end()
      return
    }
    // Keep the previous round in memory without storing an extra frame log.
    // Capture the roster before settlement applies rewards and opens the shop.
    const snapshot={...g,battle:null,lastBattle:null}
    previousDuel=typeof structuredClone==='function'?structuredClone(snapshot):JSON.parse(JSON.stringify(snapshot))
    previousDuel.battle=b
    doAction('next')
  },onTick(t,units){
    updateMeter(t)
    if(rail===1)markFallen(units)
    $('#clock').textContent=Math.max(0,Math.ceil(b.duration-t))
    $('.timer i').style.width=Math.max(0,100-100*t/(b.duration||1))+'%'
  }})
}
function markFallen(units){
  for(const button of app.querySelectorAll('.live-picks button')){
    const uid=me().board[button.dataset.i].uid
    const fallen=units.some(u=>u.uid===uid&&!u.side&&u.hp<=0)
    button.classList.toggle('fallen',fallen)
  }
}
// Keep the running replay and its 3D field mounted when changing tabs or gear.
function refreshGear(){
  if(g.phase!=='battle')return render()
  const stock=$('.battle-gear'),x=stock.scrollLeft,y=stock.scrollTop
  $('.leftbar').outerHTML=railView(g,item,rail)
  $('.battle-gear').scrollTo(x,y)
  $('.equipment-focus').outerHTML=equipmentFocus(g,selected,item,rail)
  $('.bench').outerHTML=bench(me(),selected,true)
  $('.arena').classList.toggle('gearing',item>=0)
  for(const target of app.querySelectorAll('.combat-target'))
    target.classList.toggle('chosen',+target.dataset.i===selected)
  if(rail===1)markFallen(g.battle.frames[replay.tick].units)
}
function unselect(){
  clear()
  refreshGear()
}
function refit(type,a,b){
  if(!canGear())return toast(rewatching?'回放中仅可查看装备':'本轮战斗已结束')
  const frames=g.battle.frames
  const removing=type==='unequip'||type==='equip'&&isRemover(me().items[a])
  const error=act(g,type,a,b,replay.tick)
  if(error){toast(error);sound('error');return}
  clear()
  if(type==='unequip'&&unitAt(me(),a)?.items.length)selected=a
  rail=1
  if(frames!==g.battle.frames){
    updateMeter=mountMeter($('.arena'),g.battle)
    replay.refresh()
  }
  refreshGear()
  cache()
  sound(type)
  toast(removing?'已拆卸 · 装备已放回背包':type==='combine'?'已合成装备':'穿戴成功')
}
function showReport(){
  const b=g.lastBattle
  if(!b)return
  const canReplay=g.phase!=='battle'&&previousDuel?.battle.stage===b.stage
  const title=g.phase==='end'?'末轮':'上一轮'
  panel(title+' · '+(['胜利','战败'][b.winner]||'平局'),report(b,canReplay,metric,side),{back:g.phase==='end'?end:null})
}
function rewatch(){
  if(!previousDuel||g.phase==='battle'||previousDuel.battle.stage!==g.lastBattle?.stage)return
  returnMatch={game:g,rail,folded}
  hide();clear();rail=0;folded=false
  g=previousDuel
  render()
  play(true)
}
function end(){
  panel((g.placement===1?'云海之巅 · ':'对局结束 · ')+'第 '+g.placement+' 名',podium(g),{wide:true,locked:true})
}
function rollFeedback({bought,held,error}){
  const parts=[]
  if(bought.length){
    const counts=new Map()
    for(const id of bought)counts.set(id,(counts.get(id)??0)+1)
    const cards=[...counts].map(([id,n])=>HEROES[id].name+(n>1?' ×'+n:''))
    parts.push('自动买入 '+cards.join('、')+'　−'+bought.length*6+' 金币')
  }
  if(held)parts.push(held.error.split('，')[0]+'，已保留'+HEROES[held.id].name+'，停顿后可刷新')
  else if(error)parts.push(error)
  toast(parts.join(' · '))
  sound(bought.length?'buy':'error')
}
function doAction(type,...args){
  if(g.phase==='battle'&&['equip','unequip','combine'].includes(type))return refit(type,...args)
  const p=me(),before=p.level
  const offer=type==='season'&&p.season.offers[0]
  const bonus=offer?.kind==='market'&&offer.options[args[0]]?.id!=null&&marketBonus(p.season)
  const rank=id=>Math.max(0,...myUnits().filter(u=>u?.id===id).map(u=>u.star))
  const bought=type==='buy'?p.shop[args[0]]:null
  const old=bought!=null?rank(bought):0
  const streak=type==='roll'&&(rollTimer!==null||performance.now()-lastRoll<=rollInterval)
  const auto=streak?rapidRoll(g):null
  const error=auto?null:act(g,type,...args)
  lastRoll=type==='roll'&&!error?performance.now():-Infinity
  if(error){toast(error);sound('error');return}
  if(auto&&!auto.refreshed&&!auto.bought.length)return rollFeedback(auto)
  if(type==='next'){replay?.destroy();replay=null;rewatching=false;paused=false}
  if(['start','next','choose'].includes(type)){rail=0;folded=false;standings=true}
  hide()
  if(auto&&(auto.bought.length||auto.held))rollFeedback(auto)
  else if(bonus){sound('level');toast('黑市收菜 · '+offer.options[args[0]].name+'　+'+bonus+' 金币')}
  else if(p.level>before) {sound('level');toast('升至 '+p.level+' 级 · 可上阵 '+p.capacity+' 名棋子')}
  else if(bought!=null&&old&&rank(bought)>old){sound('level');toast(HEROES[bought].name+' 升至 '+rank(bought)+' 星')}
  else if(type==='next'&&g.phase==='prep'){
    const b=g.lastBattle
    toast((['胜利','战败'][b.winner]||'平局')+'　'+(b.damage?'−'+b.damage+' 生命　':'')+'+'+b.rewards.gold+' 金币')
  }else sound(type)
  clear()
  if(type==='unequip')selected=args[0]
  if(g.phase==='end')record(g)
  cache();render()
  if(g.phase==='battle')play()
  if(g.phase==='choice')decisions()
  else if(g.phase==='prep'&&me().season.offers.length)panel(...seasonChoice(g),{locked:true,wide:true})
  if(g.phase==='end')end()
  if(type==='roll')return active()&&!auto?.held&&!auto?.error
}
function changeMode(step){
  const list=Object.keys(modes)
  user.difficulty=list[(list.indexOf(user.difficulty)+step+3)%3]
  saveUser();render()
}
function chooseMode(){
  panel('选择对局难度', Object.entries(modes).map(([k,v],i)=>`<div class="feat"><div><strong>${v}</strong><small>${['适合熟悉商店、装备和站位。','对手会存钱、升级和追求羁绊。','对手会评估换人、强化和装备收益。'][i]}</small></div>
  <button data-a="mode" data-i="${i}" class="${k===user.difficulty?'primary':'soft'}">${k===user.difficulty?'已选':'选择'}</button></div>`).join(''))
}
function settings(){
  const sliders=[['music','背景音乐'],['sound','操作与战斗音效']].map(([k,t])=>`<label class="feat">${t}<input data-opt="${k}" type="range" value="${user[k]}" min="0" max="100"><output>${user[k]}%</output></label>`).join('')
  panel('设置',sliders+`<label class="feat">静音<input type="checkbox" data-opt="muted" ${user.muted?'checked':''}></label>
    <label class="feat">环境动效与战斗特效<input type="checkbox" data-opt="motion" ${user.motion?'checked':''}></label>
    <label class="feat">战斗速度<select data-opt="speed">${[1,2,4].map(n=>`<option ${user.speed===n?'selected':''} value="${n}">${n}×</option>`).join('')}</select></label>
    <div class="buttons">${android?'':'<button class="soft" data-a="full">'+icon('full')+' 全屏切换</button>'}<button class="soft" data-a="help">玩法说明</button>
    ${g?'<button class="soft" data-a="leave">存档并退出</button>':''}</div>
    <p style="font-size:.85em;margin-top:1em">${android?'进度保存在本机应用中。卸载应用或清除数据会删除存档。':'进度自动保存在当前浏览器。离线文件、网页和安卓应用各自存档。'}</p>`)
}
function market(){panel('云海商阁',store(),{wide:true})}
function pay(){panel('模拟充值',payments(),{wide:true,back:market})}
function changeSkin(i){
  const [name,,curr,cost]=themes[i]
  const apply=()=>{user.skin=i;saveUser();market();toast('已使用棋盘 · '+name)}
  if(user.owned.includes(i))return apply()
  if(user[curr]<cost){
    if(curr==='gems')return pay()
    return toast('云纹钱不足，可完成对局或领取成就')
  }
  confirm('兑换棋盘','消耗 '+(curr==='gems'?crystal:coin)+cost+' 兑换「'+name+'」？',()=>{
    user[curr]-=cost;user.owned.push(i);apply()
  },'兑换并使用',market)
}
function combine(type,a,b){
  const p=me(),one=p.items[a],two=type==='equip'?unitAt(p,b)?.items.find(isComponent):p.items[b]
  const desc=isComponent(one)&&isComponent(two)?forgeConfirm(one,two):null
  if(desc)return confirm('合成装备',desc,()=>doAction(type,a,b),'确认合成')
  doAction(type,a,b)
}
function cell(k){
  if(!canGear())return
  if(g.phase==='battle'){
    if(!unitAt(me(),k))return
    if(item>=0)return combine('equip',item,k)
    selected=selected===k?-1:k
    rail=1
    return refreshGear()
  }
  if(item>=0)return combine('equip',item,k)
  if(selected===k)clear()
  else if(selected>=0)return doAction('move',selected,k)
  else if(unitAt(me(),k)){selected=k;rail=1}
  else return
  render()
}
function inspect(a,i){
  if(!g)return
  if(a==='gear')return openLibrary('items',me().items[i])
  const u=a==='foe'?g.enemy?.board[i]:a==='cell'?unitAt(me(),i):null
  const id=a==='buy'?me().shop[i]:u?.id
  if(id!=null)openLibrary('heroes',id,u?.star)
}
function action(a,i,el){
  if(a!=='roll'){stopRolling();lastRoll=-Infinity}
  if(['heroes','traits','items','augments','mutations','plans','help'].includes(a)){
    openLibrary(a,Number.isFinite(i)?i:null,Number(el?.dataset.star)||1);return
  }
  switch(a){
    case 'prev':case 'nextMode':return changeMode(a==='prev'?-1:1)
    case 'mode':user.difficulty=Object.keys(modes)[i];saveUser();hide();return render()
    case 'difficulty':return chooseMode()
    case 'new':return start()
    case 'replace':return confirm('另开新局','当前对局进度将被覆盖，本局不计入战绩。',start,'开始新局')
    case 'resume':return enter(saved)
    case 'home':case 'leave':return home()
    case 'clear':return unselect()
    case 'yes':{const run=confirmAction;hide();return run?.()}
    case 'close':return close()
    case 'profile':return panel('弈师档案',profile())
    case 'history':return panel('对局战绩',history(),{wide:true})
    case 'quests':return panel('弈境成就',quests())
    case 'claim':{const n=claim(i);if(n){toast('获得 '+n+' 云纹钱');render();action('quests')}return}
    case 'settings':return settings()
    case 'full':{
      const req=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()
      if(!req)return toast('当前浏览器不支持全屏')
      return req.catch(()=>toast('浏览器未允许全屏'))
    }
    case 'mute':user.muted=!user.muted;saveUser();volume();return render()
    case 'store':return market()
    case 'skin':return changeSkin(i)
    case 'pay':return pay()
    case 'pack':{
      const [cost,n]=packs[i]
      return confirm('确认模拟充值',`模拟 ¥${cost}，增加 ${n} 灵玉。不会发起支付。`,()=>{
        user.gems+=n;user.payments.unshift({n,at:new Date().toLocaleString('zh-CN')})
        user.payments.length=Math.min(user.payments.length,10);saveUser();render();pay();toast('已获得 '+n+' 灵玉')
      },'模拟充值',pay)
    }
    case 'cell':return cell(i)
    case 'model':return openModel(i)
    case 'foe':return inspect(a,i)
    case 'timeline':return panel('回合一览',timeline(g),{back:g.phase==='end'?end:null})
    case 'arrange':{
      if(!active())return
      if(me().idle||me().benchLimit===1)return toast('当前强化限制调整阵容')
      if(myUnits().some(u=>u?.participated)&&me().augments.includes(187))return toast('参战棋子已锁定，请在场上换位')
      const p=me(),suggested=suggestedTeam(p,getPlan())
      if(!suggested.board.some(Boolean))return toast('请先从商店招募棋子')
      return confirm('布阵建议','<p>根据已有棋子的星级、装备、羁绊和目标阵容调整站位，近战优先站在前排。不会购买或出售棋子。</p>'+scout({...p,...suggested}),()=>{
        Object.assign(p,suggested)
        beforeFight(p,g.round)
        clear();cache();render();sound('move')
      },'采用布阵')
    }
    case 'positionForge':
      if(active()&&me().board[selected]?.id===52)return panel('海克斯科技锻炉',forgePanel(me(),me().board[selected]))
      return
    case 'forgeCell':return doAction(a,selected,i)
    case 'place':{
      const to=selected<28?me().bench.indexOf(null):autoSlot(me(),unitAt(me(),selected))
      if(to<0)return toast('已没有空位')
      return doAction('move',selected,selected<28?to+28:to)
    }
    case 'snack':return doAction('snack',selected)
    case 'standings':
      standings=$('.arena').classList.toggle('show-ranks')
      el.setAttribute('aria-pressed',String(standings))
      return
    case 'fold':
      folded=!folded
      return render()
    case 'rail':
      rail=i
      if(selected>=0||item>=0||g.phase==='battle')return unselect()
      $('.leftbar').dataset.rail=i
      for(const tab of $('.leftbar').querySelectorAll('[data-a=rail]'))
        tab.setAttribute('aria-pressed',String(+tab.dataset.i===i))
      return
    case 'strip':
      if(selected>=0)return doAction('equip',i,selected)
      return
    case 'gear':{
      if(!canGear())return inspect(a,i)
      const bag=me().items,id=bag[i]
      if(selected>=0)return combine('equip',i,selected)
      if(item===i){
        // Duplicate components share a single stack. A second tap opens
        // the normal confirmation with two distinct inventory positions.
        const second=bag.findIndex((v,j)=>v===id&&j!==i)
        if(isComponent(id)&&second>=0)return combine('combine',item,second)
        clear()
      }else if(isComponent(bag[item])&&isComponent(id))return combine('combine',item,i)
      else item=i
      return refreshGear()
    }
    case 'unequip':return doAction('unequip',selected,i)
    case 'dummies':return panel('战场造物',me().season.dummies.map(d=>`<div class="feat"><div><strong>${esc(d.name)}</strong><small>开战时自动上场，不占用上阵人口。</small><small>${d.items.map(i=>ITEMS[i].name).join(' · ')}</small></div></div>`).join(''))
    case 'encounter':return panel('开局奇遇 · '+g.encounter.name,'<p>'+g.encounter.desc+'</p>')
    case 'pool':return panel('共享牌库 · 剩余张数',poolDetail(g),{wide:true})
    case 'income':return panel('预计收入',incomeInfo(me()))
    case 'monsters':case 'scout':{
      const p=a==='monsters'?g.enemy:g.players[i]
      return panel(p.name,scout(p),{back:g.phase==='end'?end:null})
    }
    case 'target':focusPos=i;return decisions()
    case 'choose':return doAction('choose',i,focusPos)
    case 'season':case 'rerollChoice':return doAction(a,i)
    case 'pause':paused=!paused;replay.pause(paused);$('[data-a=pause]').innerHTML=paused?icon('play')+' 继续':icon('pause')+' 暂停';return
    case 'speed':user.speed=user.speed>=4?1:user.speed*2;saveUser();replay.speed(user.speed);el.textContent=user.speed+'×';return
    case 'skip':return replay.skip()
    case 'again':return rewatch()
    case 'report':metric='damage';side=0;return showReport()
    case 'side':case 'metric':
      if(a==='side')side=1-side
      else metric=el.dataset.key
      return showReport()
    case 'buy':case 'sell':case 'lock':case 'start':case 'roll':case 'xp':
      if(!active())return
      return doAction(a,i)
  }
}
document.addEventListener('click',e=>{
  if(performance.now()<ignoreClick&&e.detail>0)return
  if(e.target.matches('.veil[data-locked=false]'))return close()
  const el=e.target.closest('[data-a]')
  if(!el||el.disabled||overlay.firstChild&&!overlay.contains(el))return
  const a=el.dataset.a
  if(!['buy','sell','start','roll','xp'].includes(a))sound()
  action(a,Number(el.dataset.i),el)
})
document.addEventListener('submit',e=>{
  if(e.target.id!=='profile')return
  e.preventDefault()
  const name=$('#nickname').value.trim()
  if(!name)return toast('请输入弈师名')
  user.name=name;user.avatar=+new FormData(e.target).get('face');saveUser();hide();render()
})
document.addEventListener('input',e=>{
  const el=e.target,k=el.dataset.opt
  if(!k)return
  user[k]=el.type==='checkbox'?el.checked:+el.value
  if(el.type==='range')el.nextElementSibling.value=el.value+'%'
  document.body.classList.toggle('reduced',!user.motion)
  if(k==='motion')replay?.motion(user.motion)
  if(k==='speed'){replay?.speed(user.speed);if($('[data-a=speed]'))$('[data-a=speed]').textContent=user.speed+'×'}
  saveUser();volume();if(!g)render()
})
app.addEventListener('contextmenu',e=>{
  if(e.target.closest('.field')&&!e.target.closest('.spire')){
    e.preventDefault()
    if(e.pointerType!=='touch'&&!drag)spirits?.move(e.clientX,e.clientY)
    return
  }
  const el=e.target.closest('[data-a]')
  if(!el)return
  e.preventDefault()
  inspect(el.dataset.a,+el.dataset.i)
})
window.addEventListener('libraryopen',()=>replay?.pause(true))
window.addEventListener('libraryclose',()=>{if(!overlay.firstChild) replay?.pause(paused)})
window.addEventListener('planchange',()=>{if(g?.phase==='prep')render()})
app.addEventListener('pointerover',e=>{
  const slot=e.target.closest('[data-a=cell]')
  hover=slot?+slot.dataset.i:-1
  if(item>=0||drag?.gear)gearFocus(slot)
})
function gearFocus(slot){
  $('.piece-info.targeted')?.classList.remove('targeted')
  if(slot)$('.piece-info:not(.rival)[data-pos="'+slot.dataset.i+'"]')?.classList.add('targeted')
}
app.addEventListener('pointerleave',()=>{hover=-1})
// Android sends system Back here without giving web content a Java bridge.
// Only the unobstructed lobby yields to the OS. Other states unwind one level.
window.yunhaiBack=()=>{
  const viewer=$('.showcase')
  if(viewer){viewer.close();return true}
  const book=$('.codex-library')
  if(book){(book.querySelector('[data-back]')||book.querySelector('[data-close]')).click();return true}
  if(overlay.firstChild){
    if($('.veil').dataset.locked==='true')home()
    else close()
    return true
  }
  if(!g)return false
  if(selected>=0||item>=0)unselect()
  else settings()
  return true
}
function suspendPlay(){
  stopRolling()
  lastRoll=-Infinity
  if(drag)drop({pointerId:drag.pointer,clientX:0,clientY:0,type:'pointercancel'})
  if(g?.phase==='battle'&&replay&&!paused)action('pause')
  checkpoint()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendPlay()})
window.addEventListener('yunhaihide',suspendPlay)
window.addEventListener('pagehide',suspendPlay)
window.addEventListener('blur',stopRolling)
window.addEventListener('keyup',e=>{if(e.code==='KeyD')stopRolling()})
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.key==='Escape')stopRolling()
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('.codex-library,.showcase'))return
  if(e.key==='Escape'){
    if(overlay.firstChild){if($('.veil').dataset.locked!=='true')close();return}
    if(selected>=0||item>=0)return unselect()
    return settings()
  }
  if(!g||overlay.firstChild||drag)return
  if(e.code==='Space'){e.preventDefault();return action(g.phase==='battle'?'pause':'start')}
  if(!active())return
  if(e.code==='KeyD'){
    e.preventDefault()
    if(rollTimer===null)rollWhileHeld()
    return
  }
  if(e.code==='KeyF')action('xp')
  if(e.code==='KeyE'&&unitAt(me(),hover))action('sell',hover)
})
app.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&e.isPrimary&&e.button===0&&selected<0&&item<0&&!drag&&
    e.target.closest('.field')&&!e.target.closest('.occupied,.spire,.combat-target')){
    spirits?.move(e.clientX,e.clientY)
  }
  if(!canGear()||e.button!==0||drag)return
  const el=e.target.closest('[data-a=cell],[data-a=gear]')
  if(!el)return
  const gear=el.dataset.a==='gear',k=+el.dataset.i,u=unitAt(me(),k)
  if(gear&&e.pointerType==='touch')return
  if(!gear&&(!active()||!u))return
  drag={gear,k,x:e.clientX,y:e.clientY,pointer:e.pointerId,art:gear?itemIcon(me().items[k]):''}
})
document.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  if(!drag.el){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
    drag.el=document.createElement('div');drag.el.className='ghost';drag.el.innerHTML=drag.art;document.body.append(drag.el)
    if(drag.gear)showGearTargets(me(),me().items[drag.k])
    else{
      drag.el.hidden=true
      $('.arena').classList.add('dragging')
      $('.drop-sell').textContent='出售 '+HEROES[unitAt(me(),drag.k).id].name+' · '+sellValue(unitAt(me(),drag.k))+' 金币'
    }
  }
  if(!drag.gear)dragModel(drag.k,e.clientX,e.clientY)
  drag.el.style.left=e.clientX+'px';drag.el.style.top=e.clientY+'px'
  $('[data-a=cell].over')?.classList.remove('over')
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-a=cell]')
  target?.classList.add('over')
  if(drag.gear)gearFocus(target)
  if(!drag.gear)showRange(unitAt(me(),drag.k),Number(target?.dataset.i),g)
})
function drop(e){
  if(!drag||drag.pointer!==e.pointerId)return
  const d=drag;drag=null
  if(!d.el)return
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-a]')
  if(d.gear)showGearTargets(me(),me()?.items[item])
  else{
    dragModel(null)
    showRange(me()?.board[selected],selected,g)
  }
  d.el.remove();$('.arena')?.classList.remove('dragging');$('[data-a=cell].over')?.classList.remove('over')
  ignoreClick=performance.now()+80
  if((d.gear?!canGear():!active())||!target||e.type==='pointercancel')return
  const a=target.dataset.a,i=+target.dataset.i
  if(d.gear&&a==='cell')return combine('equip',d.k,i)
  if(d.gear&&a==='gear'&&d.k!==i)return combine('combine',d.k,i)
  if(!d.gear&&a==='drop-sell')return doAction('sell',d.k)
  if(!d.gear&&a==='cell')return doAction('move',d.k,i)
}
document.addEventListener('pointerup',drop)
document.addEventListener('pointercancel',drop)
if(saved&&!validSave(saved)){
  saved=null
  toast('本地对局存档不兼容，已保留原数据。开启新局后会替换存档。')
}
render()
