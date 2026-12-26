import { HEROES, ITEMS, AUGMENTS, MUTATIONS, synergies, starHp, starPower } from './content.js'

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
const gap = (a, b) => distance[a.pos][b.pos]
const health = u => u.hp / u.maxHp
const living = u => u.hp > 0
const lowFirst = (a,b) => health(a) - health(b)
const byDist = point => (a,b) => gap(a,point) - gap(b,point)
const atk = u => u.ad * (1 + u.bonusAd / 100)
const gainMana = (u,n) => { u.mana = Math.min(u.maxMana, u.mana + n) }
const ticksPerSec = 5
const maxTicks = 36 * ticksPerSec

// A beam is a ray through the target's centre, with half-cell tolerance.
function inBeam(a, b, target) {
  const [x,,z] = cells[a.pos]
  const offset = u => {
    const [q,,r] = cells[u.pos]
    return [q - x + (r-z)/2, (r-z) * Math.sqrt(3)/2]
  }
  const [vx,vy] = offset(b)
  const [tx,ty] = offset(target)
  return vx*tx+vy*ty > 0 && Math.abs(vx*ty-vy*tx) <= Math.hypot(vx,vy)*0.51
}

function buildUnit(raw, key, side, index, player, levels) {
  const {uid, id, star=1, items=[], mutation=null} = raw
  const hero = HEROES[id]
  const power = player.power ?? 1
  const pos = side === 0 ? 28 + index : 27 - index
  const perks = items.map(id => ITEMS[id]).concat((player.augments || []).map(i => AUGMENTS[i]))
  if (mutation != null) perks.push(MUTATIONS[mutation])
  const flags = new Set()
  const u = {
    key, uid, id, star, items:[...items], mutation, side, pos, hero,
    hp:hero.hp * starHp(star), ad:hero.ad * starPower(star), armor:hero.armor,
    maxMana:hero.mana, start:0, reach:hero.range, speed:0, ap:0, crit:25, critDmg:150,
    vamp:0, amp:0, reduction:0, bonusAd:0, bonusHp:0, manaHit:10, regen:0,
    shield:0, attacks:0, next:0, stun:0, slow:0, slowUntil:0, shred:0, shredUntil:0,
    wounds:0, burns:new Map(), half:false, reborn:false, power:power * starPower(star),
    has:flag => flags.has(flag),
    // Team buffs do not require the receiving unit to possess the trait.
    team:(i, a,b,c) => [0,a,b,c][levels[i] || 0],
    own:(i, ...args) => hero.traits.includes(i) ? u.team(i,...args) : 0
  }
  for (const effect of perks) {
    if (effect.passive) flags.add(effect.passive)
    for (const [key, value] of Object.entries(effect.stats || {})) u[key] += value
  }
  if (u.has('front') && index < 14) { u.hp += 300; u.armor += 18 }
  if (u.has('rear') && index >= 14) { u.speed += 20; u.bonusAd += 12 }
  if (u.has('armed')) { u.hp += items.length*80; u.amp += items.length*6 }
  if (u.has('unarmed') && !items.length) { u.speed += 35; u.armor += 25 }

  u.regen += u.own(2,3,6,11)
  u.speed += u.own(8,9,16,28) * Math.max(1,items.length)
  u.armor += u.own(8,8,16,24) * Math.max(1,items.length)
  u.armor += u.team(10,8,18,32) + u.own(10,16,36,64)
  u.bonusAd += u.own(11,15,32,55) + u.team(18,8,16,30)
  u.vamp += u.own(11,10,20,30)
  u.bonusHp += u.own(12,20,40,70) + u.team(18,8,16,30)
  u.speed += u.own(13,25,50,90)
  u.ap += u.own(14,30,65,110)
  u.manaHit += u.team(16,2,4,7)
  u.crit += u.own(17,20,40,60)
  u.critDmg += u.own(17,15,35,65)
  if (u.own(17,1,1,1)) flags.add('spellCrit')
  u.armor += u.own(20,15,30,50)
  u.start += u.own(20,15,30,50)
  u.maxHp = u.hp = Math.max(1,Math.round(power * u.hp * (1 + u.bonusHp/100)))
  u.ad *= power
  u.mana = Math.min(u.maxMana, u.start)
  u.shield = Math.round(u.hp * u.own(3,.18,.35,.60))
  return u
}

