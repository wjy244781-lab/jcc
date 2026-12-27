import { AUGMENTS, HEROES, ITEMS } from './content.js'

const alive = u=>u?.hp>0
const ratio = u=>u.hp/u.maxHp
const low = (a,b)=>ratio(a)-ratio(b)
const near = (B,u)=>(a,b)=>B.gap(a,u)-B.gap(b,u)
const hasAug = (p,no)=>p.augments?.includes(no-1)
const addHp = (u,n)=>{
  const delta=Math.round(n)
  u.maxHp+=delta
  if(alive(u))u.hp+=delta
}
const defense = (u,n)=>{u.armor+=n;u.resist+=n}
const ampStat = (u,n)=>{u.ap+=n;u.bonusAd+=n}
const cleanse = u=>{
  u.burns.clear()
  u.healingCut=u.stun=u.curseUntil=u.slowUntil=u.armorUntil=u.resistUntil=u.shredUntil=0
  u.gearArmorEnd=u.gearMrEnd=0
}
const high = (u,e,t)=>{u[e]=Math.max(u[e]||0,t)}
const sameRow = (a,b)=>Math.floor(a.pos/7)===Math.floor(b.pos/7)
const gloveCategories = {
  '窃贼手套':'普通成装','光明窃贼手套':'光明装备','铁匠手套':'神器','辅助手套':'辅助装备'
}
const glovePool=Object.fromEntries(Object.entries(gloveCategories).map(([name,category])=>
  [name,ITEMS.filter(i=>i.category===category&&i.slots===1)]))
const fits = (raw,i)=>{
  const h=HEROES[raw.id],s=i.stats
  if (h.range<2 && !h.back)
    return (s.hp||0)*.14+(s.armor||0)+(s.resist||0)+(s.reduction||0)*3+(s.vamp||0)
  if (h.traits.some(t=>[21,22,23].includes(t)))
    return (s.ap||0)+(s.start||0)+(s.manaHit||0)*4
  return (s.bonusAd||0)+(s.crit||0)+(s.speed||0)+(s.vamp||0)
}
function randomGear(list,random,raw,lucky) {
  const pick=()=>list[Math.floor(random()*list.length)]
  const item=lucky?[pick(),pick(),pick(),pick()].sort((a,b)=>fits(raw,b)-fits(raw,a))[0]:pick()
  return item.id
}
// Player boards have already been copied by prepareTraits. Glove rolls,
// donations and radiant upgrades last only for this one recorded battle.
export function prepareGear(players,random){
  for(const [side,p] of players.entries()) {
    const active=p.board.filter(Boolean)
    const mutation=active.find(u=>u.mutation!=null)?.mutation??p.bench?.find(u=>u?.mutation!=null)?.mutation
    const lucky=hasAug(p,252)||hasAug(p,253)
    const loaded=[]
    for(const u of active){
      if(u.items.some(i=>ITEMS[i].name==='便携异常点')&&mutation!=null)u.mutation=mutation
      const first=ITEMS[u.items[0]]
      if(first?.slots===3&&u.items.length===1){
        const pool=glovePool[first.name]
        const draw=random.forItem?.(side,p.board.indexOf(u),'glove',first.id)??random
        const x=randomGear(pool,draw,u,lucky)
        u.items.push(x,randomGear(pool.filter(i=>i.id!==x),draw,u,lucky))
      } else if(hasAug(p,293)&&u.items.length===1&&first?.radiant!=null){
        u.items[0]=first.radiant
      }
      if(u.items.length>=3&&u.items.some(i=>ITEMS[i].category==='普通成装'))loaded.push(u)
    }
    if(hasAug(p,296)&&loaded.length){
      const pos=u=>p.board.indexOf(u)
      const dist=(a,b)=>{
        const y=Math.floor(a/7)-Math.floor(b/7),x=(a%7)-(b%7)-Math.floor(a/14)+Math.floor(b/14)
        return Math.max(Math.abs(y),Math.abs(x),Math.abs(x+y))
      }
      for(const u of active.filter(u=>u.items.length<=1).slice(0,6)){
        const src=loaded.sort((x,y)=>dist(pos(x),pos(u))-dist(pos(y),pos(u)))[0]
        const choices=src.items.filter(i=>ITEMS[i].category==='普通成装'&&ITEMS[i].slots===1&&
          !(ITEMS[i].unique&&u.items.includes(i)))
        if(choices.length){
          const draw=random.forItem?.(side,pos(u),'donation',...choices)??random
          u.items.push(choices[Math.floor(draw()*choices.length)])
        }
      }
    }
  }
  return players
}

