import { HEROES, ITEMS, AUGMENTS, MUTATIONS, starHp, starPower, mythicDamage, melHeal, wolfDamage } from './content.js'

import { prepareTraits, TraitRules } from './traits.js'
import { setupSkill, setupSkills, useSkill, skillAttack, skillTick, skillDeath, skillHit } from './spells.js'
import { prepareGear, GearRules } from './gear-effects.js'
import { AugmentRules } from './augment-effects.js'
import { MutationRules } from './mutations.js'

// Odd rows shifted right by half a cell. Convert to cube coordinates once.
const cells = Array.from({length:56}, (_,i) => {
  const z = Math.floor(i / 7)
  const x = i % 7 - Math.floor(z / 2)
  return [x, -x - z, z]
})
const distance = cells.map(a => cells.map(b =>
  Math.max(...a.map((n, i) => Math.abs(n - b[i])))))
const adjacent = distance.map(row => row.flatMap((d, i) => d === 1 ? [i] : []))
// Resolve equal-length paths in each player's local orientation.
const neighbors = [adjacent, adjacent.map(list => [...list].reverse())]
export const hexDistance = (a,b) => distance[a][b]
const gap = (a, b) => hexDistance(a.pos,b.pos)
const health = u => u.hp / u.maxHp
const living = u => u.hp > 0
const lowFirst = (a,b) => health(a) - health(b)
const byDist = point => (a,b) => gap(a,point) - gap(b,point)
const atk = u => u.ad * (1 + u.bonusAd / 100)
function gainMana(u,n) {
  if (u.manaLock || u.noMana || u.counter) return
  u.mana = Math.max(0, Math.min(u.maxMana, u.mana + n*(u.manaGain ?? 1)))
}
const ticksPerSec = 5
const maxTicks = 45 * ticksPerSec
const fiveCosts = HEROES.filter(h=>h.cost===5)

function snapshot(u,tick) {
  return {
    key:u.key, side:u.side, uid:u.uid, id:u.id, star:u.star, items:u.items, mutation:u.mutation,
    ...(u.heirloom && {heirloom:true}),
    name:u.name, summon:u.summon, back:u.back, pos:u.pos, hp:u.absentUntil>tick?0:u.hp, maxHp:u.maxHp, shield:u.shield,
    mana:Math.floor(u.mana), maxMana:u.maxMana, stun:u.stun>tick,
    burn:living(u) && (u.burns.size>0 || !!u.infections?.size), slow:living(u) && u.slowUntil>tick,
    shred:living(u) && (u.shredUntil>tick || u.armorUntil>tick || u.resistUntil>tick ||
      u.gearArmorEnd>tick || u.gearMrEnd>tick)
  }
}

// A beam is a ray through the target's centre, with half-cell tolerance.
function inBeam(a, b, target, cone=false) {
  const [x,,z] = cells[a.pos]
  const offset = u => {
    const [q,,r] = cells[u.pos]
    return [q - x + (r-z)/2, (r-z) * Math.sqrt(3)/2]
  }
  const [vx,vy] = offset(b)
  const [tx,ty] = offset(target)
  return vx*tx+vy*ty > 0 && Math.abs(vx*ty-vy*tx) <= Math.hypot(vx,vy)*(cone ? Math.hypot(tx,ty)*.8 : .51)
}

function buildUnit(raw, key, side, index, player) {
  const {uid, id, star=1, items=[], mutation=null} = raw
  const hero = HEROES[id]
  const back = !!hero.back && index>=14
  const form = back ? hero.back : hero
  const power = player.power ?? 1
  const pos = side === 0 ? 28 + index : 27 - index
  const perks = items.map(id => ITEMS[id]).concat((player.augments || []).map(i => AUGMENTS[i]))
  if (mutation != null) perks.push(MUTATIONS[mutation])
  const flags = new Set()
  const u = {
    key, uid, id, star, items:[...items], mutation, side, pos, hero, champion:true,
    hp:form.hp * starHp(star), ad:form.ad * starPower(star), as:form.as,
    armor:form.armor, resist:form.resist, baseArmor:form.armor,baseResist:form.resist,
    maxMana:form.mana, start:form.startMana ?? 0, reach:form.range ?? hero.range, back, index,
    counter:id===25 || id===60, noMana:id===0, manaLock:0, speed:0, ap:0, crit:25, critDmg:140,
    vamp:0, amp:0, reduction:0, bonusAd:0, bonusHp:0, manaHit:10, regen:0,
    shield:0, attacks:0, next:0, stun:0, slow:0, slowUntil:0, shred:0, shredUntil:0,
    wounds:0, burns:new Map(), half:false, reborn:false,
    has:flag => flags.has(flag),
    setSpellCrit:on=>on?flags.add('spellCrit'):flags.delete('spellCrit'),
    addFlag:flag=>flags.add(flag), layers:[], attackers:new Set(),
    healingCut:0, vulnerability:0, immune:0, swift:0, weakened:0, casts:0,
  }
  for (const effect of perks) {
    if (!effect) continue
    if (effect.passive) flags.add(effect.passive)
    for (const [key, value] of Object.entries(effect.stats || {})) u[key]=(u[key]??0)+value
  }
  if (u.has('front') && index < 14) { u.hp += 300; u.armor += 18; u.resist += 18 }
  if (u.has('rear') && index >= 14) { u.speed += 20; u.bonusAd += 12 }
  if (u.has('armed')) { u.hp += items.length*80; u.amp += items.length*6 }
  if (u.has('unarmed') && !items.length) { u.speed += 35; u.armor += 25; u.resist += 25 }

  u.maxHp = u.hp = Math.max(1,Math.round(power * u.hp * (1 + u.bonusHp/100)))
  u.ad *= power
  u.ap = power*(100+u.ap)-100
  u.mana = u.counter ? form.startMana : Math.min(u.maxMana,u.start)
  return u
}

