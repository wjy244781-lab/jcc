import {augmentBadge} from './spire.js'
import {chapters} from '../game/handbook.js'
import {openModel} from './showcase.js'
import { HEROES, TRAITS, ITEMS, AUGMENTS, OLD_AUGMENTS, grades, MUTATIONS, starHp, starPower, skillText, synergies } from '../game/content.js'
import { ENCOUNTERS, POOL_SIZES, odds, xpNeed, recipe } from '../game/match.js'
import { portrait, itemIcon, traitIcon, rarity, fullArt, escapeHTML } from './art.js'

const tabs = {
  heroes: '棋子', traits: '羁绊', items: '装备', augments: '强化',
  mutations: '突变', plans: '阵容', help: '玩法'
}
const byCost = [...HEROES].sort((a, b) => a.cost - b.cost || a.id - b.id)
const parts = ITEMS.filter(it=>it.category==='基础装备')
const categories = [...new Set(ITEMS.map(it=>it.category))]
// Ids are ordered roughly by acquisition, not by board position.
const plans = [
  {
    name: '家人搏击', ids: [7, 12, 18, 2, 21, 32, 44, 53], carry: 12, items: [15, 19, 14],
    slots: [21, 8, 2, 27, 4, 25, 3, 23], tank: 18, armor: [38, 35, 37],
    tip: '优先留爆爆、蔚奥莱、范德尔，五级追蔚奥莱三星。范德尔和瑟提紧贴盖伦，普朗克放后两排，和爆爆一起激活极客。'
  },
  {
    name: '执法狙击', ids: [5, 9, 15, 27, 38, 48, 51, 54], carry: 54, items: [11, 14, 8],
    slots: [21, 5, 8, 2, 24, 1, 4, 27], tank: 27, armor: [35, 34, 37],
    tip: '先用麦迪和斯特卜。后期将输出装交给凯特琳，双狙神分站底角拉开距离，洛里斯和俄洛伊开双哨兵。凑齐六执法官后可将卡蜜尔换成其他前排。'
  },
  {
    name: '野火伏击', ids: [7, 15, 25, 33, 39, 42, 44, 53], carry: 53, items: [11, 14, 20],
    slots: [21, 8, 27, 12, 2, 4, 3, 25], tank: 39, armor: [38, 35, 40],
    tip: '泽丽和刀疤开启野火帮，加入艾克凑齐三人。前排让盖伦照顾刀疤和艾克，金克丝连续施法，以五伏击专家的技能暴击收尾。'
  },
  {
    name: '极客弹幕', ids: [7, 10, 26, 31, 32, 41, 42, 51], carry: 41, items: [11, 14, 20],
    slots: [27, 1, 24, 22, 5, 21, 11, 3], tank: 51, armor: [34, 35, 38],
    tip: '散件先分给极客，开战时临时合成。库奇与伊泽瑞尔开双炮手，普朗克在前排吸收火力。找到兰博后可以替换吉格斯，补双哨兵。'
  },
  {
    name: '七蓝发小队', ids: [3, 11, 14, 21, 31, 35, 49, 51], carry: 49, items: [23, 24, 27],
    slots: [1, 21, 12, 5, 23, 25, 27, 3], tank: 51, armor: [34, 35, 37],
    tip: '前期用薇古丝携带法术装。八级开七蓝发小队，两名哨兵分担火力。娜美提供回蓝并与佐伊开双法师，给佐伊留出多次施法的时间。'
  },
  {
    name: '学院先知', ids: [4, 16, 19, 31, 37, 41, 45, 52], carry: 45, items: [24, 27, 29],
    slots: [21, 2, 4, 26, 1, 22, 27, 24], tank: 16, armor: [35, 38, 37],
    tip: '优先把赞助装备交给皮城学院成员。芮尔兼顾先知和哨兵，斯维因放前排、杰斯放后排。库奇和伊泽瑞尔开双炮手，辅助黑默丁格输出。'
  },
  {
    name: '炼金统领', ids: [8, 20, 30, 33, 36, 46, 50, 59], carry: 46, items: [24, 23, 27],
    slots: [1, 21, 4, 8, 2, 27, 3, 12], tank: 50, armor: [35, 38, 40],
    tip: '先凑三炼金男爵积累微光，生命偏低时及时在黑市兑换装备。荏妮搭配努努和威朗普组成双格斗家。希尔科与蒙多医生开双统领，靠畸变体持续输出。'
  },
  {
    name: '黑色玫瑰', ids: [6, 24, 29, 35, 37, 43, 45, 56], carry: 56, items: [23, 24, 27],
    slots: [21, 2, 26, 22, 4, 3, 25, 27], tank: 43, armor: [35, 38, 37],
    tip: '提高黑色玫瑰成员的星级来强化赛恩。伊莉丝和斯维因都放前两排，娜美帮助队友回蓝。乐芙兰到场前，卡西奥佩娅可暂时携带输出装。'
  },
  {
    name: '铁血征服', ids: [1, 2, 19, 28, 32, 37, 40, 58], carry: 58, items: [26, 28, 35],
    slots: [1, 21, 3, 5, 27, 25, 8, 11], tank: 28, armor: [34, 38, 37],
    tip: '让德莱文和德莱厄斯尽早参与击杀，积攒征服层数。普朗克、斯维因在后两排享受增伤。莫德凯撒搭配布里茨，开双统领提高续航。'
  },
  {
    name: '海克斯狙神', ids: [0, 17, 25, 28, 34, 39, 40, 42], carry: 34, items: [9, 17, 16],
    slots: [1, 12, 21, 3, 27, 5, 8, 10], tank: 39, armor: [38, 35, 37],
    tip: '七级追克格莫和刀疤。克格莫站底角，与泽丽组成双狙神，依靠快速普攻叠加水晶。安蓓萨与魔腾激活迅击战士，从侧翼突进。'
  },
  {
    name: '试验品狙神', ids: [13, 23, 25, 28, 34, 36, 47, 50], carry: 47, items: [9, 14, 21],
    slots: [22, 5, 21, 1, 24, 8, 26, 3], tank: 50, armor: [38, 35, 37],
    tip: '五试验品时，将蒙多医生、图奇和婕拉放在发光的试验格上，共享加成。克格莫和布里茨激活海克斯机械，补充震击伤害。'
  },
  {
    name: '外交官炮手', ids: [22, 23, 31, 35, 37, 40, 41, 44], carry: 41, items: [11, 14, 20],
    slots: [21, 2, 22, 25, 4, 8, 27, 3], tank: 44, armor: [38, 35, 37],
    tip: '前期只留崔丝塔娜一名外交官在场，四人凑齐再一起上阵。盖伦居中保护厄加特和斯维因，四炮手分散站位，库奇负责主输出。'
  }
]

