import {bindBraids,poseBraids} from './jinx-braids.js'
import { bearing } from './bearing.js'
import { footwork } from './footwork.js'
import { gesture } from './gestures.js'
import { skinId } from './appearance.js'
import { anatomy } from './anatomy.js'
import * as T from 'three'

// Indexed by hero number, independently of the reusable rig in appearance.js.
// Material slots follow the full-length artwork in resource/S13_双城传说Ⅱ:
// garment, lining, shadow, metal, luminous accent, ink, hair, skin or plating.
const paints=[
  // 一费
  '304c8b d5bda3 293351 d5a261 3be5ff 111f35 b4997f cbb19c', // 阿木木
  '952b42 da9292 412735 a6a1a7 f34850 211925 342629 d5a389', // 德莱厄斯
  '923b49 e9d8ca 3a2e39 c9995c f9cf82 211c26 282127 cb926e', // 德莱文
  '314e9c d7527f 23273e b3c6d6 50e8ff 141b36 244890 f5c4ac', // 艾瑞莉娅
  '353e75 fff0e0 222342 e6b854 fff198 181531 f5cb75 ffdfc4', // 拉克丝
  '344372 cbac91 25243c ce9858 8ccfff 181b2c d77937 f9ccac', // 麦迪
  '713462 d7598b 35203f bc976b bd50ff 211523 39213d e4bbce', // 莫甘娜
  '834e89 d975ac 493250 cda66a ff5f9d 251e38 215486 f9c6b7', // 爆爆
  'c9b399 f1e1c5 5a3e45 a0885d b6eb24 2a2233 d3b398 d6a688', // 辛吉德
  '283966 d4c8ac 172134 c2a270 3aceda 141c2a 203448 80aba3', // 斯特卜
  '78424a d78379 40343b a58d73 e75a84 1c1c2f a2254b 757eae', // 特朗德尔
  '39324d aa577b 251e37 c49a71 ff55be 181627 438598 bca4c9', // 薇古丝
  '813444 ead2bb 483035 ae9378 ed498b 241a24 b32358 d79e85', // 蔚奥莱
  'a22245 e75f6e 3c4a34 b99a60 ff325a 1e2420 a52636 a8b684', // 婕拉
  // 二费
  '283c53 6fb9d3 191f32 b1bacb 52cbff 101728 203750 efbc99', // 阿卡丽
  '2c3961 c7d4e0 1d233a cfa56d 7ee3ea 181c27 c7d0d9 e2bba5', // 卡蜜尔
  'e7d8be fff2de 9f5a67 e4ae54 ffe889 4b3241 f2b594 ffceb0', // 蕾欧娜
  '213c6a 6fc6ed 1a213c b9946b 3bd9ff 101824 245381 34639c', // 魔腾
  '795039 dcc7a7 433230 b18558 ffbe70 2b2020 3c2b25 d99a72', // 范德尔
  '41404a be3945 241e2c d3a15f ff8458 171522 f4d293 995438', // 芮尔
  'eadfd9 b54e8e 66305b bf984e ff34bf 392038 dcd6db b58274', // 烈娜塔
  '394b90 aaacd9 302a45 c09458 6b9ff5 1c182c 334c88 eab48c', // 瑟提
  '80554b d42e48 432f32 bf8b4c ff805e 211d2d f0e5eb b092dd', // 崔丝塔娜
  '51583e 8aa04d 332e26 947952 acfb20 1d2422 57433b c7a69e', // 厄加特
  '932944 e8d7d0 452035 c79c74 ff2958 251628 e9dadd f0cfc5', // 弗拉基米尔
  'e0cd2f ecf38b 3d3743 b1a67e d9ff2d 211f2a cbe62a bd7e54', // 泽丽
  '855234 db7862 3c2d28 b28b58 c9e526 211d20 e3ae73 db996c', // 吉格斯
  // 三费
  '2c4387 aebdda 1b263e cd9c53 44baff 161826 302320 905434', // 洛里斯
  'ded0ae fdf4dc 463b36 dbab58 1caaff 23202e cda25b b47a33', // 布里茨
  '983451 cb5366 392036 dcb264 ff3059 1c1323 eee1d9 f3ccbc', // 卡西奥佩娅
  '62633e d2c283 332e26 9c874f b1f62b 231f1c 96432f d3916c', // 荏妮
  '344882 f6e2c2 20233b e5ac50 ffc33d 161526 efb448 f9c9ac', // 伊泽瑞尔
  '9d3430 d78654 38272a b58a51 ff8527 201a24 756969 c8936d', // 普朗克
  '7c3547 d0ae77 39252d b18855 b5ef2a 211b23 c6c4b9 a9a296', // 史密奇
  '1f469c 65bafe 1a2446 e0ad55 25bcff 131937 374970 a98b69', // 克格莫
  '3a98ab 9fe2e5 155467 dcb66f 6bffff 183648 3296a9 93d6db', // 娜美
  '789750 c0c782 39523c ae7847 f89b48 203326 b5ce7b 80a164', // 努努和威朗普
  '722038 bb3b43 292030 b6996e f92835 171621 dcd6cb d9af9d', // 斯维因
  '314782 43bfff 1b2844 d2a258 32d9ff 171a2a 392b2c c08866', // 崔斯特
  '66663b c5b143 392f2f 978264 b4fa21 1d1b23 27262b 956f9d', // 刀疤
  // 四费
  '972d37 d88965 3e292a c5a26b ff6548 241923 c8c3b6 92503c', // 安蓓萨
  'c62f31 f8ded0 432830 b89864 f8bf23 272731 f3e5ce e8cb91', // 库奇
  '516243 de5c38 35312f b28b54 46f3ee 242321 e8e0d4 854c32', // 艾克
  '922233 e3374c 2c1e30 b68d77 ff1443 180f19 782237 f1c1b8', // 伊莉丝
  '344c9c e4e1d7 1e2b56 e0af60 53b6ff 161b30 432b23 d19972', // 盖伦
  '8c3436 e7c586 402931 cba362 40cfff 251e24 f1be53 eed3ad', // 黑默丁格
  '663357 ba5364 241d2e b18d64 e076ff 1a1420 2a2430 d1a699', // 希尔科
  '4b5b37 bdc35a 25352e 9e875e aded28 172323 665961 89717d', // 图奇
  'bd344f f8d9bc 39334c cea454 29acff 1b1a2d d22467 f3b7a1', // 蔚
  'b1cb32 f469de 373260 dbc176 ffafed 19152d 444ad5 fbcdb2', // 佐伊
  'd0c3ac eadfd2 49374a b3976d a5ed38 241e30 392644 996eaf', // 蒙多医生
  '344986 a6d7df 292b47 d4a356 28ebdc 141b2b 214172 9c6147', // 俄洛伊
  // 五费
  'e6d3ad 982c40 47303b c8954e 40cfff 261a29 3f2c29 d49a76', // 杰斯
  'aa3974 ee7cad 352138 b68b65 ff4fbe 1a1a2e 117fcb f2c7bf', // 金克丝
  '293e87 556dc3 181e3a d5ad67 59ceff 101327 252135 f4c9b8', // 凯特琳
  'b63c26 eaa648 473331 bb8a56 ff882d 24212b 515581 777698', // 兰博
  '852635 c64848 2a1d34 d8ac60 ff2c58 190e1c 2d1724 f6c9bf', // 乐芙兰
  '394da9 e3d2ba 202752 e1b769 659dff 13162f 242545 342b51', // 玛尔扎哈
  '4a4f54 a63442 24252b b4b0a4 31fc76 101317 283334 525754', // 莫德凯撒
  '734351 b14265 352a2f cd9e58 ef54e2 1e1a24 2a2029 a36850', // 塞薇卡
  // 六费
  '694187 b088c8 282039 ddb674 62aaff 14142a c8b49a 877d9b', // 维克托
  'e8d4ab fff4df 463134 deb353 ffe992 201620 231621 935633', // 梅尔
  '46404c a39b9c 282536 b5a894 b4ff2e 15161d 312e40 796868', // 沃里克
  // 召唤物仍保留独立配色。
  '6845d9 c3c6ff 1e205d ffd05d b086ff 17162e 5c3b84 ecab83', // 赛恩
  'be6233 ffd7a0 452b2b ffb350 3ef9ef 1c2532 874738 be8d61', // 锻炉
  '157dce 94faff 092965 ffe2a0 4decff 0e2047 249edf 72cafe'  // 畸变体
].map(row=>row.split(' ').map(hex=>'#'+hex))

