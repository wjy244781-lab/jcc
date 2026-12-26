import {openModel} from './showcase.js'
import { HEROES, TRAITS, ITEMS, AUGMENTS, MUTATIONS, starHp, starPower, skillText, synergies } from '../game/content.js'
import { ENCOUNTERS, POOL_SIZES, odds, xpNeed, recipe } from '../game/match.js'
import { portrait, itemIcon, traitIcon, rarity } from './art.js'

const tabs = {
  heroes: '棋子', traits: '羁绊', items: '装备', augments: '强化',
  mutations: '觉醒', plans: '阵容', help: '玩法'
}
const byCost = [...HEROES].sort((a, b) => a.cost - b.cost || a.id - b.id)
const parts = ITEMS.slice(0, 8)
// Ids are ordered roughly by acquisition, not by board position.
const plans = [
  {
    name: '绯羽逐日', ids: [6, 7, 31, 18, 8, 22, 10, 35], carry: 6, items: [9, 14, 21],
    slots: [21, 1, 27, 5, 16, 3, 25, 23], tank: 22, armor: [38, 35, 37],
    tip: '赤雀和白狩守两角，烁阳、戍宁挡在前排。赤雀来得多就留在五级追三星，否则升八级把输出装转给南昭。'
  },
  {
    name: '机关连弩', ids: [48, 31, 49, 33, 50, 51, 52, 53], carry: 51, items: [9, 16, 14],
    slots: [21, 26, 1, 3, 5, 27, 23, 10], tank: 33, armor: [34, 38, 30],
    tip: '先用阿巧、白狩开双炮师。七级追飞轮和北罡，飞轮靠后叠攻击，北罡居中打控制。优先给飞轮凑齐三件装备。'
  },
  {
    name: '灵潮回响', ids: [12, 13, 14, 37, 38, 33, 16, 34], carry: 13, items: [23, 27, 24],
    slots: [27, 21, 1, 5, 18, 3, 25, 23], tank: 14, armor: [35, 38, 37],
    tip: '六级多找漪澜和岩螯。让岩螯顶住人群，漪澜在同一侧穿透敌阵。凛渊补群体控制，泠歌负责稳住前排血量。'
  },
  {
    name: '青岚踏影', ids: [0, 1, 24, 25, 27, 3, 4, 28], carry: 3, items: [15, 8, 19],
    slots: [5, 26, 11, 7, 2, 0, 4, 22], tank: 4, armor: [38, 30, 35],
    tip: '把叶翎和折刃放在敌方主力的对角，让两人跃向同一目标。燕长关和墨痕站中路吸引火力，乌阑留在后排收割。'
  },
  {
    name: '星河长夜', ids: [54, 1, 55, 56, 57, 58, 4, 59], carry: 59, items: [23, 24, 26],
    slots: [16, 23, 21, 26, 18, 1, 5, 27], tank: 58, armor: [19, 35, 37],
    tip: '观海先带法术装，八级再找瑶光。天枢与燕长关各守一侧，优先给他们防装。让瑶光与敌方后排对角，争取多次施法。'
  },
  {
    name: '雪境长明', ids: [30, 31, 32, 13, 14, 33, 34, 35], carry: 34, items: [24, 29, 27],
    slots: [23, 27, 5, 21, 1, 3, 22, 25], tank: 33, armor: [34, 35, 38],
    tip: '白狩先配岩螯和北罡过渡。凛渊站在敌人较密的一侧，以减速和眩晕压制人群。还没找到素娥时可先用竹音回血。'
  },
  {
    name: '雷霆贯星', ids: [42, 31, 43, 44, 45, 33, 46, 47], carry: 45, items: [9, 16, 21],
    slots: [1, 21, 23, 5, 27, 3, 25, 10], tank: 33, armor: [31, 35, 40],
    tip: '七级找弧光、北罡和普照。弧光对角瞄准敌方远程棋子，以攻速触发落雷。震岳射程两格，放第二排等全场眩晕。'
  },
  {
    name: '百草凝霜', ids: [36, 30, 38, 39, 33, 40, 34, 35], carry: 39, items: [24, 27, 23],
    slots: [16, 21, 18, 27, 2, 4, 23, 25], tank: 40, armor: [38, 34, 37],
    tip: '七级追芍药，瞄准对角的脆皮，利用低血量双倍伤害收尾。槐序和北罡在中线分摊伤害，四妙手持续治疗。'
  },
  {
    name: '金阙铁壁', ids: [18, 19, 20, 21, 50, 22, 51, 23], carry: 23, items: [11, 14, 8],
    slots: [1, 21, 11, 23, 4, 3, 26, 27], tank: 22, armor: [38, 35, 40],
    tip: '重岳带生命装，把前排聚在他身旁。飞轮先拿物理装，存钱升八找承天。九级补南昭，凑四统领与双游侠。'
  },
  {
    name: '天命将星', ids: [33, 50, 51, 10, 22, 60, 4, 45], carry: 10, items: [9, 14, 20],
    slots: [1, 12, 21, 26, 3, 4, 6, 22], tank: 60, armor: [34, 35, 38],
    tip: '先上北罡、鲁铮、飞轮。升八后以南昭为输出，金狮侯与重岳在前排交错控制。九级遇见月杪可替换弧光，再补乌阑。'
  }
]