const storageKey = 'yunhai.plan.s13.v1'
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
const teamTraits = id => TRAITS.filter(t => t.type === '组队' && t.members.includes(id))
const findText = (query, ...texts) => texts.some(text => text?.toLowerCase().includes(query.toLowerCase()))
const memberNames = t => t.members.map(id => HEROES[id].name).join('、')
const icon = (fn, id) => `<span class="yb-icon">${fn(id)}</span>`
const tag = id => `<button data-trait="${id}" class="yb-tag">${icon(traitIcon, id)}${TRAITS[id].name}</button>`
const smallUnit = id => `<button data-unit="${id}" class="yb-mini" style="${costColor(HEROES[id])}" title="${HEROES[id].name} · ${unitNames(HEROES[id])}">
    <span class="yb-face">${portrait(id)}</span><span>${HEROES[id].name}</span>
  </button>`
const smallItem = id => `<button data-item="${id}" class="yb-small-item" title="${ITEMS[id].name} · ${ITEMS[id].desc}">
    ${icon(itemIcon, id)}${ITEMS[id].name}
  </button>`
const planTraits = ids => synergies({board: ids.map(id => ({id, items: [], star: 1})), augments: []})

function traitTags(ids) {
  const active = planTraits(ids).filter(t => t.level)
  return active.map(t => `<button data-trait="${t.id}" class="yb-tag">${icon(traitIcon, t.id)}${t.count} ${TRAITS[t.id].name}</button>`).join('')
}

