import {HEROES,ITEMS,AUGMENTS,MUTATIONS} from './content.js'

const list=(v,n)=> Array.isArray(v) && (n==null || v.length===n)
const has=(rows,id)=>Number.isInteger(id)&&id>=0&&id<rows.length
const gear=items=>list(items)&&items.every(i=>has(ITEMS,i))
const unit=u=>u===null||(u && has(HEROES,u.id) && [1,2,3].includes(u.star)
  && gear(u.items) && (u.mutation==null||has(MUTATIONS,u.mutation)))
const season=s=>s&&list(s.sponsors,3)&&gear(s.sponsors)&&list(s.upgrades)&&list(s.defeated)
  && list(s.offers)&&s.offers.every(o=>o&&list(o.options)&&o.options.length>0)
const player=p=>p&&season(p.season)&&list(p.board,28)&&p.board.every(unit)&&list(p.bench,9)&&p.bench.every(unit)
  && list(p.shop,5)&&p.shop.every(i=>i===null||has(HEROES,i))&&gear(p.items)
  && list(p.augments)&&p.augments.every(i=>has(AUGMENTS,i))&&typeof p.name==='string'
  && Number.isInteger(p.level)&&Number.isFinite(p.hp)&&Number.isFinite(p.gold)

// Only offer a resume button for a snapshot the game can actually display.
export function validSave(g){
  if(g?.seasonId!=='s13-13.8' || !['prep','choice','battle'].includes(g.phase) || !/^\d+-[1-7]$/.test(g.stage)
     || !list(g.players,8) || !g.players.every((p,i)=>player(p)&&p.id===i)
     || !list(g.pool,HEROES.length) || !list(g.history) || !list(g.pairs) || !g.encounter
     || !list(g.ranking,8)||!g.ranking.every(i=>has(g.players,i)) || !g.achievements || !player(g.enemy))return false
  if(g.phase==='choice'){
    const c=g.choice
    if(!c || !list(c.options) || !c.options.length || !list(c.rerolled))return false
    if(c.type==='draft')return list(c.waiting)&&c.options.every(o=>o&&has(HEROES,o.id)&&has(ITEMS,o.item))
    return ['augment','mutation'].includes(c.type)&&c.options.every(i=>has(c.type==='augment'?AUGMENTS:MUTATIONS,i))
  }
  if(g.phase==='battle'){
    const b=g.battle
    return !!b && list(b.outcomes,8) && list(b.stats) && !!b.rewards && list(b.frames) && b.frames.length>0
      && b.frames.every(f=>f&&list(f.units)&&list(f.events)&&f.units.every(u=>u && (u.star===4 ? unit({...u,star:3}) : unit(u))))
  }
  return true
}
