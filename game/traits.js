import {HEROES, ITEMS} from './content.js'
import {levelsOf, labCells} from './season.js'
export {initSeason, beforeFight, afterFight, chooseSeason, autoSeason, labCells} from './season.js'

// 内部羁绊和棋子 id 均为资料编号减一。档位从 1 开始，0 为未激活。
const living = u => u?.hp>0
const ratio = u => u.hp/u.maxHp
const rank = (u,...values) => values[Math.min(u.star,values.length)-1]
const spell = (u,...values) => rank(u,...values)*(100+u.ap)/100
const has = (u,t) => HEROES[u.id].traits.includes(t) || u.items?.some(i=>ITEMS[i].emblem===t)
const strongest = (units,id) => units.filter(u=>u.id===id && !u.summon && living(u))
  .sort((a,b)=>b.star-a.star || b.items.length-a.items.length || b.maxHp-a.maxHp)[0]
const near = (B,a) => (u,v) => B.gap(a,u)-B.gap(a,v)
const defense = (u,n) => { u.armor+=n; u.resist+=n }
const grow = (u,n) => {
  u.maxHp+=Math.round(n)
  if (living(u)) u.hp+=Math.round(n)
}
const point = (u,id) => u.tiers?.[id] || 0
const increase = (o,key,n) => { o[key]=(o[key]||0)+n }
const perk = (player,no) => player.augments?.includes(no-1)
const countPerk = (delta,key) => increase(delta.augment??={},key,1)

// 资料没有公布幸运装备池。尽量保留原散件，三选一优先适合站位和职业的成装。
function complete(raw,item,lucky,random) {
  const pool = ITEMS.filter(i=>i.category==='普通成装' && (item>=8 || i.parts.includes(item)))
  const pick = ()=>pool[Math.floor(random()*pool.length)]
  if (!lucky) return pick().id
  const score = i => {
    const s=i.stats
    const health=(s.hp||0)*.12+(s.armor||0)+(s.resist||0)+(s.vamp||0)*1.5
    const physical=(s.bonusAd||0)+(s.speed||0)+(s.crit||0)
    const magic=(s.ap||0)+(s.start||0)+(s.regen||0)*5
    return has(raw,21)||has(raw,22)||has(raw,23) ? magic :
      HEROES[raw.id].range<=1 ? health : physical
  }
  return [pick(),pick(),pick()].sort((a,b)=>score(b)-score(a))[0].id
}

// 物品替换与家人升星必须发生在创建战斗实体之前，不能改写备战棋盘。
export function prepareTraits(players,random) {
  const levels=players.map(levelsOf)
  return players.map((p,side)=>{
    const units=p.board.filter(Boolean)
    const family=levels[side][0]===3 && [7,12,18,48,53,62].every(id=>units.some(u=>u.id===id && has(u,0)))
    const confiscated=levels[1-side][1]===5
    const scrap=levels[side][3]||0
    let slots=[0,1,3,Infinity,Infinity][scrap], components=0,converted=0
    const board=p.board.map((u,index)=>{
      if (!u) return null
      const star=(u.star||1)+(family && has(u,0) ? 1 : 0)
      const items=(u.items||[]).filter(i=>!confiscated || ITEMS[i].emblem!=null).map((i,slot,items)=>{
        components+=ITEMS[i].category==='基础装备'?1:2
        if (!scrap || !has(u,3)) return i
        const component=i<8 && slots>0
        if (component || (scrap>=3 && ITEMS[i].category==='普通成装')){
          if(component){slots--;converted++}
          const draw=random.forItem?.(side,index,'scrap',i,items.slice(0,slot).filter(id=>id===i).length)??random
          const result=complete(u,i,scrap>=3,draw)
          return scrap===4 ? ITEMS[result].radiant : result
        }
        return i
      })
      return {...u,star,items}
    })
    return {...p,board,components,converted,levels:levels[side]}
  })
}

