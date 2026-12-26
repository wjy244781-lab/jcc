import { initSeason, beforeFight, afterFight, chooseSeason, autoSeason } from './season.js'
import { HEROES, ITEMS, AUGMENTS, MUTATIONS, TRAITS } from './content.js'
import { fight } from './combat.js'
import { STRATEGIES, arrange, autoSlot, budget, carryPosition, refine, tuneMutation, purchaseScore, spare } from './ai.js'

// All state, including the random cursor and reserved cards, lives in the save.
// No timers or DOM access here: a match can resume even halfway through a replay.
export const ENCOUNTERS = [
  ['金泉初涌', '所有弈师开局额外获得 8 金币。'],
  ['镜月商旅', '每回合获得 1 次免费刷新，可跨回合积累。'],
  ['玉楼藏珍', '所有弈师开局额外获得同一件随机成装。'],
  ['万灯同明', '每回合结算时额外获得 1 金币。'],
  ['玉简藏经', '所有弈师开局额外获得 4 点经验。'],
  ['双影同来', '开局在备战席获得初始棋子的一个分身。'],
  ['潮汐赐福', '击败野怪时额外获得 1 件随机散件。'],
  ['藏风纳财', '每回合的利息上限提高 2 金币。']
].map(([name, desc], id) => ({ id, name, desc }))

export const POOL_SIZES = [0, 30, 24, 18, 12, 9, 9]
const groups = POOL_SIZES.map((_, cost) => HEROES.filter(h => h.cost === cost).map(h => h.id))
const weights = [
  [], [100,0,0,0,0], [100,0,0,0,0], [75,25,0,0,0], [55,30,15,0,0],
  [45,33,20,2,0], [30,40,25,5,0], [19,30,39,11,1],
  [14,21,32,30,3], [9,16,28,37,10], [5,10,20,40,25]
]
export const xpNeed = level => [0,2,2,6,10,20,36,48,64,72][level] ?? 0

export function odds(level, stage = '1-1') {
  const [s, r] = String(stage).split('-').map(Number)
  const legacy = s > 4 || (s === 4 && r > 6)
  const rare = legacy ? (s >= 6 ? 2 : 1) + (level >= 10 ? 2 : 0) : 0
  const out = [...weights[Math.max(1, Math.min(10, level))], rare]
  out[0] -= rare
  return out
}

export function sellValue(u) {
  const cost = HEROES[u.id].cost
  return cost * 3 ** (u.star - 1) - (cost === 1 ? 0 : [0,0,1,3][u.star])
}

export function income(p, nextStreak = p.streak) {
  const base = 5 + p.incomeBonus
  const interest = Math.min(5 + p.interestBonus, Math.floor(p.gold / 10))
  const streak = Math.min(3, Math.floor(Math.abs(nextStreak) / 2))
  return { base, interest, streak, gold: base + interest + streak }
}

function seedValue(seed) {
  if (Number.isInteger(seed)) return (seed >>> 0) || 0x7905acbd
  let n = 2166136261
  for (const c of String(seed)) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  return (n >>> 0) || 1
}

