import { islandAir } from './island-air.js'
import { rowScale } from './board-space.js'
import { HEROES, grades, AUGMENTS, ITEMS, MUTATIONS, TRAITS, synergies, starHp, starPower, skillText } from '../game/content.js'
import { isComponent } from '../game/gear.js'
import { mutationTargets, odds, xpNeed, sellValue, income, recipe } from '../game/match.js'
import { portrait, rarity, icon, coin, itemIcon, traitIcon, escapeHTML as esc } from './art.js'
import { btn, user, modes } from './profile.js'
import { getPlan } from './library.js'
import { labCells } from '../game/season.js'
import { actorId } from './appearance.js'
import { spire,augmentBadge } from './spire.js'
import { overheadItems } from './nameplate.js'

const stars=n=>'★'.repeat(n)
const face=p=>p.id===0?user.avatar:[0,11,16,29,37,45,53,61][p.id]
export const unitAt=(p,k)=>k<28?p.board[k]:p.bench[k-28]
const traitsText=h=>h.traits.map(i=>TRAITS[i].name).join(' · ')
const all=p=>p.board.concat(p.bench)
const gearIcon=i=>`<span title="${ITEMS[i].name}　${ITEMS[i].desc}">${itemIcon(i)}</span>`
const formAt=(h,k)=>h.back&&k>=14&&k<28?h.back:h
function slot(k,u,selected,enemy=false,lab=false,sacrifice=false){
  const h=u&&HEROES[u.id]
  const label=h?h.name+' '+u.star+' 星':k>=28?'备战席 '+(k-27):'空位 '+(k+1)
  const title=h?`${h.name} · ${traitsText(h)} · ${formAt(h,k).skill}`:''
  return `<button class="slot ${u?'occupied':''} ${!enemy&&selected===k?'chosen':''} ${lab?'lab':''}" data-a="${enemy?'foe':'cell'}" data-i="${k}" aria-label="${lab?'试验格 ':''}${label}" title="${lab?'试验格 · 试验品在此共享加成 ':''}${title}">${sacrifice?'<span class="lab-mark">献祭</span>':lab&&!u?'<span class="lab-mark">试验</span>':''}${u&&k<28?'<span class="piece-grip"></span>':''}</button>`
}
function field(g,selected,playing){
  let s=''
  const labs=playing?[]:labCells(g.players[0])
  for(let row=0;row<8;row++){
    let slots=''
    for(let col=0;col<7;col++){
      const cell=row*7+col,k=cell<28?27-cell:cell-28
      slots+=playing?'<div class="slot"></div>':slot(k,cell<28?g.enemy?.board[k]:g.players[0].board[k],selected,cell<28,cell>=28&&labs.includes(k),cell>=28&&k===24&&g.players[0].augments.includes(106))
    }
    const scale=rowScale(row)
    s+=`<div class="hexrow ${row<4?'enemy':''}" style="width:${scale*100}%;left:${(1-scale)*50}%">${slots}</div>`
  }
  return `<div class="field">${s}${playing?'<div id="replay"></div>':''}</div>`
}
function bench(p,selected,battle){
  return `<div class="bench" ${battle?'inert':''}>${p.bench.map((u,i)=>slot(i+28,u,selected)).join('')}</div>`
}
function seasonProgress(s,id,level){
  if(!s)return ''
  if(id===5)return '赞助 · '+s.sponsors.map(i=>ITEMS[i].name).join(' / ')
  if(!level)return ''
  if(id===0&&level>=3)return '去上城搞钱 '+s.family+'/10'
  if(id===6)return '微光 '+s.shimmer+' · 生命 +'+s.baronHp
  if(id===8)return '征服 '+s.conquest+' 层 · 宝箱 '+s.chests
  if(id===10)return '试验格 '+(level===1?2:3)+' 个'
  if(id===24)return '武器库倒计时 '+(3-s.rumbleRounds%3)+' 轮'
  if(id===27)return s.melSaved?'已触发保护':'施法 '+s.melCasts+'/12'
  if(id===35)return '生命 +'+s.vanderHp+' · 法强 +'+s.silcoAp
  return ''
}
function traitList(p){
  return synergies(p).map(({id,count,level})=>{
    const t=TRAITS[id]
    const progress=seasonProgress(p.season,id,level)
    return `<button class="trait l${level}" data-a="traits" data-i="${id}" title="${t.desc}"><span>${traitIcon(id)}</span><b>${count}</b>${t.name}
    <small>${t.levels.map((n,i)=>`<em class="${i+1===level?'lit':''}">${n}</em>`).join(' ')}</small>${progress?`<i>${progress}</i>`:''}</button>`
  }).join('')||'<small>上阵棋子以激活羁绊</small>'
}
function battleTools(p){
  const count=new Map()
  for(const id of p.items)count.set(id,(count.get(id)||0)+1)
  const goods=Array.from(count,([id,n])=>`<button data-a="items" data-i="${id}" aria-label="${ITEMS[id].name} × ${n}" title="${ITEMS[id].name}　${ITEMS[id].desc}">${itemIcon(id)}${n>1?`<b>${n}</b>`:''}</button>`).join('')
  return `<aside class="leftbar battle-tools" data-rail="1">
    <div class="battle-tabs">
      <button data-a="rail" data-i="0" aria-pressed="false" aria-label="羁绊" title="羁绊"><svg viewBox="0 0 32 32"><path d="M16 2 28 9v14l-12 7-12-7V9Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 9 22 12v8l-6 3-6-3v-8Z"/></svg></button>
      <button data-a="rail" data-i="1" aria-pressed="true" aria-label="装备栏" title="装备栏"><svg viewBox="0 0 32 32"><path d="m9 3 7 5 7-5 4 4-5 5H10L5 7ZM4 8l5 6H4l-3-2Zm24 0-5 6h5l3-2ZM7 16l4-2h10l4 2-1 8-8 5-8-5Zm1 10 8 5 8-5-8 2Z"/></svg><b>${count.size}</b></button>
      ${btn('items','装备百科','book')}
    </div>
    <div class="battle-gear">${goods}</div>
    <div class="battle-traits"><button class="encounter" data-a="encounter">${icon('gem')}开场奇遇${icon('right')}</button>${traitList(p)}</div>
  </aside>`
}
function sidebar(g,selected,item){
  const p=g.players[0],u=unitAt(p,selected),c=p.items[item]
  return `<aside class="leftbar glass${u||c!=null?' inspecting':''}">
      ${u?details(u,selected,p):c!=null?`<div class="itemsel">${btn('clear','取消选择','close')}<h3>${ITEMS[c].name}</h3><p>${ITEMS[c].desc}</p><small>${ITEMS[c].consumable?'点棋子使用道具':'点棋子穿戴'}${isComponent(c)?'，或选第二件散件合成':''}</small></div>`:
        `<button class="encounter" data-a="encounter" title="${g.encounter.desc}">${icon('gem')} ${g.encounter.name} ${icon('right')}</button>
        <div class="active-list">${traitList(p)}</div>
        ${p.season.dummies?.length?`<button class="field-dummies" data-a="dummies">造物 × ${p.season.dummies.length} ${icon("right")}</button>`:''}
        `}
      <div class="bag"><button data-a="items">装备栏 <small>${p.items.length}</small> ${icon('book')}</button>
        <div class="goods">${p.items.map((id,i)=>`<button data-a="gear" data-i="${i}" title="${ITEMS[id].name}　${ITEMS[id].desc}" class="${i===item?'chosen':''}">${itemIcon(id)}</button>`).join('')||'<small>击败野怪可获得装备</small>'}</div>
      </div>
    </aside>`
}
function details(u,k,p){
  const h=HEROES[u.id],form=formAt(h,k)
  const perk=p.augments.map(id=>AUGMENTS[id]).find(a=>a.hero===u.id)
  const names=[...h.traits,...u.items.map(i=>ITEMS[i].emblem).filter(id=>id!=null)]
  return `<div class="unit-info">${btn('clear','取消选择','close')}<h3>${h.name} <small>${stars(u.star)}</small></h3>
  <small>${[...new Set(names)].map(id=>TRAITS[id].name).join(' · ')}</small>
  <button class="soft view-model" data-a="model" data-i="${u.id}">${icon("eye")} 3D 赏鉴</button><div class="statsline"><span>生命 ${form.hpStars?.[u.star-1]??Math.round(form.hp*starHp(u.star))}</span><span>攻击 ${form.adStars?.[u.star-1]??Math.round(form.ad*starPower(u.star))}</span><span data-reach="${u.uid}" title="开战预估，随机装备以实战为准">射程 ${form.range}</span><span>攻速 ${form.as}</span><span>护甲 ${form.armor}</span><span>魔抗 ${form.resist}</span></div>
  <button data-a="heroes" data-i="${u.id}" data-star="${u.star}" class="mint">${h.back?(form===h?'前排 · ':'后排 · '):''}${form.skill} ${icon('right')}</button>
  <small>${form.manaText}</small><p>${skillText(h,u.star,k)}</p>
  ${u.id===52&&k<28?`<button data-a="positionForge" class="gold forge-place">布置锻炉 · ${u.forgeCell==null?'自动':(u.forgeCell+1)+' 号格'} ${icon('right')}</button>`:''}
  ${perk?`<button data-a="augments" data-i="${perk.id}" class="gold">专属强化 · ${perk.name} ${icon('right')}</button><p>${perk.desc}</p>`: ''}
  ${u.mutation!=null?`<button class="gold" data-a="mutations" data-i="${u.mutation}">✦ ${MUTATIONS[u.mutation].name}</button>`:''}
  ${u.snacks>0?`<button data-a="snack" class="mint">轻食点心 ×${u.snacks} · 消耗 3 点弈师生命</button>`:''}
  ${u.items.map((id,i)=>`<button class="unwear" title="${ITEMS[id].desc}" data-a="unequip" data-i="${i}">${gearIcon(id)}${ITEMS[id].name}<small>卸下 2</small></button>`).join('')}
  <div class="operate"><button class="soft" data-a="place">${k>=28?'上阵':'下场'}</button><button class="danger" data-a="sell" data-i="${k}">出售 ${coin}${sellValue(u)}</button></div></div>`
}
function ranking(g){
  return `<aside class="rightbar glass"><h3>弈师榜 <small>${g.players.filter(p=>p.hp>0).length} / 8</small></h3><div class="ranks">
    ${g.ranking.map(i=>{
      const p=g.players[i]
      return `<button data-a="scout" data-i="${i}" class="rank ${i===0?'self':''} ${i===g.opponent?'versus':''} ${p.hp<=0?'out':''}">
        <span class="rankface">${portrait(face(p))}<small>${p.level}</small></span>
        <span class="rt"><span><em>${esc(p.name)}</em><b>${p.hp>0?p.hp:'#'+p.rank}</b></span><i><b style="width:${Math.max(0,p.hp)/(p.maxHp??100)*100}%"></b></i></span>
      </button>`
    }).join('')}</div></aside>`
}
function market(g){
  const p=g.players[0], board=all(p).filter(Boolean)
  const goal=getPlan(),rates=odds(p.level,g.stage,g.encounter),money=income(p),max=p.maxLevel??10
  return `<div class="dock">
   <div class="eco">
     <div class="levelbox"><span>等级 <b>${p.level}</b></span><small>${p.level>=max?'满级':p.xp+' / '+xpNeed(p.level)}</small></div>
     <div class="xpbar"><i style="width:${p.level>=max?100:p.xp/xpNeed(p.level)*100}%"></i></div>
     <button data-a="xp" title="购买 ${p.xpValue??4} 经验 [F]" ${p.level>=max||p.idle?'disabled':''}>${icon('xp')}购买经验 <span>${coin}${p.xpCost??4}</span></button>
     <button data-a="roll" ${p.idle||p.closed?'disabled':''} title="刷新商店 [D]">${icon('roll')}刷新<span>${p.freeRolls?'<em>免费 ×'+p.freeRolls+'</em>':coin+(p.rollCost??2)}</span></button>
   </div>
   <div class="storefront">
     <div class="market-top"><div class="rates" title="前五项为普通商店概率，六费为单独的额外判定">${rates.map((n,i)=>`<span title="${i+1} 费 · ${n}%" style="color:${rarity[i]}">◆ ${n}%</span>`).join('')}</div>
      <button data-a="income" class="balance" title="基础 +${money.base}　利息 +${money.interest}　连胜或连败 +${money.streak}">${coin}${p.gold}<small>+${money.gold}</small></button>
      <div class="lock">${p.streak?`<em>${Math.abs(p.streak)} 连${p.streak>0?'胜':'败'}</em>`:''}<button data-a="lock" class="${p.locked?'gold':''}">${icon(p.locked?'lock':'open')}${p.locked?'已锁定':'锁定'}</button></div>
     </div>
     <div class="shop">${p.shop.map((id,i)=>{
       if(id==null)return '<div class="sold">◇</div>'
       const h=HEROES[id],count=board.filter(u=>u.id===id&&u.star===1).length
       const tag=count===2?'可升星':goal.includes(id)?'目标':board.some(u=>u.id===id)?'已拥有':''
       return `<button class="offer ${count===2?'upgrade':''} ${h.cost>p.gold?'poor':''}" style="--rare:${rarity[h.cost-1]}" data-a="buy" ${p.idle?'disabled':''} data-i="${i}" title="${h.skill}　${h.desc}&#10;右键查看详情">
        <span class="cover">${portrait(id)}</span><span class="cardtraits">${h.traits.map(t=>`<span>${traitIcon(t)}${TRAITS[t].name}</span>`).join('')}</span>
        ${p.shopStars?.[i]===2?'<small>★★</small>':tag?`<small>${tag}</small>`:''}
        <span class="cardname"><b>${h.name}</b><span>${coin}${h.cost}</span></span></button>`
     }).join('')}</div>
   </div>
   <div class="ready"><span>${icon('card')} 上阵　<b class="${p.board.filter(Boolean).length===p.capacity?'mint':''}">${p.board.filter(Boolean).length} / ${p.capacity}</b></span>
   <button data-a="start" class="primary">${icon('fight')} 开始战斗</button>
   <button data-a="plans">${icon('book')} 阵容搭配</button></div>
  </div>`
}
export function arena(g,selected=-1,item=-1){
  const battle=g.phase==='battle',p=g.players[0]
  const hint=p.idle?'假装摸鱼 · 本轮仅可开始战斗':p.closed?'延迟开始 · 商店暂时关闭':p.benchLimit===1?'运力不足 · 本阶段仅开放第一个备战位':p.glitch?'商店故障 · 每 2.5 秒刷新，剩余 '+p.glitch+' 次':item!==-1?'点棋子穿戴装备，或点另一件散件合成':selected!==-1?'点击目标位置移动或交换棋子':g.round===1?'点击商店招募棋子，拖动或点击备战席棋子上阵':''
  return `<section class="arena ${battle?'playing':''} ${selected>=0?'placing':''}">
    <div class="terrain skin${user.skin}">${islandAir}</div>
    <div class="hud">
      ${btn('help','玩法说明','help')}${btn('heroes','图鉴','book')}
      <button class="opponent" ${g.pve?'data-a="monsters"':'data-a="scout" data-i="'+g.opponent+'"'}>${icon(g.pve?'gem':'fight')} <span>${esc(g.enemy?.name||'镜像对手')}${g.battle?.ghost?' · 镜像':''}</span></button>
      <button class="stage" data-a="timeline" title="查看本局历程"><strong>${g.stage}</strong>
        ${battle?`<span class="timer"><i></i></span><b id="clock">${Math.ceil(g.battle.duration)}</b>`:'<span>备战中</span>'}${icon('down')}</button>
      <div class="hud-end">${!battle&&!p.idle?'<button data-a="arrange" class="suggest" title="根据当前棋子预览推荐站位">'+icon('card')+' <span>布阵建议</span></button>':''}${g.lastBattle?btn('report','上一轮战报','rank'):''}${battle?btn('standings','切换排名和战斗统计','list'):''}${btn('settings','设置','gear')}${btn('leave','存档并返回大厅','close')}</div>
    </div>
    ${field(g,selected,battle)}${spire(p)}${g.pve||!g.enemy?'':spire(g.enemy,true)}${battle?battleTools(p):'<div class="prep-3d" aria-hidden="true"></div>'+sidebar(g,selected,item)}${ranking(g)}
    ${bench(p,selected,battle)}
    ${battle?`<div class="controls"><button data-a="pause">${icon('pause')} 暂停</button><button data-a="speed">${user.speed}×</button><button data-a="skip">${icon('skip')} 跳过</button></div>`:market(g)}
    ${hint&&!battle?`<div class="hint">${hint}</div>`:''}
    <button class="drop-sell" data-a="drop-sell">拖到此处出售棋子</button>
  </section>`
}
export function incomeInfo(p){
  const m=income(p)
  return `<p>基础收入 +${m.base}　利息 +${m.interest}　连胜或连败 +${m.streak}</p><p>每持有 10 枚金币获得 1 枚利息，上限 ${p.noInterest?0:5+p.interestBonus} 枚。此处为当前预计收入，结算时还会根据本轮胜负调整。</p>`
}
export function scout(p){
  return `<div class="summary"><span>等级 ${p.level}</span><span>${coin} ${p.gold}</span><span>${p.wins} 胜 ${p.losses} 负</span>${p.id>0?'<span>'+esc(p.style)+'</span>':''}</div>
  <div class="formation">${p.board.map(u=>`<div>${u?`<button data-a="heroes" data-preview="${u.id}" data-i="${u.id}" data-star="${u.star}" title="${HEROES[u.id].name} · ${u.items.map(x=>ITEMS[x].name).join(' ')}"><div class="piece-items">${overheadItems(u.items)}</div><small>${stars(u.star)}</small></button>`:''}</div>`).join('')}</div>
  <div class="traits-overview">${traitList(p)}</div><div class="scout-perks">${p.augments.map(i=>`<button data-a="augments" data-i="${i}">${augmentBadge(AUGMENTS[i])}${AUGMENTS[i].name}</button>`).join('')}</div>`
}
export function forgePanel(p,jayce) {
  return `<p>选择己方空格。位置被占用时，锻炉会移到附近空格。锻炉不占上阵名额。</p>
  <div class="formation forge-placement">${p.board.map((u,i)=>`<div>${u?
    `<button disabled data-preview="${u.id}" title="${HEROES[u.id].name}"></button>`:
    `<button data-a="forgeCell" data-i="${i}" class="${i===jayce.forgeCell?'gold':''}">${i===jayce.forgeCell?'炉':i+1}</button>`}</div>`).join('')}</div>
  <div class="buttons"><button class="soft" data-a="forgeCell" data-i="-1">自动布置</button></div>`
}
export function seasonChoice(g){
  const p=g.players[0],s=p.season,offer=s.offers[0],market=offer.kind==='market'
  const emblem=offer.kind==='emblem',loot=offer.kind==='loot'||offer.kind==='masterwork'
  const summary=market?'微光 '+s.shimmer+'　·　额外生命 +'+s.baronHp:
    loot?(offer.kind==='masterwork'?'选择一件成装，将其升级为对应的光明装备。':'从下方选择一件奖励，加入装备栏。'):
    emblem?'选择一枚纹章，装备后可为棋子增加对应羁绊。':coin+p.gold+'　·　为最强的兰博选择一项永久升级'
  return [offer.title,`<div class="summary">${summary}</div>
    <div class="trio seasonal ${offer.options.length>3?'extended':''}">${offer.options.map((opt,i)=>`<div><button class="selection" data-a="season" data-i="${i}" ${opt.cost>p.gold?'disabled':''}>
      <span>${emblem||loot||market&&opt.id!=null?itemIcon(opt.id):traitIcon(market?6:24)}</span>
      <strong>${esc(opt.name)}</strong><p>${esc(opt.desc)}</p>
      ${market||emblem||loot?'':`<b class="gold">${opt.cost?esc(opt.cost)+' 金币':'免费'}${opt.cost>p.gold?' · 金币不足':''}</b>`}
    </button></div>`).join('')}</div>`]
}
export function choice(g,pos){
  const ch=g.choice,p=g.players[0],mut=ch.type==='mutation',aug=ch.type==='augment'
  if(!mut&&!aug) return ['云市选秀',`<p>按生命值从低到高选取，招募一名棋子并获得对应装备。满席时不能升星的棋子会折成金币。</p>
    <div class="draft">${ch.options.map(({id,item},i)=>`<button class="selection" data-a="choose" data-i="${i}"><div data-preview="${id}"></div><strong style="color:${rarity[HEROES[id].cost-1]}">${HEROES[id].name}</strong>${gearIcon(item)}<small>${ITEMS[item].name}</small></button>`).join('')}</div>`]
  const valid=mut?mutationTargets(p,ch.options[0]):[]
  return [mut?'异常突变':grades[ch.tier]+'强化符文',`${mut?`<p>选择受益棋子，再点击突变卡确认。灰色棋子不满足当前条件。</p><div class="targets">${all(p).map((u,k)=>u?`<button class="${k===pos?'chosen':''}" ${valid.includes(k)?'':'disabled'} data-a="target" data-preview="${u.id}" title="${HEROES[u.id].name}" data-i="${k}"><small>${stars(u.star)}</small></button>`:'').join('')}</div>`:'<p>选择一项强化。各选项都可以单独重掷。</p>'}
  <div class="trio ${aug?'perk-choice grade'+ch.tier:'mutation-choice'}">${ch.options.map((id,i)=>{
    const opt=(mut?MUTATIONS:AUGMENTS)[id]
    const team=opt.trait!=null?`<b class="mint">${TRAITS[opt.trait].members.map(n=>HEROES[n].name).join(' ＋ ')}</b>`:''
    return `<div><button class="selection" data-a="choose" data-i="${i}"><span>${aug?augmentBadge(opt):traitIcon(opt.trait??id)}</span><strong>${opt.name}</strong>${team}<p>${(opt.note??opt.desc).replace(/初始赠卡星级见文末。|，见文末。/g,'')}</p></button>${aug?`<button class="soft" data-a="rerollChoice" data-i="${i}" ${ch.rerolled[i]?'disabled':''}>${icon('roll')} ${ch.rerolled[i]?'已重掷':'重掷'}</button>`:''}</div>`
  }).join('')}</div>${mut?`<div class="buttons"><button class="soft" data-a="rerollChoice">${icon('roll')} 刷新突变　${coin}1</button>持有 ${p.gold} 金币</div>`:''}`]
}
export function forgeConfirm(a,b){
  const id=recipe(a,b)
  return id==null?null:`<div class="forging">${gearIcon(a)} + ${gearIcon(b)} ${icon('right')} ${gearIcon(id)} ${ITEMS[id].name}</div><p>${ITEMS[id].desc}</p>`
}
export function report(b,current,metric='damage',side=0){
  const rows=b.stats.filter(u=>u.side===side).sort((a,b)=>b[metric]-a[metric]),max=Math.max(1,...rows.map(u=>u[metric]))
  const r=b.rewards
  return `<div class="summary"><span>${b.stage}　${esc(b.name)}</span><span>${b.damage?'我方 −'+b.damage+' 生命':b.pve?'野怪已击败':b.ghost?'镜像已击败':'对手 −'+b.dealt+' 生命'}</span><span>${b.duration.toFixed(1)} 秒</span></div>
   <div class="report-tabs"><button data-a="side" class="soft">${side?'敌方':'我方'} ⇄</button>${Object.entries({damage:'输出',taken:'承伤',healing:'治疗'}).map(([key,name])=>`<button class="${key===metric?'primary':'soft'}" data-a="metric" data-key="${key}">${name}</button>`).join('')}</div>
   <div class="results">${rows.map(u=>`<div class="score"><div>${portrait(actorId(u))}</div>${esc(u.name||HEROES[u.id].name)}<small>${stars(u.star)}</small><i><b style="width:${u[metric]*100/max}%"></b></i><strong>${Math.round(u[metric])}</strong></div>`).join('')||'<p>未上阵棋子</p>'}</div>
   <div class="reward">${coin}+${r.gold}　经验 +${r.xp}　${r.items.map(gearIcon).join('')}</div>
   ${current?`<div class="buttons"><button data-a="again" class="soft">${icon('play')} 重看</button><button data-a="next" class="primary">继续 ${icon('right')}</button></div>`:''}`
}
export function podium(g){
  const h=user.history.find(v=>v.key===g.saveId)
  return `<div class="summary"><strong>${modes[g.difficulty]} · ${g.stage}</strong>${h?`<span>${coin}+${h.gold}</span><span>阅历 +${h.xp}</span><span>弈分 ${h.delta>0?'+':''}${h.delta}</span>`:''}</div>
  <div class="final-ranks">${g.ranking.map(i=>{
    const p=g.players[i]
    return `<button class="past ${i?'':'gold'}" data-a="scout" data-i="${i}"><strong>#${p.rank}</strong><div>${esc(p.name)}<small>${p.wins} 胜 ${p.losses} 负</small></div><div class="squad">${p.board.map(u=>u?`<div>${portrait(u.id)}<small>${stars(u.star)}</small></div>`:'').join('')}</div></button>`
  }).join('')}</div><div class="buttons"><button class="soft" data-a="home">返回大厅</button><button class="soft" data-a="timeline">本局历程</button><button class="primary" data-a="new">再来一局</button></div>`
}

export function timeline(g){
  const special={'2-1':'强化','3-2':'强化','4-2':'强化','4-6':'异常突变'}
  const recent=g.history.slice().reverse().map(h=>`<div class="feat">
    <strong>${h.stage}</strong><div>${esc(h.name)}</div>
    <span class="${h.winner===0?'mint':''}">${['胜利','战败'][h.winner]||'平局'}</span>
    <span>${icon('heart')} ${h.hp}</span></div>`).join('')
  return `<div class="schedule">${Array.from({length:g.tier===1?3:7},(_,i)=>{
    const n=i+(g.tier===1?2:1), stage=g.tier+'-'+n
    return `<div class="${g.turn===n?'now':''}"><b>${stage}</b><small>${special[stage]||(g.tier===1||n===7?'野怪':n===4?'选秀':'对战')}</small></div>`
  }).join('')}</div><h3>本局历程</h3><div class="chronicle">${recent||'<p>第一轮结束后会记录每场胜负和剩余生命。</p>'}</div>`
}
