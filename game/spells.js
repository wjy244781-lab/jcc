import { AUGMENTS, starPower } from './content.js'

// Skill numbers match the supplied 13.8 reference (one-based). Coefficients
// are percentages of current AD/AP, with no second star scaling on AP.
const rank = (a,...values) => values[Math.min(values.length,a.star)-1]
const hp = (a,b) => a.hp-b.hp
const alive = a => a?.hp>0
const near = (B,p,list) => list.sort((x,y)=>B.gap(x,p)-B.gap(y,p))
const radius = (B,a,p,d) => B.enemies(a).filter(t=>B.gap(p,t)<=d)
const pick = (B,list) => list[Math.floor(B.random()*list.length)]
const row = v => Math.floor(v.pos/7)
const repeat = (n,fn) => {for(let i=0;i<n;i++) fn(i)}
const later = (B,a,sec,fn) => B.after(sec,()=>{ if (alive(a)) fn() })
const channel = (B,a,sec) => {
  a.next=Math.max(a.next,B.tick+Math.round(sec*5))
  B.buff(a,{manaLock:1},sec)
}
const center = (B,a,d) => {
  const targets=B.enemies(a)
  let best,count=-1
  for (const t of near(B,a,targets)) {
    const n=targets.filter(v=>B.gap(v,t)<=d).length
    if (n>count) { best=t; count=n }
  }
  return best
}
function permanentAD(B,a,key,n) {
  if (a.clone) return
  const record=B.season[a.side][key]
  record[a.uid]=(record[a.uid]||0)+n
  a.bonusAd+=n
}
function ignite(B,a,t,e) {
  t.healingCut=B.tick+25
  B.burn(a,t,t.maxHp*.01,'scorch',5,'true',e)
}

// A temporary attack-speed buff contributes AP for its own lifetime. Apply
// the difference so unrelated AP stacks are untouched when the buff expires.
function viktorPower(B,a) {
  const addedAD=B.atk(a)-a.hero.ad*starPower(a.star)
  const converted=Math.max(0,addedAD)+Math.max(0,a.start-3)+a.speed+Math.max(0,a.manaHit-10)+a.regen
  a.ap+=converted-(a.converted??0)
  a.converted=converted
}

export function setupSkills(B) {
  for (const [side,player] of B.players.entries()) {
    const choices=new Set(player.season?.heroAugments)
    for (const id of player.augments??[]) if (AUGMENTS[id]?.hero!=null) choices.add(AUGMENTS[id].hero)
    const team=B.teams[side].filter(u=>!u.summon && alive(u))
    for (const id of choices) {
      const best=team.filter(u=>u.id===id).sort((a,b)=>b.star-a.star || b.items.length-a.items.length || b.maxHp-a.maxHp)[0]
      if (best) best.enhanced=true
    }
    for (const a of team) setupSkill(B,a)
  }
}

export function setupSkill(B,a) {
  const player=B.players[a.side]
  const enhanced=a.enhanced
  switch (a.id+1) {
    case 1: a.flatBlock=rank(a,15,20,30,40); break
    case 2: a.castReach=1; break
    case 4: if (enhanced) a.speed+=60; break
    case 9: a.runner=enhanced; break
    case 10: if (enhanced) a.maxMana=65; break
    case 11:
      a.bonusAd+=player.season?.trundle?.[a.uid]??0
      if (enhanced) a.maxMana=30
      break
    case 17: a.castReach=1; break
    case 23: a.bonusAd+=player.season?.tristana?.[a.uid]??0; break
    case 25: if (enhanced) { a.reach+=3; a.manaHit+=5 } break
    case 31: if (enhanced) a.maxMana=80; break
    case 33: a.bombs=[]; break
    case 37: case 52: a.castReach=2; break
    case 41: if (!a.clone) a.reach++; break
    case 53: {
      const life=a.back?600:800
      const target=a.heirloom ? null : player.board[a.index]?.forgeCell
      const pos=Number.isInteger(target) && target>=0 && target<28
        ? (a.side===0 ? 28+target : 27-target) : a.pos
      a.forge=B.summon(a,{name:'海克斯科技锻炉',hp:life,armor:a.back?40:60,pos,
        inert:true,noMana:true,maxMana:0,hero:{...a.hero,traits:[]}})
      break
    }
    case 61: {
      if (a.clone) break
      viktorPower(B,a)
      a.mana=3
      a.maxMana=8
      break
    }
    case 62: a.stored=0; break
  }
  a.mana=a.star===3 && a.hero.cost===6 && !a.summon ? a.maxMana : Math.min(a.maxMana,a.mana)
}

