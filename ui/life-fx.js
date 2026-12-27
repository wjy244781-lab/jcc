import { boardPoint } from './board-space.js'
import {sound} from './sound.js'
import {user} from './profile.js'
import {previewHealth} from '../game/match.js'

const clamp=n=>Math.max(0,Math.min(1,n))
const tau=Math.PI*2

function spark(c,x,y,r,color){
  const glow=c.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,'#fffde2')
  glow.addColorStop(.17,color)
  glow.addColorStop(1,color+'00')
  c.fillStyle=glow
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}

function streak(c,a,b,amount,p,size,color){
  const dx=b.x-a.x,dy=b.y-a.y
  const arc=Math.min(size*3,Math.hypot(dx,dy)*.33)*amount
  const point=t=>[a.x+dx*t,a.y+dy*t-4*t*(1-t)*arc]
  const end=point(p)
  c.lineCap='round'
  for(let i=1;i<=16;i++){
    const t=i/16
    const s=p-.33*(1-t)
    if(s<=0)continue
    c.beginPath()
    c.moveTo(...point(Math.max(0,s-.024)))
    c.lineTo(...point(s))
    c.globalAlpha=t
    c.strokeStyle=color
    c.lineWidth=size*.14*t
    c.stroke()
    c.strokeStyle='#fffad6'
    c.lineWidth=size*.045*t
    c.stroke()
  }
  c.globalAlpha=1
  spark(c,...end,size*.56,color)
}

function burst(c,b,p,size,color){
  c.save()
  c.translate(b.x,b.y)
  c.globalAlpha=1-p
  const r=size*(.4+Math.sqrt(p)*1.8)
  spark(c,0,0,size*(1.89-p),color)
  c.beginPath()
  c.arc(0,0,r,0,tau)
  c.strokeStyle=color
  c.lineWidth=.095*size*(1-p)
  c.stroke()
  for(let i=0;i<22;i++){
    c.rotate(tau/22)
    c.fillStyle=i%2?color:'#fff8cf'
    const x=r*(.56+(i%5)*.17)
    c.beginPath()
    c.moveTo(x,-size*.04)
    c.lineTo(x+size*(.08+(i%3)*.16),0)
    c.lineTo(x,size*.04)
    c.lineTo(x-size*.17,0)
    c.fill()
  }
  c.restore()
}