// Each copy of an item owns its own timers and stacks. Keep these records
// on the combat unit, never on the shared catalog or a saved board.
function createEffect(id) {
  const i=ITEMS[id]
  const name=i.base!=null?ITEMS[i.base].name:i.blackMarket&&!i.consumable?i.name.replace(/^完美| II$/g,''):i.name
  return {id,name,light:i.base!=null,tier:i.tier||0,stacks:0,cool:0}
}
const gear = u=>u.equipment??[]
const equipped=(u,name)=>u.equipment?.find(i=>i.name===name)
function refresh(B,u,state,stats,seconds) {
  if(!state.expiry){B.buff(u,stats);state.buff=stats}
  state.expiry=B.tick+Math.round(5*seconds)
  B.after(seconds,()=>{
    if(state.expiry!==B.tick)return
    state.expiry=0
    for(const [key,n] of Object.entries(stats))u[key]-=n
  })
}
// Keep earned stacks separate from the opening loadout and from spell buffs.
function earn(i,u,stats) {
  const bonuses=i.bonuses??=new Map()
  if(!bonuses.has(u))bonuses.set(u,{})
  const total=bonuses.get(u)
  for(const [key,n] of Object.entries(stats)){
    u[key]+=n
    total[key]=(total[key]||0)+n
  }
}
function earnHp(i,u,n){
  const hp=Math.round(n)
  earn(i,u,{maxHp:hp})
  if(alive(u))u.hp+=hp
}
function titan(u,i){
  if(i.stacks>=25)return
  const n=i.light?3:2,d=i.light?50:20
  earn(i,u,{ap:n,bonusAd:n})
  if(++i.stacks===25)earn(i,u,{armor:d,resist:d})
}
function scorch(B,a,b,n,seconds) {
  if(!alive(b))return
  high(b,'healingCut',B.tick+seconds*5)
  // Burns applied by several items refresh one another. Retain the strongest
  // current burn and its next damage tick instead of restarting it each hit.
  const key='equipmentFire'
  const prev=b.burns.get(key)
  const amount=b.maxHp*n*(hasAug(B.players[a.side],194)?1.5:1)
  const next=prev?.next??B.tick+5
  const end=Math.max(prev?.end||0,B.tick+seconds*5)
  b.burns.set(key,{kind:'dot',source:prev&&prev.amount>amount?prev.source:a,amount:Math.max(prev?.amount||0,amount),
    next,end,magic:'true',effect:'scorch'})
}
function summon(B,u,name,hp,ad,armor,overrides={}){
  return B.summon(u,{name,hp,ad,armor,resist:armor,as:.75,reach:1,noMana:true,maxMana:0,...overrides})
}

export class GearRules {
  constructor(B,players){
    this.B=B
    this.players=players
    const round=players[0].season?.round??1
    this.stage=round<4?1:2+Math.floor((round-4)/7)
    this.units=[]
    this.fields=[[],[]]
    for (const u of B.units) if(u.items.length) {
      u.equipment=u.items.map(createEffect)
      this.units.push(u)
    }
  }

  aug(u,no) {return hasAug(this.players[u.side],no)}
  pay(u,n=1){this.B.season[u.side].gold+=n}

  start(){
    const B=this.B
    for(const u of this.units){
      if(!alive(u))continue
      const equippedCrit=gear(u).filter(i=>ITEMS[i.id].passive==='spellCrit').length
      const otherCrit=u.tiers?.[18]||this.aug(u,192)||this.aug(u,291)||
        this.players[u.side].augments?.some(id=>AUGMENTS[id]?.passive==='spellCrit')
      if(equippedCrit)u.critDmg+=10*Math.max(0,equippedCrit-(otherCrit?0:1))
      if(this.aug(u,293)&&gear(u).some(i=>i.light))addHp(u,u.maxHp*.04)
      const crowns=new Set(u.items.filter(i=>ITEMS[i].category==='冠冕'))
      if(crowns.size===3)u.trinity=true
      for(const i of gear(u))this.apply(u,i)
    }
  }

  // Retain the actual effect object for unchanged copies. A retired copy
  // keeps its once-per-combat flags and cooldown, never its active bonuses.
  replace(u,previous,items){
    const existing=gear(u).slice(0,previous.length)
    const awards=gear(u).slice(previous.length)
    const fresh=[]
    const next=items.map(id=>{
      const index=existing.findIndex(i=>i.id===id)
      if(index>=0)return existing.splice(index,1)[0]
      const i=createEffect(id)
      const slot=u.retired?.findIndex(old=>old.id===id)??-1
      if(slot>=0){
        const old=u.retired.splice(slot,1)[0]
        for(const key of ['used','reborn','cool'])i[key]=old[key]
      }
      fresh.push(i)
      return i
    })
    if(existing.length){
      this.fields[1-u.side]=this.fields[1-u.side].filter(([,i])=>!existing.includes(i))
      for(const i of existing){
        i.removed=true
        for(const [v,changes] of i.bonuses??[])for(const [key,n] of Object.entries(changes))v[key]-=n
        if(i.expiry){
          for(const [key,n] of Object.entries(i.buff))u[key]-=n
          i.expiry=0
        }
        for(const cancel of i.timers??[])cancel()
        if(i.name==='无终恨意')u.shieldBase=0
        if(i.name==='暗行者之爪'&&u.clawCrit){u.critDmg-=60;u.clawCrit=0}
      }
      u.retired??=[]
      u.retired.push(...existing)
    }
    u.equipment=[...next,...awards]
    if(u.equipment.length&&!this.units.includes(u))this.units.push(u)
    for(const i of fresh)this.activate(u,i,true)
  }

