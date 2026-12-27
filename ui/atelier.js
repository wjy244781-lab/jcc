import {shading} from './atelier-bake.js'

// A character's local occlusion is integrated along short rays in Blender.
// Each byte combines four bits of shade with a four-bit run length. Never use stale data after
// a change to the layout of a character's mesh.
export function surfaceId(position){
  let x=2166136261
  for(let i=0;i<position.length;i++)x=Math.imul(x^Math.round(position[i]*10000),16777619)
  return x>>>0
}
export function shadeMesh(id,position,paint){
  const baked=shading[id]
  if(!baked||baked[0]!==surfaceId(position))return false
  const data=atob(baked[1])
  let v=0
  for(let i=0;i<data.length;i++){
    const byte=data.charCodeAt(i)
    const end=v+4*(1+(byte>>4))
    const value=byte&15
    if(!value){v=end;continue}
    for(;v<end;v+=4){
      const f=paint[v+3]
      if(f===255||f===35)continue
      const amount=value*(f===62?.0065:.012)
      paint[v]=Math.round(paint[v]*(1-amount))
      paint[v+1]=Math.round(paint[v+1]*(1-amount*1.07))
      paint[v+2]=Math.round(paint[v+2]*(1-amount*.79))
    }
  }
  if(v!==paint.length)throw Error('Invalid occlusion field for '+id)
  return true
}

// Small asymmetric expressions, in the local space of each face. A look
// to the side lifts one brow. Heavy characters tighten both before impact.
export function expression(part,v,p){
  const outer=Math.min(1,Math.abs(v.x)*16)
  if(part==='brow')return (p.heavy?-.0021*(1-outer):v.x<0?-.00093:.0022)*(.75+.25*outer)
  if(part==='lip')return (v.x>0?.00152:-.00053)*outer
  return 0
}