function unitCard(unit, selected, bodies) {
  const marked = targets.includes(unit.id)
  return `<div class="yb-card${selected ? ' is-active' : ''}" style="${costColor(unit)}">
    <button class="yb-hero" data-unit="${unit.id}" aria-pressed="${selected}" title="${unit.name} · ${unitNames(unit)}">
      <span class="yb-face">${bodies?fullArt(unit.id):portrait(unit.id)}</span>
      <span class="yb-cost">${unit.cost}</span>
      <span class="yb-name">${unit.name}</span>
    </button>
    <button class="yb-pin" data-toggle="${unit.id}" aria-pressed="${marked}" title="${marked ? '移出阵容' : '加入阵容'} · ${unit.name}">${marked ? '✓' : '+'}</button>
  </div>`
}

// 附录一。与对应的棋子或羁绊放在一起，避免另占商店棋子编号。
const supplements = [
  ["海克斯科技锻炉", "杰斯带来的可部署单位。杰斯前排时侧重护盾，后排时侧重攻速。两种形态的基础数据分别为 800 和 600 生命值、60 和 40 点双抗。施法、复活和分星数值见第 53 号杰斯。"],
  ["畸变体", "由希尔科的罐子生成，每只攻击 5 次。若能打满，单只总伤害为 190/290/500% AP。按 4/4/8 只全部打满计算，连同储罐本身，理论合计为 900/1360/5000% AP。危险人物还会在爆爆的猴子爆炸时生成 3 只畸变体。"],
  ["其他技能造物", "爆爆的机械猴、伊莉丝后排的小蜘蛛、普朗克后排的粘性炸弹、艾克的残影等按所属技能结算。它们与上述召唤单位均不占用独立的商店棋子名额。"],
]

function appendix(index) {
  if(index==null)return ''
  const [name,desc]=supplements[index]
  return `<details class="yb-appendix"><summary>附录一 · ${name}</summary><p>${desc}</p></details>`
}

function unitDetails(unit, rank) {
  const marked = targets.includes(unit.id)
  const teams = teamTraits(unit.id)
  const perk = AUGMENTS.find(a => a.hero === unit.id)
  const stat = (key,coef=1)=>[...new Set([unit,unit.back].filter(Boolean).map(form=>form[key+'Stars']?.[rank-1] ?? Math.round((form[key]??unit[key])*coef)))].join(' / ')
  const stats = [
    ['生命',stat('hp',starHp(rank))], ['攻击',stat('ad',starPower(rank))], ['护甲',stat('armor')], ['魔抗',stat('resist')],
    ['攻速',unit.back&&unit.as!==unit.back.as?unit.as+' / '+unit.back.as:unit.as], ['射程', (unit.back ? unit.range + ' / ' + unit.back.range : unit.range) + ' 格'],
    ['法力', unit.back ? '随站位' : unit.manaText]
  ]
  const skills = (unit.back ? [unit,unit.back] : [unit]).map((form,i) =>
    `<h4>${unit.back ? (i ? '后两排 · ' : '前两排 · ') : ''}${form.skill}${unit.back ? ` <small>${form.manaText}</small>` : ''}</h4>
      <p>${skillText(unit,rank,i*14)}</p>`).join('')
  return `<div class="yb-banner" style="${costColor(unit)}">
      <button class="yb-art" data-art="${unit.id}" title="放大全身像">${fullArt(unit.id)}<em>查看全身像</em></button>
      <div><small>${unit.cost} 费 · ${['一','二','三','四'][rank - 1]}星</small><h3>${unit.name}</h3>
        ${unit.aliases.length ? `<small>${unit.aliases.join(' / ')}</small>` : ''}
        <div class="yb-stars" role="group" aria-label="切换星级">
          ${[1, 2, 3].map(n => `<button title="查看 ${n} 星属性" data-rank="${n}" class="${n <= rank ? 'on' : ''}" aria-pressed="${rank === n}">★</button>`).join('')}
        </div>
      </div>
    </div>
    <button data-model="${unit.id}" class="yb-action model-open">3D 赏鉴　·　旋转与试招</button>
    <div class="yb-row">${unit.traits.map(tag).join('')}</div>
    ${unit.back?'<p class="yb-form-note">成对数值依次为前两排、后两排。</p>':''}
    <dl class="yb-stats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${skills}
    <details class="yb-appendix"><summary>完整倍率与特殊升星</summary>
      <p>${unit.desc}</p>${unit.back ? `<p>${unit.back.skill}　${unit.back.desc}</p>` : ''}
      ${unit.conversion ? `<p>${unit.conversion}</p>` : ''}
      ${unit.fourStar ? `<p>四星　${unit.fourStar}</p>` : ''}
      <small>斜线分隔各星级。普通合成最高三星，特殊升星数值仅供参考。</small></details>
    ${appendix(({7:2,32:2,42:2,43:2,46:1,52:0})[unit.id])}
    ${unit.id===55 ? '<div class="yb-row"><button data-trait="24" class="yb-tag">机甲升级 · 机械公敌 ›</button></div>' : ''}
    ${perk ? `<h4>专属强化 · ${perk.name}</h4><p>${perk.desc}</p>` : ''}
    ${teams.length ? `<h4>组队羁绊 · 需强化符文</h4><div class="yb-row">${teams.map(t=>tag(t.id)).join('')}</div>` : ''}
    <button class="yb-action${marked ? ' picked' : ''}" data-toggle="${unit.id}">${marked ? '移出目标阵容' : '加入目标阵容'}</button>`
}

