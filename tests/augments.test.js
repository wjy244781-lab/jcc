import test from 'node:test'
import assert from 'node:assert/strict'
import {AUGMENTS,OLD_AUGMENTS,HEROES,TRAITS,ITEMS,synergies} from '../game/content.js'
import {chapters} from '../game/handbook.js'
import {act,createMatch,POOL_SIZES,income} from '../game/match.js'
import {fight} from '../game/combat.js'

const units=p=>p.board.concat(p.bench).filter(Boolean)
const player=g=>g.players[0]
const run=(g,...args)=>assert.equal(act(g,...args),null,g.stage+' '+args.join(' '))
const step=g=>{run(g,'start');run(g,'next')}
const has=(p,name)=>p.items.some(i=>ITEMS[i].name===name)
const label=no=>no+' '+AUGMENTS[no-1].name
const catalog=new Map()
const tables=new Map()

// Capture real choice points for the silver / gold / prismatic distributions
// 112, 231 and 323. Heal the observer between rounds so all three stages run.
// Vary only the saved RNG cursor when replaying the free first-slot reroll.
// This exercises the actual eligibility predicate without injecting options.
function capture(){
  if(tables.size)return
  for(const seed of [49,12,27]){
    const g=createMatch(seed,'easy')
    for(let turn=0;turn<20;turn++){
      const p=player(g)
      p.hp=p.maxHp
      if(g.choice?.type==='augment'){
        const tier=g.choice.tier,base=structuredClone(g)
        base.lastBattle=null
        const row=new Map()
        tables.set(g.stage+'/'+tier,row)
        const inspect=(session,index)=>{
          const id=session.choice.options[index],a=AUGMENTS[id]
          assert.ok(a.active&&a.tier===tier,label(id+1))
          if(row.has(id+1))return
          const entry={base,index,cursor:session.rng,choice:structuredClone(session.choice)}
          row.set(id+1,entry)
          if(!catalog.has(id+1)||catalog.get(id+1).base.round>base.round)catalog.set(id+1,entry)
        }
        for(let i=0;i<3;i++)inspect(g,i)
        for(let i=1;i<=1300;i++){
          const sample={...base,rng:Math.imul(0x9e3779b1,i)>>>0,choice:structuredClone(base.choice)}
          run(sample,'rerollChoice',0)
          inspect(sample,0)
        }
        if(g.stage==='4-2')break
        // Keep later choice rounds open, and avoid modifying their quality.
        const index=g.choice.options.findIndex(id=>![58,161,216].includes(id+1))
        run(g,'choose',index)
      }else if(g.choice)run(g,'choose',0)
      if(p.board.filter(Boolean).length<p.level&&p.shop.some(i=>i!=null)&&!p.closed&&!p.idle){
        const i=p.shop.findIndex(id=>id!=null&&HEROES[id].cost<=p.gold)
        if(i!==-1)run(g,'buy',i)
      }
      step(g)
    }
  }
}
function select(no,setup){
  capture()
  const entry=catalog.get(no)
  assert.ok(entry,'未抽到 '+label(no))
  const g=structuredClone(entry.base)
  g.choice=structuredClone(entry.choice)
  g.rng=entry.cursor
  if(setup)setup(g,player(g))
  run(g,'choose',entry.index)
  assert.equal(player(g).augments.at(-1),no-1,label(no))
  return g
}

function conservation(g,why){
  const counts=g.pool.slice()
  for(const p of g.players){
    assert.ok(Number.isFinite(p.hp+p.gold+p.xp+p.freeRolls),why)
    assert.ok(p.items.every(i=>ITEMS[i]),why)
    if(p.hp<=0)continue
    for(const u of [...units(p),...(p.season.storage||[]),p.season.away].filter(Boolean))
      counts[u.id]+=u.copies??3**Math.min(2,u.star-1)
    p.shop.forEach((id,i)=>{if(id!=null)counts[id]+=p.shopStars[i]===2?3:1})
  }
  if(g.choice?.type==='draft')for(const o of g.choice.options)counts[o.id]++
  assert.deepEqual(counts,HEROES.map(h=>POOL_SIZES[h.cost]),why+' 的共享卡池')
}

