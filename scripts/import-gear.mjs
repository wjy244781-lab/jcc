// Run at authoring time. The web client and offline builds only load the resulting data.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import { bonds } from '../game/season-data.js'

const text=readFileSync(new URL('../resource/jincc.txt',import.meta.url),'utf8').replaceAll('\r','')
const chapter=text.slice(text.indexOf('\n第05章'),text.indexOf('\n第06章'))
const lines=chapter.split('\n').map(s=>s.trim()).filter(Boolean)
function part(start,end) {
  const from=lines.findIndex(l=>l.startsWith(start))
  const until=lines.findIndex((l,i)=>i>from&&l.startsWith(end))
  assert.ok(from>=0&&until>from,start)
  return lines.slice(from+1,until)
}
const entries=(start,end)=>part(start,end).filter(s=>/^\d\d　/.test(s)).map(s=>s.slice(3))
const keys={'攻击力':'bonusAd','攻速':'speed','法强':'ap','生命':'hp','护甲':'armor','魔抗':'resist','初始法力':'start',
  '暴击率':'crit','全能吸血':'vamp','伤害增幅':'amp','伤害减免':'reduction'}
function readStats(desc) {
  const stats={}
  for(const match of desc.split('。')[0].matchAll(/(?:^|，)(攻击力|攻速|法强|生命|护甲|魔抗|初始法力|暴击率|全能吸血|伤害增幅|伤害减免) (\d+)/g))
    stats[keys[match[1]]]=Number(match[2])
  return stats
}
const rows=[]
function add(category,input,desc,extra={}) {
  const unique=input.includes('〔唯一〕')||category==='纹章'
  const word=input.replace('〔唯一〕','')
  const alias=word.match(/（(.+)）$/)?.[1]
  const name=alias&&alias!=='变废为宝'?word.split('（')[0]:word
  const stats=readStats(desc)
  const slots=['窃贼手套','光明窃贼手套','铁匠手套','辅助手套'].includes(name)?3:1
  const row={category,name,...(name!==word?{alias}:{}),desc,stats,parts:[],slots,
    ...(category==='消耗品'?{consumable:true}:{}),...(unique?{unique}:{}),...extra}
  if(category==='普通成装'||category==='光明装备') {
    const isLight=category==='光明装备'
    if(row.code===4)stats.manaHit=isLight?10:5
    if(row.code===21||row.code===8)row.passive='spellCrit'
    if(row.code===27)stats.bonusHp=isLight?15:7
    if(row.code===29)stats.bonusHp=isLight?12:8
    if(row.code===31)stats.bonusHp=isLight?15:9
    if(row.code===34)stats.bonusHp=isLight?20:12
  }
  if(name==='狙神纹章'||name==='狙击手的专注')stats.reach=2
  if(name==='疾射火炮')stats.reach=1
  if(name.endsWith('毒素倾泻')||name.startsWith('毒素倾泻'))stats.manaHit=row.tier===3?10:5
  assert.ok(name&&desc)
  assert.ok(!rows.some(i=>i.name===name),name)
  rows.push(row)
  return row
}

const components=entries('一、基础装备','二、普通成装').map(s=>s.split('　'))
const order=[0,1,2,3,4,6,7,5,8,9]
const idOf=name=>{
  const at=order.indexOf(components.findIndex(([key])=>key.split('（')[0]===name))
  assert.ok(at>=0,name)
  return at<8?at:at+36
}
const pair=s=>s.split(' ＋ ').map(idOf).sort((a,b)=>a-b)
const basic=i=>add('基础装备',...components[order[i]])
for(let i=0;i<8;i++)basic(i)
const ordinary=part('二、普通成装','三、纹章').filter(s=>/^\d\d　|^常规　|^光明　/.test(s))
const pairs=[]
for(let i=0;i<ordinary.length;i+=3) {
  const [input,recipe]=ordinary[i].slice(3).split('｜')
  const [_,light,lightDesc]=ordinary[i+2].split('　')
  pairs.push({code:i/3+1,input,parts:pair(recipe),desc:ordinary[i+1].slice(3),light,lightDesc})
}
pairs.sort((a,b)=>a.parts[0]-b.parts[0]||a.parts[1]-b.parts[1])
assert.equal(pairs.length,36)
pairs.forEach(({code,input,parts,desc},i)=>add('普通成装',input,desc,{code,parts,radiant:i+70}))
basic(8);basic(9)
for (const s of entries('可合成纹章（16','冠冕类装备')) {
  const cells=s.split('｜')
  const name=cells[0],desc=cells.at(-1),parts=cells.length===3?pair(cells[1]):[]
  const emblem=bonds.findIndex(t=>t.name+'纹章'===name)
  assert.ok(emblem>=0,name)
  add('纹章',name,desc,{emblem,parts})
}
for (const s of entries('冠冕类装备','四、神器')) {
  const [name,recipe,desc]=s.split('｜')
  add('冠冕',name,desc,{parts:pair(recipe)})
}
assert.equal(rows.length,70)
pairs.forEach(({code,light,lightDesc},i)=>add('光明装备',light,lightDesc,{code,base:i+8}))
for(const [category,start,end] of [['神器','四、神器','五、辅助装备'],['辅助装备','五、辅助装备','六、炼金男爵']]){
  const list=entries(start,end)
  list.forEach((s,i)=>{const [n,d]=s.split('　');add(category,n,d,{code:i+1})})
}
assert.equal(rows.length,157)
const black=(n,d,code,tier)=>add('黑市装备',n,d,{blackMarket:true,code,tier})
entries('回收装备（3','成套黑市装备').forEach((s,i)=>{const [n,d]=s.split('　');black(n,d,i+1,0)})
const sets=part('成套黑市装备','特殊奖励与黑市消耗品').filter(s=>!/^\d\d　/.test(s))
assert.equal(sets.length,24)
sets.forEach((s,i)=>{const [n,d]=s.split('　');black(n,d,4+Math.floor(i/3),1+i%3)})
entries('特殊奖励与黑市消耗品','七、消耗品').forEach((s,i)=>{
  const [n,d]=s.split('　')
  if(i===0)black(n,d,12,4)
  else add('消耗品',n,d,{blackMarket:true,tier:i})
})
entries('七、消耗品','其他特殊条目').forEach((s,i)=>{
  const [n,d]=s.split('　')
  add(i<10?'消耗品':'特殊装备',n,d)
})
for(const s of part('其他特殊条目','八、口径').slice(0,3)){
  const [n,d]=s.split('　')
  add(n==='彩色点心'?'消耗品':'历史道具',n,d)
}
assert.equal(rows.length,204)
// 追加单机规则，保留第 05 章原有的所有装备编号，兼容旧存档。
const baron=bonds.findIndex(t=>t.name==='炼金男爵')
assert.ok(baron>=0)
add('纹章','炼金男爵纹章','生命 150。携带者获得炼金男爵羁绊。可从纹章自选或随机纹章奖励中获得，无法合成。',{emblem:baron,alias:'炼金纹章'})
assert.equal(new Set(rows.filter(i=>i.parts.length).map(i=>i.parts.join())).size,55)
const header='// Generated by node scripts/import-gear.mjs from resource/jincc.txt chapter 05.\n'
writeFileSync(new URL('../game/season-items.js',import.meta.url),header+'export const seasonItems = [\n  '+rows.map(o=>JSON.stringify(o)).join(',\n  ')+'\n]\n')