function random(g) {
  let x = g.rng
  x ^= x << 13
  x ^= x >>> 17
  x ^= x << 5
  g.rng = x >>> 0
  return g.rng / 4294967296
}
const number = (g, n) => Math.floor(random(g) * n)
const pick = (g, a) => a[number(g, a.length)]
function shuffle(g, a) {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) {
    const j = number(g, i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
const component = g => number(g, 8)
const fullItem = g => 8 + number(g, 36)
const valid = (a, i) => Number.isInteger(i) && i >= 0 && i < a.length
const alive = g => g.players.filter(p => p.hp > 0)
const field = p => p.board.filter(Boolean)
const at = (p, pos) => Number.isInteger(pos) ? (pos < 28 ? p.board[pos] : p.bench[pos-28]) : null
const put = (p, pos, u) => { if (pos < 28) p.board[pos] = u; else p.bench[pos-28] = u }
const all = p => p.board.concat(p.bench)

function player(id, name) {
  return {
    id, name, level: 3, xp: 0, hp: 100, gold: 10, streak: 0, wins: 0, losses: 0, rank: null,
    board: Array(28).fill(null), bench: Array(9).fill(null), items: [], augments: [],
    shop: Array(5).fill(null), locked: false, freeRolls: 0, capacity: 3,
    incomeBonus: 0, interestBonus: 0, opponents: []
  }
}

function gainXp(p, n) {
  if (p.level >= 10) return
  p.xp += n
  while (p.level < 10 && p.xp >= xpNeed(p.level)) {
    p.xp -= xpNeed(p.level++)
    p.capacity++
  }
  if (p.level === 10) p.xp = 0
}

function buyXp(p) {
  if (p.level >= 10) return '已到满级'
  if (p.gold < 4) return '购买经验需要 4 金币'
  p.gold -= 4
  gainXp(p, 4)
  return null
}

// Cards leave the shared pool as soon as they appear in a shop or draft.
// Refreshing, selling, skipping a draft card and elimination release reservations.
function draw(g, rates) {
  const available = rates.map((rate, i) =>
    rate && groups[i+1].some(id => g.pool[id] > 0) ? rate : 0)
  const total = available.reduce((a,b) => a+b, 0)
  if (!total) return null
  let coin = number(g, total)
  const tier = available.findIndex(rate => (coin -= rate) < 0) + 1
  const group = groups[tier]
  let ticket = number(g, group.reduce((n, id) => n + g.pool[id], 0))
  const id = group.find(id => (ticket -= g.pool[id]) < 0)
  g.pool[id]--
  return id
}

function unreserve(g, p) {
  for (const id of p.shop) if (id != null) g.pool[id]++
  p.shop.fill(null)
}

function refresh(g, p, auto = false) {
  if (!auto) {
    if (p.freeRolls > 0) p.freeRolls--
    else if (p.gold >= 2) p.gold -= 2
    else return '刷新需要 2 金币'
    p.locked = false
  }
  unreserve(g, p)
  const rates = odds(p.level, g.stage)
  for (let i = 0; i < p.shop.length; i++) p.shop[i] = draw(g, rates)
  return null
}

function unit(g, id, star = 1) { return {uid:g.uid++, id, star, items:[], mutation:null} }

export function recipe(a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= 8 || b >= 8) return null
  return ITEMS.find(({parts:[l,r]}) => (l === a && r === b) || (l === b && r === a))?.id ?? null
}

function wear(g, p, u, id) {
  const i = id < 8 ? u.items.findIndex(x => x < 8) : -1
  if (i >= 0) {
    u.items[i] = recipe(u.items[i], id)
    if (p.id === 0) g.achievements.forge++
  } else if (u.items.length < 3) u.items.push(id)
  else return false
  return true
}

function equip(g, p, i, pos) {
  const u = at(p, pos)
  if (!u) return '请选择要装备的棋子'
  if (!valid(p.items, i)) return '背包中没有这件装备'
  if (!wear(g, p, u, p.items[i])) return '这枚棋子的装备栏已满'
  p.items.splice(i, 1)
  return null
}

function unequip(p, pos, i) {
  const u = at(p, pos)
  if (!u || !valid(u.items, i)) return '请选择已穿戴的装备'
  if (p.gold < 2) return '卸下装备需要 2 金币'
  p.gold -= 2
  p.items.push(u.items.splice(i, 1)[0])
  return null
}

function combine(g, p, a, b) {
  if (!valid(p.items, a) || !valid(p.items, b) || a === b) return '请从背包选择两件散件'
  const id = recipe(p.items[a], p.items[b])
  if (id == null) return '仅散件可以合成'
  p.items.splice(Math.max(a,b), 1)
  p.items[Math.min(a,b)] = id
  if (p.id === 0) g.achievements.forge++
  return null
}

function canMerge(p, id) {
  return all(p).filter(u => u?.id === id && u.star === 1).length >= 2
}

function permanentGrowth(p,id) {
  return id===22 ? p.season.tristana : id===10 ? p.season.trundle : null
}

// An incoming card need not occupy a bench cell when it completes a triple.
// Keep the first deployed position and the awakened copy through cascading merges.
function recruit(g, p, id, initialStar = 1) {
  let token = unit(g, id, initialStar)
  let pos = -1
  for (let star = initialStar; star <= 2; star++) {
    const matches = []
    all(p).forEach((u, i) => {
      if (u?.id === id && u.star === star) matches.push(i)
    })
    if (matches.length < 2) break
    const units = [at(p,matches[0]), at(p,matches[1]), token]
    for (const i of matches.slice(0,2)) put(p, i, null)
    pos = pos < 0 ? matches[0] : Math.min(pos, matches[0])
    const gear = units.flatMap(u => u.items)
    token = units.find(u => u.mutation != null) || units[0]
    // 同名弈子合成时合并各自永久攻击力，出售时清除，不能转给新买的同名棋子。
    const growth=permanentGrowth(p,id)
    if (growth) {
      const total=units.reduce((n,u)=>n+(growth[u.uid]||0),0)
      for (const u of units) delete growth[u.uid]
      if (total) growth[token.uid]=total
    }
    token.star++
    if (p.id === 0 && token.star === 3) g.achievements.stars++
    token.items = []
    for (const item of gear) if (!wear(g, p, token, item)) p.items.push(item)
  }
  if (pos < 0) {
    const free = p.bench.indexOf(null)
    if (free < 0) {
      // Overflow from free gifts is paid out at face value.
      g.pool[id] += 3 ** (initialStar-1)
      p.gold += HEROES[id].cost * 3 ** (initialStar-1)
      return
    }
    pos = 28 + free
  }
  put(p, pos, token)
}

function buy(g, p, i) {
  const id = p.shop[i]
  if (!valid(p.shop,i) || id == null) return '这个位置没有棋子'
  if (p.gold < HEROES[id].cost) return '金币不足'
  if (!p.bench.includes(null) && !canMerge(p,id)) return '备战席已满，先出售或上阵棋子'
  p.shop[i] = null
  p.gold -= HEROES[id].cost
  recruit(g, p, id)
  return null
}

function move(p, from, to) {
  const u = at(p, from)
  if (!u) return '请先选中一枚棋子'
  if (!Number.isInteger(to) || to < 0 || to >= 37) return '该位置无法落子'
  const target = at(p,to)
  if (to < 28 && from >= 28 && !target && field(p).length >= p.capacity)
    return '上阵人数已满，可与场上棋子交换'
  put(p,from,target)
  put(p,to,u)
  return null
}

function sell(g, p, pos) {
  const u = at(p, pos)
  if (!u) return '该位置没有棋子'
  g.pool[u.id] += 3 ** (u.star - 1)
  p.gold += sellValue(u)
  const growth=permanentGrowth(p,u.id)
  if (growth) delete growth[u.uid]
  p.items.push(...u.items)
  put(p, pos, null)
  return null
}

function deploy(p) {
  let count = field(p).length
  const waiting = p.bench.filter(Boolean).sort((u,v) =>
    v.star - u.star || HEROES[v.id].cost - HEROES[u.id].cost)
  for (const u of waiting) {
    if (count >= p.capacity) break
    p.bench[p.bench.indexOf(u)] = null
    p.board[autoSlot(p,u)] = u
    count++
  }
}

// 赠送弈子同样消耗共享库存，无法发放时折为等价金币。
function gift(g,p,id,star=1) {
  const copies = 3 ** (star-1)
  if (g.pool[id] < copies) {
    p.gold += HEROES[id].cost * copies
    return
  }
  g.pool[id] -= copies
  recruit(g,p,id,star)
}

function applyAugment(g, p, id) {
  const {effect, value} = AUGMENTS[id]
  p.augments.push(id)
  switch (effect) {
    case 'hero': {
      const hero = AUGMENTS[id].hero
      ;(p.season.heroAugments ??= []).push(hero)
      gift(g,p,hero)
      if (hero === 30) gift(g,p,hero)
      break
    }
    case 'team': {
      const {trait} = AUGMENTS[id]
      const [first,second] = TRAITS[trait].members
      gift(g,p,first,[31,35].includes(trait) ? 2 : 1)
      gift(g,p,second)
      if (trait === 30) p.items.push(45)
      if (trait === 35) p.items.push(44)
      break
    }
    case 'gold': p.gold += value; break
    case 'xp': {
      const level = p.level
      if (level === 10) p.gold += value
      else gainXp(p, value)
      break
    }
    case 'income': p.incomeBonus += value; break
    case 'interest': p.interestBonus += value; break
    case 'capacity': p.capacity += value; break
    case 'roll': p.freeRolls += value; break
    case 'heal': p.hp = Math.min(100, p.hp + value); break
    case 'item':
    case 'component':
      for (let i = 0; i < value; i++)
        p.items.push(effect === 'item' ? fullItem(g) : component(g))
      break
    case 'randomUnit':
      for (let i = 0; i < value; i++) {
        const card = draw(g, odds(p.level, g.stage))
        if (card != null) recruit(g, p, card)
      }
      break
  }
}

function eligible(g,p) {
  return AUGMENTS.filter(a => !p.augments.includes(a.id) &&
    (a.trait == null || g.tier >= (TRAITS[a.trait].members.some(i=>HEROES[i].cost===5) ? 4 : 3)))
}

function augments(g, p) {
  // 每轮留一个赛季选项，优先推荐已有成员能激活的符文。
  const offers = shuffle(g, eligible(g,p))
  const featured = offers.filter(a => g.tier < 3 ? a.effect==='hero' : a.effect==='team')
  const owned = new Set(all(p).map(u=>u?.id))
  const choice = featured.find(a=>a.hero!=null ? owned.has(a.hero) :
    TRAITS[a.trait].members.some(id=>owned.has(id))) ?? featured[0]
  return shuffle(g,[choice,...offers.filter(a=>a!==choice)].filter(Boolean).slice(0,3)).map(a=>a.id)
}

function replaceAugment(g, p, options, skipped, i) {
  const next = eligible(g,p).map(a => a.id).filter(id =>
    !options.includes(id) && !p.augments.includes(id) && !skipped.includes(id))
  if (!next.length) return false
  skipped.push(options[i])
  options[i] = pick(g,next)
  return true
}

function pickBotAugment(g, p) {
  const choices = augments(g,p)
  const score = id => {
    const {effect} = AUGMENTS[id]
    const weight = {
      heal: p.hp <= 55 ? 4 : p.hp >= 90 ? 0 : 1,
      interest: p.gold >= 40 ? 3 : 1,
      income: g.tier < 4 ? 4 : 1,
      xp: STRATEGIES[p.plan].pace > 0 ? 4 : 2,
      roll: STRATEGIES[p.plan].carry <= 3 ? 4 : 2,
      capacity: 5,
      team: 5 + (effect==='team' && TRAITS[AUGMENTS[id].trait].members.some(i=>all(p).some(u=>u?.id===i)) ? 2 : 0),
      hero: all(p).some(u=>u?.id===AUGMENTS[id].hero) ? 6 : 3,
      randomUnit: g.tier < 3 ? 2 : 1
    }
    return (weight[effect] ?? 3) + random(g)
  }
  // Hard rivals can spend the same single free reroll per column as the player.
  const strategicValue = id => {
    const perk = AUGMENTS[id]
    if (perk.effect === 'income' && g.tier < 4) return 6
    if (perk.effect === 'capacity') return 7
    if (perk.effect === 'heal' && p.hp < 35) return 5
    if (perk.effect !== 'combat') return score(id)
    const {passive,stats} = perk
    if (stats.armor || stats.vamp || stats.speed || stats.manaHit || stats.hp) return 6
    if (['burn','solo','comeback','sorrow','last','veil','rage'].includes(passive)) return 6
    return 4
  }
  if (g.difficulty === 'hard') {
    const skipped = []
    choices.forEach((id,i) => {
      if (strategicValue(id) < 5) replaceAugment(g,p,choices,skipped,i)
    })
  }
  const scores = choices.map(g.difficulty === 'hard' ? strategicValue : score)
  applyAugment(g, p, choices[scores.indexOf(Math.max(...scores))])
}

function takeDraft(g, p, offers, i) {
  const [{id,item}] = offers.splice(i,1)
  recruit(g, p, id)
  p.items.push(item)
}

function botDraft(g, p, offers) {
  const scores = offers.map(o => HEROES[o.id].cost + purchaseScore(p, o.id) / 6 + random(g))
  takeDraft(g, p, offers, scores.indexOf(Math.max(...scores)))
}

function finishDraft(g, offers, waiting) {
  for (const id of waiting) botDraft(g, g.players[id], offers)
  for (const {id} of offers) g.pool[id]++
}

function draft(g) {
  const queue = shuffle(g,alive(g)).sort((a,b) => a.hp - b.hp)
  const offers = []
  const costs = [
    [0,90,10,0,0,0], [0,20,75,5,0,0], [0,0,50,45,5,0], [0,0,0,65,33,2]
  ][Math.min(g.tier-2,3)]
  const components = shuffle(g,[0,1,2,3,4,5,6,7])
  for (let i = 0; i <= queue.length; i++) {
    const id = draw(g,costs) ?? draw(g, [1,1,1,1,1,0])
    if (id == null) break
    offers.push({ id, item:g.tier >= 5 ? fullItem(g) : components[i] ?? component(g) })
  }
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    if (p.id === 0) {
      return {type:'draft', options:offers, rerolled:[], waiting:queue.slice(i+1).map(b => b.id)}
    }
    botDraft(g,p,offers)
  }
  finishDraft(g,offers,[])
  return null
}

