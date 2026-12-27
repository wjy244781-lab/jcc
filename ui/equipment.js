import { ITEMS, HEROES, TRAITS, AUGMENTS, OLD_AUGMENTS, MUTATIONS } from '../game/content.js'
import { fuse } from '../game/gear.js'
import { itemIcon, traitIcon, portrait, icon, escapeHTML } from './art.js'

// Screen order is independent of combat and save IDs. Only the game decides what a pair makes.
const basic = [0,1,2,3,4, 7,5,44,6,45]
const forged = [14,10,11,12,15, 13,16,17,18,19, 22,20,23,24,25, 28,26,29,30,33,
  31,34,37,35,43, 40,38,67,21,27, 32,36,42,39,41, 8,9,69,68]
const craft = [...forged,...ITEMS.filter(i=>i.emblem!=null && i.parts.length).map(i=>i.id)]
const artifactOrder=[115,107,109,110,111,112,118,114,137,123,130,129,134,139,124,125,132,121,133,128,127]
const artifacts=[...artifactOrder,...ITEMS.filter(i=>i.category==='神器'&&!artifactOrder.includes(i.id)).map(i=>i.id)]
const uncraftable=ITEMS.filter(i=>!i.parts.length && !['基础装备','光明装备','神器'].includes(i.category))
  .sort((a,b)=>Number(b.emblem!=null)-Number(a.emblem!=null)).map(i=>i.id)
const groups = [
  ['基础装备', basic], ['合成装备', craft],
  ['不可合成装备', uncraftable],
  ['光明装备', forged.map(id=>ITEMS[id].radiant).filter(Number.isInteger)], ['神器', artifacts]
]
// Alternative labels in the supplied images can find the matching slot in this season.
const labels = {15:'汲取剑',18:'虚空之杖',22:'海妖之怒',31:'振奋盔甲',39:'强袭者的链枷',41:'秘法手套'}
const bonuses = {
  bonusAd:['物理加成','fight','#f9a047','%'], speed:['攻击速度','up','#ffdf88','%'],
  ap:['法术强度','star','#e595ff'], start:['初始法力','gem','#70cfff'],
  armor:['护甲','chest','#b6ccf5'], resist:['魔抗','crown','#c2afff'],
  hp:['生命值','heart','#68dfaa'], crit:['暴击率','gem','#ffc373','%'],
  amp:['伤害增幅','up','#ff9e58','%'], vamp:['全能吸血','heart','#ff868d','%'],
  reduction:['伤害减免','chest','#cebffe','%']
}
const sword = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor"><path d="M21 2l-2.2 6.8-8.5 7.3-2.6-2.5L15 5zm-15 9 7 7-1.6 1.7-2.9-2.2-4.6 4.6L2 20.2l4.5-4.5L4.3 13z"/></svg>'
function attributes(stats) {
  return Object.entries(stats).filter(([key])=>bonuses[key]).map(([key,value])=>{
    const [label,mark,tint,suffix=''] = bonuses[key]
    return `<div class="eq-stat"><i style="color:${tint}">${key==='bonusAd'?sword:icon(mark)}</i>${label}<strong>+${value}${suffix}</strong></div>`
  }).join('')
}
const art = id => `<span class="eq-frame">${itemIcon(id)}</span>`
const itemButton = (id, text = true) => `<button data-item="${id}" aria-label="${ITEMS[id].name}" title="${ITEMS[id].name}">${art(id)}${text?' <span>'+ITEMS[id].name+'</span>':''}</button>`
function details(item) {
  const {id,name,desc,category,parts,stats} = item
  const base = category==='基础装备'
  const header = `<div class="eq-summary">${art(id)}<div><h3>${name}</h3>${base?'':'<small>'+category+(item.unique?' · 唯一':'')+'</small>'}</div></div>`
  if (base) {
    const stat = attributes(stats)
    const combos = basic.map(other=>[other,fuse(id,other)]).sort((a,b)=>craft.indexOf(a[1])-craft.indexOf(b[1]))
    return header + (stat||`<p>${desc}</p>`) + `<div class="eq-formulas" aria-label="${name}的合成配方">
      ${combos.map(([other,result])=>`<div class="eq-formula"><i>+</i>${itemButton(other,false)}<i>=</i>${itemButton(result)}</div>`).join('')}
      </div>`
  }
  const origin = item.emblem ?? (item.blackMarket ? 6 : null)
  const link = origin==null ? '' : `<button class="eq-link" data-trait="${origin}">${traitIcon(origin)}${TRAITS[origin].name}${icon('right')}</button>`
  // Normal and radiant descriptions start with the same stat line used by the game.
  const effect = item.radiant!=null || item.base!=null ? desc.replace(/^[^。]+。/,'') : desc
  const stat = effect!==desc ? attributes(stats) : ''
  return header + `${stat?'<div class="eq-bonuses">'+stat+'</div>':''}
    <p>${stat?effect:desc}</p>
    ${parts.length ? `<h4>合成材料</h4><div class="eq-pair">${itemButton(parts[0])}<i>+</i>${itemButton(parts[1])}</div>` : ''}
    ${item.radiant!=null ? `<h4>光明装备</h4><div class="eq-upgrade">${itemButton(item.radiant)}</div>` : ''}
    ${item.base!=null ? `<h4>普通成装</h4><div class="eq-upgrade">${itemButton(item.base)}</div>` : ''}
    ${link}
    ${category==='历史道具'?'<p>历史资料，标准对局不投放。</p>':item.consumable?'<p>点选道具，再选择目标棋子使用。</p>':''}`
}

