import { chapters } from './handbook.js'
import { champions as HEROES } from './season-data.js'
import { seasonItems } from './season-items.js'
const ITEMS=seasonItems.map((item,id)=>({...item,id}))

// resource/jincc.txt 第 06 章。编号从 1 起，存档中存它减 1 的值。
const records=[]
let category
for(const line of chapters[5].lines){
  if (line.startsWith('三、'))break
  if (line.startsWith('【'))category=line.slice(1,-1)
  const row=line.match(/^(\d{2})　([^　]+)　(.+)$/)
  if(row)records[Number(row[1])-1]=[row[2],row[3],category]
}

const base = {
  2:{armor:99},3:{bonusAd:20},4:{bonusAd:30},5:{bonusAd:20},6:{reach:1},7:{bonusAd:15},
  12:{speed:15},13:{speed:20},14:{speed:8},15:{speed:50},17:{crit:40},21:{resist:100},
  22:{ap:30},23:{ap:30},24:{ap:15},32:{armor:40,resist:40},33:{bonusHp:12},
  34:{hp:1000},35:{armor:225,resist:225},38:{hp:700,armor:25,resist:25},
  39:{armor:60,resist:60},44:{vamp:20},50:{bonusAd:25,ap:25},51:{amp:15},
  58:{hp:300,amp:15},61:{amp:25},64:{bonusAd:60,ap:60}
}
export const mutationData = records.map(([name,desc,category],i)=>({
  name,desc,category,stats:base[i+1]||{}
}))

// The player's board and permanent progression are only changed at choice
// time or settlement. Replaying a battle must never duplicate a reward.
function emblemFor(u){
  return ITEMS.find(i=>i.emblem!=null && HEROES[u.id].traits.includes(i.emblem))
}
export function canMutate(u,id){
  if (!u || u.mutation!=null || !Number.isInteger(id) || !mutationData[id])return false
  if (id===59) return !!emblemFor(u)
  if (id===64) return HEROES[u.id].cost===1 && u.star===3
  return true
}
export function applyMutation(p,u,id){
  if(!canMutate(u,id))return false
  const pos=p.board.indexOf(u)
  if(id===63 && (p.season.away || pos<0))return false
  u.mutation=id
  if(id===50)p.gold+=5
  if(id===57)u.snacks=0
  if(id===58){
    const h=HEROES[u.id],rear=h.back && pos>=14
    const front=(rear?h.back:h).range<=1
    const caster=h.traits.some(i=>[21,22,23].includes(i))
    const picks=ITEMS.filter(i=>i.category==='普通成装')
    const score=({stats:s})=>front
      ? (s.hp||0)/10+(s.armor||0)+(s.resist||0)+(s.bonusHp||0)
      : caster ? (s.ap||0)+(s.start||0)+(s.manaHit||0)*5
      : (s.bonusAd||0)+(s.speed||0)+(s.crit||0)
    p.items.push(...picks.sort((a,b)=>score(b)-score(a)).slice(0,2).map(i=>i.id))
  }
  if(id===59)p.items.push(emblemFor(u).id)
  if(id===63){
    p.season.away=u
    u.home=pos
    u.countdown=3
    p.board[pos]=null
  }
  if(id===64)u.countdown=4
  return true
}
export function useSnack(p,u){
  if(u?.mutation!==57 || !(u.snacks>0) || p.hp<=3)return false
  p.hp-=3
  u.snacks--
  u.eaten=(u.eaten||0)+1
  return true
}
export function settleMutation(p,delta={},isPve=false){
  const away=p.season.away
  if(away && --away.countdown<=0){
    const place=p.board[away.home]?p.board.indexOf(null):away.home
    const seat=p.bench.indexOf(null)
    if (place>=0 && p.board.filter(Boolean).length<(p.capacity??p.level??28)) p.board[place]=away
    else if (seat>=0) p.bench[seat]=away
    else away.countdown=0
    if (p.board.includes(away) || p.bench.includes(away)){
      delete p.season.away
      delete away.home
      delete away.countdown
    }
  }
  for(const u of p.board.concat(p.bench)){
    if(u?.mutation==null)continue
    const gain=delta?.mutationGrowth?.[u.uid]
    if(gain)u.mutationGrowth=(u.mutationGrowth||0)+gain
    if(u.mutation===57)u.snacks=(u.snacks||0)+1
    if(u.mutation===64 && u.countdown>0 && --u.countdown===0 && u.star===3){
      u.star=4
      u.copies=9
    }
  }
  return !isPve && delta?.brain!=null?[delta.brain]:[]
}