function choose(g, i, pos) {
  const p = g.players[0], c = g.choice
  if (!valid(c.options, i)) return '请选择有效选项'
  if (c.type === 'mutation') {
    const u = at(p,pos)
    if (!u) return '请指定一枚觉醒棋子'
    u.mutation = c.options[i]
  } else if (c.type === 'augment') {
    applyAugment(g,p,c.options[i])
  } else {
    takeDraft(g, p, c.options, i)
    finishDraft(g, c.options, c.waiting)
    prepareBots(g)
    updateOpponent(g)
  }
  g.choice = null
  g.phase = 'prep'
  return null
}

function rerollChoice(g,i) {
  const p = g.players[0], c = g.choice
  if (c.type === 'draft') return '选秀不能重掷'
  if (c.type === 'mutation') {
    if (p.gold < 1) return '重掷需要 1 金币'
    p.gold--
    c.options = shuffle(g, MUTATIONS.map(m => m.id).filter(id => !c.options.includes(id))).slice(0,3)
    return null
  }
  if (!valid(c.options,i)) return '请选择要重掷的强化'
  if (c.rerolled[i]) return '此栏的重掷机会已用完'
  if (!replaceAugment(g,p,c.options,c.skipped,i)) return '没有其他强化'
  c.rerolled[i] = true
  return null
}

