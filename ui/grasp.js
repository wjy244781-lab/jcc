// Hand frames are centred on the grip. Match the actual prop tilt so that
// the heel and the fingertips stay on opposite sides even during a swing.
import {Vector3,CatmullRomCurve3} from 'three'
import {group,ball,rod,poly,loft} from './mini.js'

const shafts=new Map([
  [1,[.034,.163,-.12,.265]],[2,[.026,.49,.12,-.48]],[10,[.046,.275,-.132,.329]],
  [14,[.024,.61,-.111,.679]],[16,[.031,.486,-.077,.422]],[19,[.037,.19,-.1,.31]],
  [30,[.033,.28,-.16,.32]],[32,[.031,.486,-.077,.422]],[40,[.026,.49,.12,-.48]],
  [42,[.034,.424,-.17,.516]],[50,[.044,.543,.091,.289]],[52,[.04,.25,-.18,.31]],
  [58,[.045,.306,-.082,.272]]
])
for(const id of [4,20,35,56,60])shafts.set(id,[.024,.076,-.09,.245])
const spell=new Set([3,6,9,11,13,15,23,24,26,29,35,38,43,45,49,56,57,60,61])
const bareTips=new Set([2,5,7,13,14,18,21,22,25,26,32,38,39,40,42,47,49,54,59])
const plate=new Set([0,1,16,19,27,44,58])
const enclosed=new Set([17,33,48])

// Transport a cross section along three phalanges. The successive rings
// taper under the crease, swell at each joint and close in a rounded pad.
function finger(g,p,color,path,r,open,ring=false){
  const c=new CatmullRomCurve3(path.map(a=>new Vector3(...a)))
  const detail=p.detail!==false
  const steps=detail?18:6,n=detail?9:5
  const frames=c.computeFrenetFrames(steps,false),v=[],f=[]
  const exposed=bareTips.has(p.hero)&&color!==p.skin
  const base=color===p.skin?62:0
  for(let j=0;j<=steps;j++){
    const t=j/steps,pt=c.getPointAt(t)
    const a=frames.normals[j],b=frames.binormals[j]
    const joint=Math.max(0,1-17*Math.min(Math.abs(t-.38),Math.abs(t-.7)))
    const radius=r*(1-.24*t+.12*joint)*(j===steps?.22:j===steps-1&&detail?.79:1)
    for(let k=0;k<n;k++){
      const theta=k*Math.PI*2/n
      v.push(pt.clone().addScaledVector(a,radius*Math.cos(theta)).addScaledVector(b,.91*radius*Math.sin(theta)).toArray())
      if(j){
        const i=(j-1)*n+k,h=(j-1)*n+(k+1)%n
        f.push([i,h,h+n,i+n])
      }
    }
  }
  const cap=Array.from({length:n},(_,i)=>steps*n+i)
  f.push(cap,cap.map(i=>steps*n+n-1-i))
  const cut=(exposed?Math.floor(steps*.36):steps)*n
  if(exposed){
    poly(g,color,v.slice(0,cut+n),[...f.slice(0,cut),f.at(-1)],true).userData.finish=base
    poly(g,p.skin,v.slice(cut),f.slice(cut,-1).map(face=>face.map(i=>i-cut)),true).userData.finish=62
  }else poly(g,color,v,f,true).userData.finish=base
  if(!detail)return
  if(ring||exposed||plate.has(p.hero)){
    const t=exposed?.31:.29
    rod(g,ring||plate.has(p.hero)?p.gold:p.ink,c.getPointAt(t-.06).toArray(),c.getPointAt(t+.04).toArray(),r*1.04,r*1.01,10).userData.finish=ring||plate.has(p.hero)?188:0
  }
  if(exposed||color===p.skin){
    const a=c.getPointAt(.79),b=c.getPointAt(.954)
    const normal=open?new Vector3(0,-1,0):new Vector3(1,0,0)
    const axis=b.clone().sub(a).normalize()
    normal.addScaledVector(axis,-normal.dot(axis)).normalize()
    const center=a.lerp(b,.5).addScaledVector(normal,r*.66)
    const nail=ball(g,[6,13,29,43,56].includes(p.hero)?'#79213c':p.beast?p.skin:'#e6aa97',...center.toArray(),.47*r,.55*r,.61*r)
    nail.quaternion.setFromUnitVectors(new Vector3(0,0,1),axis)
    nail.userData.finish=35
  }
}

