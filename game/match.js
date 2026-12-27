import { initSeason, beforeFight, afterFight, chooseSeason, autoSeason } from './season.js'
import { HEROES, ITEMS, AUGMENTS, MUTATIONS, TRAITS } from './content.js'
import { augmentEvent } from './augments.js'
import { applyMutation, canMutate, settleMutation, useSnack } from './mutations.js'
import { canWear, isComponent, fuse, useConsumable, gearCapacity, syncInventory, goldenRemover, isRemover, ensureRemover } from './gear.js'
import { fight } from './combat.js'
import { STRATEGIES, augmentScore, arrange, autoSlot, budget, carryPosition, gearFit, refine, tuneMutation, purchaseScore, spare } from './ai.js'

// All state, including the random cursor and reserved cards, lives in the save.
// No timers or DOM access here: a match can resume even halfway through a replay.
// 第 07 章。资料给出的不同日期权重合计为 99。保留 13.8 明确的五项
// 概率，仅把剩余概率按其他十项的历史相对权重分配。
export const ENCOUNTERS = [
  ['范德尔 · 金金金', '三次常规强化均为黄金阶。',10],
  ['艾克 · 彩彩彩', '三次常规强化均为棱彩阶。',6,true],
  ['黑默丁格 · 棱彩开局', '第一次常规强化为棱彩阶。',8],
  ['黑默丁格 · 棱彩谢幕', '最后一次常规强化为棱彩阶。',4],
  ['凯特琳 · 金币订阅', '从第二阶段起，每阶段开始获得 6 金币。',8],
  ['塞薇卡 · 战利品订阅', '从第二阶段起，每阶段开始获得随机战利品。',7.5,true],
  ['蔚 · 基础装备锻造器', '开局获得 2 个基础装备锻造器，各选 1 件散件。',10],
  ['杰斯 · 神器锻造器', '开局从 3 件神器中选择 1 件。',4],
  ['安蓓萨 · 漫游训练师', '获得携带 3 枚不同纹章的魔像，至少各有一枚特质和职业纹章。',5,true],
  ['爆爆 · 发条猴子', '3-5 结算时获得 25 金币、4 件基础装备和 1 个杰作升级。',12,true],
  ['梅尔 · 梅尔的援手', '生命值首次降至 40 或以下时获得 1 件光明装备和 10 金币。',4],
  ['沃里克 · 沃里克的饥饿', '每击杀一名敌方棋子有机会掉落额外金币或散件。',3],
  ['金克丝 · 迅捷蟹水潭', '野怪替换为迅捷蟹，击败后获得额外战利品。',10,true],
  ['金克丝 · 蟹之狂欢', '击败迅捷蟹可获得额外战利品。第五阶段起出现强力巨蟹。',2.5],
  ['维克托 · 维克托的愿景', '六费棋子从 4-1 起进入商店，出现率提升为常规规则的 3 倍。',5]
].map(([name,desc,weight,current=false], id) => ({id,name,desc,weight,current}))

export const POOL_SIZES = [0, 30, 25, 18, 10, 9, 9]
const groups = POOL_SIZES.map((_, cost) => HEROES.filter(h => h.cost === cost).map(h => h.id))
const weights = [
  [], [100,0,0,0,0], [100,0,0,0,0], [75,25,0,0,0], [55,30,15,0,0],
  [45,33,20,2,0], [30,40,25,5,0], [19,30,40,10,1],
  [18,25,32,22,3], [15,20,25,30,10], [5,10,20,40,25]
]
export const xpNeed = level => [0,2,2,6,10,20,36,48,76,84][level] ?? 0
const maxLevel = p => p.maxLevel ?? 10
const copies = u => u.copies ?? 3 ** (Math.min(3,u.star)-1)
const has = (p,n) => p.augments.includes(n-1)

// 前五项仅表示普通商店分布，第六项先单独判定。本地平衡参数用于
// 未公开的基础几率、逐回合增量和满级加成。6-1 的 +1 只应用一次。
export function odds(level, stage = '1-2', encounter) {
  const [s,r] = String(stage).split('-').map(Number)
  const vision = (encounter?.id ?? encounter) === 14
  const elapsed = (s-4)*7 + r-6
  const available = elapsed>=0 || (vision && s===4 && r>=1)
  const rare = available ? ((1+Math.max(0,elapsed)+(level>=10?9:0)+(s>=6?10:0))*(vision?3:1))/10 : 0
  return [...weights[Math.max(1, Math.min(10,level))], Math.min(100,rare)]
}

export function sellValue(u) {
  const cost = HEROES[u.id].cost
  return cost * copies(u) - (cost === 1 ? 0 : [0,0,1,3,3][u.star])
}

