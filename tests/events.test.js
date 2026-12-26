import test from 'node:test'
import assert from 'node:assert/strict'
import { fight } from '../game/combat.js'
import { HEROES, AUGMENTS } from '../game/content.js'

const mana=[30,30,30], hp=[38,38,38]
function team(entries,augments=[]) {
  const board=Array(28).fill(null)
  for(const [pos,id,items=[],star=1] of entries) board[pos]={uid:pos,id,items,star}
  return {board,augments}
}
const actor=id=>team([[3,id,mana,2]])
const opponent=()=>team([[3,4,hp,3]])
const events=(result,type,from=0)=>result.frames.flatMap(f=>f.events).filter(e=>e.type===type && e.from===from)
const cell=pos=>Number.isInteger(pos) && pos>=0 && pos<56

test('63 名棋子回放记录合法的起止格与独立序号，省略事件不改变战斗结果',()=>{
  for(const h of HEROES) {
    const a=actor(h.id), b=opponent(), seed=h.id+700
    const r=fight(a,b,seed)
    assert.deepEqual(fight(a,b,seed,false),{...r,frames:[]},h.name)
    for(const [type,key] of [['cast','castNo'],['attack','attackNo']]) {
      events(r,type).forEach((e,i)=>{
        assert.equal(e[key],i+1,h.name)
        assert.ok(cell(e.origin) && cell(e.target),h.name)
        assert.ok(!e.targets || e.targets.every(cell),h.name)
        assert.ok(e.landing==null || cell(e.landing),h.name)
        assert.equal(e.enhanced,false,h.name)
        if (type==='attack') assert.equal(typeof e.proc,'string')
        if (type==='cast' && h.id!==53 && h.id!==59) assert.equal(e.variant,0,h.name)
      })
    }
    for(const e of events(r,'hit')) assert.ok(cell(e.origin) && cell(e.target),h.name)
  }
})

test('护盾以生命最低的友军为目标，位移记录起跳和落地两格',()=>{
  const lux=fight(team([[3,4,mana,2],[4,4]]),opponent(),12)
  const cast=events(lux,'cast')[0]
  assert.equal(cast.origin,31)
  assert.equal(cast.target,32)
  assert.equal(events(lux,'shield')[0].target,cast.target)

  const elise=fight(actor(43),opponent(),123)
  const leap=events(elise,'cast')[0]
  assert.equal(leap.origin,31)
  assert.notEqual(leap.landing,leap.origin)
  assert.equal(leap.target,leap.landing)
  assert.equal(leap.landing,events(elise,'move')[0].target)
})

test('麦迪锁定远处敌人，实际六发命中由前排格子记录',()=>{
  const r=fight(actor(5),team([[3,18,hp,3],[9,4,hp,3],[16,4,hp,3]]),321)
  const cast=events(r,'cast')[0]
  assert.equal(cast.target,11)
  const shots=events(r,'hit').filter(e=>e.sourceCast===1)
  assert.equal(shots.length,6)
  assert.ok(shots.every(e=>e.skill && e.target===24))
})

test('金克丝轮转三种技能并指向棋盘中心，塞薇卡记录实际随机结果',()=>{
  const jinx=fight(actor(53),team([[3,18,hp,3]]),753)
  const variants=events(jinx,'cast')
  assert.deepEqual(variants.slice(0,4).map(e=>e.variant),[0,1,2,0])
  assert.equal(variants[2].target,24)
  const seen=new Set()
  for(let seed=1;seed<=40 && seen.size<4;seed++) {
    const r=fight(actor(59),opponent(),seed)
    for(const e of events(r,'cast')) seen.add(e.variant)
  }
  assert.deepEqual(seen,new Set([0,1,2,3]))
})

test('泽丽第三击、维克托射线和阿木木近身火花有独立标记',()=>{
  const zeri=fight(actor(25),opponent(),725)
  assert.deepEqual(events(zeri,'attack').slice(0,3).map(e=>e.proc),['','','spark'])
  const viktor=fight(actor(60),opponent(),760)
  assert.ok(events(viktor,'attack').every(e=>e.proc==='ray'))
  const amumu=fight(actor(0),opponent(),700)
  assert.ok(events(amumu,'hit').some(e=>e.proc==='spark' && e.skill))
  assert.ok(events(amumu,'hit').some(e=>!e.skill))
})

test('英雄强化标志与实际选中副本对应，延时伤害可关联原施法',()=>{
  const perk=AUGMENTS.find(a=>a.hero===3)
  const p=team([[3,3,mana,2],[4,3,mana]],[perk.id])
  const r=fight(p,opponent(),13)
  assert.equal(events(r,'cast')[0].enhanced,true)
  assert.equal(events(r,'cast',1)[0].enhanced,false)
  const vex=fight(actor(11),opponent(),711)
  const hits=events(vex,'hit').filter(e=>e.sourceCast===1)
  assert.equal(hits.length,2)
  assert.ok(hits.every(e=>e.skill && e.variant===0))
})
