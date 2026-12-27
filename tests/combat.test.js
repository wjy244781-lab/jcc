import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HEROES, TRAITS, ITEMS, AUGMENTS, MUTATIONS, synergies, starHp, starPower } from '../game/content.js'
import { fight } from '../game/combat.js'

function team(entries, options={}) {
  const board = Array(28).fill(null)
  for (const [pos,id,items=[],star=1,mutation=null] of entries) {
    board[pos] = {uid:pos,id,star,items,mutation}
  }
  return {board, augments:[], ...options}
}
const duel = (hero, items=[], star=1, mutation=null) => team([[3,hero,items,star,mutation]])
const events = report => report.frames.flatMap(f=>f.events)
const dummy = () => duel(18,[38,38,38],3)

test('棋谱索引、羁绊门槛、合成配方与模式限定的同名强化完整', () => {
  for (const roster of [HEROES,TRAITS,ITEMS,AUGMENTS,MUTATIONS]) {
    const pool=roster===AUGMENTS?roster.filter(v=>v.active):roster
    assert.equal(pool.length,new Set(pool.map(v=>v.name)).size)
    roster.forEach((v,i) => {
      assert.equal(v.id,i)
      assert.ok(v.name && v.desc)
      assert.doesNotMatch(v.desc,/undefined|NaN/)
    })
  }
  assert.equal(HEROES.length,63)
  assert.equal(TRAITS.length,37)
  assert.deepEqual([1,2,3,4,5,6].map(c=>HEROES.filter(h=>h.cost===c).length),[14,13,13,12,8,3])
  assert.deepEqual(HEROES.filter(h=>h.back).map(h=>h.name),['普朗克','斯维因','伊莉丝','杰斯'])
  assert.equal(new Set(HEROES.map(h=>h.skill)).size,HEROES.length)
  for (const h of HEROES) {
    assert.ok(h.traits.every(id=>TRAITS[id]))
    assert.ok(h.cost >= 1 && h.cost <= 6)
    assert.ok(h.hp > 0 && h.as > 0 && h.range > 0 && (h.id===0 ? h.mana===0 : h.mana > 0))
  }
  for (const t of TRAITS) {
    if(t.type==='组队'){
      assert.equal(t.members.length,2)
      assert.equal(AUGMENTS[t.augment].trait,t.id)
      assert.equal(AUGMENTS[t.augment].name,t.name)
    } else {
      const members=HEROES.filter(h=>h.traits.includes(t.id)).map(h=>h.id)
      assert.deepEqual(new Set(members),new Set(t.members))
      if(members.length<t.levels.at(-1))assert.ok(ITEMS.some(i=>i.emblem===t.id),t.name)
    }
  }
  const expected = []
  for (let i=0;i<8;i++) for (let j=i;j<8;j++) expected.push([i,j])
  assert.deepEqual(ITEMS.slice(8,44).map(item=>item.parts),expected)
  assert.ok(ITEMS.slice(0,8).every(item=>item.parts.length === 0))
})

test('同一棋子的多份副本只计一次，备战席不计入羁绊', () => {
  const p=team([[3,7],[4,7],[5,10]],{bench:[{id:12},{id:18}]})
  assert.deepEqual(synergies(p).find(t=>t.id===3),{id:3,count:2,level:1})
  assert.deepEqual(synergies(p).find(t=>t.id===0),{id:0,count:1,level:0})
  p.board[3].items=[0]
  const opening=fight(p,duel(0)).frames[0].units
  assert.deepEqual(opening.map(u=>u.shield),[25,25,25,0])
  assert.deepEqual(synergies(team([])),[])
})

test('空阵、单边弃权与敌方镜像坐标', () => {
  const empty=team([])
  assert.equal(fight(empty,empty).winner,-1)
  assert.equal(fight(empty,duel(0)).winner,1)
  assert.equal(fight(duel(0),empty).winner,0)
  const p=team([[0,0],[4,5],[27,10]])
  const r=fight(p,p,123456)
  assert.deepEqual(r.frames[0].units.map(u=>u.pos),[28,32,55,27,23,0])
  assert.equal(r.frames.at(-1).t,r.duration)
})

test('星级、装备、异常突变和野怪倍率都进入初始属性', () => {
  assert.equal(starHp(3),3.24)
  assert.equal(starPower(3),2.25)
  const p=team([[0,18,[4,5],2,32],[21,6,[3]]])
  const q=team([[0,18]],{power:.5})
  const [tank,carry,mob]=fight(p,q,77).frames[0].units
  assert.equal(tank.maxHp,Math.round((HEROES[18].hp*1.8+150)*1.12))
  assert.equal(carry.maxHp,HEROES[6].hp)
  assert.equal(carry.mana,15)
  assert.equal(mob.maxHp,HEROES[18].hp/2)
})

