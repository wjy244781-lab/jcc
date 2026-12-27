import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HEROES, ITEMS, TRAITS, AUGMENTS, synergies } from '../game/content.js'
import { fight } from '../game/combat.js'
import {
  initSeason, beforeFight, afterFight, labCells, chooseSeason, autoSeason,
  prepareTraits, TraitRules
} from '../game/traits.js'

const emblem = trait=>ITEMS.find(i=>i.emblem===trait)?.id
const rune = trait=>AUGMENTS.find(i=>i.trait===trait)?.id
const level = (p,id)=>synergies(p).find(t=>t.id===id)?.level||0
const team = (ids,augments=[])=>{
  const p={board:Array(28).fill(null),gold:20,hp:50,items:[],augments,streak:0}
  ids.forEach((id,i)=>{
    if (id!=null) p.board[i]={id,uid:i+1,items:[],star:1}
  })
  initSeason(p,()=>0)
  return p
}

// 构造满档阵容，超出天然人数的档位只能由真实纹章补足。
function full(t) {
  const p=team(t.members,t.id>=29?[rune(t.id)]:[])
  let slot=t.members.length
  for (const h of HEROES) {
    if (slot>=t.levels.at(-1)) break
    if (!t.members.includes(h.id)) {
      p.board[slot]={uid:slot+1,id:h.id,items:[emblem(t.id)],star:1}
      slot++
    }
  }
  return p
}

test('全部 37 项羁绊可激活，组队必须同时满足强化和两个不同棋子',()=>{
  assert.equal(TRAITS.length,37)
  assert.equal(ITEMS[emblem(6)].name,'炼金男爵纹章')
  for (const t of TRAITS) {
    const p=full(t)
    assert.equal(level(p,t.id),t.levels.length,t.name)
    if (t.id>=29) {
      assert.equal(level({...p,augments:[]},t.id),0,t.name)
      p.board[1]={...p.board[0],uid:2}
      assert.equal(level(p,t.id),0,t.name)
    }
  }
})

test('外交官恰好 1、4 人生效，纹章、同名副本与试验格按棋盘判定',()=>{
  assert.deepEqual([1,2,3,4].map(n=>level(team(TRAITS[11].members.slice(0,n)),11)),[1,0,0,2])
  const p=team([13,13,23,0])
  assert.deepEqual(labCells(p),[])
  p.board[3].items.push(emblem(10),emblem(10))
  assert.deepEqual(labCells(p),[3,22])
  p.board[4]={id:62,items:[]}
  p.board[5]={id:50,items:[]}
  assert.deepEqual(labCells(p),[3,22,26])
})

test('六家人临时升星须满足指定 3 枚纹章，并保持对局数据原样',()=>{
  const p=team([7,12,18,48,53,62,25])
  p.board[5].star=3
  for (const index of [3,4,5]) p.board[index].items.push(emblem(0))
  const stars=()=>prepareTraits([p,team([])],()=>0)[0].board.filter(Boolean).map(u=>u.star)
  assert.deepEqual(stars(),[2,2,2,2,2,4,1])
  assert.equal(p.board[5].star,3)
  p.board[5].items=[]
  p.board[6].items=[emblem(0)]
  assert.deepEqual(stars(),[1,1,1,1,1,3,1])
})

test('极客只改战斗副本，执法官 10 没收装备但保留纹章',()=>{
  const p=team([7,10,1])
  p.board[0].items=[1,8,emblem(0)]
  p.board[1].items=[2]
  const original=structuredClone(p)
  const copy=prepareTraits([p,team([])],()=>.5)[0]
  assert.equal(copy.components,6)
  assert.equal(ITEMS[copy.board[0].items[0]].parts.includes(1),true)
  assert.equal(copy.board[1].items[0],2)
  const seized=prepareTraits([p,full(TRAITS[1])],()=>.5)[0]
  assert.deepEqual(seized.board[0].items,[emblem(0)])
  assert.deepEqual(seized.board[1].items,[])
  assert.deepEqual(p,original)
})

test('皮城学院逐档各给一件，反复上下场不重复领奖',()=>{
  const p=team([4,16,31])
  beforeFight(p,1)
  assert.deepEqual(p.items,p.season.sponsors.slice(0,1))
  const original=p.board[0]
  p.board[0]=null
  beforeFight(p,2)
  p.board[0]=original
  p.board[3]={id:45,items:[]}
  p.board[4]={id:52,items:[]}
  beforeFight(p,3)
  beforeFight(p,3)
  assert.deepEqual(p.items,p.season.sponsors)
})

