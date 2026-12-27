import { ITEMS, TRAITS, baronRewards, marketBonus, synergies } from './content.js'
import { syncInventory } from './gear.js'

// 仅保存可序列化的计数和选择。战斗中的临时状态留在 TraitRules。
export const levelsOf = p => Object.fromEntries(synergies(p).map(t=>[t.id,t.level]))
export const labCells = p => [3,22,26].slice(0,[0,2,3,3][levelsOf(p)[10] || 0])

export function initSeason(p, random = Math.random) {
  const pool = ITEMS.filter(i=>i.category==='普通成装')
  p.season = {
    sponsors:Array.from({length:3},()=>pool.splice(Math.floor(random()*pool.length),1)[0].id),
    sponsored:0, shimmer:0, baronHp:0, chests:0, conquest:0, family:0,
    melCasts:0, melSaved:false, defeated:[], offers:[], rumbleRounds:0,
    upgrades:[], spare:0, vanderHp:0, silcoAp:0, tristana:{}, trundle:{}, round:1
  }
  return p.season
}

export function beforeFight(p,round) {
  const s = p.season || initSeason(p,()=>0)
  s.round = round
  const level = levelsOf(p)[5] || 0
  while (s.sponsored < Math.min(3,level)) p.items.push(s.sponsors[s.sponsored++])
  syncInventory(p)
}

// 附录没有给出武器库价格或轮换方式，以本局金币定价。每次可以保留金币。
const upgrades = [
  ['喷火器',5,'持续灼烧前方锥形区域，每秒结算两次。'],
  ['坦克克星',5,'每 3 秒向双抗最高的敌人发射真实伤害炮弹。'],
  ['自毁按钮',5,'双抗提高 25%，阵亡时炸伤 2 格内敌人。'],
  ['禁魔杵',5,'每 5 秒向 4 格内最远敌人发射震波。'],
  ['微型维修机器人',5,'每 3 秒回复 6% / 6% / 25% 最大生命值。'],
  ['备用零件',0,'保留金币，永久获得 3 法强和 50 生命值。'],
  ['画龙点睛',5,'永久获得 25 法强和 300 生命值。'],
  ['机械重组',10,'三星专属。解锁其余机甲升级并获得 90% 减伤。']
].map(([name,cost,desc],id)=>({id,name,cost,desc}))

function armory(p) {
  const s = p.season
  if (s.upgrades.includes(7)) return
  const options = []
  if (p.board.some(u=>u?.id===55 && u.star>=3)) options.push(upgrades[7])
  for (let i=0;i<5 && options.length<2;i++) {
    const id = (s.rumbleRounds/3 - 1 + i)%5
    if (!s.upgrades.includes(id)) options.push(upgrades[id])
  }
  if (options.length<2 && !s.upgrades.includes(6)) options.push(upgrades[6])
  s.offers.push({title:'机械公敌 · 武器库',kind:'armory',options:[...options,upgrades[5]]})
}

function blackMarket(s, hp) {
  // The source lists item tiers but does not publish the reward tables.
  // Saving shimmer unlocks new tiers. A stable rotation survives reloads.
  const level = Math.floor(s.shimmer/100)
  const tier = Math.min(level-1,3)
  const pool = ITEMS.filter(i=>i.category==='黑市装备'&&i.tier===tier)
  const cards = Array.from({length:3},(_,i)=>pool[(s.round+level+i*5)%pool.length])
  if(level>=2)cards[2]=ITEMS.find(i=>i.blackMarket&&i.consumable&&i.tier===Math.min(level-1,3))
  if(level>=6)cards[2]=ITEMS.find(i=>i.blackMarket&&i.tier===4)
  const options = cards.map(i=>({
    id:i.id, name:i.name, desc:'消耗 100 微光。'+i.desc, cost:0
  }))
  options.push({name:'跳过黑市',desc:'保留微光，炼金男爵永久增加 '+hp+' 最大生命值。',cost:0})
  s.offers.push({title:'炼金男爵 · 黑市',kind:'market',hp,options})
}

function emblems(p) {
  const counts=Object.fromEntries(synergies(p).map(t=>[t.id,t.count]))
  const spareFamily=[...p.items,...(p.bench||[]).flatMap(u=>u?.items||[])]
    .filter(i=>ITEMS[i]?.emblem===0).length
  const score=i=>{
    const count=counts[i.emblem]||0
    // 家人的最后一枚纹章仍可用于附录中的六人彩蛋。
    if (i.emblem===0 && (count===5 || (count>=3 && count+spareFamily===5))) return 100
    const next=TRAITS[i.emblem].levels.find(n=>n>count)
    if (next==null) return -1
    return count+1/(next-count)
  }
  const options=ITEMS.filter(i=>i.emblem!=null).sort((a,b)=>score(b)-score(a)).slice(0,3)
    .map(({id,name,desc})=>({id,name,desc,cost:0}))
  p.season.offers.push({title:'纹章自选',kind:'emblem',options})
}