export class TraitRules {
  constructor(B,players) {
    this.B=B
    this.sides=players.map((p,side)=>{
      const {levels:l,season:s={}}=p
      const units=B.teams[side].slice()
      const delta=B.season[side]
      Object.assign(delta,{gold:0,tristana:{},trundle:{}})
      for (const u of units) {
        const ids=new Set([...u.hero.traits,...u.items.map(i=>ITEMS[i].emblem).filter(i=>i!=null)])
        if (l[31] && !u.summon && u.id===7) {
          u.dangerous=true
          ids.add(23)
          ids.delete(0)
        }
        u.tiers=new Uint8Array(29)
        for (const id of ids) u.tiers[id]=l[id]||0
      }
      return {p,s,l,delta,units,team:B.teams[side],enemy:B.teams[1-side],lost:0,roseCasts:0}
    })
  }

  start() {
    const B=this.B
    for (const side of this.sides) {
      const {p,s,l,units}=side
      if(perk(p,121))increase(side.delta.augment??={},'scrap',p.converted||0)
      for (const u of units) {
        const t=u.tiers
        if (t[0]) {
          if (!u.noMana && !u.counter) {
            u.maxMana=Math.round(u.maxMana*[1,.7,.65,.6][t[0]])
            u.mana=Math.min(u.mana,u.maxMana)
          }
          u.reduction+=20
          if (t[0]>=2) u.speed+=20
        }
        if (t[1]) u.amp+=[0,12,20,33,44,150][t[1]]
        if (perk(p,107) && has(u,10))grow(u,u.maxHp*.12)
        if (t[3]) {
          B.shield(u,u,p.components*[0,25,35,45,60][t[3]],24)
        }
        if (t[4]) grow(u,u.maxHp*.15)
        if (l[5]) {
          const count=u.items.filter(i=>s.sponsors?.includes(i) || ITEMS[i].emblem===5).length
          const factor=count*(t[5] ? [0,9,11,15,23] : [0,2,3,5,9])[l[5]]
          grow(u,u.maxHp*factor/100)
          u.amp+=factor
        }
        if (t[6]) grow(u,s.baronHp||0)
        if (t[7]>=2) u.amp+=8
        if (t[8]) {
          const stats=[0,22,33,45,120][t[8]]*(1+.08*(s.chests||0))
          u.bonusAd+=stats
          u.ap+=stats
        }
        if (t[9]) defense(u,[0,25,60,111][t[9]])
        if (t[11]===2) { grow(u,250); u.amp+=20 }
        if (l[12]) {
          grow(u,100)
          if (t[12]) grow(u,u.maxHp*[0,.2,.45,.8][t[12]])
        }
        if (t[13]) u.vamp+=15
        if (l[14]) defense(u,[0,12,25,42][l[14]]*(t[14]?3:1))
        if (t[16]) u.swift++
        if (t[17]) {
          if (u.index<14) u.reduction+=[0,15,22,33][t[17]]
          else u.amp+=[0,20,33,44][t[17]]
        }
        if (t[18]) {
          u.addFlag('spellCrit')
          u.crit+=[0,25,35,45,55][t[18]]
          u.critDmg+=[0,10,20,25,25][t[18]]
          if (t[18]===4) u.reduction+=15
        }
        if (t[19]===3) u.reach+=5
        if (t[20]) u.bonusAd+=[0,10,45,70][t[20]]
        if (l[21]) u.ap+=t[21]?[0,20,55,90][t[21]]:10
        if (t[22]) u.manaGain=1+.25*t[22]
        if (t[23]) B.shield(u,u,[0,350,550,800][t[23]],15)
        if (u.id===61 && s.melSaved) u.amp+=10
        if (l[34] && (u.id===53 || u.id===59)) {
          grow(u,100)
          u.bonusAd+=10
          u.luckyArm=true
        }
        // 已取得的永久成长在另一名成员离场后仍保留，仅新的成长需要同时上场。
        if (u.id===18) grow(u,s.vanderHp||0)
        if (u.id===46) u.ap+=s.silcoAp||0
      }
      if (l[32]) {
        const caitlyn=strongest(units,54)
        for (const u of units) if (u.id===40 && caitlyn) u.ad+=B.atk(caitlyn)*.18
      }
      if (l[10]) this.experiment(side)
      if (l[11]) this.emissaries(side)
      if (l[24]) this.mech(side)
      if (l[7]) this.rose(side)
      side.maxHp=units.reduce((sum,u)=>sum+u.maxHp,0)
    }

    // 先完成两队的属性计算，再决定最高生命值目标。
    for (const side of this.sides) {
      const {l,units,enemy}=side
      if (l[1]) {
        const wanted=enemy.filter(living).sort((a,b)=>b.maxHp-a.maxHp).slice(0,[0,1,2,4,5,Infinity][l[1]])
        for (const u of wanted) u.wanted=true
        for (const u of units) if (point(u,1)) B.shield(u,u,u.maxHp*[0,.12,.22,.33,.44,1][l[1]])
      }
      if (l[4]===4) this.signal(side)
    }
  }