// Effects which replace an attack return true so that the default physical
// hit is skipped. All retain the same attack clock, item and trait triggers.
export function skillAttack(B,a,b,e) {
  if (!a.champion) return false
  const ad=B.atk(a), ap=1+a.ap/100
  const hit=(t,n,magic=false)=>B.damage(a,t,n,magic,'attack',e)
  const spell=(t,n)=>B.damage(a,t,n,true,'spell',e)
  switch (a.id+1) {
    case 3:
      if (a.axes>0) {
        if (e) e.proc='axe'
        a.axes--
        hit(b,ad*rank(a,1.4,1.4,1.5)+ap*rank(a,10,15,25,35))
        later(B,a,.8,()=>a.axes++)
        return true
      }
      break
    case 5:
      if (a.charged) {
        if (e) e.proc='light'
        a.charged=false
        B.damage(a,b,ad,false,'attack')
        spell(b,ap*rank(a,360,540,900,1260))
        return true
      }
      break
    case 18:
      if (e && a.blades>B.tick) e.proc='bleed'
      if (a.blades>B.tick) for (const t of radius(B,a,b,1)) {
        if (t===b) continue
        const dmg=ad*rank(a,1.2,1.2,1.4)+ap*rank(a,15,25,40,55)
        for(const sec of [.4,1]) B.after(sec,()=>B.damage(a,t,dmg/2,false,'spell',e))
      }
      break
    case 19:
      if (a.smash) {
        if (e) e.proc='smash'
        B.damage(a,b,a.smash,false,'spell',e)
        a.smash=0
        return true
      }
      break
    case 26: {
      a.mana=a.attacks%3
      if (a.mana) break
      if (e) e.proc='spark'
      const dmg=2*ad+ap*rank(a,10,15,20,25)
      hit(b,dmg)
      for (const t of near(B,b,B.enemies(a).filter(x=>x!==b)).slice(0,2)) {
        mark(e,t)
        B.damage(a,t,dmg/2,false,'spell',e)
      }
      return true
    }
    case 35:
      if (e) e.proc='barrage'
      B.damage(a,b,ad,false,'attack')
      spell(b,ap*rank(a,48,72,120,210))
      return true
    case 41:
      if (!a.punch) {
        if (e) e.proc='chain'
        hit(b,ad*rank(a,1.5,1.5,4,6))
        return true
      }
      break
    case 48:
      if (a.bolts>0) {
        if (e) e.proc='bolt'
        let dmg=ad*rank(a,1.4,1.4,4,5)+ap*rank(a,18,25,120,200)
        for (const t of B.line(a,b)) { hit(t,dmg); dmg*=rank(a,.6,.6,.9) }
        if (!--a.bolts) { a.speed-=75; a.manaLock-- }
        return true
      }
      break
    case 57:
      if (a.empowered>0) {
        if (e) e.proc='curse'
        a.empowered--
        B.damage(a,b,ad,false,'attack')
        spell(b,a.bonusHit)
        return true
      }
      break
    case 59:
      if (a.mace>B.tick) {
        if (e) e.proc='mace'
        for (const t of radius(B,a,b,2)) hit(t,ap*(t===b?rank(a,330,500,3000):rank(a,85,125,1500)),true)
        return true
      }
      break
    case 61:
      if (e) e.proc='ray'
      a.mana++
      for (const t of B.line(a,b)) if (B.gap(b,t)<=1) {
        hit(t,ap*rank(a,75,300,2400,9001),true)
        B.damage(a,t,rank(a,25,90,1000,9001),'true','extra',e)
      }
      return true
  }
  return false
}

export function skillHit(B,a,b,amount,kind) {
  if (alive(a) && a.champion && a.id===44) B.heal(a,a,a.maxHp*rank(a,.015,.015,.05,.08))
  if (alive(b) && b.champion && b.id===28 && kind!=='reflect') {
    const victim=alive(b.target)?b.target:near(B,b,B.enemies(b))[0]
    B.damage(b,victim,amount*.03,true,'reflect','reflect')
  }
  const chain=b.chain
  if (kind!=='transfer' && chain?.end>B.tick) {
    const others=chain.units.filter(u=>u!==b && alive(u))
    for (const u of others) B.damage(chain.owner,u,amount*chain.share/others.length,'true','transfer','chain')
  }
  if (alive(a) && a.champion && a.id===62 && alive(b) && b.hp<b.maxHp*.12 && kind!=='execute') {
    B.damage(a,b,1e9,'true','execute')
    if (!alive(b)) { B.heal(a,a,450); B.mana(a,50) }
  }
}

export function skillDeath(B,a,b) {
  if (b.infections) {
    const next=near(B,b,B.allies(b))[0]
    if (next) for (const [source,stacks] of b.infections) infect(next,source,stacks)
    b.infections.clear()
  }
  for (const u of B.enemies(b)) {
    if (u.ascend>B.tick && b.attackers.has(u.key)) u.ascend+=10
    if (u.bombs?.length) {
      const next=near(B,b,B.allies(b))[0]
      u.bombs=u.bombs.map(t=>t===b?next:t).filter(Boolean)
    }
  }
  if (a.champion && a.id===62 && B.stats[a.key].kills===5) {
    a.immune++
    a.stun=0
    bloodlust(B,a,true)
  }
}

function infect(t,a,n=1) {
  t.infections??=new Map()
  t.infections.set(a,(t.infections.get(a)??0)+n)
}
function bloodlust(B,a,permanent=false) {
  if (!(a.frenzy>B.tick)) {
    a.frenzyVamp=10+rank(a,10,15,100)*(1+a.ap/100)
    a.vamp+=a.frenzyVamp
    a.swift++
    a.speed+=40
    a.nextBite=B.tick+5
  }
  a.frenzy=permanent || a.frenzy===Infinity ? Infinity : B.tick+20
}
function sticky(B,a,count) {
  while (a.bombs.length<count) {
    const list=near(B,a,B.enemies(a))
    if (!list.length) break
    a.bombs.push(list.find(t=>!a.bombs.includes(t)) ?? list[0])
  }
}