test('第 04 章的 306 条归档保留原文和品质，禁用、限定与 9 条早期记录分离',()=>{
  const chapter=chapters[3].lines
  assert.equal(AUGMENTS.length,306)
  assert.equal(new Set(AUGMENTS.map(a=>a.name)).size,304)
  assert.equal(OLD_AUGMENTS.length,9)
  assert.deepEqual([1,2,3].map(t=>AUGMENTS.filter(a=>a.tier===t).length),[68,146,92])
  assert.deepEqual(AUGMENTS.filter(a=>!a.active).map(a=>a.no),[89,142,304])
  assert.equal(AUGMENTS.filter(a=>a.active).length,303)
  assert.equal(AUGMENTS.filter(a=>a.trait!=null).length,8)
  assert.equal(AUGMENTS.filter(a=>a.hero!=null).length,8)
  for(const [index,a] of AUGMENTS.entries()){
    assert.equal(a.id,index)
    assert.equal(a.no,index+1)
    const i=chapter.findIndex(line=>line.startsWith(String(a.no).padStart(3,'0')+'　〔'))
    assert.ok(i>=0&&chapter[i].endsWith(a.name),label(a.no))
    assert.equal(chapter[i+1],a.note,label(a.no))
  }
})

test('三个强化回合按档位筛选，受限时段和历史记录不进入相应候选',()=>{
  capture()
  assert.equal(tables.size,9)
  for(const [key,row] of tables){
    const stage=key.split('/')[0]
    const excluded={'2-1':[48,176,190],'3-2':[31,199,209,216],'4-2':[58,216,260]}[stage]
    for(const no of [...excluded,89,142,304])assert.ok(!row.has(no),stage+' '+label(no))
  }
  assert.deepEqual([...catalog.keys()].sort((a,b)=>a-b),AUGMENTS.filter(a=>a.active).map(a=>a.no))
})

test('303 个可选符文逐一经实际候选选择、战斗、结算与下一轮备战，卡池守恒',()=>{
  capture()
  let tested=0
  for(const a of AUGMENTS.filter(a=>a.active)){
    const g=select(a.no)
    const p=player(g),why=label(a.no)
    conservation(g,why)
    run(g,'start')
    const last=g.battle.frames.at(-1)
    assert.ok(last.units.length&&last.units.every(u=>Number.isFinite(u.hp+u.maxHp+u.shield+u.mana)),why)
    assert.ok(g.battle.stats.every(u=>Number.isFinite(u.damage+u.taken+u.healing+u.casts)),why)
    const round=g.round
    run(g,'next')
    assert.equal(g.round,round+1,why)
    assert.equal(g.phase,'prep',why)
    assert.ok(p.augments.includes(a.id),why)
    if(a.hero==null&&a.trait==null){
      const state=p.season.runes[a.no]
      assert.equal(state.fights,1,why)
      assert.equal(state.age,1,why)
    }
    conservation(g,why)
    tested++
  }
  assert.equal(tested,303)
})

// Clear the human roster for targeted fixtures while returning the original
// cards (including shop reservations) to the single shared pool.
function clear(g,p){
  for(const u of units(p))g.pool[u.id]+=u.copies??3**(u.star-1)
  p.shop.forEach((id,i)=>{if(id!=null)g.pool[id]+=p.shopStars[i]===2?3:1})
  p.board.fill(null);p.bench.fill(null);p.shop.fill(null);p.shopStars.fill(1)
  p.items=[]
  p.gold=50
}
function reserve(g,id,star=1){
  g.pool[id]-=3**(star-1)
  assert.ok(g.pool[id]>=0,HEROES[id].name)
  return {id,star,items:[],uid:g.uid++,mutation:null}
}