function prepareBot(g, p) {
  autoSeason(p)
  const plan = budget(g,p)
  const needed = () => Math.max(0, xpNeed(p.level) - p.xp)
  const shouldLevel = () => {
    const expense = Math.ceil(needed()/4) * 4
    if (p.level >= 10 || p.gold < expense) return false
    if (p.level < plan.target) return p.gold >= expense + Math.floor(plan.reserve / 3)
    return g.difficulty !== 'easy' && !plan.reroll && p.level <= plan.target && p.gold >= 50 + expense
  }
  while (shouldLevel()) {
    const toNext = Math.ceil(needed()/4)
    for (let i = 0; i < toNext; i++) buyXp(p)
  }

  arrange(p)
  let purchases = 0
  for (let rolls = 0; ; rolls++) {
    for (let j = 0; j < 5; j++) {
      const filling = field(p).length < p.capacity
      if (!filling && g.difficulty === 'easy' && purchases >= 2) break
      let best = -1, highest = -Infinity
      p.shop.forEach((id, i) => {
        if (id == null || HEROES[id].cost > p.gold) return
        const score = purchaseScore(p,id)
        if (score > highest) { best = i; highest = score }
      })
      if (best < 0 || highest <= (g.difficulty === 'easy' ? 3 : 1)) break
      const id = p.shop[best]
      if (!filling && p.gold < plan.reserve && highest < 18) break
      if (!p.bench.includes(null) && !canMerge(p,id)) {
        const excess = spare(p)
        if (excess < 0 || highest < 6) break
        sell(g,p,28+excess)
      }
      if (buy(g,p,best)) break
      purchases++
      arrange(p)
    }
    // Do not burn through savings for one-cost pairs on the way to level nine.
    if (g.difficulty === 'easy' && purchases >= 2) break
    const stopAt = plan.reroll || p.hp < 35 || p.level >= plan.target || g.tier >= 6
      ? plan.reserve : 50
    if (rolls >= plan.maxRolls || (!p.freeRolls && (p.gold < stopAt + 6 || g.tier === 2 && !plan.reroll))) break
    if (refresh(g,p)) break
  }
  // Sell weak bench singles once they would block future upgrades.
  while (p.bench.filter(Boolean).length > 6) {
    const excess = spare(p)
    if (excess < 0) break
    sell(g,p,28+excess)
  }
  if (g.difficulty === 'hard') refine(p)
  beforeFight(p,g.round)
  while (p.items.length && (g.difficulty !== 'easy' || g.round % 3 === 0)) {
    const id = p.items[0]
    const parts = id < 8 ? [id] : ITEMS[id].parts
    const front = parts.some(part => [4,5].includes(part))
    const partial = id < 8 ? p.board.findIndex(u => u?.items.some(x => x < 8)) : -1
    let pos = partial >= 0 ? partial : carryPosition(p,front)
    const mark=ITEMS[id].emblem
    if (mark!=null) {
      const better=p.board.findIndex(u=>u && u.items.length<3 && !HEROES[u.id].traits.includes(mark)
        && !u.items.includes(id))
      if (better>=0) pos=better
    }
    if (pos < 0 || equip(g,p,0,pos)) break
  }
  // The human slot has already chosen its single mutation via the command API,
  // including when the simulation script delegates its shopping to this bot.
  if (g.stage === '4-6' && p.id !== 0) {
    if (g.difficulty === 'hard') return tuneMutation(p, shuffle(g, MUTATIONS.map(m => m.id)).slice(0,3))
    const target = field(p).sort((a,b) =>
      b.star * 3 + HEROES[b.id].cost + b.items.length - (a.star * 3 + HEROES[a.id].cost + a.items.length))[0]
    if (target) target.mutation = pick(g, MUTATIONS).id
  }
}