test('纹章自选能补出三炼金男爵，存档后计入微光和黑市，重复成员不叠加',()=>{
  let p=team([8,20,0])
  afterFight(p,{},0,-1,true,'2-7')
  const index=p.season.offers[0].options.findIndex(i=>i.id===emblem(6))
  assert.ok(index>=0)
  assert.ok(chooseSeason(p,index))
  const badge=p.items.pop()
  p.board[0].items.push(badge)
  assert.equal(level(p,6),0)
  p.board[2].items.push(p.board[0].items.pop())
  p=JSON.parse(JSON.stringify(p))
  assert.equal(level(p,6),1)
  p.season.shimmer=85
  afterFight(p,{},0,1,false)
  assert.equal(p.season.shimmer,100)
  assert.equal(p.season.offers[0].kind,'market')
  assert.ok(chooseSeason(p,3))
  assert.equal(p.season.baronHp,20)
  p.items.push(p.board[2].items.pop())
  afterFight(p,{},0,1,false)
  assert.equal(level(p,6),0)
  assert.equal(p.season.shimmer,100)
})

test('炼金男爵 6 连败三场后按 90 微光结算，黑市跳过与兑换可跨存档',()=>{
  let p=team(TRAITS[6].members)
  p.streak=-2
  afterFight(p,{},0,1,false)
  assert.equal(p.season.shimmer,20)
  p.streak=-3
  afterFight(p,{},0,-1,true)
  assert.equal(p.season.shimmer,20)
  afterFight(p,{},0,2,false)
  assert.equal(p.season.shimmer,110)
  assert.equal(chooseSeason(p,p.season.offers[0].options.length-1),true)
  assert.equal(p.season.baronHp,150)
  assert.equal(p.season.shimmer,110)
  afterFight(p,{},0,3,false)
  p=JSON.parse(JSON.stringify(p))
  assert.equal(chooseSeason(p,1),true)
  assert.equal(ITEMS[p.items[0]].blackMarket,true)
  assert.equal(p.season.shimmer,100)
  assert.equal(chooseSeason(p,1),false)
})

test('七炼金可由六名原生成员自选纹章凑齐，常规 30，第三败起 100，取装备不加生命',()=>{
  const p=team([...TRAITS[6].members,0])
  afterFight(p,{},0,-1,true,'3-7')
  assert.equal(p.season.offers[0].options[0].id,emblem(6))
  assert.ok(chooseSeason(p,0))
  p.board[6].items.push(p.items.pop())
  assert.deepEqual(synergies(p).find(t=>t.id===6),{id:6,count:7,level:5})
  for(const streak of [1,-1,-2]){
    p.streak=streak
    afterFight(p,{},0,1,false)
  }
  assert.equal(p.season.shimmer,90)
  assert.equal(p.season.offers.length,0)
  p.streak=-3
  afterFight(p,{},0,-1,true,'4-1')
  assert.equal(p.season.shimmer,90)
  afterFight(p,{},0,1,false)
  assert.equal(p.season.shimmer,190)
  assert.equal(p.season.offers.length,1)
  assert.ok(chooseSeason(p,0))
  assert.equal(p.season.shimmer,90)
  assert.equal(p.season.baronHp,0)
  assert.ok(ITEMS[p.items[0]].blackMarket)
})

test('七炼金连续八次跳过黑市保留 800 微光，七人各增加 1760 生命，重载不重复发放',()=>{
  let p=full(TRAITS[6])
  const q=team([18])
  const hp=()=>fight(p,q,5).frames[0].units.map(u=>u.maxHp)
  const initial=hp()
  for(let round=1;round<=8;round++){
    p.streak=-2-round
    afterFight(p,{},0,1,false)
    assert.equal(p.season.offers.length,1)
    const {kind,options,hp:gain}=p.season.offers[0]
    assert.equal(kind,'market')
    assert.equal(gain,220)
    assert.equal(ITEMS[options[0].id].tier,Math.min(3,round-1))
    p=JSON.parse(JSON.stringify(p))
    assert.ok(chooseSeason(p,options.length-1))
    assert.equal(chooseSeason(p,options.length-1),false)
    assert.equal(p.season.shimmer,100*round)
    assert.equal(p.season.baronHp,220*round)
  }
  assert.deepEqual(hp().map((n,i)=>n-initial[i]),[1760,1760,1760,1760,1760,1760,1760,0])
})