function traitDetails(trait) {
  const roster = byCost.filter(unit => trait.members.includes(unit.id))
  const count = roster.filter(unit => targets.includes(unit.id)).length
  const level = planTraits(targets).find(t => t.id === trait.id)?.level || 0
  const required = trait.type === '组队'
  const emblem = ITEMS.find(it => it.emblem === trait.id)
  return `<div class="yb-emblem">${icon(traitIcon, trait.id)}<div><h3>${trait.name}</h3>
      <small>${trait.type} · 目标阵容已有 ${count} 名</small></div></div>
    <div class="yb-levels">${trait.levels.map((n,i) => `<span class="${i+1 === level ? 'on' : ''}">${n}</span>`).join('')}</div>
    ${required ? `<div class="yb-row"><button data-augment="${trait.augment}" class="yb-tag">需选择强化 · ${trait.name} ›</button></div>` : ''}
    <div class="yb-roster">${roster.map(u => smallUnit(u.id)).join('')}</div>
    ${trait.desc.split('\n').map(line => `<p class="${line.startsWith(trait.levels[level-1] + ' 人') ? 'yb-lit' : ''}">${line}</p>`).join('')}
    ${emblem ? `<div class="yb-row">${smallItem(emblem.id)}</div>` : ''}`
}

const itemType = item => item.category
function itemDetails(item) {
  if (!parts.includes(item) && !item.parts.length) {
    const origin = item.emblem != null ? tag(item.emblem) : item.blackMarket ? tag(6) : item.base!=null ? smallItem(item.base) : ''
    return `<div class="yb-emblem">${icon(itemIcon,item.id)}<div><small>${itemType(item)}</small><h3>${item.name}</h3></div></div>
      <p>${item.desc}</p>${origin?'<h4>关联条目</h4><div class="yb-row">'+origin+'</div>':''}<p class="yb-muted">${item.category==='历史道具'?'历史资料，标准对局不投放。':item.consumable?'点选道具，再选择目标棋子使用。':'此装备无法通过散件合成。'}</p>`
  }
  const base = parts.includes(item)
  const formulas = base
    ? parts.map(other => `<div class="yb-combo">${smallItem(other.id)}<span>→</span>${smallItem(recipe(item.id, other.id))}</div>`).join('')
    : `<div class="yb-row">${item.parts.map(smallItem).join('<span>＋</span>')}</div>`
  return `<div class="yb-emblem">${icon(itemIcon, item.id)}<div><small>${item.category}</small><h3>${item.name}</h3></div></div>
    <p>${item.alias?'别名 · '+item.alias+'<br>':''}${item.desc}</p>
    ${item.radiant!=null?'<div class="yb-row">光明版 '+smallItem(item.radiant)+'</div>':''}
    <h4>${base ? '再装备一件' : '合成材料'}</h4>
    ${formulas}
    <p class="yb-muted">同一棋子上的两件散件会自动合成，成装无法拆分。</p>`
}