const liveStats=['maxHp','ad','as','armor','resist','maxMana','start','reach','speed','ap','crit',
  'critDmg','vamp','amp','reduction','bonusAd','bonusHp','manaHit','regen','immune','swift','flatBlock']

// Cache random draws by origin, including duplicate slots. Rebuilding a board
// must neither reroll another champion's gloves nor consume its random draws.
function itemRandom(draw){
  const rolls=new Map()
  draw.forItem=(...keys)=>{
    const key=keys.join(':')
    if(!rolls.has(key))rolls.set(key,[])
    const values=rolls.get(key)
    let n=0
    return ()=>values[n++]??=draw()
  }
  return draw
}

class Battle {
  constructor(a, b, seed, record, changes=[], projection=null) {
    this.seed = (Number(seed) >>> 0) || 0x61766e
    this.record = record
    this.frames = []
    this.events = []
    this.units = []
    this.tick = 0
    this.overtime = 0
    this.stats = []
    this.occupied = Array(56).fill(null)
    this.jobs = []
    const random=()=>this.random()
    if(changes.length)this.live={input:[a,b],changes,cursor:0,draw:itemRandom(random)}
    this.projecting=!!projection
    this.players = projection?.players??prepareGear(prepareTraits([a,b],random),random)
    this.teams = [[],[]]
    this.survivors = [0,0]
    this.season = [0,1].map(()=>({gold:0,tristana:{},trundle:{},kills:0}))
    for (const [side,player] of this.players.entries()) {
      player.board.forEach((raw,index)=>{
        if (raw) this.add(buildUnit(raw,this.units.length,side,index,player))
      })
    }
    for (const [side,player] of this.players.entries()) {
      for (const d of player.season?.dummies||[]) this.dummy(d,side,player)
    }
    this.traits = new TraitRules(this,this.players)
    this.gear = new GearRules(this,this.players)
    this.augments = new AugmentRules(this,this.players)
    this.mutations = new MutationRules(this,this.players)
    this.modifiers = [this.gear,this.augments]
    if (this.mutations.units.length) this.modifiers.push(this.mutations)
    for (const u of this.units) {
      const nearby = this.allies(u).filter(v => gap(u,v) === 1)
      if (u.has('aura')) for (const ally of [u, ...nearby]) ally.shield += 220
      if (u.has('solo') && !nearby.length) { u.amp += 25; u.reduction += 15 }
      if (u.has('formation')) { u.armor += nearby.length*8; u.resist += nearby.length*8; u.speed += nearby.length*5 }
    }
    this.traits.start()
    if(projection){
      for(const u of this.units.filter(u=>u.champion&&!u.summon)){
        u.enhanced=projection.original.units[u.key].enhanced
        if(u.id!==60)setupSkill(this,u)
      }
      this.gear.start()
      this.augments.start()
      return
    }
    setupSkills(this)
    for (const effects of this.modifiers) effects.start?.()
    this.changeGear()
    this.frame()
  }

  // Only compare persistent opening attributes. This private calculation
  // never advances the live random stream, executes a turn or replays a cast.
  projection(players) {
    return new Battle(null,null,1,false,[],{players,original:this})
  }

