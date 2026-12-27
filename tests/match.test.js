import test from 'node:test'
import assert from 'node:assert/strict'
import { HEROES, ITEMS, AUGMENTS, TRAITS } from '../game/content.js'
import { createMatch, act, rapidRoll, POOL_SIZES, ENCOUNTERS, ROUND_LIMIT, sellValue, recipe, odds, xpNeed, income, mutationTargets, sortShop } from '../game/match.js'

const save = g => JSON.parse(JSON.stringify(g))
const units = p => p.board.concat(p.bench).filter(Boolean)
const run = (g,...args) => assert.equal(act(g,...args), null, args.join(' '))
function reject(g,...args) {
  const before = JSON.stringify(g)
  assert.equal(typeof act(g,...args), 'string')
  assert.equal(JSON.stringify(g), before)
}

function validate(g) {
  const reservations = [...g.pool], uids = new Set()
  assert(g.pool.every(n => n >= 0 && Number.isInteger(n)))
  assert.equal(g.players.length, 8)
  for (const p of g.players) {
    assert.equal(p.board.length,28)
    assert.equal(p.bench.length,9)
    assert(p.board.filter(Boolean).length <= p.capacity)
    assert.equal(p.capacity,p.level+p.gearBonus)
    assert(p.level <= 10 && (p.level === 10 ? p.xp === 0 : p.xp < xpNeed(p.level)))
    assert(p.gold >= 0 && p.hp >= 0 && p.hp <= p.maxHp)
    assert.equal(new Set(p.augments).size, p.augments.length)
    for (const u of [...units(p),...p.season.storage||[],p.season.away].filter(Boolean)) {
      assert(!uids.has(u.uid))
      uids.add(u.uid)
      assert(u.star >= 1 && u.star <= 4)
      assert(u.items.reduce((n,id)=>n+ITEMS[id].slots,0)<=3)
      assert(u.items.filter(id => ITEMS[id].category==='基础装备').length <= 1)
      if (p.hp > 0) reservations[u.id] += u.copies??3 ** (u.star-1)
    }
    if (p.hp > 0) p.shop.forEach((id,i)=>{if(id!=null) reservations[id]+=p.shopStars[i]===2?3:1})
  }
  if (g.choice?.type === 'draft') for (const {id} of g.choice.options) reservations[id]++
  assert.deepEqual(reservations, HEROES.map(h => POOL_SIZES[h.cost]))
}

function emptyPlayer(g, p) {
  for (const u of units(p)) g.pool[u.id] += 3 ** (u.star-1)
  for (const id of p.shop) if (id != null) g.pool[id]++
  p.shop.fill(null)
  p.board.fill(null)
  p.bench.fill(null)
  p.items = []
}

function reserve(g, id, star = 1, items = [], mutation = null) {
  g.pool[id] -= 3 ** (star-1)
  return {uid:g.uid++,id,star,items,mutation}
}

test('same seeds, different encounters and save/reload across both replay boundaries', () => {
  const g = createMatch('云栖', 'normal', '测试弈师')
  assert.deepEqual(g, createMatch('云栖','normal','测试弈师'))
  assert.equal(new Set(g.players.slice(1).map(p => p.plan)).size,7)
  assert.equal(new Set(g.players.slice(1).map(p => p.style)).size,7)
  const seen = new Set()
  for (let seed = 0; seed < 128; seed++) {
    const opening = createMatch(seed)
    validate(opening)
    seen.add(opening.encounter.id)
    const p=opening.players[0]
    assert.equal(opening.stage,'1-2')
    assert.equal(p.level,2)
    assert.equal(p.gold,200)
    assert.ok(opening.players.slice(1).every(bot=>bot.gold<200))
    assert.equal(p.hp,100)
    if(opening.encounter.id===0)assert.deepEqual(opening.quality,[2,2,2])
    if(opening.encounter.id===1)assert.deepEqual(opening.quality,[3,3,3])
    if(opening.encounter.id===2)assert.equal(opening.quality[0],3)
    if(opening.encounter.id===3)assert.equal(opening.quality[2],3)
    if(opening.encounter.id===6)assert.equal(p.season.offers.length,2)
    if(opening.encounter.id===7)assert(p.season.offers[0].options.every(o=>ITEMS[o.id].category==='神器'))
    if(opening.encounter.id===8){
      const marks=p.season.dummies[0].items.map(i=>ITEMS[i].emblem)
      assert.equal(new Set(marks).size,3)
      assert(marks.some(t=>t<12)&&marks.some(t=>t>=12))
    }
  }
  assert.equal(seen.size,ENCOUNTERS.length)
  let resume = save(g)
  for (let i = 0; i < 5; i++) {
    if (g.choice) { run(g,'choose',0); run(resume,'choose',0) }
    run(g,'start')
    run(resume,'start')
    assert.deepEqual(save(g),save(resume))
    resume = save(resume)
    run(g,'next')
    run(resume,'next')
    assert.deepEqual(save(g), save(resume))
    validate(resume)
  }
})