function prepareBots(g) {
  for (const p of shuffle(g, alive(g))) if (p.id !== 0) prepareBot(g,p)
}

export { prepareBot as prepareBotForSimulation }

function monsters(g) {
  const wave = g.tier === 1 ? g.turn : g.tier + 2
  const name = ['','山门试剑','竹林双影','雾谷三灵','玄石卫队','灵兽巡游','月宫幻阵','雷霆将军','九重天关']
  const mob = player(-1, name[wave] || '云海之巅')
  initSeason(mob,()=>0)
  mob.level = mob.capacity = Math.min(10,wave)
  mob.gold = 0
  mob.power = [0,.58,.72,.78,.87,.82,.93,1,1.1][wave] ?? 1.2
  const cost = Math.min(5,Math.max(1, wave - 2))
  const roster = shuffle(g,groups[cost])
  for (let i = 0; i < mob.level; i++) {
    const star = wave < 5 ? 1 : wave >= 8 && !i ? 3 : 2
    const u = unit(g, roster[i % roster.length],star)
    mob.board[autoSlot(mob,u)] = u
  }
  return mob
}

// Sample pairings and choose the one with the least recent repeats. An odd
// player fights a mirrored team. Only the unpaired player takes that result.
function pairings(g) {
  const ids = alive(g).map(p => p.id)
  if (g.pve) return ids.map(a => ({a,b:-1,ghost:false}))
  const penalty = (a,b) => {
    const i = g.players[a].opponents.indexOf(b)
    return i < 0 ? 0 : [16,4,1][i]
  }
  let best, minimum = Infinity
  for (let attempt = 0; attempt < 32; attempt++) {
    const order = shuffle(g,ids), pairs = []
    let sum = 0
    while (order.length) {
      let a = order.pop(), b = order.pop()
      const ghost = b == null
      if (ghost) b = pick(g,ids.filter(id => id !== a))
      else if (b === 0) [a,b] = [b,a]
      pairs.push({a,b,ghost})
      sum += penalty(a,b) + (ghost ? 0 : penalty(b,a))
    }
    if (sum < minimum) { best = pairs; minimum = sum }
    if (minimum === 0) break
  }
  return best
}

