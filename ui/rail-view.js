import { AUGMENTS, ITEMS, TRAITS, synergies } from '../game/content.js'
import { escapeHTML as esc, icon, itemIcon, traitIcon } from './art.js'
import { augmentBadge } from './spire.js'

const symbols=[
  '<path d="M16 2 28 9v14l-12 7-12-7V9Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 9 22 12v8l-6 3-6-3v-8Z"/>',
  '<path d="m9 3 7 5 7-5 4 4-5 5H10L5 7ZM4 8l5 6H4l-3-2Zm24 0-5 6h5l3-2ZM7 16l4-2h10l4 2-1 8-8 5-8-5Zm1 10 8 5 8-5-8 2Z"/>',
  '<path d="M4 21V9l12-7 10 6M28 11v12l-12 7-10-6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 9v14l11-7Z"/>'
]

export function seasonProgress(s,id,level){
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

function traits(p){
  const order=({id,level})=>level&&TRAITS[id].levels.length===1?10:level
  return synergies(p).sort((a,b)=>order(b)-order(a)).map(({id,count,level})=>{
    const t=TRAITS[id],progress=seasonProgress(p.season,id,level)
    const steps=level?t.levels:[count,t.levels[0]]
    const tier=level&&t.levels.length===1?'unique':level
    return `<button class="rail-trait" data-a="traits" data-i="${id}" data-tier="${tier}" title="${esc(t.desc+(progress?'　'+progress:''))}">
      <span class="rail-emblem">${traitIcon(id)}<b>${count}</b></span>
      <span>${t.name}<small class="${steps.length>4?'long':''}">${steps.map((n,i)=>`<em class="${i+1===level?'lit':''}">${n}</em>`).join(' / ')}</small>
      ${id===6&&progress?`<small class="chem-progress"><span>微光 ${esc(p.season.shimmer)}</span> <span>生命 +${esc(p.season.baronHp)}</span></small>`:''}</span>
    </button>`
  }).join('')||'<small>上阵棋子激活羁绊</small>'
}

function inventory(p,item){
  const stacks=new Map()
  p.items.forEach((id,i)=>{
    if(!stacks.has(id))stacks.set(id,{index:i,count:0})
    stacks.get(id).count++
  })
  return Array.from(stacks,([id,{index,count}])=>{
    const gear=ITEMS[id],chosen=p.items[item]===id
    return `<button class="${chosen?'chosen':''}" data-a="gear" data-i="${index}" data-item="${id}" aria-pressed="${chosen}" aria-label="${gear.name} × ${count}" title="${esc(gear.name+'　'+gear.desc)}">
      ${itemIcon(id)}${count>1?`<b>${count}</b>`:''}
    </button>`
  }).join('')||'<small>暂无装备</small>'
}

export function railView(g,item=-1,tab=0){
  const p=g.players[0],dummies=p.season?.dummies?.length
  const tabs=['羁绊','装备栏','海克斯强化'].map((label,i)=>
    `<button data-a="rail" data-i="${i}" aria-label="${label}" title="${label}" aria-pressed="${tab===i}">
      <svg viewBox="0 0 32 32" aria-hidden="true">${symbols[i]}</svg>${i===1?`<b>${p.items.length}</b>`:''}
    </button>`).join('')
  const perks=p.augments.map(i=>AUGMENTS[i]).map(a=>
    `<button data-a="augments" data-i="${a.id}" title="${esc(a.desc)}">${augmentBadge(a)}${a.name}</button>`).join('')
  return `<aside class="leftbar battle-tools" data-rail="${tab}">
    <div class="battle-tabs">${tabs}</div>
    <div class="battle-traits active-list">${traits(p)}
      <button data-a="encounter" title="${esc(g.encounter.desc)}">${icon('gem')}${g.encounter.name}</button>
      ${dummies?`<button data-a="dummies">${icon('right')}造物 × ${dummies}</button>`:''}
    </div>
    <div class="rail-stock">
      <div class="battle-gear goods">${inventory(p,item)}</div>
      <button data-a="items" aria-label="装备百科" title="装备百科">${icon('book')}</button>
    </div>
    <div class="battle-augments">${perks||'<small>尚未选择强化</small>'}</div>
  </aside>`
}