test('full bench accepts immediate double merge and preserves the awakened copy, equipment and pool', () => {
  const g = createMatch(173)
  const p = g.players[0]
  emptyPlayer(g,p)
  p.board[5] = reserve(g,0,1,[0,12])
  p.bench[0] = reserve(g,0,1,[1])
  p.bench[1] = reserve(g,0,2,[13],0)
  const uid = p.bench[1].uid
  p.bench[2] = reserve(g,0,2,[14])
  for (let i=3; i<9; i++) p.bench[i] = reserve(g,i)
  p.shop[0] = 0
  p.shop[1] = 1
  g.pool[0]--
  g.pool[1]--
  validate(g)
  reject(g,'buy',1)
  const gold = p.gold
  run(g,'buy',0)
  assert.deepEqual(g.achievements,{stars:1, destiny:0, forge:1})
  assert.equal(p.board[5].star,3)
  assert.equal(p.board[5].uid,uid)
  assert.equal(p.board[5].mutation,0)
  assert.equal(p.bench.filter(Boolean).length,6)
  assert.equal(p.board[5].items.length,3)
  assert.deepEqual([...p.board[5].items, ...p.items].sort(), [recipe(0,1),12,13,14].sort())
  assert.equal(sellValue(p.board[5]),9)
  validate(g)
  run(g,'sell',5)
  assert.equal(p.gold,gold-1+9)
  assert.equal(p.items.length,4)
  validate(g)
})

test('equipment recipes are symmetric, partial gear can combine in the final slot, invalid commands are atomic', () => {
  const g = createMatch(2), p = g.players[0]
  const pos = p.board.findIndex(Boolean), u = p.board[pos]
  const results = new Set()
  const components=ITEMS.filter(i=>i.category==='基础装备').map(i=>i.id)
  for (const i of components) for (const j of components.filter(x=>x>=i)) {
    p.items = [i,j]
    run(g,'combine',1,0)
    assert.deepEqual(p.items,[recipe(j,i)])
    assert.deepEqual(ITEMS[p.items[0]].parts,[i,j])
    results.add(p.items[0])
  }
  assert.equal(results.size,55)
  assert.equal(g.achievements.forge,55)
  p.items = [8,9,1,0,10]
  reject(g,'combine',1,2)
  reject(g,'combine',2,2)
  for (let i=0; i<4; i++) run(g,'equip',0,pos)
  assert.deepEqual(u.items,[8,9,recipe(1,0)])
  assert.equal(g.achievements.forge,56)
  reject(g,'equip',0,pos)
  p.gold = 2
  run(g,'unequip',pos,0)
  assert.equal(p.gold,0)
  assert.deepEqual(p.items,[10,8])
  reject(g,'unequip',pos,0)
  reject(g,'xp')
  reject(g,'buy',0)
  reject(g,'move',pos,37)
  reject(g,'sell',-1)
  reject(g,'next')
  reject(g,'unknown')
})

test('a six-cost champion counts for the profile only when deployed, not while benched', () => {
  const g = createMatch(31,'hard'), p = g.players[0]
  emptyPlayer(g,p)
  const rare = HEROES.find(h => h.cost === 6)
  for (let i = 0; i < p.capacity; i++) p.board[i] = reserve(g,i)
  p.bench[0] = reserve(g,rare.id)
  run(g,'start')
  assert.deepEqual(g.achievements,{stars:0, destiny:0, forge:0})
  run(g,'next')
  run(g,'move',28,0)
  run(g,'start')
  assert.deepEqual(g.achievements,{stars:0, destiny:1, forge:0})
  validate(g)
})