const women=new Set([3,4,5,6,7,11,12,13,14,15,16,19,20,22,25,29,30,35,40,43,48,49,51,53,54,56,59,61])
const nonhuman=new Set([0,10,17,23,28,33,34,36,39,47,55,58,62,65])
const heavyweights=new Set([1,10,16,18,19,21,23,27,28,30,36,39,40,44,48,50,51,52,55,58,59,62,63])
export function palette(hero) {
  const id=skinId(hero)
  const [primary,light,dark,gold,gem,ink,hair,skin]=paints[hero]??paints[0]
  const female=women.has(hero),beast=nonhuman.has(hero)
  const heavy=heavyweights.has(hero)
  return {id,hero,female,beast,heavy,skin,hair,primary,light,dark,gold,gem,ink}
}

export function createRig(hero){
  const shape=anatomy(hero)
  const {pelvis,width,torso,leg:legScale,arm:armScale,neckZ}=shape
  const bones=[]
  function bone(name,parent,x=0,y=0,z=0){
    const b=new T.Bone()
    b.name=name;b.position.set(x,y,z)
    if(parent)parent.add(b)
    bones.push(b)
    return b
  }
  const root=bone('pivot')
  const body=bone('waist',root,0,pelvis)
  const human=hero<63&&!nonhuman.has(hero)&&![7,11,12,22,26,41,45,53].includes(hero)
  const headY=hero===53?.785:(human?(heavyweights.has(hero)?.79:.795):.84)*torso
  const head=bone('head',body,0,headY,hero===53?.014:neckZ+(human?.016:0))
  const back=bone('mantle',body,0,.47*torso,-.13*width)
  const arms=[],elbows=[],hands=[],legs=[],knees=[]
  for(const s of [-1,1]){
    const side=s===-1?'R':'L'
    const arm=bone('shoulder'+side,body,s*.212*width,hero===53?.528:.53*torso)
    arms.push(arm)
    const elbow=bone('forearm'+side,arm,0,-.27*armScale)
    elbows.push(elbow)
    hands.push(bone('weapon'+side,elbow,0,-.255*armScale))
    const leg=bone('thigh'+side,root,s*.107*width,pelvis)
    legs.push(leg)
    knees.push(bone('shin'+side,leg,0,-.415*legScale))
  }
  const hair=hero===41?bone('propeller',body,0,-.052,.576):bone('hair',head)
  const feet=knees.map((k,i)=>bone(i?'ankleL':'ankleR',k,0,-.412*legScale))
  const skirt=bone('hip cloth',root,0,pelvis)
  const tips=bone('hair ends',hair)
  const targets=[new T.Vector3(),new T.Vector3()]
  const braids=hero===53?bindBraids(tips,bone):null
  const foregrip=hero===53?bone('front grip',hands[1],0,.046,.32):null
  const wrists=hands.slice()
  if(hero===53)hands[0]=bone('support palm',wrists[0],.034,-.104,0)
  const fingers=hero===53?bone('finger curl',hands[0],-.022,-.036):null
  return {hero,wrists,braids,foregrip,fingers,root,body,head,back,hair,arms,elbows,hands,legs,knees,feet,skirt,tips,targets,bones,shape}
}

