import test from 'node:test'
import assert from 'node:assert/strict'
import {act,createMatch,previewHealth,recipe} from '../game/match.js'
import {ITEMS} from '../game/content.js'
import {ensureRemover,goldenRemover} from '../game/gear.js'
import {validSave} from '../game/save.js'

const item=name=>ITEMS.find(i=>i.name===name).id
const sword=item('锐利之刃'),armor=item('狂徒铠甲')
const run=(g,...args)=>assert.equal(act(g,...args),null,args.join(' '))
const save=g=>JSON.parse(JSON.stringify(g))
function reject(g,...args){
  const before=JSON.stringify(g)
  assert.equal(typeof act(g,...args),'string',args.join(' '))
  assert.equal(JSON.stringify(g)===before,true,'拒绝操作不应改变存档 '+args.join(' '))
}
const unit=(g,id,star,items=[])=>({uid:g.uid++,id,star,items,mutation:null})

// Reach a real PvE or PvP pairing, then isolate its outcome with a mirror
// matchup where one sword gives the opponent a clear starting advantage.
function duel(pve=true){
  const g=createMatch(11)
  if(!pve){
    for(let n=0;n<3;n++){run(g,'start');run(g,'next')}
    run(g,'choose',0)
  }
  assert.equal(g.pve,pve)
  for(const p of [g.players[0],g.enemy]){
    p.augments=[]
    p.power=1
    p.board.fill(null)
    p.bench.fill(null)
    p.board[3]=unit(g,18,2)
  }
  g.enemy.board[3].items=[sword]
  g.players[0].gold=0
  g.players[0].items=[goldenRemover,sword,armor,sword]
  return g
}

test('开局自带一把金拆，旧存档补发幂等，普通拆卸器按已有规则转为重铸器',()=>{
  const g=createMatch(11),p=g.players[0]
  assert.equal(p.items.filter(i=>i===goldenRemover).length,1)
  p.items=[sword,item('装备拆卸器')]
  const old=save(g)
  assert.ok(validSave(old))
  const player=old.players[0]
  ensureRemover(player)
  ensureRemover(player)
  assert.deepEqual(player.items,[sword,item('装备重铸器'),goldenRemover])
  player.gold=0
  const pos=player.board.findIndex(Boolean)
  run(old,'equip',0,pos)
  run(old,'unequip',pos,0)
  assert.equal(player.gold,0)
  assert.equal(player.items.at(-1),sword)
})

test('旧战斗存档可继续结算，下一局恢复战中换装',()=>{
  const g=duel()
  run(g,'start')
  delete g.battle.live
  const old=save(g)
  assert.ok(validSave(old))
  reject(old,'equip',1,3,0)
  run(old,'next')
  run(old,'start')
  run(old,'equip',1,3,0)
  assert.deepEqual(old.battle.frames[0].units[0].items,[sword])
})

test('零金币反复单卸和整套拆卸，金拆不消耗，背包合成和穿戴合成只记一次',()=>{
  const g=duel(),p=g.players[0]
  for(const phase of ['prep','battle']){
    if(phase==='battle')run(g,'start')
    for(let n=0;n<3;n++){
      run(g,'equip',1,3,0)
      run(g,'unequip',3,0,0)
    }
    run(g,'equip',1,3,0)
    run(g,'equip',1,3,0)
    run(g,'equip',0,3,0)
    assert.deepEqual(p.board[3].items,[])
    assert.deepEqual([...p.items].sort(),[goldenRemover,sword,armor,sword].sort())
    assert.equal(p.gold,0)
  }
  const n=g.achievements.forge
  p.items=[goldenRemover,0,0,1,2]
  run(g,'combine',1,2,1)
  assert.equal(p.items[1],recipe(0,0))
  run(g,'equip',2,3,1)
  run(g,'equip',2,3,1)
  assert.deepEqual(g.battle.frames[1].units[0].items,[recipe(1,2)])
  assert.equal(g.achievements.forge,n+2)
  assert.equal(g.battle.live.changes.filter(c=>c.tick===1).length,1)
})

test('战斗中存档恢复后继续换装，改动当前帧，保留历史帧与已经发生的事件',()=>{
  const g=duel()
  run(g,'start')
  const original=structuredClone(g.battle.frames)
  run(g,'equip',1,3,8)
  assert.deepEqual(g.battle.frames.slice(0,8),original.slice(0,8))
  assert.deepEqual(g.battle.frames[8].events,original[8].events)
  assert.deepEqual(g.battle.frames[8].units[0].items,[sword])
  const resumed=save(g)
  assert.ok(validSave(resumed))
  for(const state of [g,resumed]){
    run(state,'unequip',3,0,11)
    assert.deepEqual(state.battle.frames[10].units[0].items,[sword])
    assert.deepEqual(state.battle.frames[11].units[0].items,[])
    assert.deepEqual(state.battle.live.opening[3],[])
  }
  assert.deepEqual(save(g),save(resumed))
})

