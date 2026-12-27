import { Euler, Quaternion, Vector3 } from 'three'

const {sin,cos,PI}=Math
const hover=new Set([6,17,35,41,57,60,65])
const robes=new Set([6,56,61])
const support=new Set([23,29,41])
const mechanical=new Set([0,28,33,55])
const short=new Set([7,11,22,26,34,36,45])
const poseAngle=new Euler()
const orientation=new Quaternion()
const joint=new Vector3()
const direction=new Vector3()
const down=new Vector3(0,-1,0)

// Side of the loaded hip, distance between the heels, lead foot and knee bend.
// Positive fore/aft distances place the character's left foot in front.
const stances=[
  [0,.15,0,.035], [-1,.17,.17,.052], [1,.15,-.16,.026], [-1,.12,.16,.023],
  [-1,-.014,.18,.012], [1,.135,-.12,.012], [0,.05,.09,.014], [1,.092,-.14,.02],
  [1,.095,-.17,.032], [-1,.058,.155,.014], [1,.16,-.205,.12], [-1,.125,.068,.02],
  [-1,.142,.13,.045], [1,.015,-.13,.02], [1,.155,-.17,.076], [-1,.092,.108,.008],
  [1,.13,-.153,.016], [0,.08,.18,.055], [-1,.174,.13,.045], [-1,.104,.129,.016],
  [1,.052,-.14,.01], [1,.158,-.14,.041], [-1,.14,.18,.068], [0,.11,.015,.02],
  [-1,.042,.13,.007], [1,.147,-.16,.039], [-1,.185,.111,.085], [-1,.13,.18,.078],
  [1,.109,-.099,.055], [0,.06,0,.03], [1,.14,-.18,.037], [-1,.075,.147,.013],
  [-1,.19,.193,.065], [1,.16,-.185,.09], [1,.114,-.077,.09], [0,.08,.09,.01],
  [-1,.111,.1,.093], [-1,.118,.088,.018], [1,.082,-.178,.018], [1,.142,-.143,.036],
  [-1,.162,.115,.026], [0,.045,0,.03], [1,.143,-.174,.068], [1,.042,-.183,.018],
  [-1,.149,.124,.025], [-1,.102,.108,.028], [1,.028,-.17,.012], [-1,.138,.2,.181],
  [1,.145,-.178,.064], [1,.067,-.113,.035], [1,.195,-.12,.102], [-1,.159,.185,.048],
  [-1,.093,.156,.022], [1,.104,-.177,.024], [-1,.114,.132,.018], [0,.15,.09,.074],
  [-1,.042,.148,.01], [1,.027,-.15,.012], [-1,.197,.146,.074], [1,.111,-.164,.031],
  [-1,.017,.118,.023], [1,.045,-.126,.012], [1,.135,-.18,.152]
]

// Solve a two-link leg towards the desired ankle, with the knee tracking the
// toe. The boot has its own orientation so the planted sole stays horizontal.
function plant(r,i,dx,dy,dz,turn,roll,kneeTurn=turn){
  const thigh=r.legs[i],shin=r.knees[i],foot=r.feet[i]
  const upper=-shin.position.y,lower=-foot.position.y
  direction.set(dx,dy,dz)
  const length=Math.min(upper+lower-.00001,direction.length())
  direction.normalize()
  const q=(length*length+upper*upper-lower*lower)/(2*length)
  joint.set(sin(kneeTurn),0,cos(kneeTurn))
  joint.addScaledVector(direction,-joint.dot(direction)).normalize()
  joint.multiplyScalar(Math.sqrt(Math.max(0,upper*upper-q*q))).addScaledVector(direction,q)
  thigh.quaternion.setFromUnitVectors(down,joint.normalize())
  direction.multiplyScalar(length).addScaledVector(joint,-upper).normalize()
  orientation.setFromUnitVectors(down,direction)
  shin.quaternion.copy(thigh.quaternion).invert().multiply(orientation)
  foot.quaternion.copy(orientation).invert().multiply(orientation.setFromEuler(poseAngle.set(roll,turn,0,'YXZ')))
}