const clamp=n=>Math.max(0, Math.min(1,n))
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
const {sin,cos,PI}=Math
const longGun=new Set([5,22,47,53,54])
const turn=new T.Euler(), grip=new T.Quaternion()
const down=new T.Vector3(0,-1,0), bend=new T.Vector3(), axis=new T.Vector3()
const wrist=new T.Vector3(), support=new T.Vector3()

// Solve the triangle from shoulder to grip, with the elbow bent away from the
// ribcage. The forearm and weapon rotations are expressed in parent space.
function reach(r,i,goal) {
  const arm=r.arms[i],elbow=r.elbows[i],hand=r.wrists[i]
  const a=-elbow.position.y,b=-hand.position.y
  axis.subVectors(goal,arm.position)
  const length=Math.min(a+b-.0001,axis.length())
  const projection=(a*a+length*length-b*b)/(2*length)
  const height=Math.sqrt(Math.max(0,a*a-projection*projection))
  axis.normalize()
  if(r.hero===53&&i===1)bend.set(.32,-1,-.524)
  else if(r.hero===53)bend.set(-.86,-.71,-.94)
  else bend.set(i?.85:-.85,-1,-.35)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  bend.multiplyScalar(height).addScaledVector(axis,projection)
  arm.quaternion.setFromUnitVectors(down,bend.normalize())
  axis.multiplyScalar(length).addScaledVector(bend,-a).normalize()
  elbow.quaternion.setFromUnitVectors(down,axis).premultiply(rot.copy(arm.quaternion).invert())
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(grip)
}

