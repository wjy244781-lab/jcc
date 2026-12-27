import { HEROES, melHeal, wolfDamage, mythicDamage } from '../game/content.js'
import { drawMythicFive } from './mythic-five.js'
import { drawMythicSix } from './mythic-six.js'

export function drawFinisher(ctx,fx){
  if(fx.p<0||fx.p>=1)return
  ctx.save()
  if(HEROES[fx.id].cost===6) drawMythicSix(ctx,fx)
  else drawMythicFive(ctx,fx)
  ctx.restore()
}

function title(c,w,h,e,battle,p) {
  const real=!battle.ghost&&!battle.pve
  const caster=e.side?'敌方':'我方'
  const result=e.id===60&&(!e.side||real)?caster+'直接夺冠':
    e.id===61&&(!e.side||real)?caster+'小小英雄  +'+melHeal:
    e.id===62&&real?(e.side?'我方':'敌方')+'小小英雄  −'+wolfDamage:
    '全场真实伤害  '+mythicDamage[e.cost]
  const k=Math.min(w/600,h/735,1.35)
  const y=Math.max(h*.15,74*k)
  c.save()
  c.globalAlpha=Math.min(1,p*8,(1-p)*5)
  c.translate(w/2,y)
  c.scale(k,k)
  const bg=c.createRadialGradient(0,0,16,0,0,252)
  bg.addColorStop(0,'#090713eb')
  bg.addColorStop(.55,'#090713bc')
  bg.addColorStop(1,'#08051200')
  c.save()
  c.scale(1,.31)
  c.fillStyle=bg
  c.fillRect(-252,-252,504,504)
  c.restore()
  c.shadowBlur=6
  c.shadowColor='#050415'
  c.textAlign='center'
  c.textBaseline='middle'
  const face='"PingFang SC","Microsoft YaHei",sans-serif'
  c.font='900 20px '+face
  c.fillStyle='#ffdc77'
  c.fillText('★ ★ ★',0,-30)
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    const g=c.createLinearGradient(46,0,172,0)
    g.addColorStop(0,'#ffdf8e')
    g.addColorStop(1,'#f1bd6600')
    c.fillStyle=g
    c.fillRect(47,-31,125,1.7)
    c.translate(47,-30)
    c.rotate(Math.PI/4)
    c.fillRect(-3,-3,6,6)
    c.restore()
  }
  c.font='900 27px '+face
  c.lineWidth=3
  c.strokeStyle='#221427'
  c.fillStyle='#fff6da'
  const skill=HEROES[e.id].name+'  ·  '+e.name
  c.strokeText(skill,0,0)
  c.fillText(skill,0,0)
  c.font='bold 18px '+face
  c.fillStyle=e.id===61?'#9dffde':e.id===62?'#ffb4a7':'#ffdd93'
  c.strokeText(result,0,31)
  c.fillText(result,0,31)
  c.restore()
}

// The battle grid occupies only the island. Project recorded cells into the
// whole arena once per resize, keeping pointer input on the board below.
export function finishers(root,battle){
  const arena=root.closest('.arena')||root
  let canvas,c,w,h,cells
  function resize(points){
    const field=root.getBoundingClientRect(),box=arena.getBoundingClientRect()
    w=Math.max(1,arena.clientWidth)
    h=Math.max(1,arena.clientHeight)
    cells=points.map(({x,y})=>({x:x+field.left-box.left,y:y+field.top-box.top}))
    if(c) size()
  }
  function size(){
    const scale=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1850000/(w*h)))
    canvas.width=Math.ceil(w*scale)
    canvas.height=Math.ceil(h*scale)
    c.setTransform(scale,0,0,scale,0,0)
  }
  function draw(active,clock,motion,detail){
    let best
    for(const e of active)if(e.mythic&&(!best||e.id===60||(best.id!==60&&best.cost<=e.cost)))best=e
    if(!best){
      if(canvas&&!canvas.hidden) canvas.hidden=true
      return
    }
    if(!canvas){
      canvas=document.createElement('canvas')
      canvas.className='mythic-wave'
      canvas.setAttribute('aria-hidden','true')
      canvas.style.cssText='position:absolute;inset:0;z-index:8;width:100%;height:100%;pointer-events:none'
      arena.append(canvas)
      c=canvas.getContext('2d')
      size()
    }
    canvas.hidden=false
    const p=Math.max(0,Math.min(1,(clock-best.start)/best.life))
    canvas.dataset.hero=best.id
    canvas.dataset.progress=p.toFixed(3)
    c.clearRect(0,0,w,h)
    if(motion)drawFinisher(c,{...best,w,h,p,origin:cells[best.a],targets:best.mythic.map(i=>cells[i]),detail})
    title(c,w,h,best,battle,motion?p:.5)
  }
  return {resize,draw,destroy(){canvas?.remove()}}
}