const storageKey = 'yunhai.plan.v1'
const maxTargets = 10
let targets = []
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(saved)) {
    targets = [...new Set(saved.filter(id => Number.isInteger(id) && HEROES[id]))].slice(0, maxTargets)
  }
} catch { /* Storage may be unavailable in private browsing. */ }

export function getPlan() {
  return targets.slice()
}

let closeLibrary
const samePlan = ids => targets.length === ids.length && ids.every(id => targets.includes(id))
const costColor = unit => `--yb-rarity:${rarity[unit.cost - 1]}`
const unitNames = unit => unit.traits.map(id => TRAITS[id].name).join(' · ')
const icon = (fn, id) => `<span class="yb-icon">${fn(id)}</span>`
const tag = id => `<button data-trait="${id}" class="yb-tag">${icon(traitIcon, id)}${TRAITS[id].name}</button>`
const smallUnit = id => `<button data-unit="${id}" class="yb-mini" style="${costColor(HEROES[id])}" title="${HEROES[id].name} · ${unitNames(HEROES[id])}">
    <span class="yb-face">${portrait(id)}</span><span>${HEROES[id].name}</span>
  </button>`
const smallItem = id => `<button data-item="${id}" class="yb-small-item" title="${ITEMS[id].name} · ${ITEMS[id].desc}">
    ${icon(itemIcon, id)}${ITEMS[id].name}
  </button>`
const countOf = (id, ids) => ids.filter(u => HEROES[u].traits.includes(id)).length

function traitTags(ids) {
  const active = synergies({board: ids.map(id => HEROES[id])}).filter(t => t.level)
  return active.map(t => `<button data-trait="${t.id}" class="yb-tag">${icon(traitIcon, t.id)}${t.count} ${TRAITS[t.id].name}</button>`).join('')
}

function unitCard(unit, selected) {
  const marked = targets.includes(unit.id)
  return `<div class="yb-card${selected ? ' is-active' : ''}" style="${costColor(unit)}">
    <button class="yb-hero" data-unit="${unit.id}" aria-pressed="${selected}" title="${unit.name} · ${unitNames(unit)}">
      <span class="yb-face">${portrait(unit.id)}</span>
      <span class="yb-cost">${unit.cost}</span>
      <span class="yb-name">${unit.name}</span>
    </button>
    <button class="yb-pin" data-toggle="${unit.id}" aria-pressed="${marked}" title="${marked ? '移出阵容' : '加入阵容'} · ${unit.name}">${marked ? '✓' : '+'}</button>
  </div>`
}

function unitDetails(unit, rank) {
  const marked = targets.includes(unit.id)
  const stats = [
    ['生命', Math.round(unit.hp * starHp(rank))], ['攻击', Math.round(unit.ad * starPower(rank))], ['双防', unit.armor],
    ['攻速', unit.as], ['射程', unit.range + ' 格'], ['法力', unit.mana]
  ]
  return `<div class="yb-banner" style="${costColor(unit)}">
      <span class="yb-face">${portrait(unit.id)}</span>
      <div><small>${unit.cost} 费 · ${['一','二','三'][rank - 1]}星</small><h3>${unit.name}</h3>
        <div class="yb-stars" role="group" aria-label="切换星级">
          ${[1, 2, 3].map(n => `<button title="查看 ${n} 星属性" data-rank="${n}" class="${n <= rank ? 'on' : ''}" aria-pressed="${rank === n}">★</button>`).join('')}
        </div>
      </div>
    </div>
    <button data-model="${unit.id}" class="yb-action model-open">3D 赏鉴　·　旋转与试招</button>
    <div class="yb-row">${unit.traits.map(tag).join('')}</div>
    <dl class="yb-stats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <h4>${unit.skill}</h4>
    <p>${skillText(unit,rank)}</p>
    <button class="yb-action${marked ? ' picked' : ''}" data-toggle="${unit.id}">${marked ? '移出目标阵容' : '加入目标阵容'}</button>`
}