  changeGear() {
    const live=this.live
    if(!live||live.changes[live.cursor]?.tick!==this.tick)return
    const board=live.input[0].board.slice()
    while(live.changes[live.cursor]?.tick===this.tick){
      const {uid,items}=live.changes[live.cursor++]
      const unit=this.teams[0].find(v=>!v.summon&&v.uid===uid&&living(v))
      if(!unit||!Array.isArray(items)||items.some(id=>!Number.isInteger(id)||!ITEMS[id]))continue
      board[unit.index]={...board[unit.index],items:items.slice()}
    }
    if(!board.some((raw,index)=>{
      const old=live.input[0].board[index]?.items??[]
      return raw&&(old.length!==(raw.items?.length??0)||old.some((id,j)=>id!==raw.items[j]))
    }))return
    live.input[0]={...live.input[0],board}
    const old=live.base??this.projection(this.players)
    const players=prepareGear(prepareTraits(live.input,live.draw),live.draw)
    const next=live.base=this.projection(players)
    const p=this.players[0]=players[0],side=this.traits.sides[0]
    side.p=p
    side.l=p.levels
    side.maxHp+=next.traits.sides[0].maxHp-old.traits.sides[0].maxHp
    for(const u of side.units){
      if(!living(u))continue
      const prev=old.units[u.key],now=next.units[u.key]
      const maxHp=u.maxHp
      // Exclude items awarded by kills from permanent slots. A new array
      // keeps every previous replay frame and the caller's board immutable.
      const extras=u.items.slice(prev.items.length)
      u.items=[...now.items,...extras]
      this.stats[u.key].items=u.items
      this.gear.replace(u,prev.items,now.items)
      u.tiers=now.tiers
      if(!u.lab?.has('clone')&&now.lab?.has('clone')&&this.tick<40){
        this.after((40-this.tick)/5,()=>{if(living(u)&&u.lab?.has('clone'))this.traits.clone(u)})
      }
      u.lab=now.lab
      u.strength=now.strength
      u.star+=now.star-prev.star
      u.setSpellCrit(now.has('spellCrit')||u.equipment?.some(i=>ITEMS[i.id].passive==='spellCrit'))
      for(const key of liveStats){
        const delta=(now[key]??0)-(prev[key]??0)
        if(delta)u[key]=(u[key]??0)+delta
      }
      u.manaGain=now.manaGain
      u.noMana=now.noMana
      u.noSlow=now.noSlow
      u.fixedSpeed=now.fixedSpeed
      u.trinity=now.trinity
      u.maxHp=Math.max(1,u.maxHp)
      if(maxHp!==u.maxHp)u.hp=u.hp/maxHp*u.maxHp
      this.stats[u.key].star=u.star
      this.stats[u.key].mutation=now.mutation
      u.mana=Math.min(u.mana,u.maxMana)
      if(u.mutation!==now.mutation)this.changeMutation(u,now.mutation)
    }
    if(side.l[1]!==old.players[0].levels[1]){
      for(const v of this.traits.sides[1].units)v.wanted=next.units[v.key].wanted
    }
  }

  changeMutation(u,id){
    u.mutation=id
    const units=this.mutations.units
    if(id==null){
      if(units.includes(u))units.splice(units.indexOf(u),1)
      return
    }
    if(!units.includes(u))units.push(u)
    if(!this.modifiers.includes(this.mutations))this.modifiers.push(this.mutations)
    u.knifeHits??=new Map()
    u.stationary=this.tick
    u.growth??=0
    u.baseGrowth??=Math.round(u.maxHp/1.12*.12)
  }

  dummy(d,side,p) {
    const pos=this.free(side===0?31:24,side,true)
    if(pos==null)return
    const index=side===0?pos-28:27-pos
    const u=buildUnit({id:0,uid:d.uid??'d'+this.units.length,star:1,items:d.items||[]},this.units.length,side,index,{})
    // Unpublished dummy scaling is isolated here, with explicit values for
    // augments that supply a different construct.
    const hp=(d.hp??(350+110*(p.level||1)))+u.maxHp-u.hero.hp
    Object.assign(u,{summon:true,dummy:true,champion:false,hero:{...u.hero,traits:[]},
      name:d.name||'训练假人',inert:!(d.ad>0),ad:d.ad||0,reach:d.reach??1,
      hp,maxHp:hp,as:d.as??.7,armor:u.armor-u.baseArmor+(d.armor??40),
      resist:u.resist-u.baseResist+(d.resist??40)})
    this.add(u)
  }

  add(u) {
    this.units.push(u)
    // The replay renderer indexes every frame by unit key. A clone that is
    // created mid-fight occupies a hidden slot in earlier frames.
    this.order?.push(u)
    if (this.frames.length) {
      const hidden={...snapshot(u,0),hp:0}
      for (const frame of this.frames) frame.units.push(hidden)
    }
    this.occupied[u.pos]=u
    this.teams[u.side].push(u)
    this.survivors[u.side]++
    const {key,uid,id,star,items,mutation,side,name,summon,back}=u
    this.stats.push({key,uid,id,star,items,mutation,side,name,summon,back,
      damage:0,taken:0,healing:0,casts:0,kills:0})
    return u
  }