export function footwork(r,p,clip){
  const {gait,move,wind,strike,spell,hit,phase,side,sway,time}=clip
  const id=p.hero
  const [weight,spread,lead,bend]=stances[id]??stances[1]
  const floating=hover.has(id)
  const fixed=support.has(id)
  const robe=robes.has(id)
  const {pelvis,leg,width}=r.shape
  const light=short.has(id)
  const kick=id===15
  const kickPower=kick?wind*.61+strike:0
  const push=clip.melee?side*(strike*.116-wind*.086):.021*strike
  const walk=move*(floating||fixed?0:1)
  const fullSkirt=id===4||id===7||id===16
  const halfStep=fullSkirt?.192:robe?.116:mechanical.has(id)?.206:.295
  // Flatten the speed of the planted boot through the middle of the stride.
  const stride=halfStep*walk*(.946*cos(gait)+.054*cos(3*gait))
  const stand=1-walk
  const drift=(p.female?.051:.033)*weight
  const lean=(clip.hip??0)+stand*(drift+.01*sway)-walk*.049*sin(gait)+kickPower*.099*side+
    (id===53?stand*(.114-.12*clip.pulse):0)
  const forward=push*.58+stand*lead*.095
  const clearance=bend+wind*.056+hit*.047+walk*(.052-.027*sin(gait)**2)
  let height=pelvis-clearance*leg
  const ankles=r.targets
  for(let i=0;i<2;i++){
    const s=i*2-1
    const forwardStep=stand*lead+stride
    const swing=Math.max(0,-s*sin(gait))
    const lift=walk*swing*swing*(light?.209:.155)
    const yaw=id===53?stand*(i?.84:-.089)+s*.15*walk:s*(.14+.17*stand)+.072*weight
    const amount=(id===53?(i?.153:.27):spread)*stand+.045*walk
    const dx=(s*amount-lean)*width
    const dz=(s*forwardStep-forward+lift*.28)*leg
    const roll=walk*swing*swing*.49*s*cos(gait)
    // A claw or armoured toe travels a much larger arc than a short boot.
    // Lift the ankle by the swept distance of the lower end of the sole.
    // Jinx already clears the toe throughout swing. Switching sole edges
    // at mid-swing would introduce a kink in the ankle and knee arcs.
    const edge=id===53?0:roll>0?p.sole?.toe:p.sole?.heel
    // Small clearance between baked rotation samples while the feet turn.
    const clearance=id===53?.00027*walk+.00011*clip.pulse:0
    const dy=(.113+lift)*leg+(edge??0)*sin(roll)+clearance
    const hipRise=id===53?.038*stand*s:(clip.hip??0)*.32*s
    const safeHeight=dy+Math.sqrt(Math.max(.1,(.826*leg)**2-dx*dx-dz*dz))-hipRise
    // Ease into the extension limit to avoid snapping a knee straight as
    // the weight transfers to the other foot under the raised launcher.
    {
      const margin=id===53?.038:.021,overlap=Math.max(0,margin-Math.abs(height-safeHeight))
      height=Math.min(height,safeHeight)-overlap*overlap/(4*margin)
    }
    const target=ankles[i]
    target.set(dx,dy,dz)
    target.yaw=yaw
    target.hipRise=hipRise
    target.roll=roll
  }
  if(floating||fixed)height=pelvis
  if(floating)height+=.101+.046*sin(time*2.37+phase)+.039*spell
  if(id===49)height+=.034*(1+sway)
  r.body.position.set(lean*width,height,forward*leg)
  r.skirt.position.copy(r.body.position)
  for(let i=0;i<2;i++){
    const s=i*2-1
    const a=ankles[i]
    const hip=r.legs[i]
    hip.position.copy(r.body.position)
    hip.position.y+=a.hipRise
    hip.position.x+=s*.107*width
    if(floating||fixed){
      hip.rotation.set(s*.154+.09*sway-.18*spell,-s*.1,s*.06)
      r.knees[i].rotation.x=.19+(s===weight?.21:.039)+.09*move
      r.feet[i].rotation.x=.41
    }else if(kick&&s===-side){
      plant(r,i,a.x,a.y-height,a.z,a.yaw,a.roll)
      hip.rotation.x-=1.35*wind+1.82*strike
      r.knees[i].rotation.x+=1.17*wind-.17*strike
    }else{
      if(id===49&&i===0){
        a.y+=.345*stand
        a.z-=.229*stand
        a.roll+=.88*stand
      }
      plant(r,i,a.x,a.y-hip.position.y,a.z,a.yaw,a.roll,id===53?a.yaw*.12:a.yaw)
    }
  }
  // Let a closed skirt swing forward with the leading thigh instead of
  // trailing like an open coat. The waist stays anchored to the hips.
  const skirtLift=fullSkirt?-.125-.088*sin(gait)**2:robe?.067:.26
  r.skirt.rotation.set(.027*sway+walk*skirtLift+.052*wind,
    r.body.rotation.y*.39-.126*walk*cos(gait),.043*sin(phase+time*2.2)+lean*.31)
  if(fullSkirt)r.skirt.rotation.y-=.19*walk*cos(gait-.19)
  if(id===53)r.skirt.rotation.set(.02*walk,.21+.077*clip.pulse+.093*walk*cos(gait),.132*stand+.017*sway)
}