function cast(g,p,color){
  const id=p.hero,cupped=id===24||id===26||id===45
  const palm=ball(g,color,0,-.009,.034,.046,.028,.061)
  palm.rotation.x=.13
  rod(g,color,[0,.012,-.017],[0,-.013,.042],.036,.03,9)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.021
    const z=[.131,.157,.168,.156][j]
    const height=(cupped?.065:.023)+[.009,-.004,.002,.02][j]
    const spread=id===61?1.67:id===38?1.89:1.42
    finger(g,p,color,[[x,-.014,.063],[x*1.2,-.014,z*.699],[x*spread*.92,height*.34,z*.89],[x*spread,height,z]],j===0?.011:.012,true,
      (id===57||id===61||id===35)&&(j===1||j===3))
  }
  finger(g,p,color,[[.024,-.009,.019],[.051,0,.041],[.067,.021,.069],[cupped?.048:.068,.045,.088]],.017,true)
}

function hold(g,p,color,r,trigger){
  // The palm wraps only the outside of the handle. Keep its inner arc
  // concave instead of running a solid mitten through the wood.
  const v=[],faces=[],n=p.detail===false?8:16
  const rows=[[-.055,.2],[-.05,.73],[-.038,1],[-.015,1.09],[.016,1.04],[.039,.95],[.048,.68],[.05,.22]]
  for(const [y,width] of rows){
    const row=v.length
    for(let i=0;i<n;i++){
      const t=2*Math.PI*i/n
      const a=-.29+1.17*width*Math.sin(t)+y
      const radius=r+.012+.015*width*Math.cos(t)
      v.push([radius*Math.cos(a),y,radius*Math.sin(a)])
      const k=row+i,h=row+(i+1)%n
      if(row)faces.push([k-n,k,h,h-n])
    }
  }
  const cap=Array.from({length:n},(_,i)=>i)
  faces.push(cap,cap.map(i=>v.length-1-i))
  poly(g,color,v,faces,true).userData.finish=color===p.skin?62:0
  ball(g,color,.012,.018,-r*.86,.036,.031,.029)
  for(let j=0;j<4;j++){
    const y=(j-1.5)*.024
    const radius=r+.011+(trigger&&j===3?.009:0)
    const arc=(t,dy=0)=>[radius*Math.cos(t),y+dy,radius*Math.sin(t)]
    const reach=j===0?2.97:trigger&&j===3?2.63:3.32
    finger(g,p,color,[arc(.44),arc(1.33,.002),arc(2.28),arc(reach,-.005)],j===0?.013:.014,false)
    if(plate.has(p.hero)){
      ball(g,p.gold,...arc(1.11),.018,.012,.016).userData.finish=188
    }
  }
  finger(g,p,color,[[.011,.028,-r],[-r*.85,.04,-r*.78],[-r-.018,.023,-.004],[-r-.016,.004,.026]],.019,false)
}

export function grasp(hand,p,s,palm){
  const id=p.hero,right=s<0
  if([3,6,13,23,24,29,35,43,45,49,56,60,61].includes(id))palm=p.skin
  if(enclosed.has(id)||right&&[23,37].includes(id)||!right&&[31,59].includes(id)){
    loft(hand,palm,[[-.06,.039,.039],[0,.048,.048],[.04,.039,.04]],8)
    return
  }
  const g=group(hand)
  g.scale.x=s
  if(right&&id===51)g.rotation.z=Math.PI/2
  const gun=[5,22,47,54].includes(id)||right&&id===25||!right&&id===32
  const paired=id===2||id===40
  const shaft=right||paired?shafts.get(id):null
  if(!shaft&&!gun&&spell.has(id)&&!(right&&[35,56,60].includes(id))){
    if((right&&[3,6,11,24,29,43,45].includes(id))||!right&&[13,38].includes(id))g.rotation.x=1.28
    cast(g,p,palm)
    return
  }
  if(shaft){
    const [,x,y,z]=shaft
    g.rotation.set(x,paired?s*y:y,paired?s*z:z,'YXZ')
  }
  const radius=shaft?.[0]??(gun?.035:id===44?.03:id===41?.024:id===51?.023:id===46&&!right?.034:id===39?.026:.019)
  hold(g,p,palm,radius/hand.scale.x,gun&&(!right?id===32:true))
}
