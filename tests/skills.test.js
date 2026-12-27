import test from 'node:test'
import assert from 'node:assert/strict'
import {fight} from '../game/combat.js'
import {AUGMENTS,HEROES,ITEMS,heirloom} from '../game/content.js'

function player(entries,augments=[]) {
  const board=Array(28).fill(null)
  for(const [pos,id,star=1,items=[]] of entries) board[pos]={uid:pos,id,star,items}
  return {board,augments}
}
const mana=[30,30,30]
const hp=[38,38,38]
const dummy=()=>player([[3,4,3,hp]])
const single=(id,items=mana,star=1,pos=3)=>player([[pos,id,star,items]])
const events=(r,type,from=0)=>r.frames.flatMap(f=>f.events).filter(e=>e.from===from && e.type===type)
const firstHits=(r,from=0)=>r.frames[1].events.filter(e=>e.type==='hit' && e.from===from)
const perk=id=>AUGMENTS.find(a=>a.hero===id).id

test('全部 63 名棋子能进入战斗，纯被动、攻击计数和能量各自结算',()=>{
  assert.equal(HEROES.length,63)
  for (const h of HEROES) {
    const r=fight(single(h.id,mana,2),dummy(),h.id+700)
    const u=r.frames[0].units[0]
    assert.equal(u.maxMana,h.mana,h.name)
    assert.ok(r.stats[0].damage>0,h.name)
    assert.equal(r.stats[0].casts,events(r,'cast').length,h.name)
    if (h.id===0 || h.id===25) {
      assert.equal(r.stats[0].casts,0)
      assert.equal(u.mana,0)
    } else {
      assert.ok(r.stats[0].casts>0,h.name)
      assert.equal(u.mana,h.id===60?3:Math.min(h.startMana+90,h.mana),h.name)
    }
  }
})

test('维克托的首轮混沌风暴由五次死亡射线触发，法力装备无法跳过计数',()=>{
  const r=fight(single(60,mana,2),dummy(),3)
  const firstCast=r.frames.findIndex(f=>f.events.some(e=>e.type==='cast' && e.from===0))
  const opening=r.frames.slice(0,firstCast+1)
  assert.equal(events({frames:opening},'attack').length,5)
  assert.equal(opening.at(-1).units[0].mana,0)
  assert.equal(events(r,'stun')[0].amount,3)
  assert.ok(events(r,'hit').some(e=>e.magic==='true'))
})

test('双形战士由初始行决定整个战斗的射程和法力，锻炉拥有独立生命与单位编号',()=>{
  for(const id of [32,37,43,52]) for(const pos of [13,14]) {
    const r=fight(single(id,[],1,pos),dummy(),10+id)
    const u=r.frames[0].units[0]
    const h=pos<14?HEROES[id]:HEROES[id].back
    assert.equal(u.maxMana,h.mana)
    assert.equal(u.mana,h.startMana)
    assert.equal(u.back,pos>=14)
    assert.ok(r.frames.every(f=>f.units[0].back===u.back))
    if(id===52) {
      const forge=r.frames[0].units.find(t=>t.summon)
      assert.equal(forge.name,'海克斯科技锻炉')
      assert.equal(forge.maxHp,pos<14?800:600)
      assert.notEqual(forge.pos,u.pos)
      assert.equal(events(r,'attack',forge.key).length,0)
    }
  }
})

test('伤害取当前 AD 或 AP 和对方抗性，升星后 AP 倍率只取一次',()=>{
  const target=single(4,hp,3)
  const reduction=100/(100+HEROES[4].armor)
  for(const [i,ap] of [240,360,580,800].entries()) {
    const r=fight(single(11,mana,i+1),target,99)
    assert.equal(firstHits(r)[0].amount,Math.round(ap*reduction))
    const late=r.frames.find(f=>f.t===1)
    assert.ok(late.events.some(e=>e.type==='hit' && e.from===0 && e.amount===Math.round(ap*.5*reduction)))
  }
  const physical=fight(single(1,mana,2),target,15)
  assert.equal(firstHits(physical)[0].amount,Math.round(55*1.5*2.4*reduction))
  assert.equal(firstHits(physical)[0].magic,false)
})

test('拉克丝为自己施盾时锁蓝，护盾到期后恢复充能',()=>{
  const r=fight(single(4,mana,2),dummy(),100)
  const protectedFrames=r.frames.filter(f=>f.t>0 && f.t<4 && f.units[0].shield>0)
  assert.ok(protectedFrames.length>2)
  assert.ok(protectedFrames.every(f=>f.units[0].mana===0))
  assert.ok(r.frames.some(f=>f.t>4 && f.units[0].mana>0))
  assert.ok(events(r,'hit').some(e=>e.magic))
})

test('麦迪六发连射中前排可以挡住射向后排的子弹',()=>{
  const front=player([[3,18,3,hp],[9,4,3,hp],[16,4,3,hp]])
  const r=fight(single(5),front,321)
  const shots=r.frames.flatMap(f=>f.events).filter(e=>e.from===0)
  const salvo=shots.filter(e=>e.type==='hit' && e.sourceCast===1)
  assert.equal(salvo.length,6)
  assert.ok(salvo.every(e=>e.to===1))
})

