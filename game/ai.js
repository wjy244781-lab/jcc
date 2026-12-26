// Bots see the same shop and pay the same prices as the human player.
// Each plan has an economy target, a preferred carry cost and a formation.
import { canMutate } from './mutations.js'
import { HEROES, TRAITS, AUGMENTS, ITEMS, synergies } from './content.js'

export const STRATEGIES = [
  { name: '听雨客', carry: 1, pace: -1, bank:  0, side: 1, style: '低费追星' },
  { name: '不系舟', carry: 5, pace:  1, bank:  8, side: 0, style: '速升九级' },
  { name: '松风酿雪', carry: 2, pace: 0, bank: -8, side: 1, style: '连胜压制' },
  { name: '折梅仙', carry: 3, pace: -1, bank:  6, side: 0, style: '稳健存息' },
  { name: '涧中鹿', carry: 4, pace:  0, bank:  2, side: 1, style: '后排主核' },
  { name: '云栖子', carry: 3, pace:  0, bank: -6, side: 0, style: '前阵强攻' },
  { name: '月下行舟', carry: 4, pace: 1, bank: -3, side: 1, style: '灵活转型' }
]

const degree = {easy: -1, normal: 0, hard: 1}

// Reference numbers in chapter 04. Avoid locking the shop, emptying an
// established board or taking a long quest just before elimination.
const slowStart = new Set([4,43,49,60,161,175,178,188,216,288])
const compound = new Set([15,18,38,40,47,51,58,65,66,74,75,77,78,143,152,167,181,214,
  232,233,234,246,247,249,250,251,254,258,259,275,287,292,297,302,306])
const recovery = new Set([11,20,50,67,79,140,150,173,182,187,193,206,218,248,255,264,
  265,266,274,277,281,282,284,299,301])
export function augmentScore(p,perk,stage) {
  const {no,hero,trait,name,category}=perk
  const units=p.board.concat(p.bench).filter(Boolean)
  if(slowStart.has(no))return stage>=3?0:2
  if(hero!=null)return units.some(u=>u.id===hero)?8:4
  if(trait!=null)return 5+2*TRAITS[trait].members.filter(id=>units.some(u=>u.id===id)).length
  if(compound.has(no))return stage===2?8:stage===3&&p.hp>=50?6:3
  if(recovery.has(no))return p.hp<50?9:7
  const emblem=TRAITS.find(t=>name===t.name+'之徽'||name===t.name+'之冕')
  if(emblem) {
    const n=new Set(units.filter(u=>HEROES[u.id].traits.includes(emblem.id)).map(u=>u.id)).size
    return n===0?3:emblem.levels.includes(n+1)?8:6
  }
  if(category==='刷新')return STRATEGIES[p.plan].carry<=3?6:4
  if(category==='经验')return STRATEGIES[p.plan].pace>0?7:4
  if(category==='战力'||category==='装备')return stage>=4?6:5
  return 4
}
export function budget(g, p) {
  const plan = STRATEGIES[p.plan]
  const level = degree[g.difficulty]
  if(level===1){
    // Preserve early interest, roll on the carrier's peak shop level and
    // spend down as soon as the next two likely losses could end the game.
    const danger=p.hp<=Math.max(20,6*g.tier)
    const target=[4,7,12,17,23,31,36].filter(turn=>g.round+plan.pace>=turn).length+3
    const pairs=p.board.some(u=>u&&u.star===2&&copies(p,u.id)>=5&&HEROES[u.id].cost<=3)
    const reroll=pairs && g.tier<5 && p.level>=5 && p.level<=7
    const reserve=danger?0:g.tier>=6?4:g.tier===5?21:g.tier===4?38:g.tier===3?46:g.tier===2?16:1
    return {target:reroll?p.level:target,reserve,maxRolls:g.tier===1?0:danger?24:8,reroll}
  }
  const r = g.round + plan.pace * 2 + (level === -1 ? -4 : level * 2)
  const target = [4,7,11,16,22,28,33].filter(turn => r >= turn).length + 3
  const bank = [0, 1, 12, 32, 36, 22, 8][g.tier] || 0
  const reserve = p.hp <= 18 || g.tier >= 7 ? 0
    : Math.min(50, Math.max(0, bank + plan.bank)) * (p.hp < 38 ? .4 : 1)
  return {
    target,
    reserve: Math.floor(reserve),
    maxRolls: g.tier === 1 ? 0 : level < 0 ? Number(g.round % 2 === 0) : p.hp < 38 ? 18 : g.tier + 1 + level * 2,
    // Reroll strategies keep a level at which their carry can still be drawn.
    reroll: (plan.carry <= 3 && p.level === 4 + plan.carry && g.tier < 5)
  }
}

