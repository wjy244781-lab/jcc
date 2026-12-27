import {coin,crystal,itemIcon,portrait,icon,emblem,goldDef,escapeHTML} from './art.js'
import {HEROES} from '../game/content.js'

const key = 'yunhai.profile.v1'
export function readSave(k) {
  try { return JSON.parse(localStorage.getItem(k)) } catch { return null }
}
export function writeSave(k,value) {
  try {
    if(value==null) localStorage.removeItem(k)
    else localStorage.setItem(k,JSON.stringify(value))
    return true
  } catch { return false }
}
export const user = {
  name:'云游弈师',avatar:18,gold:1200,gems:60,xp:0,plays:0,top:0,wins:0,points:0,
  owned:[0],skin:0,claimed:[],stats:{},history:[],payments:[],difficulty:'normal',
  music:30,sound:60,muted:false,motion:true,speed:1,...readSave(key)
}
if(!Number.isInteger(user.avatar)||!HEROES[user.avatar])user.avatar=18
export const saveUser=()=>writeSave(key,user)
export const modes = {easy:'初入云海',normal:'标准对局',hard:'巅峰试炼'}
export const themes = [
  ['青山如故','翡翠','gold',0],['落霞金阙','鎏金','gold',800],['寒月流霜','冰蓝','gold',1400],
  ['紫气东来','绀紫','gems',120],['桃夭春晓','胭脂','gems',180],['玄夜星河','墨蓝','gems',260]
]
const feats = [
  ['初窥棋道','完成第一局对弈','plays',1,300],['锋芒初现','进入前四名','top',1,400],
  ['三星聚首','合成任意三星棋子','stars',1,500],['百炼成器','累计合成 10 件装备','forge',10,450],
  ['名动云海','赢得第一名','wins',1,800],['百战弈师','完成 20 局对弈','plays',20,1200],
  ['天命所归','将 6 费棋子派上场','destiny',1,600],['登峰造极','巅峰试炼中获得第一名','expert',1,1500]
]
const progress = field=>user[field]??user.stats[field]??0
export function claim(i){
  const [,,field,n,gold]=feats[i]
  if (user.claimed.includes(i)||progress(field)<n) return
  user.claimed.push(i); user.gold+=gold; saveUser()
  return gold
}
export function record(g) {
  if(user.history.some(h=>h.key===g.saveId)) return null
  const pos=g.placement, bonus={easy:0,normal:20,hard:40}[g.difficulty]
  const gold=40+(8-pos)*15+bonus, xp=35+(8-pos)*10
  const delta=[0,60,40,25,10,-5,-10,-20,-30][pos]
  const lineup=g.players[0].board.filter(Boolean)
  user.history.unshift({key:g.saveId,season:13,pos,stage:g.stage,date:new Date().toLocaleDateString('zh-CN'),mode:g.difficulty,gold,xp,delta,lineup})
  user.history.length=Math.min(30,user.history.length)
  user.plays++; user.top+=+(pos<=4); user.wins+=+(pos===1)
  user.points=Math.max(0,user.points+delta)
  user.gold+=gold; user.xp+=xp
  if(pos===1&&g.difficulty==='hard') user.stats.expert=1
  for(const field of ['stars','destiny','forge']) user.stats[field]=(user.stats[field]||0)+(g.achievements?.[field]||0)
  saveUser()
  return user.history[0]
}
export const btn = (action,label,symbol,extra='')=>`<button data-a="${action}" aria-label="${label}" title="${label}" class="ib ${extra}">${icon(symbol)}</button>`
export const level=()=>1+Math.floor(user.xp/240)
export const title=()=>['弈徒','执子','知微','入神','天元','弈圣'][Math.min(5,Math.floor(user.points/200))]
export function wallet(){
  return `<div class="wallet"><button title="云纹钱 · 可兑换棋盘" data-a="store">${coin}${user.gold.toLocaleString('en-US')}</button><button title="灵玉 · 模拟充值" data-a="pay">${crystal}${user.gems}<b>${icon('plus')}</b></button></div>`
}
export function lobby(active) {
  const entries=[['heroes','弈子图鉴'],['model','3D 赏鉴'],['plans','阵容搭配'],['history','对局战绩'],['quests','弈境成就'],['store','云海商阁']]
  const alert=feats.some(([,,field,n],i)=>!user.claimed.includes(i)&&progress(field)>=n)
  return `<section class="lobby">
    ${goldDef}<div class="vista"></div><div class="shade"></div>
    <div class="motes">${Array.from({length:42},(_,i)=>`<i style="left:${i*39.17%100}%;top:${(i*65.61)%105}%;animation-delay:-${i*1.71}s;animation-duration:${8+i%11}s"></i>`).join('')}</div>
    <header class="head">
      <button class="player" data-a="profile" title="弈师档案"><span class="ava">${portrait(user.avatar)}<b>${level()}</b></span>
      <span><strong>${escapeHTML(user.name)}</strong><small>${icon('crown')}${title()} <em>·</em> ${user.points} 弈分</small></span></button>
      <div class="tools">${wallet()}<span class="sep"></span>${btn('mute','切换声音',user.muted?'mute':'sound')}${btn('help','玩法说明','help')}${btn('settings','设置','gear')}</div>
    </header>
    <div class="hero">
      <div class="season"><i></i>S13 <b>◆</b> 双 城 传 说 Ⅱ<i></i></div>
      <h1 aria-label="云海弈境"><span>云</span><span>海</span><span>弈</span><span>境</span><b>天<br>元</b></h1>
      <div class="flourish" aria-hidden="true"><i></i><svg viewBox="0 0 86 24" fill="none" stroke="currentColor"><path d="M0 12h18l10-6 15 16 15-16 10 6h18M6 12l16 3 8-3-9-3M80 12l-16 3-8-3 9-3M43 2l7 10-7 7-7-7z"/><path d="M43 6l3 6-3 4-3-4Z" fill="currentColor"/></svg><i></i></div>
      <button class="begin" data-a="${active?'resume':'new'}"><span><i></i>${active?'继续对弈':'开始对弈'}<i></i></span></button>
      ${active?`<div class="mode">第 ${active.stage} 回合 <em>·</em><button data-a="replace">另开新局</button></div>`:
        `<div class="mode">${btn('prev','前一个难度','left')}<button data-a="difficulty">${modes[user.difficulty]}<em>·</em>7 名人机</button>${btn('nextMode','下一个难度','right')}</div>`}
    </div>
    <nav class="nav">${entries.map(([k,t])=>`<button data-a="${k}" ${k==='quests'&&alert?'class="notice"':''}>${emblem(k)}<span>${t}</span></button>`).join('')}</nav>
    <small class="version">单机版　v1.8.2</small>
  </section>`
}
export function history(){
  return `<div class="summary">${[['总对局',user.plays],['登顶次数',user.wins],['前四率',(user.plays?Math.round(user.top/user.plays*100):0)+'%'],['弈分',user.points]].map(([label,n])=>`<div>${label}<b>${n}</b></div>`).join('')}</div>
    ${user.history.map(h=>`<div class="past"><strong class="${h.pos<=4?'gold':''}">#${h.pos}</strong><div>${modes[h.mode]} · ${h.stage}<small>${h.date}</small></div>
    <div class="squad">${h.season===13?h.lineup.filter(u=>HEROES[u.id]).map(u=>`<div title="${HEROES[u.id].name}">${portrait(u.id)}<small>${'★'.repeat(u.star)}</small></div>`).join(''):'往季战绩 · 灵霄初启'}</div>
    <b>${h.delta>0?'+':''}${h.delta}</b></div>`).join('')||'<p class="empty">尚无战绩，完成对局后可在这里回顾阵容。</p>'}`
}
export function quests(){
  return feats.map(([name,desc,field,n,amount],i)=>{
    const value=Math.min(n,progress(field)), claimed=user.claimed.includes(i)
    return `<div class="feat"><span class="treasure">${itemIcon([44,45,46,47,46,45,47,44][i])}</span><div><strong>${name}</strong><small>${desc}　${value}/${n}</small></div>
    <span>${coin} ${amount}</span><button class="soft" data-a="claim" data-i="${i}" ${value<n||claimed?'disabled':''}>${claimed?'已领取':value===n?'领取':'未完成'}</button></div>`
  }).join('')
}
export function profile(){
  return `<form id="profile"><label>弈师名 <input maxlength="10" value="${escapeHTML(user.name)}" id="nickname" required autocomplete="off"></label>
  <div class="level">等级 ${level()}　·　阅历 ${user.xp%240} / 240 <progress max="240" value="${user.xp%240}"></progress></div>
  <div class="faces">${HEROES.map(h=>`<label title="${h.name}"><input type="radio" name="face" value="${h.id}" ${h.id===user.avatar?'checked':''}>${portrait(h.id)}</label>`).join('')}</div>
  <button type="submit" class="primary">保存档案</button></form>`
}
export function store(){
  return `${wallet()}<p>棋盘外观仅改变对局场景的配色。</p><div class="themes">${themes.map(([name,tone,curr,price],i)=>
    `<button class="theme" data-a="skin" data-i="${i}"><div class="preview skin${i}"></div><strong>${name}</strong>
    <span>${i===user.skin?'使用中':user.owned.includes(i)?'点击使用':(curr==='gold'?coin:crystal)+' '+price}</span></button>`).join('')}</div>`
}
export const packs = [[6,60],[18,200],[30,350],[68,820]]
export function payments(){
  return `${wallet()}<p>仅用于单机体验，确认后立即增加本地灵玉，不会产生实际扣款。</p><div class="packs">${packs.map(([cost,n],i)=>`<button data-a="pack" data-i="${i}">${crystal}<b>${n} 灵玉</b>模拟 ¥${cost}</button>`).join('')}</div>
   <h3>最近充值记录</h3>${user.payments.map(p=>`<div class="feat">${escapeHTML(p.at)}<b>+ ${p.n} 灵玉</b></div>`).join('')||'<p>暂无记录</p>'}`
}