  // Time-limited opening auras end at the original deadline. Switching
  // items cannot grant another opening shield, mana, summon or teleport.
  activate(u,i,live=false){
    const B=this.B,light=i.light
    const timed=(v,stats,duration)=>{
      const remaining=duration*5-(live?B.tick:0)
      if(remaining<=0)return
      B.buff(v,stats)
      let active=true
      const cancel=()=>{
        if(!active)return
        active=false
        for(const [key,n] of Object.entries(stats))v[key]-=n
      }
      i.timers??=[]
      i.timers.push(cancel)
      B.after(remaining/5,cancel)
    }
    switch(i.name){
      case '高维传家宝':i.portalStart=B.tick;break
      case '离子火花':
      case '薄暮法袍':
        i.radius=(light?3:2)+(i.name==='离子火花'&&this.aug(u,180)?3:0)
        this.fields[1-u.side].push([u,i])
        if(i.name==='薄暮法袍'){
          const n=light?70:25
          timed(u,{armor:n,resist:n},light?20:15)
        }
        break
      case '水银':timed(u,{immune:1},light?45:18);break
      case '无用大宝石':if(live)i.team=B.allies(u);break
      case '军团圣盾':
        for(const v of B.allies(u))if(B.gap(u,v)<=1&&(sameRow(u,v)||v.index>u.index))
          timed(v,{speed:25,armor:15,resist:15},12)
        break
      case '女妖面纱':
        for(const v of B.allies(u))if(sameRow(u,v)&&B.gap(u,v)<=1)timed(v,{immune:1},18)
        break
      case '钢铁烈阳之匣':
        for(const v of B.allies(u))if(sameRow(u,v)&&B.gap(u,v)<=2)timed(v,{armor:20,resist:20},20)
        break
    }
  }

  apply(u,i){
    const B=this.B, light=i.light, allies=B.allies(u)
    const adjacent=allies.filter(v=>B.gap(u,v)<=1)
    const row=n=>allies.filter(v=>sameRow(u,v)&&B.gap(u,v)<=n)
    if(!B.projecting)this.activate(u,i)
    else if(['冕卫','冥火之拥','诡术师之镜','幽魂弯刀','兹若特传送门','永恒烈焰','钢铁烈阳之匣'].includes(i.name))return
    switch(i.name) {
      case '鬼索的狂暴之刃': if(this.aug(u,290))defense(u,45);break
      case '冕卫': {
        const upgraded=this.aug(u,69)
        const duration=upgraded?13:8
        B.shield(u,u,u.maxHp*(light?.5:.25)*(upgraded?2:1),duration)
        B.after(duration,()=>{if(!i.removed&&alive(u))earn(i,u,{ap:light?50:25})})
        break
      }
      case '适应性头盔':
        if(u.index<14)defense(u,light?60:40)
        else u.ap+=light?40:15
        break
      case '正义之手':
        ampStat(u,light?35:15)
        u.vamp+=light?20:12
        if(!B.projecting)this.justice(u,i)
        break
      case '投机者之刃': u.speed+=Math.max(0,Math.min(this.players[u.side].gold||0,30));break
      case '冥火之拥':this.doom(u);break
      case '碎舰者':if(adjacent.length===1){addHp(u,600);ampStat(u,20)}break
      case '诡术师之镜':{
        const clone=B.summon(u,{clone:true,name:'镜像',hp:Math.round(u.hero.hpStars?.[u.star-1]*.7||u.maxHp*.7),
          maxMana:Math.ceil(u.maxMana*1.1),tiers:u.tiers?.slice()})
        if(clone)clone.tiers??=u.tiers
        break
      }
      case '黑暗吸血鬼节杖':u.noMana=true;u.mana=0;break
      case '鱼骨头':u.reach*=2;break
      case '连指手套':u.noSlow=true;u.swift++;break
      case '密银黎明':u.fixedSpeed=.5;u.immune++;break
      case '幽魂弯刀':{
        const start=u.pos,dest=B.free(55-u.pos,u.side)
        if(dest!=null)B.move(u,dest)
        B.after(8,()=>{const pos=B.free(start,u.side);if(!i.removed&&alive(u)&&pos!=null)B.move(u,pos)})
        break
      }
      case '黑曜石切割者':for(const v of allies)ampStat(v,8);break
      case '兰顿之兆':{
        const upgraded=this.aug(u,294)
        for(const v of allies)if(B.gap(u,v)<=(upgraded?2:1))defense(v,upgraded?45:30)
        break
      }
      case '兹若特传送门':summon(B,u,'虚空生物',450+250*this.stage,55+10*this.stage,35);break
      case '无用大宝石':
        i.team=allies
        for(const v of allies)v.amp+=5
        break
      case '女妖面纱':for(const v of row(1))v.speed+=25;break
      case '能量圣杯':for(const v of row(2)){v.ap+=25;B.mana(v,10)}break
      case '永恒烈焰':this.flame(u);break
      case '钢铁烈阳之匣':for(const v of row(2)){B.shield(u,v,250,20)}break
      case '静止法衣':
        for(const v of allies)addHp(v,60)
        if(!B.projecting)for(const v of B.line(u,{pos:55-u.pos})) if(!v.manaShroud&&!v.counter){
          v.manaShroud=Math.round(v.maxMana*.3)
          v.maxMana+=v.manaShroud
        }
        break
      case '恶意':for(const v of adjacent){v.bonusAd+=15;v.ap+=20}break
      case '骑士之誓':for(const v of row(1)){addHp(v,200);v.vamp+=15}break
      case '基克的先驱':for(const v of row(2)){v.speed+=30;if(this.aug(u,279))v.crit+=45}break
      case '灵风': {
        const target=B.enemies(u).sort(near(B,{pos:55-u.pos}))[0]
        if(target){high(target,'untargetableUntil',B.tick+25);high(target,'stun',B.tick+25)}
        for(const v of allies)v.speed+=2
        break
      }
      case '回收装置':u.flatBlock=(u.flatBlock||0)+10;break
    }
  }