  summon(parent,overrides) {
    const key=this.units.length
    const pos=this.free(overrides.pos ?? parent.pos,parent.side,true)
    if (pos==null) return null
    const u=buildUnit({uid:'s'+key,id:parent.id,star:parent.star},key,parent.side,parent.index,{})
    if (!overrides.clone) Object.assign(u,{champion:false,counter:false,noMana:false,start:0,mana:0,back:false})
    Object.assign(u,overrides,{pos,summon:true})
    if (!u.champion && !u.maxMana)u.noMana=true
    u.resist=overrides.resist ?? u.armor
    u.maxHp=overrides.maxHp ?? u.hp
    u.hp=overrides.hp ?? u.maxHp
    this.add(u)
    if (u.clone) setupSkill(this,u)
    return u
  }

  summonFiveCost(parent) {
    const side=parent.side, pos=this.free(parent.pos,side,true)
    if(pos==null)return
    const hero=fiveCosts[Math.floor(this.random()*fiveCosts.length)]
    const key=this.units.length, index=side===0?pos-28:27-pos
    // Build the actual champion at the landing cell (including Jayce's stance).
    // Keep it out of the player's roster, starting synergies and survivor damage.
    const u=buildUnit({uid:'s'+key,id:hero.id,star:3},key,side,index,{})
    Object.assign(u,{summon:true,heirloom:true,name:hero.name,tiers:new Uint8Array(29),next:this.tick+1})
    this.add(u)
    setupSkill(this,u)
    this.event('portal',parent,u)
  }

  revive(u,hp) {
    if (living(u)) return
    const pos=this.free(u.pos,u.side)
    if (pos==null) return
    u.pos=pos
    this.occupied[pos]=u
    this.survivors[u.side]++
    u.hp=Math.min(u.maxHp,Math.round(hp))
    u.removed=false
    u.burns.clear()
    this.stats[u.key].healing+=u.hp
    this.event('heal',u,u,u.hp)
  }

  gap(a,b) { return gap(a,b) }
  atk(a) { return atk(a) }
  mana(a,n) { gainMana(a,n) }
  line(a,b,cone=false) {
    return this.enemies(a).filter(t=>inBeam(a,b,t,cone)).sort(byDist(a))
  }
  free(pos,side,home=false) {
    let best,d=Infinity
    for (let i=0;i<56;i++) {
      const j=side===0?i:55-i
      if (home && (j>=28)!==(side===0)) continue
      if (this.occupied[j] || distance[pos][j]>=d) continue
      best=j
      d=distance[pos][j]
    }
    return best
  }

  dash(a,b,flee=false) {
    if (!living(a)) return
    const dest=neighbors[a.side][flee?a.pos:b.pos].filter(i=>!this.occupied[i])
    dest.sort((i,j)=>flee?distance[j][b.pos]-distance[i][b.pos]:distance[i][a.pos]-distance[j][a.pos])
    if (dest.length) this.move(a,dest[0])
  }

  after(seconds,fn) {
    const t=this.tick+Math.max(1,Math.round(seconds*ticksPerSec))
    if (t<=maxTicks) (this.jobs[t]??=[]).push(fn)
  }

  buff(u,stats,sec) {
    const effects=Object.entries(stats)
    for (const [k,v] of effects) u[k]=(u[k]??0)+v
    if (sec) this.after(sec,()=>{for(const [k,v] of effects) u[k]-=v})
  }

  stun(b,sec,a=b) {
    if (!living(b) || b.immune || b.has('cleanse')) return
    b.stun=Math.max(b.stun,this.tick+Math.round(sec*ticksPerSec))
    this.event('stun',a,b,sec)
    this.gear.stun?.(a,b)
  }

  random() {
    let x = this.seed
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    this.seed = x >>> 0
    return this.seed / 4294967296
  }