// Keep the grips fixed relative to each other, sliding the entire prop within
// reach of both arms. This also handles the short operator's heavy mortar.
function bindProp(r,primary,weight=1) {
  for(let pass=0;pass<3;pass++){
    for(const i of [primary,1-primary]){
      const target=i===primary?wrist:support
      const reachLimit=-r.elbows[i].position.y-r.wrists[i].position.y-.003
      const distance=axis.subVectors(target,r.arms[i].position).length()
      // Ease into full extension while the support palm slides under the grip.
      const margin=r.hero===53&&pass===0?.028:0
      if(distance<=reachLimit-margin)continue
      const excess=distance-reachLimit
      const correction=excess<margin?(excess+margin)**2/(4*margin):excess
      axis.multiplyScalar(-correction/distance)
      target.add(axis)
      const other=i===primary?support:wrist
      other.addScaledVector(axis,weight)
    }
  }
  reach(r,primary,wrist)
  reach(r,1-primary,support)
}

const aim=new T.Quaternion(),freeHand=new T.Vector3()
const gunCarry=new Map([
  // pitch, yaw, grip (x, shoulder offset, z)
  [5, [-.68,1.26,-.078,-.345,.246]],
  [22,[.36,1.42,-.124,-.253,.263]],
  [47,[.22,1.28,-.115,-.249,.241]],
  [54,[-1.53,1.46,-.412,-.271,.205]]
])
function aimGun(r,id,clip) {
  const {width,arm,torso}=r.shape
  const {sway,wind,pulse,hit,kick,move,gait,spell}=clip
  const [incline,angle,x,y,z]=gunCarry.get(id)
  const primary=0
  const single=id===54
  const carry=1-pulse
  const lift=.022*sway+.071*move*cos(gait)
  grip.setFromEuler(turn.set(incline+lift,angle,-.08,'YXZ'))
  // Counter the torso turn at the instant of impact. Recoil is in world
  // space so a turning character still fires along the line of sight.
  aim.copy(r.body.quaternion).invert().multiply(rot.setFromEuler(
    turn.set(-.04-kick*(.16+.067*spell)+.092*wind,.016*kick,.076*kick,'YXZ')))
  grip.slerp(aim,pulse)
  const sign=primary?1:-1
  const shoulderDrop=id===54?.052:.012
  wrist.set((x*carry+sign*.142*pulse)*width,
    .53*torso+arm*(y*carry-shoulderDrop*pulse+.017*sway-.032*move+.056*wind),
    arm*(z*carry+.232*pulse-.121*kick-.061*hit))
  support.set(0,0,.32).applyQuaternion(grip).add(wrist)
  if(single){
    // Lower the free arm to the belt once the gun has settled.
    freeHand.set(.187*width,.123+.04*move,.147)
    support.lerp(freeHand,carry*carry)
  }
  bindProp(r,primary,single?pulse:1)
  if(single){
    const hand=r.hands[1-primary]
    hand.quaternion.slerp(rot.identity(),carry)
  }
}