// Project the incoming hit on the board. The match still settles exactly once
// when the report is accepted, so replaying the last salvo is safe.
export function lifeVolley(g,hares,field){
  const b=g.battle
  if(b.outcomes?.some(o=>o?.season?.victoryTick!=null))return
  const results=previewHealth(g)
  const arena=field.closest('.arena')
  const strikes=[]
  const heals=[]
  for(const [side,hare] of hares.entries()){
    if(side&&b.ghost)continue
    const amount=side?b.dealt:b.damage
    const p=hare.player
    const {hp,saved}=results[p.id]
    const rank=arena.querySelector('.rank[data-i="'+p.id+'"]')
    const restored=hp-(saved?1:Math.max(0,p.hp-amount))
    if(!amount){
      if(restored>0){
        const label=document.createElement('strong')
        label.className='life-loss recovered'
        label.textContent='+'+restored
        label.hidden=true
        arena.append(label)
        heals.push({hare,rank,hp,label})
      }
      continue
    }
    const units=b.frames.at(-1).units.filter(u=>u.hp>0&&u.side!==side&&!u.summon)
    const sources=units.slice(0,6).map(u=>boardPoint(u.pos))
    if(hares[1-side])sources.push(hares[1-side].position)
    if(!sources.length)sources.push({x:.5,y:.25})
    const label=document.createElement('strong')
    label.className='life-loss'
    label.textContent='−'+amount+(saved?'　免于淘汰':'')
    if(restored>0){
      const gain=document.createElement('small')
      gain.textContent=' +'+restored
      label.append(gain)
    }
    label.hidden=true
    arena.append(label)
    strikes.push({hare,side,rank,label,hp,sources,impacted:false})
  }
  if(!strikes.length&&!heals.length)return
  const canvas=document.createElement('canvas')
  canvas.className='life-fx'
  const c=canvas.getContext('2d')
  let rect,width,height,size,progress=-1
  function resize(){
    if(progress<0)return
    rect=field.getBoundingClientRect()
    width=arena.clientWidth;height=arena.clientHeight
    size=Math.min(rect.width/12,rect.height/7)
    const scale=Math.min(2,devicePixelRatio,Math.sqrt(2000000/(width*height)))
    canvas.width=Math.ceil(width*scale)
    canvas.height=Math.ceil(height*scale)
    c.setTransform(scale,0,0,scale,0,0)
    paint(progress)
  }
  function point(pos){
    return {x:rect.left+pos.x*rect.width,y:rect.top+pos.y*rect.height-size*.48}
  }
  function displayHealth(s){
    s.hare.life(s.hp)
    if(s.rank){
      s.rank.querySelector('.rt b').textContent=s.hp
      const width=Math.min(100,100*s.hp/(s.hare.player.maxHp??100))+'%'
      s.rank.querySelector('.rt i b').style.width=width
      s.rank.style.setProperty('--hp',width)
    }
  }
  function impact(s,skip){
    s.impacted=true
    displayHealth(s)
    if(skip)return
    s.rank?.classList.add('wounded')
    s.label.hidden=false
    s.hare.el.classList.add('wounded')
    if(!s.side&&user.motion)arena.classList.add('taking-damage')
    sound('salvo')
  }
  function paint(p){
    c.clearRect(0,0,width,height)
    if(p>=.51)for(const s of heals){
      if(s.label.hidden)displayHealth(s)
      const target=point(s.hare.position),age=clamp((p-.51)/.49)
      burst(c,target,age,size,'#89ffd2')
      s.label.hidden=false
      s.label.style.left=target.x+'px'
      s.label.style.top=Math.max(height*.14,target.y-size*(1.32+age*.8))+'px'
      s.label.style.transform='translate(-50%,-50%)'
      s.label.style.opacity=Math.min(1,(1-age)*3)
    }
    for(const s of strikes){
      const target=point(s.hare.position)
      const color=s.side?'#43ffed':'#ff684e'
      if(p<.51){
        c.globalCompositeOperation='lighter'
        for(const [i,source] of s.sources.entries()){
          const t=clamp((p-.018*i)/(.51-.018*i))
          if(t>0)streak(c,point(source),target,.55+(i%3)*.43,t*t,size,color)
        }
        c.globalCompositeOperation='source-over'
      }else{
        if(!s.impacted)impact(s,false)
        const age=clamp((p-.51)/.49)
        s.hare.state.hit=(1-age)**3
        burst(c,target,age,size,color)
        s.label.style.left=target.x+'px'
        const offset=(age*.73+1.32)*size
        s.label.style.top=Math.max(height*.14,target.y-offset)+'px'
        s.label.style.transform='translate(-50%,-50%) scale('+(1.34-.34*clamp(age*4))+')'
        s.label.style.opacity=Math.min(1,(1-age)*3)
      }
      const winner=hares[1-s.side]
      if(winner&&b.winner===1-s.side)winner.state.celebrate=Math.sin(Math.PI*p)
    }
  }
  return {
    get started(){return progress>=0},
    update(p,skip){
      if(skip){
        progress=1
        for(const s of heals){displayHealth(s);s.label.hidden=true}
        for(const s of strikes){
          if(!s.impacted)impact(s,true)
          s.label.hidden=true
          s.hare.state.hit=0
        }
        for(const h of hares)h.state.celebrate=0
        canvas.remove()
        return
      }
      if(progress<0){
        progress=p
        arena.append(canvas)
        resize()
      }else{
        progress=p
        paint(p)
      }
      if(p===1)canvas.remove()
    },
    resize,destroy(){
      canvas.remove()
      for(const s of [...strikes,...heals])s.label.remove()
    }
  }
}
