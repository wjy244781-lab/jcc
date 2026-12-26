import { skinId } from './appearance.js'
import * as T from 'three'

// Primary silks, lining, shadow lacquer, gilt fittings, stone and ink.
const houses = [
  '108476 b5ffdd 083d45 fbd578 39ffc9 101e2c',
  'df3430 ffe1ae 58152b ffd478 ff804d 260d22',
  '157dce 94faff 092965 ffe2a0 4decff 0e2047',
  'dc8a2d ffe8af 482332 ffd274 ff655e 2a1a2a',
  '8042c8 f8a4ef 2b114e f7c2a4 f251da 170f27',
  '689cdd edffff 263674 ffe4ac 63f5fb 142447',
  '39a558 ceff9f 114637 ffdb80 aaff69 142939',
  '6845d9 c3c6ff 1e205d ffd05d b086ff 17162e',
  'be6233 ffd7a0 452b2b ffb350 3ef9ef 1c2532',
  '3940ad add6ff 1a1645 ffce73 9dd7ff 0d1835',
  'bb3720 ffe47d 541623 ffc544 f79538 26162a',
  'e9d5ff fffaff 72519d fbd581 f994c9 342454',
  '293348 f3ffff 151525 fce3b3 a3ffed 0e1121',
  'b22370 ffd5b6 392369 ffce4c 73ffe8 221236'
]
const hair=(
  '152837 193637 faf1de 382537 263640 185458 7e2131 e43c33 a12038 be2824 541933 ec421a '+
  '249edf 2241a5 30568b 1e604e ebf6fb 234172 492530 321632 241822 3e212c 63301c 171721 '+
  '4a235c 321d45 411c61 51368f 1c1638 3e1548 f6f4ff 493734 d7eeff edf8ff b2dbff f2f7ff '+
  '77412f 1f433d ebebce ae476b 254e2d 663f7f 442260 452974 2c498b 3e216c 281e51 5c3b84 '+
  '823c21 874738 b3a296 3c262a f7d7a3 392b34 142355 c7e1fe f5e7df 252354 212550 6575d4 '+
  'cc5326 f6cfdc 131725 50264b').split(' ')
const women=new Set([1,3,6,8,10,11,13,16,19,21,24,26,28,30,32,35,36,39,41,43,45,48,51,52,55,57,59,61,63])
const nonhuman=new Map([[12,'#72cafe'],[33,'#edf8ff'],[40,'#795533'],[49,'#be8d61'],[53,'#567576'],[60,'#cb8147']])
export function palette(hero) {
  const id=skinId(hero)
  const [base,light,dark,gold,gem,ink]=houses[id<60?Math.floor(id/6):id-50].split(' ').map(c=>'#'+c)
  const female=women.has(id),beast=nonhuman.has(id)
  const heavy=[4,14,17,18,20,22,23,29,33,40,47,49,50,53,58,60].includes(id)
  const skin=nonhuman.get(id) || (id===27?'#baa6ef':female?['#ffd6bc','#ffdec8','#f9bf9b'][id%3]:
    ['#efb589','#be7b55','#ffcc9b','#ecab83'][id%4])
  const primary='#'+new T.Color(base).offsetHSL((id%3-1)*.02,0,(id%2)*.026).getHexString()
  return {id,hero,female,beast,heavy,skin,hair:'#'+hair[id],primary,light,dark,gold,gem,ink}
}

export function createRig(){
  const bones=[]
  function bone(name,parent,x=0,y=0,z=0){
    const b=new T.Bone()
    b.name=name;b.position.set(x,y,z)
    if(parent)parent.add(b)
    bones.push(b)
    return b
  }
  const root=bone('pivot')
  const body=bone('waist',root,0,.94)
  const head=bone('head',body,0,.84)
  const back=bone('mantle',body,0,.47,-.13)
  const arms=[],elbows=[],hands=[],legs=[],knees=[]
  for(const s of [-1,1]){
    const side=s===-1?'R':'L'
    const arm=bone('shoulder'+side,body,s*.212,.53)
    arms.push(arm)
    const elbow=bone('forearm'+side,arm,0,-.27)
    elbows.push(elbow)
    hands.push(bone('weapon'+side,elbow,0,-.255))
    const leg=bone('thigh'+side,root,s*.107,.94)
    legs.push(leg)
    knees.push(bone('shin'+side,leg,0,-.415))
  }
  return {root,body,head,back,arms,elbows,hands,legs,knees,bones}
}

