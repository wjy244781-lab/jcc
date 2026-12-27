import assert from 'node:assert/strict'
import {test} from 'node:test'
import {HEROES,heirloom,starHp} from '../game/content.js'
import {fight} from '../game/combat.js'
import {afterFight,chooseSeason,initSeason} from '../game/season.js'
import {actorId} from '../ui/appearance.js'
import {compile} from '../ui/replay.js'

function side(items=[heirloom.id]){
  const board=Array(28).fill(null)
  board[3]={id:8,uid:1,items,star:1}
  return {board,augments:[],items:[],bench:Array(9).fill(null)}
}
const dummy={board:Array(28).fill(null),augments:[],season:{dummies:[{hp:10000000,items:[]}]}}
const arrivals=r=>r.frames.flatMap(f=>f.events.filter(e=>e.type==='portal').map(e=>({
  t:f.t,unit:f.units[e.to],event:e
})))

test('600 微光黑市提供高维传家宝，说明、领取和生命属性一致',()=>{
  const p=side([])
  initSeason(p,()=>0)
  p.board[0]={id:20,uid:2,items:[],star:1}
  p.board[1]={id:30,uid:3,items:[],star:1}
  p.season.shimmer=585
  afterFight(p,{},0,1,false)
  const offer=p.season.offers[0].options[2]
  assert.equal(offer.id,heirloom.id)
  assert.ok(offer.desc.includes(heirloom.desc))
  assert.ok(chooseSeason(p,2))
  assert.equal(p.season.shimmer,500)
  assert.ok(p.items.includes(heirloom.id))
  assert.equal(fight(side(),dummy,5).frames[0].units[0].maxHp,HEROES[8].hp+5000)
})

test('每四秒随机传送真正的三星五费，含独立技能、战报、锻炉和落地特效',()=>{
  const p=side(),original=structuredClone(p)
  const casters=new Set()
  for(let n=1;n<=10;n++){
    const seed=n*101
    const r=fight(p,dummy,seed),waves=arrivals(r)
    assert.deepEqual(waves.map(w=>w.t),Array.from({length:Math.floor(r.duration/4)},(_,i)=>(i+1)*4))
    assert.deepEqual(fight(p,dummy,seed,false),{...r,frames:[]})
    assert.deepEqual(r.survivors,[1,0])
    const fx=compile(r.frames).filter(c=>c.type==='portal')
    assert.equal(fx.length,waves.length)
    for(const [i,{t,unit:u,event:e}] of waves.entries()){
      assert.ok(u.summon&&u.heirloom)
      const hero=HEROES[u.id],form=u.back?hero.back:hero
      assert.equal(hero.cost,5)
      assert.equal(u.star,3)
      assert.equal(u.name,hero.name)
      assert.equal(actorId(u),u.id)
      assert.equal(u.maxHp,Math.round(form.hp*starHp(3)))
      assert.equal(u.maxMana,form.mana)
      assert.ok(u.pos>=28&&u.pos<56)
      assert.equal(e.target,u.pos)
      assert.equal(r.frames[t*5-1].units[u.key].hp,0)
      const frame=r.frames[t*5]
      assert.equal(frame.units.filter(v=>v.hp>0&&v.pos===u.pos).length,1)
      assert.equal(fx[i].name,'★★★ '+u.name)
      assert.equal(fx[i].start,t)
      if(u.id===52)assert.equal(frame.units[u.key+1].name,'海克斯科技锻炉')
      if(r.stats[u.key].casts>0){
        assert.ok(r.frames.some(f=>f.events.some(v=>v.type==='cast'&&v.from===u.key)))
        casters.add(u.id)
      }
    }
  }
  assert.deepEqual(casters,new Set(HEROES.filter(h=>h.cost===5).map(h=>h.id)))
  assert.deepEqual(p,original)
  assert.equal(arrivals(fight(side([]),dummy,1)).length,0)
})

test('对手的传家宝只向对手一侧传送，装备移除和重新装上独立计时',()=>{
  const r=fight(dummy,side(),101)
  assert.ok(arrivals(r).length>0)
  for(const {unit} of arrivals(r))assert.ok(unit.side===1&&unit.pos<28)
  const withGear=(tick,...items)=>({tick,uid:1,items})
  const changes=[withGear(7,heirloom.id),withGear(17,heirloom.id,0),withGear(28),
    withGear(36,heirloom.id),withGear(57)]
  const p=side([])
  const edited=fight(p,dummy,101,true,changes)
  assert.deepEqual(arrivals(edited).map(w=>w.t),[5.4,11.2])
  assert.ok(edited.frames[29].units.find(u=>u.heirloom&&u.hp>0))
  assert.deepEqual(fight(p,dummy,101,false,changes),{...edited,frames:[]})
  assert.deepEqual(p,side([]))
})