test('爆爆英雄强化命中友军，带来重伤与真实灼烧',()=>{
  const entries=[[2,7,1,mana],[3,18,2,hp]]
  const plain=fight(player(entries),dummy(),42)
  const changed=fight(player(entries,[perk(7)]),dummy(),42)
  assert.ok(!firstHits(plain).some(e=>e.to===1))
  assert.ok(firstHits(changed).some(e=>e.to===1))
  assert.ok(events(changed,'hit').some(e=>e.to===1 && e.magic==='true'))
})

test('八个英雄强化仅作用于最强副本，包括禁普攻、替换技能与永久攻击力',()=>{
  const overrides=new Map([[9,65],[10,30],[30,80]])
  for (const id of [3,7,8,9,10,18,24,30]) {
    // Do not give the two shield-replacement heroes a shielding item.
    const p=player([[3,id,2,id===3||id===18?[29,29]:mana],[26,id,1]],[perk(id)])
    const baseline=structuredClone(p)
    const r=fight(p,dummy(),122)
    assert.deepEqual(p,baseline)
    const [strong,weak]=r.frames[0].units
    assert.equal(strong.maxMana,overrides.get(id)??HEROES[id].mana)
    assert.equal(weak.maxMana,HEROES[id].mana)
    if(id===8) {
      assert.equal(events(r,'attack').length,0)
      assert.ok(events(r,'attack',1).length>0)
      assert.ok(events(r,'move').length>2)
    }
    if(id===10) assert.equal(r.season[0].trundle[3],1.5*r.stats[0].casts)
    if(id===9) assert.equal(firstHits(r).length,3)
    if(id===3 || id===18) assert.equal(events(r,'shield').length,0)
    if(id===24) assert.equal(r.stats[0].healing,0)
  }
})

test('希尔科释放四只畸变体，每只打满五次，独立于普通攻击',()=>{
  const r=fight(single(46),dummy(),21)
  const ticks=r.frames.filter(f=>[.8,1.4,2,2.6,3.2].includes(f.t))
  assert.equal(ticks.length,5)
  for(const f of ticks) assert.equal(f.events.filter(e=>e.type==='hit' && e.from===0 && e.magic).length,4)
})

test('实验复制体在中途生成前隐藏，之后能行动，回放不改变战果',()=>{
  const emblem=ITEMS.find(i=>i.emblem===10).id
  const p=player([[3,18,2,[emblem,38,38]],[22,13,1],[26,23,1]])
  const q=player([[2,18,3,hp],[3,18,3,hp],[20,18,3,hp]])
  const r=fight(p,q,488)
  const clone=r.stats.find(u=>u.name?.includes('复制体'))
  assert.ok(clone)
  assert.equal(r.frames[0].units[clone.key].hp,0)
  assert.ok(r.frames.every(f=>f.units.length===r.stats.length))
  assert.ok(events(r,'attack',clone.key).length>0)
  assert.deepEqual(fight(p,q,488,false),{...r,frames:[]})
})

test('泽丽第三击置换为火花并弹射两个次要目标，受击不会填充计数',()=>{
  const r=fight(single(25),player([[3,4,3,hp],[4,4,3,hp],[9,4,3,hp]]),38)
  const attacks=r.frames.filter(f=>f.events.some(e=>e.from===0 && e.type==='attack')).slice(0,3)
  assert.deepEqual(attacks.map(f=>f.units[0].mana),[1,2,0])
  const hits=attacks[2].events.filter(e=>e.from===0 && e.type==='hit')
  assert.equal(new Set(hits.map(e=>e.to)).size,3)
  assert.ok(hits.slice(1).every(e=>Math.abs(e.amount*2-hits[0].amount)<=1))
})

test('崔丝塔娜击杀炮弹可弹射，跨回合攻击力增量归属于具体棋子',()=>{
  const p=single(22,mana,4), q=player([[3,4],[20,18,3,hp]])
  const r=fight(p,q,38)
  assert.deepEqual(firstHits(r).map(e=>e.to),[1,2])
  const growth=r.season[0].tristana
  assert.ok(growth[3]>=1.25)
  const base=fight(p,dummy(),10)
  const boosted=fight({...p,season:{tristana:growth}},dummy(),10)
  const other=fight({...p,season:{tristana:{4:growth[3]}}},dummy(),10)
  assert.ok(firstHits(boosted)[0].amount>firstHits(base)[0].amount)
  assert.equal(firstHits(other)[0].amount,firstHits(base)[0].amount)
})

test('兰博横排空弹按枚返蓝，剩下一名敌人时集中五弹',()=>{
  const p=single(55)
  const scattered=fight(p,player([[3,18,2,hp],[10,4,2,hp]]),38)
  const focused=fight(p,single(18,hp,3),38)
  assert.equal(firstHits(scattered).length,1)
  assert.equal(firstHits(focused).length,5)
  assert.equal(scattered.frames[1].units[0].mana-focused.frames[1].units[0].mana,80)
})

test('玛尔扎哈传送门击杀后，五层感染能随死亡转移至非横排目标',()=>{
  // Enough health to observe the infection after the 9999 true damage wave.
  const r=fight(single(57,mana,3),player([[3,4],[21,18,3,Array(3).fill(heirloom.id)]]),38)
  assert.equal(r.frames[1].units[1].hp,0)
  assert.ok(r.frames[1].units[2].hp>0)
  assert.ok(r.frames[1].units[2].burn)
  const tick=r.frames.find(f=>f.t===1).events.find(e=>e.from===0 && e.to===2 && e.magic)
  assert.equal(tick.amount,Math.round(5*400*100/(100+HEROES[18].armor)))
})