  emissaries({units,s}) {
    const tristana=strongest(units,22), garen=strongest(units,44)
    const nami=strongest(units,35), ambessa=strongest(units,40)
    const bonus=garen?.maxHp*.12
    for (const u of units) {
      if (tristana) u.speed+=6*tristana.star
      if (nami) u.manaHit+=3
      if (ambessa) defense(u,(s.defeated?.length||0)*2)
      if (garen && Math.floor(u.pos/7)===Math.floor(garen.pos/7) && Math.abs(u.pos-garen.pos)<=1) grow(u,bonus)
    }
  }

  experiment({units,l,p}) {
    const B=this.B, squares=labCells(p)
    const group=units.filter(u=>point(u,10) && squares.includes(u.index))
    const sacrifice=perk(p,107)&&units.find(u=>u.index===24 && point(u,10))
    const donors=sacrifice?[...group,sacrifice]:group
    const gifts=new Set(donors.map(u=>u.id))
    if (donors.some(u=>u.items.some(i=>ITEMS[i].emblem===10))) gifts.add('clone')
    if(sacrifice){
      sacrifice.hp=sacrifice.shield=0
      sacrifice.removed=true
      B.occupied[sacrifice.pos]=null
      B.survivors[sacrifice.side]--
    }
    for (const u of group) {
      u.lab=gifts
      u.strength=l[10]===3?2:1
      grow(u,l[10]===1?100:450)
      if (gifts.has(50)) grow(u,120*u.strength)
      if (gifts.has('clone')) B.after(8,()=>{ if (living(u) && u.lab?.has('clone')) this.clone(u) })
    }
  }

  clone(u) {
    if (u.cloned) return
    u.cloned=true
    this.B.summon(u,{name:u.hero.name+'·复制体',hp:Math.round(u.maxHp*.4*u.strength),
      ad:u.ad,bonusAd:u.bonusAd,ap:u.ap,speed:u.speed,armor:u.armor,resist:u.resist,
      reach:u.reach,back:u.back,maxMana:u.maxMana,clone:true})
  }

  signal(side) {
    const B=this.B, tier=side.l[4]
    for (const u of side.units) if (point(u,4) && living(u)) {
      B.buff(u,{speed:60},5)
      if (!side.triggered) {
        const attack=[0,20,40,45,50][tier]
        u.bonusAd+=attack
        u.ap+=attack
        grow(u,u.maxHp*[0,0,.12,.15,.30][tier])
      }
    }
    if (tier>=3) for (const b of side.enemy) B.stun(b,2,side.units.find(a=>point(a,4)))
    side.triggered=true
  }

  rose(side) {
    const B=this.B, tier=side.l[7]
    const roses=side.units.filter(u=>point(u,7))
    const stars=roses.reduce((n,u)=>n+u.star,0)
    const stage=Math.max(1,Math.floor(((side.s.round||1)-4)/7)+2)
    // 原文只提供星级成长和技能倍率，基础生命与攻击按本局阶段补足。
    const scale=(1+stars*.15)*(tier>=2?1.2:1)
    const sion=B.summon(roses[0],{
      name:'赛恩',as:.75,reach:1,star:1,inert:true,armor:50,maxMana:80,
      hp:Math.round((650+stage*150)*scale),ad:(50+stage*5)*scale,
      pos:roses[0].side===0?31:24,
      summonCast:(a,b)=>{
        B.shield(a,a,a.maxHp*.2*(tier>=3?1.75:1),3)
        for (const u of B.line(a,b)) if (B.gap(a,u)<=3) {
          B.stun(u,1,a)
          B.damage(a,u,B.atk(a)*3,false,'trait')
        }
      }
    })
    if (sion) {
      side.sion=sion
      sion.rose=tier
    }
  }

