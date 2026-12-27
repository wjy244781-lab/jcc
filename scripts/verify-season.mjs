// 对照第 02 章，独立核对游戏中的逐星技能与组队效果。
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { HEROES, TRAITS, AUGMENTS } from '../game/content.js'
import { bonds } from '../game/season-data.js'

const raw=readFileSync(process.argv[2]||'resource/jincc.txt','utf8').replace(/\r/g,'')
const text=raw.includes('第02章　')?raw.split('第02章　')[1].split('第03章　')[0]:raw
const paragraphs=text.split(/\n{2,}/).map(x=>x.trim())
const part=(head)=>paragraphs.find(x=>x.startsWith(head))?.split('\n')
const number=i=>String(i+1).padStart(2,'0')
const byCost=Array.from('一二三四五六',n=>part(n+'费（')[0].split('　')[1]
  .replace(/（[^）]+）/g,'').replace(/。$/,'').split('、'))
assert.deepEqual(byCost,HEROES.reduce((a,h)=>{a[h.cost-1].push(h.name);return a},byCost.map(()=>[])))
let forms=0,levels=0,extra=0
for(const h of HEROES) {
  const [head,...lines]=part(number(h.id)+'　'+h.name+'｜')
  const fields=head.split('｜')
  assert.deepEqual(fields[1].split('、'),h.traits.map(id=>TRAITS[id].name))
  const amounts=lines.filter(s=>s.startsWith('换算'))
  const body=lines.filter(s=>!amounts.includes(s))
  assert.equal(h.conversion || '',amounts.join('\n'))
  if (h.back) {
    assert.equal(fields.length,2)
    for (const [i,form] of [h,h.back].entries()) {
      const prefix=(i===0?'前':'后')+'两排【'+form.skill+'】'+form.manaText+'。'
      assert.ok(body[i].startsWith(prefix),h.name)
      assert.equal(form.desc,[body[i].slice(prefix.length),...body.slice(2)].join('\n'))
      forms++
    }
  } else {
    assert.equal(fields[2],h.preview || h.skill)
    assert.equal(fields[3],h.manaText)
    assert.equal(body.join('\n'),h.desc)
    forms++
  }
  for (const form of h.back?[h,h.back]:[h]) {
    assert.deepEqual((form.manaText.match(/\d+/g)||['0','0']).map(Number),[form.startMana,form.mana])
  }
  if(h.cost>=3){
    assert.ok(text.split('\n').includes(number(h.id)+'　'+h.name+'　'+h.fourStar),h.name)
    extra++
  }
}
for(const t of TRAITS) {
  const [head,members,...lines]=part('羁绊 '+number(t.id)+'　')
  assert.equal(head.split('　')[1].split(/[（｜]/)[0],t.name)
  const sourceLevels=head.split('｜')[1].split(' ')[0]
  assert.equal(sourceLevels,bonds[t.id].levels.join('/'))
  assert.equal(t.levels.join('/'),t.name==='炼金男爵'?sourceLevels+'/7':sourceLevels)
  levels+=t.levels.length
  assert.deepEqual(members.split('　')[1].split('、'),t.members.map(i=>HEROES[i].name))
  assert.ok(bonds[t.id].desc.startsWith(lines.join('\n')),t.name)
  // 单机版恢复炼金纹章及七人档，原有 3–6 人数值仍须与原文一致。
  const rules=t.name==='炼金男爵'?lines.filter(line=>!line.startsWith('版本说明　')):lines
  assert.ok(t.desc.startsWith(rules.join('\n')),t.name)
  if(t.augment!=null) {
    const a=AUGMENTS[t.augment]
    assert.equal(a.trait,t.id)
    assert.equal(a.desc,t.desc)
  }
}
const perks=AUGMENTS.filter(a=>a.effect==='hero').sort((a,b)=>a.hero-b.hero)
for (const [i,a] of perks.entries()) {
  const title=number(i)+'　'+HEROES[a.hero].name+'｜'+a.name
  const [head,...body]=part(title)
  assert.equal(head,title)
  assert.ok(a.desc.endsWith(body.join('\n')))
}
assert.deepEqual([HEROES.length,forms,extra,TRAITS.length,perks.length],[63,67,36,37,8])
console.log('核对通过 · 63 名棋子 · '+forms+' 个形态技能 · '+extra+' 条特殊四星参数 · 37 种羁绊共 '+levels+' 个档位 · 8 个英雄强化')
