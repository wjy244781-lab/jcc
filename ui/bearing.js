// Pose measurements in radians. Yaw and cant describe the silhouette of the
// shoulders, pitch and gaze the final head carriage, last column the hip lead.
// The painted figures are in 01..63 order. Do not drive Jinx's dedicated rig.
const postures=[
  // 1
  [.08,.035,.16,.08,0],[-.13,-.06,-.05,.08,.017],[.16,.083,-.12,-.11,-.025],
  [-.19,-.075,-.06,.12,.027],[.13,.059,-.126,-.132,-.019],[-.08,.059,-.094,.104,-.011],
  [.18,-.069,-.11,-.081,.017],[-.11,.105,.046,.091,-.02],[-.1,.06,.095,.133,.018],
  [.135,.061,.026,-.087,-.011],[-.14,-.094,.073,.06,.017],[.13,-.13,.12,-.15,-.02],
  [-.18,-.11,.016,.08,.025],[.146,.098,-.112,-.124,-.038],
  // 2
  [-.2,.094,.048,.138,.032],[-.14,-.072,-.114,.081,.03],[.115,-.066,-.068,-.087,-.009],
  [-.19,-.14,.112,.13,0],[.172,.05,-.079,-.16,-.018],[-.12,.07,.018,.124,.022],
  [.14,.039,-.115,-.117,-.028],[-.18,-.054,.035,.13,.018],[-.09,.057,-.02,.098,-.01],
  [.11,-.03,.066,-.09,0],[-.13,-.069,-.119,.088,.01],[.17,.107,-.068,-.102,-.019],
  [.14,.056,.058,-.147,-.014],
  // 3
  [-.126,.061,.019,.074,.021],[.075,-.043,.081,-.082,-.012],[.169,.083,-.069,-.114,0],
  [-.14,.069,-.019,.103,-.023],[.22,.097,-.11,-.167,-.031],[-.17,-.088,-.055,.159,.012],
  [.125,-.087,.134,-.084,-.024],[-.106,.049,.011,.128,.016],[.18,.108,-.095,-.073,0],
  [-.118,-.065,.062,.077,.018],[.146,.049,-.103,-.085,-.009],[-.15,-.093,-.131,.124,.021],
  [-.17,.046,.081,.148,.009],
  // 4
  [.13,-.084,-.088,-.104,-.013],[-.085,.025,.025,.108,0],[-.19,.091,.019,.142,.023],
  [.191,.083,-.058,-.168,-.031],[-.094,-.015,-.115,.109,.008],[.13,.04,-.096,-.147,-.015],
  [-.126,.054,-.037,.129,.016],[.052,-.085,.062,-.07,-.016],[.155,-.107,.035,-.091,-.025],
  [-.178,.129,-.151,.196,.022],[-.143,.074,.035,.101,.016],[.15,-.047,-.051,-.08,.021],
  // 5 and 6
  [-.21,.058,-.119,.16,.025],null,[-.08,.041,-.073,.085,-.016],[-.072,-.043,.019,.083,.005],
  [.2,.078,-.121,-.151,-.021],[-.18,-.074,.017,.075,0],[-.12,-.04,-.028,.086,.011],
  [.19,.1,-.062,-.152,-.031],[-.083,-.056,.009,.067,0],[.165,-.093,-.14,.141,-.022],
  [-.15,-.123,.123,.064,.018]
]
const fixed=new Set([0,17,23,28,34,41,55,58])
const predator=new Set([10,33,36,39,47,50,62])
const poised=new Set([3,4,6,13,15,19,20,24,29,35,43,54,56,57,60,61])
const marksman=new Set([5,22,47,54])
export function bearing(id,clip){
  const row=postures[id]
  if(!row)return null
  const [yaw,roll,nod,look,hip]=row
  const {time,phase,pulse,move,wind,strike,recover,spell,gait}=clip
  const stand=(1-move)*(1-pulse)
  const phase2=time*1.12+phase
  // The eyes acquire a target first. Neck, shoulders and then mantle follow.
  const t=(time+phase*.19)%6.36
  const ramp=(t,d)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t/d)))
  const glance=ramp(t-1.84,.24)-ramp(t-2.56,.32)-.72*(ramp(t-4.98,.23)-ramp(t-5.39,.38))
  const slow=fixed.has(id),cat=predator.has(id),mage=poised.has(id),gun=marksman.has(id)
  const pendulum=Math.sin(phase2-.61)*stand
  const transfer=(slow?.006:cat?.026:mage?.019:.013)*pendulum
  const reach=cat?.19:mage?-.058:slow?.021:.036
  return {
    hip:hip*stand+transfer,
    turn:yaw*stand+.6*transfer+(gun?0:.055*wind-.065*strike+.021*recover),
    tip:roll*stand-.89*transfer+.044*move*Math.sin(gait-.42),
    lean:(cat?.067:mage?-.049:0)*stand+reach*strike-(cat?.088:.042)*wind,
    head:nod*stand-.33*reach*strike-.14*transfer+(cat?.102:-.061)*wind+.04*recover,
    look:look*stand+glance*(slow?.061:.135)*stand+.025*Math.sin(phase2-.33)*stand,
    recoil:Math.sin(phase2-1.17)*.043*stand+.06*spell-.08*recover,
    follow:.085*Math.sin(gait-.89)*move+.14*transfer-.076*recover
  }
}