  shuffle(arr) {
    for (let i = arr.length-1; i > 0; i--) {
      const j = Math.floor(this.random() * (i+1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }

  allies(u) { return this.teams[u.side].filter(v=>living(v) && !(v.absentUntil>this.tick)) }
  enemies(u) { return this.teams[1-u.side].filter(v=>living(v) && !(v.untargetableUntil>this.tick) && !(v.absentUntil>this.tick)) }
  last(u) { return u.has('last') && this.survivors[u.side] === 1 }

  event(type, a, b, amount=0, crit=false, magic=false) {
    if (type==='cast') this.stats[a.key].casts++
    if (!this.record) return
    const e={type,from:a.key,to:b.key,amount,crit,magic}
    if (type==='cast' || type==='attack') {
      e.origin=a.pos
      e.target=b.pos
      e.enhanced=!!a.enhanced
      e.variant=0
      if (type==='cast') e.castNo=this.stats[a.key].casts
      else { e.attackNo=a.attacks; e.proc='' }
    } else if (type==='hit' || type==='shield' || type==='heal' || type==='portal') {
      e.origin=a.pos
      e.target=b.pos
    }
    this.events.push(e)
    return e
  }

  frame() {
    if (!this.record) return
    const units = this.units.map(u=>snapshot(u,this.tick))
    this.frames.push({t:this.tick / ticksPerSec, units, events:this.events})
    this.events = []
  }

  // Timed shields must track absorption separately from expiry and decay.
  shield(a,b,value,sec=0,options={}) {
    if (!living(b)) return
    for(const effects of this.modifiers)value*=1+(effects.shield?.(a,b,value)??0)/100
    const n=Math.max(0,Math.round(value*(b.curseUntil>this.tick ? .5 : 1)/(1+this.overtime)))
    if (!n) return
    b.shield+=n
    this.event('shield',a,b,n)
    if (!sec) return
    const layer={value:n,blocked:0,end:this.tick+Math.round(sec*ticksPerSec),...options}
    b.layers.push(layer)
    b.layers.sort((a,b)=>a.end-b.end)
    return layer
  }

  expire(b,layer) {
    b.layers.splice(b.layers.indexOf(layer),1)
    b.shield=Math.max(0,b.shield-layer.value)
    layer.value=0
    layer.finish?.(layer.blocked)
  }

  heal(a,b,value,share=true) {
    if (!b || !living(b) || !value) return 0
    for(const effects of this.modifiers)value*=1+(effects.heal?.(a,b,value)??0)/100
    const raw=Math.round(value*(b.healingCut>this.tick ? .67 : 1)/(1+this.overtime))
    const n=Math.max(0,Math.min(b.maxHp-b.hp,raw))
    if (n>0) {
      b.hp+=n
      this.stats[a.key].healing+=n
      this.event('heal',a,b,n)
      if (share && b.id===9 && b.champion) {
        const near=this.allies(b).filter(t=>t!==b).sort(byDist(b)).slice(0,2)
        for (const u of near) this.heal(b,u,n*.25,false)
      }
    }
    if (b.has('overflow') && raw>n) {
      const bonus=Math.max(0,Math.min(raw-n,Math.floor(b.maxHp*.3)-b.shield))
      b.shield+=bonus
      if (bonus) this.event('shield',a,b,bonus)
    }
    return n
  }

  burn(a,b,amount,kind,sec=4,magic=true,effect) {
    if (kind==='scorch' && this.players[a.side].augments?.includes(193)) amount*=1.5
    const key = a.key + kind
    const previous = b.burns.get(key)
    b.burns.set(key, {
      source:a, amount, magic, effect, kind:kind==='curse' || kind==='poison' || kind==='axe'?'spell':'dot',
      next:previous?.next ?? this.tick+ticksPerSec, end:this.tick+sec*ticksPerSec
    })
  }

  shred(b, amount) {
    if (this.tick >= b.shredUntil || b.shred <= amount) {
      b.shred = amount
      b.shredUntil = this.tick + 6*ticksPerSec
    }
  }

  remove(a,b) {
    if (b.removed) return
    b.removed=true
    b.layers.length=0
    b.manaLock=0
    b.hp = b.shield = 0
    b.stun = 0
    this.occupied[b.pos] = null
    this.survivors[b.side]--
    this.stats[a.key].kills++
    if (!b.summon && a.side!==b.side) this.season[a.side].kills++
    this.event('death',a,b)
    if (living(a)) {
      if (a.has('hunt')) { this.heal(a,a,a.maxHp*.2); a.speed += 20 }
    }
    for (const ally of this.allies(b)) {
      if (ally.has('sorrow')) { ally.speed += 8; ally.ap += 8 }
    }
    skillDeath(this,a,b)
    this.traits.death(a,b)
    for(const effects of this.modifiers)effects.death?.(a,b)
  }

  // All damage travels through one pipeline, including shield absorption, fatal
  // triggers, assists from ongoing burns, and combat telemetry.
  damage(a,b,raw,magic=false,kind='extra',effect) {
    if (!b || !living(b) || !(raw>0) || b.invulnerable) return 0
    const basic=kind==='attack'
    const canCrit=basic || (kind==='spell' && a.has('spellCrit'))
    const extra=a.mutation===17?(1-health(b))*100:basic?(a.fist?35:a.ambush?100:0):0
    const crit=canCrit && this.random()*100<a.crit+extra && !b.has('resist')
    let amp=a.amp+this.traits.amp(a,b)
    if(a.mutation===51)amp+=b.star<a.star?33:11
    let reduced=b.reduction+this.traits.reduction(b)
    for(const effects of this.modifiers){
      amp+=effects.amp?.(a,b,kind)??0
      reduced+=effects.reduction?.(b,a,kind)??0
    }
    if (b.maxHp > 1400 && a.has('giant')) amp += 35
    if (health(a)<.5 && a.has('rage')) amp += 30
    if (a.has('comeback')) amp += Math.floor((1-health(a))*10)*4
    if (this.last(a)) amp += 30
    const pure=magic==='true'
    const penetration=(magic?b.resistUntil:b.armorUntil)>this.tick?20:0
    const shred=Math.max(penetration,this.tick<b.shredUntil?b.shred:0,this.gear.penetration?.(b,magic)??0)
    const defense=Math.max(0,(magic?b.resist:b.armor)*(1-shred/100))
    const reduction=Math.min(95,reduced)
    const modified=raw*(crit?a.critDmg/100:1)*(1+amp/100)*(1+this.overtime)
      *(1+b.vulnerability/100)*(1-a.weakened/100)
    let dealt=kind==='transfer'?raw:modified*(pure?1:(100-reduction)/(100+defense))
    if (kind!=='transfer' && !pure) {
      const guard=this.teams[b.side].find(u=>u.guard?.value && living(u) && gap(u,b)===1)
      if (guard) {
        dealt/=2
        this.damage(a,guard,dealt,'true','transfer')
        if (!living(b)) return 0
      }
    }
    for (const effects of this.modifiers)dealt-=effects.block?.(a,b,dealt,magic,kind)??0
    const amountBeforeCap=Math.max(0,Math.round(dealt-(b.flatBlock||0)))
    const amount=Math.min(b.hp+b.shield,amountBeforeCap)
    b.overkill=amountBeforeCap-amount
    if (!amount) return 0
    const blocked=Math.min(b.shield,amount)
    b.shield-=blocked
    b.hp-=amount-blocked
    b.attackers.add(a.key)
    let remain=blocked
    const broken=[]
    if (remain) for (const layer of b.layers) {
      const used=Math.min(layer.value,remain)
      layer.value-=used
      layer.blocked+=used
      layer.absorb?.(used)
      remain-=used
      if (!layer.value) broken.push(layer)
      if (!remain) break
    }
    this.stats[a.key].damage += amount
    this.stats[b.key].taken += amount
    const impact=this.event('hit',a,b,amount,crit,magic)
    if (impact) {
      // Delayed volleys retain their own cast identity even if the caster
      // has already used another ability. Never consult the current cast.
      if (kind==='spell' || kind==='execute' || kind==='reflect' ||
          (kind==='trait' && a.rose) || effect) impact.skill=true
      if (typeof effect==='string') impact.proc=effect
      else if (effect?.type==='cast') {
        impact.sourceCast=effect.castNo
        impact.variant=effect.variant
      } else if (effect?.proc) impact.proc=effect.proc
    }
    for(const effects of this.modifiers)if(!b.hp)effects.fatal?.(a,b)
    if (!b.hp && b.has('revive') && !b.reborn) {
      b.reborn = true
      b.hp = Math.max(1, Math.round(.25*b.maxHp))
      this.stats[b.key].healing += b.hp
      this.event('heal',b,b,b.hp)
    }
    const dead=!living(b)
    this.traits.hit(a,b,amount,kind,amount-blocked)
    for(const effects of this.modifiers)effects.hit?.(a,b,amount,kind,amount-blocked,crit,magic,
      Math.max(0,modified-amountBeforeCap))
    if (dead) this.remove(a,b)
    else if (living(b)) {
      // Focused frontliners charge faster, with a cap on any single hit.
      gainMana(b, Math.min(11, modified*.01 + amount*.03))
      if (b.has('focus') && ++b.wounds <= 8) { b.speed += 6; b.armor += 4; b.resist += 4 }
      if (!b.half && health(b) <= .5) {
        b.half = true
        if (b.has('veil')) this.shield(b,b,b.maxHp*.25)
        if (b.has('bastion')) { this.shield(b,b,400); b.armor += 30; b.resist += 30 }
      }
      if (a.has('rend')) this.shred(b,30)
    }
    for (const layer of broken) if (b.layers.includes(layer)) this.expire(b,layer)
    skillHit(this,a,b,amount,kind)
    if (living(a)) {
      this.heal(a,a,amount * (a.vamp + (this.last(a) ? 30 : 0))/100)
      if (a.has('share')) this.heal(a,this.allies(a).sort(lowFirst)[0],amount*.2)
      if (crit && a.has('luck')) gainMana(a,5)
      if (basic && b.has('spines')) this.damage(b,a,55,true)
    }
    return amount
  }

  attack(a,b) {
    a.attacks++
    const e=this.event('attack',a,b)
    gainMana(a,a.manaHit)
    if (!skillAttack(this,a,b,e)) this.damage(a,b,atk(a),false,'attack')
    this.traits.attack(a,b)
    for(const effects of this.modifiers)if(living(a))effects.attack?.(a,b)
    if (!living(a)) return
    if (a.has('mend')) this.heal(a,a,25)
    if (a.has('wind') && a.attacks <= 12) a.speed += 5
    if (a.has('burn') && living(b)) this.burn(a,b,b.maxHp*.015,'attack')
    if (a.has('spark')) this.damage(a,b,(100+a.ap)*.45,true)
    if (a.has('splash')) {
      for (const target of this.enemies(a)) if (gap(target,b) === 1) this.damage(a,target,atk(a)*.4)
    }
    if (!(a.attacks%3) && a.has('echo')) this.damage(a,b,atk(a)*.9)
  }

  cast(a,b) {
    const cost=a.maxMana
    a.casts++
    a.mana=0
    const e=this.event('cast',a,b,0,false,true)
    // Keep the original target cells even if the native skill moves or kills a target.
    const wave=a.champion && a.star===3 && !a.clone && (!a.summon || a.heirloom) && mythicDamage[a.hero.cost]
    const targets=wave && this.teams[1-a.side].filter(t=>living(t) && !(t.absentUntil>this.tick))
    if (wave && e) e.mythic=targets.map(t=>t.pos)
    if (!a.champion) a.summonCast?.(a,b)
    else useSkill(this,a,b,e)
    if (wave) {
      for (const t of targets) this.damage(a,t,wave,'true','spell',e)
      const result=this.season[a.side]
      if (a.id===60) {
        this.victor=a.side
        result.victoryTick=this.tick
      }
      if (a.id===61) result.melHeal=(result.melHeal??0)+melHeal
      if (a.id===62) result.wolfDamage=(result.wolfDamage??0)+wolfDamage
    }
    this.traits.cast(a,b,cost)
    for(const effects of this.modifiers)effects.cast?.(a,b,cost)
    if (e && e.origin!==a.pos) e.landing=a.pos
    if (a.has('flame')) {
      for (const enemy of this.enemies(a)) if (gap(a,enemy) === 1) this.burn(a,enemy,enemy.maxHp*.02,'flame')
    }
    if (a.has('return')) gainMana(a,18)
    if (a.has('nectar')) this.heal(a,a,160)
  }

  move(a,pos) {
    if(a.rooted || !living(a))return
    if(a.mutation===5)a.stationary=this.tick
    const origin=a.pos
    this.occupied[a.pos] = null
    a.pos = pos
    this.occupied[pos] = a
    const e=this.event('move',a,a)
    if (e) { e.origin=origin; e.target=pos }
  }

  // Find the shortest open path to an attack cell. Merely taking a step toward
  // the closest enemy would leave melee units walking into a blocked corner.
  advance(a, enemies, reach) {
    if(a.rooted)return false
    const first = new Int16Array(56).fill(-1)
    first[a.pos] = a.pos
    const queue = [a.pos]
    for (let i = 0; i < queue.length; i++) {
      const from = queue[i]
      for (const pos of neighbors[a.side][from]) {
        if (first[pos] !== -1 || this.occupied[pos]) continue
        first[pos] = from === a.pos ? pos : first[from]
        if (enemies.some(b => distance[pos][b.pos] <= reach)) {
          this.move(a,first[pos])
          return true
        }
        queue.push(pos)
      }
    }
  }

  periodic(a) {
    if (a.absentUntil>this.tick) return
    for (let i=a.layers.length-1;i>=0;i--) {
      const layer=a.layers[i]
      if (!layer) continue
      if (layer.end<=this.tick) this.expire(a,layer)
      else if (layer.decay) {
        const n=Math.min(layer.value,layer.decay)
        layer.value-=n
        a.shield-=n
        if (!layer.value) this.expire(a,layer)
      }
    }
    if (!living(a)) return
    for (const [key,burn] of a.burns) {
      if (burn.next<=this.tick) {
        this.damage(burn.source,a,burn.amount,burn.magic,burn.kind,burn.effect)
        burn.next+=ticksPerSec
        if (!living(a)) return
      }
      if (burn.end<=this.tick) a.burns.delete(key)
    }
    skillTick(this,a)
    if (this.tick%ticksPerSec!==0) return
    const seconds=this.tick/ticksPerSec
    gainMana(a,a.regen)
    if (seconds%2===0 && a.has('recover')) this.heal(a,a,a.maxHp*.05)
    if (seconds%4===0 && seconds<=20 && a.has('growth')) a.ap+=15
  }

  speed(a,b) {
    if (a.id===60 && a.champion) return .55
    if (a.fixedSpeed>0)return a.fixedSpeed
    const slow=!a.noSlow && this.tick<a.slowUntil?a.slow:0
    let bonus=a.speed+(this.last(a)?50:0)+this.traits.speed(a,b)
    for(const effects of this.modifiers)bonus+=effects.speed?.(a,b)??0
    return Math.max(.2,(a.as ?? a.hero.as)*(1+bonus/100)*(1-slow/100)*(a.punch?2:1))
  }

  act(a) {
    if (a.inert || a.absentUntil>this.tick || this.tick<a.stun || a.next>this.tick) return
    const enemies=this.enemies(a).sort(byDist(a))
    let b=this.gear.target?.(a) ?? this.augments.target?.(a) ??
      this.mutations.target(a) ?? this.traits.target(a)
    if(!b || !enemies.includes(b))b=enemies[0]
    if (!b) return
    if (a.bolts) b=enemies[Math.floor(this.random()*enemies.length)]
    a.target=b
    const ready=!a.noMana && a.mana>=a.maxMana && !a.manaLock && !(a.counter && a.id===25)
    const ranged=a.traitDashUntil>this.tick || a.bolts || (ready && a.star===3 && a.hero.cost===6 && !a.summon)
    const reach=ranged?99:ready?Math.min(a.castReach??99,a.reach):a.reach
    if (a.runner && !ready) {
      const path=neighbors[a.side][a.pos].filter(i=>!this.occupied[i] && i!==a.previous)
      a.previous=a.pos
      const pos=path.sort((i,j)=>distance[i][b.pos]-distance[j][b.pos])[0]
      if (pos!=null) this.move(a,pos)
      else this.dash(a,b,true)
      a.next=this.tick+(a.swift?1:2)
    } else if (gap(a,b)>reach && this.advance(a,b===enemies[0]?enemies:[b],reach)) {
      a.next=this.tick+(a.swift?1:2)
    } else if (gap(a,b)>(ranged?99:a.reach)) {
      a.next=this.tick+1
    } else if (ready && gap(a,b)<=reach) {
      a.next=this.tick+2
      this.cast(a,b)
    } else {
      this.attack(a,b)
      a.next=Math.max(this.tick-.999,a.next)+Math.max(1,ticksPerSec/this.speed(a,b))
      if (a.counter && a.id===60 && a.mana>=8 && living(a) && this.survivors[1-a.side]) {
        const target=living(b)?b:this.enemies(a)[0]
        if(target)this.cast(a,target)
      }
    }
  }

  run() {
    const order = this.order = [...this.units]
    const openingViktor=u=>u.champion && u.id===60 && u.star===3 && !u.summon && living(u) && !u.absentUntil
    // A player can sell their entire board. Viktor casts at the arena even
    // when there is no opposing actor to lock onto.
    if (!this.survivors.every(Boolean)) {
      const opener=order.find(openingViktor)
      if(opener){
        this.tick++
        this.cast(opener,opener)
        this.frame()
      }
    }
    while (this.survivors.every(Boolean) && this.tick < maxTicks) {
      this.tick++
      // At 30 seconds, ramp damage and suppress healing for up to 15 more.
      this.overtime = Math.max(0,this.tick/ticksPerSec-30)*.45
      for (const fn of this.jobs[this.tick]??[]) fn()
      this.traits.tick()
      for(const effects of this.modifiers)effects.tick?.()
      this.shuffle(order)
      // A seeded tie break if both sides open with a three-star Viktor.
      if (this.tick===1) {
        const opener=order.find(openingViktor)
        if (opener) {
          this.cast(opener,this.enemies(opener)[0]??opener)
          this.frame()
          break
        }
      }
      for (const u of order) if (living(u)) this.periodic(u)
      for (const u of order) if (this.victor==null && living(u) && this.survivors[1-u.side]) this.act(u)
      this.changeGear()
      this.frame()
      if(this.victor!=null)break
    }
    const [a,b] = this.survivors
    const winner = this.victor ?? (a && !b ? 0 : b && !a ? 1 : -1)
    // A summoned fighter can win combat, but never adds player damage.
    const survivors=this.teams.map(team=>team.filter(u=>living(u)&&!u.summon&&!(u.absentUntil>this.tick)).length)
    return {winner, survivors, duration:this.tick/ticksPerSec,
      frames:this.frames, stats:this.stats, season:this.traits.result()}
  }
}

// For bot pairings record=false avoids creating hundreds of unused frame snapshots.
export function fight(a,b,seed=1,record=true,changes=[]) {
  return new Battle(a,b,seed,record,changes).run()
}

// Reuse opening effects for drag previews. Random temporary equipment is an
// estimate. Never consume match randomness or change a unit's deployed slot.
export function openingReach(player,enemy,unit,index) {
  const board=player.board.slice(),bench=player.bench.slice()
  const from=board.indexOf(unit),seat=bench.indexOf(unit)
  if(from>=0)board[from]=board[index]
  else if(seat>=0)bench[seat]=board[index]
  board[index]=unit
  const battle=new Battle({...player,board,bench},enemy,1,false)
  const hero=HEROES[unit.id]
  return battle.teams[0].find(u=>!u.summon&&u.uid===unit.uid)?.reach
    ??(index>=14?hero.back?.range:null)??hero.range
}