function traitDetails(trait) {
  const roster = byCost.filter(unit => unit.traits.includes(trait.id))
  const count = countOf(trait.id, targets)
  return `<div class="yb-emblem">${icon(traitIcon, trait.id)}<div><h3>${trait.name}</h3>
      <small>${trait.type} · 目标阵容已有 ${count} 名</small></div></div>
    <div class="yb-levels">${trait.levels.map(n => `<span class="${n <= count ? 'on' : ''}">${n}</span>`).join('')}</div>
    <p>${trait.desc}</p>
    <h4>羁绊成员</h4>
    <div class="yb-roster">${roster.map(u => smallUnit(u.id)).join('')}</div>`
}

function itemDetails(item) {
  const base = item.id < parts.length
  const formulas = base
    ? parts.map(other => `<div class="yb-combo">${smallItem(other.id)}<span>→</span>${smallItem(recipe(item.id, other.id))}</div>`).join('')
    : `<div class="yb-row">${item.parts.map(smallItem).join('<span>＋</span>')}</div>`
  return `<div class="yb-emblem">${icon(itemIcon, item.id)}<div><small>${base ? '散件' : '成装'}</small><h3>${item.name}</h3></div></div>
    <p>${item.desc}</p>
    <h4>${base ? '再装备一件' : '合成材料'}</h4>
    ${formulas}
    <p class="yb-muted">同一棋子上的两件散件会自动合成，成装无法拆分。</p>`
}

function matrix(selected, query) {
  if (query) {
    const found = ITEMS.filter(it => [it.name, it.desc, ...it.parts.map(id => ITEMS[id].name)].some(text => text.includes(query)))
    if (!found.length) return '<div class="yb-empty">没有符合条件的装备<button data-tab="items" class="yb-action">返回合成表</button></div>'
    return `<div class="yb-traits">${found.map(it => `<button data-item="${it.id}" aria-pressed="${it.id === selected}">${icon(itemIcon, it.id)}
      <span>${it.name}<small>${it.id < 8 ? '散件' : '成装'}</small></span></button>`).join('')}</div>`
  }
  const cell = (it, head) => `<button data-item="${it.id}" aria-pressed="${selected === it.id}" title="${it.name} · ${it.desc}" aria-label="${it.name}"
      class="${head ? 'yb-axis' : ''} ${(selected < 8 ? it.parts.includes(selected) : ITEMS[selected].parts.includes(it.id)) ? 'yb-part' : ''}">${icon(itemIcon, it.id)}</button>`
  const axis = parts.map(p => cell(p, true)).join('')
  return `<div class="yb-matrix">
    <span aria-hidden="true">＋</span>${axis}
    ${parts.map(p => cell(p, true) + parts.map(q => cell(ITEMS[recipe(p.id, q.id)], false)).join('')).join('')}
  </div>`
}

function formation({ ids, slots, tank, armor, carry }) {
  const positions = Array.from({length: 28}, (_, pos) => {
    const id = ids[slots.indexOf(pos)]
    if (id == null) return '<span></span>'
    const role = id === tank ? ' 主坦' : id === carry ? ' 主力' : ''
    const label = `${HEROES[id].name}${role}`
    return `<button data-unit="${id}" aria-label="${label}" title="${label}"
      style="${costColor(HEROES[id])}">${portrait(id)}</button>`
  })
  return `<small>敌方方向</small>
    <div class="yb-formation">${positions.join('')}</div>
    <div class="yb-row"><strong>${HEROES[tank].name}</strong>${armor.map(smallItem).join('')}</div>`
}

