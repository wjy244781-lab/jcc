// Rest angles read from the full-body plates, in radians. Shoulders are
// measured from vertical; the last two components orient the held prop.
const loose=[.08,-.23,.13,.02,.14]
const belt=[.29,-1.11,.48,-.1,.26]
const fist=[-.115,-.79,.24,-.08,.06]
const ready=[.15,-.49,.27,.16,.16]
const high=[-.18,-1.72,.63,.02,.18]
const thrower=[.07,-1.51,.89,0,.18]
const grounded=[-.21,-.53,.37,-.19,.22]
const wand=[-.19,-.74,.42,.06,.05]
const claw=[.08,-.41,.35,-.13,.29]
const shoulder=[.08,-.88,.48,-.38,.37]
const poses=[
  [ready,ready],[grounded,ready],[shoulder,ready],[loose,thrower],
  [wand,belt],[ready,belt],[loose,high],[[-.08,-1.43,.04,-.09,0],fist],
  [loose,loose],[fist,high],[shoulder,claw],[loose,loose],
  [fist,[-.14,-1.78,.22,-.6,.18]],[thrower,loose],[ready,claw],[belt,loose],
  [[-.07,-.4,.24,1.92,.17],fist],[claw,claw],[ready,ready],[grounded,loose],
  [grounded,belt],[ready,ready],[ready,belt],[ready,high],
  [claw,high],[[-.38,-.94,.48,-.83,.32],loose],[high,high],[loose,fist],
  [ready,ready],[claw,high],[wand,belt],[loose,high],
  [[-.34,-.54,.4,1.56,.25],high],[claw,claw],[ready,ready],[wand,thrower],
  [claw,fist],[claw,loose],[high,belt],[grounded,belt],
  [claw,claw],[fist,fist],[shoulder,loose],[loose,high],
  [grounded,grounded],[loose,high],[loose,high],[ready,fist],
  [ready,ready],[loose,high],[[-.25,-.41,.39,2.27,.14],ready],[ready,ready],
  [grounded,belt],[ready,fist],[ready,belt],[ready,ready],
  [wand,thrower],[thrower,thrower],[grounded,ready],[loose,claw],
  [wand,thrower],[[.03,-1.09,.65,-.33,.04],high],[claw,claw]
]
const {sin,cos}=Math
const paired=new Set([2,14,17,40])
const raised=new Set([6,13,24,29,38,43,45,46,49,56,57,60,61])
const straightBlade=new Set([1,10,16,19,30,32,42,44,50,52,58])

