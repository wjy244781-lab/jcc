import test from 'node:test'
import assert from 'node:assert/strict'
import { HEROES, AUGMENTS } from '../game/content.js'
import { spellStyle, variantFor, castCue } from '../ui/incantations.js'

const strength = ['life','radius','sparks','orbits','brightness']
const hex = /^#[0-9a-f]{6}$/i

test('63 名棋子均有可用的技能名、手势、双色和特效参数',()=>{
  assert.equal(HEROES.length,63)
  for (const h of HEROES) {
    const s=spellStyle(h.id)
    assert.equal(s.id,h.id)
    assert.equal(s.cost,h.cost,h.name)
    assert.match(s.name,/\S/,h.name)
    if (![53,59].includes(h.id)) assert.equal(s.name,h.skill,h.name)
    assert.match(s.gesture,/^[a-z]+$/,h.name)
    assert.match(s.ink,hex,h.name)
    assert.match(s.accent,hex,h.name)
    assert.notEqual(s.ink,s.accent,h.name)
    for (const k of strength) {
      assert.ok(Number.isFinite(s[k]) && s[k]>=0,h.name+' '+k)
      if (k!=='orbits') assert.ok(s[k]>0,h.name+' '+k)
    }
    assert.ok(Number.isInteger(s.sparks) && Number.isInteger(s.orbits))
    assert.ok(s.brightness<=1)
  }
})

test('每升一费，持续时间、范围、火花、轨道数和蓄力亮度均严格递增',()=>{
  const groups=Array.from({length:6},(_,i)=>HEROES.filter(h=>h.cost===i+1).map(h=>spellStyle(h.id)))
  assert.ok(groups.every(group=>group.length>0))
  for (let i=1;i<groups.length;i++) {
    for (const k of strength) {
      const previous=Math.max(...groups[i-1].map(s=>s[k]))
      const current=Math.min(...groups[i].map(s=>s[k]))
      assert.ok(current>previous,i+' → '+(i+1)+' '+k)
    }
  }
})

test('四名双形战士按前后排切换手势和技能名，八种英雄强化使用强化名称',()=>{
  const forms=HEROES.filter(h=>h.back)
  assert.equal(forms.length,4)
  for(const h of forms) {
    const front=spellStyle(h.id), rear=spellStyle(h.id,{back:true})
    assert.equal(front.name,h.skill)
    assert.equal(rear.name,h.back.skill)
    assert.notEqual(front.gesture,rear.gesture,h.name)
    assert.equal(front.cost,rear.cost)
  }
  const perks=AUGMENTS.filter(a=>a.hero!=null)
  assert.equal(perks.length,8)
  for(const perk of perks) {
    const s=spellStyle(perk.hero,{enhanced:true})
    assert.equal(s.name,perk.name)
    assert.equal(s.enhanced,true)
    assert.equal(s.cost,HEROES[perk.hero].cost)
  }
})

test('金克丝按三段轮转，塞薇卡优先采用实际随机结果，缺少变体时按序号回退',()=>{
  for(const [id,names] of [
    [53,['震荡电磁波','嚼火者手雷','超究极死神飞弹']],
    [59,['喷火器','伸缩拳','嚼一嚼','头奖']]
  ]) {
    for(let castNo=1;castNo<=names.length*2;castNo++) {
      const expected=(castNo-1)%names.length
      assert.equal(variantFor(id,castNo),expected)
      assert.equal(spellStyle(id,{castNo}).name,names[expected])
    }
  }
  assert.equal(spellStyle(59,{castNo:1,variant:3}).name,'头奖')
  assert.equal(spellStyle(59,{castNo:4,variant:0}).name,'喷火器')
})

function frame(id,cast) {
  return {
    t:3,
    units:[{id,side:0,pos:31},{id:0,side:1,pos:24},{id:2,side:1,pos:16},{id:4,side:0,pos:30}],
    events:[cast]
  }
}

test('旧录像缺少起止格、序号和变体时能恢复目标并去重，重复读取不改存档',()=>{
  const e={type:'cast',from:0,to:1,amount:0,magic:true}
  const f=frame(53,e)
  for(const to of [1,2,2,3]) f.events.push({type:'hit',from:0,to,amount:40})
  const saved=structuredClone(f)
  const cue=castCue(f,e,3)
  assert.equal(cue.a,31)
  assert.equal(cue.b,24)
  assert.equal(cue.castNo,3)
  assert.equal(cue.name,'超究极死神飞弹')
  assert.deepEqual(cue.targets,[16])
  assert.ok(Number.isFinite(cue.seed) && cue.start<f.t)
  assert.deepEqual(castCue(f,e,3),cue)
  assert.deepEqual(f,saved)
})

test('新录像使用实际施法格、位移落点和锻炉位置，过滤其他施法、友军和零伤害',()=>{
  const e={type:'cast',from:0,to:1,origin:0,target:8,landing:9,castNo:2,
    targets:[8,10,10],allies:[30,31],forge:34}
  const f=frame(52,e)
  f.units[0].back=true
  for(const patch of [{},{target:13,sourceCast:1},{target:14,from:1},{target:15,to:3},{target:17,amount:0}]) {
    f.events.push({type:'hit',from:0,to:2,amount:40,sourceCast:2,target:12,...patch})
  }
  const cue=castCue(f,e,5)
  assert.equal(cue.name,HEROES[52].back.skill)
  assert.equal(cue.castNo,2)
  assert.deepEqual([cue.a,cue.b,cue.landing,cue.forge],[0,8,9,34])
  assert.deepEqual(cue.targets,[10,12])
  assert.deepEqual(cue.allies,[30,31])
})

test('赛恩复用召唤者的棋子编号时单独选择四费猛击',()=>{
  const e={type:'cast',from:0,to:1}
  const f=frame(6,e)
  f.units[0].name='赛恩'
  const cue=castCue(f,e,1)
  assert.equal(cue.name,'残虐猛击')
  assert.equal(cue.sion,true)
  assert.equal(cue.cost,4)
  assert.equal(cue.gesture,'slam')
})
