import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fight} from '../game/combat.js'
import {ITEMS} from '../game/content.js'

const item=name=>ITEMS.find(i=>i.name===name).id
const unit=(id,items=[],uid=1,star=2)=>({id,items,uid,star})
function side(...units){
  const board=Array(28).fill(null)
  units.forEach((u,i)=>board[3+i]=u)
  return {board,augments:[]}
}
const foe=side(unit(18,[],1,3))
const change=(tick,items,uid=1)=>({tick,uid,items})
const damage=(f,from=0)=>f.events.find(e=>e.type==='hit'&&e.from===from)?.amount

test('换装在同帧行动结算后生效，不改变旧回放、输入、法力和战斗统计',()=>{
  const player=side(unit(18)),copy=structuredClone(player)
  const items=Object.freeze([item('锐利之刃'),item('蓝霸符')])
  const changes=Object.freeze([change(8,items)])
  const base=fight(player,foe,7)
  const result=fight(player,foe,7,true,changes)
  assert.deepEqual(result.frames.slice(0,8),base.frames.slice(0,8))
  const frame=structuredClone(base.frames[8])
  frame.units[0].items=items
  assert.deepEqual(result.frames[8],frame)
  assert.ok(damage(result.frames[15])>damage(base.frames[15]))
  assert.deepEqual(result.stats[0].items,items)
  assert.deepEqual(player,copy)
  assert.deepEqual(fight(player,foe,7,false,changes),{...result,frames:[]})
  assert.deepEqual(fight(player,foe,7,true,[]),base)
})

test('生命上限按当前生命比例折算，重复穿脱不刷新护盾、法力和治疗',()=>{
  const player=side(unit(18))
  const items=[item('狂徒铠甲'),item('冕卫'),item('蓝霸符')]
  const base=fight(player,foe,7)
  const changes=Array.from({length:6},(_,n)=>change(n+1,n%2?[]:items))
  const {frames}=fight(player,foe,7,true,changes)
  for(let tick=1;tick<=6;tick++){
    const u=frames[tick].units[0],old=base.frames[tick].units[0]
    assert.ok(Math.abs(u.hp/u.maxHp-old.hp/old.maxHp)<1e-12)
    assert.equal(u.maxHp>old.maxHp,!!(tick%2))
    assert.equal(u.mana,old.mana)
    assert.equal(u.shield,old.shield)
    assert.deepEqual(frames[tick].events,base.frames[tick].events)
  }
})

test('第零帧可穿戴，换下离子火花后停止技能反伤',()=>{
  const spark=item('离子火花')
  const player=side(unit(18)),enemy=side(unit(1,[item('蓝霸符'),item('朔极之矛')]))
  const result=fight(player,enemy,7,true,[change(0,[spark]),change(1,[])])
  const hasSpark=f=>f.events.some(e=>e.proc==='spark'&&e.from===0)
  assert.deepEqual(result.frames[0].units[0].items,[spark])
  assert.ok(hasSpark(result.frames[1]))
  assert.deepEqual(result.frames[1].units[0].items,[])
  assert.ok(result.frames.slice(2).some(f=>f.events.some(e=>e.type==='cast'&&e.from===1)))
  assert.ok(!result.frames.slice(2).some(hasSpark))
})

test('战斗中装卸炼金男爵纹章，切换三人档并同步黑市生命加成',()=>{
  const player=side(unit(0),unit(8,[],2),unit(20,[],3))
  player.season={baronHp:60}
  const {frames}=fight(player,foe,7,true,[change(1,[item('炼金男爵纹章')]),change(2,[])])
  const hp=tick=>frames[tick].units.map(u=>u.maxHp)
  assert.deepEqual(hp(1).map((n,i)=>n-hp(0)[i]),[210,60,60,0])
  assert.deepEqual(hp(2),hp(0))
})

test('纹章切换整队羁绊，卸下后队友恢复原上限，敌人不受影响',()=>{
  const player=side(unit(18),unit(9,[],2))
  const {frames}=fight(player,foe,7,true,[change(1,[item('格斗家纹章')]),change(2,[])])
  for(const key of [0,1]){
    const hp=tick=>frames[tick].units[key].maxHp
    assert.ok(hp(1)>hp(0))
    assert.equal(hp(2),hp(0))
  }
  assert.equal(frames[1].units[2].maxHp,frames[0].units[2].maxHp)
})

test('随机手套固定本场结果，其他单位换装或重复穿戴不会重掷',()=>{
  const glove=item('窃贼手套'),player=side(unit(18),unit(9,[glove],2))
  const changes=[change(1,[glove]),change(2,[]),change(3,[glove])]
  const {frames}=fight(player,foe,7,true,changes)
  assert.equal(frames[1].units[0].items.length,3)
  assert.deepEqual(frames[1].units[0].items,frames[3].units[0].items)
  assert.deepEqual(frames[0].units[1].items,frames[3].units[1].items)
  assert.deepEqual(player.board[4].items,[glove])
})

test('已阵亡的棋子不会因穿戴复活，敌方同 uid 也不受影响',()=>{
  const player=side(unit(5,[],1,1),unit(18,[38,38],2,3))
  const base=fight(player,foe,7)
  const tick=base.frames.findIndex(f=>f.units[0].hp===0)
  assert.ok(tick>0&&tick<base.frames.length-1)
  assert.deepEqual(fight(player,foe,7,true,[change(tick,[38])]),base)
})

test('一次性低血量护盾触发后卸下再穿回，不会触发第二次',()=>{
  const items=[item('饮血剑')],player=side(unit(0,items))
  const shield=e=>e.type==='shield'&&e.from===0
  const tick=fight(player,foe,7).frames.findIndex(f=>f.events.some(shield))
  assert.ok(tick>0)
  const {frames}=fight(player,foe,7,true,[change(tick,[]),change(tick+1,items)])
  assert.equal(frames.flatMap(f=>f.events).filter(shield).length,1)
})

test('卸下魔蕴取消尚未发生的回蓝，不改变施法本身',()=>{
  const player=side(unit(1,[item('魔蕴'),item('蓝霸符')]))
  const base=fight(player,foe,7)
  const tick=base.frames.findIndex(f=>f.events.some(e=>e.type==='cast'&&e.from===0))
  assert.ok(tick>0)
  const {frames}=fight(player,foe,7,true,[change(tick,[item('蓝霸符')])])
  assert.deepEqual(frames[tick].events,base.frames[tick].events)
  assert.equal(base.frames[tick+5].units[0].mana-frames[tick+5].units[0].mana,24)
})