  flame(u){
    const B=this.B
    for(const v of B.enemies(u))high(v,'healingCut',B.tick+25)
    for(const v of B.allies(u))refresh(B,v,v.flameAura??={},{amp:8},5)
  }
  doom(u){
    const B=this.B
    const v=alive(u.target)?u.target:B.enemies(u).sort(near(B,u))[0]
    if(v)B.damage(u,v,v.maxHp*.4,true,'gear')
  }
  justice(u,i){
    const high=ratio(u)===.5?null:ratio(u)>.5
    if(i.upper===high)return
    const n=i.light?35:15,vamp=i.light?20:12
    if(i.upper)earn(i,u,{ap:-n,bonusAd:-n})
    if(i.upper===false)earn(i,u,{vamp:-vamp})
    if(high)earn(i,u,{ap:n,bonusAd:n})
    else if(high===false)earn(i,u,{vamp})
    i.upper=high
  }

  tick(){
    const B=this.B, tick=B.tick, sec=tick/5
    for(const u of this.units)if(alive(u)){
      if(u.trinity&&tick%5===0)this.pay(u)
      if(u.deferred?.length){
        const n=u.deferred.shift()
        if(n)u.hp=Math.max(1,u.hp-n)
      }
      for(const i of gear(u)){
        const l=i.light,t=i.tier
        if(i.name==='高维传家宝'){
          // An uninterrupted four seconds from equip, even on a fractional second.
          if(tick>i.portalStart && (tick-i.portalStart)%20===0 && !(u.absentUntil>tick))B.summonFiveCost(u)
        }else if(i.name==='日炎斗篷'&&tick>=i.cool){
          const nearest=B.enemies(u).filter(v=>B.gap(u,v)<=(l?3:2)).sort((a,b)=>
            (a.healingCut>tick)-(b.healingCut>tick)||B.gap(u,a)-B.gap(u,b))[0]
          if(nearest){scorch(B,u,nearest,l?.02:.01,l?30:10);i.cool=tick+(l?8:10)}
        }else if(i.name==='石像鬼石板甲'&&tick%5===1){
          const count=B.enemies(u).filter(v=>v.target===u).length
          const n=(count-i.stacks)*(l?15:10)
          earn(i,u,{armor:n,resist:n})
          i.stacks=count
        }else if(i.name==='正义之手')this.justice(u,i)
        if(tick%5)continue
        switch(i.name){
          case '大天使之杖':if(sec%(l?4:5)===0)earn(i,u,{ap:l?40:30});break
          case '离子火花':
          case '石像鬼石板甲':
          case '狂徒铠甲':if(l)B.heal(u,u,u.maxHp*.015);break
          case '适应性头盔':if(u.index>=14&&sec%3===0)B.mana(u,l?20:10);break
          case '救赎':if(sec%5===0)for(const v of B.allies(u))if(B.gap(u,v)<=(l?2:1)){
            B.heal(u,v,(v.maxHp-v.hp)*(l?.25:.15))
            refresh(B,v,v.redemption??={},{reduction:10},5)
          }break
          case '巨龙之爪':if(sec%2===0)B.heal(u,u,u.maxHp*(l?.10:.025));break
          case '水银':if(sec<=18&&sec%2===0)earn(i,u,{speed:l?7:3});break
          case '金锅铲冠冕':if(sec===10&&B.random()<.1)this.pay(u);break
          case '生命盔甲':B.heal(u,u,u.maxHp*.035);break
          case '冥火之拥':if(sec%13===0)this.doom(u);break
          case '大亨之铠':if(i.stacks===35&&tick>=i.cool){this.pay(u);i.cool+=40}break
          case '光盾徽章':if(sec%3===0)B.shield(u,B.allies(u).sort(low)[0],(u.armor+u.resist)*.7,5);break
          case '飞升护符':if(sec===22){earnHp(i,u,u.maxHp);earn(i,u,{amp:120})}break
          case '无用大宝石':if(sec<=15)for(const v of i.team)earn(i,v,{amp:1});break
          case '永恒烈焰':if(sec%5===0)this.flame(u);break
          case '月石再生器':if(sec%4===0)for(const v of B.allies(u).sort(low).slice(0,2))
            B.shield(u,v,Math.min(325,55+45*(this.stage-1)),4)
            break
          case '殉道美德':if(sec%5===0)for(const v of B.allies(u))B.heal(u,v,v.maxHp*.07);break
          case '回收左轮枪':if(sec%5===0)earn(i,u,{ap:10});break
          case '失稳炼金罐':if(i.cool&&tick>=i.cool){
            B.shield(u,u,u.maxHp*(t===3?.2:.1),30)
            i.cool+=t===3?20:40
          }break
          case '微光绽放':if(sec%(t===3?6:8)===0){
            const allies=B.allies(u).filter(v=>v!==u).sort((a,b)=>a.hp-b.hp)
            for(const v of [u,...allies.slice(0,t===3?3:2)])B.shield(u,v,[0,300,525,400][t],10)
          }break
        }
      }
    }
  }
  amp(a,b,kind) {
    let extra=0
    for(const i of gear(a)) {
      if(i.name==='巨人捕手'&&b.maxHp>1750)extra+=i.light?30:20
      if(i.name==='狙击手的专注')extra+=9*this.B.gap(a,b)
    }
    return extra
  }
  reduction(b,a,kind){
    let n=0
    for(const i of gear(b)){
      if(i.name==='棘刺背心'&&kind==='attack')n+=i.light?25:8
      if(i.name==='坚定之心')n+=i.light?(ratio(b)>.4?30:16):(ratio(b)>.5?15:8)
    }
    return n
  }
  penetration(b,magic){
    const B=this.B
    if((magic?b.gearMrEnd:b.gearArmorEnd)>B.tick)return 30
    for(const [u,i] of this.fields[b.side]){
      if(!!magic===(i.name==='离子火花')&&alive(u)&&B.gap(u,b)<=i.radius)return 30
    }
    return 0
  }
  target(a){
    if(equipped(a,'鱼骨头')){
      const choices=this.B.enemies(a)
      if(choices.length)return choices[Math.floor(this.B.random()*choices.length)]
    }
  }
  block(a,b,dealt){
    if(b.gearInvulnerable>this.B.tick)return dealt
    if(!equipped(b,'死亡之蔑'))return 0
    // Apply half the incoming damage across the next twenty 0.2 s ticks.
    const loss=Math.floor(dealt/2)
    b.deferred??=[]
    for(let j=0;j<20;j++){
      b.deferred[j]=(b.deferred[j]||0)+Math.floor(loss*(j+1)/20)-Math.floor(loss*j/20)
    }
    return loss
  }
  heal(a,b){
    const i=equipped(a,'微光绽放')
    if(!i)return 0
    if(i.tier===3&&a!==b&&i.cool<=this.B.tick){i.cool=this.B.tick+10;b.ap+=25;b.speed+=25}
    return [0,20,35,40][i.tier]
  }
  shield(a,b,value){
    let bonus=this.heal(a,b)
    const idol=equipped(b,'禁忌雕像')
    if(idol){
      earnHp(idol,b,value*(1+bonus/100)*.5)
      bonus=(bonus-100)/2
    }
    if(equipped(b,'无终恨意'))b.shieldBase=(b.shield||0)+value*(1+bonus/100)
    const tank=equipped(b,'失稳炼金罐')
    if(tank?.tier===3){
      // Delay retaliation until the shield has entered the absorption queue.
      const B=this.B
      B.after(.2,()=>{
        if(!tank.removed&&alive(b))for(const v of B.enemies(b).sort(near(B,b)).slice(0,3))
          B.damage(b,v,b.maxHp*.15,true,'gear')
      })
    }
    return bonus
  }
  stun(a,b) {
    if(a!==b&&equipped(a,'视界专注'))this.B.damage(a,b,b.maxHp*.30,true,'gear')
  }
  fatal(a,b) {
    for(const i of gear(b)) {
      if(i.name==='裂肉者'&&i.tier===3&&!i.reborn){
        i.reborn=true
        b.hp=b.maxHp
        this.B.stats[b.key].healing+=b.hp
        this.B.event('heal',b,b,b.hp)
        break
      }
    }
  }