function copies(p, id) {
  return p.board.concat(p.bench).reduce((sum, u) =>
    sum + (u?.id === id ? 3 ** (u.star - 1) : 0), 0)
}

function base(p, u) {
  const plan = STRATEGIES[p.plan], h = HEROES[u.id]
  return h.cost * 3 + [0,0,10,29,70][u.star] + u.items.length * 2 + (u.mutation != null ? 7 : 0)
    + (h.traits.includes(p.favored) ? 3 : 0) + (plan.carry === h.cost ? 2 : 0) + (p.targets?.includes(u.id) ? 4 : 0)
    + (p.augments?.some(i=>AUGMENTS[i].hero===u.id) ? 11 : 0)
    + (p.augments?.some(i=>TRAITS[AUGMENTS[i].trait]?.members.includes(u.id)) ? 7 : 0)
    + Number((p.plan === 4 && h.range >= 3) || (p.plan === 5 && h.range === 1))
}

// Count a name once for traits, even when a temporary duplicate is fighting.
function team(units) {
  const names = new Set(), counts = Array(TRAITS.length).fill(0)
  for (const u of units) {
    if (!u) continue
    if (!names.has(u.id)) for (const t of HEROES[u.id].traits) counts[t]++
    names.add(u.id)
  }
  const extra = new Set()
  for (const u of units) if (u) for (const item of u.items) {
    const t=ITEMS[item].emblem
    if (t==null || HEROES[u.id].traits.includes(t)) continue
    const key=u.id*TRAITS.length+t
    if (!extra.has(key)) counts[t]++
    extra.add(key)
  }
  return { names, counts }
}

function linkBonus(t, id) {
  if (t.names.has(id)) return -5
  let bonus = 0
  for (const trait of HEROES[id].traits) {
    const n = t.counts[trait]
    const rank = TRAITS[trait].levels.indexOf(n + 1)
    if (trait===11 && n===1) bonus-=4
    else if (trait===11 && n===3) bonus+=18
    else if (rank >= 0) bonus += 4 + rank * 3
    else if (n > 0 && n < TRAITS[trait].levels.at(-1)) bonus += 1.5
  }
  return bonus
}

export function purchaseScore(p, id) {
  const n = copies(p, id)
  if (n >= 9) return -Infinity
  const h = HEROES[id]
  const field = p.board.filter(Boolean)
  const value = base(p, { id, star: 1, items: [] })
  const synergy = linkBonus(team(field), id)
  if (n % 3 === 2) return 65 + n + value
  if (n > 0) {
    const onField = field.some(u => u.id === id)
    const carry = h.cost === STRATEGIES[p.plan].carry || h.traits.includes(p.favored)
    if (n >= 3 && !carry && n < 5) return -3
    return value + (onField ? 10 : -3) + (carry ? 4 : 0) + n
  }
  if (field.length < p.capacity) return 35 + value + synergy
  const weakest = Math.min(...field.map(u => base(p, u)))
  // Preserve an extra copy of promising carries and units that unlock a trait tier.
  return value + synergy - weakest + (h.cost >= 4 ? 6 : 3)
}

export function spare(p) {
  let i = -1, min = Infinity
  p.bench.forEach((u, index) => {
    if (!u || u.mutation != null) return
    const n = copies(p, u.id)
    const score = base(p, u) + (p.board.some(v => v?.id === u.id) ? 10 : 0) + n * 2
    if (score < min) { i = index; min = score }
  })
  return i
}

export function autoSlot(p, u) {
  const hero=HEROES[u.id]
  const back = hero.back && (p.plan===4 || p.board.filter(x=>x&&HEROES[x.id].range<=2).length>=2)
  const snipe = u.id===24 && p.augments?.some(id=>AUGMENTS[id].hero===24)
  const range = snipe ? 4 : back ? hero.back.range : hero.range
  const rows = range === 1 ? [0,1,2,3] : range === 2 ? [1,0,2,3] : [3,2,1,0]
  const cols = range <= 2 ? [3,1,5,2,4,0,6] : [1,5,0,6,3,2,4]
  const flip = STRATEGIES[p.plan]?.side
  if (hero.traits.includes(10) || u.items.some(id=>ITEMS[id].emblem===10)) {
    for (const pos of range<=2 ? [3] : [22,26]) if (!p.board[pos]) return pos
  }
  for (const r of rows) for (const c of cols) {
    const pos = r * 7 + (flip ? 6 - c : c)
    if (p.board[pos] === null) return pos
  }
  return -1
}