export function chooseSeason(p,i) {
  const s = p.season, offer = s?.offers?.[0]
  const option = Number.isInteger(i) && offer?.options[i]
  if (!option || (option.cost>0 && option.cost>p.gold)) return false
  if (offer.kind === 'emblem'||offer.kind==='loot') {
    p.items.push(option.id)
    if(offer.kind==='loot'&&offer.echo){
      const runes=s.runes??={}
      const echo=runes[195]??={}
      echo.repeatId=option.id
    }
  }
  else if (offer.kind==='masterwork') {
    const target=[...p.board,...(p.bench||[])].find(u=>u?.uid===offer.uid)
    const slot=target?.items.indexOf(option.id)??-1
    if(slot===-1||ITEMS[option.id]?.radiant==null) {
      // Auto-promotion or a sale while the picker was queued can invalidate
      // its target. Return the consumable instead of blocking all future loot.
      p.items.push(ITEMS.find(i=>i.name==='杰作升级').id)
    }else{
      target.items.splice(slot,1)
      p.items.push(ITEMS[option.id].radiant)
    }
  }
  else if (offer.kind === 'market') {
    if (option.id == null) {
      s.baronHp += offer.hp
      if (p.augments?.includes(99)) {
        p.gold+=6
        p.hp=Math.min(p.maxHp??100,p.hp+4)
      }
    }
    else {
      if (s.shimmer < 100) return false
      p.gold += marketBonus(s)
      s.shimmer -= 100
      p.items.push(option.id)
    }
  } else if (option.id===5) s.spare++
  else {
    if (option.id===7) {
      s.upgrades = [0,1,2,3,4,6,7]
      s.spare = Math.max(1,s.spare)
    } else s.upgrades.push(option.id)
    p.gold -= option.cost
  }
  s.offers.shift()
  syncInventory(p)
  return true
}

export function autoSeason(p) {
  while (p.season?.offers.length) {
    const {options} = p.season.offers[0]
    const index = options.findIndex(o=>!o.cost||o.cost<=p.gold)
    if (!chooseSeason(p,index)) break
  }
}

// 门槛、家人进度、战利品具体数值是本作的经济平衡参数，正文未列出。
const chestThreshold = n => 5*(n+1)*(n+2)
export function afterFight(p,result,side,opponent,isPve,stage) {
  const d = result?.season?.[side] ?? result ?? {}
  const s = p.season || initSeason(p,()=>0)
  const levels = levelsOf(p)
  p.gold += d.gold || 0
  for(const uid of d.investments??[]){
    const carrier=p.board.find(u=>u?.uid===uid)
    if(!carrier)continue
    const slot=carrier.items.findIndex(id=>ITEMS[id].name==='坚定投资器')
    if(slot<0)continue
    const tracker=s.investments??={}
    tracker[uid]=(tracker[uid]||0)+1
    if(tracker[uid]>=8){
      delete tracker[uid]
      carrier.items.splice(slot,1)
      p.items.push(ITEMS.find(i=>i.name==='钻石之手').id,ITEMS.find(i=>i.name==='英雄复制器').id)
      p.gold+=5
    }
  }
  for (const key of ['tristana','trundle']) for (const [uid,n] of Object.entries(d[key]||{})) {
    s[key][uid] = (s[key][uid]||0)+n
  }
  s.vanderHp += d.vanderHp || 0
  s.silcoAp += d.silcoAp || 0
  if (levels[0]===3) {
    s.family += 1+(d.familyAlive || 0)
    if (s.family>=10) { p.gold += 10*Math.floor(s.family/10); s.family %= 10 }
  }
  if (levels[24] && ++s.rumbleRounds%3===0) armory(p)
  if (isPve && /^[2-7]-7$/.test(stage)) emblems(p)
  s.conquest += d.conquest || 0
  while (s.conquest >= chestThreshold(s.chests)) p.gold += 2+(++s.chests)*2
  if (!isPve) {
    const id = opponent?.id ?? opponent
    if (p.streak>0 && id!=null && !s.defeated.includes(id)) s.defeated.push(id)
    s.melCasts += d.melCasts || 0
    const reward = baronRewards[(levels[6]||0)-1]
    if (reward) {
      const prev = Math.floor(s.shimmer/100)
      s.shimmer += p.streak<=-3 ? reward.losing : reward.normal
      if (Math.floor(s.shimmer/100)>prev) blackMarket(s,reward.skipHp)
    }
  }
  if (p.hp<=0 && s.melCasts>=12 && !s.melSaved) {
    p.hp = 1
    s.melSaved = true
  }
  return d.maddie ? [5] : []
}