  attack(a,b){
    const B=this.B
    if(!alive(a))return
    if(a.clawCrit&&!--a.clawCrit)a.critDmg-=60
    for(const i of gear(a)){
      const l=i.light
      switch(i.name){
        case '鬼索的狂暴之刃':
          earn(i,a,{speed:l?10:5})
          if(this.aug(a,290)&&a.attacks%2===0)earn(i,a,{ap:1.5,bonusAd:1.5})
          break
        case '斯塔缇克电刃':
          if(a.attacks%3===0)for(const v of B.enemies(a).sort(near(B,b)).slice(0,l?8:4)){
            high(v,'gearMrEnd',B.tick+25)
            B.damage(a,v,l?95:35,true,'gear','spark')
          }
          break
        case '泰坦的坚决':titan(a,i);break
        case '卢安娜的飓风':{
          const more=this.aug(a,166)
          const enemies=B.enemies(a).filter(v=>v!==b).sort(near(B,b))
          const n=B.atk(a)*(l?1.1:.6)*(more?.85:1)
          for(let j=0;j<(more?2:1)&&enemies.length;j++)B.damage(a,enemies[j%enemies.length],n,false,'gear')
          break
        }
        case '投机者之刃':if(B.random()<.05)this.pay(a);break
        case '黑暗吸血鬼节杖':B.heal(a,a,B.damage(a,b,B.atk(a)*.6,false,'gear'));break
        case '密银黎明':B.stun(b,.8,a);break
        case '巫妖之祸':if(i.charged){
          i.charged=false
          B.damage(a,b,200+Math.max(0,Math.min(4,this.stage-2))*70,true,'gear')
        }break
        case '智慧末刃':B.damage(a,b,[42,60,75,90,100][Math.max(0,Math.min(4,this.stage-2))],true,'gear');break
        case '回收护手':B.damage(a,b,15,'true','gear');break
      }
    }
  }