function updateOpponent(g) {
  g.opponent = g.pairs.find(pair => pair.a === 0)?.b ?? -1
  g.enemy = g.pve ? monsters(g) : g.players[g.opponent] ?? null
}

function startRound(g) {
  g.round++
  g.tier = g.round <= 3 ? 1 : 2 + Math.floor((g.round - 4)/7)
  g.turn = g.tier === 1 ? g.round : 1 + ((g.round - 4)%7)
  g.stage = g.tier + '-' + g.turn
  g.pve = g.tier === 1 || g.turn === 7
  g.phase = 'prep'
  g.pairs = pairings(g)
  g.battle = null
  const human = g.players[0].hp > 0
  for (const p of shuffle(g,alive(g))) {
    if (g.encounter.id === 1) p.freeRolls++
    if (!p.locked) refresh(g,p,true)
  }

  if (['2-1','3-2','4-2'].includes(g.stage)) {
    for (const p of alive(g)) if (p.id !== 0) pickBotAugment(g,p)
    if (human) g.choice = {type:'augment', options:augments(g,g.players[0]), skipped:[], rerolled:[false,false,false]}
  } else if (g.stage === '4-6' && human) {
    const p = g.players[0]
    if (!all(p).some(Boolean)) {
      const id = draw(g,odds(1))
      if (id != null) p.board[3] = unit(g,id)
    }
    g.choice = {type:'mutation',options:shuffle(g,MUTATIONS.map(m => m.id)).slice(0,3),rerolled:[]}
  } else if (g.turn === 4) g.choice = draft(g)

  if (g.choice) g.phase = 'choice'
  if (g.choice?.type !== 'draft') prepareBots(g)
  updateOpponent(g)
}