// The launcher lies across the left shoulder. Aim it in the horizontal
// plane first, then draw the support hand under the foregrip in a low arc.
function shoulderLauncher(r,clip){
  const {pulse,wind,move,gait,kick,spell,sway,hit,recover}=clip
  const idle=1-pulse
  const carry=move*idle,forward=carry*cos(gait)
  const inverse=aim.copy(r.body.quaternion).invert()
  grip.setFromEuler(turn.set(-.57*idle-.04-.144*kick-.052*spell*kick+.021*sway-.025*forward,
    .723*idle*idle+.025*sway+.044*wind,-.089*idle+.053*kick,'YXZ')).premultiply(inverse)
  // Raise the stock off the shoulder on each stride. Keep the barrel outside
  // the upper arm while drawing it forward into the firing position.
  wrist.set(.352*idle+.332*pulse+.026*wind+.157*carry,
    .601*idle+.426*pulse+.011*sway+.048*carry+.035*wind-.013*carry*sin(2*gait),
    .047*idle+.194*pulse-.042*kick-.039*sin(PI*pulse)-.043*hit+.036*carry+.017*forward).applyQuaternion(inverse)
  r.foregrip.rotation.x=1.39*(1-smooth(pulse/.68))
  r.fingers.rotation.z=.086+.065*sway+.947*smooth((pulse-.49)/.41)
  const cup=rot.setFromEuler(turn.set(-Math.PI/2,0,0))
  // Solve for the wrist first. The palm lies one hand-length ahead on the
  // foregrip and the four fingertips turn inwards around the cylinder.
  support.copy(r.hands[0].position).applyQuaternion(cup).negate()
  support.z+=.32
  support.applyQuaternion(grip).add(wrist)
  freeHand.set(-.117+.016*sway-.08*carry,-.529+.103*carry+.074*recover,
    .088+.01*sway-.152*forward+.132*wind+.143*recover).applyQuaternion(inverse).add(r.arms[0].position)
  // Finish the lateral reach below the handle, then slide the palm up
  // its axis. Release reverses the same path before the grip folds.
  const progress=clamp(pulse/.90),swing=(1-progress)**2*(1+1.43*progress)
  const arc=sin(PI*progress)*(1-smooth((pulse-.62)/.28))
  const slide=smooth((pulse-.50)/.33)*(1-smooth((pulse-.83)/.17))
  support.lerp(freeHand,swing)
  support.x-=.079*arc
  support.y-=.057*arc
  support.add(axis.set(0,-.089*slide,0).applyQuaternion(grip))
  bindProp(r,1,pulse)
  r.wrists[0].quaternion.multiply(rot.setFromEuler(turn.set(-Math.PI/2,0,0)))
  r.wrists[0].quaternion.slerp(rot.setFromEuler(turn.set(-.03,.079,-.013)),swing)
}

const rot=new T.Quaternion()
const alternating=new Set([2,14,15,17,18,21,28,33,36,40,48,62])
const hunched=new Map([[10,.21],[11,.124],[23,.127],[33,.29],[47,.42],[50,.25],[62,.48]])
const counterpose=new Set([3,4,6,13,15,19,20,24,25,29,35,43,49,54,56,61])
const reversed=new Set([4,6,7,9,14,16,20,26,29,31,32,35,39,43,45,46,49,54,59,61])
export const jointCount=19