test('63 名棋子的法力、被动、普攻计数和混沌能量分别结算', () => {
  for (const h of HEROES) {
    const r=fight(duel(h.id,[30,30,30]),dummy(),h.id+37)
    const cast=r.frames.find(f=>f.events.some(e=>e.from===0 && e.type==='cast'))
    if([0,25].includes(h.id)) {
      assert.equal(cast,undefined)
      assert.equal(r.stats[0].casts,0)
      assert.ok(r.stats[0].damage>0)
      continue
    }
    assert.ok(cast,h.skill)
    assert.equal(r.frames[0].units[0].mana,h.id===60 ? 3 : Math.min(h.startMana+90,h.mana))
    assert.ok(cast.units[0].mana < h.mana,h.skill)
    assert.ok(r.stats[0].damage>0,h.skill)
    assert.ok(r.stats[0].casts>0)
  }
})

test('连线技能可穿透多名敌人，范围伤害与单体伤害目标不同', () => {
  // Positions 24, 18 and 11 lie on the ray from 31 through 24.
  const enemies=team([[3,31],[9,31],[16,31],[27,31]])
  const line=fight(duel(32,[29,29]),enemies,1024)
  const focus=fight(duel(10,[29,29]),enemies,1024)
  const firstHits=r=>r.frames[1].events.filter(e=>e.type==='hit' && e.from===0)
  assert.equal(firstHits(line).length,3)
  assert.equal(firstHits(focus).length,1)
})

test('射程装备不会让近身范围技能在攻击距离外空放', () => {
  const p=team([[2,1,[65,30,30]]])
  const q=team([[24,1,[38,38]]])
  const r=fight(p,q,359)
  const beforeCast=[]
  for (const frame of r.frames) {
    if (frame.events.some(e=>e.type==='cast' && e.from===0)) {
      assert.ok(frame.events.some(e=>e.type==='hit' && e.from===0))
      break
    }
    beforeCast.push(frame.units[0].pos)
  }
  assert.ok(r.stats[0].casts)
  assert.ok(new Set(beforeCast).size>1)
})

test('免控、灼烧、破防与被动复生具有独立行为', () => {
  const caster = duel(12,[29,29])
  const stun = fight(caster,duel(7),55)
  const immune = fight(caster,duel(7,[42]),55)
  assert.ok(stun.frames.some(f=>f.units[1].stun))
  assert.ok(immune.frames.every(f=>!f.units[1].stun))
  const r=fight(duel(6,[29,21]),dummy(),90)
  assert.ok(r.frames.some(f=>f.units[1].burn && f.units[1].shred))
  const revival=fight(duel(11,[23,23,29],3),duel(0,[],1,44),77)
  const heals=events(revival).filter(e=>e.type==='heal' && e.from===1)
  assert.equal(heals.filter(e=>e.amount===revival.frames[0].units[1].maxHp).length,1)
})

test('相同种子生成完全相同的战报，不修改对局对象，省略录像不影响结果', () => {
  const p=team([[2,20,[19,34]],[4,22],[23,61,[41],2,5],[27,57]],{augments:[13,19,22]})
  const q=team([[3,49,[30,39]],[5,3,[14],2],[22,26],[25,62,[24]]],{augments:[14,18,21]})
  const original=structuredClone([p,q])
  const r=fight(p,q,1009)
  assert.deepEqual(fight(p,q,1009),r)
  assert.deepEqual(fight(p,q,1009,false),{...r,frames:[]})
  assert.deepEqual([p,q],original)
})