const living=u=>u?.hp>0
const ratio=u=>u.hp/u.maxHp
const health=(u,n)=>{
  const inc=Math.round(n)
  u.hp+=inc
  u.maxHp+=inc
}
const allies=(B,u)=>B.allies(u).filter(v=>v!==u)
const nearest=(B,u,list)=>list.sort((a,b)=>B.gap(a,u)-B.gap(b,u))[0]
const target=(B,u)=>living(u.target)?u.target:nearest(B,u,B.enemies(u))
const teamStars=(B,u,triple)=>B.allies(u).reduce((n,v)=>n+(v.summon?0:v.star===3?triple:v.star),0)
const ring=(B,u)=>{
  const team=allies(B,u).sort((a,b)=>a.hp-b.hp).slice(0,2)
  for(const v of [u,...team])B.shield(u,v,v.maxHp*.12,4)
}
const ignite=(B,a,b,sec)=>B.burn(a,b,b.maxHp*.01,'scorch',sec,'true')

// Keep conditional bonuses reversible when a temporary spell or item buff
// expires. Store the unmodified base separately to avoid compounding it.
function amplify(u,key,scale,origin=0){
  let raw=u[key]-origin
  Object.defineProperty(u,key,{
    configurable:true, enumerable:true,
    get:()=>origin+raw*scale,
    set:n=>{raw+=n-(origin+raw*scale)}
  })
}
function updateThreshold(u,key,on,stats){
  if (!!u[key]===on)return
  u[key]=on
  for(const [stat,v] of Object.entries(stats))u[stat]+=on?v:-v
}

export class MutationRules {
  constructor(B,players){
    this.B=B
    this.players=players
    this.units=B.units.filter(u=>!u.summon && u.mutation!=null)
  }

  start(){
    const B=this.B
    for(const u of this.units){
      if(!living(u))continue
      const p=this.players[u.side],raw=p.board[u.index]
      switch(u.mutation+1){
        case 1: amplify(u,'bonusAd',1.55);break
        case 2:u.bonusAd+=u.armor*.3;break
        case 3:u.growth=raw.mutationGrowth||0;u.bonusAd+=Math.floor(u.growth/10000)*5;break
        case 6:u.stationary=B.tick;break
        case 11:u.knifeHits=new Map();break
        case 12:u.speed+=raw.mutationGrowth||0;break
        case 14:u.speed+=2*p.board.reduce((n,a)=>n+(a?.items||[]).filter(i=>ITEMS[i]?.category==='基础装备').length,0);break
        case 20:amplify(u,'ap',1.4);break
        case 21:u.ap+=u.resist*.5;break
        case 22:u.growth=raw.mutationGrowth||0;u.ap+=Math.floor(u.growth/10000)*5;break
        case 32:updateThreshold(u,'wall',ratio(u)>.5,{armor:80,resist:80});break
        case 33:u.baseGrowth=Math.round(u.maxHp/1.12*.12);break
        case 36:
          amplify(u,'armor',2.1,u.baseArmor)
          amplify(u,'resist',2.1,u.baseResist)
          break
        case 37:u.armor+=(100+u.ap)*.5;u.resist+=(100+u.ap)*.5;break
        case 38:u.rooted=true;u.immune++;break
        case 42:u.reduction+=teamStars(B,u,6);break
        case 43:ring(B,u);break
        case 47:
          u.absentUntil=30
          u.invulnerable=true
          u.next=30
          break
        case 51:u.amp+=Math.min(25,Math.floor((p.gold||0)/2));break
        case 53:u.amp+=5*Math.floor(Math.max(0,(p.maxHp||100)-(p.hp??100))/10);break
        case 54:u.amp+=teamStars(B,u,8);break
        case 55:u.amp+=Object.entries(p.levels).filter(([id,n])=>+id<24 && n).length*5;break
        case 58:
          health(u,(raw.eaten||0)*100)
          u.amp+=(raw.eaten||0)*2
          break
        case 62:{
          const ally=allies(B,u).find(v=>!v.summon && B.gap(u,v)===1)
          if(!ally)break
          health(u,ally.maxHp*.75)
          u.ad+=B.atk(ally)*.75/(1+u.bonusAd/100)
          // Consumption counts neither as a takedown nor as an enemy kill.
          ally.hp=ally.shield=0
          ally.removed=true
          B.occupied[ally.pos]=null
          B.survivors[u.side]--
          break
        }
        case 63:for(const v of allies(B,u))if(B.gap(u,v)===1){
          v.ad+=B.atk(u)*.12/(1+v.bonusAd/100)
          v.ap+=(100+u.ap)*.12
          health(v,u.maxHp*.12)
          v.armor+=u.armor*.12
          v.resist+=u.resist*.12
        }break
      }
    }
  }