  cast(a,b,cost){
    const B=this.B
    if(a.manaShroud){a.maxMana-=a.manaShroud;a.manaShroud=0}
    for(const [u,i] of this.fields[a.side])if(i.name==='离子火花'&&alive(u)&&B.gap(u,a)<=i.radius){
      B.damage(u,a,cost*(i.light?2:1.6)*(this.aug(u,180)?1.25:1),true,'gear','spark')
    }
    if(!alive(a))return
    for(const i of gear(a)){
      const l=i.light,t=i.tier
      switch(i.name){
        case '蓝霸符':B.mana(a,10);break
        case '纳什之牙':refresh(B,a,i,{speed:l?120:60},l?8:5);break
        case '魔蕴':
          if(!i.used){
            i.used=true
            for(let j=1;j<=5;j++)B.after(j,()=>{if(!i.removed&&alive(a))B.mana(a,24)})
          }
          break
        case '激发之匣':
          for(let j=1;j<=3;j++)B.after(j,()=>{if(!i.removed&&alive(a))B.heal(a,a,a.maxHp/15)})
          break
        case '巫妖之祸':i.charged=true;break
        case '毒素倾泻':{
          for(let j=1;j<=(t===3?4:3);j++)B.after(j*.2,()=>{
            if(!i.removed)B.damage(a,alive(b)?b:B.enemies(a).sort(near(B,b))[0],[0,100,175,250][t],true,'gear')
          })
          if(t===3)for(const v of B.line(a,b))B.damage(a,v,150,true,'gear')
          break
        }
      }
    }
  }

