import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,act,prepareBotForSimulation,mutationTargets} from '../game/match.js'
import {suggestedTeam} from '../game/ai.js'
import {validSave} from '../game/save.js'
import {skillText,HEROES} from '../game/content.js'

test('incompatible snapshots cannot be resumed',()=>{
  for(const save of [null,{}, {players:[],phase:'prep'}, {...createMatch(123),enemy:null}, {...createMatch(123),phase:'battle'}]){
    assert.equal(validSave(save),false)
  }
})
test('all interactive phases survive serialization, including choices and replays',()=>{
  const g=createMatch(21339,'easy')
  const phases=new Set()
  const p=g.players[0]
  p.plan=0
  while(g.phase!=='end'){
    phases.add(g.choice?.type||g.phase)
    assert.equal(validSave(JSON.parse(JSON.stringify(g))),true,g.stage+' '+g.phase)
    if(g.phase==='choice'){
      const target=g.choice.type==='mutation'?mutationTargets(p,g.choice.options[0])[0]:undefined
      assert.equal(act(g,'choose',0,target),null)
    }else if(g.phase==='prep'){
      prepareBotForSimulation(g,p)
      // Keep the test seat alive long enough to exercise the 4-6 snapshot
      // regardless of balance changes to the champion and augment tables.
      if(!phases.has('mutation'))p.hp=p.maxHp
      assert.equal(act(g,'start'),null)
    }else assert.equal(act(g,'next'),null)
    assert.ok(g.round<100)
  }
  for(const phase of ['prep','battle','augment','mutation','draft'])assert.ok(phases.has(phase),phase)
})
test('formation preview preserves the entire roster, ownership and economy',()=>{
  const g=createMatch(72)
  for(let i=0;i<4;i++)act(g,'buy',i)
  const p=g.players[0], before=structuredClone(p)
  const units=q=>[...q.board,...q.bench].filter(Boolean).map(u=>u.uid).sort()
  const next=suggestedTeam(p,[6,12])
  assert.deepEqual(p,before)
  assert.deepEqual(units(next),units(p))
  assert.equal(next.board.filter(Boolean).length,p.capacity)
})
test('star scaling is reflected in the spell description',()=>{
  for(const h of HEROES)for(const n of [1,2,3]) {
    assert.ok(skillText(h,n))
    assert.doesNotMatch(skillText(h,n),/undefined|NaN|\d+\/\d+\/\d+/)
  }
  assert.match(skillText(HEROES[0],3),/减免 30 点/)
  assert.match(skillText(HEROES[0],4),/减免 40 点/)
  assert.match(skillText(HEROES[32],3,13),/375% AD/)
  assert.match(skillText(HEROES[32],3,14),/290% AD/)
  assert.match(skillText(HEROES[32],3,28),/375% AD/)
})

test('进入未知回归满员阵容时，布阵建议保留已参战的备战席棋子',()=>{
  const p=createMatch(21457,'hard').players[0]
  p.augments=[187]
  const starter=p.board.find(Boolean)
  starter.participated=2
  p.board[p.board.indexOf(null)]={uid:984,id:44,star:1,items:[],mutation:null,participated:1}
  const returned={uid:985,id:24,star:2,items:[],mutation:63,participated:3}
  p.bench[4]=returned
  const result=suggestedTeam(p)
  assert.ok(result.board.includes(starter))
  assert.equal(result.board.concat(result.bench).filter(u=>u===returned).length,1)
})