const clamp=n=>Math.max(0, Math.min(1,n))
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
const {sin,cos,PI}=Math
// Animations use absolute replay time. The same frame can be drawn while
// paused, after a resize and after loading a saved match without accumulating drift.
export function pose(r,p,kind,state){
  const {time:t=0,move=0,hit=0,fall=0,stun=false,phase=0,action=0,cast=false}=state
  const sway=sin(t*2.35+phase),breath=sin(phase+t*3)
  const female=p.female,stance=p.heavy?.16:female?.06:.115
  const gait=t*15.708+phase, step=sin(gait)*move
  const charged=kind==='magic'||kind==='staff'
  const archery=kind==='bow'||kind==='gun'
  const magic=cast||charged
  const c=clamp(action),wind=sin(PI*clamp(c/.52)),strike=sin(PI*clamp((c-.27)/.73))
  const pulse=sin(PI*c)
  const twist=magic?.29:archery?.41:.81
  const hover=[12,16,27,41,59,61,63].includes(p.skinId)
  const lift=hover?.066+.039*sway:0
  r.root.position.set(step*.028,lift+.032*move*(1-cos(2*gait))+.09*strike*Number(cast),0)
  r.root.rotation.set(-fall*1.21,0,fall*.47)
  r.body.rotation.set(.02+move*.13+strike*.23-wind*.13-hit*.22+(stun?.26:0),
    (female?-.145:.04)+sway*.026+step*.13+(wind-strike)*twist,
    (female?.059:0)+.019*breath-step*.046+hit*.06+(stun?.12*sway:0),'YXZ')
  r.body.position.y=.94+.01*breath-.03*wind-.015*move
  r.head.rotation.set(-.055+.018*sway+hit*.12-strike*.07+(stun?.32:0),-.67*r.body.rotation.y+sin(t*1.58+phase)*.063,-r.body.rotation.z*.7)
  r.back.rotation.set(.045+.045*sway+.27*move+.11*wind,.07*breath-.09*step,.08*sway)
  for(let i=0;i<2;i++){
    const s=i*2-1, lead=i===0, stride=step*s
    const kneeBend=Math.max(0,-cos(gait)*s)*move*.64
    const lean=female?.18:.135
    r.legs[i].rotation.set(-lean*s-.43*stride-kneeBend*.54-(lead?.33:-.1)*strike-.07*wind,-s*.16,s*stance)
    r.knees[i].rotation.x=.09+kneeBend+.23*wind+(lead?.25:0)*strike
    let shoulder=lead?-.21:.04, elbow=lead?-.74:-.34, spread=s*(.29+stance), yaw=0
    let wrist=-.16
    if(archery){
      shoulder=lead?-.77:-.53
      elbow=lead?-.47:-1.03
      yaw=lead?-.12:-.53
      shoulder-=lead?.75*pulse:.13*pulse
      elbow-=lead?-.46*pulse:wind*.93
      spread+=s*(.19*wind+(lead?.24:0))
      wrist=kind==='gun'?.035:0
    }else if(magic){
      const raised=lead||cast||kind==='magic'
      shoulder=raised?-.28-.8*strike-.34*wind:.12
      elbow=raised?-.9-.49*wind+.64*strike:-.43
      spread=s*(raised?.47+.63*wind:.32)
      wrist=kind==='staff'?.07-.58*strike:-.17-.54*pulse
    }else if(kind==='fist'){
      shoulder=lead?-.56:-.42
      elbow=-1.44
      if(lead){
        shoulder+=.48*wind-1.04*strike
        elbow+=1.41*strike
      } else spread+=.24*strike
      wrist=-1.05
    }else{
      if(lead){
        shoulder+=.45*wind-1.35*strike
        elbow+=.44*strike-.67*wind
        spread-=.73*wind
        yaw=-.42*wind+.75*strike
        wrist=-.37-1.25*wind+.67*strike
      }else{
        spread+=.32*pulse
        shoulder+=.26*strike-.28*wind
        if(kind==='shield'){elbow=-.91;wrist=0}
      }
    }
    shoulder+=.032*sway+.36*stride+hit*.18
    spread+=s*(.03*breath+.15*hit)
    r.arms[i].rotation.set(shoulder,yaw,spread,'YZX')
    r.elbows[i].rotation.set(elbow,0,0)
    // Compensate the arm's orientation to keep a held weapon in the grip.
    const hand=r.hands[i]
    hand.quaternion.copy(r.arms[i].quaternion).multiply(r.elbows[i].quaternion).invert()
    hand.quaternion.multiply(rot.setFromEuler(turn.set(wrist+.027*sway,archery?0:yaw,s*.1,'YXZ')))
  }
}
const rot=new T.Quaternion(),turn=new T.Euler()