  hit(a,b,amount,kind,hpLost,crit,magic){
    const B=this.B,normal=kind==='attack'||kind==='spell'
    const shielded=amount>hpLost
    if(alive(b)){
      if(shielded&&!b.shield&&b.shieldBase>0){
        const base=b.shieldBase
        b.shieldBase=0
        B.damage(b,B.enemies(b).sort(near(B,b))[0],base*1.5,true,'gear')
      }
      for(const i of gear(b))this.taken(a,b,i,kind==='attack')
    }
    if(!alive(a))return
    for(const i of gear(a)){
      const l=i.light,t=i.tier
      switch(i.name){
        case '海克斯科技枪刃':
          B.heal(a,B.allies(a).sort(low)[0],amount*(l?.4:.25))
          break
        case '红霸符':
          if(normal)scorch(B,a,b,l?.02:.01,5)
          break
        case '莫雷洛秘典':
          if(normal)scorch(B,a,b,l?.02:.01,l?30:10)
          break
        case '最后的轻语':
          if(!magic)high(b,'gearArmorEnd',B.tick+(l?250:15))
          break
        case '破防者':
          if(shielded)refresh(B,a,i,{amp:l?30:15},3)
          break
        case '金币收集者':
        case '行刑官链锯刃':
          if(normal&&alive(b)&&ratio(b)<(t?[0,.10,.15,.20][t]:.12)){
            B.damage(a,b,Math.max(1,(b.hp+b.shield)*100),'true','execute')
            if(!alive(b)){
              if(!t&&B.random()<.33)this.pay(a)
              if(t===3){this.pay(a,3);B.heal(a,a,400)}
            }
          }
          break
        case '枯萎珠宝':if(magic===true){
          if(b.resist<=0)B.mana(a,5)
          else b.resist=Math.max(0,b.resist-4)
        }break
        case '智慧末刃':if(magic===true)B.heal(a,a,amount*.35);break
        case '黑曜石切割者':high(b,'gearArmorEnd',B.tick+75);high(b,'gearMrEnd',B.tick+75);break
        case '烈性病毒':
          if(kind==='spell'&&alive(b)){
            const n=amount*(t===1?.15:.25)/3
            for(let j=1;j<=3;j++)B.after(j,()=>B.damage(a,b,n,'true','gear'))
            if(t===3){
              refresh(B,b,b.virus??={},{weakened:15},3)
              b.virusOwner=a
            }
          }
          break
        case '电震军刀':if(kind!=='shock'&&++i.stacks%6===0) {
          const targets=B.enemies(a).sort((x,y)=>x.hp-y.hp).slice(0,t===3?3:2)
          for(const v of targets)B.damage(a,v,[0,150,250,300][t],false,'shock','spark')
          if(t===3)earn(i,a,{speed:20})
        }break
      }
    }
  }

  taken(a,b,i,basic) {
    const B=this.B,t=i.tier,l=i.light,hp=ratio(b)
    if(i.used||!alive(b))return
    switch(i.name){
      case '夜之锋刃':
        if(hp<=.6){
          i.used=true
          cleanse(b)
          high(b,'untargetableUntil',B.tick+5)
          B.after(1,()=>{if(i.removed)return;if(l)B.heal(b,b,b.maxHp-b.hp);earn(i,b,{speed:l?85:15})})
        }
        break
      case '饮血剑':
        if(hp<=.4){i.used=true;B.shield(b,b,b.maxHp*(l?.40:.25),5)}
        break
      case '斯特拉克的挑战护手':
        if(hp<=.6) {
          i.used=true
          earn(i,b,{bonusAd:l?60:35})
          earnHp(i,b,b.maxHp*(l?.40:.25))
          if(this.aug(b,211)){earn(i,b,{speed:35});B.buff(b,{immune:1},5)}
        }
        break
      case '泰坦的坚决':titan(b,i);break
      case '圣盾使的誓约':
        if(hp<=.4){
          i.used=true
          earn(i,b,{armor:l?60:20,resist:l?60:20})
          B.shield(b,b,b.maxHp*(l?.50:.25),l?10:5)
        }
        break
      case '适应性头盔':if(basic&&b.index<14)B.mana(b,l?2:1);break
      case '棘刺背心':
        if(basic&&B.tick>=i.cool){
          i.cool=B.tick+10
          const up=this.aug(b,204)
          const scale=up?[1,1.05,1.05,1.25,1.50,1.75,2][Math.min(6,this.stage)]:1
          for (const v of B.enemies(b))if(B.gap(b,v)===1){
            const n=B.damage(b,v,(l?175:100)*scale,true,'gear')
            if(up)B.heal(b,b,n*.5)
          }
        }
        break
      case '永恒凛冬':if(alive(a)&&!a.noSlow&&!a.immune){
        a.slow=Math.max(20,a.slowUntil>B.tick?a.slow:0)
        high(a,'slowUntil',B.tick+8)
        const cold=i.cold??={}
        cold[a.key]=(cold[a.key]||0)+1
        if(cold[a.key]>=7&&i.cool<=B.tick){
          cold[a.key]=0
          i.cool=B.tick+75
          B.stun(a,1.5,b)
        }
      }break
      case '中娅悖论':if(hp<=.4){
        i.used=true
        high(b,'gearInvulnerable',B.tick+15)
        high(b,'untargetableUntil',B.tick+15)
      }break
      case '钻石之手':if(hp<=.5){
        i.used=true
        high(b,'gearInvulnerable',B.tick+8)
        this.pay(b)
      }break
      case '大亨之铠':if(i.stacks<35){
        earn(i,b,{armor:1,resist:1})
        earnHp(i,b,7)
        if(++i.stacks===35){this.pay(b);i.cool=B.tick+40}
      }break
      case '激发之匣':if(basic)B.mana(b,b.maxMana*.02);break
      case '迷离风衣':
        if(hp<=.66){
          i.used=true
          const n=Math.round(b.maxHp*.25)
          b.hp=b.maxHp=n
          for(let j=0;j<2;j++)B.summon(b,{name:'风衣分身',hp:n,clone:true,tiers:b.tiers?.slice()})
        }
        break
      case '失稳炼金罐':
        if(!i.cool&&hp<=.5){
          i.cool=B.tick+(t===3?20:40)
          B.shield(b,b,b.maxHp*[0,.25,.5,.6][t],30)
        }
        break
      case '裂肉者':if(hp<.4){
        i.used=true
        high(b,'untargetableUntil',B.tick+5)
        earn(i,b,{bonusAd:[0,10,20,60][t],vamp:[0,10,15,25][t]})
        B.heal(b,b,b.maxHp*[0,.25,.40,1][t])
      }break
      case '皮城海克斯护甲':
        if(i.stacks<15){i.stacks++;earn(i,b,{armor:t===1?3:5,resist:t===1?3:5})}
        if(i.stacks===15&&basic&&i.cool<=B.tick){
          i.cool=B.tick+(t===3?15:10)
          const n=(b.armor+b.resist)*(t===2?.75:.50)
          for(const v of B.enemies(b))if(B.gap(v,b)<=(t===3?4:1))B.damage(b,v,n,t===3?'true':true,'gear')
        }
        break
    }
  }

