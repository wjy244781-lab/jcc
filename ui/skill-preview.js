import { HEROES } from '../game/content.js'
import { spellStyle } from './incantations.js'
import { drawSpell } from './spell-fx.js'
import { drawFinisher } from './mythic.js'
import { firingPoint } from './studio.js'
import { Vector3 } from 'three'

function layer(view,name) {
  const canvas=document.createElement('canvas')
  canvas.className='trial-fx '+name
  canvas.setAttribute('aria-hidden','true')
  view.append(canvas)
  const c=canvas.getContext('2d')
  return (w,h)=>{
    const res=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1300000/(w*h)))
    const x=Math.ceil(w*res),y=Math.ceil(h*res)
    if(canvas.width!==x||canvas.height!==y){
      canvas.width=x
      canvas.height=y
    }
    c.setTransform(res,0,0,res,0,0)
    c.clearRect(0,0,w,h)
    return c
  }
}

// The showcase has no opponent, so place virtual target points in front
// of the turntable. Rotating the figurine also rotates the direction of fire.
export function trial(view){
  const ground=layer(view,'trial-ground'),light=layer(view,'trial-light')
  const caption=document.createElement('div')
  caption.className='trial-caption'
  view.append(caption)
  let current,shown=false
  const point=new Vector3()
  return ({id,mode,elapsed,w,h,x,y,angle,size})=>{
    if(mode!=='skill'){
      if(shown){
        shown=false
        view.classList.remove('casting')
        ground(w,h)
        light(w,h)
      }
      return
    }
    if(!shown){view.classList.add('casting');shown=true}
    const no=Math.floor(elapsed/2.06)+1
    const back=!!HEROES[id].back&&no%2===0
    if(current?.id!==id||current.castNo!==no){
      current=spellStyle(id,{back,castNo:no})
      view.style.setProperty('--magic',current.ink)
      caption.textContent=(current.cost>=5?'★★★  ':'')+(HEROES[id].back?(back?'后排 · ':'前排 · '):'')+current.name
    }
    const p=(elapsed%2.06)/(1.15+current.life*.44)
    const under=ground(w,h),over=light(w,h)
    const d=Math.min(w*.185,h*.247,size*.82)
    const caster={x,y:y-d*1.06}
    const right=Math.sin(angle+.55)<0?-1:1
    const aim=(distance,lift)=>({
      x:x+Math.min(distance*d,w*.346)*right,
      y:Math.min(h*.76,Math.max(h*.22,caster.y+lift*d))
    })
    const b=aim(1.3,-.19)
    const targets=[aim(1,.68),aim(1.08,-.81),{x:w-b.x,y:b.y+.27*d}]
    // Resolve the firing point after this frame's IK and camera transforms.
    // The glyph on the floor stays at the actor's feet as the barrel recoils.
    function paint(actor){
      let a=caster
      if(firingPoint(actor,point)){
        point.applyMatrix4(actor.mesh.matrix)
        a={x:w*.5+point.x,y:h*.5-point.y}
        b.x=Math.min(w*.94,Math.max(w*.06,a.x+right*d*.84))
        b.y=Math.max(h*.14,a.y-d*.109)
      }
      drawSpell(under,over,{...current,p,d,a,b,caster,targets,detail:1,preview:true,seed:id*13+no%4})
      if(current.cost>=5)drawFinisher(under,{...current,w,h,p,origin:a,targets:[b,...targets],detail:.65})
    }
    return {action:Math.min(1,p/.81),ink:current.ink,paint}
  }
}
