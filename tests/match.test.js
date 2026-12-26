import test from 'node:test'
import assert from 'node:assert/strict'
import { HEROES, ITEMS, AUGMENTS } from '../game/content.js'
import { createMatch, act, POOL_SIZES, ENCOUNTERS, sellValue, recipe, odds, xpNeed, income } from '../game/match.js'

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
    assert(p.capacity >= p.level && p.capacity <= p.level+1)
    assert(p.level <= 10 && (p.level === 10 ? p.xp === 0 : p.xp < xpNeed(p.level)))
    assert(p.gold >= 0 && p.hp >= 0 && p.hp <= 100)
    assert.equal(new Set(p.augments).size, p.augments.length)
    for (const u of units(p)) {
      assert(!uids.has(u.uid))
      uids.add(u.uid)
      assert(u.star >= 1 && u.star <= 3)
      assert(u.items.length <= 3 && u.items.every(id => ITEMS[id]))
      assert(u.items.filter(id => id < 8).length <= 1)
      if (p.hp > 0) reservations[u.id] += 3 ** (u.star-1)
    }
    if (p.hp > 0) for (const id of p.shop) if (id != null) reservations[id]++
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
  for (let seed = 0; seed < 32; seed++) {
    const opening = createMatch(seed)
    validate(opening)
    seen.add(opening.encounter.id)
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
  for (let i = 0; i < 8; i++) for (let j = i; j < 8; j++) {
    p.items = [i,j]
    run(g,'combine',1,0)
    assert.deepEqual(p.items,[recipe(j,i)])
    assert.deepEqual(ITEMS[p.items[0]].parts,[i,j])
    results.add(p.items[0])
  }
  assert.equal(results.size,36)
  assert.equal(g.achievements.forge,36)
  p.items = [8,9,1,0,10]
  reject(g,'combine',1,2)
  reject(g,'combine',2,2)
  for (let i=0; i<4; i++) run(g,'equip',0,pos)
  assert.deepEqual(u.items,[8,9,recipe(1,0)])
  assert.equal(g.achievements.forge,37)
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
  p.board[0] = reserve(g,0)
  p.board[1] = reserve(g,1)
  p.board[2] = reserve(g,2)
  p.bench[0] = reserve(g,3)
  reject(g,'move',28,4)
  run(g,'move',28,1)
  assert.equal(p.board[1].id,3)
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
  assert.equal(p.board.filter(Boolean).some(u => u.id === 3),true)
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

test('shop odds, interest, streaks and all economy augments', () => {
  for (const stage of ['1-1','4-6','4-7','6-2']) for (let i = 1; i <= 10; i++) {
    const rates = odds(i,stage)
    assert.equal(rates.length,6)
    assert.equal(rates.reduce((a,b) => a+b),100)
    assert(rates.every(rate => rate >= 0))
  }
  assert.equal(odds(10,'4-6')[5],0)
  assert.equal(odds(5,'4-7')[5],1)
  assert.equal(odds(10,'6-2')[5],4)
  for (const a of AUGMENTS.filter(a => a.effect !== 'combat')) {
    const g = createMatch(17)
    const p = g.players[0]
    p.gold = 80
    p.hp = 90
    p.interestBonus = p.incomeBonus = p.freeRolls = p.xp = 0
    assert.deepEqual(income(p,-6),{base:5,streak:3,interest:5,gold:13})
    g.phase = 'choice'
    g.choice = {type:'augment', options:[a.id]}
    const before = save(p)
    run(g,'choose',0)
    assert.equal(p.augments[0],a.id)
    switch (a.effect) {
      case 'income': assert.equal(income(p).base,5+a.value); break
      case 'interest': assert.equal(income(p).interest,5+a.value); break
      case 'heal': assert.equal(p.hp,100); break
      case 'xp': assert.equal(p.level,5); break
      case 'gold': assert.equal(p.gold,80+a.value); break
      case 'capacity': assert.equal(p.capacity,3+a.value); break
      case 'roll': assert.equal(p.freeRolls,a.value); break
      case 'randomUnit': {
        const copies = q => units(q).reduce((n,u) => n+3**(u.star-1),0)
        assert.equal(copies(p)-copies(before),a.value)
        break
      }
      case 'component':
      case 'item': assert.equal(p.items.length-before.items.length,a.value); break
      default: assert.fail('untested economy effect ' + a.effect)
    }
    validate(g)
  }
})

test('stage events, odd lobby mirror, prizes, shared draft and mutation rerolls', () => {
  let g = createMatch(182)
  const events = []
  for (let round=1; round<=24; round++) {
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
        const prior = [...c.options]
        run(g,'rerollChoice',1)
        assert(!prior.includes(c.options[1]))
        reject(g,'rerollChoice',1)
        run(g,'choose',1)
      } else if (c.type === 'draft') {
        assert(c.options.length >= 2)
        const {item} = c.options[0]
        reject(g,'rerollChoice',0)
        run(g,'choose',0)
        assert(p.items.includes(item))
      } else {
        const prior = [...c.options], gold = p.gold
        run(g,'rerollChoice')
        assert(c.options.every(id => !prior.includes(id)))
        assert.equal(p.gold,gold-1)
        reject(g,'choose',0,-1)
        const pos = p.board.findIndex(Boolean)
        run(g,'choose',0,pos)
        assert.equal(p.board[pos].mutation,c.options[0])
      }
    }
    validate(g)
    run(g,'start')
    const b = g.battle
    assert.equal(b.outcomes.filter(Boolean).length, g.players.filter(q => q.hp).length)
    if (!g.pve) {
      assert.equal(b.results.filter(r => r.ghost).length,1)
      assert.equal(b.results.find(r => r.ghost).damageB,0)
      if (b.winner === 1) assert.equal(b.damage, [0,0,1,3,5][g.tier] + b.survivors[1])
    }
    const {gold,hp} = p
    run(g,'next')
    assert.equal(p.gold,gold+b.rewards.gold)
    assert.equal(p.hp, hp-b.damage)
    validate(g)
    g = save(g)
  }
  assert.deepEqual(events,[
    ['2-1','augment'],['2-4','draft'],['3-2','augment'],['3-4','draft'],
    ['4-2','augment'],['4-4','draft'],['4-6','mutation']
  ])
})

test('all difficulties produce an eight-place final table after player elimination', () => {
  for (const difficulty of ['easy','normal','hard']) {
    const g = createMatch('排位验证',difficulty)
    while (g.phase !== 'end') {
      assert(g.round < 75)
      validate(g)
      if (g.choice) run(g,'choose',0,g.players[0].board.findIndex(Boolean))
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
