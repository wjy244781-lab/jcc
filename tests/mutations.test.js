import test from 'node:test'
import assert from 'node:assert/strict'
import { fight } from '../game/combat.js'
import { HEROES, MUTATIONS, ITEMS } from '../game/content.js'
import { applyMutation, canMutate, settleMutation, useSnack } from '../game/mutations.js'
import { chapters } from '../game/handbook.js'

const hero=(id,mutation=null,star=1,items=[])=>({uid:id+1000,id,star,items,mutation})
function side(u,pos=3){
  const p={
    board:Array(28).fill(null),bench:Array(9).fill(null),gold:20,hp:100,
    level:6,capacity:6,season:{},augments:[],items:[]
  }
  if(u)p.board[pos]=u
  return p
}
const tank=()=>side(hero(18,null,3,[38,38,38]))
const attacks=(result,type)=>result.frames.flatMap(f=>f.events).filter(e=>e.from===0 && e.type===type)

test('第 06 章的赛季末 65 项逐条匹配，历史 3 项不进入候选',()=>{
  const entries=chapters[5].lines.map(l=>l.match(/^(\d{2})　([^　]+)　(.+)$/)).filter(Boolean)
  assert.equal(entries.length,65)
  assert.equal(MUTATIONS.length,entries.length)
  for(const [,no,name,desc] of entries){
    const m=MUTATIONS[+no-1]
    assert.equal(m.name,name)
    assert.equal(m.desc,desc)
    assert.ok(m.category && m.stats)
  }
})

test('每一种异常突变在长战斗、镜像和省略录像下得到一致且合法的战报',()=>{
  for(const {id,name} of MUTATIONS){
    const p=side(hero(18,id,2,[30,30])),q=tank()
    p.board[4]=hero(11)
    p.board[5]=hero(16)
    const copy=structuredClone(p)
    const result=fight(p,q,id+1)
    assert.deepEqual(fight(p,q,id+1,false),{...result,frames:[]},name)
    assert.deepEqual(p,copy,name)
    assert.ok(result.duration>0 && result.duration<=45,name)
    for(const f of result.frames){
      for(const u of f.units)assert.ok(u.hp>=0 && u.hp<=u.maxHp && u.mana>=0 && u.mana<=u.maxMana,name)
      for(const e of f.events)assert.ok(Number.isFinite(e.amount),name)
    }
  }
})

test('贪财化身、双刀流和名片在确认时发放一次奖励',()=>{
  const p=side(hero(13)),u=p.board[3]
  assert.ok(applyMutation(p,u,50))
  assert.equal(p.gold,25)
  assert.equal(applyMutation(p,u,50),false)
  assert.equal(p.gold,25)
  assert.ok(applyMutation(p,hero(3),58))
  assert.equal(p.items.length,2)
  assert.ok(p.items.every(id=>ITEMS[id].category==='普通成装'))
  assert.ok(applyMutation(p,hero(4),59))
  assert.ok(HEROES[4].traits.includes(ITEMS[p.items[2]].emblem))
  assert.equal(canMutate(hero(61),59),false)
})

test('进入未知暂离三次结算，回归原位置，满员时先回备战席',()=>{
  for(const full of [false,true]){
    const u=hero(34),p=side(u)
    assert.ok(applyMutation(p,u,63))
    assert.equal(p.season.away,u)
    assert.equal(p.board[3],null)
    if(full)p.board.fill(hero(1),0,6)
    for(let n=0;n<2;n++){
      settleMutation(p)
      assert.equal(p.season.away,u)
    }
    settleMutation(p)
    assert.equal(p.season.away,undefined)
    assert.equal(full?p.bench[0]:p.board[3],u)
  }
})
test('终极英雄限制三星一费，满四回合后升四星，仍按九张卡回池',()=>{
  const p=side(hero(3,null,3))
  for(const u of [hero(4),hero(3,null,2),hero(14,null,3)])assert.equal(canMutate(u,64),false)
  const u=p.board[3]
  assert.ok(applyMutation(p,u,64))
  for(let n=0;n<3;n++){settleMutation(p);assert.equal(u.star,3)}
  settleMutation(p)
  assert.equal(u.star,4)
  assert.equal(u.copies,9)
})
test('旺盛胃口每回合发放点心，可选消耗且不能致死',()=>{
  const u=hero(13),p=side(u)
  applyMutation(p,u,57)
  assert.equal(useSnack(p,u),false)
  settleMutation(p)
  assert.ok(useSnack(p,u))
  assert.equal(p.hp,97)
  assert.equal(u.snacks,0)
  assert.equal(fight(p,tank()).frames[0].units[0].maxHp,HEROES[13].hp+400)
  p.hp=3
  settleMutation(p)
  assert.equal(useSnack(p,u),false)
  assert.equal(u.snacks,1)
})

test('千刀斩按目标逐击增长，双狼佣兽独立触发，星原之准定期命中',()=>{
  const run=id=>fight(side(hero(2,id,2)),tank(),205)
  const hits=attacks(run(10),'hit').filter(e=>e.magic==='true')
  assert.deepEqual(hits.slice(0,4).map(e=>e.amount),[30,42,54,66])
  for(const id of [8,28]) {
    const result=run(id)
    assert.ok(attacks(result,'hit').length>attacks(result,'attack').length)
  }
})
test('主脑记录首名参与击杀的棋子，野怪不兑现，猎头者按击杀成长',()=>{
  for(const mutation of [60,11]){
    const u=hero(11,mutation,3,[30,30]),p=side(u)
    const result=fight(p,side(hero(4)),93)
    const record=result.season[0]
    assert.equal(record.kills,1)
    if(mutation===60){
      assert.deepEqual(settleMutation(p,record,true),[])
      assert.deepEqual(settleMutation(p,record,false),[4])
    }else{
      assert.equal(u.mutationGrowth,undefined)
      settleMutation(p,record)
      assert.equal(u.mutationGrowth,1)
    }
  }
})
test('震撼登场六秒归队，根深蒂固停留原地，防御型护盾同时保护队友',()=>{
  const r=fight(side(hero(1,46)),tank())
  assert.ok(r.frames.filter(f=>f.t<6).every(f=>f.units[0].hp===0))
  const entry=r.frames.find(f=>f.t===6)
  assert.equal(entry.units[0].maxHp,HEROES[1].hp*1.55)
  assert.ok(entry.units[1].stun)
  const rooted=fight(side(hero(1,37),27),tank())
  assert.ok(rooted.frames.every(f=>f.units[0].pos===55))
  assert.ok(rooted.stats[0].damage>0)
  const p=side(hero(16,42))
  p.board[4]=hero(1)
  p.board[5]=hero(8)
  p.board[6]=hero(11)
  assert.equal(fight(p,tank()).frames[0].units.filter(u=>u.shield>0).length,3)
})
test('真的会蟹继承生命，螃蟹、绑纹章魔像和锻炉均不造成额外玩家伤害',()=>{
  const p=side(hero(11,45))
  const r=fight(p,side(hero(4,null,3,[30,30])))
  const crab=r.frames.flatMap(f=>f.units).find(u=>u.name==='迅捷蟹' && u.hp>0)
  assert.ok(crab)
  assert.equal(crab.maxHp,HEROES[11].hp)
  const q=side(hero(52))
  q.season.dummies=[{uid:11,name:'纹章魔像',items:[46,47,48],hp:1100}]
  const battle=fight(q,side())
  assert.deepEqual(battle.survivors,[1,0])
  const units=battle.frames[0].units
  assert.equal(units.filter(u=>u.summon).length,2)
  assert.equal(units.find(u=>u.uid===11).maxHp,1100)
})
