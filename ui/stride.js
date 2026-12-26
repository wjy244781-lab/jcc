// Build visual paths from the recorded simulation steps. A regular walk has a
// stationary tick between two moves, while a dash can cross many cells at once.
import { hexDistance } from '../game/combat.js'

const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(t,1))

export function walks(frames) {
  const paths=frames.at(-1).units.map(()=>[])
  for(let i=1;i<frames.length;i++){
    for(const u of frames[i].units){
      const prev=frames[i-1].units[u.key]
      if(!prev?.hp||!u.hp||prev.pos===u.pos)continue
      const path=paths[u.key],last=path.at(-1)
      const from=prev.pos,to=u.pos
      const dash=hexDistance(from,to)>1
      const end=frames[i].t
      const continuous=last&&!last.dash&&!dash&&last.to===from&&end-last.end<=.401
      const start=continuous?last.end:frames[i-1].t
      const leg={from,to,start,end,dash,steps:(last?.steps??-1)+1}
      if(continuous){
        last.next=to
        leg.prev=last.from
      }
      path.push(leg)
    }
  }
  return paths
}

// Cubic Hermite interpolation smoothly rounds corners between two moving
// segments. Set the tangent to zero where the unit plants its feet.
function arc(a,b,prev,next,t) {
  return mix(a,b,ease(t))+.5*t*(1-t)*((1-t)*(b-prev)-t*(next-a))
}

export function walkPose(view,u,clock,points) {
  const path=view.path
  while(path[view.segment]?.end<=clock)view.segment++
  const leg=path[view.segment]
  const here=points[u.pos]
  if(!leg||leg.start>clock)return {x:here.x,y:here.y,move:0,target:here}
  const t=clamp((clock-leg.start)/(leg.end-leg.start))
  const a=points[leg.from],b=points[leg.to]
  const before=points[leg.prev]||b,after=points[leg.next]||a
  const rampIn=leg.prev==null?ease(clamp(t*3)):1
  const rampOut=leg.next==null?ease(clamp((1-t)*3)):1
  return {
    x:arc(a.x,b.x,before.x,after.x,t),
    y:arc(a.y,b.y,before.y,after.y,t),
    target:b,move:rampIn*rampOut,
    gait:(leg.steps+t)*Math.PI,
    jump:leg.dash?Math.sin(Math.PI*t):0
  }
}