function matrix(selected, query,category) {
  if (query||category) {
    const found = ITEMS.filter(it => (!category || it.category===categories[category-1])&&[it.name, it.alias||'', itemType(it), it.desc, ...it.parts.map(id => ITEMS[id].name)].some(text => text.includes(query)))
    if (!found.length) return '<div class="yb-empty">没有符合条件的装备<button data-tab="items" class="yb-action">返回合成表</button></div>'
    return `<div class="yb-traits">${found.map(it => `<button data-item="${it.id}" aria-pressed="${it.id === selected}">${icon(itemIcon, it.id)}
      <span>${it.name}<small>${itemType(it)}</small></span></button>`).join('')}</div>`
  }
  const cell = (it, head) => `<button data-item="${it.id}" aria-pressed="${selected === it.id}" title="${it.name} · ${it.desc}" aria-label="${it.name}"
      class="${head ? 'yb-axis' : ''} ${(parts.includes(ITEMS[selected]) ? it.parts.includes(selected) : ITEMS[selected].parts.includes(it.id)) ? 'yb-part' : ''}">${icon(itemIcon, it.id)}</button>`
  const axis = parts.map(p => cell(p, true)).join('')
  return `<div class="yb-matrix">
    <span aria-hidden="true">＋</span>${axis}
    ${parts.map(p => cell(p, true) + parts.map(q => cell(ITEMS[recipe(p.id, q.id)], false)).join('')).join('')}
  </div>
  <h4 class="yb-special">特殊装备</h4>
  <div class="yb-traits">${ITEMS.filter(it=>!parts.includes(it)&&!it.parts.length).map(it=>
    `<button data-item="${it.id}" aria-pressed="${selected === it.id}">${icon(itemIcon,it.id)}<span>${it.name}<small>${itemType(it)}</small></span></button>`).join('')}</div>`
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
  ['01', '组建队伍', '右键点击棋盘可指挥小小英雄移动，手机上轻触空地。拖动棋子可预览其攻击范围。点击商店中的棋子购买，拖动或依次点击棋子与目标格上阵、换位。等级决定上阵人数。近战挡在前排，远程放在后排。', '商店共享卡池。凑齐三名同星同名棋子就会自动升星，最高三星。能立即合成时，备战席已满也能购买。'],
  ['02', '羁绊与装备', '同名棋子只计一次。外交官只在恰好一人或四人时激活，组队羁绊需要选中同名强化并同时上阵两人。双形战士的技能随前两排、后两排站位切换。试验品要站在高亮试验格上才能共享加成。', '点图鉴棋子卡右上角的「＋」可标记招募目标。先点装备，再点棋子穿戴。两件散件自动合成一件成装，每人最多装备三件。点击棋子查看详情，花 2 金卸装，出售时免费返还装备。'],
  ['03', '经营金币', '1-2 至 2-1 的基础收入依次为 2、2、3、4 金，之后为 5 金。每存 10 金多得 1 金利息，最多 5 金。对战获胜再得 1 金，连续胜利或失败达到 3、5、6 场分别额外获得 1、2、3 金。', '刷新一次商店花 2 金。每轮增加 2 点经验，也可以花 4 金买 4 经验，最高 10 级。出售一费棋子和一星棋子全额返还，其他二星、三星棋子分别少返 1 金、3 金。'],
  ['04', '赛程与选择', '开局奇遇影响所有弈师。第一阶段共三轮野怪，之后每阶段第 4 轮选秀后进入第 5 轮，第 7 轮挑战野怪。选秀时低血量玩家优先，装备进背包，满席且不能升星的棋子折成金币。', '点开棋盘两边海克斯柱上的图标可查看双方强化。2-1、3-2、4-2 选择强化，每栏可免费重掷一次。第 2 至 7 阶段挑战野怪后可自选纹章。4-6 选择一名棋子进行异常突变，每次花 1 金刷新。普通对局从 4-6 起有机会刷出六费。'],
  ['05', '自动战斗', '点击顶部的布阵建议可预览并采用站位方案。若上阵人数未满，开战时会从备战席补位。棋子优先攻击附近的敌人，默认每次普攻恢复 10 点法力，法力充满时施放技能。基础暴击率为 25%，暴击伤害为 150%。', '双防可以抵御物理和法术伤害。例如 100 点双防会将伤害减半。来自装备、觉醒和强化的属性可以叠加，同一被动效果只触发一次。'],
  ['06', '胜负与排名', '战斗进入第 30 秒后，伤害逐渐提高，治疗和护盾减弱。45 秒仍未决出胜负算平局。对战落败时，除基础伤害外，敌方每存活一名棋子额外造成 1 点伤害。第 2 至 7 阶段基础伤害依次为 2、5、8、10、12、17 点。平局时双方都可能受到伤害。', '战胜野怪可获得散件，挑战失败则受到当前阶段数加 1 点伤害。野怪战不会中断连胜或连败。生命耗尽就会淘汰，坚持到最后即可夺冠。']
]