export function skillTick(B,a) {
  if (a.infections && B.tick%5===0) {
    for (const [source,stacks] of a.infections) {
      B.damage(source,a,stacks*rank(source,16,24,400,1000)*(1+source.ap/100),true,'spell','infection')
      if (!alive(a)) return
    }
  }
  if (!a.champion) return
  if (a.id===60 && !a.clone) viktorPower(B,a)
  if (a.runner) {
    if (!(B.tick%5)) B.mana(a,B.speed(a,a.target)*10)
    // A short trail catches enemies walking through a recently vacated hex.
    a.trail??=[]
    a.trail.push({pos:a.pos})
    if (a.trail.length>5) a.trail.shift()
    for(const t of B.enemies(a)) if (a.trail.some(p=>B.gap(p,t)<=1)) {
      B.burn(a,t,rank(a,155,235,350,470)*(1+a.ap/100)/5,'poison',5,true,'poison')
    }
  }
  if (a.id===32 && a.back) sticky(B,a,Math.floor(3*a.mana/a.maxMana))
  if (a.id===0 && !(B.tick%5)) {
    for (const t of radius(B,a,a,1)) B.damage(a,t,rank(a,10,15,25,35)*(1+a.ap/100),true,'spell','spark')
  }
  if (a.ascend>=B.tick && B.tick>=a.nextDrain) {
    a.nextDrain+=5
    const ap=1+a.ap/100
    B.heal(a,a,ap*rank(a,70,95,145,195))
    for (const t of radius(B,a,a,1)) B.damage(a,t,ap*rank(a,40,60,95,130),true,'spell','drain')
  }
  if (a.frenzy>=B.tick) {
    const t=near(B,a,B.enemies(a))[0]
    if (t && B.tick>=a.nextBite) {
      a.nextBite+=5
      B.damage(a,t,rank(a,180,300,1088,0)+rank(a,2.4,4,25,50)*B.atk(a)*B.speed(a,t),false,'spell','bite')
    }
    if (B.tick===a.frenzy) {
      a.speed-=40
      a.swift--
      a.vamp-=a.frenzyVamp
      a.frenzy=0
    }
  }
}

function mutants(B,a,b,count,e) {
  const dmg=rank(a,38,58,100,120)*(1+a.ap/100)
  repeat(5,i=>B.after(.6*(i+1),()=>{
    repeat(count,()=>B.damage(a,alive(b)?b:near(B,b,B.enemies(a))[0],dmg,true,'spell',e??'mutant'))
  }))
}

// Capture resolved hexes at the selection site. Never re-run a random
// selection or infer a cast from positions at the end of a simulation tick.
function mark(e,t,primary=false) {
  if (e && t) {
    if (primary) e.target=t.pos
    else if (t.pos!==e.target && !e.targets?.includes(t.pos)) (e.targets??=[]).push(t.pos)
  }
  return t
}