class Battle {
  constructor(a, b, seed, record) {
    this.seed = (Number(seed) >>> 0) || 0x61766e
    this.record = record
    this.frames = []
    this.events = []
    this.units = []
    this.tick = 0
    this.overtime = 0
    this.stats = []
    this.occupied = Array(56).fill(null)
    for (const [side, player] of [a,b].entries()) {
      const levels = Object.fromEntries(synergies(player).map(t => [t.id,t.level]))
      player.board.forEach((raw, index) => {
        if (!raw) return
        const u = buildUnit(raw, this.units.length, side, index, player, levels)
        this.units.push(u)
        this.occupied[u.pos] = u
        this.stats.push({
          key:u.key, uid:u.uid, id:u.id, star:u.star, items:u.items, mutation:u.mutation, side,
          damage:0, taken:0, healing:0, casts:0, kills:0
        })
      })
    }
    this.teams = [0,1].map(side => this.units.filter(u => u.side === side))
    this.survivors = this.teams.map(side => side.length)
    for (const u of this.units) {
      const nearby = this.allies(u).filter(v => gap(u,v) === 1)
      if (u.has('aura')) for (const ally of [u, ...nearby]) ally.shield += 220
      if (u.has('solo') && !nearby.length) { u.amp += 25; u.reduction += 15 }
      if (u.has('formation')) { u.armor += nearby.length*8; u.speed += nearby.length*5 }
    }
    this.frame()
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

  allies(u) { return this.teams[u.side].filter(living) }
  enemies(u) { return this.teams[1-u.side].filter(living) }
  last(u) { return u.has('last') && this.survivors[u.side] === 1 }

  event(type, a, b, amount=0, crit=false, magic=false) {
    if (this.record) this.events.push({type,from:a.key,to:b.key,amount,crit,magic})
  }

  frame() {
    if (!this.record) return
    const units = this.units.map(u => ({
      key:u.key, side:u.side, uid:u.uid, id:u.id, star:u.star, items:u.items, mutation:u.mutation,
      pos:u.pos, hp:u.hp, maxHp:u.maxHp, shield:u.shield,
      mana:Math.floor(u.mana), maxMana:u.maxMana, stun:u.stun > this.tick,
      burn:living(u) && u.burns.size > 0, slow:living(u) && u.slowUntil > this.tick,
      shred:living(u) && u.shredUntil > this.tick
    }))
    this.frames.push({t:this.tick / ticksPerSec, units, events:this.events})
    this.events = []
  }

  shield(a,b,value) {
    if (!living(b)) return
    const n = Math.max(0,Math.round(value / (1+this.overtime)))
    b.shield += n
    if (n) this.event('shield',a,b,n)
  }

  heal(a,b,value) {
    if (!living(b) || !value) return
    const raw = Math.round(value / (1+this.overtime))
    const n = Math.min(b.maxHp-b.hp,raw)
    if (n > 0) {
      b.hp += n
      this.stats[a.key].healing += n
      this.event('heal',a,b,n)
    }
    if (b.has('overflow') && raw > n) {
      const bonus = Math.max(0, Math.min(raw-n, Math.floor(b.maxHp*.3)-b.shield))
      b.shield += bonus
      if (bonus) this.event('shield',a,b,bonus)
    }
  }

  burn(a,b,amount,kind) {
    const key = a.key + kind
    const previous = b.burns.get(key)
    b.burns.set(key, {
      source:a, amount,
      next:previous?.next ?? this.tick+ticksPerSec, end:this.tick+4*ticksPerSec
    })
  }

  shred(b, amount) {
    if (this.tick >= b.shredUntil || b.shred <= amount) {
      b.shred = amount
      b.shredUntil = this.tick + 6*ticksPerSec
    }
  }

  remove(a,b) {
    b.hp = b.shield = 0
    b.stun = 0
    this.occupied[b.pos] = null
    this.survivors[b.side]--
    this.stats[a.key].kills++
    this.event('death',a,b)
    if (living(a)) {
      gainMana(a, a.own(4,15,25,40))
      if (a.has('hunt')) { this.heal(a,a,a.maxHp*.2); a.speed += 20 }
    }
    for (const ally of this.allies(b)) {
      if (ally.has('sorrow')) { ally.speed += 8; ally.ap += 8 }
    }
  }

  // All damage travels through one pipeline, including shield absorption, fatal
  // triggers, assists from ongoing burns, and combat telemetry.
  damage(a,b,raw,magic=false,kind='extra') {
    if (!living(b) || !raw) return 0
    const basic = kind === 'attack'
    const canCrit = basic || (kind === 'spell' && a.has('spellCrit'))
    const crit = canCrit && this.random()*100 < a.crit && !b.has('resist')
    let amp = a.amp
    if (health(b)<.5) amp += a.own(4,20,40,75)
    if (b.maxHp > 1400 && a.has('giant')) amp += 35
    if (health(a)<.5 && a.has('rage')) amp += 30
    if (a.has('comeback')) amp += Math.floor((1-health(a))*10)*4
    if (this.last(a)) amp += 30
    const armor = b.armor * (this.tick < b.shredUntil ? 1-b.shred/100 : 1)
    const amount = Math.min(b.hp+b.shield, Math.max(1, Math.round(
      raw * (crit ? a.critDmg/100 : 1) * (1+amp/100) * (1+this.overtime)
      * (100-Math.min(80,b.reduction)) / (100+armor)
    )))
    const blocked = Math.min(b.shield,amount)
    b.shield -= blocked
    b.hp -= amount-blocked
    this.stats[a.key].damage += amount
    this.stats[b.key].taken += amount
    this.event('hit',a,b,amount,crit,magic)
    if (!b.hp && b.has('revive') && !b.reborn) {
      b.reborn = true
      b.hp = Math.max(1, Math.round(.25*b.maxHp))
      this.stats[b.key].healing += b.hp
      this.event('heal',b,b,b.hp)
    }
    if (living(b)) {
      // Focused frontliners charge faster, with a cap on any single hit.
      gainMana(b, Math.min(11, amount/50 + 16*amount/b.maxHp))
      if (b.has('focus') && ++b.wounds <= 8) { b.speed += 6; b.armor += 4 }
      if (!b.half && health(b) <= .5) {
        b.half = true
        const rebirth = b.own(1,15,25,40)
        b.speed += rebirth
        this.heal(b,b,b.maxHp * rebirth/100)
        if (b.has('veil')) this.shield(b,b,b.maxHp*.25)
        if (b.has('bastion')) { this.shield(b,b,400); b.armor += 30 }
      }
      if (a.has('rend')) this.shred(b,30)
      if (a.own(5,1,1,1) && !b.has('cleanse') && (basic || kind === 'spell')) {
        b.slow = a.own(5,10,20,35)
        b.slowUntil = this.tick+3*ticksPerSec
      }
    } else this.remove(a,b)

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
    this.event('attack',a,b)
    gainMana(a,a.manaHit)
    this.damage(a,b,atk(a),false,'attack')
    if (!living(a)) return
    if (a.has('mend')) this.heal(a,a,25)
    if (a.has('wind') && a.attacks <= 12) a.speed += 5
    if (a.has('burn') && living(b)) this.burn(a,b,b.maxHp*.015,'attack')
    if (a.has('spark')) this.damage(a,b,(100+a.ap)*.45,true)
    if (a.has('splash')) {
      for (const target of this.enemies(a)) if (gap(target,b) === 1) this.damage(a,target,atk(a)*.4)
    }
    if (!(a.attacks % 3)) {
      this.damage(a,b,atk(a) * a.own(0,.5,1,1.8),true)
      if (a.has('echo')) this.damage(a,b,atk(a)*.9)
      const shell = a.own(19,.6,1.1,1.8)
      if (shell) {
        for (const target of this.enemies(a)) if (gap(target,b) <= 1) this.damage(a,target,atk(a)*shell)
      }
    }
    const links = a.own(7,1,2,3)
    if (links && !(a.attacks % 4)) {
      const others = this.enemies(a).filter(v=>v!==b).sort(byDist(b)).slice(0,links)
      for (const target of [b, ...others]) this.damage(a,target,a.own(7,75,130,210),true)
    }
  }

  targets(a,b,s) {
    const enemies = this.enemies(a)
    const far = () => enemies.sort(byDist(a)).at(-1)
    switch (s.target) {
      case 'chain': return enemies.sort(byDist(b)).slice(0,s.count)
      case 'ring': return enemies.filter(e => gap(b,e) <= 1).sort(byDist(b))
      case 'wave': return enemies.filter(e => gap(b,e) <= 2).sort(byDist(b))
      case 'self': return enemies.filter(e => gap(a,e) <= 1)
      case 'nova': return enemies.filter(e => gap(a,e) <= 2)
      case 'rain': {
        const center = far()
        return enemies.filter(e => gap(center,e)<=1).sort(byDist(center))
      }
      case 'leap': {
        const target = far()
        const dest = neighbors[a.side][target.pos].filter(i => !this.occupied[i])
          .sort((i,j) => distance[i][a.pos]-distance[j][a.pos])[0]
        if (dest != null && gap(a,target) > 1) this.move(a,dest)
        return [target]
      }
      case 'far': return [far()]
      case 'weak': return [enemies.sort(lowFirst)[0]]
      case 'rich': return [enemies.sort((a,b) => b.hp-a.hp)[0]]
      case 'all': return enemies
      case 'beam': return enemies.filter(e => inBeam(a,b,e))
      case 'volley': return this.shuffle(enemies).slice(0,s.count)
      default: return [b]
    }
  }

  cast(a,b) {
    const s = a.hero.spell
    const targets = this.targets(a,b,s)
    const score = this.stats[a.key]
    const oldKills = score.kills
    score.casts++
    a.mana = 0
    this.event('cast',a,targets[0] || b,0,false,!s.physical)
    const magic = a.power * (1+a.ap/100)
    const damage = s.damage * (s.physical ? atk(a)/a.hero.ad : magic)
    let total = 0
    for (const target of targets) {
      const raw = damage * (s.execute && health(target)<.5 ? 2 : 1)
      total += this.damage(a,target,raw,!s.physical,'spell')
      if (!living(target)) continue
      if (s.stun && !target.has('cleanse')) {
        target.stun = Math.max(target.stun,this.tick + Math.round(s.stun*ticksPerSec))
        this.event('stun',a,target,s.stun)
      }
      if (s.shred) this.shred(target,s.shred)
      if (s.drain) {
        const amount = Math.min(target.mana,s.drain)
        target.mana -= amount
        gainMana(a,amount)
      }
      if (s.burn) this.burn(a,target,s.burn*magic,'spell')
    }
    if (s.refund && score.kills > oldKills) gainMana(a,s.refund)
    if (s.vamp) this.heal(a,a,total*s.vamp/100)
    if (s.ward) this.shield(a,a,s.ward*magic)
    if (s.cure) this.heal(a,a,s.cure*magic)
    if (s.haste) a.speed += s.haste
    if (s.fury) a.bonusAd += s.fury
    if (s.guard) a.armor += s.guard
    if (s.heal || s.protect || s.hymn) {
      for (const ally of this.allies(a).sort(lowFirst).slice(0,s.aid || 1)) {
        if (s.heal) this.heal(a,ally,s.heal*magic)
        if (s.protect) this.shield(a,ally,s.protect*magic)
        if (s.hymn) ally.speed += s.hymn
      }
    }
    const tide = a.own(2,40,110,220)
    if (tide) this.shield(a,a,tide)
    const rescue = a.own(15,.08,.15,.25)
    if (rescue) {
      const ally = this.allies(a).sort(lowFirst)[0]
      this.heal(a,ally,ally.maxHp*rescue)
    }
    if (a.has('flame')) {
      for (const enemy of this.enemies(a)) if (gap(a,enemy) === 1) this.burn(a,enemy,enemy.maxHp*.02,'flame')
    }
    if (a.has('return')) gainMana(a,18)
    if (a.has('nectar')) this.heal(a,a,160)
  }

  move(a,pos) {
    this.occupied[a.pos] = null
    a.pos = pos
    this.occupied[pos] = a
    this.event('move',a,a)
  }

  // Find the shortest open path to an attack cell. Merely taking a step toward
  // the closest enemy would leave melee units walking into a blocked corner.
  advance(a, enemies, reach) {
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
    for (const [key, burn] of a.burns) {
      if (burn.next <= this.tick) {
        this.damage(burn.source,a,burn.amount,true)
        burn.next += ticksPerSec
        if (!living(a)) return
      }
      if (burn.end <= this.tick) a.burns.delete(key)
    }
    if (this.tick % ticksPerSec !== 0) return
    const seconds = this.tick / ticksPerSec
    gainMana(a,a.regen)
    if (seconds%2 === 0) {
      const regen = (a.maxHp-a.hp)*a.own(6,.04,.07,.12) + a.own(6,18,35,60)
      this.heal(a,a,regen + (a.has('recover') ? a.maxHp*.05 : 0))
    }
    if (seconds%5 === 0 && seconds <= 25) {
      a.bonusAd += a.team(9,3,6,10)
      a.ap += a.team(9,3,6,10)
    }
    if (seconds%4 === 0 && seconds <= 20 && a.has('growth')) a.ap += 15
  }

  act(a) {
    if (this.tick < a.stun || a.next > this.tick) return
    const enemies = this.enemies(a).sort(byDist(a))
    const b = enemies[0]
    if (!b) return
    // Range equipment should never cause a point-blank spell to cast into air.
    const ready = a.mana >= a.maxMana
    const radius = a.hero.spell.target === 'self' ? 1 : a.hero.spell.target === 'nova' ? 2 : a.reach
    const reach = ready ? Math.min(a.reach,radius) : a.reach
    if (gap(a,b) > reach && this.advance(a,enemies,reach)) {
      a.next = this.tick + 2
    } else if (gap(a,b) > a.reach) {
      a.next = this.tick + 1
    } else if (ready && gap(a,b) <= reach) {
      this.cast(a,b)
      a.next = this.tick + 2
    } else {
      this.attack(a,b)
      const slow = this.tick < a.slowUntil ? a.slow : 0
      const speed = Math.max(.2, a.hero.as * (1 + (a.speed + (this.last(a)?50:0))/100) * (1-slow/100))
      // Preserve fractional cooldowns so small attack speed changes matter.
      a.next = Math.max(this.tick-0.999,a.next) + Math.max(1.5,ticksPerSec/speed)
    }
  }

  run() {
    const order = [...this.units]
    while (this.survivors.every(Boolean) && this.tick < maxTicks) {
      this.tick++
      // After 24 seconds, steadily amplify damage while suppressing healing and shields.
      this.overtime = Math.max(0,this.tick/ticksPerSec-24)*.45
      this.shuffle(order)
      for (const u of order) if (living(u)) this.periodic(u)
      for (const u of order) if (living(u) && this.survivors[1-u.side]) this.act(u)
      this.frame()
    }
    const [a,b] = this.survivors
    const winner = a && !b ? 0 : b && !a ? 1 : -1
    return {winner, survivors:this.survivors, duration:this.tick/ticksPerSec,
      frames:this.frames, stats:this.stats}
  }
}

// For bot pairings record=false avoids creating hundreds of unused frame snapshots.
export function fight(a,b,seed=1,record=true) {
  return new Battle(a,b,seed,record).run()
}