  unleash(side) {
    const B=this.B, a=side.sion
    if (!a?.inert || !living(a)) return
    a.inert=false
    a.amp+=8
    const target=B.enemies(a).sort(near(B,a))[0]
    if (!target) return
    B.event('cast',a,target)
    const line=B.line(a,target).filter(t=>B.gap(a,t)<=B.gap(a,target))
    B.dash(a,target)
    for (const b of line) {
      B.stun(b,.5,a)
      B.damage(a,b,B.atk(a),false,'trait')
    }
    if (a.rose>=3) {
      B.heal(a,a,a.maxHp-a.hp)
      for (const b of B.enemies(a)) if (B.gap(a,b)<=2) B.damage(a,b,B.atk(a)*2,true,'trait')
    }
  }

  mech(side) {
    const u=strongest(side.units,55)
    if (!u) return
    const upgrades=new Set(side.s.upgrades)
    u.mech=upgrades
    if (upgrades.has(2)) {
      u.armor*=1.25
      u.resist*=1.25
    }
    if (upgrades.has(7)) u.reduction+=90
    const spare=side.s.spare||0
    grow(u,spare*50+(upgrades.has(6)?300:0))
    u.ap+=spare*3+(upgrades.has(6)?25:0)
  }

  mechTick(a) {
    const B=this.B, tick=B.tick, upgrades=a.mech
    const enemies=B.enemies(a)
    if (!enemies.length) return
    if (upgrades.has(0) && (tick%5===0 || tick%5===3)) {
      const target=living(a.target)?a.target:enemies.sort(near(B,a))[0]
      for (const u of B.line(a,target,true)) if (B.gap(a,u)<=3) {
        B.damage(a,u,spell(a,30,45,600),true,'trait')
      }
    }
    if (upgrades.has(1) && tick%15===0) {
      const target=enemies.sort((u,v)=>(v.armor+v.resist)-(u.armor+u.resist))[0]
      B.damage(a,target,spell(a,120,180,1600),'true','trait')
    }
    if (upgrades.has(3) && tick%25===0) {
      const target=enemies.filter(u=>B.gap(a,u)<=4).sort(near(B,a)).at(-1)
      if (target) {
        const amount=spell(a,350,525,6000)/15
        for (let i=1;i<=15;i++) B.after(i,()=>B.damage(a,target,amount,true,'trait'))
      }
    }
    if (upgrades.has(4) && tick%15===0) B.heal(a,a,a.maxHp*rank(a,.06,.06,.25))
  }

  tick() {
    const B=this.B
    for (const side of this.sides) {
      if (side.l[4]===4 && B.tick%60===0) this.signal(side)
      for (const u of side.units) if (living(u)) {
        if (u.mech?.size) this.mechTick(u)
        if (point(u,2) && B.tick%30===0) {
          B.heal(u,u,(u.firelightDamage||0)*[0,.25,.4,.45][u.tiers[2]])
          u.firelightDamage=0
          const target=B.enemies(u).sort(near(B,u))[0]
          if (target) B.dash(u,target,true)
          u.traitDashUntil=B.tick+8
          u.next=B.tick
          if (point(u,2)===3) B.buff(u,{speed:150},1.5)
        }
      }
    }
  }

  target(a) {
    if (a.id===5 && !a.summon && this.sides[a.side].l[36]) {
      const ambessa=strongest(this.sides[a.side].units,40)
      if (ambessa) {
        const b=ambessa.target
        return living(b)?b:this.B.enemies(a).sort(near(this.B,ambessa))[0]
      }
    }
  }

  amp(a,b) {
    const level=point(a,19)
    if (!level) return 0
    return [0,5,35,75][level]+this.B.gap(a,b)*[0,5,10,20][level]
  }

  reduction(b) {
    const level=point(b,15)
    return (ratio(b)>.5?[0,30,45,50]:[0,15,25,40])[level]
  }

  speed(a,b) {
    const level=point(a,16)
    if (!level) return 0
    return [0,20,30,40][level]+(b?1-ratio(b):0)*[0,40,50,60][level]
  }

