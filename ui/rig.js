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
  const head=bone('head',body,0,.84*torso,neckZ)
  const back=bone('mantle',body,0,.47*torso,-.13*width)
  const arms=[],elbows=[],hands=[],legs=[],knees=[]
  for(const s of [-1,1]){
    const side=s===-1?'R':'L'
    const arm=bone('shoulder'+side,body,s*.212*width,.53*torso)
    arms.push(arm)
    const elbow=bone('forearm'+side,arm,0,-.27*armScale)
    elbows.push(elbow)
    hands.push(bone('weapon'+side,elbow,0,-.255*armScale))
    const leg=bone('thigh'+side,root,s*.107*width,pelvis)
    legs.push(leg)
    knees.push(bone('shin'+side,leg,0,-.415*legScale))
  }
  const hair=hero===41?bone('propeller',body,0,-.052,.576):bone('hair',head)
  return {root,body,head,back,hair,arms,elbows,hands,legs,knees,bones,shape}
}

const clamp=n=>Math.max(0, Math.min(1,n))
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
const {sin,cos,PI}=Math
const robes=new Set([6,56,61])
const floating=new Set([6,17,29,35,41,57,60,65])
const longGun=new Set([5,22,47,53,54])
const paired=new Set([2,14,17,40])
const diving=new Set([12,14,15,21,40,42,48,62])
const turn=new T.Euler(), grip=new T.Quaternion()
const down=new T.Vector3(0,-1,0), bend=new T.Vector3(), axis=new T.Vector3()
const wrist=new T.Vector3(), support=new T.Vector3()

// Solve the triangle from shoulder to grip, with the elbow bent away from the
// ribcage. The forearm and weapon rotations are expressed in parent space.
function reach(r,i,goal) {
  const arm=r.arms[i],elbow=r.elbows[i],hand=r.hands[i]
  const a=-elbow.position.y,b=-hand.position.y
  axis.subVectors(goal,arm.position)
  const length=Math.min(a+b-.0001,axis.length())
  const projection=(a*a+length*length-b*b)/(2*length)
  const height=Math.sqrt(Math.max(0,a*a-projection*projection))
  axis.normalize()
  bend.set(i?.85:-.85,-1,-.35)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  bend.multiplyScalar(height).addScaledVector(axis,projection)
  arm.quaternion.setFromUnitVectors(down,bend.normalize())
  axis.multiplyScalar(length).addScaledVector(bend,-a).normalize()
  elbow.quaternion.setFromUnitVectors(down,axis).premultiply(rot.copy(arm.quaternion).invert())
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(grip)
}

function aimGun(r,wind,release,sway,stride,hit,focus) {
  const {width,arm,torso}=r.shape
  const pitch=.28-.3*focus-.15*release+.07*wind+.03*sway+.06*stride
  const yaw=.84-.15*focus
  grip.setFromEuler(turn.set(pitch,yaw,-.12+.12*focus,'YXZ'))
  wrist.set(-.112*width,.53*torso+arm*(-.19+.208*focus+.017*sway-.03*stride),
    arm*(.184+.064*focus-.125*release-.085*hit))
  support.set(0,0,.32).applyQuaternion(grip).add(wrist)
  reach(r,0,wrist)
  reach(r,1,support)
}