export function gesture(clip,id,kind,i){
  const {move,gait,wind,strike,pulse,spell,recover,hit,phase,time,side}=clip
  const s=i*2-1,lead=s===-side
  const stride=cos(gait)*s*move
  const idle=sin(time*2.18+phase+s*.891)
  const shift=sin(time*1.89+phase+.64*s)
  const rest=poses[id]?.[i]??ready
  let [pitch,bend,spread,wrist,roll]=rest
  let yaw=0,twist=0
  if(rest===belt){
    yaw=-.768*s
    pitch=.41
    bend=-1.32
  }
  if(rest===thrower||rest===high)yaw=s*.37
  if(id===7&&i===1)yaw=-.68
  if(id===7&&i===0)yaw=.47
  if(id===61&&i===1){spread=.71;bend=-2.08}
  if(id===57){bend-=.07;spread-=.11}
  if(id===35&&i===1){pitch=.22;bend=-.48}
  if(id===29&&i===1){spread=.92;bend-=.37}
  if(id===11)spread+=.04*idle
  if(id===49){spread+=i?.28:.62;pitch+=.27}
  if(id===62){pitch-=.22;spread+=.19;bend+=.08}
  const swing=straightBlade.has(id)||kind==='staff'?.21:.49
  pitch+=.049*idle+swing*stride+hit*.28
  spread+=.032*shift+.07*move+.16*hit
  bend+=.052*shift-.26*move
  wrist+=.029*idle+.08*stride
  if(kind==='magic'||kind==='staff'||id===3){
    const focus=raised.has(id)?1:0
    const active=lead||focus||id===3
    const effect=active?pulse:spell
    const open=spell*(.58+focus*.26)
    pitch+=(-1.36-pitch)*effect+.32*wind+recover*.14
    bend+=(-.13-bend)*effect-.52*wind+.12*recover
    yaw+=s*(.38*wind-.25*strike)
    spread+=.51*wind+open-.38*strike
    wrist+=(kind==='staff'&&lead?1.03:-.51)*strike-.34*wind
    roll+=.25*wind+.11*spell
    if(id===3||id===61||id===57){
      spread+=.25*idle*(1-pulse)
      pitch+=.115*shift
      twist+=s*.24*shift
    }
    if(id===38&&lead)twist-=1.21*strike
    if(id===37&&lead)spread+=.47*strike
  }else if(kind==='fist'||id===15){
    if(id===15){
      spread+=.83*pulse
      pitch+=s*(wind-.76*strike)*side
      bend-=.64*wind
    }else if(lead){
      pitch+=.53*wind+(-1.56-pitch)*strike
      bend+=(-1.82-bend)*wind+(-.07-bend)*strike
      spread+=.37*wind+(.105-spread)*strike
      twist+=.82*strike
      wrist-=.58*strike
      if(id===62||id===33||id===59){
        spread+=1.21*wind+.31*strike
        yaw-=s*.59*strike
        wrist-=.8*wind+.46*strike
        roll+=.96*wind-.61*strike
      }
    }else{
      pitch-=.49*wind-.25*strike
      bend-=.68*pulse+.47*wind
      spread+=.46*strike
      if(id===28||id===48) pitch-=1.25*spell
    }
  }else if(kind==='gun'){
    const amount=lead?pulse:spell
    pitch+=(-1.41-pitch)*amount-.18*strike
    wrist+=(-.12-wrist)*amount-.24*strike
    bend+=(-.21-bend)*amount-.38*strike
    spread+=.24*wind-.11*pulse
  }else if(lead){
    const heavy=straightBlade.has(id)
    const cross=paired.has(id)||id===32
    pitch+=(-1.09-pitch)*wind+(-1.39-pitch)*strike
    bend+=(-1.21-bend)*wind+(-.12-bend)*strike
    spread+=(1.33-spread)*wind+(.12-spread)*strike+.32*recover
    yaw+=s*(.51*wind-.67*strike)
    wrist+=(-1.14-wrist)*wind+((heavy?1.24:1.72)-wrist)*strike+.32*recover
    roll+=.68*wind-(cross?1.49:.82)*strike
    twist-=s*.73*strike
  }else{
    pitch-=.64*wind-.46*strike
    spread+=.44*strike+.16*wind
    bend-=.56*wind
    roll+=.27*pulse
    if(kind==='shield'){pitch-=1.08*spell;spread-=.15*pulse}
    if(paired.has(id))wrist+=1.28*spell
  }
  // Return the hand to its individual resting pose only after follow-through.
  // The two-handed weapons have a separate IK target in rig.js.
  const restWeight=(1-pulse)*(1-.77*move)
  const trail=sin(time*1.17+phase-.47*s)
  if(rest===loose||rest===claw){
    bend+=restWeight*(.039*trail-.055)
    twist-=restWeight*s*(.106+.088*shift)
    roll+=restWeight*(.046*idle-.051*trail)
  }
  if(rest===thrower||rest===high){
    const float=restWeight*(.61+.39*trail)
    pitch-=.135*float
    bend-=.099*float
    twist+=s*(.155*trail+.18)*restWeight
    roll+=.102*float
  }
  if(id===17)wrist+=(2.38-1.18*wind)*(1-pulse)
  if(id===2){yaw+=s*.41*restWeight;wrist+=restWeight*(i?.41:-.71)}
  if(id===3&&i===1){bend-=.39*restWeight;spread+=.19*restWeight}
  if(id===4&&!i){roll-=.22*(1-pulse);spread+=.09*restWeight}
  if(id===20&&!i)roll-=.19*(1-pulse)
  if(id===9&&i===0){bend-=1.03*restWeight; yaw+=.59*restWeight}
  if(id===21||id===48){bend-=(i?.17:.49)*restWeight;spread+=.071*restWeight}
  if(id===24&&i===1)spread+=.23*restWeight
  if(id===27||id===28||id===36)spread+=(i?.143:.094)*restWeight
  if(id===31&&i===1){twist+=.44*restWeight;bend-=.249*restWeight}
  if(id===37&&!i){spread+=.28*restWeight;wrist-=.35*restWeight}
  if(id===40)wrist+=(2.23-1.1*wind)*(1-pulse)
  if(id===42&&!i){wrist-=.25*restWeight;roll-=.43*restWeight}
  if(id===46&&i){bend-=.42*restWeight;spread+=.17*restWeight}
  if(id===49&&i){bend-=.36*restWeight;spread+=.34*restWeight}
  if(id===52&&!i){roll-=.24*restWeight;wrist+=.23*restWeight;spread+=.18*restWeight}
  if(id===56&&i)spread+=.32*restWeight
  if(id===57){spread+=.22*restWeight;twist-=s*.26*restWeight}
  if(id===58&&!i){roll-=.26*restWeight;wrist+=.26*restWeight}
  if(id===59&&i){bend+=.225*restWeight;spread-=.13*restWeight}
  if(id===60&&!i){roll-=.18*restWeight;pitch-=.28*restWeight}
  if(id===61&&i){spread+=.164*restWeight;bend-=.23*restWeight}
  if(id===62){
    spread+=.097*restWeight
    wrist-=.35*restWeight
    bend+=(i?-.16:.19)*restWeight
    yaw+=s*.16*restWeight
  }
  return {pitch,bend,spread:s*spread,wrist,yaw,roll:s*roll,twist}
}