export function createMatch(seed = Date.now(), difficulty = 'normal', name = '弈师') {
  const g = {
    seasonId:'s13-13.8', seed, rng:seedValue(seed), uid:1, difficulty:['easy','normal','hard'].includes(difficulty) ? difficulty : 'normal',
    players:[], round:0, choice:null, battle:null, lastBattle:null, history:[], placement:null,
    achievements:{stars:0, destiny:0, forge:0},
    ranking:[0,1,2,3,4,5,6,7], pool:HEROES.map(h => POOL_SIZES[h.cost])
  }
  // Decorrelate the first choice when testing consecutive integer seeds.
  random(g); random(g)
  g.encounter = {...pick(g,ENCOUNTERS)}
  const starterItem = fullItem(g)
  const plans = shuffle(g,STRATEGIES.map((_,i) => i))
  for (let i = 0; i < 8; i++) {
    const plan = plans[i-1]
    const p = player(i, i ? STRATEGIES[plan].name : name)
    initSeason(p,()=>random(g))
    if (i) p.season.sponsors = g.players[0].season.sponsors.slice()
    const id = draw(g, odds(1))
    if (i) {
      p.plan = plan
      p.style = STRATEGIES[plan].style
      p.favored = HEROES[id].traits[0]
    }
    const u = unit(g,id)
    p.board[autoSlot(p,u)] = u
    p.items.push(component(g))
    switch (g.encounter.id) {
      case 0: p.gold += 8; break
      case 2: p.items.push(starterItem); break
      case 3: p.incomeBonus++; break
      case 4: gainXp(p,4); break
      case 5: g.pool[id]--; recruit(g,p,id); break
      case 7: p.interestBonus += 2; break
    }
    g.players.push(p)
  }
  startRound(g)
  return g
}

function damage(g, win, drawGame, enemies) {
  if (win) return 0
  if (g.pve) return g.tier + 1
  const base = [0,0,1,3,5,8,11,15][g.tier] ?? 20 + (g.tier - 8) * 5
  return base + (drawGame ? 1 : enemies)
}

function outcome(g, p, opponent, won, loss) {
  const streak = g.pve ? p.streak : won ? Math.max(1, p.streak+1) : Math.min(-1, p.streak-1)
  const win = !g.pve && won ? 1 : 0
  const rewards = {...income(p, streak), win, items:[], xp:p.level < 10 ? 2 : 0}
  rewards.gold += win
  if (g.pve && won) {
    rewards.items.push(component(g))
    if (g.encounter.id === 6) rewards.items.push(component(g))
  }
  return {won, opponent, loss, streak, rewards}
}

function resolve(g) {
  if (g.players[0].hp > 0) {
    deploy(g.players[0])
    if (field(g.players[0]).some(u => HEROES[u.id].cost === 6)) g.achievements.destiny = 1
  }
  for (const p of alive(g)) {
    autoSeason(p)
    beforeFight(p,g.round)
  }
  const outcomes = Array(8).fill(null), results = []
  let replay = null
  for (const {a,b,ghost} of g.pairs) {
    const left = g.players[a], right = g.pve ? g.enemy : g.players[b]
    const report = fight(left, right, number(g, 0x100000000), a === 0)
    const {winner,survivors} = report
    const damageA = damage(g, winner === 0, winner === -1, survivors[1])
    const damageB = ghost || g.pve ? 0 : damage(g, winner === 1, winner === -1, survivors[0])
    outcomes[a] = outcome(g, left, b, winner === 0, damageA)
    outcomes[a].season = report.season[0]
    if (!ghost && !g.pve) {
      outcomes[b] = outcome(g, right, a, winner === 1, damageB)
      outcomes[b].season = report.season[1]
    }
    results.push({a,b,winner,damageA,damageB,ghost})
    if (a === 0) replay = {
      ...report, damage:damageA, dealt:damageB, ghost,
      rewards:outcomes[a].rewards, stage:g.stage, opponent:b, name:right.name, pve:g.pve
    }
  }
  g.phase = 'battle'
  g.battle = {...replay, results, outcomes}
}

