import assert from 'node:assert/strict'
import {test} from 'node:test'
import {HEROES,skillText,heirloom} from '../game/content.js'
import {act,previewHealth} from '../game/match.js'
import {fight} from '../game/combat.js'
import {compile} from '../ui/replay.js'
import {encounter} from './mythic-fixture.js'

const begin=g=>assert.equal(act(g,'start'),null)
const settle=g=>assert.equal(act(g,'next'),null)
const dummies={board:Array(28).fill(null),augments:[],season:{
  dummies:[1,2,3,4].map(uid=>({uid,items:[],hp:1000000}))
}}

test('每张三星五费和六费首发技能命中四个高血量目标，战斗、回放和人机使用同一套数值',()=>{
  for(const h of HEROES.filter(h=>h.cost>=5)){
    const side=encounter(h.id).players[0]
    const r=fight(side,dummies,2)
    const f=r.frames.find(f=>f.events.some(e=>e.mythic))
    const cast=f.events.find(e=>e.mythic)
    const targets=f.units.filter(u=>u.side===1)
    assert.equal(new Set(cast.mythic).size,4,h.name)
    assert.ok(targets.every(u=>u.maxHp-u.hp>=(h.cost===6?99999:9999)),h.name)
    const cue=compile(r.frames).find(e=>e.mythic)
    assert.equal(cue.id,h.id)
    assert.equal(cue.side,0)
    assert.ok(Math.abs(cue.start+cue.life*.3-f.t)<.00001)
    assert.deepEqual(fight(side,dummies,2,false),{...r,frames:[]})
    assert.match(skillText(h,3),/全场敌人/)
    assert.doesNotMatch(skillText(h,2),/三星绝技/)
    if(h.id===61)assert.equal(r.season[0].melHeal,r.stats[0].casts*10000)
    if(h.id===62)assert.equal(r.season[0].wolfDamage,r.stats[0].casts*20)
  }
})

test('低星高费和三星低费不触发，传家宝援军可施放全场绝技',()=>{
  for(const id of [46,52,53,60,61,62]){
    const side=encounter(id).players[0]
    if(id>=52)side.board[3].star=2
    const r=fight(side,dummies,2)
    assert.ok(!compile(r.frames).some(e=>e.mythic))
    for(const key of ['victoryTick','melHeal','wolfDamage'])assert.equal(r.season[0][key],undefined)
  }
  const side=encounter(8).players[0]
  side.board[3].items=[heirloom.id]
  const r=fight(side,dummies,101)
  assert.ok(r.frames.some(f=>f.events.some(e=>e.mythic&&f.units[e.from].heirloom)))
})

test('梅尔穿过生命上限，换装重算、反复预览和读档均只结算一次',()=>{
  for(const owner of [0,1,3]){
    const g=encounter(61,owner),p=g.players[owner]
    p.hp=74
    g.players[0].items=[0]
    begin(g)
    if(!owner)assert.equal(act(g,'equip',0,3,0),null)
    for(let i=0;i<2;i++)assert.equal(previewHealth(g)[owner].hp,10074)
    assert.equal(p.hp,74)
    const restored=JSON.parse(JSON.stringify(g))
    settle(restored)
    assert.equal(restored.players[owner].hp,10074)
    assert.equal(restored.players[owner].maxHp,10074)
  }
})

test('维克托开场施法当轮直接结束所有玩家的比赛，其他人的超额生命不影响排名',()=>{
  for(const owner of [0,1,5]){
    const g=encounter(60,owner)
    g.players[6].hp=10100
    begin(g)
    assert.equal(g.battle.outcomes[owner].season.victoryTick,1)
    assert.equal(previewHealth(g).filter(o=>o.hp>0).length,1)
    settle(g)
    assert.equal(g.phase,'end')
    assert.equal(g.victorId,owner)
    assert.equal(g.ranking[0],owner)
    assert.equal(g.players[owner].rank,1)
    assert.deepEqual(g.ranking.map(i=>g.players[i].rank),[1,2,3,4,5,6,7,8])
    assert.equal(g.history.length,1)
  }
})

test('沃里克对真实交战弈师直伤 20，叠加普通败场 4 点，镜像与野怪没有直伤',()=>{
  for(const owner of [0,1,4]){
    const g=encounter(62,owner)
    begin(g)
    const target=owner^1
    assert.equal(g.battle.outcomes[target].loss,24)
    assert.equal(g.battle.outcomes[owner].dealt,24)
    settle(g)
    assert.equal(g.players[target].hp,76)
  }
  for(const pve of [true,false]){
    const g=encounter(62)
    g.pve=pve
    if(pve)g.pairs=g.players.map(p=>({a:p.id,b:-1}))
    else {
      g.players[7].hp=0
      g.pairs=[{a:0,b:1,ghost:true},{a:1,b:2},{a:3,b:4},{a:5,b:6}]
    }
    begin(g)
    assert.equal(g.battle.dealt,0)
    assert.equal(g.battle.damage,0)
  }
})

test('空场也能施放混乱风暴，暂离战场的棋子不计入回放幸存数',()=>{
  const g=encounter(60)
  g.players[1].board.fill(null)
  begin(g)
  assert.equal(g.battle.season[0].victoryTick,1)
  settle(g)
  assert.equal(g.placement,1)
  const home=encounter(61).players[0]
  home.board[1]={uid:150,id:4,star:1,items:[],mutation:46}
  const f=fight(home,encounter(3).players[1])
  assert.deepEqual(f.survivors,[1,0])
})