  hit(a,b,amount,kind,hpLoss) {
    const B=this.B, side=this.sides[b.side]
    if (point(b,2)) increase(b,'firelightDamage',amount)
    if (side.l[4] && !side.triggered && !b.summon) {
      side.lost+=hpLoss
      if (side.lost>=side.maxHp*.25) this.signal(side)
    }
    if (b.rose && b.inert && ratio(b)<.65) this.unleash(side)
    if (point(b,13) && !b.fighterHeal && ratio(b)<=.5 && living(b)) {
      b.fighterHeal=true
      const heal=b.maxHp*[0,.1,.35,.55,.8][b.tiers[13]]/4
      for (let i=1;i<=4;i++) B.after(i/2,()=>B.heal(b,b,heal))
    }
    if (a.summon || a.side===b.side) return
    if (kind==='spell') {
      if (point(a,21)===3) {
        b.mageWeakenUntil=B.tick+15
        if (!b.mageWeakened) {
          b.mageWeakened=true
          b.weakened+=20
        }
        B.after(3,()=>{
          if (b.mageWeakened && b.mageWeakenUntil===B.tick) {
            b.weakened-=20
            b.mageWeakened=false
          }
        })
      }
      if (point(a,22)===3) {
        if (a.visionaryCast!==a.casts || !living(a.visionaryTarget)) {
          a.visionaryCast=a.casts
          a.visionaryTarget=B.allies(a).sort((u,v)=>ratio(u)-ratio(v))[0]
        }
        if (a.visionaryTarget) B.heal(a,a.visionaryTarget,amount*.16)
      }
      if (a.lab?.has(13)) {
        for (let i=1;i<=2;i++) B.after(i,()=>B.damage(a,b,amount*.25*a.strength,'true','trait'))
      }
    }
    // 衍生伤害不再触发自身，否则真实伤害与水晶会相互递归。
    if (kind==='trait' || kind==='transfer') return
    if (point(a,9)) {
      increase(a,'crystals',1)
      increase(a,'crystalDamage',amount)
      if (a.crystals===20) {
        const shock=[0,150,450,1337][a.tiers[9]]+a.crystalDamage*.25
        a.crystals=a.crystalDamage=0
        B.damage(a,b,shock,true,'trait')
        if(perk(this.sides[a.side].p,93)){
          const nearTarget=B.enemies(a).sort(near(B,a))[0]
          if(nearTarget)B.damage(a,nearTarget,shock*.7,true,'trait')
        }
      }
    }
    if (a.lab?.has(36) && !(a.labCooldown>B.tick)) {
      a.labCooldown=B.tick+5
      B.damage(a,b,a.maxHp*.03*a.strength,true,'trait')
    }
    if (point(a,13)) B.damage(a,b,amount*[0,.06,.12,.22,.35][a.tiers[13]],'true','trait')
  }

  attack(a,b) {
    if (!living(a) || a.summon) return
    const B=this.B, tier=point(a,20)
    if (tier && a.attacks%(tier===3?3:5)===0) {
      const side=this.sides[a.side]
      const bonus=perk(side.p,90)||perk(side.p,92)
      if (bonus) countPerk(side.delta,'rockets')
      const power=B.atk(a)*(tier===3?2.5:1.25)*(bonus?1.15:1)
      for (const u of B.enemies(a)) if (B.gap(b,u)<=1) B.damage(a,u,power,false,'trait')
    }
    if (a.lab?.has(47) && a.attacks%5===0) {
      const target=B.enemies(a).sort(near(B,a))[0]
      if (target) B.damage(a,target,target.maxHp*.2*a.strength,false,'trait')
    }
  }

