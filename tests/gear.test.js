import assert from 'node:assert/strict'
import {test} from 'node:test'
import {existsSync,readFileSync} from 'node:fs'
import {chapters} from '../game/handbook.js'
import {seasonItems} from '../game/season-items.js'
import {ITEMS,HEROES} from '../game/content.js'
import {canWear,fuse,gearCapacity,canUseConsumable,useConsumable,syncInventory} from '../game/gear.js'
import {act,canCopy,createMatch} from '../game/match.js'
import {prepareGear} from '../game/gear-effects.js'
import {initSeason,afterFight,chooseSeason} from '../game/season.js'
import {fight} from '../game/combat.js'

const id=name=>ITEMS.find(i=>i.name===name).id
const unit=(hero=18,items=[],uid=1)=>({id:hero,uid,items,star:1,mutation:null})
function side(u=unit(),augments=[]){
  const p={board:Array(28).fill(null),bench:Array(9).fill(null),items:[],gold:20,hp:50,augments,streak:0}
  p.board[3]=u
  initSeason(p,()=>0)
  return p
}
const byCategory=category=>ITEMS.filter(i=>i.category===category)
const hooks={copy:()=>true,dice:()=>true,dummy:()=>true,pick:arr=>arr[0]}

test('原有 204 件装备逐条核对第 05 章，额外纹章不改变存档编号',()=>{
  const path=new URL('../resource/jincc.txt',import.meta.url)
  const source=existsSync(path)?readFileSync(path,'utf8'):chapters[4].lines.join('\n')
  assert.equal(ITEMS.length,205)
  assert.equal(ITEMS[204].name,'炼金男爵纹章')
  for (const item of ITEMS.slice(0,204)) {
    const original=seasonItems[item.id].desc
    assert.ok(source.includes(item.name)&&source.includes(original),item.name)
    if(item.name==='高维传家宝')assert.match(item.desc,/每 4 秒传送 1 名随机三星五费棋子/)
    else assert.equal(item.desc,original)
    assert.ok(Object.values(item.stats).every(Number.isFinite))
  }
  for (const [category,n] of Object.entries({
    基础装备:10,普通成装:36,光明装备:36,纹章:22,冠冕:3,神器:34,辅助装备:17,黑市装备:28
  })) assert.equal(byCategory(category).length,n,category)
  assert.equal(ITEMS[0].alias,'暴风大剑')
  assert.deepEqual(ITEMS[0].stats,{bonusAd:10})
  assert.deepEqual(ITEMS[4].stats,{armor:20})
  assert.deepEqual(ITEMS[7].stats,{resist:20})
  assert.deepEqual(ITEMS[5].stats,{hp:150})
  for (const i of byCategory('普通成装')) {
    const light=ITEMS[i.radiant]
    assert.equal(light.category,'光明装备')
    assert.equal(light.base,i.id)
    assert.equal(light.code,i.code)
    assert.deepEqual(light.parts,[])
  }
})

test('十件散件对称生成全部 55 个配方，仅合成 16 种纹章与 3 种冠冕',()=>{
  const basics=byCategory('基础装备')
  const out=new Set()
  for(const a of basics)for(const b of basics){
    const c=fuse(a.id,b.id)
    assert.equal(fuse(b.id,a.id),c)
    assert.deepEqual(ITEMS[c].parts,[a.id,b.id].sort((a,b)=>a-b))
    out.add(c)
  }
  assert.equal(out.size,55)
  assert.equal([...out].filter(i=>ITEMS[i].emblem!=null).length,16)
  assert.equal(ITEMS[fuse(44,3)].name,'家人纹章')
  assert.equal(ITEMS[fuse(45,2)].name,'法师纹章')
  assert.equal(ITEMS[fuse(44,45)].name,'金锅铲冠冕')
  assert.equal(ITEMS[fuse(2,6)].name,'珠光护手')
  assert.equal(fuse(8,0),-1)
  assert.equal(fuse(0,null),-1)
  assert.ok(!ITEMS.some(i=>[11,17].includes(i.emblem)))
  assert.equal(byCategory('纹章').filter(i=>!i.parts.length).length,6)
  assert.ok(!out.has(id('炼金男爵纹章')))
})

test('炼金男爵纹章唯一，携带者可用黑市微光道具，金拆后立即失去资格',()=>{
  const mark=id('炼金男爵纹章'),u=unit(0),p=side(u)
  assert.deepEqual(ITEMS[mark].stats,{hp:150})
  assert.equal(ITEMS[mark].emblem,6)
  const usable=()=>['次级微光复制器','微光复制器','完美微光'].map(n=>canUseConsumable(p,u,id(n)))
  assert.deepEqual(usable(),[false,false,false])
  assert.ok(canWear(u,mark))
  u.items.push(mark)
  assert.equal(canWear(u,mark),false)
  assert.deepEqual(usable(),[true,true,true])
  p.items.push(id('完美微光'),id('金制装备拆卸器'))
  assert.ok(useConsumable({},p,u,0,hooks))
  assert.equal(p.hp,56)
  assert.ok(useConsumable({},p,u,0,hooks))
  assert.deepEqual(p.items,[id('金制装备拆卸器'),mark])
  assert.deepEqual(usable(),[false,false,false])
})