  tick(){
    const B=this.B,t=B.tick
    for(const u of this.units){
      if(!living(u))continue
      const kind=u.mutation+1
      if(kind===32)updateThreshold(u,'wall',ratio(u)>.5,{armor:80,resist:80})
      if(kind===44)updateThreshold(u,'leech',ratio(u)<.75,{vamp:30})
      if(kind===50)updateThreshold(u,'rageBoost',ratio(u)<.85,{bonusAd:50,ap:50})
      if(kind===9){
        // Two untargetable companions use their own attack clock.
        if(t>=(u.wolfNext??1)){
          u.wolfNext=(u.wolfNext??1)+5/.9
          for(let i=0;i<2;i++)B.damage(u,target(B,u),B.atk(u)*.75,false,'companion')
        }
      }
      if(kind===6 && t-u.stationary>=5){u.bonusAd+=9;u.stationary=t}
      if(kind===45 && u.lastChance && t-u.lastChance>=5){
        u.lastChance=t
        const n=Math.min(u.hp,Math.ceil(u.maxHp*.125))
        u.hp-=n
        if(u.hp<=0)B.remove(u.lastAttacker,u)
      }
      if(t%5)continue
      const sec=t/5
      switch(kind){
        case 16:if(sec===10){health(u,u.maxHp*.5);u.speed+=60}break
        case 18:if(!(sec%3))u.weakest=B.enemies(u)
          .filter(v=>B.gap(v,u)<=u.reach).sort((a,b)=>ratio(a)-ratio(b))[0]
          break
        case 19:if(!(sec%6)){u.untargetableUntil=t+5;u.ambush=true}break
        case 27:{
          const aim=target(B,u)
          if(aim)for(const v of B.line(u,aim))if(B.gap(v,u)<=3){
            B.damage(u,v,(100+u.ap)*1.75,true,'laser')
            ignite(B,u,v,3)
          }
          break
        }
        case 29:{
          // The six stars travel the orbit once in three seconds. Every
          // enemy at the same distance is swept by two stars per second.
          const aim=target(B,u)
          if(aim)for(const v of B.enemies(u))if(B.gap(v,u)===B.gap(u,aim)){
            B.damage(u,v,80,true,'star')
            B.damage(u,v,80,true,'star')
          }
          break
        }
        case 30:if(!(sec%2))for(const v of B.enemies(u))if(B.gap(v,u)===1){
          B.heal(u,u,B.damage(u,v,(100+u.ap)*2,true,'slime')*1.5)
        }break
        case 33:if(sec<=20 && sec%4===0)health(u,u.baseGrowth);break
        case 35:if(sec<=23){const n=sec===23?5:10;u.armor-=n;u.resist-=n}break
        case 41:for(const v of B.enemies(u))if(B.gap(v,u)<=1+Math.floor(sec/6))
          B.damage(u,v,u.maxHp*.03,true,'stew')
          break
        case 43:if(!(sec%8))ring(B,u);break
        case 47:if(sec===6){
          health(u,u.maxHp*.55)
          u.invulnerable=false
          for(const v of B.enemies(u))B.stun(v,2,u)
        }break
      }
    }
  }
  target(u){
    const B=this.B
    if(u.mutation===17 && living(u.weakest) && B.gap(u,u.weakest)<=u.reach)return u.weakest
    if(u.rooted){
      const v=nearest(B,u,B.enemies(u))
      if(v && B.gap(u,v)>1)B.dash(v,u)
      return v
    }
  }
  attack(a,b){
    const B=this.B
    switch(a.mutation+1){
      case 7:
        if(a.fist){
          a.fist=false
          B.damage(a,b,B.atk(a)*.9,'true','fist')
        }
        break
      case 8:if(a.attacks%2===0)for(let i=0;i<3 && living(b);i++){
        B.damage(a,b,B.atk(a)*.30,false,'companion')
        b.armor-=5
      }break
      case 10:for(const v of B.enemies(a))if(B.gap(v,b)<=1)B.damage(a,v,B.atk(a)*.5,false,'titan');break
      case 11:{
        const n=a.knifeHits.get(b.key)||0
        B.damage(a,b,30+12*n,'true','knife')
        a.knifeHits.set(b.key,n+1)
        break
      }
      case 19:a.ambush=false;break
      case 40:
        if(!(a.heavyUntil>B.tick)){
          B.damage(a,b,a.maxHp*.3,false,'heavy')
          a.heavyUntil=B.tick+8
        }
        break
      case 56:if(a.soulTarget!==b){a.soulTarget=b;B.damage(a,b,b.maxHp*.2,'true','soul')}break
    }
    if(a.mutation===4 && !(a.attacks%3))for(const v of B.allies(a))v.bonusAd+=4
  }
  cast(a,b,cost){
    const B=this.B
    switch(a.mutation+1){
      case 7:a.fist=true;break
      case 13:a.speed+=15;break
      case 15:if(living(b) && B.gap(a,b)<=3)B.dash(b,a,true);break
      case 24:for(const v of B.allies(a))v.ap+=2*Math.floor(cost/20);break
      case 28:
        a.fireMana=(a.fireMana||0)+cost
        while(a.fireMana>=70){
          a.fireMana-=70
          for(const v of B.enemies(a))if(B.gap(v,b)<=2){
            B.damage(a,v,v.maxHp*.06,'true','fireball')
            ignite(B,a,v,5)
          }
        }
        break
      case 48:if(a.casts===1 && living(a)){
        const targets=B.enemies(a)
        const score=v=>targets.filter(t=>B.gap(v,t)<=2).length
        const center=targets.sort((x,y)=>score(y)-score(x))[0]
        if(center)B.dash(a,center)
        for(const v of targets)if(B.gap(v,a)<=2)B.stun(v,1.5,a)
        a.speed+=25
        a.vamp+=15
      }break
    }
  }