function catalog() {
  return groups.map(([title,ids],index)=>{
    const entries = ids.map((id,i)=>{
      const item=ITEMS[id]
      const heading = index===2 && item.category!==ITEMS[ids[i-1]]?.category
        ? `<h4>${item.category}</h4>` : ''
      return heading+`<button data-item="${id}" title="${item.name}" aria-pressed="false">${art(id)}<span>${item.name}</span></button>`
    }).join('')
    return `<section data-group="${index}"><h3>${title}</h3><div class="eq-grid">${entries}</div></section>`
  }).join('')
}

function table() {
  const cell = (id,axis=false)=>`<button data-item="${id}" class="${axis?'yb-axis':''}" aria-label="${ITEMS[id].name}" title="${ITEMS[id].name} · ${ITEMS[id].desc}"><span class="yb-icon">${itemIcon(id)}</span></button>`
  return `<div class="yb-matrix"><span>＋</span>${basic.map(id=>cell(id,true)).join('')}
    ${basic.map(id=>cell(id,true)+basic.map(other=>cell(fuse(other,id))).join('')).join('')}</div>`
}

const names = i=>[i.name,i.alias,labels[i.id]].filter(Boolean)
const searchData = [
  ['items','装备',groups.flatMap(([,ids])=>ids.map(id=>ITEMS[id])), i=>[...names(i), i.desc, i.category,...i.parts.flatMap(part=>names(ITEMS[part]))]],
  ['heroes','英雄',HEROES,i=>[...i.aliases,i.skill,i.back?.skill,...i.traits.map(t=>TRAITS[t].name)]],
  ['traits','特质 / 职业',TRAITS,i=>[i.desc,i.type]],
  ['augments','强化符文',[...AUGMENTS,...OLD_AUGMENTS],i=>[i.desc,i.category]],
  ['mutations','异常突变',MUTATIONS,i=>[i.desc,i.category]]
]
function results(input,filter) {
  const query=input.trim().toLowerCase()
  const html=searchData.map(([key,title,entries,keywords])=>{
    if (key!=='items' && (filter || !query)) return ''
    const hit = text=>text?.toLowerCase().includes(query)
    const list=entries.filter(i=>(!filter || i.category===filter) && (hit(i.name)||keywords(i).some(hit)))
    if(!list.length)return ''
    list.sort((a,b)=>Number(hit(b.name))-Number(hit(a.name)))
    return `<h3>${title} <small>${list.length}</small></h3><div class="eq-matches">${list.map(i=>{
      const thumb=key==='items'?itemIcon(i.id):key==='heroes'?portrait(i.id):key==='traits'?traitIcon(i.id):icon('gem')
      return `<button data-go="${key}" data-id="${i.id}"><span>${thumb}</span><span>${i.name}<small>${key==='heroes'?i.cost+' 费':i.category||i.type||title}</small></span></button>`
    }).join('')}</div>`
  }).join('')
  return html || '<div class="yb-empty">没有找到「'+escapeHTML(input.trim())+'」</div>'
}

const opacityLabels = ['背景微透','背景半透','背景不透明']
const storage = 'yunhai.equipment.background'
let opacity = 0
try { const value=Number(localStorage.getItem(storage)); if(opacityLabels[value]) opacity=value } catch {}
const searchSymbol = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="10" cy="10" r="6.7"/><path d="m15 15 6 6"/></svg>'
const gridSymbol = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/></svg>'

export const equipmentRail = `<button data-tab="help">玩法机制</button><button data-tab="mutations">赛季机制</button>
    <button data-tab="heroes">英雄</button><button data-tab="traits">特质/职业</button>
    <button data-tab="items"><svg aria-hidden="true" viewBox="0 0 24 36"><path d="M4 3 Q12 0 20 3 V12 Q20 16 14 18 L13.5 32 Q12 36 10.5 32 L10 18 Q4 16 4 12Z" fill="currentColor"/><path d="M8 5v8m4-9v10m4-9v8" stroke="#695029" stroke-linecap="round" stroke-width="1.5"/></svg>装备</button>
    <button data-tab="augments">强化符文</button><button data-encounters>开场奇遇</button><button data-tab="plans">推荐阵容</button>`

