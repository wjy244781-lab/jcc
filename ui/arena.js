import { islandAir } from './island-air.js'
import { rowScale } from './board-space.js'
import { HEROES, AUGMENTS, ITEMS, MUTATIONS, TRAITS, synergies, starHp, starPower, skillText, marketBonus } from '../game/content.js'
import { goldenRemover, isRemover } from '../game/gear.js'
import { railView, seasonProgress } from './rail-view.js'
import { hexChoice } from './hex-choice.js'
import { mutationTargets, odds, xpNeed, sellValue, income, recipe, POOL_SIZES } from '../game/match.js'
import { portrait, rarity, icon, coin, itemIcon, traitIcon, escapeHTML as esc } from './art.js'
import { btn, user, modes } from './profile.js'
import { getPlan } from './library.js'
import { labCells } from '../game/season.js'
import { actorId } from './appearance.js'
import { spire,augmentBadge } from './spire.js'
import { overheadItems, rosterPlate } from './nameplate.js'

const stars=n=>'★'.repeat(n)
const face=p=>p.id===0?user.avatar:[0,11,16,29,37,45,53,61][p.id]
export const unitAt=(p,k)=>k<28?p.board[k]:p.bench[k-28]
const traitsText=h=>h.traits.map(i=>TRAITS[i].name).join(' · ')
const all=p=>p.board.concat(p.bench)
const gearIcon=i=>`<span title="${ITEMS[i].name}　${ITEMS[i].desc}">${itemIcon(i)}</span>`
const formAt=(h,k)=>h.back&&k>=14&&k<28?h.back:h
function slot(k,u,selected,enemy=false,lab=false,sacrifice=false,battle=false){
  const h=u&&HEROES[u.id]
  const label=h?h.name+' '+u.star+' 星':k>=28?'备战席 '+(k-27):'空位 '+(k+1)
  const title=h?`${h.name} · ${traitsText(h)} · ${formAt(h,k).skill}`:''
  return `<button class="slot ${u?'occupied':''} ${!enemy&&selected===k?'chosen':''} ${lab?'lab':''}" data-a="${enemy?'foe':'cell'}" data-i="${k}" aria-label="${lab?'试验格 ':''}${label}" title="${lab?'试验格 · 试验品在此共享加成 ':''}${title}">${sacrifice?'<span class="lab-mark">献祭</span>':lab&&!u?'<span class="lab-mark">试验</span>':''}${u&&k<28?'<span class="piece-grip"></span>':''}${battle&&u?`<div class="reserve-worn">${rosterPlate(u,k)}</div>`:''}</button>`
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
export function bench(p,selected,battle){
  return `<div class="bench">${p.bench.map((u,i)=>slot(i+28,u,selected,false,false,false,battle)).join('')}</div>`
}
function traitList(p){
  return synergies(p).map(({id,count,level})=>{
    const t=TRAITS[id]
    const progress=seasonProgress(p.season,id,level)
    return `<button class="trait l${level}" data-a="traits" data-i="${id}" title="${t.desc}"><span>${traitIcon(id)}</span><b>${count}</b>${t.name}
    <small>${t.levels.map((n,i)=>`<em class="${i+1===level?'lit':''}">${n}</em>`).join(' ')}</small>${progress?`<i>${progress}</i>`:''}</button>`
  }).join('')||'<small>上阵棋子以激活羁绊</small>'
}
function removeButtons(p,u){
  const golden=p.items.indexOf(goldenRemover)
  return u.items.map((id,i)=>`<button class="unwear" title="${ITEMS[id].desc}" data-a="unequip" data-i="${i}">${gearIcon(id)}${ITEMS[id].name}<small>${golden<0?'卸下 2 金':'免费卸下'}</small></button>`).join('')+
    (u.items.length&&golden>=0?`<button class="strip-all" data-a="strip" data-i="${golden}">${gearIcon(goldenRemover)}全部拆卸<small>∞</small></button>`:'')
}
export function equipmentFocus(g,selected,item,tab){
  const p=g.players[0],u=unitAt(p,selected),id=p.items[item],playing=g.phase==='battle'
  const content=u?(playing?`<div class="unit-info">${btn('clear','取消选择','close')}
    <h3>${HEROES[u.id].name} <small>${stars(u.star)}</small></h3>
    <small>${selected>=28?'备战席':'场上'} · ${u.items.length?'点击装备免费卸下':'从左侧选一件装备'}</small>
    ${removeButtons(p,u)}</div>`:details(u,selected,p)):id!=null?`<div class="itemsel">
    ${btn('clear','取消选择','close')}<h3>${gearIcon(id)}${ITEMS[id].name}</h3>
    <p>${ITEMS[id].desc}</p><small>${isRemover(id)?'点己方棋子，卸下全部装备':ITEMS[id].consumable?'点棋子使用道具':'点击己方棋子穿戴'}</small></div>`:''
  // Portrait shortcuts are stable tap targets, including fallen units whose
  // items can be passed on but which cannot be revived by equipment.
  const picks=playing&&tab===1?p.board.map((unit,k)=>unit?`<button data-a="cell" data-i="${k}" class="${selected===k?'chosen':''}" aria-label="${HEROES[unit.id].name}换装 · ${k+1}号位" title="${HEROES[unit.id].name}">${portrait(unit.id)}<small>${'◆'.repeat(unit.items.length)}</small></button>`:'').join(''):''
  return `<div class="equipment-focus">${content?`<aside class="glass loadout-info">${content}</aside>`:''}${picks?`<div class="live-picks">${picks}</div>`:''}</div>`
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
  ${removeButtons(p,u)}
  <div class="operate"><button class="soft" data-a="place">${k>=28?'上阵':'下场'}</button><button class="danger" data-a="sell" data-i="${k}">出售 ${coin}${sellValue(u)}</button></div></div>`
}
function ranking(g){
  return `<aside class="rightbar glass"><h3>弈师榜 <small>${g.players.filter(p=>p.hp>0).length} / 8</small></h3><div class="ranks">
    ${g.ranking.map(i=>{
      const p=g.players[i]
      return `<button data-a="scout" data-i="${i}" aria-label="${esc(p.name)} · ${p.hp>0?p.hp+' 生命':'第 '+p.rank+' 名'}" style="--hp:${Math.max(0,Math.min(100,p.hp/(p.maxHp??100)*100))}%" class="rank ${i===0?'self':''} ${i===g.opponent?'versus':''} ${p.hp<=0?'out':''}">
        <span class="rankface">${portrait(face(p))}<small>${p.level}</small></span>
        <span class="rt"><span><em>${esc(p.name)}</em><span class="rank-hp">${g.phase==='battle'&&i&&p.hp>0?icon('fight'):''}<b>${p.hp>0?p.hp:'#'+p.rank}</b></span></span><i><b style="width:${Math.max(0,p.hp)/(p.maxHp??100)*100}%"></b></i></span>
      </button>`
    }).join('')}</div></aside>`
}
// Shops and draft cards already reserve copies in g.pool. Buying a reserved
// card changes its owner, but does not remove another copy from the pool.
const poolGroups=[5,6].map(cost=>({
  cost,heroes:HEROES.filter(h=>h.cost===cost).map(({id,name})=>({id,name,face:portrait(id)}))
}))
function poolRows(g,detail=false){
  return poolGroups.map(({cost,heroes})=>{
    const total=POOL_SIZES[cost]
    const entries=heroes.map(({id,name,face})=>{
      const n=g.pool[id]
      const state=n===0?' depleted':n<=2?' scarce':''
      return `<span class="pool-entry${state}" data-id="${id}" title="${name} · 牌库剩余 ${n} / ${total} 张">
        ${face}<span class="pool-name">${name}</span><b>${n}</b>${detail?`<small>/ ${total}</small><i style="--left:${100*n/total}%"></i>`:''}
      </span>`
    }).join('')
    return `<span class="pool-tier" style="--tier:${rarity[cost-1]}"><strong>${cost}费</strong>${entries}</span>`
  }).join('')
}
export function poolDetail(g){
  return `<div class="pool-detail">${poolRows(g,true)}
    <p>余牌是共享牌库中还能抽到的张数。所有玩家持有的棋子和商店、选秀中预留的棋子都已扣除。刷新商店时，未购买的棋子会归还牌库。</p></div>`
}
function market(g){
  const p=g.players[0], board=all(p).filter(Boolean)
  const goal=getPlan(),rates=odds(p.level,g.stage,g.encounter),money=income(p),max=p.maxLevel??10
  return `<div class="dock">
   <button class="pool-strip" data-a="pool" aria-label="查看五费和六费棋子的牌库余量" aria-haspopup="dialog">
     <span class="pool-caption">${icon('card')}余牌</span>${poolRows(g)}${icon('up')}
   </button>
   <div class="eco">
     <div class="levelbox"><span>等级 <b>${p.level}</b></span><small>${p.level>=max?'满级':p.xp+' / '+xpNeed(p.level)}</small></div>
     <div class="xpbar"><i style="width:${p.level>=max?100:p.xp/xpNeed(p.level)*100}%"></i></div>
     <button data-a="xp" title="购买 ${p.xpValue??4} 经验 [F]" ${p.level>=max||p.idle?'disabled':''}>${icon('xp')}购买经验 <span>${coin}${p.xpCost??4}</span></button>
     <button data-a="roll" ${p.idle||p.closed?'disabled':''} title="刷新商店 [D] · 按住连续刷新，自动买入六费棋子">${icon('roll')}刷新<span>${p.freeRolls?'<em>免费 ×'+p.freeRolls+'</em>':coin+(p.rollCost??2)}</span></button>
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
export function arena(g,selected=-1,item=-1,tab=0,folded=false,standings=true){
  const battle=g.phase==='battle',p=g.players[0]
  folded=folded||g.choice?.type==='augment'
  const hint=p.idle?'假装摸鱼 · 本轮仅可开始战斗':p.closed?'延迟开始 · 商店暂时关闭':p.benchLimit===1?'运力不足 · 本阶段仅开放第一个备战位':p.glitch?'商店故障 · 每 2.5 秒刷新，剩余 '+p.glitch+' 次':item!==-1?'点棋子穿戴装备，或点另一件散件合成':selected!==-1?'点击目标位置移动或交换棋子':g.round===1?'点击商店招募棋子，拖动或点击备战席棋子上阵':''
  return `<section class="arena ${battle?'playing':''} ${selected>=0?'placing':''} ${folded&&!battle?'folded':''} ${standings?'show-ranks':''}">
    <div class="terrain skin${user.skin}">${islandAir}</div>
    <div class="hud">
      ${btn('help','玩法说明','help')}${btn('heroes','图鉴','book')}
      <button class="opponent" ${g.pve?'data-a="monsters"':'data-a="scout" data-i="'+g.opponent+'"'}>${icon(g.pve?'gem':'fight')} <span>${esc(g.enemy?.name||'镜像对手')}${g.battle?.ghost?' · 镜像':''}</span></button>
      <button class="stage" data-a="timeline" title="查看本局历程"><strong>${g.stage}</strong>
        ${battle?`<span class="timer"><i></i></span><b id="clock">${Math.ceil(g.battle.duration)}</b>`:'<span>备战中</span>'}${icon('down')}</button>
      <div class="hud-end">${!battle&&!p.idle?'<button data-a="arrange" class="suggest" title="根据当前棋子预览推荐站位">'+icon('card')+' <span>布阵建议</span></button>':''}${g.lastBattle&&g.phase!=='end'?btn('report','上一轮战报','rank'):''}${battle?btn('standings','切换排名和战斗统计','fight'):btn('fold','收起或展开商店',folded?'up':'down')}${btn('settings','设置','gear')}${btn('leave','存档并返回大厅','close')}</div>
    </div>
    ${field(g,selected,battle)}${spire(p)}${g.pve||!g.enemy?'':spire(g.enemy,true)}${battle?'':'<div class="prep-3d" aria-hidden="true"></div>'}
    ${railView(g,item,tab)}${ranking(g)}${equipmentFocus(g,selected,item,tab)}
    ${bench(p,selected,battle)}
    ${battle?`<div class="controls"><button data-a="pause">${icon('pause')} 暂停</button><button data-a="speed">${user.speed}×</button><button data-a="skip">${icon('skip')} 跳过</button></div>`:folded?'':market(g)}
    ${g.phase==='prep'?`<div class="field-count" aria-label="上阵数量"><svg viewBox="0 0 60 54" aria-hidden="true" fill="currentColor"><path d="M2 30Q3 3 30 2Q56 3 58 30L53 47L42 53L44 33L50 19L34 25L32 39H28L26 25L10 19L16 33L18 53L7 47Z"/></svg> ${p.board.filter(Boolean).length} / ${p.capacity}</div>`:''}
    ${g.phase==='prep'&&folded?`<div class="fold-actions"><button data-a="xp" ${p.idle?'disabled':''}><small>${p.level} 级 · ${p.xp}/${xpNeed(p.level)}</small>${coin} ${p.xpCost??4}<br>购买经验</button><button data-a="start">${icon('fight')} 开始战斗</button><button data-a="fold">${coin} ${p.gold}<br>商店</button></div>`:''}
    ${hint&&!battle&&!folded&&item===-1&&selected===-1?`<div class="hint">${hint}</div>`:''}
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
  const bonus=market&&marketBonus(s)
  const emblem=offer.kind==='emblem',loot=offer.kind==='loot'||offer.kind==='masterwork'
  const summary=market?'微光 '+s.shimmer+'　·　额外生命 +'+s.baronHp:
    loot?(offer.kind==='masterwork'?'选择一件成装，将其升级为对应的光明装备。':'从下方选择一件奖励，加入装备栏。'):
    emblem?'选择一枚纹章，装备后可为棋子增加对应羁绊。':coin+p.gold+'　·　为最强的兰博选择一项永久升级'
  return [offer.title,`<div class="summary">${summary}</div>
    <div class="trio seasonal ${offer.options.length>3?'extended':''}">${offer.options.map((opt,i)=>`<div><button class="selection" data-a="season" data-i="${i}" ${opt.cost>p.gold?'disabled':''}>
      <span>${emblem||loot||market&&opt.id!=null?itemIcon(opt.id):traitIcon(market?6:24)}</span>
      <strong>${esc(opt.name)}</strong>
      ${bonus&&opt.id!=null?`<b class="market-bonus">${coin}额外 +${bonus} 金币</b>`:''}
      <p>${esc(opt.desc)}</p>
      ${market||emblem||loot?'':`<b class="gold">${opt.cost?esc(opt.cost)+' 金币':'免费'}${opt.cost>p.gold?' · 金币不足':''}</b>`}
    </button></div>`).join('')}</div>`]
}
export function choice(g,pos){
  const ch=g.choice,p=g.players[0],mut=ch.type==='mutation'
  if(ch.type==='augment')return hexChoice(ch,p.augments.includes(34)?2:1)
  if(!mut) return ['云市选秀',`<p>按生命值从低到高选取，招募一名棋子并获得对应装备。满席时不能升星的棋子会折成金币。</p>
    <div class="draft">${ch.options.map(({id,item},i)=>`<button class="selection" data-a="choose" data-i="${i}"><div data-preview="${id}"></div><strong style="color:${rarity[HEROES[id].cost-1]}">${HEROES[id].name}</strong>${gearIcon(item)}<small>${ITEMS[item].name}</small></button>`).join('')}</div>`]
  const valid=mutationTargets(p,ch.options[0])
  return ['异常突变',`<p>选择受益棋子，再点击突变卡确认。灰色棋子不满足当前条件。</p>
    <div class="targets">${all(p).map((u,k)=>u?`<button class="${k===pos?'chosen':''}" ${valid.includes(k)?'':'disabled'} data-a="target" data-preview="${u.id}" data-i="${k}"><small>${stars(u.star)}</small></button>`:'').join('')}</div>
    <div class="trio mutation-choice">${ch.options.map((id,i)=>{
      const opt=MUTATIONS[id]
      return `<div><button class="selection" data-a="choose" data-i="${i}"><span>${traitIcon(opt.trait??id)}</span><strong>${opt.name}</strong><p>${opt.note??opt.desc}</p></button></div>`
    }).join('')}</div>
    <div class="buttons"><button class="soft" data-a="rerollChoice">${icon('roll')} 刷新突变　${coin}1</button>持有 ${p.gold} 金币</div>`]
}
export function forgeConfirm(a,b){
  const id=recipe(a,b)
  return id==null?null:`<div class="forging">${gearIcon(a)} + ${gearIcon(b)} ${icon('right')} ${gearIcon(id)} ${ITEMS[id].name}</div><p>${ITEMS[id].desc}</p>`
}
export function report(b,canReplay,metric='damage',side=0){
  const rows=b.stats.filter(u=>u.side===side).sort((a,b)=>b[metric]-a[metric]),max=Math.max(1,...rows.map(u=>u[metric]))
  const r=b.rewards
  const specials=[]
  for(const [i,s] of (b.season??[]).entries()){
    if(i&&(b.pve||b.ghost))continue
    const team=i?'对手':'我方'
    if(s.victoryTick!=null)specials.push(team+'维克托施放混乱风暴，直接夺冠')
    if(s.melHeal)specials.push(team+'梅尔为小小英雄回复 '+s.melHeal+' 生命')
    if(s.wolfDamage&&!b.ghost&&!b.pve)specials.push(team+'沃里克对敌方小小英雄额外造成 '+s.wolfDamage+' 点伤害')
  }
  return `<div class="summary"><span>${b.stage}　${esc(b.name)}</span><span>${b.damage?'我方 −'+b.damage+' 生命':b.pve?'野怪已击败':b.ghost?'镜像已击败':'对手 −'+b.dealt+' 生命'}</span><span>${b.duration.toFixed(1)} 秒</span></div>
   ${specials.length?'<p class="gold">'+specials.join('　·　')+'</p>':''}
   <div class="report-tabs"><button data-a="side" class="soft">${side?'敌方':'我方'} ⇄</button>${Object.entries({damage:'输出',taken:'承伤',healing:'治疗'}).map(([key,name])=>`<button class="${key===metric?'primary':'soft'}" data-a="metric" data-key="${key}">${name}</button>`).join('')}</div>
   <div class="results">${rows.map(u=>`<div class="score"><div>${portrait(actorId(u))}</div>${esc(u.name||HEROES[u.id].name)}<small>${stars(u.star)}</small><i><b style="width:${u[metric]*100/max}%"></b></i><strong>${Math.round(u[metric])}</strong></div>`).join('')||'<p>未上阵棋子</p>'}</div>
   <div class="reward">${coin}+${r.gold}　经验 +${r.xp}　${r.items.map(gearIcon).join('')}</div>
   ${canReplay?`<div class="buttons"><button data-a="again" class="soft">${icon('play')} 重看战斗</button></div>`:''}`
}
export function podium(g){
  const h=user.history.find(v=>v.key===g.saveId)
  return `<div class="summary"><strong>${modes[g.difficulty]} · ${g.stage}</strong>${h?`<span>${coin}+${h.gold}</span><span>阅历 +${h.xp}</span><span>弈分 ${h.delta>0?'+':''}${h.delta}</span>`:''}</div>
    ${g.victorId!=null?'<p class="gold">'+esc(g.players[g.victorId].name)+' 的三星维克托施放混乱风暴，直接夺冠。</p>':''}
    ${g.tiebreak?'<p>已达回合上限，存活弈师按剩余生命、胜场、座位顺序排名。</p>':''}
  <div class="final-ranks">${g.ranking.map(i=>{
    const p=g.players[i]
    return `<button class="past ${i?'':'gold'}" data-a="scout" data-i="${i}"><strong>#${p.rank}</strong><div>${esc(p.name)}<small>${p.wins} 胜 ${p.losses} 负</small></div><div class="squad">${p.board.map(u=>u?`<div>${portrait(u.id)}<small>${stars(u.star)}</small></div>`:'').join('')}</div></button>`
  }).join('')}</div><div class="buttons"><button class="soft" data-a="home">返回大厅</button><button class="soft" data-a="timeline">本局历程</button><button class="soft" data-a="report">末轮战报</button><button class="primary" data-a="new">再来一局</button></div>`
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