  cast(a,b,cost) {
    if (a.summon) return
    const B=this.B, side=this.sides[a.side]
    const {l,units,delta}=side
    if (a.id===61) increase(delta,'melCasts',1)
    if (point(a,23)) a.ap+=cost*[0,.25,.45,.65][a.tiers[23]]
    if (point(a,7) && ++side.roseCasts>=5) this.unleash(side)
    if (a.lab?.has(23)) {
      if (living(b)) B.dash(a,b)
      B.shield(a,a,a.maxHp*.08*a.strength,5)
      B.buff(a,{speed:20*a.strength},5)
    }
    if (l[30] && a.id===45) this.echoes(units,b,.5)
    if (l[30] && a.id===42) {
      const heimer=strongest(units,45)
      if (heimer) for (let i=0;i<3;i++) {
        const list=B.enemies(heimer)
        if (!list.length) break
        B.damage(heimer,list[Math.floor(B.random()*list.length)],spell(heimer,52,78,275,400)*1.5,true,'trait')
      }
    }
    if (l[32] && a.id===40) {
      const sniper=strongest(units,54)
      if (sniper) B.damage(sniper,b,B.atk(sniper)*2,false,'attack')
    }
    if (l[33] && a.id===48) this.echoes(units,b,.4)
    if (l[33] && a.id===42) {
      const vi=strongest(units,48)
      if (vi) for (const u of B.enemies(vi)) if (Math.floor(u.pos/7)===Math.floor(b.pos/7)) {
        B.stun(u,.5,vi)
        B.damage(vi,u,B.atk(vi)*rank(vi,1.8,1.8,5,7),false,'trait')
      }
    }
    if (l[34] && (a.id===53 || a.id===59)) {
      const ally=strongest(units,a.id===53?59:53)
      if (ally) B.mana(ally,10)
    }
    if (l[35] && a.id===46) {
      increase(delta,'vanderHp',30)
      for (const u of units) if (u.id===18) grow(u,30)
    }
  }

  echoes(units,target,multiplier) {
    const B=this.B, ekko=strongest(units,42)
    if (!ekko) return
    for (let i=0;i<3;i++) {
      const group=B.enemies(ekko).sort(near(B,target)).slice(0,3)
      if (!group.length) break
      const b=group[i%group.length]
      const amount=b===target?spell(ekko,285,430,1200,2000):spell(ekko,145,215,400,600)
      B.damage(ekko,b,amount*multiplier,true,'trait')
      b.resist-=5
    }
  }

  death(a,b) {
    const B=this.B, side=this.sides[a.side], victim=this.sides[b.side]
    if (b.rose===4 && !b.reborn) {
      b.reborn=true
      b.bonusAd+=50
      defense(b,50)
      B.revive(b,b.maxHp*.75)
      this.unleash(victim)
    }
    if (b.lab?.has('clone')) this.clone(b)
    if (b.mech?.has(2)) {
      for (const u of B.enemies(b)) if (B.gap(b,u)<=2) B.damage(b,u,(b.armor+b.resist)*rank(b,1.6,2.4,200),true,'trait')
    }
    if (victim.l[35] && b.id===18 && !b.summon) {
      increase(victim.delta,'silcoAp',6)
      for (const u of victim.units) if (u.id===46) u.ap+=6
    }
    if (a.side===b.side) return
    if (b.wanted && perk(side.p,105)) countPerk(side.delta,'wanted')
    const participants=side.units.filter(u=>b.attackers.has(u.key) || u===a)
    if (participants.some(u=>point(u,8))) increase(side.delta,'conquest',[0,1,3,6,20][side.l[8]])
    if (a.lab?.has(62)) {
      for (const u of B.enemies(a)) if (B.gap(b,u)===1) B.stun(u,1.5*a.strength,a)
    }
    for (const u of side.units) if (living(u)) {
      if (point(u,1) && b.wanted) u.speed+=30
      if (u.lab?.has(50) && participants.includes(u)) grow(u,60*u.strength)
      if (point(u,16)===3 && u.target===b) {
        const next=B.enemies(u).sort(near(B,u))[0]
        if (next) {
          B.dash(u,next)
          B.shield(u,u,222,3)
          u.target=next
        }
      }
      if (side.l[29] && (u.id===48 || u.id===53) && participants.some(t=>t.id===(u.id===48?53:48))) {
        if (!(u.sisterUntil>B.tick)) u[u.id===48?'bonusAd':'speed']+=80
        u.sisterUntil=B.tick+50
        B.after(10,()=>{
          if (u.sisterUntil===B.tick) u[u.id===48?'bonusAd':'speed']-=80
        })
      }
    }
  }

  result() {
    for (const {units,l,delta} of this.sides) {
      if (l[0]===3) delta.familyAlive=units.filter(u=>point(u,0) && living(u)).length
      if (l[36]) delta.maddie=units.some(u=>(u.id===5 || u.id===40) && this.B.stats[u.key].kills>=2)
    }
    return this.B.season
  }
}
