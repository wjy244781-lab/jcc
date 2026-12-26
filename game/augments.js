import { AUGMENTS,HEROES,ITEMS,synergies,starHp,starPower } from './content.js'

// Reference numbers in chapter 04 are one based. All random draws go through the match RNG.
const pools=Object.fromEntries(['普通成装','神器','光明装备','辅助装备','纹章','基础装备'].map(k=>[k,ITEMS.filter(i=>i.category===k&&(k!=='基础装备'||i.id<8)).map(i=>i.id)]))
const candidates=Array.from({length:7},(_,cost)=>HEROES.filter(h=>h.cost===cost).map(h=>h.id))
const instantGold={11:2,16:2,23:4,31:5,34:7,37:4,41:1,42:4,47:1,51:1,56:8,57:15,59:3,70:9,73:4,77:8,78:18,79:12,83:1,143:4,149:2,160:4,186:2,201:6,202:8,215:15,217:10,258:25,259:4,266:15,267:6,285:26,286:45,287:5,288:60,297:8}
const instantRolls={19:11,61:9,62:2,84:10,203:4}
const components={11:1,12:1,20:1,21:1,45:1,76:2,81:1,82:1,85:3,149:3,155:2,238:2,256:1}
const namedCards={85:[4,31],87:[15,7],90:[22,23],92:[22,23],93:[0,17],95:[9,10],100:[30],101:[1,2],103:[29],105:[9,5],109:[7,12],111:[39,25],113:[37,32],114:[23],117:[17,14],119:[14,3],121:[7,10],123:[27],125:[25],128:[19,6],131:[18]}
const namedGear={
  13:[188,188],14:[41],17:[194],35:[190],69:[25],70:[194,194],147:[188],149:[190],154:[12],160:[188],162:[6],166:[22],
  170:[45],171:[2],179:[6],180:[28],194:[16],198:[0],204:[34],211:[13],219:[192],232:[29],233:[33],234:[15],
  248:[188],252:[6,6],253:[6,6,6],255:[9,17,1,188],261:[109],262:[109],264:[ITEMS[41].radiant],269:[5,5,5,5,5],
  274:[67],279:[155],288:[69],289:[16,29,193],293:[188,188],294:[141],295:[115],298:[0,0,0,0,0],303:[142],305:[2,2,2,2,2]
}
const crests=new Map(AUGMENTS.filter(a=>/之[徽冕]$/.test(a.name)).map(a=>{
  const emblem=ITEMS.find(i=>i.name===a.name.slice(0,-2)+'纹章')
  const card=HEROES.find(h=>a.note.replace(emblem?.name,'').includes(h.name))
  const gear=ITEMS.find(i=>i.category==='普通成装' && (a.note.includes(i.name)||i.id===9&&a.note.includes('巨人杀手')))
  return [a.no,{emblem:emblem?.id,card:card?.id,gear:gear?.id}]
}))
const reward=(p,n)=>{p.gold+=n}
const all=p=>p.board.concat(p.bench).filter(Boolean)
const diverse=(p,cost)=>new Set(p.board.filter(u=>u&&HEROES[u.id].cost===cost).map(u=>u.id)).size
const heal=(p,n)=>{p.hp=Math.min(p.maxHp??100,p.hp+n)}
function replaceCard(g,u,cost,choose) {
  const copies=u.copies??3**(u.star-1)
  const ids=candidates[cost].filter(id=>g.pool[id]>=copies&&id!==u.id)
  if(!ids.length)return
  g.pool[u.id]+=copies
  u.id=choose(ids)
  g.pool[u.id]-=copies
}
function retire(g,p,sell=false) {
  const units=all(p)
  for(const u of units){
    g.pool[u.id]+=u.copies??3**(u.star-1)
    p.items.push(...u.items)
    const cost=HEROES[u.id].cost
    if(sell)p.gold+=3**(u.star-1)*cost-(cost===1?0:[0,0,1,3,9][u.star])
  }
  p.board.fill(null)
  p.bench.fill(null)
  return units
}