function planCards(expanded) {
  const current = traitTags(targets)
  return `<div class="yb-plan-top"><h4>目标羁绊</h4>
      ${current ? `<div class="yb-row">${current}</div>` : '<span>在棋子页点「＋」标记成员，或选择下方阵容。商店会提示你寻找的棋子。</span>'}
    </div>
    <div class="yb-builds">${plans.map(({name, ids, carry, items, tip}, i) => `
      <article>
        <div class="yb-build-head"><h3>${name}</h3>
        <button class="yb-action${samePlan(ids) ? ' picked' : ''}" data-plan="${i}" ${samePlan(ids) ? 'disabled' : ''}>${samePlan(ids) ? '已选用' : '选用阵容'}</button></div>
        <div class="yb-row">${traitTags(ids)}</div>
        <div class="yb-roster">${ids.map(smallUnit).join('')}</div>
        <div class="yb-row"><strong>${HEROES[carry].name}</strong>${items.map(smallItem).join('')}</div>
        <p>${tip}</p>
        <button class="yb-disclose" data-layout="${i}" aria-expanded="${expanded.has(i)}">站位与主坦装备</button>
        <div class="yb-placement" ${expanded.has(i) ? '' : 'hidden'}>${expanded.has(i) ? formation(plans[i]) : ''}</div>
      </article>`).join('')}</div>`
}

const guide = [
  ['01', '组建队伍', '和七名对手争夺第一。点击商店中的棋子购买，拖动或依次点击棋子与目标格上阵、换位。等级决定上阵人数。近战挡在前排，远程放在后排。', '商店共享卡池。凑齐三名同星同名棋子就会自动升星，最高三星。能立即合成时，备战席已满也能购买。'],
  ['02', '羁绊与装备', '上阵不同的同羁绊棋子，达到门槛就会生效。同名棋子只计一次。图鉴的阵容页能查看搭配，点任意棋子卡右上角的「＋」即可自定义目标。', '先点装备，再点棋子穿戴。两件散件自动合成一件成装，每人最多装备三件。点击棋子查看详情，花 2 金卸装，出售时免费返还装备。'],
  ['03', '经营金币', '每轮基础收入 5 金。每存 10 金多得 1 金利息，最多 5 金。对战获胜再得 1 金，连续胜利或失败达到 2、4、6 场分别额外获得 1、2、3 金。', '刷新一次商店花 2 金。每轮增加 2 点经验，也可以花 4 金买 4 经验，最高 10 级。出售一费棋子和一星棋子全额返还，其他二星、三星棋子分别少返 1 金、3 金。'],
  ['04', '赛程与选择', '开局奇遇影响所有弈师。第一阶段共三轮野怪，之后每阶段第 4 轮选秀后仍需战斗，第 7 轮挑战野怪。选秀时低血量玩家优先，装备进背包，满席且不能升星的棋子折成金币。', '2-1、3-2、4-2 选择强化，每栏可免费重掷一次。4-6 可为一名棋子觉醒，每次花 1 金刷新候选。之后商店有机会出现六费棋子。'],
  ['05', '自动战斗', '点击顶部的布阵建议可预览并采用站位方案。若上阵人数未满，开战时会从备战席补位。棋子优先攻击附近的敌人，默认每次普攻恢复 10 点法力，法力充满时施放技能。基础暴击率为 25%，暴击伤害为 150%。', '双防可以抵御物理和法术伤害。例如 100 点双防会将伤害减半。来自装备、觉醒和强化的属性可以叠加，同一被动效果只触发一次。'],
  ['06', '胜负与排名', '战斗进入第 24 秒后，伤害逐渐提高，治疗和护盾减弱。36 秒仍未决出胜负算平局。对战落败时，除基础伤害外，敌方每存活一名棋子额外造成 1 点伤害。第 2 至 7 阶段基础伤害依次为 1、3、5、8、11、15 点。平局时双方各受基础伤害加 1 点。', '战胜野怪可获得散件，挑战失败则受到当前阶段数加 1 点伤害。野怪战不会中断连胜或连败。生命耗尽就会淘汰，坚持到最后即可夺冠。']
]

function shopTable(stage) {
  const rows = Array.from({length: 8}, (_, i) => i + 3).map(level =>
    `<tr><th scope="row">${level}</th><td>${xpNeed(level) || '满级'}</td>${odds(level, stage)
      .map(rate => `<td>${rate ? rate + '%' : '–'}</td>`).join('')}</tr>`)
  return `<thead><tr><th>等级</th><th>经验</th>
      ${rarity.map((color, i) => `<th style="color:${color}">${i + 1}费</th>`).join('')}
    </tr></thead>
    <tbody>${rows.join('')}</tbody>
    <tfoot><tr><th colspan="2">每种数量</th>${POOL_SIZES.slice(1).map(n => `<td>${n}</td>`).join('')}</tr></tfoot>`
}