test('强化即时金币、利息、免费刷新、连胜与跨回合锻造器奖励一致',()=>{
  for(const [no,gold] of [[34,7],[37,4],[77,8],[78,18],[215,15],[258,25],[285,26],[286,45],[287,5],[288,60]]){
    const p=player(select(no,clear))
    assert.equal(p.gold,50+gold,label(no))
    if(no===37)assert.equal(p.streak,4)
    if([215,258,287].includes(no)){
      p.gold=130
      assert.equal(income(p).interest,{215:0,258:10,287:7}[no])
    }
  }
  const g=select(19),p=player(g),balance=p.gold
  assert.equal(p.freeRolls,11)
  run(g,'roll')
  assert.equal(p.freeRolls,10)
  assert.equal(p.gold,balance)
  const echo=select(195,clear),q=player(echo)
  const offer=q.season.offers[0],chosen=offer.options[1].id
  assert.equal(offer.options.length,3)
  run(echo,'season',1)
  assert.deepEqual(q.items,[chosen])
  step(echo);step(echo)
  assert.deepEqual(q.items,[chosen,chosen,chosen])
})

test('前瞻思维在第 5 场玩家对战后结算本金和 70 金，选秀不计战斗次数',()=>{
  const g=select(175,clear),p=player(g)
  assert.equal(p.gold,0)
  for(let n=1;n<=5;n++){
    if(g.choice){assert.equal(g.choice.type,'draft');run(g,'choose',0)}
    assert.ok(!g.pve)
    run(g,'start')
    const balance=p.gold+g.battle.rewards.gold
    run(g,'next')
    assert.equal(p.season.runes[175].fights,n)
    assert.equal(p.gold,balance+(n===5?120:0))
  }
})

test('凭选中的强化获得指定纹章和装备，所有组队强化需要真正上阵两人',()=>{
  for(const a of AUGMENTS.filter(a=>/之[徽冕]$/.test(a.name))){
    const g=select(a.no,clear),p=player(g)
    const name=a.name.slice(0,-2)+'纹章'
    assert.ok(has(p,name),label(a.no))
    const reward=ITEMS.find(i=>i.category==='普通成装'&&a.note.includes(i.name))
    if(reward)assert.ok(p.items.includes(reward.id),label(a.no))
    if(a.no===220)assert.ok(p.items.some(id=>p.season.sponsors.includes(id)))
    if(a.no===238)assert.equal(p.items.filter(id=>ITEMS[id].category==='基础装备').length,2)
    conservation(g,label(a.no))
  }
  for(const a of AUGMENTS.filter(a=>a.trait!=null)){
    const g=select(a.no,clear),p=player(g)
    const active=()=>synergies(p).find(x=>x.id===a.trait)?.level||0
    assert.equal(active(),0)
    for(const [k,id] of TRAITS[a.trait].members.entries()){
      const idx=p.bench.findIndex(u=>u?.id===id)
      assert.notEqual(idx,-1,label(a.no))
      run(g,'move',idx+28,k)
      assert.equal(active(),k)
    }
    run(g,'move',1,28)
    assert.equal(active(),0)
    conservation(g,label(a.no))
  }
})

test('光荣进化只在买卡触发第 4 次合成后，赠送 1 个维克托和 1 件珠光护手',()=>{
  const g=select(233,(g,p)=>{
    clear(g,p)
    for(let i=0;i<5;i++){
      // Two 1-cost units and their final copy in the shop for each purchase.
      const id=i
      const target=i<4?p.bench:p.board
      const start=i<4?i*2:0
      target[start]=reserve(g,id);target[start+1]=reserve(g,id)
      p.shop[i]=reserve(g,id).id
    }
  })
  const p=player(g)
  assert.ok(has(p,'适应性头盔'))
  for(let i=0;i<5;i++){
    run(g,'buy',i)
    assert.equal(p.perkStars,i+1)
    assert.equal(units(p).filter(u=>u.id===60).length,i>=3?1:0)
    assert.equal(p.items.filter(id=>ITEMS[id].name==='珠光护手').length,i>=3?1:0)
    conservation(g,label(233))
  }
})