function shopTable(stage) {
  const rows = Array.from({length: 9}, (_, i) => i + 2).map(level =>
    `<tr><th scope="row">${level}</th><td>${xpNeed(level) || '满级'}</td>${odds(level, stage)
      .map(rate => `<td>${rate ? rate + '%' : '–'}</td>`).join('')}</tr>`)
  return `<thead><tr><th>等级</th><th>经验</th>
      ${rarity.map((color, i) => `<th style="color:${color}">${i + 1}费</th>`).join('')}
    </tr></thead>
    <tbody>${rows.join('')}</tbody>
    <tfoot><tr><th colspan="2">每种数量</th>${POOL_SIZES.slice(1).map(n => `<td>${n}</td>`).join('')}</tr></tfoot>`
}

function reference(chapter,query) {
  const q=query.toLowerCase()
  const articles=chapters.flatMap(({heading,lines},i)=>{
    if(chapter&&i+1!==chapter)return []
    const selected=new Set()
    lines.forEach((line,j)=>{
      if(!q||line.toLowerCase().includes(q)||heading.includes(q)){
        selected.add(j)
        if(/^((旧 )?\d+　|羁绊 \d+　)/.test(line)){
          for(let k=j+1;k<lines.length&&k<j+4&&!/^(\d+　|羁绊 \d+　|旧 \d+　)/.test(lines[k]);k++)selected.add(k)
        }else if(j>0&&/^((旧 )?\d+　|羁绊 \d+　)/.test(lines[j-1]))selected.add(j-1)
      }
    })
    if(!selected.size)return []
    const body=lines.map((line,j)=>{
      if(!selected.has(j))return ''
      const tag=/^(【|[一二三四五六七八九十]+、)/.test(line)?'h3':/^(\d+　|羁绊 \d+　|旧 \d+　)/.test(line)?'h4':'p'
      return '<'+tag+'>'+escapeHTML(line)+'</'+tag+'>'
    }).join('')
    return ['<article><h2>'+escapeHTML(heading)+'</h2>'+body+'</article>']
  })
  return articles.length?'<div class="reference">'+articles.join('')+'</div>':'<p class="yb-empty">未找到相应条目，可切回玩法速览搜索全部章节。</p>'
}

