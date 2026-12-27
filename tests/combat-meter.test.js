import test from 'node:test'
import assert from 'node:assert/strict'
import { fight } from '../game/combat.js'
import { meterTimeline } from '../ui/combat-meter.js'

test('战斗统计跟随回放，隐藏未来的召唤物，倒退不重复计数',()=>{
  const units=[{key:0,side:0,hp:100},{key:1,side:1,hp:100},{key:2,side:0,hp:0,summon:true}]
  const at=meterTimeline([
    {t:0,units,events:[]},
    {t:.2,units,events:[{type:'hit',from:0,to:1,amount:32,magic:false},{type:'hit',from:1,to:0,amount:18,magic:'true'}]},
    {t:.4,units:units.map(u=>({...u,hp:80})),events:[
      {type:'hit',from:0,to:1,amount:12,magic:true},{type:'heal',from:2,to:0,amount:8},{type:'shield',from:2,to:0,amount:7}
    ]}
  ])
  assert.deepEqual([...at(0).keys()],[0])
  assert.deepEqual(at(.19).get(0).damage,[0,0,0])
  assert.deepEqual(at(.2).get(0).taken,[0,0,18])
  assert.equal(at(.39).has(2),false)
  assert.deepEqual(at(.4).get(0).damage,[32,12,0])
  assert.deepEqual(at(.4).get(2).healing,[8])
  assert.deepEqual(at(.2).get(0).damage,[32,0,0])
  assert.equal(at(.2).has(2),false)
  assert.deepEqual(at(10).get(2).healing,[8])
})

test('我方逐帧统计与实际战斗结算一致',()=>{
  function team(offset){
    const board=Array(28).fill(null)
    for(let i=0;i<7;i++)board[i]={uid:i,id:(offset+i)%63,items:[],star:2}
    return {board,augments:[]}
  }
  let healed=0
  for(let i=0;i<63;i+=7){
    const battle=fight(team(i),team(i+21),i+1)
    const at=meterTimeline(battle.frames)
    for(const frame of battle.frames)at(frame.t)
    const rows=at(battle.duration)
    for(const u of battle.stats.filter(u=>!u.side)){
      healed+=u.healing
      for(const key of ['damage','taken','healing'])
        assert.equal(rows.get(u.key)[key].reduce((a,b)=>a+b,0),u[key],u.name+key)
    }
  }
  assert.ok(healed>0)
})