test('扭转命运可先完成获胜条件，金币达标后再领梅尔和海克斯科技枪刃',()=>{
  const g=select(232,(g,p)=>{
    clear(g,p)
    p.board[3]=reserve(g,18,3);p.board[24]=reserve(g,11,3)
    p.gold=5
  })
  const p=player(g)
  assert.ok(has(p,'蓝霸符'))
  step(g)
  assert.ok(p.season.runes[232].win)
  assert.equal(units(p).some(u=>u.id===61),false)
  p.gold=60
  step(g)
  assert.equal(units(p).filter(u=>u.id===61).length,1)
  assert.ok(has(p,'海克斯科技枪刃'))
  conservation(g,label(232))
})

test('实战普攻施加灼烧，中位前排生命和累计利息提供的永久生命进入战斗面板',()=>{
  const duel=(g,idx)=>{
    const p=player(g),board=Array(28).fill(null)
    board[idx]={id:0,uid:1,star:1,items:[]}
    const enemy=Array(28).fill(null)
    enemy[3]={id:18,uid:2,star:2,items:[]}
    return fight({...p,board},{board:enemy},121,true)
  }
  const heated=duel(select(28),3)
  assert.ok(heated.frames.some(f=>f.units[1].burn))
  const front=select(46)
  assert.equal(duel(front,3).frames[0].units[0].maxHp,Math.round(HEROES[0].hp*1.15))
  assert.equal(duel(front,2).frames[0].units[0].maxHp,HEROES[0].hp)
  const g=select(181,clear),p=player(g)
  for(let n=1;n<=2;n++){
    const prior=p.season.runes[181].count
    run(g,'start')
    const interest=g.battle.rewards.interest
    assert.equal(interest,5)
    run(g,'next')
    assert.equal(p.season.runes[181].count,prior+interest)
    assert.equal(duel(g,3).frames[0].units[0].maxHp,HEROES[0].hp+8*(prior+interest))
  }
})

test('真心本色按玩家血量累计，不把棋子技能伤害当作玩家伤害',()=>{
  const g=select(234,(g,p)=>{
    clear(g,p)
    p.board[3]=reserve(g,18,3)
    // 保证前排存活，避免随机纹章改变对手阵容后五轮内无法触发奖励。
    p.board[3].items=[38,35,37]
    p.board[22]=reserve(g,11,3)
    p.board[24]=reserve(g,5,3)
  })
  const p=player(g)
  assert.ok(has(p,'饮血剑'))
  let total=0
  for(let i=0;i<5;i++){
    if(g.choice?.type==='draft')run(g,'choose',0)
    run(g,'start')
    assert.ok(g.battle.stats.some(s=>s.side===0&&s.damage>20))
    total+=g.battle.dealt
    run(g,'next')
    assert.equal(p.season.runes[234].count,total)
    assert.equal(has(p,'斯特拉克的挑战护手'),total>=20)
    assert.equal(units(p).filter(u=>u.id===62).length,total>=20?1:0)
  }
  assert.ok(total>=20)
  conservation(g,label(234))
})

test('崇高冒险指定 3 种二费，只在追出其中两个三星后发放一次奖励',()=>{
  const g=select(268,clear),p=player(g)
  const {targets}=p.season.runes[268]
  assert.equal(new Set(targets).size,3)
  for(const id of targets){
    assert.equal(HEROES[id].cost,2)
    assert.ok(units(p).some(u=>u.id===id))
  }
  for (let i=0;i<3;i++){
    if(g.choice?.type==='draft')run(g,'choose',0)
    const u=units(p).find(u=>u.id===targets[i])
    assert.ok(g.pool[u.id]>=8)
    g.pool[u.id]-=8
    u.star=3
    step(g)
    assert.equal(p.items.filter(id=>ITEMS[id].category==='神器').length,i>=1?1:0)
    assert.equal(p.items.filter(id=>ITEMS[id].category==='普通成装').length,i>=1?1:0)
    conservation(g,label(268))
  }
})