test('swap, field cap, automatic deployment, locked shop, free reroll and capped experience', () => {
  const g = createMatch(87), p = g.players[0]
  emptyPlayer(g,p)
  p.level=p.capacity=3
  p.board[0] = reserve(g,0)
  p.board[1] = reserve(g,1)
  p.board[2] = reserve(g,2)
  p.bench[0] = reserve(g,31)
  reject(g,'move',28,4)
  run(g,'move',28,1)
  assert.equal(p.board[1].id,31)
  assert.equal(p.bench[0].id,1)
  run(g,'move',1,29)
  p.freeRolls = 1
  const start = p.gold
  run(g,'roll')
  assert.equal(p.gold,start)
  run(g,'roll')
  assert.equal(p.gold,start-2)
  run(g,'lock')
  const shop = [...p.shop]
  run(g,'start')
  assert.equal(p.board.filter(Boolean).length,3)
  assert.equal(p.bench.filter(Boolean).length,1)
  assert.equal(p.board.filter(Boolean).some(u => u.id === 31),true)
  reject(g,'start')
  reject(g,'roll')
  run(g,'next')
  assert.deepEqual(p.shop,shop)
  assert(p.locked)
  run(g,'roll')
  assert(!p.locked)
  p.gold = 500
  while (p.level < 10) run(g,'xp')
  reject(g,'xp')
  assert.equal(p.xp,0)
  assert.equal(p.level,p.capacity)
  validate(g)
})

test('1-2 至 2-1 收入、升级、共享卡池与胜利金币先计入利息',()=>{
  assert.deepEqual(POOL_SIZES,[0,30,25,18,10,9,9])
  assert.deepEqual(Array.from({length:10},(_,i)=>xpNeed(i+1)),[2,2,6,10,20,36,48,76,84,0])
  const g=createMatch(11),p=g.players[0]
  for(const [i,stage] of ['1-2','1-3','1-4','2-1'].entries()){
    assert.equal(g.stage,stage)
    assert.equal(income(p).base,[2,3,4,5][i])
    if(i<3){
      run(g,'start')
      assert.equal(income(p).interest,5)
      assert.equal(g.battle.rewards.gold,[7,8,9][i])
      run(g,'next')
    }
  }
  assert.equal(p.level,3)
  assert.equal(p.xp,4)
  p.gold=39
  assert.deepEqual(income(p,3,1),{base:5,streak:1,interest:4,gold:10})
  for(const [i,n] of [0,0,0,1,1,2,3,3].entries()){
    assert.equal(income(p,i).streak,n)
    assert.equal(income(p,-i).streak,n)
  }
})
test('各级五档概率总和 100%，六费另判，常规 4-6 起，愿景 4-1 起',()=>{
  for (const stage of ['1-2','4-5','4-6','6-2']) for(let i=1;i<=10;i++){
    const rates=odds(i,stage)
    assert.equal(rates.length,6)
    assert.equal(rates.slice(0,5).reduce((a,b)=>a+b),100)
    assert(rates.every(n=>n>=0))
  }
  assert.deepEqual(odds(7),[19,30,40,10,1,0])
  assert.deepEqual(odds(8),[18,25,32,22,3,0])
  assert.deepEqual(odds(9),[15,20,25,30,10,0])
  assert.equal(odds(10,'4-5')[5],0)
  assert(odds(5,'4-6')[5]>0)
  assert(odds(10,'4-6')[5]>odds(9,'4-6')[5])
  assert.equal(odds(7,'3-7',14)[5],0)
  assert(odds(7,'4-1',14)[5]>0)
  for(const stage of ['4-6','5-3','6-7']) {
    assert(Math.abs(odds(7,stage,14)[5]-odds(7,stage)[5]*3)<1e-8)
  }
  assert.equal(Math.round((odds(7,'6-1')[5]-odds(7,'5-7')[5])*10),11)
  assert.equal(Math.round((odds(7,'6-2')[5]-odds(7,'6-1')[5])*10),1)
})
function award(g,no){
  g.phase='choice'
  g.choice={type:'augment',options:[no-1],skipped:[]}
  run(g,'choose',0)
}
test('全部在用强化选择后存档与卡池守恒，英雄和组队按资料发放',()=>{
  for(const a of AUGMENTS.filter(a=>a.active)){
    const g=createMatch(11)
    const p=g.players[0]
    p.gold=80
    p.hp=90
    const before=save(p)
    award(g,a.id+1)
    assert.equal(p.augments[0],a.id)
    if(a.effect==='hero'||a.effect==='team'){
      const roster=a.hero!=null?[a.hero]:TRAITS[a.trait].members
      const copies=(q,id)=>units(q).reduce((n,u)=>n+(u.id===id?3**(u.star-1):0),0)
      for(const id of roster){
        const qty = a.hero===30 ? 2 : [31,35].includes(a.trait) && id===roster[0] ? 3 : 1
        assert.equal(copies(p,id)-copies(before,id),qty,a.name)
      }
      if(a.hero!=null)assert.ok(p.season.heroAugments.includes(a.hero))
      if(a.trait===30)assert.equal(ITEMS[p.items.at(-1)].name,'珠光护手')
      if(a.trait===35)assert.equal(ITEMS[p.items.at(-1)].name,'朔极之矛')
    }
    validate(g)
    assert.deepEqual(save(g).players[0].shop,p.shop)
  }
})