export function income(p, nextStreak = p.streak, win = 0) {
  const base = (p.incomeBase ?? 5) + (p.incomeBonus ?? 0)
  const interest = p.noInterest ? 0 : Math.min(5 + (p.interestBonus ?? 0), Math.floor((p.gold+win) / 10))
  const length = Math.abs(nextStreak)
  const streak = length >= 6 ? 3 : length >= 5 ? 2 : length >= 3 ? 1 : 0
  return {base, interest, streak, gold:base+interest+streak}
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
// 第 01 章的条件分布，首轮分布未公布，采用 28/56/16 的本地权重。
const distributions = [
  [],[['12',17.9],['13',17.9],['22',42.9],['23',17.9],['33',3.6]],
  [['12',25.4],['13',2.8],['22',31],['23',16.8],['31',8.5],['32',14.1],['33',1.4]],
  [['12',40],['13',10],['22',20],['23',10],['32',10],['33',10]]
]
function weighted(g,entries) {
  let n = random(g)*entries.reduce((sum,[,w])=>sum+w,0)
  return (entries.find(([,w])=>(n-=w)<0) ?? entries.at(-1))[0]
}
function qualities(g) {
  if (g.encounter.id===0) return [2,2,2]
  if (g.encounter.id===1) return [3,3,3]
  const first = g.encounter.id===2 ? 3 : weighted(g,[[1,28],[2,56],[3,16]])
  const [second,last] = Array.from(weighted(g,distributions[first]),Number)
  return [first,second,g.encounter.id===3 ? 3 : last]
}
const component = g => number(g, 8)
const fullItem = g => 8 + number(g, 36)
const valid = (a, i) => Number.isInteger(i) && i >= 0 && i < a.length
const alive = g => g.players.filter(p => p.hp > 0)
const field = p => p.board.filter(Boolean)
const at = (p, pos) => Number.isInteger(pos) ? (pos < 28 ? p.board[pos] : p.bench[pos-28]) : null
const put = (p, pos, u) => { if (pos < 28) p.board[pos] = u; else p.bench[pos-28] = u }
const all = p => p.board.concat(p.bench)
const seat = p => p.bench.findIndex((u,i)=>!u && i<(p.benchLimit??9))

function player(id, name) {
  return {
    id, name, level: 2, xp: 0, hp: 100, maxHp:100, gold: id===0?200:2, streak: 0, wins: 0, losses: 0, rank: null,
    board: Array(28).fill(null), bench: Array(9).fill(null), items: [], augments: [],
    shop: Array(5).fill(null), shopStars:Array(5).fill(1), locked: false, freeRolls: 0, capacity: 2, gearBonus:0,
    incomeBonus: 0, interestBonus: 0, opponents: []
  }
}

function gainXp(p, n) {
  if (p.level >= maxLevel(p)) return
  p.xp += n
  while (p.level < maxLevel(p) && p.xp >= xpNeed(p.level)) {
    p.xp -= xpNeed(p.level++)
    p.capacity++
  }
  if (p.level === maxLevel(p)) p.xp = 0
}

function buyXp(g,p) {
  if (p.level >= maxLevel(p)) return '已到满级'
  const cost=p.xpCost??4
  if (p.gold < cost) return '购买经验需要 '+cost+' 金币'
  p.gold -= cost
  const level=p.level
  gainXp(p, p.xpValue??4)
  augmentEvent(g,p,'xp',tools,{level})
  return null
}

// Cards leave the shared pool as soon as they appear in a shop or draft.
// Refreshing, selling, skipping a draft card and elimination release reservations.
function draw(g, rates, accept) {
  const stock = accept ? groups.map(row=>row.filter(accept)) : groups
  const totals = stock.map(row=>row.reduce((n,id)=>n+g.pool[id],0))
  let tier
  if (rates[5]>0 && totals[6] && random(g)*100 < rates[5]) tier=6
  else {
    const normal=rates.slice(0,5).map((rate,i)=>[i+1,rate]).filter(([i,w])=>w && totals[i])
    if (!normal.length) return null
    tier=weighted(g,normal)
  }
  let ticket = number(g, totals[tier])
  const id = stock[tier].find(id => (ticket -= g.pool[id]) < 0)
  g.pool[id]--
  return id
}

function unreserve(g,p) {
  p.shop.forEach((id,i)=>{if (id!=null) g.pool[id] += p.shopStars[i]===2?3:1})
  p.shop.fill(null)
  p.shopStars.fill(1)
}
function shopCard(g,p,i,id) {
  p.shop[i]=id
  // 星夜概率没有公开精确表，按等级递增至 20%。只有足够库存才生成二星。
  if (id!=null && g.pool[id]>=2 && HEROES[id].cost<=2 &&
       (has(p,201)||has(p,202)) && random(g)<p.level*.02) {
    p.shopStars[i]=2
    g.pool[id]-=2
  }
}

// Order only the human shop. Keep the draw order on ties, the star attached
// to its reservation, and sold slots empty when resuming an older match.
export function sortShop(p) {
  const slots=p.shop.flatMap((id,i)=>id==null?[]:[i])
  const cards=slots.map(i=>({id:p.shop[i],star:p.shopStars[i]}))
    .sort((a,b)=>HEROES[a.id].cost-HEROES[b.id].cost)
  slots.forEach((slot,i)=>{
    p.shop[slot]=cards[i].id
    p.shopStars[slot]=cards[i].star
  })
}

function subscription(g,p) {
  unreserve(g,p)
  for(let i=0;i<4;i++)shopCard(g,p,i,draw(g,[0,0,0,100,0],id=>!p.shop.includes(id)))
  p.locked=false
}
function refresh(g,p,auto=false,filter) {
  if (p.closed) return '延迟开始生效中，商店暂时关闭'
  if (!auto) {
    const cost=p.rollCost??2
    if (p.freeRolls > 0) p.freeRolls--
    else if (p.gold >= cost) p.gold -= cost
    else return '刷新需要 '+cost+' 金币'
    p.locked = false
  }
  unreserve(g,p)
  const forced=has(p,61) && !filter && ((p.shopRefreshCount=(p.shopRefreshCount??0)+1)%4===1)
  const rates = forced ? [0,0,100,0,0] : odds(p.level,g.stage,g.encounter)
  for (let i=0;i<p.shop.length;i++) shopCard(g,p,i,draw(g,rates,filter))
  if(p.id===0)sortShop(p)
  if (!auto) augmentEvent(g,p,'refresh',tools,{})
  return null
}

function unit(g, id, star = 1) { return {uid:g.uid++, id, star, items:[], mutation:null} }

const itemId = name => ITEMS.find(e=>e.name===name).id
const itemPool = category => ITEMS.filter(e=>e.category===category).map(e=>e.id)
function armory(p,title,items) {
  if (!items.length) return
  p.season.offers.push({title,kind:'loot',options:items.map(id=>({
    id,name:ITEMS[id].name,desc:ITEMS[id].desc,cost:0
  }))})
}
function syncGear(p) {
  syncInventory(p)
  const parked=[...(p.season.storage||[]),p.season.away]
  const count=gearCapacity(p)+parked.flatMap(u=>u?.items||[]).filter(id=>ITEMS[id].category==='冠冕').length
  p.capacity+=count-p.gearBonus
  p.gearBonus=count
}
function dummy(g,p,items=[]) {
  ;(p.season.dummies??=[]).push({uid:g.uid++,name:items.length?'纹章魔像':'训练假人',items})
  return true
}
function opening(g,p) {
  switch(g.encounter.id) {
    case 6:
      for (let i=0;i<2;i++)armory(p,'蔚 · 基础装备锻造器',shuffle(g,[0,1,2,3,4,5,6,7]).slice(0,4))
      break
    case 7:
      armory(p,'杰斯 · 神器锻造器',shuffle(g,itemPool('神器')).slice(0,3))
      break
    case 8: {
      const badges = itemPool('纹章')
      const origin = pick(g,badges.filter(i=>ITEMS[i].emblem<12))
      const role = pick(g,badges.filter(i=>ITEMS[i].emblem>=12))
      dummy(g,p,[origin,role,pick(g,badges.filter(i=>i!==origin && i!==role))])
      break
    }
  }
}

export function recipe(a,b) {
  const id=fuse(a,b)
  return id<0?null:id
}

// The same path handles forging on the bench and on a champion, including
// automatic promotion of champions carrying two separate base components.
function forged(g,p,id) {
  if (p.id===0) g.achievements.forge++
  if (ITEMS[id].category!=='普通成装') return false
  if (has(p,40)) p.freeRolls+=2
  if (!has(p,85)) return false
  armory(p,'学术研究 · 成装锻造器',[...new Set([id,...p.season.sponsors])])
  return true
}
export function wearPlan(u,id){
  const slot=isComponent(id)?u.items.findIndex(isComponent):-1
  if(slot<0)return canWear(u,id)?{slot,result:id}:null
  const result=recipe(u.items[slot],id)
  const remaining=u.items.filter((_,i)=>i!==slot)
  return canWear({...u,items:remaining},result)?{slot,result}:null
}

function wear(g,p,u,id) {
  const plan=wearPlan(u,id)
  if(!plan)return false
  const {slot,result}=plan
  if(slot<0)u.items.push(id)
  else if(forged(g,p,result))u.items.splice(slot,1)
  else u.items[slot]=result
  return true
}

function equip(g,p,i,pos) {
  const u=at(p,pos)
  if (!u) return '请选择要装备的棋子'
  if (!valid(p.items, i)) return '背包中没有这件装备'
  const id=p.items[i]
  if (ITEMS[id].consumable) {
    const ok=useConsumable(g,p,u,i,{
      pick:row=>pick(g,row),
      copy:hero=>{
        if(!canCopy(p,hero))return false
        // Stores without sufficient stock give a copy that cannot inflate the shared pool.
        const stock=g.pool[hero]>0?1:0
        g.pool[hero]-=stock
        recruit(g,p,hero,1,stock)
        return true
      },
      dice:hero=>{
        const common=h=>HEROES[h].traits.some(t=>HEROES[hero].traits.includes(t))
        return refresh(g,p,true,common)===null
      },
      dummy:badges=>dummy(g,p,badges)
    })
    return ok?null:'这件道具无法用于当前棋子，请检查目标与备战席'
  }
  if (!wear(g,p,u,id)) return '请检查唯一装备限制和剩余装备栏'
  p.items.splice(i,1)
  return null
}

function unequip(p, pos, i) {
  const u = at(p, pos)
  if (!u || !valid(u.items, i)) return '请选择已穿戴的装备'
  if (!p.items.includes(goldenRemover)) {
    if (p.gold < 2) return '卸下装备需要 2 金币'
    p.gold -= 2
  }
  p.items.push(u.items.splice(i, 1)[0])
  return null
}

function combine(g, p, a, b) {
  if (!valid(p.items, a) || !valid(p.items, b) || a === b) return '请从背包选择两件散件'
  const id = recipe(p.items[a], p.items[b])
  if (id == null) return '仅散件可以合成'
  p.items.splice(Math.max(a,b), 1)
  if (forged(g,p,id)) p.items.splice(Math.min(a,b),1)
  else p.items[Math.min(a,b)] = id
  return null
}

export const canCopy=(p,id)=>seat(p)>=0||canMerge(p,id)
function canMerge(p, id, star=1) {
  return all(p).filter(u => u?.id === id && u.star === star).length >= 2
}

function permanentGrowth(p,id) {
  return id===22 ? p.season.tristana : id===10 ? p.season.trundle : null
}

// An incoming card need not occupy a bench cell when it completes a triple.
// Keep the first deployed position and the awakened copy through cascading merges.
function recruit(g, p, id, initialStar = 1, reserved = 3**(initialStar-1)) {
  let token = unit(g, id, initialStar)
  if(reserved!==copies(token))token.copies=reserved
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
    const stock=units.reduce((n,u)=>n+copies(u),0)
    const participated=Math.max(...units.map(u=>u.participated||0))
    if (participated) token.participated=participated
    token.star++
    if (stock!==3**(token.star-1)) token.copies=stock
    else delete token.copies
    if (has(p,233)) p.perkStars=(p.perkStars||0)+1
    if (p.id === 0 && token.star === 3) g.achievements.stars++
    token.items = []
    for (const item of gear) if (!wear(g, p, token, item)) p.items.push(item)
  }
  if (pos < 0) {
    const free = seat(p)
    if (free < 0) {
      // Overflow from free gifts is paid out at face value.
      g.pool[id] += reserved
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
  const upgrade=HEROES[id].cost===4 && has(p,79) && !p.reinforced
  const star=upgrade?2:p.shopStars[i]
  if (seat(p)<0 && !canMerge(p,id,star)) return '备战席已满，先出售或上阵棋子'
  p.shop[i] = null
  p.shopStars[i] = 1
  p.gold -= HEROES[id].cost
  let count=3**(star-1)
  if (upgrade) {
    p.reinforced=true
    count=1+Math.min(2,g.pool[id])
    g.pool[id]-=count-1
  }
  recruit(g,p,id,star,count)
  augmentEvent(g,p,'buy',tools,{id})
  return null
}

// The UI decides when clicks form a streak. Keep the clock out of the match
// and route each purchase through the same checks as a manual card click.
export function rapidRoll(g) {
  const p=g.players[0], bought=[]
  function collect(){
    for(;;){
      const slots=p.shop.flatMap((id,i)=>id!=null && HEROES[id].cost===6 ? [i] : [])
      if(!slots.length)return null
      // If space is tight, finish the nearest triple first. Two copies in
      // this shop plus one on the bench only need one empty seat.
      let i=slots.find(i=>canMerge(p,p.shop[i],p.shopStars[i]))
      if(i==null && slots.length>1){
        const free=p.bench.slice(0,p.benchLimit??9).filter(u=>!u).length
        if(free && free<slots.length){
          const owned=all(p).filter(u=>u?.star===1)
          for(const needed of [2,3]){
            if(needed>free+1 || needed*6>p.gold)break
            i=slots.find(i=>owned.filter(u=>u.id===p.shop[i]).length===3-needed &&
              slots.filter(j=>p.shop[j]===p.shop[i]).length>=needed)
            if(i!=null)break
          }
        }
      }
      i??=slots[0]
      const id=p.shop[i],error=act(g,'buy',i)
      if(error)return {id,error}
      bought.push(id)
    }
  }
  // The first click was an ordinary roll. Rescue its cards before releasing
  // their reservations, and never pay for another roll over an unaffordable card.
  if(g.phase!=='prep'||p.idle||p.closed)return {bought,refreshed:false,error:act(g,'roll')}
  const held=collect()
  if(held)return {bought,refreshed:false,held}
  const error=act(g,'roll')
  if(error)return {bought,refreshed:false,error}
  return {bought,refreshed:true,held:collect()}
}

function move(p, from, to) {
  const u = at(p, from)
  if (!u) return '请先选中一枚棋子'
  if (!Number.isInteger(to) || to < 0 || to >= 37) return '该位置无法落子'
  const target = at(p,to)
  if (to>=28+(p.benchLimit??9)) return '运力不足生效中，当前仅开放第一个备战席'
  if (has(p,188) && (to>=28&&u.participated || from>=28&&target?.participated))
    return '已参加过玩家对战的棋子无法撤回'
  if (to < 28 && from >= 28 && !target && field(p).length >= p.capacity)
    return '上阵人数已满，可与场上棋子交换'
  put(p,from,target)
  put(p,to,u)
  return null
}

function sell(g, p, pos) {
  const u = at(p, pos)
  if (!u) return '该位置没有棋子'
  if (has(p,188) && u.participated) return '已参加过玩家对战的棋子无法出售'
  g.pool[u.id] += copies(u)
  p.gold += sellValue(u)
  const growth=permanentGrowth(p,u.id)
  if (growth) delete growth[u.uid]
  const salvage=has(p,141)||has(p,146)
  for(const item of u.items) {
    if(salvage&&ITEMS[item].category==='普通成装')p.items.push(...ITEMS[item].parts)
    else p.items.push(item)
  }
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

const tools={random,pick,gift,gainXp,component,fullItem,number,shuffle,refresh}

function applyAugment(g,p,id,skipped=[]) {
  const {effect,hero,trait}=AUGMENTS[id]
  if (has(p,59)) p.freeRolls+=3*Math.max(0,(has(p,34)?6:3)-skipped.length)
  p.augments.push(id)
  p.nextQuality=false
  if (effect==='hero') {
    ;(p.season.heroAugments??=[]).push(hero)
    gift(g,p,hero)
    if(hero===30) gift(g,p,hero)
  } else if (effect==='team') {
    const [first,second]=TRAITS[trait].members
    gift(g,p,first,[31,35].includes(trait)?2:1)
    gift(g,p,second)
    if(trait===30)p.items.push(itemId('珠光护手'))
    if(trait===35)p.items.push(itemId('朔极之矛'))
  } else {
    augmentEvent(g,p,'grant',tools,{id})
    if(id===3) p.shortStage=g.tier+1
    if(id===48) {
      p.closed=true
      p.closedUntil=g.round+3
      unreserve(g,p)
    }
    if(id===160) {
      p.idle=true
      p.idleUntil=g.round+3
    }
    if(id===57) p.nextQuality=true
    if(id===287)p.maxLevel=7
    if(id===296)subscription(g,p)
  }
  syncGear(p)
}

function quality(g,p) {
  const q=g.quality[['2-1','3-2','4-2'].indexOf(g.stage)]
  return Math.min(3,q+(p.nextQuality?1:0))
}
function eligible(g,p) {
  const tier=quality(g,p)
  return AUGMENTS.filter(a=>a.active && a.tier===tier && !p.augments.includes(a.id)
    && !(a.id===287 && p.level>7)
    && !(a.id===215 && (p.level>6 || g.stage!=='2-1'))
    && !(a.id===3 && p.shortStage)
    && !(g.stage==='3-2' && [31,199,209].includes(a.id+1))
    && !(g.stage==='2-1' && [48,176,190].includes(a.id+1))
    && !(g.stage==='4-2' && [58,260].includes(a.id+1))
    && (a.trait==null || g.tier >= (TRAITS[a.trait].members.some(i=>HEROES[i].cost===5)?4:3)))
}

function augments(g,p) {
  const offers=shuffle(g,eligible(g,p))
  const featured=offers.filter(a=>g.tier<3?a.effect==='hero':a.effect==='team')
  const owned=new Set(all(p).map(u=>u?.id))
  const choice=featured.find(a=>a.hero!=null?owned.has(a.hero):
    TRAITS[a.trait].members.some(id=>owned.has(id)))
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
  const choices = augments(g,p), skipped=[]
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
  const strategicValue=id=>augmentScore(p,AUGMENTS[id],g.tier)
  if (g.difficulty === 'hard') {
    for(let pass=0;pass<(has(p,34)?2:1);pass++)choices.forEach((id,i) => {
      if (strategicValue(id) < 6) replaceAugment(g,p,choices,skipped,i)
    })
  }
  const scores = choices.map(g.difficulty === 'hard' ? strategicValue : score)
  applyAugment(g,p,choices[scores.indexOf(Math.max(...scores))],skipped)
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
  for (const p of shuffle(g,alive(g))) {
    if (!offers.length)break
    if (has(p,66) && (p.leftovers||0)<3) {
      takeDraft(g,p,offers,number(g,offers.length))
      p.leftovers=(p.leftovers||0)+1
    }
  }
  for (const {id} of offers) g.pool[id]++
}

function draft(g) {
  const priority=p=>has(p,31)?-1:has(p,67)?p.hp-25:p.hp
  const queue = shuffle(g,alive(g)).sort((a,b) => priority(a)-priority(b))
  const offers = []
  const costs = [
    [0,90,10,0,0,0], [0,20,75,5,0,0], [0,0,50,45,5,0], [0,0,0,65,35,0]
  ][Math.min(g.tier-2,3)]
  const components=shuffle(g,[0,1,2,3,4,5,6,7,random(g)<.4?44:45])
  for (let i=0;i<9;i++) {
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
    if(!applyMutation(p,u,c.options[i]))return '这枚棋子不满足该突变条件，请更换目标'
  } else if (c.type === 'augment') {
    applyAugment(g,p,c.options[i],c.skipped)
  } else {
    takeDraft(g, p, c.options, i)
    finishDraft(g, c.options, c.waiting)
    g.turn=5
    g.stage=g.tier+'-5'
    beginPrep(g)
    prepareBots(g)
    updateOpponent(g)
  }
  syncGear(p)
  g.choice = null
  g.phase = 'prep'
  return null
}

export function mutationTargets(p,id) {
  return all(p).flatMap((u,i)=>canMutate(u,id) && (id!==63||i<28)?[i]:[])
}
function nextMutation(g,p,skipped=[]) {
  // 13.4 调整后前十二刷尽量不重复，随后允许重新遇到此前的选项。
  const options=MUTATIONS.filter(m=>mutationTargets(p,m.id).length).map(m=>m.id)
  const unseen=skipped.length<=12 ? options.filter(id=>!skipped.includes(id)) : options
  return pick(g,unseen.length?unseen:options)
}
function rerollChoice(g,i) {
  const p = g.players[0], c = g.choice
  if (c.type === 'draft') return '选秀不能重掷'
  if (c.type === 'mutation') {
    if (p.gold < 1) return '重掷需要 1 金币'
    p.gold--
    c.skipped.push(c.options[0])
    c.options=[nextMutation(g,p,c.skipped)]
    return null
  }
  if (!valid(c.options,i)) return '请选择要重掷的强化'
  if (c.rerolled[i]) return '此栏的重掷机会已用完'
  if (!replaceAugment(g,p,c.options,c.skipped,i)) return '没有其他强化'
  c.used[i]++
  c.rerolled[i] = c.used[i]>=(has(p,34)?2:1)
  return null
}

function prepareBot(g, p) {
  autoSeason(p)
  syncGear(p)
  if (p.idle) deploy(p)
  else botShop(g,p)
  // Bots pay for each reroll under the same one-at-a-time mutation rules.
  if (g.stage==='4-6' && p.id!==0 && field(p).length) {
    const skipped=[]
    let id=nextMutation(g,p)
    while (g.difficulty==='hard' && p.gold>0 && skipped.length<3 && !tuneMutation(p,id).preferred) {
      p.gold--
      skipped.push(id)
      id=nextMutation(g,p,skipped)
    }
    const {target}=tuneMutation(p,id)
    if(target)applyMutation(p,target,id)
  }
}

function botShop(g,p) {
  const plan = budget(g,p)
  const hard=g.difficulty==='hard'
  const needed = () => Math.max(0, xpNeed(p.level) - p.xp)
  const shouldLevel = () => {
    const expense = Math.ceil(needed()/(p.xpValue??4)) * (p.xpCost??4)
    if (p.level >= maxLevel(p) || p.gold < expense) return false
    if(hard) {
      if(plan.reroll)return false
      if(!plan.reserve)return p.bench.some(Boolean)&&expense<=Math.max(8,p.gold*.6)
      return p.level<plan.target && p.gold>=expense+Math.floor(plan.reserve*.65)
    }
    if (p.level < plan.target) return p.gold >= expense + Math.floor(plan.reserve / 3)
    return g.difficulty !== 'easy' && !plan.reroll && p.level <= plan.target && p.gold >= 50 + expense
  }
  while (shouldLevel()) if(buyXp(g,p))break

  arrange(p)
  let purchases = 0
  for (let rolls = 0; ; rolls++) {
    for (let j = 0; j < 5; j++) {
      const filling = field(p).length < p.capacity
      if (!filling && g.difficulty === 'easy' && purchases >= 2) break
      let best = -1, highest = -Infinity
      p.shop.forEach((id, i) => {
        if (id == null || HEROES[id].cost > p.gold) return
        let score = purchaseScore(p,id)
        if(hard) {
          if (p.shopStars[i]===2)score+=20
          if (p.board.some(u=>u?.id===id&&u.star===1))score+=6
          if (!filling && p.gold<=plan.reserve && score<40)return
        }
        if (score > highest) { best = i; highest = score }
      })
      if (best < 0 || highest <= (g.difficulty === 'easy' ? 3 : 1)) break
      const id = p.shop[best]
      if (!filling && p.gold < plan.reserve && highest < 18) break
      if (seat(p)<0 && !canMerge(p,id)) {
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
    const stopAt = plan.reroll || p.hp < 35 || p.level >= plan.target || g.tier >= 6 || (hard&&!plan.reserve)
      ? plan.reserve : 50
    if (rolls >= plan.maxRolls+(p.glitch||0) || (!p.freeRolls && (p.gold < stopAt + 6 || g.tier === 2 && !plan.reroll))) break
    if(p.glitch>0) { p.glitch--;refresh(g,p,true) }
    else if (refresh(g,p)) break
  }
  // Sell weak bench singles once they would block future upgrades.
  while (p.bench.filter(Boolean).length > 6) {
    const excess = spare(p)
    if (excess < 0) break
    sell(g,p,28+excess)
  }
  if (hard) {
    refine(p)
    // Reclaim items by selling obsolete carriers or using a real remover.
    p.bench.forEach((u,i)=>{
      if(!u?.items.length||u.mutation!=null)return
      const remover=p.items.findIndex(id=>/装备拆卸器/.test(ITEMS[id].name))
      if(remover>=0)equip(g,p,remover,i+28)
      else if(u.star<3&&!p.board.some(v=>v?.id===u.id))sell(g,p,i+28)
    })
  }
  beforeFight(p,g.round)
  // Postpone an unusable item instead of blocking every later item.
  if(g.difficulty!=='easy'||g.round%3===0) {
    for(let i=0;i<p.items.length;){
      const id=p.items[i], gear=ITEMS[id], mark=gear.emblem
      const front=gear.parts.some(part=>[4,5,6].includes(part)) || (gear.stats?.hp||0)>=200
      const primary=carryPosition(p,front)
      const score=u=>(isComponent(id)&&u.items.some(isComponent)?12:0)
        +(mark!=null&&!HEROES[u.id].traits.includes(mark)?9:0)
        +(gear.consumable?u.items.length:0)
        +(hard&&!gear.consumable?gearFit(u,gear,p.board.indexOf(u)):0)
      const positions=p.board.flatMap((u,k)=>u?[k]:[]).sort((a,b)=>
        score(p.board[b])-score(p.board[a])+Number(b===primary)-Number(a===primary))
      const count=p.items.length
      if(gear.consumable && /拆卸器|重铸器/.test(gear.name)){i++;continue}
      for(const pos of positions) if(equip(g,p,i,pos)==null)break
      if(p.items.length>=count && p.items[i]===id)i++
      if(p.season.offers.length)autoSeason(p)
    }
  }
  syncGear(p)
  const eater=field(p).find(u=>u.snacks>0)
  if(eater&&p.hp>35)useSnack(p,eater)
}

function prepareBots(g) {
  for (const p of shuffle(g, alive(g))) if (p.id !== 0) prepareBot(g,p)
}

export { prepareBot as prepareBotForSimulation }

function monsters(g) {
  const wave = g.tier === 1 ? g.turn-1 : g.tier + 2
  const name = ['','小兵','小兵','小兵','石甲虫','狼群','锋喙鸟','峡谷先锋','远古巨龙']
  const crab = [12,13].includes(g.encounter.id)
  const giant = g.encounter.id===13 && g.tier>=5
  const mob = player(-1, crab ? giant ? '巨型迅捷蟹' : '迅捷蟹' : name[wave]||'终局首领')
  initSeason(mob,()=>0)
  mob.level = mob.capacity = Math.min(10,wave)
  mob.gold = 0
  mob.power = [0,.58,.72,.78,.87,.82,.93,1,1.1][wave] ?? 1.2
  if(crab)mob.power*=giant?1.35:.85
  const cost = Math.min(5,Math.max(1, wave - 2))
  const roster = shuffle(g,groups[cost])
  for (let i = 0; i < mob.level; i++) {
    const star = wave < 5 ? 1 : wave >= 8 && !i ? 3 : 2
    const u = unit(g, crab?36:roster[i % roster.length],star)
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

function beginPrep(g) {
  for(const p of shuffle(g,alive(g))) {
    p.incomeBase=[0,2,3,4][g.round]??5
    if (p.closedUntil===g.round)p.closed=false
    if (p.idleUntil===g.round) {
      p.idle=false
      for(let i=0;i<2;i++)armory(p,'假装摸鱼 · 成装锻造器',shuffle(g,itemPool('普通成装')).slice(0,3))
    }
    if(p.shortStage===g.tier && g.turn===1) {
      p.benchLimit=1
      p.season.storage=p.bench.slice(1)
      p.bench.fill(null,1)
    } else if(p.shortStage===g.tier-1 && g.turn===1) {
      p.benchLimit=9
      p.bench.splice(1,8,...p.season.storage)
      delete p.season.storage
      p.items.push(component(g),component(g),component(g))
    }
    if(g.tier>=2 && g.turn===1) {
      if(g.encounter.id===4)p.gold+=6
      if(g.encounter.id===5) {
        switch(number(g,4)) {
          case 0:p.gold+=7;break
          case 1:
            for(let j=0;j<2;j++)if(has(p,21))armory(p,'基础装备自助餐',shuffle(g,[0,1,2,3,4,5,6,7]).slice(0,4))
            else p.items.push(component(g))
            break
          case 2:p.items.push(fullItem(g));break
          case 3:p.freeRolls+=4;break
        }
      }
    }
    p.glitch=has(p,199)&&g.pve?12:0
    augmentEvent(g,p,'round',tools,{})
    if (!p.closed) {
      if (has(p,297) && g.turn===1)subscription(g,p)
      else if (!p.locked)refresh(g,p,true)
      if(has(p,47)) {
        const valid=p.shop.flatMap((id,i)=>id!=null&&HEROES[id].cost<=3?[i]:[])
        if(valid.length) {
          const i=pick(g,valid)
          recruit(g,p,p.shop[i],p.shopStars[i])
          p.shop[i]=null
          p.shopStars[i]=1
        }
      }
    }
    syncGear(p)
  }
}
function startRound(g) {
  // 1-2、1-3、1-4 后，每阶段仅有六场战斗；x-4 选秀不结算战斗和经济。
  g.round++
  g.tier = g.round<=3 ? 1 : 2+Math.floor((g.round-4)/6)
  g.turn = g.tier===1 ? g.round+1 : [1,2,3,4,6,7][(g.round-4)%6]
  g.stage = g.tier+'-'+g.turn
  g.pve = g.tier===1||g.turn===7
  g.phase = 'prep'
  g.pairs = pairings(g)
  g.battle = null
  g.choice = null
  const p=g.players[0]
  if(g.tier>1 && g.turn===4) {
    g.choice=draft(g)
    if(g.choice) {
      g.phase='choice'
      updateOpponent(g)
      return
    }
    g.turn=5
    g.stage=g.tier+'-5'
  }
  beginPrep(g)
  if (['2-1','3-2','4-2'].includes(g.stage)) {
    for(const bot of alive(g)) if(bot.id!==0 && !bot.noAugments)pickBotAugment(g,bot)
    if(p.hp>0 && !p.noAugments) {
      g.choice={type:'augment',tier:quality(g,p),options:augments(g,p),
        skipped:[],used:[0,0,0],rerolled:[false,false,false]}
    }
  } else if(g.stage==='4-6' && p.hp>0) {
    if(!all(p).some(Boolean)) {
      const id=draw(g,odds(1))
      if(id!=null)p.board[3]=unit(g,id)
    }
    if(all(p).some(Boolean))g.choice={type:'mutation',options:[nextMutation(g,p)],skipped:[],rerolled:[]}
  }
  if(g.choice)g.phase='choice'
  prepareBots(g)
  updateOpponent(g)
}

export function createMatch(seed = Date.now(), difficulty = 'normal', name = '弈师') {
  const g = {
    seasonId:'s13-13.8-resource', seed, rng:seedValue(seed), uid:1, difficulty:['easy','normal','hard'].includes(difficulty) ? difficulty : 'normal',
    players:[], round:0, choice:null, battle:null, lastBattle:null, history:[], placement:null,
    achievements:{stars:0, destiny:0, forge:0},
    ranking:[0,1,2,3,4,5,6,7], pool:HEROES.map(h => POOL_SIZES[h.cost])
  }
  // Decorrelate the first choice when testing consecutive integer seeds.
  random(g); random(g)
  g.encounter={...weighted(g,ENCOUNTERS.map(e=>[e,e.weight*(e.current?1:59.5/58.5)]))}
  g.quality=qualities(g)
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
    if(!i)ensureRemover(p)
    opening(g,p)
    g.players.push(p)
  }
  startRound(g)
  return g
}

// 常规扣血与阶段和剩余棋子数无关。回复与濒死保护仍由结算阶段处理。
export const ROUND_DAMAGE = 4
// 双方都能每轮回满 4 点时仍要能结束，特别是玩家出局后的后台对战。
export const ROUND_LIMIT = 200

function outcome(g,p,opponent,won,loss,dealt,report,side) {
  const streak = g.pve ? p.streak : won ? Math.max(1, p.streak+1) : Math.min(-1, p.streak-1)
  const win = !g.pve && won ? 1 : 0
  const rewards = {...income(p,streak,win), win, items:[], xp:p.level < maxLevel(p) ? 2 : 0}
  rewards.gold += win
  if (won) for (const u of p.board) for(const id of u?.items||[])
    if(ITEMS[id].name==='金铲铲冠冕' && random(g)<.1)rewards.gold++
  if (g.pve && won) {
    rewards.items.push(component(g))
    if ([12,13].includes(g.encounter.id)) {
      rewards.items.push(g.tier>=5?fullItem(g):component(g))
      rewards.gold+=g.tier
    }
    if (g.tier>=2)rewards.items.push(itemId('装备拆卸器'))
  }
  const season=report.season[side]
  if(g.encounter.id===9 && g.stage==='3-5') {
    rewards.gold+=25
    for(let i=0;i<4;i++)rewards.items.push(component(g))
    rewards.items.push(itemId('杰作升级'))
  }
  if(g.encounter.id===10 && p.hp+(season.melHeal??0)-loss<=40 && !p.melLoot) {
    rewards.gold+=10
    rewards.items.push(pick(g,itemPool('光明装备')))
  }
  if(g.encounter.id===11) {
    for(let i=0;i<season.kills;i++)if(random(g)<.15) {
      if(number(g,4)===0)rewards.items.push(component(g))
      else rewards.gold+=2
    }
  }
  const stats=report.stats.filter(s=>s.side===side)
  return {won,opponent,loss,streak,rewards,dealt,season,stats}
}

// A duel has a combat seed and a separate reward cursor. Re-simulating a
// changed human duel must never reroll the other seven players or the shop.
function duel(g,pair,seed,changes=[],opening=null){
  const {a,b,ghost}=pair
  const left=g.players[a],right=g.pve?g.enemy:g.players[b]
  const team=opening?{...left,board:left.board.map((u,i)=>u&&{...u,items:opening[i]})}:left
  const report=fight(team,right,seed,a===0,changes)
  const {winner}=report
  const direct=side=>ghost||g.pve ? 0 : report.season[side].wolfDamage??0
  const damageA=(winner===0 ? 0 : ROUND_DAMAGE)+direct(1)
  const damageB=(ghost||g.pve||winner===1 ? 0 : ROUND_DAMAGE)+direct(0)
  const home=outcome(g,left,b,winner===0,damageA,damageB,report,0)
  const away=ghost||g.pve?null:outcome(g,right,a,winner===1,damageB,damageA,report,1)
  const result={a,b,winner,damageA,damageB,ghost}
  const replay=a===0?{...report,damage:damageA,dealt:damageB,ghost,rewards:home.rewards,
    stage:g.stage,opponent:b,name:right.name,pve:g.pve}:null
  return {home,away,result,replay}
}

function resolve(g) {
  if (g.players[0].hp > 0) {
    deploy(g.players[0])
    if (field(g.players[0]).some(u => HEROES[u.id].cost === 6)) g.achievements.destiny = 1
  }
  for (const p of alive(g)) {
    autoSeason(p)
    syncGear(p)
    beforeFight(p,g.round)
  }
  const outcomes = Array(8).fill(null), results = []
  let replay = null
  for(const pair of g.pairs){
    const seed=number(g,0x100000000),rewardSeed=g.rng
    const {home,away,result,replay:record}=duel(g,pair,seed)
    outcomes[pair.a]=home
    if(away)outcomes[pair.b]=away
    results.push(result)
    if(record){
      const p=g.players[0]
      const live={seed,rewardSeed,tick:0,changes:[],opening:p.board.map(u=>u&&u.items.slice())}
      replay={...record,live}
    }
  }
  g.phase = 'battle'
  g.battle = {...replay, results, outcomes}
}

// Positions here are permanent roster slots. Never use a moving hex number
// as a roster index or allow generated equipment to enter the inventory.
function changeEquipment(g,type,a,b,tick){
  const battle=g.battle,p=g.players[0],live=battle.live
  if(p.idle)return '假装摸鱼生效中，暂时不能操作'
  if(!live)return '旧版本的战斗记录可在下一轮开始换装'
  tick??=live.tick
  if(!Number.isInteger(tick)||tick<live.tick||tick>=battle.frames.length-1)return '本次战斗已进入结算'
  const pos=type==='equip'?b:type==='unequip'?a:null
  const target=pos==null?null:at(p,pos)
  if(type==='equip'&&ITEMS[p.items[a]]?.consumable&&!isRemover(p.items[a]))return '这件道具请在备战时使用'
  const error=type==='equip'?equip(g,p,a,b):type==='unequip'?unequip(p,a,b):combine(g,p,a,b)
  if(error)return error
  beforeFight(p,g.round)
  syncGear(p)
  live.tick=tick
  if(!target||pos>=28)return null
  const {seed,rewardSeed,opening,changes}=live
  // Multiple actions while paused are one loadout for this tick.
  const same=changes.find(c=>c.tick===tick&&c.uid===target.uid)
  if(same)same.items=target.items.slice()
  else changes.push({tick,uid:target.uid,items:target.items.slice()})
  const pair=g.pairs.find(pair=>pair.a===0)
  const {home,away,result,replay}=duel({...g,rng:rewardSeed},pair,seed,changes,opening)
  battle.outcomes[0]=home
  if(away)battle.outcomes[pair.b]=away
  battle.results[battle.results.findIndex(r=>r.a===0)]=result
  Object.assign(battle,replay)
  return null
}

// Preview the exact end-of-round result, including level-up and augment heals,
// without advancing the saved RNG, copying animation frames or starting a round.
export function previewHealth(g) {
  const state={...g,battle:{outcomes:g.battle.outcomes},lastBattle:null,history:[]}
  const copy=typeof structuredClone==='function'?structuredClone(state):JSON.parse(JSON.stringify(state))
  settle(copy)
  return copy.players.map((p,i)=>({hp:p.hp,saved:p.season.melSaved&&!g.players[i].season.melSaved}))
}

function settle(g) {
  const active = alive(g)
  const lastHealth = g.players.map(p => p.hp)
  let champion
  for (const p of active) {
    const {won, opponent, loss, streak, rewards, season:result} = g.battle.outcomes[p.id]
    if (result.victoryTick!=null && (!champion || result.victoryTick<champion.tick ||
      (result.victoryTick===champion.tick && p.id<champion.id))) champion={id:p.id,tick:result.victoryTick}
    if(result.melHeal) {
      p.hp+=result.melHeal
      p.maxHp=Math.max(p.maxHp??100,p.hp)
    }
    p.hp -= loss
    if(g.encounter.id===10 && p.hp<=40)p.melLoot=true
    p.streak = streak
    if (!g.pve) {
      if(has(p,188))for(const u of field(p))u.participated=(u.participated??0)+1
      if (won) p.wins++
      else p.losses++
      p.opponents = [opponent, ...p.opponents.slice(0,2)]
    }
    p.gold += rewards.gold
    gainXp(p,rewards.xp)
    for(const item of rewards.items) {
      if (has(p,21) && item<8)armory(p,'基础装备自助餐',shuffle(g,[0,1,2,3,4,5,6,7]).slice(0,4))
      else p.items.push(item)
    }
    for (const id of afterFight(p,result,0,opponent,g.pve,g.stage)) gift(g,p,id)
    for(const id of settleMutation(p,result,g.pve))gift(g,p,id)
    augmentEvent(g,p,'end',tools,g.battle.outcomes[p.id])
    syncGear(p)
  }

  // Rank simultaneous knockouts by overkill, previous health and then wins.
  // Recycle cards, but retain the final board on the scoreboard.
  active.sort((a,b) => Number(a.id===champion?.id)-Number(b.id===champion?.id) ||
    a.hp - b.hp || lastHealth[a.id] - lastHealth[b.id] || a.wins - b.wins || b.id - a.id)
  if(champion) {
    g.victorId=champion.id
    for(const p of active) if(p.id!==champion.id)p.hp=0
  }
  let rank = active.length
  for (const p of active) {
    if (p.hp > 0) break
    p.rank = rank--
    p.hp = 0
    p.exitStage = g.stage
    unreserve(g,p)
    const roster=[...all(p),...(p.season.storage||[]),p.season.away].filter(Boolean)
    for(const u of roster)g.pool[u.id]+=copies(u)
    const leftovers=[...new Set([...p.items,...roster.flatMap(u=>u.items)].filter(id=>ITEMS[id].category==='普通成装'))]
    if(leftovers.length)for(const q of alive(g)) {
      if (!has(q,300) && !(has(q,205) && (q.salvaged||0)<3)) continue
      armory(q,'盗墓者 · 成装自选',shuffle(g,leftovers).slice(0,3))
      q.salvaged=(q.salvaged||0)+1
    }
  }
  if (rank === 1) active.at(-1).rank = 1
  g.ranking = g.players.slice().sort((a,b) =>
    b.hp - a.hp || (a.rank || 0) - (b.rank || 0) || b.wins - a.wins || a.id - b.id
  ).map(p => p.id)
  if (rank>1 && g.round>=ROUND_LIMIT) {
    g.ranking.slice(0,rank).forEach((id,index)=>{g.players[id].rank=index+1})
    g.tiebreak=true
    return true
  }
  return rank <= 1
}

function advance(g) {
  let complete = settle(g)
  const {frames, outcomes, live, ...report} = g.battle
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
export function act(g, type, a, b, tick) {
  const p = g.players[0]
  if (g.phase === 'end') return '本局已结束'
  if (g.phase === 'choice') {
    if (type === 'choose') return choose(g,a,b)
    if (type === 'rerollChoice') return rerollChoice(g,a)
    return '请先完成本回合的选择'
  }
  if (g.phase === 'battle') {
    if(type==='equip'||type==='unequip'||type==='combine')return changeEquipment(g,type,a,b,tick)
    if (type !== 'next') return '请等待本轮战斗结束'
    advance(g)
    return null
  }
  if(p.idle && type!=='start' && type!=='season')return '假装摸鱼生效中，暂时不能操作'
  function changed(error) {
    if (error==null) {
      beforeFight(p,g.round)
      syncGear(p)
    }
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
    case 'snack': return useSnack(p,at(p,a))?null:'需要轻食点心和至少 4 点玩家生命值'
    case 'glitch': {
      if(!g.pve||!p.glitch||p.locked||p.closed)return '当前无法自动刷新'
      p.glitch--
      return refresh(g,p,true)
    }
    case 'season': return chooseSeason(p,a)?changed(null):'请选择有效选项并检查金币余额'
    case 'buy': return changed(buy(g,p,a))
    case 'move': return changed(move(p,a,b))
    case 'sell': return changed(sell(g,p,a))
    case 'equip': return changed(equip(g,p,a,b))
    case 'unequip': return changed(unequip(p,a,b))
    case 'combine': return changed(combine(g,p,a,b))
    case 'roll': return changed(refresh(g,p))
    case 'xp': return changed(buyXp(g,p))
    case 'lock': p.locked = !p.locked; return null
    case 'start': resolve(g); return null
    default: return '当前无法执行此操作'
  }
}
