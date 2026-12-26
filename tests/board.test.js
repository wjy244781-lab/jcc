import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,act,previewHealth} from '../game/match.js'
import {openingReach,fight} from '../game/combat.js'
import {ITEMS,HEROES} from '../game/content.js'
import {walks,walkPose} from '../ui/stride.js'

const unit=(id,star=1)=>({id,uid:id+10,star,items:[],mutation:null})

test('回放显示击杀后获得的装备，不会改写开场帧',()=>{
  const [a,b]=createMatch(1).players
  a.board.fill(null);b.board.fill(null)
  a.augments=[196]
  a.board[0]=unit(62,3)
  b.board[0]=unit(0)
  const {frames}=fight(a,b,5,true)
  assert.deepEqual(frames[0].units[0].items,[])
  assert.deepEqual(frames.at(-1).units[0].items,[38])
  assert.deepEqual(a.board[0].items,[])
})

test('强化治疗与梅尔保命都纳入扣血预览，重播无副作用',()=>{
  for(const save of [false,true]){
    const g=createMatch(21339)
    const p=g.players[0]
    g.pve=false;g.tier=4;g.stage='4-3';g.opponent=1;g.turn=3;g.round=19
    g.pairs=[0,2,4,6].map(a=>({a,b:a+1}))
    g.enemy=g.players[1]
    p.hp=9;p.augments=[264];p.season.melCasts=save?12:0
    assert.equal(act(g,'start'),null)
    g.battle.outcomes[0].loss=g.battle.damage=9
    const before=JSON.stringify(g)
    const hp=save?3:2
    for(let i=0;i<2;i++)assert.deepEqual(previewHealth(g)[0],{hp,saved:save})
    assert.equal(JSON.stringify(g),before)
    assert.equal(act(g,'next'),null)
    assert.equal(g.history.at(-1).hp,hp)
  }
})

test('拖动时的射程包含开场被动、突变、装备以及前后排形态',()=>{
  const [a,b]=createMatch(21).players
  a.board.fill(null)
  const u=a.bench[0]=unit(40)
  u.mutation=5
  u.items=[ITEMS.find(i=>i.name==='鱼骨头').id]
  const before=JSON.stringify([a,b])
  assert.equal(openingReach(a,b,u,5),6)
  assert.equal(JSON.stringify([a,b]),before)
  const h=HEROES.find(h=>h.back&&h.range!==h.back.range)
  const v=a.board[4]=unit(h.id)
  assert.equal(openingReach(a,b,v,4),h.range)
  assert.equal(openingReach(a,b,v,24),h.back.range)
})

test('连续走格平滑经过原来停顿的一帧，突进保留独立弧线',()=>{
  const points=Array.from({length:56},(_,i)=>({x:i%7,y:Math.floor(i/7)}))
  const frames=[0,1,1,2,5].map((pos,i)=>({t:i/5,units:[{pos,key:0,hp:100}]}))
  const view={path:walks(frames)[0],segment:0}
  const at=t=>walkPose(view,frames[Math.floor(t*5)].units[0],t,points)
  assert.equal(at(0).x,0)
  assert.equal(at(.2).x,1)
  assert.ok(at(.4).x>1)
  assert.equal(at(.6).x,2)
  assert.ok(at(.7).jump>.99)
  assert.equal(at(.8).x,5)
})