test('stage events, odd lobby mirror, prizes, shared draft and mutation rerolls', () => {
  let g = createMatch(11)
  const events = []
  for (let round=1; round<=21; round++) {
    const p = g.players[0]
    // Guarantee every event is reached even if our unmodified starter keeps losing.
    for (const q of g.players) if (q.hp > 0) q.hp = 100
    if (round === 3) {
      const forced = g.players[7]
      emptyPlayer(g,forced)
      forced.hp = 1
    }
    if (g.choice) {
      const c = g.choice
      events.push([g.stage,c.type])
      reject(g,'start')
      reject(g,'choose',-1)
      if (c.type === 'augment') {
        assert(c.options.every(id=>AUGMENTS[id].tier===c.tier&&AUGMENTS[id].active))
        const prior = [...c.options]
        run(g,'rerollChoice',1)
        assert(!prior.includes(c.options[1]))
        reject(g,'rerollChoice',1)
        assert(c.options.every(id=>AUGMENTS[id].tier===c.tier))
        run(g,'choose',1)
      } else if (c.type === 'draft') {
        assert(c.options.length >= 2)
        const {item} = c.options[0]
        reject(g,'rerollChoice',0)
        run(g,'choose',0)
        assert(p.items.includes(item))
        assert.equal(g.turn,5)
      } else {
        assert.equal(c.options.length,1)
        p.gold+=12
        const prior=[...c.options],gold=p.gold
        for(let i=0;i<12;i++){
          run(g,'rerollChoice')
          assert(!prior.includes(c.options[0]))
          prior.push(c.options[0])
        }
        assert.equal(p.gold,gold-12)
        reject(g,'choose',0,-1)
        const pos=mutationTargets(p,c.options[0])[0]
        run(g,'choose',0,pos)
        assert.equal((p.season.away||p.board.concat(p.bench)[pos]).mutation,c.options[0])
      }
    }
    validate(g)
    run(g,'start')
    const b = g.battle
    assert.equal(b.outcomes.filter(Boolean).length, g.players.filter(q => q.hp).length)
    if (!g.pve) {
      assert.equal(b.results.filter(r => r.ghost).length,1)
      assert.equal(b.results.find(r => r.ghost).damageB,0)
    }
    for (const result of b.results) {
      assert.equal(result.damageA,result.winner===0?0:4)
      assert.equal(result.damageB,result.ghost||g.pve||result.winner===1?0:4)
    }
    const {gold,hp} = p
    run(g,'next')
    if(!p.augments.length)assert.equal(p.gold,gold+b.rewards.gold)
    assert.equal(p.hp, hp-b.damage)
    validate(g)
    g = save(g)
  }
  assert.deepEqual(events,[
    ['2-1','augment'],['2-4','draft'],['3-2','augment'],['3-4','draft'],
    ['4-2','augment'],['4-4','draft'],['4-6','mutation']
  ])
})