test('混合阵容回放不重叠，伤害、治疗、死亡、幸存和胜负与逐帧记录一致', () => {
  let seed=0x9240
  const roll=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed / 4294967296*n)
  }
  function randomTeam() {
    const available=Array.from({length:28},(_,i)=>i), entries=[]
    const count=3+roll(9)
    for(let j=0;j<count;j++){
      const pos=available.splice(roll(available.length),1)[0]
      const items=Array.from({length:roll(4)},()=>roll(ITEMS.length))
      entries.push([pos,roll(HEROES.length),items,1+roll(3),j===0 ? roll(MUTATIONS.length) : null])
    }
    return team(entries,{augments:Array.from({length:3},()=>roll(AUGMENTS.length))})
  }
  for (let i=0;i<80;i++) {
    const r=fight(randomTeam(),randomTeam(),seed)
    assert.ok(r.duration>0 && r.duration<=45)
    const tallies=r.stats.map(()=>({damage:0,taken:0,kills:0,healing:0,casts:0}))
    for (const frame of r.frames) {
      const occupied=new Set()
      for (const u of frame.units) {
        assert.ok(u.hp>=0 && u.hp<=u.maxHp && u.mana>=0 && u.mana<=u.maxMana && u.shield>=0)
        if (u.hp>0) {
          assert.ok(u.pos>=0 && u.pos<56 && !occupied.has(u.pos))
          occupied.add(u.pos)
        }
      }
      for (const e of frame.events) {
        assert.ok(Number.isFinite(e.amount) && e.amount>=0)
        const s=tallies[e.from]
        if (e.type==='hit') { s.damage+=e.amount; tallies[e.to].taken+=e.amount }
        if (e.type==='heal') s.healing+=e.amount
        if (e.type==='death') s.kills++
        if (e.type==='cast') s.casts++
      }
    }
    for (const result of r.stats) {
      for (const [key,n] of Object.entries(tallies[result.key])) assert.equal(result[key],n)
    }
    const all=[0,1].map(side=>r.frames.at(-1).units.filter(u=>u.side===side && u.hp>0))
    assert.deepEqual(r.survivors,all.map(team=>team.filter(u=>!u.summon).length))
    const victory=r.season.findIndex(s=>s.victoryTick!=null)
    if(victory>=0) {
      assert.equal(r.winner,victory)
      const last=r.frames.at(-1)
      assert.ok(last.events.some(e=>e.type==='cast' && e.mythic && last.units[e.from].id===60 &&
        last.units[e.from].star===3 && last.units[e.from].side===victory))
    }else if (r.winner!==-1) assert.ok(all[r.winner].length>0 && all[1-r.winner].length===0)
  }
})

test('第 03 章 67 套面板的生命、攻击、双抗、攻速和法力逐项还原',async()=>{
  const {chapters}=await import('../game/handbook.js')
  let count=0,hero
  for(const line of chapters[2].lines){
    const entry=line.match(/^(\d{2})　([^　]+)/)
    if(entry){
      hero=HEROES[Number(entry[1])-1]
      assert.equal(hero.name,entry[2])
    }
    const m=line.match(/生命 ([\d/]+)，攻击力 ([\d/]+)，攻速 ([.\d]+)，双抗各 (\d+)，(.+)。/)
    if(!m)continue
    count++
    const pos=line.startsWith('后两排')?17:3, form=pos>=14?hero.back:hero
    const hp=m[1].split('/').map(Number)
    assert.deepEqual(form.hpStars.slice(0,hp.length),hp)
    assert.deepEqual(form.adStars,m[2].split('/').map(Number))
    assert.equal(form.ad,form.adStars[0])
    assert.equal(form.as,Number(m[3]))
    assert.equal(form.armor,Number(m[4]))
    assert.equal(form.resist,Number(m[4]))
    if(m[5].includes('/')) assert.deepEqual([form.startMana,form.mana],m[5].match(/\d+/g).map(Number))
    assert.equal(form.hp,hp[0])
    assert.deepEqual(form.hpStars.map((v,i)=>Math.round(form.hp*starHp(i+1))),form.hpStars)
    assert.deepEqual(form.adStars.map((v,i)=>Math.round(form.ad*starPower(i+1))),form.adStars)
    if(hero.back){
      const u=fight(team([[pos,hero.id]]),team([])).frames[0].units[0]
      assert.equal(u.maxHp,form.hp)
      assert.equal(u.maxMana,form.mana)
    }
  }
  assert.equal(count,67)
})
test('位置切换直接改变普朗克和杰斯的伤害换算，处于单人羁绊也生效',()=>{
  const target=duel(4,[38,38,38],3)
  for(const [id,front,rear] of [[32,468,167.5],[52,540,375]]){
    for(const pos of [3,17]){
      const result=fight(team([[pos,id,[30,30,30]]]),target,99)
      const hit=events(result).find(e=>e.from===0&&e.type==='hit')
      const power=pos===3?front:rear
      assert.equal(hit.amount,Math.round(power*100/(HEROES[4].armor+100)),HEROES[id].name+' '+pos)
    }
  }
})
test('30 秒后进入加时，无人能造成伤害时于 45 秒结束，临时目标不额外扣血',()=>{
  const p=team([],{level:5,season:{dummies:[{uid:101,items:[]}]}})
  const r=fight(p,p,55)
  assert.equal(r.duration,45)
  assert.equal(r.winner,-1)
  assert.deepEqual(r.survivors,[0,0])
})