export function mountEquipment(root, initial, restored, select) {
  const main = root.querySelector('.yb-main')
  root.dataset.opacity=opacity
  main.innerHTML=`<div class="eq-tools">
    <div class="eq-tabs" aria-label="装备分类">${groups.map(([name],i)=>`<button data-group-tab="${i}">${name}</button>`).join('')}</div>
    <div class="eq-actions">
      <button data-matrix aria-label="合成表" title="合成表" aria-pressed="false">${gridSymbol}</button>
      <button data-search aria-label="全局搜索">${searchSymbol}<span>全局搜索</span></button>
      <label class="eq-opacity"><i></i><span>${opacityLabels[opacity]}</span>${icon('down')}
        <select aria-label="背景透明度">${opacityLabels.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select>
      </label>
    </div></div>
    <div class="yb-list eq-list" tabindex="0" aria-label="装备列表">${catalog()}</div>
    <aside class="yb-side eq-detail" aria-live="polite" tabindex="0" aria-label="装备详情"></aside>
    <div class="eq-search" hidden>
      <div class="eq-input">${searchSymbol}<input aria-label="全局搜索" type="search" placeholder="搜索名称、效果、材料或英雄" maxlength="48" autocomplete="off">
        <select aria-label="搜索范围"><option value="">全部分类</option>${[...new Set(ITEMS.map(i=>i.category))].map(v=>`<option>${v}</option>`).join('')}</select>
        <button data-cancel aria-label="关闭搜索">${icon('close')}</button></div>
      <div class="eq-results" tabindex="0"></div>
    </div>`
  const $=s=>main.querySelector(s)
  const list=$('.eq-list'), detail=$('.eq-detail'), search=$('.eq-search'), input=$('input')
  const tabs=[...main.querySelectorAll('[data-group-tab]')]
  const sections=[...list.children]
  const matrix=$('[data-matrix]')
  let mode=false, active=-1, current=initial
  const top=el=>el.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop
  function sync() {
    const at=mode?-1:sections.reduce((found,section,i)=>top(section)<=list.scrollTop+3?i:found,0)
    if (active===at)return
    active=at
    root.classList.toggle('treasury',at>=2)
    tabs.forEach((t,i)=>t.setAttribute('aria-current',i===at?'true':'false'))
  }
  list.addEventListener('scroll',sync,{passive:true})
  function show(id,reveal) {
    current=id
    const item=ITEMS[id]
    for(const el of list.querySelectorAll('[aria-pressed=true]')) el.setAttribute('aria-pressed','false')
    const matched=list.querySelectorAll('[data-item="'+id+'"]')
    for(const el of matched)el.setAttribute('aria-pressed','true')
    if(mode) {
      for (const el of list.querySelectorAll('[data-item]')) {
        const other=ITEMS[el.dataset.item]
        el.classList.toggle('yb-part',other.parts.includes(id)||item.parts.includes(other.id))
      }
    } else if(reveal && matched.length) {
      const tile=matched[0], y=top(tile)
      if(y<list.scrollTop || y+tile.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=Math.max(top(tile.closest('section')),y-list.clientHeight*.22)
    }
    detail.innerHTML=details(item)
    detail.scrollTop=0
    sync()
  }
  function setMatrix(enabled) {
    if (mode===enabled)return
    mode=enabled
    matrix.setAttribute('aria-pressed',String(mode))
    if(mode) {
      for(const section of sections)section.hidden=true
      list.insertAdjacentHTML('afterbegin',table())
    } else {
      $('.yb-matrix').remove()
      for(const section of sections)section.hidden=false
    }
    list.scrollTop=0
    sync()
  }
  function searchOpen(on) {
    for (const target of [list,detail,$('.eq-tools')])target.hidden=on
    search.hidden=!on
    if(on) {
      refresh()
      input.focus()
    } else {
      $('[data-search]').focus({preventScroll:true})
      sync()
    }
  }
  function refresh() {
    const box=$('.eq-results')
    box.innerHTML=results(input.value,$('.eq-input select').value)
    box.scrollTop=0
  }
  input.oninput=refresh
  $('.eq-input select').onchange=refresh
  $('.eq-opacity select').value=String(opacity)
  $('.eq-opacity select').onchange=e=>{
    opacity=Number(e.target.value)
    root.dataset.opacity=opacity
    $('.eq-opacity span').textContent=opacityLabels[opacity]
    try {localStorage.setItem(storage,String(opacity))} catch {}
  }
  function handle(btn) {
    const d=btn.dataset
    if ('groupTab' in d) {
      setMatrix(false)
      list.scrollTop=top(sections[+d.groupTab])
      sync()
    } else if ('matrix' in d) {
      setMatrix(!mode)
      show(current,!mode)
    } else if ('search' in d) searchOpen(true)
    else if ('cancel' in d) searchOpen(false)
    else if ('go' in d) {
      searchOpen(false)
      if(d.go==='items')setMatrix(false)
      select(d.go,+d.id,true)
    } else if ('item' in d) {
      if(mode && !basic.includes(+d.item) && !craft.includes(+d.item))setMatrix(false)
      select('items',+d.item,detail.contains(btn))
    } else return false
    return true
  }
  if(restored?.matrix)setMatrix(true)
  show(initial,!restored)
  return {
    handle,
    choose:show,
    state:()=>({matrix:mode}),
    sync,
    escape(){
      if(!search.hidden){searchOpen(false);return true}
      if(mode){setMatrix(false);show(current,true);return true}
      return false
    }
  }
}