test('第八阶段以后仍然固定扣四血，平局双方各扣四血，超长对局按排名结算',()=>{
  const g=createMatch(17)
  g.pve=false
  g.round=ROUND_LIMIT
  g.stage='34-5';g.tier=34;g.turn=5
  g.pairs=[{a:0,b:1},{a:2,b:3},{a:4,b:5},{a:6,b:7}]
  for (const p of g.players) emptyPlayer(g,p)
  for (const slot of [0,1,2]) g.players[2].board[slot]=reserve(g,slot)
  g.players[2].level=g.players[2].capacity=3
  g.players[1].wins=2
  run(g,'start')
  const [tie,win]=g.battle.results
  assert.deepEqual([tie.winner,tie.damageA,tie.damageB],[-1,4,4])
  assert.deepEqual([win.winner,win.damageA,win.damageB],[0,0,4])
  run(g,'next')
  assert.equal(g.phase,'end')
  assert.equal(g.tiebreak,true)
  assert.deepEqual(g.players.slice(0,4).map(p=>p.hp),[96,96,100,96])
  assert.deepEqual(g.ranking,[2,1,0,3,4,5,6,7])
  assert.deepEqual(g.ranking.map(i=>g.players[i].rank),[1,2,3,4,5,6,7,8])
})

test('all difficulties produce an eight-place final table after player elimination', () => {
  for (const difficulty of ['easy','normal','hard']) {
    const g = createMatch('排位验证',difficulty)
    while (g.phase !== 'end') {
      assert(g.round < 75)
      validate(g)
      if (g.choice) run(g,'choose',0,g.choice.type==='mutation'?mutationTargets(g.players[0],g.choice.options[0])[0]:0)
      run(g,'start')
      validate(g)
      run(g,'next')
    }
    validate(g)
    assert(g.placement > 1)
    assert.equal(g.placement,g.players[0].rank)
    assert.equal(g.history.length,g.round)
    assert.equal(g.lastBattle.stage,g.stage)
    assert.deepEqual(g.ranking.map(i => g.players[i].rank), [1,2,3,4,5,6,7,8])
    reject(g,'next')
  }
})

test('永久攻击成长合成时继承，出售时清除',()=>{
  for(const [id,key] of [[22,'tristana'],[10,'trundle']]) {
    const g=createMatch(32),p=g.players[0]
    emptyPlayer(g,p)
    p.board[0]=reserve(g,id)
    p.bench[0]=reserve(g,id)
    p.season[key]={[p.board[0].uid]:1.25,[p.bench[0].uid]:2.5}
    p.shop[0]=id
    g.pool[id]--
    run(g,'buy',0)
    assert.deepEqual(p.season[key],{[p.board[0].uid]:3.75})
    run(g,'sell',0)
    assert.deepEqual(p.season[key],{})
    validate(g)
  }
})

test('自选纹章等赛季选项支持存档后选择，重复点击不重复发放',()=>{
  const g=createMatch(123),p=g.players[0]
  const id=ITEMS.find(i=>i.emblem===0).id
  p.season.offers=[{kind:'emblem',title:'纹章自选',options:[{id,cost:0}]}]
  const resumed=save(g)
  reject(resumed,'season',-1)
  run(resumed,'season',0)
  assert.deepEqual(resumed.players[0].items,[...p.items,id])
  reject(resumed,'season',0)
})

test('杰斯锻炉可独立布置，不占人口，存读档后仍生效',()=>{
  const g=createMatch(3), p=g.players[0]
  emptyPlayer(g,p)
  p.board[24]=reserve(g,52)
  reject(g,'forgeCell',3,16)
  reject(g,'forgeCell',24,24)
  reject(g,'forgeCell',24,28)
  run(g,'forgeCell',24,16)
  run(g,'forgeCell',24,-1)
  assert.equal(p.board[24].forgeCell,undefined)
  run(g,'forgeCell',24,21)
  const resumed=save(g)
  run(resumed,'start')
  const forge=resumed.battle.frames[0].units.find(u=>u.name==='海克斯科技锻炉')
  assert.equal(forge.pos,49)
  assert.equal(forge.maxHp,600)
  assert.equal(p.board.filter(Boolean).length,1)
  validate(resumed)
})