test('唯一装备、三格手套、场上和备战席与背包冠冕人口',()=>{
  const u=unit(18,[id('蓝霸符')])
  assert.equal(canWear(u,id('蓝霸符')),false)
  assert.equal(canWear(u,id('窃贼手套')),false)
  assert.equal(canWear(u,id('装备拆卸器')),false)
  assert.equal(canWear(u,id('锐利之刃')),true)
  for (const item of ITEMS.filter(i=>i.slots===3)){
    assert.equal(canWear(unit(),item.id),true)
    assert.equal(canWear(unit(18,[item.id]),0),false)
  }
  const p=side(unit(18,[67]))
  p.bench[0]=unit(16,[68])
  p.items=[69,9]
  assert.equal(gearCapacity(p),3)
})

test('14 种消耗品预览不改变对局，目标判定与实际使用一致',()=>{
  const covered=new Set()
  const check=(name,ok,hero=8,gear=[],setup=()=>{})=>{
    const u=unit(hero,gear),p=side(u),item=id(name)
    p.items=[item]
    setup(p,u)
    const before=structuredClone(p)
    assert.equal(canUseConsumable(p,u,item,canCopy),ok,name)
    assert.deepEqual(p,before,name)
    assert.equal(useConsumable({},p,u,0,hooks),ok,name)
    if(!ok)assert.deepEqual(p,before,name)
    covered.add(item)
  }
  for(const name of ['装备拆卸器','金制装备拆卸器','装备重铸器','装备重铸器（变废为宝）','杰作升级']){
    check(name,false)
    check(name,true,8,[8])
  }
  check('杰作升级',false,8,[0,ITEMS[8].radiant])
  for(const name of ['次级微光复制器','微光复制器','次级英雄复制器','微型英雄复制器','英雄复制器'])check(name,true)
  check('次级微光复制器',false,59)
  check('微光复制器',false,0)
  check('次级英雄复制器',false,59)
  check('微型英雄复制器',false,20)
  check('完美微光',true)
  check('完美微光',false,0)
  check('完美微光',false,8,[],p=>p.hp=p.maxHp=125)
  check('彩色点心',false)
  for(const hp of [3,4])check('彩色点心',hp>3,8,[],(p,u)=>{p.hp=hp;u.mutation=57})
  check('灌铅骰子',true)
  check('灌铅骰子',false,8,[],p=>p.closed=true)
  check('训练假人',true)
  assert.equal(covered.size,ITEMS.filter(i=>i.consumable).length)
})

test('复制器预览与实战共用备战席限制，满席时直接升星仍可使用',()=>{
  const g=createMatch(49,'easy'),p=g.players[0],copy=id('英雄复制器')
  p.items=[copy]
  p.board.fill(null)
  p.board[3]=unit(8,[],g.uid++)
  p.benchLimit=1
  p.bench[0]=unit(0,[],g.uid++)
  assert.equal(canUseConsumable(p,p.board[3],copy,canCopy),false)
  assert.ok(act(g,'equip',0,3))
  assert.deepEqual(p.items,[copy])
  p.bench[0].id=8
  g.pool[8]=0
  assert.equal(canUseConsumable(p,p.board[3],copy,canCopy),true)
  assert.equal(act(g,'equip',0,3),null)
  assert.equal(p.board[3].star,2)
  assert.equal(p.bench[0],null)
  assert.deepEqual(p.items,[])
})

test('杰作升级多件待选能读档，光明装备卸回背包且不可重复领取',()=>{
  const p=side(unit(18,[8,9,11]))
  p.items.push(id('杰作升级'))
  assert.ok(useConsumable({},p,p.board[3],0,hooks))
  const saved=JSON.parse(JSON.stringify(p))
  assert.ok(chooseSeason(saved,1))
  assert.deepEqual(saved.items,[ITEMS[9].radiant])
  assert.deepEqual(saved.board[3].items,[8,11])
  assert.equal(chooseSeason(saved,1),false)
  const offer={kind:'loot',title:'自选',echo:true,options:[{id:15,cost:0}]}
  saved.season.offers.push(offer)
  assert.ok(chooseSeason(saved,0))
  assert.equal(saved.season.runes[195].repeatId,15)
  p.board[3]=null
  assert.ok(chooseSeason(p,0))
  assert.deepEqual(p.items,[id('杰作升级')])
  assert.equal(p.season.offers.length,0)
})