export function pose(r,p,kind,state){
  const {time=0,move=0,hit=0,fall=0,stun=false,phase=0,action=0,cast=false}=state
  const id=p.hero
  const speed=p.heavy?1.93:2.34
  const sway=sin(time*speed+phase),breath=sin(time*speed+phase-.63)
  const gait=state.gait??(time*PI*(p.heavy?3.27:3.88)+phase)
  const c=clamp(action)
  const envelope=(a,b,end)=>smooth(c/a)*(1-smooth((c-b)/(end-b)))
  const wind=envelope(.218,.22,.393)
  const strike=envelope(.4,.414,1)
  const pulse=envelope(.35,.46,1)
  const kick=smooth((c-.34)/.094)*(1-smooth((c-.434)/.31))
  const recover=sin(PI*smooth((c-.46)/.54))
  const spell=cast?pulse:0
  const shooting=longGun.has(id)
  const blade=kind==='sword'||kind==='shield'
  const melee=blade||kind==='fist'
  const side=state.offHand&&alternating.has(id)?-1:1
  const clip={move,wind,strike,pulse,spell,recover,kick,hit,phase,time,sway,gait,side,melee}
  const stance=bearing(id,clip)
  if(stance)clip.hip=stance.hip
  const facing=reversed.has(id)?1:-1
  const balletic=counterpose.has(id)
  const ready=shooting?(id===53?.21:id===54?.155:-.359):facing*(balletic?.31:melee?.246:.183)
  const sweep=blade?.87:melee?.53:.35
  const lower=hunched.get(id)??0
  const jog=move*cos(gait)
  const landing=move*sin(gait)
  const stepTurn=jog*(shooting?.079:.168)
  let yaw=ready+.042*sway+stepTurn+side*(wind-strike)*sweep
  if(shooting)yaw=ready*(1-pulse)+(id===53?.79:-.79)*pulse+stepTurn+.039*sway
  if(stance)yaw+=stance.turn
  const lunge=id===15?-.36:melee?.285:.094
  const tilt=lower+(stance?.lean??0)+.016*breath+.185*move+strike*lunge-.191*wind-hit*.29+(stun?.34:0)
  const roll=(stance?.tip??0)+(balletic?.068:.026)*facing+.018*sway+.038*landing+.079*side*(recover-wind)+hit*.11
  r.root.position.set(0,0,0)
  r.root.rotation.set(-fall*1.31,0,fall*.543)
  r.body.rotation.set(tilt,yaw,roll,'YXZ')
  footwork(r,p,clip)
  const look=sin(time*1.07+phase)*.079+sin(time*2.11+phase)*.033
  r.head.rotation.set(-.058-.68*tilt+.029*breath+hit*.195-.059*strike+(stun?.48:0),
    -.79*yaw+look*(1-pulse),-.71*roll+.036*sway,'YXZ')
  r.back.rotation.set(.02+.038*sway+.215*move+.13*wind+.087*recover,.063*breath-.089*jog,.05*sway)
  if(id===41)r.hair.rotation.set(0,0,time*22)
  else r.hair.rotation.set(.065+.058*sin(time*speed+phase-.93)+.207*move+.15*recover,
    .068*sway+.087*jog+.14*side*(wind-recover),.042*breath-.043*landing)
  r.tips.rotation.set(.056*sin(time*speed+phase-1.64)+.263*move+.126*wind,
    .12*breath-.14*recover,.142*sin(time*speed+phase-1.32)-.17*landing)
  if(stance){
    r.head.rotation.x+=stance.head
    r.head.rotation.y+=stance.look
    r.head.rotation.z+=stance.recoil
    r.back.rotation.y+=stance.follow
    if(id!==41){
      r.hair.rotation.z-=.64*stance.recoil
      r.tips.rotation.y+=stance.follow-stance.look*.33
    }
  }
  if(id===53){
    const stand=(1-move)*(1-pulse)
    r.body.rotation.set(-.129*stand+.061*move+.059*pulse-.065*wind-.078*kick-hit*.15,
      .602+.16*pulse+.023*sway+.082*jog,.242*stand+.041*pulse+.018*breath+.04*landing,'YXZ')
    r.head.position.y=.785-.014*stand
    r.head.quaternion.copy(r.body.quaternion).invert().multiply(rot.setFromEuler(turn.set(
      -.488*stand-.03+.045*move+.078*pulse+.021*breath+(stun?.48:0),
      .15*stand+.044*sway,.416*stand+.031*breath-.052*pulse,'ZXY')))
    r.hair.rotation.set(.042*breath-.192*move+.051*landing-.128*recover,
      .035*sway+.046*jog,.022*breath-.041*recover)
    r.tips.quaternion.copy(r.body.quaternion).multiply(r.head.quaternion).multiply(r.hair.quaternion).invert()
    r.tips.quaternion.multiply(rot.setFromEuler(turn.set(.037+.249*move+.071*recover, .033*breath, .032*sway-.067*landing)))
    shoulderLauncher(r,clip)
    return poseBraids(r,clip,c)
  }
  if(shooting)return aimGun(r,id,clip)
  for(let i=0;i<2;i++){
    const arm=r.arms[i],elbow=r.elbows[i],wrist=r.hands[i]
    const m=gesture(clip,id,kind,i)
    arm.rotation.set(m.pitch,m.yaw,m.spread,'YZX')
    elbow.rotation.set(m.bend,0,0)
    wrist.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert()
    wrist.quaternion.multiply(rot.setFromEuler(turn.set(m.wrist,m.yaw+m.twist,m.roll,'YXZ')))
  }
  if(id===44)gripSword(r,clip)
}

function gripSword(r,clip){
  const {wind,strike,move,gait,sway}=clip
  // The pommel sits between the palms. Draw the blade overhead and finish
  // forward, releasing the tip from its resting position near the ground.
  const angle=2.915-3.57*wind-1.63*strike-.87*move
  grip.setFromEuler(turn.set(angle,.23+.36*wind+.92*strike,.03+.43*wind,'YXZ'))
  wrist.set(-.043+.31*wind,.37+.422*wind+.042*strike+.013*sway,.396-.11*wind+.05*move*cos(gait))
  support.set(0,-.125,0).applyQuaternion(grip).add(wrist)
  bindProp(r,0)
}