function howToPlay() {
  return `<div class="yb-keys">${[['D','刷新'],['F','买经验'],['E','出售悬停棋子'],['右键','详情'],['空格','开战或暂停'],['Esc','关闭']].map(([key, action]) => `<span><kbd>${key}</kbd>${action}</span>`).join('')}</div>
    <div class="yb-builds">
      ${guide.map(([n, title, a, b]) => `<article><h3><small>${n}</small>${title}</h3><p>${a}</p><p>${b}</p></article>`).join('')}
      <article><h3><small>07</small>商店概率</h3>
        <div class="yb-stages">${[['1-1','开局'],['4-7','4-7 起'],['6-1','6-1 起']].map(([stage, label], i) =>
          `<button data-stage="${stage}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
        <table class="yb-odds" aria-label="等级与费用概率">${shopTable('1-1')}</table>
        <p>经验为升至下一级所需的总量。卡池中每种棋子都有数量上限，同费棋子按剩余数量抽取。卖出棋子会将其返还卡池。锁定商店可保留未买走的棋子，主动刷新会解锁。</p>
      </article>
      <article><h3><small>08</small>开局奇遇</h3>
        <dl class="yb-encounters">${ENCOUNTERS.map(e => `<div><dt>${e.name}</dt><dd>${e.desc}</dd></div>`).join('')}</dl>
      </article>
    </div>`
}

export function openLibrary(tab = 'heroes', id = null, star = 1) {
  closeLibrary?.()
  const previousFocus = document.activeElement
  const root = document.createElement('div')
  root.className = 'codex-library'
  root.innerHTML = `<section class="yb-shell" role="dialog" aria-modal="true" aria-label="弈境图鉴">
      <header class="yb-head">
        <h2><svg viewBox="0 0 32 32" width="29" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
          <path d="M16 2 30 16 16 30 2 16Z M5 10Q12 10 16 14 20 10 27 10V22Q21 22 16 25 11 22 5 22Z M16 14V25"/>
          <path d="M16 6 19 9 16 12 13 9Z" fill="currentColor" stroke="none"/>
        </svg>弈境图鉴</h2>
        <nav>${Object.entries(tabs).map(([key, name]) => `<button data-tab="${key}">${name}</button>`).join('')}</nav>
        <button class="yb-close" data-close aria-label="关闭图鉴" title="关闭图鉴 (Esc)"><svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
      </header>
      <div class="yb-main"></div>
      <footer class="yb-foot"></footer>
      <div class="yb-toast" role="status"></div>
    </section>`
  document.body.append(root)
  const $ = selector => root.querySelector(selector)
  const main = $('.yb-main')
  const foot = $('.yb-foot')
  let page, selected, query, cost, trait, list, side, toastTimer, undo
  let rank = star
  const stack = []
  const expanded = new Set()

  function toast(text) {
    const notification = $('.yb-toast')
    notification.textContent = text
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { notification.textContent = '' }, 1800)
  }

  function updateBar() {
    if (foot.hidden) return
    foot.innerHTML = `<button class="yb-targets" data-tab="plans">目标阵容 <small>${targets.length} / ${maxTargets}</small></button>
      <div class="yb-slots">${Array.from({ length: maxTargets }, (_, i) => {
        const hero = HEROES[targets[i]]
        return hero
          ? `<button class="yb-face" style="${costColor(hero)}" title="移出 · ${hero.name}" aria-label="移出 · ${hero.name}" data-toggle="${hero.id}">${portrait(hero.id)}</button>`
          : '<button class="yb-open-slot" data-tab="heroes" title="选择棋子" aria-label="选择棋子">+</button>'
      }).join('')}</div>
      <button class="yb-clear" data-edit ${undo || targets.length ? '' : 'disabled'}>${undo ? '撤销' : '清空'}</button>`
  }

  function replacePlan(ids, remember = false) {
    undo = remember ? targets : null
    targets = ids
    try { localStorage.setItem(storageKey, JSON.stringify(ids)) } catch { toast('本次目标仅在当前页面生效') }
    updateBar()
    updateResults(true, true)
    window.dispatchEvent(new Event('planchange'))
  }

  function updateResults(keep = false, keepSide = false, scrollToSelected = false) {
    const prev = keep ? list.scrollTop : 0
    const detailPos = keepSide && side ? side.scrollTop : 0
    let html
    if (page === 'heroes') {
      const units = byCost.filter(unit =>
        (!cost || unit.cost === cost) && (trait < 0 || unit.traits.includes(trait)) &&
        [unit.name, unit.skill, unitNames(unit)].some(str => str.includes(query)))
      if (!units.some(u => u.id === selected)) selected = units[0]?.id
      html = units.length ? `<div class="yb-cards">${units.map(u => unitCard(u, selected === u.id)).join('')}</div>`
        : '<div class="yb-empty">没有符合条件的棋子<button data-tab="heroes" class="yb-action">重置筛选</button></div>'
      side.innerHTML = units.length ? unitDetails(HEROES[selected], rank) : ''
    } else if (page === 'traits') {
      html = `<div class="yb-traits">${TRAITS.map(t =>
        `<button data-trait="${t.id}" aria-pressed="${t.id === selected}">${icon(traitIcon, t.id)}
          <span>${t.name}<small>${t.levels.join(' / ')}</small></span></button>`
      ).join('')}</div>`
      side.innerHTML = traitDetails(TRAITS[selected])
    } else if (page === 'items') {
      html = matrix(selected, query)
      side.innerHTML = itemDetails(ITEMS[selected])
    } else if (page === 'augments' || page === 'mutations') {
      const entries = page === 'augments' ? AUGMENTS : MUTATIONS
      const filtered = entries.filter(entry => entry.name.includes(query) || entry.desc.includes(query))
      html = filtered.length ? `<div class="yb-effects">${filtered.map(entry =>
        `<article class="${entry.id === selected ? 'is-active' : ''}"><h4>${entry.name}</h4><p>${entry.desc}</p></article>`
      ).join('')}</div>` : '<div class="yb-empty">没有符合条件的效果</div>'
    } else if (page === 'plans') {
      html = planCards(expanded)
    } else {
      html = howToPlay()
    }
    list.innerHTML = html
    list.scrollTop = prev
    if (side) side.scrollTop = detailPos
    if (scrollToSelected) {
      const active = list.querySelector('.is-active, [aria-pressed=true]:not(.yb-pin)')
      active?.scrollIntoView({ block: 'nearest' })
    }
  }

  function open(key, value, restored) {
    clearTimeout(toastTimer)
    $('.yb-toast').textContent = ''
    page = Object.hasOwn(tabs, key) ? key : 'heroes'
    const data = { heroes: HEROES, traits: TRAITS, items: ITEMS }[page]
    selected = data ? (data[value]?.id ?? (page === 'heroes' ? byCost[0].id : 0)) : value
    cost = restored?.cost ?? 0
    trait = restored?.trait ?? -1
    query = restored?.query ?? ''
    root.dataset.page = page
    foot.hidden = !['heroes', 'traits', 'plans'].includes(page)
    root.querySelectorAll('nav button').forEach(btn => btn.setAttribute('aria-current', btn.dataset.tab === page ? 'page' : 'false'))
    const back = stack.length ? `<button data-back class="yb-back">‹ ${tabs[stack.at(-1).page]}</button>` : ''
    const searchable = ['heroes', 'items', 'augments', 'mutations'].includes(page)
    let filters = searchable
      ? `<input type="search" aria-label="搜索${tabs[page]}" placeholder="${page === 'heroes' ? '棋子 / 羁绊 / 技能' : '搜索名称或效果'}" maxlength="36" autocomplete="off">` : ''
    if (page === 'heroes') {
      filters += `<select aria-label="费用" name="cost"><option value="0">全部费用</option>
          ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n} 费</option>`).join('')}</select>
        <select aria-label="羁绊" name="trait"><option value="-1">全部羁绊</option>
          ${TRAITS.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}</select>`
    }
    const notes = {
      traits: '上阵的同名棋子只计一次',
      items: '横纵交点为合成结果',
      augments: '2-1、3-2、4-2 各选一次',
      mutations: '4-6 选择一名棋子觉醒'
    }
    const note = notes[page] ? `<span>${notes[page]}</span>` : ''
    main.innerHTML = `<div class="yb-column">
        ${back || filters || note ? `<div class="yb-tools">${back}${filters}${note}</div>` : ''}
        <div class="yb-list" tabindex="0"></div></div>
      ${data ? '<aside class="yb-side" tabindex="0" aria-live="polite"></aside>' : ''}`
    list = $('.yb-list')
    side = $('.yb-side')
    if (searchable) $('input').value = query
    if (page === 'heroes') {
      $('[name=cost]').value = cost
      $('[name=trait]').value = trait
    }
    updateBar()
    updateResults(false, false, value != null)
    if (restored) {
      list.scrollTop = restored.listY
      if (side) side.scrollTop = restored.sideY
    }
  }

  function select(key, value) {
    if (key === page) {
      selected = value
      updateResults(true)
    } else {
      stack.push({ page, selected, cost, trait, query, listY: list.scrollTop, sideY: side?.scrollTop || 0 })
      open(key, value)
    }
  }

  root.addEventListener('input', event => {
    if (event.target.matches('input')) {
      query = event.target.value.trim()
      updateResults()
    }
  })
  root.addEventListener('change', event => {
    if (event.target.matches('select')) {
      if (event.target.name === 'cost') cost = Number(event.target.value)
      else trait = Number(event.target.value)
      updateResults()
    }
  })
  root.addEventListener('click', event => {
    event.stopPropagation()
    const btn = event.target.closest('button')
    if (event.target === root || btn?.hasAttribute('data-close')) return close()
    if (!btn) return
    const d = btn.dataset
    if ('model' in d) { openModel(+d.model);return }
    if ('tab' in d) {
      stack.length = 0
      open(d.tab)
    } else if ('back' in d) {
      const prev = stack.pop()
      open(prev.page, prev.selected, prev)
    } else if ('unit' in d) select('heroes', +d.unit)
    else if ('trait' in d) select('traits', +d.trait)
    else if ('item' in d) select('items', +d.item)
    else if ('rank' in d) {
      rank = +d.rank
      side.innerHTML = unitDetails(HEROES[selected], rank)
    }
    else if ('stage' in d) {
      root.querySelectorAll('[data-stage]').forEach(button => button.setAttribute('aria-pressed', button === btn))
      $('.yb-odds').innerHTML = shopTable(d.stage)
    }
    else if ('toggle' in d) {
      const id = +d.toggle
      if (targets.includes(id)) replacePlan(targets.filter(x => x !== id))
      else if (targets.length === maxTargets) toast('已满 10 名，点下方头像可移除棋子')
      else replacePlan([...targets, id])
    } else if ('layout' in d) {
      const plan = +d.layout
      const element = btn.nextElementSibling
      const visible = !expanded.has(plan)
      if (visible) expanded.add(plan)
      else expanded.delete(plan)
      element.hidden = !visible
      element.innerHTML = visible ? formation(plans[plan]) : ''
      btn.setAttribute('aria-expanded', visible)
      if (visible) element.scrollIntoView({block: 'nearest'})
    } else if ('plan' in d) {
      replacePlan([...plans[+d.plan].ids], true)
      toast('已标记目标，商店将提示对应棋子')
    } else if ('edit' in d) {
      if (undo) replacePlan(undo)
      else replacePlan([], true)
    }
    if (event.detail === 0 && !btn.isConnected) {
      const attr = [...btn.attributes].find(a => a.name.startsWith('data-'))
      const replacement = attr && $(`[${attr.name}="${attr.value}"]`)
      ;(replacement || $('nav [aria-current=page]')).focus({ preventScroll: true })
    }
  })

  function keydown(event) {
    if(document.querySelector('.showcase'))return
    event.stopPropagation()
    if (event.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Tab') {
      const last = [...root.querySelectorAll('button:not([disabled]), [tabindex="0"]')].filter(el => el.offsetWidth).pop()
      const first = $('button')
      const atBoundary = document.activeElement === (event.shiftKey ? first : last)
      if (atBoundary || !root.contains(document.activeElement)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      }
    }
  }
  function close() {
    clearTimeout(toastTimer)
    window.removeEventListener('keydown', keydown, true)
    root.remove()
    window.dispatchEvent(new Event('libraryclose'))
    closeLibrary = null
    previousFocus?.focus({ preventScroll: true })
  }
  closeLibrary = close
  window.addEventListener('keydown', keydown, true)
  window.dispatchEvent(new Event('libraryopen'))
  open(tab, id)
  $('nav [aria-current=page]').focus({ preventScroll: true })
}