export function useSkill(B,a,b,e) {
  const V=(...v)=>rank(a,...v)
  const M=(...v)=>V(...v)*(1+a.ap/100)
  const D=(...v)=>V(...v)*B.atk(a)/100
  const magic=(t,n)=>B.damage(a,t,n,true,'spell',e)
  const physical=(t,n)=>B.damage(a,t,n,false,'spell',e)
  const around=(p,d=1)=>radius(B,a,p,d)
  const targets=(p=a)=>near(B,p,B.enemies(a))
  const closest=n=>targets().slice(0,n)
  const heal=n=>B.heal(a,a,n)
  const stun=(t,d)=>B.stun(t,d,a)
  const ally=()=>B.allies(a).sort(hp)[0]
  const laterCast=(sec,fn)=>later(B,a,sec,fn)
  const buff=(stats,sec)=>B.buff(a,stats,sec)
  const enhanced=a.enhanced
  if (e) {
    // Self-centred auras and stance changes do not aim at the current foe.
    switch (a.id+1) {
      case 2: case 3: case 9: case 17: case 18: case 28: case 35:
      case 37: case 51: case 52: e.target=a.pos; break
      case 4: case 19: if (!enhanced) e.target=a.pos; break
      case 38: if (!a.back) e.target=a.pos; break
      case 54: e.variant=(a.casts-1)%3; break
    }
  }
  switch(a.id+1) {
    // 德莱厄斯 · 大杀四方
    case 2:
      for (const t of around(a)) physical(t,D(240))
      heal(M(150,175,200,225))
      B.burn(a,b,D(200)/4,'axe',4,false,e)
      break
    // 德莱文 · 旋转飞斧
    case 3: a.axes=(a.axes??0)+1; break
    // 艾瑞莉娅 · 距破之舞
    case 4: {
      if (enhanced) {
        const first=targets().filter(t=>B.gap(a,t)<=3).at(-1)??b
        mark(e,first,true)
        mark(e,b)
        for (const t of [first,b]) if (alive(t)) {
          B.dash(a,t)
          physical(t,D(350)+M(40,60,90,120))
        }
        break
      }
      const amount=M(400,475,575,675)
      B.shield(a,a,amount,3,{decay:Math.floor(amount/15),finish:absorbed=>{
        if (!alive(a)) return
        const victims=new Set([...around(a),...B.line(a,b,true).filter(t=>B.gap(a,t)<=2)])
        for (const t of victims) magic(t,M(70,100,150,200)+absorbed*.75)
      }})
      break
    }
    // 拉克丝 · 曲光屏障
    case 5: {
      const t=mark(e,ally(),true)
      a.charged=true
      if (B.shield(a,t,M(160,180,240,300),4,{finish:()=>{if(t===a) a.manaLock--}}) && t===a) a.manaLock++
      break
    }
    // 麦迪 · 连拨击锤
    case 6: {
      const far=B.traits.target(a)??targets().at(-1)
      mark(e,far,true)
      channel(B,a,1.2)
      repeat(6,i=>laterCast(.2*(i+1),()=>physical(B.line(a,far)[0],D(125,125,140,140)+M(10,15,25,35))))
      break
    }
    // 莫甘娜 · 受折磨的灵魂
    case 7: {
      const t=targets().find(t=>!(t.curseUntil>B.tick))??b
      mark(e,t,true)
      t.curseUntil=B.tick+50
      B.burn(a,t,M(530,800,1500,1800)/10,'curse',10,true,e)
      break
    }
    // 爆爆 · 不合适的玩具
    case 8: {
      const p=mark(e,center(B,a,2),true)
      const victims=enhanced?B.units.filter(t=>alive(t) && B.gap(t,p)<=5):around(p,2)
      for (const t of victims) {
        ignite(B,a,t,e)
        const scale=Math.max(.4,1-B.gap(t,p)*(enhanced ? .2 : .25))
        magic(t,M(420,550,735,950)*scale*(t.side===a.side ? .5 : 1))
      }
      if (a.dangerous) mutants(B,B.allies(a).find(t=>t.id===46)??a,p,3)
      break
    }
    // 辛吉德 · 致命突变
    case 9: {
      if (enhanced) { buff({vamp:30,swift:1},4); break }
      buff({reduction:M(45,45,50,50)},4)
      const t=B.allies(a).sort((x,y)=>B.stats[y.key].damage-B.stats[x.key].damage)[0]
      mark(e,t,true)
      const bonus=V(100,115,130,150)
      t.speed+=bonus
      repeat(20,i=>B.after((i+1)/5,()=>t.speed-=bonus/20))
      break
    }
    // 斯特卜 · 战地医疗
    case 10:
      if (enhanced) {
        a.vamp+=30
        repeat(3,()=>magic(b,M(260,390,585,780)*.65))
        a.vamp-=30
      } else { heal(M(260,290,360,430)); magic(b,M(260,390,585,780)) }
      break
    // 特朗德尔 · 绝望撕咬
    case 11: {
      const scale=1+.75*(1-a.hp/a.maxHp)
      if (enhanced) buff({speed:M(140)*scale},5)
      else heal(M(200,220,250,270)*scale)
      physical(b,D(280)*scale)
      if (enhanced) permanentAD(B,a,'trundle',1.5)
      break
    }
    // 薇古丝 · 溟濛渐染
    case 12: {
      const pos={pos:b.pos}
      magic(b,M(240,360,580,800))
      B.after(.8,()=>{for(const t of around(pos)) magic(t,M(120,180,290,400))})
      break
    }
    // 蔚奥莱 · 1-2-3连招
    case 13:
      repeat(2,()=>physical(b,D(135)))
      physical(b,D(330)+M(20,30,45,60))
      stun(b,.25)
      break
    // 婕拉 · 缠绕之根
    case 14:
      magic(b,M(280,420,630,780))
      stun(b,1)
      for(const t of targets().filter(t=>t!==b).slice(0,2)) magic(mark(e,t),M(95,140,215,290))
      break
    // 阿卡丽 · 隼舞
    case 15:
      magic(b,M(80,120,185,250))
      B.buff(b,{vulnerability:15},4)
      B.dash(a,b,true)
      laterCast(.4,()=>{if (alive(b)) {B.dash(a,b); magic(b,M(240,360,550,740))}})
      break
    // 卡蜜尔 · 自适应打击
    case 16:
      heal(B.damage(a,b,D(245,245,265,265)+M(30,45,70,95),b.resist<b.armor,'spell',e)*.33)
      break
    // 蕾欧娜 · 日蚀
    case 17:
      buff({reduction:M(50,50,55,55)},3)
      laterCast(3,()=>{for (const t of around(a)) magic(t,M(115,175,270,365))})
      break
    // 魔腾 · 过载战刃
    case 18: a.blades=B.tick+30; break
    // 范德尔 · 地下猎犬
    case 19: {
      const cheap=B.allies(a).filter(t=>!t.summon && t.hero.cost<=2).length
      const dmg=D((enhanced?680:400)+cheap*100)
      if (enhanced) {
        for (const t of B.line(a,b)) if (t!==b) physical(t,dmg*.35)
        if(!b.immune) B.dash(b,a,true)
        physical(b,dmg)
      } else {
        const armor=M(100,130,180,175)
        channel(B,a,2.5)
        buff({armor,resist:armor},2.5)
        a.smash=dmg
      }
      break
    }
    // 芮尔 · 裂阵
    case 20:
      B.shield(a,a,M(300,350,400,540),4)
      for (const t of B.line(a,b)) {
        magic(t,M(120,180,270,360))
        const n=V(10,12,15,18)
        for(const k of ['armor','resist']) {a[k]+=n; t[k]-=n}
      }
      break
    // 烈娜塔 · 忠诚激励
    case 21:
      for(const t of B.allies(a)) if (t!==a && B.gap(a,t)+B.gap(t,b)<=B.gap(a,b)+1)
        B.shield(a,t,M(95,115,135,155),3)
      for(const t of around(b)) magic(t,t===b?M(310,465,700,935):M(130,195,290,385))
      break
    // 瑟提 · 强手裂颅
    case 22: {
      const nearby=targets().filter(t=>B.gap(a,t)<=2)
      const victims=[nearby[0]??b]
      const other=nearby.slice(1).sort((x,y)=>B.gap(y,victims[0])-B.gap(x,victims[0]))[0]
      mark(e,victims[0],true)
      if (other) victims.push(mark(e,other))
      const scale=other?1:1.5
      for(const t of victims) {
        if(!t.immune && B.gap(a,t)>1) B.dash(t,a)
        stun(t,V(1.5,1.5,2,2.5)*scale)
        magic(t,M(220,330,500,670)*scale)
      }
      break
    }
    // 崔丝塔娜 · 瞄准
    case 23:
      physical(b,D(525)+M(50,75,115,155))
      if (!alive(b)) {
        permanentAD(B,a,'tristana',1.25)
        if (b.overkill) physical(mark(e,targets(b)[0]),b.overkill)
      }
      break
    // 厄加特 · 腐蚀电荷
    case 24:
      for(const t of around(b)) {
        physical(t,(t===b?D(300,300,310,310):D(150,150,155,155))+M(35,50,75,100))
        t.armorUntil=B.tick+30
      }
      break
    // 弗拉基米尔 · 鲜血转换
    case 25:
      if (enhanced) {
        a.amp+=10
        magic(b,M(252,378,585,684))
        magic(mark(e,targets().find(t=>t!==b)),M(90,135,205,275)+(!alive(b)?b.overkill*.5:0))
      } else { heal(M(200,240,300,330)); magic(b,M(140,210,325,380)) }
      break
    // 吉格斯 · 子母炸弹
    case 27:
      magic(b,M(180,270,480,535))
      repeat(3,()=>magic(mark(e,pick(B,B.enemies(a))),M(80,120,180,240)))
      break
    // 洛里斯 · 皮城坚盾
    case 28:
      a.guard=B.shield(a,a,M(600,700,900,900),4,{finish:()=>{
        if(alive(a)) for (const t of B.line(a,alive(a.target)?a.target:b,true)) magic(t,M(150,225,360,495))
      }})
      break
    // 布里茨 · 静电力场
    case 29:
      B.shield(a,a,M(550,600,700,600),4)
      for (const t of closest(3)) {
        magic(t,M(40,60,100,200))
        B.buff(t,{weakened:10},4)
      }
      break
    // 卡西奥佩娅 · 荆棘迷雾
    case 30:
      magic(b,M(240,360,580,800))
      if (!(a.casts%3)) for (const t of targets().filter(t=>t!==b && B.gap(a,t)<=3).slice(0,2))
        magic(t,M(220,330,530,730))
      break
    // 荏妮 · 泥奔者重击
    case 31: {
      const target=enhanced?(targets().filter(t=>B.gap(a,t)<=2).at(-1)??b):b
      mark(e,target,true)
      if (enhanced) {
        for(const t of B.line(a,target)) if(t!==target && B.gap(a,t)<B.gap(a,target)) {
          stun(t,.5)
          physical(t,D(150))
        }
        B.dash(a,target)
      }
      const sec=enhanced ? .5 : 1.5
      channel(B,a,sec)
      stun(target,sec)
      const restore=a.maxHp*(enhanced ? .06 : .15)+M(400,400,400,425)
      repeat(3,i=>laterCast(sec*(i+1)/3,()=>heal(restore/3)))
      physical(target,D(enhanced?550:500))
      laterCast(sec,()=>{for(const t of around(target)) if(enhanced || t!==target) physical(t,D(enhanced?220:200))})
      break
    }
    // 伊泽瑞尔 · 精华跃动
    case 32: {
      const dmg=D(135)+M(20,30,50,70)
      for(const t of around(b)) physical(t,dmg)
      physical(b,dmg*2.7)
      break
    }
    // 普朗克 · 烈焰之获 / 粘性炸弹
    case 33:
      if (a.back) {
        sticky(B,a,3)
        const dmg=D(275,275,290,375)+M(30,45,70,95)
        mark(e,a.bombs[0],true)
        while(a.bombs.length) {
          const target=mark(e,a.bombs.shift())
          for (const t of around(target)) physical(t,t===target?dmg:dmg*.2)
        }
      } else {
        heal(M(120,140,160,175))
        const line=B.line(a,b)
        for(const t of line) physical(t,D(360,360,375)*(line.length===1?2:1))
      }
      break
    // 史密奇 · 废铁黑客
    case 34: {
      let scale=1
      while(alive(a)) {
        const t=targets().filter(t=>B.gap(t,a)<=4).sort((x,y)=>x.items.length-y.items.length)[0]
        if (!t) break
        mark(e,t,scale===1)
        B.dash(a,t)
        const dmg=(D(500)+M(70,105,170,235))*scale/3
        repeat(3,()=>physical(t,dmg))
        if(alive(t)) break
        scale*=.7
      }
      break
    }
    // 克格莫 · 升级弹幕模块
    case 35: a.speed+=25; if (!(a.casts%3)) a.reach++; break
    // 娜美 · 潮落
    case 36: {
      let t=b
      for(let i=0;t && i<4;i++) {
        magic(mark(e,t),M(120,180,290,400))
        t=targets(t).find(u=>u!==t && B.gap(u,t)<=3)
      }
      break
    }
    // 努努和威朗普 · 丧尸力量！！
    case 37:
      buff({reduction:M(55,55,60,50)},3)
      repeat(6,i=>laterCast(.5*(i+1),()=>{
        for(const t of around(a,2)) magic(t,M(30,45,65,85))
        if(i===5) for (const t of around(a,2)) magic(t,M(150,225,340,455))
      }))
      break
    // 斯维因 · 恶魔升华 / 群鸦凶杀
    case 38:
      if (a.back) {
        magic(b,M(310,465,700,935))
        repeat(8,()=>magic(pick(B,targets(b).filter(t=>t!==b).slice(0,3)),M(38,57,90,120)))
      } else {
        heal(M(240,300,380,460))
        a.ascend=Math.max(a.ascend??0,B.tick+30)
        a.nextDrain=B.tick+5
      }
      break
    // 崔斯特 · 万能牌
    case 39:
      B.heal(a,mark(e,ally()),M(90,110,140,170))
      for(const t of around(mark(e,center(B,a,1)))) magic(t,M(120,180,275,370))
      magic(b,M(240,360,560,760))
      stun(b,1)
      break
    // 刀疤 · 水坑狙击惊喜
    case 40:
      for(const t of closest(3)) { magic(mark(e,t),M(80,120,180,240)); stun(t,V(1.5,1.5,1.75)) }
      heal(M(245,255,270,330))
      break
    // 安蓓萨 · 不懈女猎手
    case 41:
      if(a.punch) {
        stun(b,.5)
        physical(b,D(500,500,1500,2000))
        B.dash(a,b,true)
        a.reach++
        a.vamp-=a.punchVamp
      } else {
        B.dash(a,b)
        for(const t of B.line(a,b,true)) if(B.gap(a,t)<=2) physical(t,D(250,250,600,600))
        a.reach--
        a.punchVamp=M(25,25,45,60)
        a.vamp+=a.punchVamp
      }
      a.punch=!a.punch
      break
    // 库奇 · 侧舷弹幕
    case 42: {
      const center={pos:b.pos}
      const step=[a.pos+1,a.pos-1].find(pos=>Math.floor(pos/7)===row(a) && !B.occupied[pos])
      if(step!=null) B.move(a,step)
      const n=V(21,21,35), dmg=D(35,35,60,70)+M(6,9,36,0)
      channel(B,a,1.4)
      repeat(n,i=>laterCast((i+1)*1.4/n,()=>{
        const t=pick(B,around(center,2))
        if (!t) return
        const scale=(i+1)%7?1:7
        physical(t,dmg*scale)
        t.armor-=scale*V(1,1,1,2)
      }))
      break
    }
    // 艾克 · 争分夺秒
    case 43:
      for(const t of [b,...targets(b).filter(t=>t!==b).slice(0,V(2,2,4))]) {
        magic(mark(e,t),t===b?M(285,430,1200,2000):M(145,215,400,600))
        t.resist-=5
      }
      break
    // 伊莉丝 · 结茧 / 自爆蜘蛛
    case 44:
      if (a.back) {
        for (const target of closest(4)) {
          mark(e,target)
          for(const t of around(target)) magic(t,t===target?M(250,375,1200,1500):M(70,105,400,665))
        }
      } else {
        B.dash(a,b)
        mark(e,a,true)
        for(const t of around(a,2)) { stun(t,V(1.75,2,8,12)); magic(t,M(120,180,1200,2000)) }
        heal(M(400,450,2000,2500))
      }
      break
    // 盖伦 · 德玛西亚正义
    case 45:
      B.shield(a,a,.15*a.maxHp+M(225,250,1500,2000),4)
      for(const t of around(b,2)) physical(t,t===b?D(250,250,1800,3000):D(125,125,1200,2000))
      break
    // 黑默丁格 · 进步！
    case 46:
      repeat(V(5,5,7)+a.casts-1,i=>magic(mark(e,pick(B,B.enemies(a)),i===0),M(52,78,275,400)))
      break
    // 希尔科 · 罐装畸变体
    case 47:
      magic(b,M(140,200,1000,2000))
      mutants(B,a,b,V(4,4,8),e)
      break
    // 图奇 · 火力全开
    case 48: a.bolts=8; a.speed+=75; a.manaLock++; break
    // 蔚 · 破坏小组
    case 49:
      B.shield(a,a,M(280,325,1200),3)
      stun(b,1.5)
      physical(b,D(600,600,1200,1500))
      for(const t of B.enemies(a)) if(t!==b && row(t)===row(b)) {
        stun(t,.5)
        physical(t,D(180,180,500,700))
      }
      break
    // 佐伊 · 飞星乱入！
    case 50: {
      const dmg=M(140,210,450,700)
      const list=targets(b).filter(t=>t!==b && B.gap(t,b)<=4).reverse().slice(0,V(2,2,4))
      magic(b,dmg)
      for(const t of list) { magic(mark(e,t),dmg); magic(b,dmg) }
      break
    }
    // 蒙多医生 · 极限剂量
    case 51: {
      const restore=a.maxHp*.15+M(650,750,2500,3500)
      repeat(4,i=>laterCast((i+1)*.5,()=>{
        heal(restore/4)
        if(i%2) magic(targets()[0],M(120,180,1000,1200))
        if(i===3) for(const t of around(a,2)) magic(t,V(.07,.07,.35,.5)*a.maxHp)
      }))
      break
    }
    // 俄洛伊 · 灵魂试炼
    case 52: {
      buff({reduction:V(50,50,90)},3)
      const list=closest(V(4,4,10))
      if (e) for (const t of list) mark(e,t)
      repeat(3,i=>laterCast(i+1,()=>{
        for(const t of list) heal(magic(t,M(50,75,225,300)/3))
        if(i===2) for(const t of around(a,2)) magic(t,(a.armor+a.resist)*V(.6,.9,7,10))
      }))
      break
    }
    // 杰斯 · 特别快递 / 海克斯水晶爆破
    case 53: {
      if(alive(a.forge)) {
        const friends=B.allies(a).filter(t=>t!==a.forge)
        if (e) e.forge=a.forge.pos
        for(const t of near(B,a.forge,friends).slice(0,3)) {
          if (e) (e.allies??=[]).push(t.pos)
          if(a.back) B.buff(t,{speed:M(30,40,300)},3)
          else B.shield(a,t,M(200,275,1800),4)
        }
      } else if (a.forge) B.revive(a.forge,a.forge.maxHp)
      if(a.back) {
        const hit=new Set()
        const list=closest(V(3,3,20))
        if (e) for (const t of list) mark(e,t,t===list[0])
        physical(list[0],D(625,625,8000))
        for(const target of list) for(const t of around(target)) {
          physical(t,D(400,400,8000)*(hit.has(t) ? .5 : 1))
          hit.add(t)
        }
      } else {
        stun(b,.5)
        for(const t of B.line(a,b)) physical(t,t===b?D(600,600,8000):D(250,250,8000))
      }
      break
    }
    // 金克丝 · 破灭一切
    case 54: {
      const dmg=D(265,265,2000,3000)
      if (a.casts%3===1) {
        for(const t of B.line(a,b)) { stun(t,V(1.25,1.5,10)); physical(t,dmg) }
      } else if(a.casts%3===2) {
        const list=new Set()
        const remaining=targets()
        repeat(3,()=>{
          const p=remaining.filter(t=>!list.has(t)).sort((x,y)=>around(y).length-around(x).length)[0]
          mark(e,p,list.size===0)
          if(p) for(const t of around(p)) list.add(t)
        })
        for (const t of list) physical(t,dmg)
      } else {
        if (e) e.target=a.side===0?24:31
        for(const t of B.enemies(a)) {
          const distance=Math.min(B.gap(t,{pos:24}),B.gap(t,{pos:31}))
          physical(t,(D(700,700,9001,9002)+M(100,100,300,600))*(1-distance*.1))
        }
      }
      break
    }
    // 凯特琳 · 空袭
    case 55: {
      const count=V(4,4,20,4)
      channel(B,a,5)
      repeat(count,i=>laterCast(5*(i+1)/count,()=>{
        if (!B.survivors[1-a.side]) return
        const p=mark(e,i<2 && alive(b) && !(b.untargetableUntil>B.tick)?b:center(B,a,1),i===0)
        if (!p) return
        for(const t of around(p)) physical(t,D(180,180,750,200)+M(20,30,100,200))
        physical(p,D(260,260,1350))
        p.armor-=20
        p.resist-=20
      }))
      break
    }
    // 兰博 · 恒温灼烧
    case 56: {
      const dmg=M(450,675,4000,9999)
      const line=targets(b).filter(t=>row(t)===row(b)).slice(0,5)
      const victims=B.survivors[1-a.side]===1?Array(5).fill(b):line
      for(const t of victims) {mark(e,t); ignite(B,a,t,e); magic(t,dmg)}
      if(a.star>=3) for(const t of targets()) if(!line.includes(t)) {ignite(B,a,t,e); magic(t,dmg)}
      B.mana(a,(5-victims.length)*20)
      break
    }
    // 乐芙兰 · 命运锁链
    case 57: {
      const list=closest(V(4,4,20))
      const dmg=M(590,888,5000,9002)/list.length
      const chain={units:list,owner:a,end:B.tick+25,share:V(.12,.2,1)}
      for(const t of list) magic(mark(e,t),dmg)
      for(const t of list) if(alive(t)) t.chain=chain
      a.empowered=3
      a.bonusHit=M(150,225,900)*(1+list.filter(t=>!alive(t)).length*.5)
      break
    }
    // 玛尔扎哈 · 机械召唤
    case 58: {
      const line=targets(b).filter(t=>row(t)===row(b) && Math.abs(t.pos-b.pos)<=2)
      for (const t of line) {
        magic(t,M(100,150,1000,1500))
        t.resistUntil=B.tick+20
      }
      const aliveLine=line.filter(alive)
      const victims=aliveLine.length?aliveLine:targets(b).slice(0,1)
      if (victims.length) repeat(5,i=>infect(victims[i%victims.length],a))
      break
    }
    // 莫德凯撒 · 铁铠冥魂之握
    case 59: {
      buff({reduction:40},1.5)
      const line=targets().map(t=>B.line(a,t)).sort((x,y)=>y.length-x.length)[0]
      mark(e,line.at(-1),true)
      line.forEach((t,i)=>{
        magic(t,M(160,240,800)*(i<4?1.25:1))
        if(i<4 && !t.immune && B.gap(t,a)>1) B.dash(t,a)
      })
      if(!(a.mace>B.tick)) { a.reach++; a.vamp+=30 }
      a.mace=B.tick+50
      B.after(10,()=>{if(a.mace===B.tick) {a.reach--; a.vamp-=30}})
      break
    }
    // 塞薇卡 · 扭转局势
    case 60: {
      buff({reduction:80},1.5)
      const mod=Math.floor(B.random()*4)
      if(mod===0) repeat(8,()=>physical(pick(B,B.enemies(a)),100))
      if(mod===1) B.shield(a,a,500,4)
      if(mod===2) B.season[a.side].gold+=3
      const scale=mod===3?3:1
      const base=scale*(D(240,240,1500,2000)+M(20,30,500,0))
      const current=alive(b)?b:targets()[0]
      if(!current) break
      // The source specifies a chance but no rate. Keep all rolls in the
      // battle PRNG so a recorded game is identical to a bot simulation.
      const jackpot=B.random()<(a.luckyArm ? .15 : .07)
      const move=jackpot?3:Math.floor(B.random()*3)
      if (e) e.variant=move
      mark(e,current,true)
      if(move===0) {
        const fire=()=>{
          if(!alive(a)||!alive(current)) return
          for(const t of B.line(a,current,true)) if(t!==current) physical(t,base*.5)
          B.damage(a,current,base,'true','spell',e)
          if(alive(current)) laterCast(1,fire)
        }
        laterCast(1,fire)
      } else if(move===1) {
        if(!current.immune) B.dash(current,a,true)
        physical(current,3*base)
        B.dash(a,current)
        for(const t of around(current)) physical(t,base*1.3)
      } else if(move===2) {
        let target=current, dmg=3.2*base
        while(target) {
          physical(mark(e,target),dmg)
          if(target.hp>=V(.15,.15,1)*target.maxHp) break
          if(alive(target)) B.damage(a,target,1e9,'true','execute',e)
          if(alive(target)) break
          target=around(target,V(2,2,10)).sort(hp)[0]
          dmg*=.8
        }
      } else {
        channel(B,a,5)
        buff({reduction:70},5)
        repeat(10,i=>laterCast(.5*(i+1),()=>{
          const target=mark(e,pick(B,B.enemies(a)),i===0)
          if(target && physical(target,scale*(D(250,250,2500,3000)+M(10,20,400,550))) && B.random()<.1)
            B.season[a.side].gold++
        }))
      }
      break
    }
    // 维克托 · 混乱风暴
    case 61: {
      const sec=V(2,3,30)
      const list=targets()
      if (e) e.target=a.side===0?24:31
      for (const t of list) {mark(e,t); stun(t,sec)}
      if(a.star===3 && !a.summon) break
      B.after(sec,()=>{
        for (const t of list) magic(t,M(175,700,9999)+t.maxHp*V(.03,.1,1))
      })
      break
    }
    // 梅尔 · 魔法导管
    case 62: {
      B.dash(a,b,true)
      const list=near(B,a,B.allies(a).filter(t=>t!==a)).slice(0,2)
      if (e) e.allies=[a.pos,...list.map(t=>t.pos)]
      for(const t of [a,...list]) B.shield(a,t,V(300,600,10000),45,{absorb:n=>a.stored+=n*.5})
      for(const t of closest(3)) magic(mark(e,t),M(200,500,2700))
      if(!(a.casts%3)) {
        const enemies=closest(5)
        const dmg=a.stored+M(1600,4000,99999)
        for(const t of enemies) magic(t,dmg/enemies.length)
        a.stored=0
      }
      break
    }
    // 沃里克 · 鲜血追猎
    case 63: bloodlust(B,a); break
  }
}