test('冠冕在背包生效，穿戴不重复增加人口，手套占满装备栏，拆卸器退回原物品',()=>{
  const g=createMatch(11),p=g.players[0]
  const pos=p.board.findIndex(Boolean)
  p.items=[44,45,41,188,46,46]
  run(g,'combine',0,1)
  assert.equal(p.capacity,3)
  run(g,'equip',0,pos)
  assert.equal(p.capacity,3)
  reject(g,'equip',0,pos)
  run(g,'equip',1,pos)
  assert.equal(p.capacity,3)
  run(g,'equip',0,pos)
  reject(g,'equip',0,pos)
  p.items.push(188)
  run(g,'equip',p.items.length-1,pos)
  run(g,'equip',0,pos)
  reject(g,'equip',0,pos)
  validate(g)
})

test('玩家商店按费用升序，锁店、售空格、同费顺序和二星库存保持一致',()=>{
  const g=createMatch(11),p=g.players[0]
  emptyPlayer(g,p)
  p.shop=[53,16,null,60,15]
  p.shopStars=[1,2,1,1,1]
  p.shop.forEach((id,i)=>{if(id!=null)g.pool[id]-=p.shopStars[i]===2?3:1})
  p.locked=true
  sortShop(p)
  assert.deepEqual(p.shop,[16,15,null,53,60])
  assert.deepEqual(p.shopStars,[2,1,1,1,1])
  assert.equal(p.locked,true)
  validate(g)
  run(g,'buy',0)
  assert.equal(p.bench[0].id,16)
  assert.equal(p.bench[0].star,2)
  assert.deepEqual(p.shop,[null,15,null,53,60])
  validate(g)
  p.level=p.capacity=9
  p.gold=200
  for(let n=0;n<40;n++){
    run(g,'roll')
    const costs=p.shop.map(id=>HEROES[id].cost)
    assert.deepEqual(costs,costs.toSorted((a,b)=>a-b))
    validate(g)
  }
})

test('连刷保住第一刷和新刷出的每张六费，扣款、合成和库存与逐张手买一致',()=>{
  const g=createMatch(21339),p=g.players[0]
  p.level=p.capacity=10
  g.stage='7-1'
  g.encounter=ENCOUNTERS[14]
  p.gold=300
  for(let n=0;n<4;n++)run(g,'roll')
  assert.ok(p.shop.some(id=>HEROES[id].cost===6))
  const manual=save(g),q=manual.players[0]
  let multi=false
  for(let n=0;n<10;n++){
    const bought=[]
    const collect=()=>{
      q.shop.forEach((id,i)=>{
        if(HEROES[id]?.cost!==6)return
        bought.push(id)
        run(manual,'buy',i)
      })
    }
    collect()
    run(manual,'roll')
    collect()
    const result=rapidRoll(g)
    assert.deepEqual(result,{bought,refreshed:true,held:null})
    multi ||= bought.length>=2
    assert.deepEqual(save(g),save(manual))
    validate(g)
  }
  assert.ok(multi)
  assert.ok(units(p).some(u=>HEROES[u.id].cost===6&&u.star===2))
})

test('连刷遇到金币不足会保留未买下的六费，不再收费或消耗免费刷新',()=>{
  const g=createMatch(21339),p=g.players[0]
  emptyPlayer(g,p)
  p.shop[3]=60;p.shop[4]=61
  g.pool[60]--;g.pool[61]--
  p.gold=6;p.freeRolls=1
  const first=rapidRoll(g)
  assert.deepEqual(first.bought,[60])
  assert.equal(first.held.id,61)
  assert.equal(p.gold,0)
  assert.equal(p.shop[4],61)
  assert.equal(p.freeRolls,1)
  const before=JSON.stringify(g)
  assert.match(rapidRoll(g).held.error,/金币不足/)
  assert.equal(JSON.stringify(g),before)
  p.gold=6
  const next=rapidRoll(g)
  assert.deepEqual(next.bought,[61])
  assert.equal(next.refreshed,true)
  assert.equal(p.freeRolls,0)
  assert.equal(p.gold,0)
  validate(g)
})