  death(a,b){
    const B=this.B
    if(b.virus?.expiry>B.tick&&b.virusOwner){
      const source=b.virusOwner
      const ally=B.summon(source,{id:b.id,name:'病毒傀儡',hp:800,ad:b.ad,as:b.as,reach:b.reach,noMana:true,maxMana:0})
      if(ally)for(let j=1;j<=8;j++)B.after(j,()=>{
        if(!alive(ally))return
        ally.hp=Math.max(0,ally.hp-100)
        if(!ally.hp)B.remove(b,ally)
      })
    }
    for(const i of gear(b)){
      switch(i.name){
        case '金锅锅冠冕':if(B.random()<.1)this.pay(b);break
        case '光盾徽章':for(const v of B.allies(b))B.shield(b,v,(b.armor+b.resist)*.7,5);break
        case '殉道美德':
          for(const v of B.allies(b)){
            B.heal(b,v,v.maxHp*.14)
            B.after(1,()=>B.heal(b,v,v.maxHp*.14))
          }
          break
        case '不稳定的财宝箱':{
          for(const v of B.allies(b).sort((x,y)=>low(y,x)).slice(0,4)){
            const id=randomGear(glovePool['窃贼手套'],()=>B.random(),v,false)
            const gearItem=createEffect(id)
            const info=ITEMS[id]
            for(const [k,value] of Object.entries(info.stats)){
              if(k==='hp')addHp(v,value)
              else if(k==='bonusHp')addHp(v,v.maxHp*value/100)
              else if(k==='start')B.mana(v,value)
              else v[k]=(v[k]||0)+value
            }
            if(info.passive)v.addFlag(info.passive)
            if(!v.equipment){v.equipment=[];this.units.push(v)}
            v.equipment.push(gearItem)
            this.apply(v,gearItem)
          }
          break
        }
        case '恶意':for(const v of B.enemies(b))if(B.gap(v,b)<=2)B.stun(v,2,b);break
        case '坚定投资器':(B.season[b.side].investments??=[]).push(b.uid);break
      }
    }
    if(a.side===b.side)return
    for(const v of B.allies(a)) if(b.attackers.has(v.key)||v===a){
      for(const i of gear(v)){
        if(i.name==='蓝霸符')refresh(B,v,i,{amp:i.light?20:5},i.light?12:8)
        if(i.name==='探索者的护臂'){
          const n=v===a?20:15
          earn(i,v,{armor:n,resist:n,ap:n})
        }
      }
    }
    if(!alive(a))return
    for(const i of gear(a)){
      switch(i.name) {
        case '卢登的激荡':
          for(const v of B.enemies(a).sort(near(B,b)).slice(0,3))B.damage(a,v,(b.overkill||0)+100,true,'gear')
          break
        case '暗行者之爪':{
          cleanse(a)
          if(!a.clawCrit)a.critDmg+=60
          a.clawCrit=2
          const enemy=B.enemies(a).filter(v=>B.gap(a,v)<=4).sort(near(B,a)).at(-1)
          if(enemy)B.dash(a,enemy)
          break
        }
        case '疾射火炮':earn(i,a,{reach:1});break
        case '行刑官链锯刃':{
          const n=i.tier===1?10:15
          refresh(B,a,i,{amp:n,reduction:n},i.tier===3?10:5)
          break
        }
      }
    }
  }
}