const rot=new T.Quaternion()
// Clip envelopes return to the current gait, including for a cast that ends
// mid-stride. Sample using replay time so a paused frame is reproducible.
export function pose(r,p,kind,state){
  const {time:t=0,move=0,hit=0,fall=0,stun=false,phase=0,action=0,cast=false}=state
  const id=p.hero
  const {pelvis}=r.shape
  const sway=sin(t*2.25+phase),breath=sin(phase+t*3.07)
  const gait=state.gait??(t*5*PI+phase)
  const step=sin(gait)*move
  const c=clamp(action)
  const wind=smooth(c/.235)*(1-smooth((c-.235)/.17))
  const strike=smooth((c-.22)/.18)*(1-smooth((c-.445)/.555))
  const pulse=smooth(c/.32)*(1-smooth((c-.46)/.54))
  const recovery=sin(PI*smooth((c-.45)/.55))
  const spell=cast?pulse:0
  const shooting=longGun.has(id)
  const caster=kind==='magic'||kind==='staff'
  const rush=diving.has(id)?spell:0
  const alternate=state.offHand&&(paired.has(id)||kind==='fist'||id===15)
  const side=alternate?-1:1
  const stance=p.heavy?.204:p.female?.095:.138
  const hover=floating.has(id)
  const bendForward=id===62?.42:[10,33,47,50].includes(id)?.19:0
  const lift=hover?.079+.045*sway:0
  const twist=shooting||kind==='gun'?.11:caster?.3:kind==='fist'?.38:.79
  const yaw=shooting?-.72:p.female?-.17:.065
  const tip=.02+move*.15+strike*(id===15?-.26:caster?.1:.19)-wind*.155-hit*.22+(stun?.26:0)
  const drift=(.027*breath-step*.05+hit*.085+(stun?.13*sway:0))
  r.root.position.set(step*.032,lift+spell*.06+rush*.12,0)
  r.root.rotation.set(-fall*1.21,0,fall*.47)
  r.body.rotation.set(tip+bendForward,yaw+sway*.03+step*(shooting?.06:.15)+side*(wind-strike)*twist,
    (p.female?.052:0)+drift+side*(.065*recovery-.08*wind),'YXZ')
  r.body.position.y=pelvis+.013*breath-.036*wind-.019*move-.026*hit
  r.head.rotation.set(-.05-.65*bendForward+.027*sway+hit*.16-strike*.09+(stun?.34:0),
    -.73*r.body.rotation.y+sin(t*1.58+phase)*.068,-r.body.rotation.z*.72)
  r.back.rotation.set(.055+.044*sway+.34*move+.15*wind+.1*recovery,.078*breath-.09*step,.082*sway)
  if(id===41)r.hair.rotation.set(0,0,t*15)
  else r.hair.rotation.set(.056+.06*sin(t*2.25+phase-.9)+.19*move+.144*recovery,
    .073*sway+.11*step+.18*side*(wind-recovery),.042*breath-.06*step)
  let supportHeight=0
  for(let i=0;i<2;i++){
    const s=i*2-1, lead=i===(alternate?1:0), stride=step*s
    const knee=hover?.06*move:Math.max(0,-cos(gait)*s)*move*.78
    const lean=(shooting?.27:p.female?.155:.11)*(1-.74*move)
    const strideAngle=hover?.13:robes.has(id)?.24:.455
    const kick=lead&&id===15
    r.legs[i].rotation.set(-lean*s-strideAngle*stride-knee*.56-(kick?1.69:lead?.29:.035)*strike-(kick?.92:.09)*wind-.38*rush,
      -s*.16,s*(stance+.052*wind))
    r.knees[i].rotation.x=.105+knee+(kick?1.24:.22)*wind+(lead&&!kick?.22:0)*strike+.61*rush
    if(robes.has(id)){
      r.legs[i].rotation.x*=.55
      r.knees[i].rotation.x*=.45
    }
    const hip=r.legs[i].rotation.x,shin=hip+r.knees[i].rotation.x
    supportHeight=Math.max(supportHeight,.415*cos(hip)+.525*cos(shin)+.11*Math.max(0,sin(shin)))
    if(shooting)continue
    let shoulder=lead?-.21:.04,elbow=lead?-.74:-.34,spread=s*(.29+stance),armYaw=0
    let pitch=0,roll=s*.1
    if(kind==='gun'&&!lead){
      shoulder=.03-.41*pulse
      elbow=-.52
      pitch=.25
    }else if(kind==='gun'||kind==='bow'){
      shoulder=lead?-.77-.75*pulse:-.53-.13*pulse
      elbow=lead?-.47+.46*pulse:-1.03-.93*wind
      armYaw=lead?-.12:-.53
      spread+=s*(.19*wind+(lead?.24:0))
      pitch=.18-.2*pulse-.13*strike
    }else if(caster){
      const raised=lead||kind==='magic'
      shoulder=raised?-.25-.96*strike-.36*wind:.12-1.21*spell
      elbow=raised?-.91-.49*wind+.68*strike:-.43-.2*spell
      spread=s*((raised?.47:.32)+.65*wind+.46*spell)
      if(kind==='magic'){
        spread+=s*.31*(1-pulse)
        elbow-=.36*(1-pulse)
      }
      if(id===61||id===57||id===24){
        const quiet=1-pulse
        const lift=sin(phase+t*2.06+s*1.3)
        shoulder+=quiet*((lead?.26:-.08)+lift*.1)
        elbow+=quiet*(lead?.43:-.33)
        spread+=s*quiet*((lead?.47:.2)+.13*lift)
        armYaw=s*(.25*quiet+.3*wind-.32*strike)
      }
      pitch=kind==='staff'?.55*strike-.25*wind:-.13-.55*pulse
      roll+=s*.11*spell
      if(kind==='staff'&&lead)roll-=.29*pulse
    }else if(kind==='fist'){
      shoulder=lead?-.39+.64*wind-1.16*strike:-.3-.17*strike
      elbow=lead?-1.34+1.27*strike:-1.21
      spread+=s*(.27*wind-.29*strike)
      pitch=-.08*wind+.07*strike
      if(id===62){shoulder+=.38;elbow+=.62}
    }else if(id===15){
      shoulder+=s*.7*strike
      spread+=s*.77*pulse
    }else if(lead){
      shoulder+=.51*wind-1.13*strike
      elbow+=.51*strike-.65*wind
      spread+=s*(.84*wind-.25*strike)
      armYaw=-s*(.75*strike-.55*wind)
      pitch=1.28*strike-.93*wind+.16*recovery
      roll+=s*(.37*wind-.19*strike)
    }else{
      spread+=s*(.41*pulse+.25*spell)
      shoulder+=.26*strike-.28*wind
      if(kind==='shield'){elbow=-.91;shoulder-=.85*spell}
      if(paired.has(id)){elbow=-.62;pitch=.2+.93*spell}
    }
    shoulder+=.039*sway+.37*stride+hit*.18
    spread+=s*(.031*breath+.15*hit)
    r.arms[i].rotation.set(shoulder,armYaw,spread,'YZX')
    r.elbows[i].rotation.set(elbow,0,0)
    const hand=r.hands[i]
    hand.quaternion.copy(r.arms[i].quaternion).multiply(r.elbows[i].quaternion).invert()
    hand.quaternion.multiply(rot.setFromEuler(turn.set(pitch+.027*sway,armYaw,roll,'YXZ')))
  }
  if(!hover)r.root.position.y+=move*r.shape.leg*(supportHeight-.94)
  if(shooting)aimGun(r,wind,strike,sway,step,hit,pulse)
}