export function augmentEvent(g,p,when,tools,data={}){
  if(!p.augments?.length)return
  const {gift,gainXp,component,fullItem,number,random,shuffle,pick}=tools
  const choose=xs=>pick(g,xs)
  const state=(p.season.runes??={})
  const give=(id,star=1)=>{if(id!=null)gift(g,p,id,star)}
  const cards=(cost,n=1,star=1)=>{for(let k=0;k<n;k++)give(choose(candidates[cost]),star)}
  const add=(...ids)=>p.items.push(...ids.filter(i=>i!=null))
  const parts=(n=1)=>{for(let k=0;k<n;k++)p.augments.includes(20)&&!(when==='grant'&&data.id===20)?offer('基础装备'):add(component(g))}
  const offer=(type,count=4,ids=pools[type])=>{
    const options=shuffle(g,[...ids]).slice(0,count).map(id=>({id,name:ITEMS[id].name,desc:ITEMS[id].desc,cost:0}))
    p.season.offers.push({title:type+'锻造器',kind:'loot',options})
  }
  const loot=()=>{const x=random(g); if(x<.08)parts();else if(x<.33)cards(1);else reward(p,1)}
  const treasure=()=>{reward(p,12);cards(5);add(fullItem(g),choose(pools['神器']))}
  const dice=()=>{
    const total=number(g,6)+number(g,6)+number(g,6)+3
    p.gold+=total
    if(total>=9)parts()
    if(total>=13)add(fullItem(g))
    if(total>=16)offer('神器')
    p.season.dice=total
  }
  const dummy=(n,params={})=>{
    const items=shuffle(g,[...pools['纹章']]).slice(0,n)
    if(n===3&&items.every(id=>(ITEMS[id].emblem<12)===(ITEMS[items[0]].emblem<12)))
      items[2]=choose(pools['纹章'].filter(id=>(ITEMS[id].emblem<12)!==(ITEMS[items[0]].emblem<12)))
    const d={uid:g.uid++,name:'训练假人',items,...params}
    ;(p.season.dummies??=[]).push(d)
    return d.uid
  }
  const emblemCard=id=>{
    const pool=HEROES.filter(h=>h.traits.includes(ITEMS[id].emblem)&&h.cost<=Math.min(5,g.tier))
    const best=pool.filter(h=>h.cost===Math.max(...pool.map(h=>h.cost)))
    if(best.length)give(choose(best).id)
  }
  const changedLevel=(n,s)=>{
    while(s.level<p.level){
      const l=++s.level
      if(n===15&&l===9)p.gold+=33
      if(n===18)give(s.card)
      if(n===148&&l>=5&&l<=8)offer('基础装备')
      if(n===250){p.gold++;cards(Math.min(5,Math.max(1,l-4)),1,2)}
      if(n===254){
        if(l===4)offer('基础装备')
        if(l===6)offer('普通成装')
        if(l===7)offer('光明装备',5)
      }
      if(n===259)p.freeRolls+=l+1
      if(n===302){heal(p,2);p.freeRolls+=3}
    }
  }
  const grant=(n,s)=>{
    const crest=crests.get(n)
    if(crest){give(crest.card);add(crest.gear,crest.emblem)}
    for(const id of namedCards[n]??[])give(id)
    add(...(namedGear[n]??[]))
    p.gold+=instantGold[n]||0
    p.freeRolls+=instantRolls[n]||0
    parts(components[n]||0)
    switch(n){
      case 10:case 141:case 146:add(fullItem(g));break
      case 11:cards(5);break
      case 13:for(const u of p.board)if(u&&HEROES[u.id].cost<5)replaceCard(g,u,HEROES[u.id].cost+1,choose);break
      case 18:case 306:s.card=choose(candidates[2]);give(s.card);break
      case 20:case 208:cards(3,2);break
      case 23:case 219:offer('基础装备');break
      case 25:for(const id of candidates[1])give(id);break
      case 26:cards(1,2);cards(2,2);cards(3);break
      case 29:p.hp=Math.max(1,p.hp-20);break
      case 30:case 82:gainXp(p,10);break
      case 32:cards(1,2);break
      case 35:case 278:add(choose(pools['纹章']));break
      case 37:p.streak=4;break
      case 43:case 178:{
        const troops=retire(g,p)
        const hp=troops.reduce((v,u)=>v+HEROES[u.id].hp*starHp(u.star),0)
        const ad=troops.reduce((v,u)=>v+HEROES[u.id].ad*starPower(u.star),0)
        s.dummy=dummy(0,{name:n===43?'训练假人':'魔像',hp:Math.max(1,Math.round(hp*(n===43?1:.9))),ad:n===43?0:Math.round(ad*.6)})
        break
      }
      case 49:retire(g,p,true);cards(1,4,2);break
      case 60:retire(g,p);cards(3,2,2);cards(2,3,2);cards(1,1,2);break
      case 63:case 64:case 73:case 177:s.dummy=dummy(0);break
      case 67:p.maxHp=(p.maxHp??100)+25;p.hp+=25;break
      case 74:case 75:gainXp(p,n===74?6:8);p.freeRolls+=n===74?2:3;break
      case 83:case 267:dummy(n===83?2:3);break
      case 97:case 107:
        for(const h of shuffle(g,HEROES.filter(h=>h.traits.includes(n===97?7:10)&&h.cost<=4)).slice(0,3))give(h.id)
        break
      case 140:case 251:offer('神器');break
      case 145:cards(1,4);break
      case 147:case 160:offer('神器',4,[111,113,114,115]);break
      case 150:add(choose(pools['辅助装备']));cards(4,2);break
      case 157:offer('辅助装备');break
      case 159:cards(1,3);break
      case 174:{cards(5,2);const id=component(g);add(id,id);break}
      case 175:s.deposit=p.gold;p.gold=0;break
      case 183:case 276:dice();break
      case 191:cards(4);break
      case 195:offer('基础装备',3);p.season.offers.at(-1).echo=true;break
      case 206:s.dummy=dummy(1,{ad:50,reach:5,name:'防御塔'});break
      case 209:cards(2,2);break
      case 210:cards(2,1,2);cards(1,2,2);break
      case 214:s.card=choose(candidates[1]);give(s.card,2);break
      case 215:p.noInterest=true;break
      case 216:if(p.level<=6){p.capacity+=6-p.level;p.level=6;p.xp=4}p.noAugments=true;break
      case 217:cards(1,1,3);break
      case 218:treasure();break
      case 220:add(choose(p.season.sponsors));break
      case 233:p.perkStars=0;break
      case 247:gainXp(p,12);p.xpValue=6;break
      case 248:offer('光明装备',5);break
      case 258:p.interestBonus=(p.interestBonus||0)+5;break
      case 260:add(choose(pools['光明装备']));break
      case 268:s.targets=shuffle(g,[...candidates[2]]).slice(0,3);s.targets.forEach(id=>give(id));break
      case 277:offer('辅助装备');offer('普通成装');break
      case 283:s.emblem=choose(pools['纹章']);add(s.emblem);emblemCard(s.emblem);break
      case 284:s.dummy=dummy(0,{name:'魔像',ad:75,reach:3,items:[17,14,15]});break
      case 287:p.interestBonus=(p.interestBonus||0)+2;break
      case 288:p.maxLevel=7;break
      case 299:add(choose(pools['纹章']));break
      case 300:offer('普通成装');break
      case 301:cards(3,3);break
      case 302:p.xpCost=3;break
    }
  }

  const eventIds=when==='grant'?[data.id]:[...p.augments]
  for(const id of eventIds){
    const a=AUGMENTS[id],n=id+1
    if(!a?.active||a.trait!=null||a.hero!=null)continue
    const s=(state[n]??={level:p.level,stage:g.tier,age:0,fights:0,count:0,paid:0})
    if(when==='grant')grant(n,s)
    if(when==='refresh'&&n===246&&random(g)<.45)p.freeRolls++
    if(when==='xp'&&n===275){
      if(s.round!==g.round)p.gold+=2
      s.round=g.round
      tools.refresh(g,p,true)
    }
    if(when==='buy'&&n===55)s.bought=true
    if(when==='round'){
      s.age++
      const stage=g.tier>s.stage
      s.stage=g.tier
      const distinct=()=>synergies(p).filter(x=>x.level&&x.id<24).length
      const d=p.season.dummies?.find(d=>d.uid===s.dummy)
      switch(n){
        case 3:{
          const counts=s.ageByType||{}
          s.ageByType={}
          p.items=p.items.filter(item=>{
            if(ITEMS[item].category!=='普通成装')return true
            const age=(counts[item]?.shift()||0)+1
            if(age>=4){offer('辅助装备');return false}
            ;(s.ageByType[item]??=[]).push(age)
            return true
          })
          break
        }
        case 12:case 155:case 260:
          p.items=p.items.map(i=>i===44||i===45?i:pools[ITEMS[i].category]?choose(pools[ITEMS[i].category]):i)
          break
        case 16:for(const u of p.bench.slice(-3))if(u)replaceCard(g,u,HEROES[u.id].cost,choose);break
        case 41:p.gold+=2*Math.floor(distinct()/4);break
        case 42:p.gold+=Math.floor(distinct()/3);break
        case 43:case 178:case 206:case 284:
          if(d&&stage){d.hp=(d.hp||700)+(n===43?1000:500);if(n===206||n===284)d.ad+=30}
          break
        case 55:if(!s.bought)p.freeRolls+=2;s.bought=false;break
        case 74:case 75:if(stage){gainXp(p,n===74?6:8);p.freeRolls+=n===74?2:3}break
        case 77:case 78:p.gold++;break
        case 80:s.top=g.ranking.indexOf(p.id)<4;if(!s.top)s.count++;break
        case 143:p.freeRolls++;break
        case 195:if(s.age<=2)add(s.repeatId);break
        case 214:if(s.age>=2)give(s.card);break
        case 215:gainXp(p,4);break
        case 232:if(p.gold>=60)s.rich=true;break
        case 252:if(s.age===7)add(6);break
        case 256:if(s.age<=5)parts();break
        case 268:if(stage&&++s.count<=2)add(194);break
        case 276:if(stage&&++s.count<=2)dice();break
        case 278:if(stage)add(choose(pools['纹章']));break
        case 283:if(stage)emblemCard(s.emblem);break
        case 285:case 286:p.freeRolls+=Math.max(0,Math.min(3,Math.floor((p.gold-50)/10)));break
        case 295:if(s.age===5)add(114);break
        case 297:if(stage)p.gold+=8;break
        case 306:give(s.card);break
      }
    }
    if(when==='end'){
      const pvp=!g.pve, won=pvp&&data.won, dealt=pvp?(data.dealt||0):0
      const result=data.season?.augment||{}, stats=data.stats||[]
      if(pvp)s.fights++
      const after=k=>pvp&&s.fights===k
      const tally=(value,goal,action,limit=Infinity)=>{
        s.count+=value||0
        while(s.count>=(1+s.paid)*goal&&s.paid<limit){s.paid++;action()}
      }
      switch(n){
        case 1:for(let k=0;k<result.unarmed;k++)if(random(g)<.5)p.gold++;break
        case 2:tally(dealt,8,()=>p.gold+=2);break
        case 17:if(after(5))add(194);break
        case 22:case 151:case 257:
          for(let k=0;k<result.kills;k++)if(random(g)<({22:.25,151:.30,257:.45})[n])loot()
          break
        case 24:if(after(8))offer('神器');break
        case 29:if(after(7))p.gold+=30;break
        case 44:case 45:tally(result.dead,n===44?15:16,()=>parts(),n===44?4:3);break
        case 51:if(won)p.gold+=g.players[data.opponent]?.hp>p.hp?6:1;break
        case 63:case 64:
          if(result.dummies?.includes(s.dummy)&&++s.count===(n===63?7:5)){
            add(choose(pools['辅助装备']))
            p.season.dummies=p.season.dummies.filter(d=>d.uid!==s.dummy)
          }
          break
        case 65:if(!s.done&&g.players.filter(a=>a.hp<=0).length>=3){s.done=true;p.gold+=92}break
        case 68:case 213:tally(stats.reduce((v,u)=>v+u.healing,0),10000,()=>p.gold+=n===68?8:15,1);break
        case 73:if(pvp&&result.first===s.dummy)p.gold++;break
        case 76:if(won)tally(1,5,()=>parts());break
        case 81:case 82:if(pvp&&p.items.every(i=>ITEMS[i].consumable))gainXp(p,2);break
        case 84:tally(stats.reduce((v,u)=>v+(u.mutation!=null?u.kills:0),0),3,()=>p.gold+=2);break
        case 87:for(let k=0;k<result.ambush;k++)loot();break
        case 90:case 92:tally(result.rockets,65,()=>add(111),2);break
        case 97:tally(result.rose,2,()=>s.stacks=(s.stacks||0)+1);break
        case 105:tally(result.wanted,6,()=>p.gold+=6);break
        case 109:if(result.family)give(choose([7,12,18]));break
        case 113:
          for(const u of all(p))if(HEROES[u.id].back&&u.star===3&&!(s.given??=[]).includes(u.uid)){
            s.given.push(u.uid);give(u.id,2)
          }
          break
        case 114:if(pvp){if(won)s.wins=(s.wins||0)+1;else s.count++}break
        case 121:tally(result.scrap,6,()=>parts(),5);break
        case 125:s.spots=Object.fromEntries(p.board.flatMap((u,k)=>u?[[u.uid,[k,s.spots?.[u.uid]?.[0]===k?s.spots[u.uid][1]+1:1]]]:[]));break
        case 139:if(pvp&&!p.bench.some(Boolean))gainXp(p,3);break
        case 141:case 146:if(after(n===141?7:4))parts();break
        case 145:if(pvp&&p.bench.every(Boolean))gainXp(p,3);break
        case 152:if(pvp)gainXp(p,won?2:3);break
        case 158:if(pvp&&!won){p.gold+=2;tally(1,4,()=>parts())}break
        case 170:
          for(const [uid,count] of Object.entries(result.pots||{})){
            const hp=s.hp??={}; hp[uid]=(hp[uid]||0)+50*count
          }break
        case 173:heal(p,Math.round(dealt*.2));break
        case 175:if(after(5))p.gold+=(s.deposit||0)+70;break
        case 177:p.gold+=result.dummyGold||0;break
        case 181:case 287:s.count+=data.rewards?.interest||0;break
        case 186:if(s.age<3)p.gold+=(result.kills||0)*2;break
        case 193:if(pvp)give(result.head);break
        case 207:if(!s.done&&synergies(p).filter(x=>x.level&&x.id<24).length>=8){
          s.done=true;add(...shuffle(g,[...pools['纹章']]).slice(0,6))
        }break
        case 209:p.freeRolls+=Math.floor(diverse(p,2)/2);break
        case 212:tally(dealt,60,treasure,1);break
        case 232:if(won)s.win=true;break
        case 234:tally(dealt,20,()=>{give(62);add(13)},1);break
        case 249:tally(1+Number(won),11,treasure,1);break
        case 251:if(pvp&&s.fights%9===0)offer('神器');break
        case 261:case 262:if(after(n===261?5:3))add(109);break
        case 265:case 266:if(pvp){heal(p,2);p.gold++}break
        case 268:if(!s.done&&s.targets?.filter(id=>all(p).some(u=>u.id===id&&u.star>=3)).length>=2){s.done=true;treasure()}break
        case 280:for(const k of ['ad','hp','ap'])s[k]=(s[k]||0)+(result.legacy?.[k]||0);break
        case 292:if(!pvp&&!s.done){s.done=true;give(choose(candidates[6]));offer('神器');add(188)}break
        case 299:if(after(3))add(69);break
        case 303:if(pvp&&s.fights%10===0)add(142);break
      }
    }
    if(n===232&&!s.done&&s.rich&&s.win){s.done=true;give(61);add(10)}
    if(n===233&&!s.done&&p.perkStars>=4){s.done=true;give(60);add(27)}
    changedLevel(n,s)
  }
}
