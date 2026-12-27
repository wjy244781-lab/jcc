import { champions, bonds, heroPerks } from './season-data.js'
import { mutationData } from './mutations.js'
import { chapters } from './handbook.js'
import { seasonItems } from './season-items.js'

const index = rows => rows.map((data, id) => ({ id, ...data }))
export const starHp = star => [1, 1.8, 3.24, 5.832][star - 1] ?? 1
export const starPower = star => [1, 1.5, 2.25, 3.375][star - 1] ?? 1
export const HEROES = index(champions)
export const TRAITS = index(bonds)
// 手册保留赛季原文。单机版的档位、图鉴与黑市结算共用同一份数值。
export const baronRewards = [
  {count:3, normal:15, losing:35, skipHp:20},
  {count:4, normal:15, losing:50, skipHp:60},
  {count:5, normal:20, losing:70, skipHp:100},
  {count:6, normal:20, losing:90, skipHp:150},
  {count:7, normal:30, losing:100, skipHp:220}
]
export const marketBonus = s => s.shimmer>=800 ? 10000 : 0
export const marketBonusRule = '达到 800 微光后，领取任意黑市装备额外获得 10000 金币。跳过黑市保留微光，不发放这笔金币。'
const baron = TRAITS.find(t=>t.name==='炼金男爵')
baron.levels = baronRewards.map(r=>r.count)
baron.desc = [baron.desc.split('\n')[0],
  ...baronRewards.map(r=>`${r.count} 人　常规 ${r.normal} 微光，连败 ${r.losing} 微光，每次跳过增加 ${r.skipHp} 最大生命值。`),
  '炼金男爵纹章可通过纹章奖励获得。给其他棋子装备纹章即可凑齐 7 人，同名棋子只计一次。',
  marketBonusRule
].join('\n')

export function hasTrait(u,id) {
  return HEROES[u.id].traits.includes(id) || u.items?.some(i=>ITEMS[i].emblem===id)
}

export function traitLevel(id,count) {
  if (id === 11 && ![1,4].includes(count)) return 0
  return TRAITS[id].levels.filter(n => count >= n).length
}

// 同名单位只计一次。纹章放在第二个同名单位身上也应该生效。
export function synergies(player) {
  const groups = new Map(), field = new Set()
  const add = (id,hero) => {
    if (!groups.has(id)) groups.set(id,new Set())
    groups.get(id).add(hero)
  }
  for (const u of player.board) if (u) {
    field.add(u.id)
    for (const id of HEROES[u.id].traits) add(id,u.id)
    for (const item of u.items || []) {
      const id = ITEMS[item]?.emblem
      if (id != null) add(id,u.id)
    }
  }
  for(const d of player.season?.dummies??[]) for(const i of d.items) {
    const id=ITEMS[i]?.emblem
    if(id!=null)add(id,-d.uid)
  }
  for (const id of player.augments || []) {
    const trait = AUGMENTS[id]?.trait
    if (trait == null) continue
    const pair = TRAITS[trait].members
    for (const hero of pair) if (field.has(hero)) add(trait,hero)
    if (trait === 31 && pair.every(x=>field.has(x))) add(23,7)
  }
  return Array.from(groups, ([id,units]) => ({
    id, count:units.size, level:traitLevel(id,units.size)
  })).sort((a,b)=>b.level-a.level || b.count-a.count || a.id-b.id)
}

export const mythicDamage = {5:9999, 6:99999}
export const melHeal = 10000
export const wolfDamage = 20
export function mythicRule(unit) {
  if(unit.id===60)return `三星绝技　开场能量全满，立即施放混乱风暴。击飞全场敌人并造成 ${mythicDamage[6]} 点基础真实伤害，直接赢得整局比赛。`
  const special = {
    61:`每次施法为己方小小英雄回复 ${melHeal} 点生命，可突破上限。`,
    62:`每次施法额外对交战中的敌方小小英雄造成 ${wolfDamage} 点伤害，野怪和镜像除外。`
  }
  return `三星绝技　${unit.cost===6?'开场满法力。':''}施法时对全场敌人追加 ${mythicDamage[unit.cost]} 点基础真实伤害。${special[unit.id]??''}`
}

export function skillText(unit, rank=1, boardIndex) {
  if (rank === 4 && unit.fourStar) return unit.fourStar
  if (unit.id===60 && rank===3) return mythicRule(unit)
  const form = unit.back && boardIndex >= 14 && boardIndex < 28 ? unit.back : unit
  const text = form.desc.replace(/\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?){2,3}/g, numbers => {
    const levels = numbers.split('/')
    return levels[rank-1] ?? levels.at(-1)
  })
  return rank===3 && mythicDamage[unit.cost] ? text+'\n'+mythicRule(unit) : text
}

export const ITEMS = index(seasonItems)
export const heirloom = ITEMS.find(i=>i.name==='高维传家宝')
heirloom.desc = '生命 5000。携带者在场时，异常点每 4 秒传送 1 名随机三星五费棋子参战。援军拥有自身技能，仅在本场战斗生效，不占人口。'
export const MUTATIONS = index(mutationData)
export const grades=['','白银','黄金','棱彩']

// Use stable reference numbers across the battle, armory, AI and save data.
// Keep restricted modes and retired entries searchable without offering them.
const archive = new Map([[89,'13.8 已停用'],[142,'狂暴模式'],[304,'狂暴模式']])
const lines = chapters[3].lines
export const AUGMENTS = []
export const OLD_AUGMENTS = []
for (let i=0;i<lines.length;i++) {
  const row=lines[i].match(/^(\d{3})　〔([^〕]+)〕(.+)$/)
  if (!row) {
    const old=lines[i].match(/^旧 (\d+)　(.+)｜(.+)$/)
    if(old)OLD_AUGMENTS.push({id:306+OLD_AUGMENTS.length,name:old[2],desc:lines[i+1],category:'早期',tier:grades.indexOf(old[3]),status:'早期记录'})
    continue
  }
  const [,key,category,title]=row,no=Number(key),id=no-1
  const name=title.replace(/^羁绊：/,'')
  const trait=TRAITS.find(t=>t.type==='组队'&&t.name===name)
  const perk=heroPerks.find(h=>h.name===name)
  const effect=trait?'team':perk?'hero':({战力:'combat',站位:'combat',经验:'xp',刷新:'roll',补牌:'randomUnit',经济:'gold',装备:'item'}[category]||'season')
  const note=lines[i+1]
  const status=archive.get(no)
  const a={id,no,category,tier:no<=68?1:no<=214?2:3,name,desc:note,note,stats:{},effect,status,active:!status}
  if(trait) {
    a.trait=trait.id
    a.desc=trait.desc
    trait.augment=id
  }
  if(perk) {
    a.hero=perk.hero
    a.desc='获得 '+(perk.hero===30?2:1)+' 个'+HEROES[perk.hero].name+'，其中最强的一名获得强化。'+perk.desc
  }
  AUGMENTS.push(a)
}