test('阵亡棋子可为下轮拆装，按原上阵格给移动后的后排装备，备战席不参与本场',()=>{
  const g=duel(),p=g.players[0]
  p.board[3]=unit(g,5,1,[sword])
  p.board[24]=unit(g,18,3,[armor,armor])
  p.bench[0]=unit(g,0,1)
  g.enemy.board[3].star=3
  run(g,'start')
  const before=structuredClone(g.battle.frames)
  const tick=before.findIndex(f=>f.units[0].hp===0)
  assert.ok(tick>0&&tick<before.length-1)
  assert.notEqual(before[tick].units[1].pos,28+24)
  run(g,'unequip',3,0,tick)
  assert.deepEqual(p.board[3].items,[])
  assert.deepEqual(g.battle.frames,before)
  run(g,'equip',1,28,tick)
  assert.deepEqual(p.bench[0].items,[sword])
  assert.deepEqual(g.battle.frames,before)
  run(g,'equip',p.items.length-1,24,tick)
  const frame=g.battle.frames[tick]
  assert.equal(frame.units[0].hp,0)
  assert.equal(frame.units[1].uid,p.board[24].uid)
  assert.deepEqual(frame.units[1].items,[armor,armor,sword])
  assert.equal(frame.units[1].pos,before[tick].units[1].pos)
})

for(const pve of [true,false])test((pve?'野怪':'玩家')+'战中换装逆转胜负，只重算本场，奖励和扣血只结算一次',()=>{
  const g=duel(pve),p=g.players[0],enemy=g.enemy
  run(g,'start')
  const b=g.battle,before=structuredClone(b),rng=g.rng
  const history=g.history.length,wins=p.wins,losses=enemy.losses,hp=enemy.hp
  assert.equal(b.winner,1)
  assert.equal(b.damage,4)
  for(let n=0;n<3;n++)run(g,'equip',1,3,1)
  assert.equal(b.live.changes.length,1)
  assert.equal(b.winner,0)
  assert.equal(b.damage,0)
  assert.equal(b.outcomes[0].won,true)
  assert.deepEqual(b.outcomes[0].rewards,b.rewards)
  const result=b.results.find(r=>r.a===0)
  assert.equal(result.winner,0)
  assert.equal(result.damageA,0)
  assert.equal(result.damageB,b.dealt)
  if(pve){
    assert.equal(b.dealt,0)
    assert.equal(b.rewards.items.length,1)
  }else{
    assert.ok(b.dealt>0)
    assert.equal(b.outcomes[g.opponent].loss,b.dealt)
    assert.equal(b.outcomes[g.opponent].won,false)
  }
  for(const r of before.results)if(r.a!==0){
    assert.deepEqual(b.results.find(v=>v.a===r.a),r)
    assert.deepEqual(b.outcomes[r.a],before.outcomes[r.a])
    if(!pve)assert.deepEqual(b.outcomes[r.b],before.outcomes[r.b])
  }
  const preview=previewHealth(g)
  assert.deepEqual(previewHealth(g),preview)
  assert.equal(g.rng,rng)
  assert.equal(p.gold,0)
  assert.equal(enemy.hp,hp)
  assert.equal(g.history.length,history)
  run(g,'next')
  assert.equal(g.history.length,history+1)
  assert.equal(g.history.at(-1).winner,0)
  assert.equal(g.lastBattle.live,undefined)
  assert.equal(p.gold,b.rewards.gold)
  assert.deepEqual(p.items,[goldenRemover,...b.rewards.items])
  assert.equal(p.hp,preview[0].hp)
  assert.equal(p.wins,wins+Number(!pve))
  assert.equal(enemy.hp,hp-b.dealt)
  assert.equal(enemy.losses,losses+Number(!pve))
  reject(g,'next')
})

test('非法动作、非拆卸消耗品、临时装备、回退时间和结算帧一律拒绝，不改变存档',()=>{
  const g=duel(),p=g.players[0]
  p.items=[goldenRemover,item('英雄复制器'),item('装备重铸器'),item('窃贼手套'),sword]
  run(g,'start')
  for(const action of ['buy','sell','move','roll','xp','start','lock'])reject(g,action,0,3,1)
  for(const i of [0,1,2,-1,99])reject(g,'equip',i,3,1)
  reject(g,'equip',3,4,1)
  reject(g,'combine',3,4,1)
  run(g,'equip',3,3,2)
  assert.equal(g.battle.frames[2].units[0].items.length,3)
  reject(g,'equip',3,3,2)
  reject(g,'unequip',3,1,2)
  for(const tick of [-1,1,2.5,g.battle.frames.length-1,g.battle.frames.length])reject(g,'unequip',3,0,tick)
  run(g,'unequip',3,0,2)
  assert.equal(p.items.at(-1),item('窃贼手套'))
  assert.equal(p.items.length,5)
})

test('假装摸鱼期间备战和战斗都禁止穿戴、拆卸、合成，仍可正常进入下轮',()=>{
  const g=duel(),p=g.players[0]
  p.idle=true
  p.idleUntil=g.round+3
  p.board[3].items=[sword]
  p.items=[goldenRemover,armor,0,1]
  for(const phase of ['prep','battle']){
    if(phase==='battle')run(g,'start')
    reject(g,'equip',1,3,0)
    reject(g,'equip',0,3,0)
    reject(g,'unequip',3,0,0)
    reject(g,'combine',2,3,0)
  }
  run(g,'next')
  assert.equal(g.phase,'prep')
  assert.equal(p.idle,true)
})