export function arrange(p) {
  // A champion returning from 进入未知 may be on the bench even if it
  // fought before. Only participating units already on the field are fixed.
  const left=p.board.filter(u=>u&&!u.participated).concat(p.bench.filter(Boolean))
  p.board=p.board.map(u=>u?.participated?u:null)
  for (let i=p.board.filter(Boolean).length;i<p.capacity && left.length;i++) {
    const t = team(p.board)
    let best = 0, high = -Infinity
    left.forEach((u, j) => {
      const score = base(p, u) + linkBonus(t, u.id)
      if (score > high) { best = j; high = score }
    })
    const u = left.splice(best, 1)[0]
    p.board[autoSlot(p, u)] = u
  }
  p.bench.fill(null)
  left.forEach((u, i) => { p.bench[i] = u })
}

export function carryPosition(p, preferFront = false) {
  let best = -1, high = -Infinity
  p.board.forEach((u, i) => {
    if (!u || u.items.length >= 3) return
    const front = HEROES[u.id].back ? i<14 : HEROES[u.id].range<=1
    const score = base(p, u) + (front === preferFront ? 6 : 0)
    if (score > high) { best = i; high = score }
  })
  return best
}

export function gearFit(u,gear,pos) {
  const h=HEROES[u.id],form=h.back&&pos>=14?h.back:h
  const tank=form.range<=1, ad=form.desc.includes('% AD')||h.traits.includes(19)
  const s=gear.stats||{}
  const defense=(s.hp||0)/40+(s.armor||0)/4+(s.resist||0)/4
  const offense=(s.bonusAd||0)/5+(s.speed||0)/5+(s.crit||0)/8
  const magic=(s.ap||0)/5+(s.start||0)/5+(s.manaHit||0)
  return (tank?defense:0)+(ad?offense:magic)+(tank?0:2)
    +u.star*3+h.cost+(u.mutation!=null?4:0)
}

// A small local search for hard opponents. Consider how the *whole* board
// changes if one reserve replaces a deployed unit, including lost thresholds.
function composition(p, units) {
  const t = team(units)
  const front = units.filter(u => HEROES[u.id].range <= 2).length
  const missing = Math.max(0, Math.ceil(units.length * .35) - front)
    + Math.max(0, Math.ceil(units.length * .3) - (units.length - front))
  let score = 5 * (t.names.size - units.length) - 8 * missing
  for (const u of units) score += base(p,u) + (u.star - 1) * HEROES[u.id].cost
  synergies({board:units,augments:p.augments}).forEach(({id:i,count:n,level:rank}) => {
    const affectsEveryone = [1,3,11,12,14,21,22].includes(i) || i>=29
    score += rank * (affectsEveryone ? 8 : 2 + n)
  })
  return score
}

export function refine(p) {
  const field = p.board.filter(Boolean)
  let best = composition(p,field)
  for (let pass = 0; pass < 3; pass++) {
    let a = -1, b = -1
    for (let i = 0; i < field.length; i++) {
      const old = field[i]
      if (old.participated) continue
      p.bench.forEach((unit, j) => {
        if (!unit) return
        field[i] = unit
        const value = composition(p,field)
        if (value > best) { a = i; b = j; best = value }
      })
      field[i] = old
    }
    if (a < 0) break
    ;[field[a],p.bench[b]] = [p.bench[b],field[a]]
  }
  p.board.fill(null)
  for (const u of field) p.board[autoSlot(p,u)] = u
}

export function tuneMutation(p,id) {
  let high=-Infinity,target=null,preferred=false
  const units=p.board.concat(p.bench)
  for (const [i,u] of units.entries()) {
    if(!canMutate(u,id)||id===63&&i>=28)continue
    const h=HEROES[u.id],form=h.back&&i>=14&&i<28?h.back:h
    const physical=form.desc.includes('% AD')||h.traits.includes(19)
    const fits=(id<19?physical:id<31?!physical:id<49?form.range<=2:true)
    const score=base(p,u)+(fits?9:0)-(i>=28?12:0)
    if(score>high){target=u;high=score;preferred=fits}
  }
  return {target,preferred}
}

// Work on separate slots so an assistant suggestion can be previewed or cancelled.
export function suggestedTeam(player, targets = []) {
  const draft = {...player, board:player.board.slice(), bench:player.bench.slice(), plan:6, targets}
  arrange(draft)
  refine(draft)
  return {board:draft.board, bench:draft.bench}
}