function howToPlay() {
  return `<div class="chapter-grid">${chapters.map((c,i)=>`<button data-chapter="${i+1}"><b>${c.heading.slice(1,3)}</b>${c.heading.slice(5)}</button>`).join('')}</div><div class="yb-keys">${[['D','刷新'],['F','买经验'],['E','出售悬停棋子'],['右键棋盘','移动小小英雄'],['右键商店','详情'],['空格','开战或暂停'],['Esc','关闭']].map(([key, action]) => `<span><kbd>${key}</kbd>${action}</span>`).join('')}</div>
    <div class="yb-builds">
      ${guide.map(([n, title, a, b]) => `<article><h3><small>${n}</small>${title}</h3><p>${a}</p><p>${b}</p></article>`).join('')}
      <article><h3><small>07</small>商店概率</h3>
        <div class="yb-stages">${[['1-2','开局'],['4-6','4-6 起'],['6-1','6-1 起']].map(([stage, label], i) =>
          `<button data-stage="${stage}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
        <table class="yb-odds" aria-label="等级与费用概率">${shopTable('1-2')}</table>
        <p>六费单独判定，文档未公布的逐轮概率为本作估值。经验为升至下一级所需的总量。卡池中每种棋子都有数量上限，同费棋子按剩余数量抽取。卖出棋子会将其返还卡池。锁定商店可保留未买走的棋子，主动刷新会解锁。</p>
      </article>
      <article><h3><small>08</small>开局奇遇</h3>
        <dl class="yb-encounters">${ENCOUNTERS.map(e => `<div><dt>${e.name}</dt><dd>${e.desc}</dd></div>`).join('')}</dl>
      </article>
    </div>`
}

export function openLibrary(tab = 'heroes', id = null, star = 1) {
  closeLibrary?.()
  let bodies=false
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
        (!cost || unit.cost === cost) && (trait < 0 || TRAITS[trait].members.includes(unit.id)) &&
        findText(query, unit.name, ...unit.aliases, unit.skill, unit.back?.skill, unitNames(unit), ...teamTraits(unit.id).map(t=>t.name)))
      if (!units.some(u => u.id === selected)) selected = units[0]?.id
      html = units.length ? `<div class="yb-cards${bodies?' bodies':''}">${units.map(u => unitCard(u, selected === u.id, bodies)).join('')}</div>`
        : '<div class="yb-empty">没有符合条件的棋子<button data-tab="heroes" class="yb-action">重置筛选</button></div>'
      side.innerHTML = units.length ? unitDetails(HEROES[selected], rank) : ''
    } else if (page === 'traits') {
      const found = TRAITS.filter(t => findText(query,t.name,t.type,t.desc,memberNames(t),t.id===35?'义兄弟':''))
      if (!found.some(t=>t.id===selected)) selected = found[0]?.id
      html = found.length ? `<div class="yb-traits">${found.map(t =>
        `<button data-trait="${t.id}" aria-pressed="${t.id === selected}">${icon(traitIcon, t.id)}
          <span>${t.name}<small>${t.type==='组队'?'2 人 + 强化':t.levels.join(' / ')}</small></span></button>`
      ).join('')}</div>` : '<div class="yb-empty">没有符合条件的羁绊</div>'
      side.innerHTML = found.length ? traitDetails(TRAITS[selected]) : ''
    } else if (page === 'items') {
      html = matrix(selected, query,cost)
      side.innerHTML = itemDetails(ITEMS[selected])
    } else if (page === 'augments' || page === 'mutations') {
      const entries = page === 'augments' ? [...AUGMENTS,...OLD_AUGMENTS] : MUTATIONS
      const filtered = entries.filter(entry => (!cost||(cost===4?!entry.active:entry.active&&entry.tier===cost))&&findText(query,entry.name,entry.category,entry.note,entry.status,entry.desc,String(entry.id+1).padStart(3,'0'),entry.trait!=null ? memberNames(TRAITS[entry.trait]) : ''))
      html = filtered.length ? `<div class="yb-effects">${filtered.map(entry =>
        `<article class="${entry.id === selected ? 'is-active' : ''}"><small class="grade grade${entry.tier||0}">${entry.tier?grades[entry.tier]+' · '+entry.category:'异常突变'}　${entry.status||'№ '+String(entry.id+1).padStart(3,'0')}</small><h4>${entry.tier?augmentBadge(entry):''}${entry.name}</h4>
        ${entry.trait!=null ? `<div class="yb-row">${tag(entry.trait)} ${memberNames(TRAITS[entry.trait])}</div>` : ''}
        ${entry.hero!=null ? `<div class="yb-row"><button data-unit="${entry.hero}" class="yb-tag">${HEROES[entry.hero].name} · 专属强化 ›</button></div>` : ''}
        <p>${entry.desc}</p>${entry.trait!=null?'<small>'+entry.note+'</small>':''}</article>`
      ).join('')}</div>` : '<div class="yb-empty">没有符合条件的效果</div>'
    } else if (page === 'plans') {
      html = planCards(expanded)
    } else {
      html = cost||query?reference(cost,query):howToPlay()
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
    const searchable = ['heroes', 'traits', 'items', 'augments', 'mutations', 'help'].includes(page)
    let filters = searchable
      ? `<input type="search" aria-label="搜索${tabs[page]}" placeholder="${page === 'heroes' ? '棋子 / 别名 / 羁绊 / 技能' : page==='traits'?'羁绊 / 成员 / 效果':page==='help'?'搜索八章资料 / 规则 / 版本':'搜索名称或效果'}" maxlength="36" autocomplete="off">` : ''
    if (page === 'heroes') {
      filters += `<select aria-label="费用" name="cost"><option value="0">全部费用</option>
          ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}">${n} 费</option>`).join('')}</select>
        <select aria-label="羁绊" name="trait"><option value="-1">全部羁绊</option>
          ${TRAITS.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}</select>
        <button class="yb-switch" data-gallery aria-label="切换头像和全身图" aria-pressed="${bodies}">${bodies?'看头像':'全身图'}</button>`
    }
    const options={items:['合成表',...categories],augments:['全部强化','白银','黄金','棱彩','非标准 / 历史'],help:['玩法速览',...chapters.map(c=>c.heading.slice(1,3)+' '+c.heading.split('　')[1].split('、')[0].split('（')[0])]}[page]
    if(options)filters+='<select name="cost" aria-label="分类">'+options.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select>'
    const notes = {
      traits: `${TRAITS.length} 种羁绊 · 同名只计一次`,
      items: '10 种基础装备 · 55 个配方',
      augments: '2-1、3-2、4-2 各选一次',
      mutations: '4-6 · 65 项异常突变',help:'8 章资料 · 可全文检索'
    }
    const note = notes[page] ? `<span>${notes[page]}</span>` : ''
    main.innerHTML = `<div class="yb-column">
        ${back || filters || note ? `<div class="yb-tools">${back}${filters}${note}</div>` : ''}
        <div class="yb-list" tabindex="0"></div></div>
      ${data ? '<aside class="yb-side" tabindex="0" aria-live="polite"></aside>' : ''}`
    list = $('.yb-list')
    side = $('.yb-side')
    if (searchable) $('input').value = query
    if(options)$('[name=cost]').value=cost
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
    if ('gallery' in d){
      bodies=!bodies
      btn.setAttribute('aria-pressed',String(bodies))
      btn.textContent=bodies?'看头像':'全身图'
      updateResults(false,true,true)
      return
    }
    if ('chapter' in d){cost=Number(d.chapter);$('[name=cost]').value=cost;updateResults();return}
    if ('art' in d) {openModel(+d.art,true);return}
    if ('model' in d) { openModel(+d.model);return }
    if ('tab' in d) {
      stack.length = 0
      open(d.tab)
    } else if ('back' in d) {
      const prev = stack.pop()
      open(prev.page, prev.selected, prev)
    } else if ('unit' in d) select('heroes', +d.unit)
    else if ('trait' in d) select('traits', +d.trait)
    else if ('augment' in d) select('augments', +d.augment)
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