test('重铸和消耗品限制，拒绝错误目标不会扣除道具',()=>{
  const u=unit(59,[id('锐利之刃')]),p=side(u)
  p.items=[id('次级英雄复制器'),id('装备重铸器（变废为宝）'),id('完美微光')]
  const before=structuredClone(p)
  assert.equal(useConsumable({},p,u,0,hooks),false)
  assert.deepEqual(p,before)
  assert.ok(useConsumable({},p,u,1,hooks))
  assert.equal(ITEMS[p.items.at(-1)].category,'神器')
  assert.equal(ITEMS[p.items[1]].name,'装备重铸器（变废为宝）')
  assert.ok(useConsumable({},p,u,2,hooks))
  assert.equal(p.hp,56)
  p.items.push(id('金制装备拆卸器'),id('装备拆卸器'))
  syncInventory(p)
  assert.equal(ITEMS[p.items.at(-1)].name,'装备重铸器')
})

test('战斗临时手套成装、幸运手套、单件光明、白蹭和永久狂暴替换',()=>{
  for(const [name,category] of Object.entries({
    窃贼手套:'普通成装',光明窃贼手套:'光明装备',辅助手套:'辅助装备',铁匠手套:'神器'
  })){
    const p=side(unit(16,[id(name)]),[251])
    const [copy]=prepareGear([structuredClone(p)],()=>.25)
    const items=copy.board[3].items
    assert.equal(items.length,3)
    assert.equal(new Set(items).size,3)
    assert.ok(items.slice(1).every(i=>ITEMS[i].category===category))
    const f=fight(p,side(),1,true)
    assert.equal(f.frames[0].units[0].items.length,3)
    assert.deepEqual(p.board[3].items,[id(name)])
  }
  const p=side(unit(16,[11]),[292])
  prepareGear([p],()=>0)
  assert.deepEqual(p.board[3].items,[ITEMS[11].radiant])
  p.board[3].items=[11,8,9]
  p.board[4]=unit(18,[0],2)
  p.augments=[295]
  prepareGear([p],()=>0)
  assert.deepEqual(p.board[4].items,[0,11])
  p.augments=[289]
  p.items=[8,9,0]
  syncInventory(p)
  assert.deepEqual(p.items,[17,17,0])
  assert.deepEqual(p.board[3].items,[17,17,17])
})

test('冕卫和强化盾值、狂徒面板、开局层数、双抗和装备技能效果在战斗实际生效',()=>{
  const first=(items,augments=[])=>fight(side(unit(18,items),augments),side(),107,true).frames[0].units[0]
  const crown=first([25])
  const double=first([25],[68])
  assert.equal(crown.shield,Math.round(crown.maxHp*.25))
  assert.equal(double.shield,Math.round(double.maxHp*.5))
  assert.equal(first([38]).maxHp,Math.round((HEROES[18].hp+600)*1.12))
  assert.equal(first([ITEMS[38].radiant]).maxHp,Math.round((HEROES[18].hp+1000)*1.2))
  const red=fight(side(unit(1,[16,38])),side(unit(18,[38])),205,true)
  assert.ok(red.frames.some(f=>f.units[1].burn))
  const mirror=fight(side(unit(1,[120])),side(),208,true)
  assert.ok(mirror.frames[0].units.some(u=>u.summon&&u.name==='镜像'))
})

test('炼金男爵黑市保留微光强化及不同等级奖励，坚定投资器跨回合兑现一次',()=>{
  const p=side(unit(8,[id('坚定投资器')]),[99])
  p.board[0]=unit(20,[],2)
  p.board[1]=unit(30,[],3)
  p.season.shimmer=95
  afterFight(p,{},0,1,false)
  assert.ok(p.season.offers[0].options.slice(0,3).every(o=>ITEMS[o.id].tier===0))
  assert.ok(chooseSeason(p,3))
  assert.equal(p.gold,26)
  assert.equal(p.hp,54)
  p.season.shimmer=395
  afterFight(p,{},0,1,false)
  assert.equal(ITEMS[p.season.offers[0].options[0].id].tier,3)
  assert.ok(chooseSeason(p,0))
  for(let i=0;i<9;i++)afterFight(p,{investments:[1]},0,1,true)
  assert.equal(p.gold,31)
  assert.ok(!p.board[3].items.length)
  assert.deepEqual(p.items.slice(-2).map(i=>ITEMS[i].name),['钻石之手','英雄复制器'])
})

test('全部可装备条目可与其他装备共同对战且无异常数值',()=>{
  for(const i of ITEMS.filter(i=>!i.consumable&&i.category!=='历史道具')){
    const p=side(unit(i.id%63,[i.id],1))
    p.board[4]=unit(0,[38,43],3)
    p.board[23]=unit(11,[27,29],4)
    const q=side(unit(18,[38,34,43],6))
    q.board[23]=unit(23,[38,14],10)
    const r=fight(p,q,77+i.id,true)
    assert.ok(r.frames.at(-1).units.every(u=>Number.isFinite(u.hp+u.shield+u.mana)),i.name)
    assert.ok(r.stats.every(s=>Number.isFinite(s.damage+s.taken+s.healing)),i.name)
  }
})