test('按领取前的微光结算，800 及以上任一装备额外给 10000 金币，跳过不会发钱',()=>{
  for(const total of [799,800,825,900])for(const index of [0,1,2,3]){
    let p=full(TRAITS[6])
    p.season.shimmer=total-100
    p.streak=-3
    afterFight(p,{},0,1,false)
    p=JSON.parse(JSON.stringify(p))
    const gold=p.gold,option=p.season.offers[0].options[index]
    assert.equal(p.season.shimmer,total)
    assert.ok(chooseSeason(p,index))
    assert.equal(p.gold,gold+(index<3&&total>=800?10000:0))
    assert.equal(p.season.shimmer,total-(index<3?100:0))
    assert.equal(p.season.baronHp,index===3?220:0)
    if(index<3)assert.ok(p.items.includes(option.id))
    const saved=JSON.parse(JSON.stringify(p))
    assert.equal(chooseSeason(saved,index),false)
    assert.equal(saved.gold,p.gold)
  }
})

test('兰博武器库每三回合开放，资金不足不扣费，三星重组一次完成',()=>{
  const p=team([55])
  const play=()=>afterFight(p,{},0,1,false)
  play(); play()
  assert.equal(p.season.offers.length,0)
  play()
  p.gold=0
  assert.equal(chooseSeason(p,0),false)
  autoSeason(p)
  assert.equal(p.gold,0)
  assert.equal(p.season.spare,1)
  p.board[0].star=3
  p.gold=20
  play(); play(); play()
  assert.equal(chooseSeason(p,0),true)
  assert.equal(p.gold,10)
  assert.equal(p.season.upgrades.includes(7),true)
})

test('纹章选择优先补足场上羁绊，每次只能拿一个，可再次领取同种纹章',()=>{
  const p=team([7,12,18,48,53,62])
  for (const [i,stage] of ['2-7','3-7','4-7'].entries()) {
    assert.equal(synergies(p).find(t=>t.id===0).count,3+i)
    afterFight(p,{},0,-1,true,stage)
    assert.equal(p.season.offers.length,1)
    assert.equal(p.season.offers[0].options.length,3)
    assert.equal(p.season.offers[0].options[0].id,emblem(0))
    assert.equal(chooseSeason(p,0),true)
    assert.equal(chooseSeason(p,0),false)
    p.board[3+i].items.push(p.items.pop())
  }
  assert.equal(synergies(p).find(t=>t.id===0).count,6)
  assert.ok(prepareTraits([p,team([])],()=>0)[0].board.filter(Boolean).every(u=>u.star===2))
})

test('梅尔仅累计玩家对战施法，首次濒死保留 1 血，永久成长与奖励分开结算',()=>{
  const p=team([61,18,46,1,2])
  afterFight(p,{melCasts:10},0,-1,true)
  assert.equal(p.season.melCasts,0)
  afterFight(p,{melCasts:11,vanderHp:30,silcoAp:6,conquest:9},0,1,false)
  assert.equal(p.season.chests,0)
  p.hp=-4
  const reward=afterFight(p,{melCasts:1,conquest:1,maddie:true},0,1,false)
  assert.equal(p.season.chests,1)
  assert.equal(p.season.vanderHp,30)
  assert.equal(p.season.silcoAp,6)
  assert.deepEqual(reward,[5])
  assert.equal(p.hp,1)
  p.hp=0
  afterFight(p,{melCasts:2},0,1,false)
  assert.equal(p.hp,0)
})

test('家人与危险人物分别结算，执法官按每人的最大生命值获得护盾',()=>{
  const initial=p=>fight(p,team([0])).frames[0].units.filter(u=>!u.side)
  const ordinary=initial(team([7,12,18]))
  assert.deepEqual(ordinary.map(u=>u.maxMana),[63,46,35])
  const paired=initial(team([7,12,18,46],[rune(31)]))
  assert.deepEqual(paired.map(u=>u.maxMana),[90,46,35,80])
  assert.deepEqual(paired.map(u=>u.shield),[350,0,0,350])
  for (const u of initial(team([5,9]))) assert.equal(u.shield,Math.round(u.maxHp*.12))
})

test('试验格成员共享蒙多生命加成和纹章，阵亡或 8 秒生成每人一个复制体',()=>{
  const a=team([23,36,13,50,47])
  a.board[22]={id:4,uid:23,items:[emblem(10)],star:1}
  const p=team([9,5,34,39,48,53,60,61,62])
  const r=fight(a,p,27)
  const initial=r.frames[0].units.filter(u=>!u.side && !u.summon)
  assert.equal(initial.find(u=>u.id===50).maxHp,HEROES[50].hp+450+120)
  assert.equal(initial.find(u=>u.id===4).maxHp,HEROES[4].hp+ITEMS[emblem(10)].stats.hp+450+120)
  assert.equal(initial.find(u=>u.id===47).maxHp,HEROES[47].hp)
  const clones=r.stats.filter(u=>u.name?.endsWith('复制体'))
  assert.equal(clones.length,2)
  for (const clone of clones) {
    const source=initial.find(u=>u.id===clone.id)
    const active=r.frames.find(f=>f.units[clone.key].hp>0)
    assert.ok(active.t<=8)
    assert.equal(active.units[clone.key].maxHp,Math.round(source.maxHp*.4))
  }
})