test('满席连刷优先升星腾位，不能合成时不卖棋子也不刷走六费',()=>{
  const g=createMatch(21339),p=g.players[0]
  emptyPlayer(g,p)
  p.bench=p.bench.map((_,i)=>reserve(g,i<2?61:i))
  p.shop[3]=62;p.shop[4]=61
  g.pool[62]--;g.pool[61]--
  p.gold=14
  const r=rapidRoll(g)
  assert.deepEqual(r.bought,[61,62])
  assert.equal(p.bench[0].star,2)
  assert.equal(p.bench[1].id,62)
  assert.equal(p.gold,0)
  validate(g)
  p.gold=30
  g.pool[p.shop[4]]++
  p.shop[4]=60
  g.pool[60]--
  const before=JSON.stringify(g)
  assert.match(rapidRoll(g).held.error,/备战席已满/)
  assert.equal(JSON.stringify(g),before)
  validate(g)
})

test('连刷仅余一格时，先买同一商店里的两张同名六费合成，再买另一张',()=>{
  const g=createMatch(21339),p=g.players[0]
  emptyPlayer(g,p)
  p.bench=p.bench.map((_,i)=>i===8?null:reserve(g,i===0?61:i))
  p.shop=[null,null,62,61,61]
  g.pool[62]--;g.pool[61]-=2
  p.gold=20
  assert.deepEqual(rapidRoll(g).bought,[61,61,62])
  assert.equal(p.bench[0].star,2)
  assert.equal(p.bench[8].id,62)
  assert.equal(p.gold,0)
  validate(g)
})

test('仅够买牌时优先六费，不能额外扣刷新费或越过战斗限制',()=>{
  const g=createMatch(21339),p=g.players[0]
  emptyPlayer(g,p)
  p.shop[4]=62;g.pool[62]--
  p.gold=6
  const state=g.rng
  const r=rapidRoll(g)
  assert.deepEqual(r.bought,[62])
  assert.equal(r.refreshed,false)
  assert.match(r.error,/刷新需要/)
  assert.equal(g.rng,state)
  assert.equal(p.gold,0)
  validate(g)
  run(g,'start')
  const before=JSON.stringify(g)
  assert.ok(rapidRoll(g).error)
  assert.equal(JSON.stringify(g),before)
})

test('四费增援、星夜和操纵商店处理真实的商店预留量',()=>{
  const g=createMatch(11),p=g.players[0]
  p.shop.forEach(id=>g.pool[id]++)
  p.shop.fill(null)
  p.shop[0]=40
  g.pool[40]--
  award(g,79)
  run(g,'buy',0)
  assert.equal(p.bench[0].star,2)
  validate(g)
  run(g,'sell',28)
  award(g,201)
  p.gold=100
  for(let i=0;i<40&&!p.shopStars.includes(2);i++)run(g,'roll')
  const i=p.shopStars.indexOf(2)
  assert.notEqual(i,-1)
  validate(g)
  run(g,'buy',i)
  assert.equal(p.bench[0].star,2)
  award(g,61)
  run(g,'roll')
  assert(p.shop.every(id=>HEROES[id].cost===3))
  validate(g)
})

test('3-5 发条猴子稳定给 25 金币、4 散件、杰作升级，刷新页面不重复发放',()=>{
  const g=createMatch(3),p=g.players[0]
  assert.equal(g.encounter.id,9)
  for(let i=0;i<16;i++) {
    p.hp=p.maxHp
    if(g.choice)run(g,'choose',0)
    run(g,'start')
    if(g.stage==='3-5'){
      const {gold,base,streak,interest,win,items}=g.battle.rewards
      assert.equal(gold-base-streak-interest-win,25)
      assert.equal(items.filter(id=>id<8).length,4)
      assert.equal(items.filter(id=>id===192).length,1)
      const restored=save(g)
      run(g,'next')
      run(restored,'next')
      assert.deepEqual(save(restored),save(g))
      return
    }
    run(g,'next')
  }
  assert.fail('未抵达 3-5')
})