  fatal(a,b){
    if(b.mutation!==44 || b.lastChance)return
    b.lastChance=this.B.tick||1
    b.lastAttacker=a
    b.hp=b.maxHp
    b.speed+=33
    b.vamp+=20
    this.B.stats[b.key].healing+=b.hp
    this.B.event('heal',b,b,b.hp)
  }

  hit(a,b,amount,kind,hpLost,crit,magic,mitigated){
    const B=this.B
    if(a.mutation===2 || a.mutation===21){
      const record=B.season[a.side].mutationGrowth??={}
      record[a.uid]=(record[a.uid]||0)+amount
      const before=Math.floor(a.growth/10000)
      a.growth+=amount
      a[a.mutation===2?'bonusAd':'ap']+=5*(Math.floor(a.growth/10000)-before)
    }
    if(b.mutation===38 && mitigated>0 && kind!=='thorn' && kind!=='transfer'){
      for(const v of B.enemies(b))if(B.gap(v,b)===1)B.damage(b,v,mitigated*.2,true,'thorn')
    }
    if(a.mutation===16 && kind==='attack' && crit){
      for(let i=1;i<=3;i++)B.after(i,()=>B.damage(a,b,amount*.40/3,magic,'bleed'))
    }
    if(a.mutation===30 && kind==='spell'){
      b.slowUntil=B.tick+40
      b.slow=20
      b.frost=a
    }
    if(a.mutation===56 && (kind==='attack'||kind==='spell') && living(b) && ratio(b)<=.15){
      B.damage(a,b,(b.hp+b.shield)*100,'true','execute')
    }
  }
  death(a,b){
    const B=this.B
    if(b.frost && b.slowUntil>B.tick){
      const v=nearest(B,b,B.allies(b))
      if(v)B.stun(v,2.5,b.frost)
    }
    if(b.mutation===45)B.summon(b,{name:'迅捷蟹',hp:b.maxHp,armor:b.armor,resist:b.resist,
      as:.7,reach:1,noMana:true,maxMana:0,ad:b.ad})
    for(const u of this.units){
      if(!living(u))continue
      if(u.side===b.side){
        if(u.mutation===3)u.ad+=B.atk(b)*.09/(1+u.bonusAd/100)
        if(u.mutation===22)u.ap+=(100+b.ap)*.08
        if(u.mutation===25)B.mana(u,b.mana*.5)
      }else if(u===a || b.attackers.has(u.key)){
        if(u===a && u.mutation===11){
          const record=B.season[u.side].mutationGrowth??={}
          record[u.uid]=(record[u.uid]||0)+1
          u.speed++
        }
        if(u===a && u.mutation===24)B.mana(u,20)
        if(u.mutation===48){
          const v=nearest(B,u,B.enemies(u))
          if(v){B.dash(u,v);B.stun(v,1.5,u)}
          B.heal(u,u,u.maxHp*.1)
        }
        if(u.mutation===60 && !b.summon)B.season[u.side].brain??=b.id
      }
    }
  }
}
