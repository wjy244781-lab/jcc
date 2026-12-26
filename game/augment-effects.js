import {HEROES,ITEMS,starHp,starPower} from './content.js'

const living=u=>u.hp>0
const is=(u,id)=>u.hero.traits.includes(id)||u.items.some(i=>ITEMS[i].emblem===id)
const duo=(u,v)=>u.hero.traits.some(t=>is(v,t))
const power=(u,n)=>{u.ap+=n;u.bonusAd+=n}
const defense=(u,n)=>{u.armor+=n;u.resist+=n}
const life=(u,n)=>{const gain=Math.round(n);u.maxHp+=gain;u.hp+=gain}
const closest=(B,u,units)=>units.filter(v=>v!==u).sort((a,b)=>B.gap(u,a)-B.gap(u,b))[0]
const shift=(u,to)=>{
  u.ad*=starPower(to)/starPower(u.star)
  life(u,(u.back?u.hero.back.hp:u.hero.hp)*(starHp(to)-starHp(u.star)))
  u.star=to
}
const bump=(o,k,v=1)=>{o[k]=(o[k]||0)+v}
const role=u=>u.reach===1?'hp':is(u,21)||is(u,22)||is(u,23)?'ap':'ad'

// Read-only lineup and persistent rune state, separate per-fight counters and rewards.
export class AugmentRules {
  constructor(B,players){
    this.B=B
    this.players=players
    this.runes=players.map(p=>new Set((p.augments??[]).map(id=>id+1)))
    this.out=B.season.map(s=>s.augment??={})
    this.active=this.runes.some(row=>row.size)
  }
  start(){
    if(!this.active)return
    const B=this.B
    for(const [side,p] of this.players.entries()){
      const records=p.season?.runes||{}, perks=this.runes[side], out=this.out[side]
      const team=B.teams[side].filter(u=>!u.summon&&living(u))
      const tier=p.season?.stage||Math.min(7,Math.floor(((p.season?.round||1)+8)/6))
      const friends=u=>team.filter(v=>v!==u&&B.gap(u,v)===1)
      const count=key=>new Set(team.filter(u=>u.hero.cost===key).map(u=>u.id)).size
      const items=new Set(team.flatMap(u=>u.items)).size
      const bronze=Object.values(p.levels||{}).filter(n=>n===1).length
      for(const n of perks){
        const s=records[n]||{},age=s.age||0
        if(n===153&&team.length>1){
          let pair,span=-1
          for(const u of team)for(const v of team)if(u!==v&&B.gap(u,v)>span){span=B.gap(u,v);pair=[u,v]}
          const [a,b]=pair
          for(const k of ['ad','armor','resist','ap']){
            const x=k==='ad'?B.atk(a):a[k]+(k==='ap'?100:0), y=k==='ad'?B.atk(b):b[k]+(k==='ap'?100:0)
            a[k]+=y*.22;b[k]+=x*.22
          }
        }
        if(n===169){
          const lead=team.find(u=>u.index===17)
          if(lead)B.summon(lead,{clone:true,hp:(lead.back?lead.hero.back.hp:lead.hero.hp)*starHp(lead.star)*.8,maxMana:lead.maxMana*1.1})
        }
        if(n===187||n===281){
          const target=B.shuffle(team.filter(u=>u.hero.cost===1))[0]
          if(target){shift(target,n===281?4:3);power(target,n===281?5:45)}
        }
        if(n===208||n===301)for(const u of B.shuffle(team.filter(u=>u.hero.cost===3)).slice(0,3)){
          life(u,n===208?250:330);u.speed+=n===208?23:33
        }
        if(n===273)for(const u of B.shuffle(team.filter(u=>u.index>=14)).slice(0,4)){u.bonusAd+=40;u.ap+=50}
        if(n===282){
          const lead=team.find(u=>u.index===3)
          if(lead)for(const v of team.filter(u=>u.index<7&&u!==lead)){
            const set=['hero','id','hp','maxHp','mana','maxMana','reach','as','star','armor','resist','ad','ap','bonusAd','speed']
            for(const k of set)v[k]=lead[k]
            v.mirror=true
          }
        }
        if(n===97){
          const sion=B.teams[side].find(u=>u.name==='赛恩')
          if(sion){life(sion,15*(s.stacks||0));sion.bonusAd+=3*(s.stacks||0)}
        }
        if(n===163||n===270)this.flame(side,n)
        for(const u of team){
          const rear=u.index>=14
          const cost=u.hero.cost
          const other=friends(u)
          switch(n){
            case 27:u.speed+=6+age*.5;break
            case 32:case 159:life(u,u.maxHp*count(1)*(n===32?.02:.03));u.amp+=count(1)*(n===32?1.5:2);break
            case 33:if(team.filter(v=>v.index>=14).length>=4)u.speed+=12;break
            case 36:case 165:case 272:
              if(other.length===1){life(u,n===36?100:n===165?175:330);u.buddy=other[0];u.buddyRatio=n===36?.10:n===165?.15:.18}break
            case 46:if(u.index===3){u.amp+=15;life(u,u.maxHp*.15)}break
            case 48:case 176:if(rear){u.hp*=.9;u.amp+=n===48?15:25}break
            case 50:case 182:
              life(u,n===50?10+2*items:20+5*items)
              u.ad+=items*(n===50?1:1.5);u.ap+=items*(n===50?1:1.5);break
            case 52:defense(u,2.5*team.filter(v=>v.index<14).length);break
            case 53:case 184:if(rear)u.manaHit+=n===53?2:4;break
            case 54:case 185:if(other.some(v=>v.hero.cost>cost)){life(u,n===54?120:220);u.speed+=n===54?12:18}break
            case 56:case 57:u.speed++;break
            case 62:case 203:u.amp+=(n===62?5:7)+team.filter(v=>v.star>=3).length*(n===62?2:4);break
            case 68:case 213:u.vamp+=n===68?10:15;break
            case 72:if(cost===4||cost===5){const total=team.filter(v=>v.hero.cost<=2).length;life(u,total*65);u.speed+=total*7}break
            case 80:power(u,(s.count||0)*1.5);if(s.top)life(u,u.maxHp*.10);break
            case 105:if(is(u,1))u.bonusAd+=10;break
            case 111:if(is(u,2)){power(u,9);u.lastHex=u.pos}break
            case 113:if(u.hero.back&&team.some(v=>v.id===u.id&&v.back!==u.back)){defense(u,30);power(u,30)}break
            case 114:if(is(u,13)){life(u,50*(s.wins||0));u.bonusAd+=1.5*(s.count||0)}break
            case 117:if(is(u,16))B.buff(u,{speed:85},2.5);break
            case 123:if(is(u,14)){u.armor*=1.05;u.resist*=1.05}break
            case 125:if(is(u,19)){
              const pos=s.spots?.[u.uid]
              if(pos?.[0]===u.index)u.amp+=Math.min(32,8*pos[1])
            }break
            case 144:if(!u.hero.traits.some(t=>p.levels[t])&&!u.items.some(i=>p.levels[ITEMS[i].emblem])){
              const step=Math.min(3,Math.max(0,tier-2));life(u,300+step*100);u.speed+=45+step*10
            }break
            case 154:if(u.items.includes(12))u.speed+=35;break
            case 156:u.speed+=8+age;break
            case 164:case 271:u.amp+=bronze*(n===164?3:3.5);if(n===271)u.reduction+=bronze;break
            case 170:
              life(u,s.hp?.[u.uid]||0)
              if(u.items.some(i=>[44,45].includes(i)||ITEMS[i].parts.some(x=>x>=44))){
                const v=closest(B,u,team)
                if(v){life(v,50);bump(out.pots??={},v.uid)}
              }break
            case 171:u.ap+=10;u.armor+=10;break
            case 172:u.hardShield=100+Math.min(125,Math.max(0,25*(tier-2)));break
            case 173:u.vamp+=12;break
            case 179:u.speed+=8;u.crit+=20;break
            case 181:case 287:life(u,(s.count||0)*(n===181?8:9));break
            case 188:{const fights=p.board[u.index]?.participated||0;life(u,20*fights);power(u,fights*1.5);break}
            case 191:if(cost===4&&team.filter(v=>v.hero.cost===4).length===2){life(u,404);u.speed+=24.4}break
            case 192:case 291:u.crit+=n===192?5:20;u.addFlag('spellCrit');break
            case 198:u.bonusAd+=10;B.mana(u,10);break
            case 263:u.speed+=16+age*2;break
            case 269:life(u,60*u.items.filter(i=>i===5).length);break
            case 274:if(u.items.some(id=>ITEMS[id].category==='冠冕')){u.speed+=25;u.bonusAd+=25;u.ap+=35}break
            case 278:life(u,40*team.flatMap(v=>v.items).filter(i=>ITEMS[i].emblem!=null).length);break
            case 280:life(u,s.hp||0);u.bonusAd+=s.ad||0;u.ap+=s.ap||0;break
            case 298:case 305:u.speed+=u.items.filter(i=>i===(n===298?0:2)).length*(n===298?3:5);break
            case 301:u.speed+=9;break
          }
        }
      }
      if(perks.has(162))for(const u of team){u.bonusAd+=u.crit;u.crit=-1000}
    }
  }
  flame(side,n){
    const team=this.B.teams[side].filter(v=>!v.summon&&v.hp>0&&!v.soul)
    const u=team.sort((a,b)=>b.as*(1+b.speed/100)-a.as*(1+a.speed/100))[0]
    if(u){u.ap+=n===163?20:45;u.speed+=n===163?20:30;u.soul=true}
  }
  tick(){
    if(!this.active)return
    const B=this.B,t=B.tick
    for(const [side,r] of this.runes.entries()){
      const live=B.teams[side].filter(living)
      const out=this.out[side]
      if(r.has(111))for(const u of live)if(u.lastHex!=null&&u.pos!==u.lastHex){
        power(u,3*B.gap(u,{pos:u.lastHex}));u.lastHex=u.pos
      }
      if(t%5)continue
      if(r.has(109)&&(t<=75||!out.family))out.family=live.filter(v=>!v.summon&&is(v,0)).length>=2
      if(t%10===0&&r.has(39))for(const f of B.teams[1-side])if(f.index<14&&living(f))defense(f,-3)
      if(t%15===0){
        if(r.has(163)||r.has(270))this.flame(side,r.has(270)?270:163)
        if(r.has(168))for(const u of live)u.speed+=10
      }
      if(t%20===0)for(const u of live){
        if(r.has(95)&&is(u,12))u.brawl=true
        if(r.has(123)&&is(u,14))u.bash=true
        if(r.has(200))B.heal(u,u,u.maxHp*(.06+.005*Math.floor(Math.max(0,100-(this.players[side].hp??100))/10)))
      }
      if(t%30===0&&r.has(117))for(const u of live)if(is(u,16))B.buff(u,{speed:85},2.5)
      if(t%50===0&&r.has(177))bump(out,'dummyGold',live.filter(u=>u.dummy).length)
      if(r.has(303))for(const u of live)if(u.summon&&(u.name==='虚灵'||u.name==='虚空生物')&&!u.swarm){u.swarm=true;u.speed+=40;u.vamp+=40}
    }
  }
  speed(a){return this.runes[a.side].has(103)&&is(a,23)&&a.shield>0?10:0}
  reduction(b){return this.runes[b.side].has(172)&&b.shield>0?10:0}
  amp(a,b,kind){
    const value=kind==='attack'&&this.runes[a.side].has(190)&&a.attacks%3===0?150:0
    return a.mirror?value*.6-40:value
  }
  hit(a,b,amount,kind,hpLost,crit){
    if(!this.active)return
    const B=this.B,r=this.runes[a.side],e=this.runes[b.side]
    if(b.hp>0&&b.hardShield&&b.hp<b.maxHp*.5){B.shield(b,b,b.hardShield,3);b.hardShield=0}
    if(crit&&(r.has(192)||r.has(291)))b.armorUntil=b.resistUntil=B.tick+15
    if(kind==='attack'&&r.has(190)&&a.attacks%3===0&&living(a)){
      const excess=Math.max(0,amount*.5+a.hp-a.maxHp)
      B.heal(a,a,amount*.5)
      if(excess)B.shield(a,a,Math.min(excess,Math.max(0,300-a.shield)))
    }
    if(e.has(131)&&is(b,15)){
      if(kind==='attack')b.bonusAd+=2
      if(kind==='spell')b.ap+=4
    }
    if(b.hp>0&&b.hp/b.maxHp<.12&&r.has(101)&&is(a,8)&&kind!=='noxus'&&!b.invulnerable){
      defense(a,5);B.damage(a,b,b.hp+b.shield+99999,'true','noxus')
    }
  }
  attack(a,b){
    if(!this.active||!living(b))return
    const B=this.B,r=this.runes[a.side]
    if(r.has(28)){B.burn(a,b,b.maxHp*.01,'scorch',5,'true');b.healingCut=Math.max(b.healingCut,B.tick+25)}
    if(a.brawl){a.brawl=false;B.damage(a,b,Math.max(0,a.maxHp-a.hero.hp*starHp(a.star))*.07)}
    if(a.bash){a.bash=false;B.damage(a,b,(a.armor+a.resist)*.75,true)}
  }
  cast(a,b,cost){
    const r=this.runes[a.side],B=this.B,out=this.out[a.side]
    if(r.has(196)){B.buff(a,{vamp:20},3);a.spellLeech=B.tick+15}
    if(r.has(128)&&is(a,22)){
      bump(out,'void',cost)
      while(out.void>=275&&(out.spawns||0)<5){
        const hp=Math.min(600,400+50*Math.floor((this.players[a.side].season?.round||0)/6))
        B.summon(a,{name:'虚灵',hp,ad:42,as:.8,reach:1,maxMana:0,armor:30,resist:30})
        out.void-=275;bump(out,'spawns')
      }
    }
  }
  heal(a,b,value){
    if(b.spellLeech>this.B.tick&&b.hp+value>b.maxHp&&b.shield<300)this.B.shield(a,b,Math.min(300-b.shield,b.hp+value-b.maxHp))
    return 0
  }
  death(a,b){
    if(!this.active)return
    const B=this.B,out=this.out[b.side],enemy=this.out[1-b.side],r=this.runes[b.side],foe=this.runes[1-b.side]
    const team=B.allies(b)
    out.first??=b.uid
    if(b.dummy)(out.dummies??=[]).push(b.uid)
    if(!b.summon){
      bump(out,'dead');bump(enemy,'kills')
      if(!b.items.length)bump(out,'unarmed')
      enemy.head??=b.id
      if(r.has(280)){
        const k=role(b),n=k==='hp'?7:1
        bump(out.legacy??={},k,n)
        for(const v of team)if(k==='hp')life(v,n);else if(k==='ad')v.bonusAd+=n;else v.ap+=n
      }
      if(r.has(119)&&is(b,4)&&(out.copies||0)<4){
        const star=Math.max(1,b.star-1)
        B.summon(b,{clone:true,star,hp:Math.max(1,b.hero.hp*starHp(star)-400),ad:b.hero.ad*starPower(star)})
        bump(out,'copies')
      }
      if(foe.has(197)&&enemy.kills<=5){
        const v=B.shuffle(B.teams[1-b.side].filter(u=>living(u)&&u.items.length<3))[0]
        if(v){
          const id={hp:38,ad:8,ap:23}[role(v)]
          // Earlier replay snapshots retain the equipment worn before this kill.
          v.items=[...v.items,id]
          const s=ITEMS[id].stats
          life(v,s.hp||0);v.bonusAd+=s.bonusAd||0;v.ap+=s.ap||0
        }
      }
    }
    if(r.has(71)){
      const v=closest(B,b,team)
      if(v){B.shield(v,v,v.maxHp*.20);v.speed+=10}
    }
    for(const u of team){
      if(u.buddy===b)B.shield(u,u,u.maxHp*u.buddyRatio,10)
      if((r.has(38)||r.has(167))&&duo(b,u)){const k=r.has(167)?6:3;power(u,k);defense(u,k)}
      if(out.first===b.uid&&r.has(189)){u.armor+=25+b.armor*.1;u.resist+=25+b.resist*.1}
    }
    if(!a||a.side===b.side)return
    if(foe.has(87)&&is(a,18)&&B.random()<.15+a.crit/200)bump(enemy,'ambush',B.random()<a.crit/100?2:1)
    if(foe.has(97)&&([...b.attackers].some(k=>B.units[k]&&is(B.units[k],7))||is(a,7)))bump(enemy,'rose')
    if(foe.has(103)&&is(a,23))for(const u of B.allies(a))if(is(u,23))B.shield(a,u,100,3)
  }
}
