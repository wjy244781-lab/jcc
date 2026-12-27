import {user} from './profile.js'

const bgm = new Audio('assets/clouds.mp3')
bgm.loop=true
let ctx,suspended=false
export function volume() {
  bgm.volume=user.music/100
  if(user.muted||!user.music||suspended||document.hidden) bgm.pause()
  else if(bgm.paused) bgm.play().catch(()=>{})
}
document.addEventListener('visibilitychange', volume)
window.addEventListener('yunhaihide',()=>{suspended=true;volume()})
window.addEventListener('yunhaishow',()=>{suspended=false;volume()})
document.addEventListener('pointerdown',volume,{once:true})
document.addEventListener('keydown',volume,{once:true})

// Short interface and combat cues, with no external sample downloads.
export function sound(type='tap'){
  if(suspended || user.muted || !user.sound || document.hidden || !window.AudioContext)return
  try{
    ctx ||= new AudioContext()
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    const now=ctx.currentTime
    const [f,to,t,v]=({
      waypoint:[570,850,.105,.04],salvo:[212,32,.39,.31],thunder:[175,26,.82,.38],
      buy:[780,1420,.19,.11], sell:[1020,650,.12,.08],move:[260,85,.13,.2],hit:[160,41,.13,.12],
      cast:[750,190,.32,.055], roll:[450,260,.22,.09],start:[148,55,.62,.28],
      level:[580,1180,.5,.1],finish:[1180,660,.42,.09],error:[120,95,.25,.16]
    })[type]||[530,430,.09,.065]
    const wave=ctx.createOscillator(), out=ctx.createGain()
    wave.type=f<300?'triangle':'sine'
    wave.frequency.setValueAtTime(f,now)
    wave.frequency.exponentialRampToValueAtTime(to,now+t)
    out.gain.setValueAtTime(.0001,now)
    out.gain.exponentialRampToValueAtTime(v*user.sound/100,now+.006)
    out.gain.exponentialRampToValueAtTime(.0001,now+t)
    wave.connect(out).connect(ctx.destination)
    wave.start(now);wave.stop(now+t+.01)
  }catch{/* Gameplay is still available in browsers without Web Audio. */}
}