function settle(g) {
  const active = alive(g)
  const lastHealth = g.players.map(p => p.hp)
  for (const p of active) {
    const {won, opponent, loss, streak, rewards} = g.battle.outcomes[p.id]
    p.hp -= loss
    p.streak = streak
    if (!g.pve) {
      if (won) p.wins++
      else p.losses++
      p.opponents = [opponent, ...p.opponents.slice(0,2)]
    }
    p.gold += rewards.gold
    gainXp(p,rewards.xp)
    p.items.push(...rewards.items)
    const result = g.battle.outcomes[p.id].season
    for (const id of afterFight(p,result,0,opponent,g.pve,g.stage)) gift(g,p,id)
  }

  // Rank simultaneous knockouts by overkill, previous health and then wins.
  // Recycle cards, but retain the final board on the scoreboard.
  active.sort((a,b) => a.hp - b.hp || lastHealth[a.id] - lastHealth[b.id] || a.wins - b.wins || b.id - a.id)
  let rank = active.length
  for (const p of active) {
    if (p.hp > 0) break
    p.rank = rank--
    p.hp = 0
    p.exitStage = g.stage
    unreserve(g,p)
    for (const u of all(p)) if (u) g.pool[u.id] += 3 ** (u.star - 1)
  }
  if (rank === 1) active.at(-1).rank = 1
  g.ranking = g.players.slice().sort((a,b) =>
    b.hp - a.hp || (a.rank || 0) - (b.rank || 0) || b.wins - a.wins || a.id - b.id
  ).map(p => p.id)
  return rank <= 1
}

function advance(g) {
  let complete = settle(g)
  const {frames, outcomes, ...report} = g.battle
  g.battle = null
  g.lastBattle = report
  const {stage, opponent, name, winner, damage, dealt, pve} = report
  g.history.push({round:g.round, stage, opponent, name, winner, damage, dealt, pve, hp:g.players[0].hp})
  if (!complete && g.players[0].hp > 0) {
    startRound(g)
    return
  }
  // Simulate the remaining lobby without frames to produce an actual podium,
  // while keeping the player's last round, opponent and history on the end screen.
  const snapshot = {stage, opponent, pve, round:g.round, tier:g.tier, turn:g.turn, pairs:g.pairs, enemy:g.enemy}
  while (!complete) {
    startRound(g)
    resolve(g)
    complete = settle(g)
  }
  g.finalStage = g.stage
  Object.assign(g,snapshot)
  g.phase = 'end'
  g.battle = null
  g.placement = g.players[0].rank
}

// Public command boundary. Commands return null on success; rejected commands
// return a displayable reason, without spending currency or advancing the RNG.
export function act(g, type, a, b) {
  const p = g.players[0]
  if (g.phase === 'end') return '本局已结束'
  if (g.phase === 'choice') {
    if (type === 'choose') return choose(g,a,b)
    if (type === 'rerollChoice') return rerollChoice(g,a)
    return '请先完成本回合的选择'
  }
  if (g.phase === 'battle') {
    if (type !== 'next') return '请等待本轮战斗结束'
    advance(g)
    return null
  }
  function changed(error) {
    if (error==null) beforeFight(p,g.round)
    return error
  }
  switch (type) {
    case 'forgeCell': {
      const jayce=p.board[a]
      if (!valid(p.board,a) || jayce?.id!==52) return '请先上阵杰斯'
      if (b===-1) delete jayce.forgeCell
      else {
        if (!valid(p.board,b) || p.board[b]) return '请选择己方空格'
        if (p.board.some(u=>u!==jayce && u?.forgeCell===b)) return '该格已预留给另一座锻炉'
        jayce.forgeCell=b
      }
      return null
    }
    case 'season': return chooseSeason(p,a) ? null : '请选择有效选项并检查金币余额'
    case 'buy': return changed(buy(g,p,a))
    case 'move': return changed(move(p,a,b))
    case 'sell': return sell(g,p,a)
    case 'equip': return changed(equip(g,p,a,b))
    case 'unequip': return unequip(p,a,b)
    case 'combine': return combine(g,p,a,b)
    case 'roll': return refresh(g,p)
    case 'xp': return buyXp(p)
    case 'lock': p.locked = !p.locked; return null
    case 'start': resolve(g); return null
    default: return '当前无法执行此操作'
  }
}
