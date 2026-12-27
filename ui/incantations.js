// Ink pair, gesture and target geometry. The index follows the shop roster.
// Costs come from content.js, never from the actor's star rank or cosmetic id.
import { HEROES, AUGMENTS } from '../game/content.js'

const palette = {
  jade:['#36f4b4','#cdff94'], tide:['#4ce0ff','#99fff1'], violet:['#a786ff','#ff93e6'],
  sun:['#ffb431','#fff999'], cinder:['#ff643d','#ffe47f'], crimson:['#ff3659','#ffae77'],
  frost:['#65b5ff','#cafaff'], leaf:['#85ef43','#e5ff8a'], dusk:['#8363ff','#60f8ff'],
  rose:['#ff5baa','#ffd4f9'], azure:['#327fff','#61f4ff'], bronze:['#ffa34e','#6afff0']
}
const styles=[
  'tide spark','crimson spin','cinder axe','frost ward','sun prism','bronze salvo','violet hex',
  'rose bomb','leaf ward','jade heal','cinder fang','dusk vortex','rose punch','jade briar',
  'jade shuriken','tide scissor','sun sunshield','violet blades','bronze guard','frost lance',
  'rose twin','cinder crush','bronze cannon','leaf bomb','crimson drain','leaf chain','sun scatter',
  'azure rampart','tide coil','violet mist','bronze slam','sun bolt','cinder cleave','jade cuts',
  'leaf coil','tide wave','frost nova','crimson wings','sun cards','bronze scatter',
  'crimson reaper','cinder volley','jade echo','violet web','sun judgement','bronze rockets',
  'leaf vial','leaf volley','rose breaker','violet comet','violet pulse','jade tentacles',
  'bronze hammer','rose rocket','azure scope','cinder rain','violet tether','dusk portal',
  'crimson claw','cinder arm','dusk tempest','sun mirror','crimson hunt'
]
const rear={32:'cinder scatter',37:'crimson flock',43:'violet swarm',52:'tide crystal'}
const upgrade={3:'frost cuts',7:'rose bomb',8:'leaf mist',9:'jade punch',10:'cinder fang',18:'bronze breaker',24:'crimson drain',30:'bronze slam'}
const growth = [
  // lifetime, radius, sparks, orbit groups, charge brightness
  null,[.64,.72,5,0,.5],[.76,.88,8,1,.62],[.88,1.04,12,2,.74],
  [1.02,1.23,17,3,.84],[1.15,1.43,22,4,.93],[1.32,1.66,30,5,1]
]
const tricks = ['震荡电磁波','嚼火者手雷','超究极死神飞弹']
const arms = ['喷火器','伸缩拳','嚼一嚼','头奖']
export const variantFor = (id,no) => id===53?(no-1)%3:id===59?(no-1)%4:0

export function spellStyle(id,{back=false,enhanced=false,castNo=1,variant=variantFor(id,castNo),sion=false}={}){
  const h=HEROES[id]
  const cost=sion?4:h.cost
  const [tone,gesture]=(sion?'crimson slam':(enhanced&&upgrade[id])||(back&&rear[id])||styles[id]).split(' ')
  const [ink,accent]=palette[tone]
  const [life,radius,sparks,orbits,brightness]=growth[cost]
  const name=sion?'残虐猛击':enhanced&&upgrade[id]?AUGMENTS.find(a=>a.hero===id).name:
    id===53?tricks[variant]:id===59?arms[variant]:back&&h.back?h.back.skill:h.skill
  return {id,cost,name,back,enhanced,variant,castNo,sion,gesture,ink,accent,life,radius,sparks,orbits,brightness}
}

// A saved replay from v1.3.0 may lack origin, target and ordinal. Keep its
// historic results and infer those details locally, without resimulating.
export function castCue(f,e,ordinal) {
  const u=f.units[e.from], v=f.units[e.to]
  const style=spellStyle(u.id,{...e,castNo:e.castNo||ordinal,back:u.back,sion:u.name==='赛恩'})
  if(e.mythic){
    style.life=style.cost===6?3:2.3
    style.mythic=e.mythic
    style.side=u.side
  }
  const start=f.t-style.life*.30
  const a=e.origin??u.pos,b=e.target??v.pos
  const cells=new Set(e.targets||[])
  for(const hit of f.events){
    if(hit.from!==e.from || hit.type!=='hit' || !hit.amount || hit.sourceCast && hit.sourceCast!==style.castNo)continue
    if(f.units[hit.to].side!==u.side)cells.add(hit.target??f.units[hit.to].pos)
  }
  cells.delete(b)
  return {...style,type:'cast',a,b,landing:e.landing,targets:[...cells],allies:e.allies,forge:e.forge,start,from:e.from,to:e.to,
    seed:(e.from*71+style.castNo*41+style.id*103)%997}
}