test('假装摸鱼三场后恢复操作发成装锻造器，运力不足暂存八格后恢复',()=>{
  const g=createMatch(11),p=g.players[0]
  award(g,161)
  reject(g,'roll')
  reject(g,'buy',0)
  for(let i=0;i<3;i++){run(g,'start');run(g,'next')}
  assert.equal(p.idle,false)
  assert.equal(p.season.offers.filter(o=>o.title.includes('假装摸鱼')).length,2)
  award(g,4)
  let savedId
  for(let i=0;i<16;i++) {
    if(g.choice)run(g,'choose',0)
    p.hp=p.maxHp
    if(g.stage==='3-1'){
      assert(p.season.storage.some(u=>u?.uid===savedId))
      assert.equal(p.benchLimit,1)
      reject(g,'move',p.board.findIndex(Boolean),31)
    }
    if(g.stage==='4-1'){
      assert.equal(p.benchLimit,9)
      assert.equal(p.bench[8]?.uid,savedId)
      return
    }
    run(g,'start')
    if(g.stage==='2-7'){
      // Add the spare after deployment, before the next stage closes the slots.
      const spare=reserve(g,27)
      savedId=spare.uid
      p.bench[8]=spare
    }
    run(g,'next')
  }
  assert.fail('未抵达 4-1')
})

test('学术研究保留原始成装和赞助装，打捞桶拆普通成装并保留纹章',()=>{
  const g=createMatch(11),p=g.players[0]
  award(g,85)
  p.items=[0,1]
  run(g,'combine',0,1)
  const options=p.season.offers[0].options.map(o=>o.id)
  assert.deepEqual(options,[...new Set([recipe(0,1),...p.season.sponsors])])
  assert.equal(p.items.length,0)
  run(g,'season',0)
  assert.deepEqual(p.items,[recipe(0,1)])
  award(g,141)
  const pos=p.board.findIndex(Boolean)
  p.items=[recipe(0,1),46]
  run(g,'equip',0,pos)
  run(g,'equip',0,pos)
  run(g,'sell',pos)
  assert.deepEqual(p.items,[0,1,46])
  validate(g)
})

test('突变可选对象受职业、星级和前后场约束，暂离三轮后原样回归',()=>{
  const g=createMatch(11),p=g.players[0]
  emptyPlayer(g,p)
  const a=reserve(g,0,3),b=reserve(g,16)
  p.board[3]=a
  p.bench[0]=b
  assert.deepEqual(mutationTargets(p,64),[3])
  assert.deepEqual(mutationTargets(p,63),[3])
  g.phase='choice'
  g.choice={type:'mutation',options:[63],skipped:[],rerolled:[]}
  reject(g,'choose',0,28)
  run(g,'choose',0,3)
  assert.equal(p.season.away,a)
  for(let t=0;t<3;t++){
    validate(g)
    run(g,'start')
    run(g,'next')
  }
  assert.equal(p.season.away,undefined)
  assert(units(p).includes(a))
  validate(g)
})

test('四费订阅商店、基础装备自助餐、永久参战限制和下一轮强化升阶',()=>{
  const g=createMatch(11),p=g.players[0]
  award(g,297)
  assert.equal(new Set(p.shop.filter(id=>id!=null)).size,4)
  assert(p.shop.every(id=>id==null||HEROES[id].cost===4))
  validate(g)
  award(g,21)
  award(g,188)
  award(g,58)
  for(let i=0;i<3;i++){
    run(g,'start')
    run(g,'next')
    if(i===0)assert.equal(p.season.offers[0].options.length,4)
  }
  assert.equal(g.choice.tier,Math.min(3,g.quality[0]+1))
  run(g,'choose',0)
  run(g,'start')
  run(g,'next')
  const pos=p.board.findIndex(u=>u?.participated)
  assert(pos>=0)
  reject(g,'move',pos,28)
  reject(g,'sell',pos)
})