test('本可发生之事按实际施法与阵亡永久成长，换下希尔科后仍保留生命',()=>{
  const p=team([18,46],[rune(35)])
  const r=fight(p,team([0,1,2,9,10,22,35,40]))
  const casts=r.stats.find(u=>u.id===46).casts
  assert.ok(casts>0)
  assert.equal(r.season[0].vanderHp,casts*30)
  assert.equal(r.season[0].silcoAp,6)
  afterFight(p,r,0,1,false)
  p.board[1]=null
  assert.equal(fight(p,team([1])).frames[0].units[0].maxHp,HEROES[18].hp+casts*30)
})

test('监察的半血边界、迅击战士的攻速区间和狙神距离按当前档计算',()=>{
  const rules=new TraitRules({gap:()=>4},[])
  const a={tiers:{15:2,16:3,19:2},maxHp:100,hp:51}
  assert.equal(rules.reduction(a),45)
  a.hp=50
  assert.equal(rules.reduction(a),25)
  assert.equal(rules.speed(a,a),70)
  assert.equal(rules.amp(a,a),75)
})

test('全部 37 项羁绊按最高档执行，记录与跳过动画不改变结算，战斗副本不影响备战',()=>{
  for (const t of TRAITS) {
    const a=full(t), b=team([9,21,36,30,43,52,44])
    const original=structuredClone(a)
    const report=fight(a,b,17)
    const quick=fight(a,b,17,false)
    assert.equal(report.winner,quick.winner,t.name)
    assert.deepEqual(report.stats,quick.stats,t.name)
    assert.deepEqual(report.season,quick.season,t.name)
    assert.deepEqual(a,original,t.name)
    for (const frame of report.frames) for (const u of frame.units) {
      for (const key of ['hp','maxHp','mana','maxMana','shield']) assert.ok(Number.isFinite(u[key]),t.name+' '+key)
      assert.ok(u.hp>=0 && u.hp<=u.maxHp && u.shield>=0,t.name)
    }
    if (t.id===7) assert.ok(report.stats.some(r=>r.name==='赛恩'))
    if (t.id===4) assert.ok(report.frames[0].units.filter(u=>u.side===1 && !u.summon).every(u=>u.stun))
  }
})

test('火箭、通缉和极客转换累积由实际战斗记录，不受是否播放录像影响',()=>{
  for(const id of [90,92]){
    const p=team([22,23],[id-1]),q=team([18])
    q.board[0].star=3
    q.board[0].items=[38,38,38]
    const result=fight(p,q,22)
    const count=result.frames.flatMap(f=>f.events).filter(e=>e.type==='attack'&&e.from<2&&e.attackNo%5===0).length
    assert.ok(count>0)
    assert.equal(result.season[0].augment.rockets,count)
    assert.deepEqual(fight(p,q,22,false).season,result.season)
  }
  const p=team([9,5],[104])
  p.board[1].star=3
  assert.equal(fight(p,team([4]),11).season[0].augment.wanted,1)
  const scrap=team([7,10],[120])
  scrap.board[0].items=[0,1]
  assert.equal(fight(scrap,team([4]),12).season[0].augment.scrap,1)
})
test('物竞天择在特殊试验格献祭，九极客生成对应光明装备且局外原物不变',()=>{
  const p=team([],[106])
  p.board[3]={id:13,uid:1,star:1,items:[]}
  p.board[22]={id:23,uid:2,star:1,items:[]}
  p.board[24]={id:50,uid:3,star:1,items:[]}
  const result=fight(p,team([4]))
  assert.equal(result.frames[0].units[2].hp,0)
  assert.equal(result.frames[0].units[0].maxHp,Math.round(HEROES[13].hp*1.12)+100+120)
  const q=full(TRAITS[3])
  q.board[0].items=[0,1,8]
  const prepared=prepareTraits([q,team([])],()=>0)[0]
  assert.equal(prepared.converted,2)
  assert.ok(prepared.board[0].items.every(id=>ITEMS[id].category==='光明装备'))
  assert.deepEqual(q.board[0].items,[0,1,8])
})
