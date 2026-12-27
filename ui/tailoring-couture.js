import {group,rod,tube} from './mini.js'
import {charcoal,clasp,facet,leather,sides,tau} from './cuts.js'
import {rim,shaped,weave} from './tailoring-surface.js'
import {bearing} from './tailoring-chassis.js'

const {sin,cos,PI,abs}=Math
const pearl=0xf9e7ce

// The palm rig compensates for forearm pitch. Bind the pendant silk there
// so it falls below the wrist even when the caster lifts her elbow.
export function stole(hand,p,s){
  for(let j=0;j<2;j++){
    const fold=(u,t,d=0)=>{
      const w=.046+.177*sin(.81*PI*t)+.049*t
      const a=u-.5
      const x=.092*t+.073*sin(3.8*t+j*.78)+a*w
      const h=-.013-t*(.648-.111*j+.206*(1-u))
      return [s*x,h,-.061-.061*j-.181*t-.121*t*t+.056*sin(6*t)+.041*sin(PI*u*3+.7*j)+d]
    }
    weave(hand,j?0xe2bd84:pearl,p.detail===false?6:12,p.detail===false?7:16,fold,0,
      (u,t)=>.89+.105*sin(u*PI*3)+.059*sin(5*t))
    for(const side of [0,1]){
      weave(hand,p.gold,3,16,(u,t)=>fold(side+(.5-side)*.109*u,t,.004),188)
    }
    weave(hand,p.gold,10,2,(u,t)=>fold(u,.978+t*.022,.005),188)
  }
}

export function silkTrain(hem,p){
  // The embroidery winds with the panel, including the part that fans out
  // behind her. The last edge is level instead of following a rotating hem.
  const sweep=(u,t,d=0)=>{
    const a=tau*u-.19*sin(t*PI)
    const back=.5-.5*cos(a),low=t**5
    const r=.161+.094*t+.183*low+.051*low*sin(7*a)+.033*sin(6*a+t)*t+d
    return [r*sin(a)-.194*low,.105-1.033*t+.008*low*cos(5*a),
      (r+.31*back*low)*cos(a)-.047*low]
  }
  weave(hem,pearl,p.detail===false?24:48,p.detail===false?6:14,sweep,0,(u,t)=>.82+.16*sin(tau*6*u+t)+.096*t)
  weave(hem,p.gold,48,3,(u,t)=>sweep(u,.968+t*.031,.006),188)
  for(let j=0;j<6;j++){
    const strip=(u,t,d=0)=>{
      const a=(j-.5)*.798+.09+.64*u-.61*t
      const length=.431+.082*j+.206*(1-abs(2*u-1))
      const r=.203+.172*t+.011*sin(PI*u)+.079*t*t*t+d
      return [sin(a)*r,.113-length*t,cos(a)*r*.927-.03*t]
    }
    weave(hem,j%2?0xe8c390:pearl,8,p.detail===false?4:8,strip)
    weave(hem,p.gold,8,2,(u,t)=>strip(u,.968+.032*t,.004),188)
    if(p.detail!==false)weave(hem,p.gold,1,8,(u,t)=>strip(.061+.018*u,t,.006),188)
  }
}

export function gorget(node,p,scarf){
  const id=p.hero
  const folds=id===44?4:3
  for(let j=0;j<folds;j++){
    const roll=(u,t,d=0)=>{
      const a=tau*u
      const radius=.134+.019*j+.014*sin(PI*t)+.013*cos(3*a)+d
      const y=.603-j*.028-.066*t-.013*sin(2*a+j)-(.036+.028*j)*cos(a+.21*j)
      return [radius*sin(a),y,(radius-.016)*cos(a)+.041]
    }
    weave(node,scarf,24,5,roll,0,(u,t)=>.69+.29*sin(PI*t)+.084*cos(6*PI*u))
    if(j===folds-1&&id===44)weave(node,p.light,24,1,(u,t)=>roll(u,.92+.04*t,.002))
  }
}

export function shieldCap(shell,p,s){
  // Upper-arm local -Y is visible to the camera in a two-handed sword grip.
  // Continue the cap underneath instead of leaving the brass end disk bare.
  const {hero:id,gold,dark}=p
  const plate=id===44?0x777f8f:id===1?0x47414e:id===58?0x33363b:dark
  shaped(shell,p,plate,[[-.219,.047,.057,s*.037],[-.208,.098,.102,s*.037],
    [-.181,.126,.132,s*.037],[-.103,.121,.122,s*.032]],{finish:188,n:16,hard:true})
  if(id===44||id===27){
    const badge=group(shell,s*.037,-.212,0)
    badge.rotation.x=PI
    rim(badge,p,gold,0,.105,.109,.026)
    rim(badge,p,plate,.017,.085,.089,.022)
    rim(badge,p,gold,.023,.044,.047,.018)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      facet(badge,gold,[.026*sin(a),.038,.026*cos(a)],
        [.083*sin(a),.029,.083*cos(a)],.017,.011,[0,1,0]).userData.finish=188
    }
  }
}

export function bladeLeg(thigh,shin,p,s){
  const steel=0xc8cdda
  bearing(shin,p,s*.053,-.009,0,.078,p.gold,charcoal,s*PI/2)
  bearing(thigh,p,s*.079,-.109,-.009,.106,p.gold,p.dark,s*PI/2)
  // Chisel-section blade, with a dark recessed fuller and honed leading edge.
  shaped(shin,p,steel,[[-.531,.002,.004,s*.014,.049],[-.413,.014,.029,s*.011,.011],
    [-.18,.033,.062,s*.009,-.016],[-.087,.047,.077],[.03,.059,.069]],
    {finish:188,section:1.37,n:12,hard:true})
  for(const side of sides){
    const line=(u,t,d=0)=>{
      const r=.05+.95*sin(PI*t)**.5
      return [side*(.058-.048*t+.007*r+d)+s*.014*t,-.028-.377*t,
        (.113-.076*t)*(u-.5)*r-.008*sin(t*5)]
    }
    weave(shin,p.dark,5,13,line,188)
    weave(shin,p.gold,2,11,(u,t)=>line(.76+.113*u,t,.003),188)
    rod(shin,p.gold,[side*.045,.008,.054],[side*.04,-.179,.008],.013,.004)
  }
}

export function walker(thigh,shin,p,s){
  bearing(thigh,p,s*.049,-.048,.01,.074,p.gold,charcoal,s*PI/2)
  bearing(shin,p,s*.046,-.006,.011,.064,p.gold,leather,s*PI/2)
  for(const limb of [thigh,shin]){
    shaped(limb,p,steelCore,[[-.354,.033,.036],[-.212,.035,.041],[-.177,.056,.052],
      [-.099,.058,.056],[-.06,.051,.049]],{finish:188,n:10,section:.56,hard:true})
    for(let j=0;j<4;j++)rim(limb,p,j===3?p.gold:charcoal,-.093-j*.022,.061,.059,.014)
    tube(limb,leather,[[-s*.033,-.05,0],[-s*.054,-.111,-.061],
      [-s*.069,-.259,-.059],[-s*.021,-.365,-.032]],.012)
    rod(limb,p.gold,[s*.036,-.161,.028],[s*.041,-.356,.032],.016,.011)
  }
  shaped(shin,p,leather,[[-.524,.079,.106,0,.031],[-.508,.087,.116,0,.035],
    [-.472,.073,.093,0,.023],[-.39,.041,.049]],{finish:188,n:12,section:.55})
  rim(shin,p,p.gold,-.469,.078,.096,.017,0,.023)
}
const steelCore=0x5c5e65

// Chest inserts fit under the lapel or harness; individual closures are only
// fitted where they appear on the corresponding full-length costume.
export function bodice(node,p,cloth){
  if(p.detail===false&&![12,18,23,24,40,48,50,57].includes(p.hero))return
  const {hero:id,gold,dark,primary,light,ink,gem}=p
  if([5,8,9,12,18,20,24,31,33,38,45,46,48,52,54].includes(id)){
    const waistcoat=[5,9,20,24,33,38,45,46,52,54].includes(id)
    const color=({5:0x2f3956,8:0x57333c,9:0x252740,12:0xebd7b6,18:0xd2bda2,20:0x703252,
      24:0x541e32,31:pearl,33:0x862f41,38:0x242340,45:0x34324a,46:0x612239,
      48:0xeedbbd,52:0x762131,54:0x222436})[id]
    const low=id===48?.221:.137
    for(const s of sides){
      const placket=(u,t,d=0)=>{
        const a=s*(.018+u*(.537+.072*sin(t*PI)))
        const point=(1-t)*(.041*abs(2*u-1)-.025)
        const v=waistcoat?.13: id===18?.096:.016
        return cloth(a,low+point+t*(.567-low-v*(1-u)),.023+d+.004*sin(9*u+3*t))
      }
      weave(node,color,7,10,placket,0,(u,t)=>.89+.08*sin(t*PI)+.046*sin(9*u+3*t))
      if(waistcoat){
        weave(node,gold,2,10,(u,t)=>placket(.072*u,t,.006),188)
        weave(node,ink,7,1,(u,t)=>placket(u,.943+.057*t,.004))
      }else{
        for(let j=0;j<3;j++)weave(node,0xb89f8c,5,1,(u,t)=>
          placket(.017+.883*u,.084+.114*j+.08*u+.014*t,.004))
      }
    }
    if(waistcoat){
      for(let j=0;j<4;j++){
        const h=.169+j*.065
        clasp(node,gold,ink,...cloth(0,h,.044),.011)
        if([5,9,54].includes(id))for(const s of sides)
          tube(node,gold,[cloth(0,h,.046),cloth(s*.27,h-.012,.048),cloth(s*.54,h+.011,.047)],.004,5)
      }
    }
    if([18,24,31,38,46,52].includes(id)){
      const insert=id===18?p.skin:id===46?0xc3a478:pearl
      const bib=(u,t,d=0)=>cloth((u-.5)*(.069+.93*t),.403+.157*t,.036+d+.008*sin(3*PI*u))
      weave(node,insert,8,7,bib,id===18?62:0)
      for(const s of sides)facet(node,id===18?light:pearl,[s*.136,.557,.085],
        [s*.044,.433,.178],.041,.014)
      if(id===24)for(let j=0;j<3;j++)weave(node,pearl,6,4,(u,t)=>{
        const a=(u-.5)*(.35+.46*t)
        return cloth(a,.562-.038*j-.072*t+.023*cos(PI*2*u),.054-.009*j+.013*sin(t*PI))
      })
    }
  }
  if(id===23||id===50){
    const seam=(u,t)=>cloth(-.76+1.16*t+.039*u,.483-.22*t,.053)
    weave(node,0x623d40,2,12,seam)
    for(let j=0;j<6;j++){
      const t=.11+.145*j
      rod(node,leather,cloth(-.88+1.16*t,.469-.22*t,.057),cloth(-.61+1.16*t,.494-.22*t,.057),.005)
    }
    if(id===50)for(let j=0;j<4;j++){
      const wrap=(u,t,d=0)=>{
        const a=(u-.5)*3.46
        return cloth(a,.077+.096*j+.098*t+(j%2?1:-1)*.085*sin(a),.043+.004*j+d)
      }
      weave(node,j%2?0xd6c4af:0xbca99b,18,4,wrap)
      weave(node,0x876d61,18,1,(u,t)=>wrap(u,.027*t,.003))
    }
  }
  if(id===0||id===10||id===26||id===30||id===39||id===59){
    const utility=group(node,0,.108,.151)
    const r=id===10?.062:.045
    bearing(utility,p,0,0,.009,r,gold,dark)
    if(id===10||id===26)for(let j=0;j<8;j++){
      const g=group(utility)
      g.rotation.z=j*PI/4
      rod(g,gold,[0,r*.78,.009],[0,r*1.23,.009],.016,.014,4)
    }
    if(id===26||id===39||id===59){
      for(const s of sides){
        const strap=(u,t,d=0)=>cloth(s*(.91-.53*t+.245*u),.125+.405*t,.042+d)
        weave(node,id===59?0x593d38:leather,3,10,strap)
        weave(node,gold,1,10,(u,t)=>strap(.131*u,t,.005),188)
        for(const h of [.31,.72])clasp(node,gold,dark,...strap(.49,h,.011),.013)
      }
    }
  }
  if([1,19,27,32,37,40,44,58,60].includes(id)){
    const steel=id===1||id===58?0x4a444d:id===40?0x594742:id===44?0x737584:dark
    for(const s of sides){
      const shell=(u,t,d=0)=>{
        const a=s*(.024+1.749*u)
        const y=.303+.114*u+.196*t+.041*sin(u*PI)*t
        const raised=.042+.019*sin(PI*t)+.011*cos(4*PI*u)+d
        return cloth(a,y,raised)
      }
      weave(node,steel,10,7,shell,188)
      weave(node,gold,10,2,(u,t)=>shell(u,t*.074,.004),188)
      if(id===32||id===58){
        const path=[[0,.34,.224],[s*.074,.421,.223],[s*.103,.404,.209],[s*.187,.475,.155]]
        tube(node,gem,path,.009,5)
      }
      if(id===40){
        const drape=(u,t,d=0)=>cloth(-1.22+2.14*t+u*.327,.174+.368*t,.084+.014*sin(u*PI)+d)
        if(s===1){
          weave(node,0x8d2836,6,16,drape)
          weave(node,gold,1,16,(u,t)=>drape(.1*u,t,.006),188)
        }
      }
    }
  }
  if(id===57||id===60){
    for(const s of sides){
      for(let j=0;j<3;j++){
        const shell=(u,t,d=0)=>{
          const a=s*(.04+1.82*u)
          return cloth(a,.113+.108*j+.123*t+.126*sin(a)**2,.046+.013*sin(PI*t)+d)
        }
        weave(node,j===2?primary:ink,10,5,shell,188)
        weave(node,gold,10,2,(u,t)=>shell(u,.111*t,.006),188)
      }
      facet(node,gold,[0,.229,.164],[s*.206,.519,.119],.024,.025)
    }
  }
}

export function legCut(thigh,shin,p,s){
  const {hero:id,primary,gold,dark,light}=p
  if(id===0){
    for(let j=0;j<5;j++){
      const a=group(thigh,0,-.049-.076*j,0)
      a.rotation.z=.21*s*(j%2?1:-1)
      rim(a,p,j%2?light:0xa28369,0,.111-.011*j,.118-.011*j,.084,0,.005,0)
    }
  }
  if(p.detail!==false&&[3,14,21,25,42,48,51,59].includes(id)){
    const dye=({3:0xbe935f,14:0x5998b4,21:0x928686,25:0xe4ce3e,42:0xa99945,48:0x613b43,
      51:0x5e5d84,59:0x78454c})[id]
    const pleat=(u,t,d=0)=>{
      const a=s*(.27+1.19*u+.22*cos(PI*t))
      const r=.13+.006*sin(PI*u)+d
      return [r*sin(a),-.073-.24*t+.037*sin(a*2),r*cos(a)+.012]
    }
    if(id===21&&s<0){
      for(let j=0;j<2;j++)weave(thigh,dye,10,4,(u,t)=>pleat(u,.39*j+.26*t+.29*u))
    }else{
      weave(thigh,dark,7,6,pleat)
      weave(thigh,dye,2,8,(u,t)=>pleat(.053*u,t,.004))
      if((id===14||id===42)&&s<0)for(const side of sides){
        weave(thigh,dye,3,7,(u,t)=>pleat(.41+side*(t-.5)*.56+.099*u,.24+.62*t,.005))
      }
    }
    if([48,59].includes(id)&&s<0){
      rim(thigh,p,leather,-.189,.141,.15,.041,0,0,0)
      clasp(thigh,gold,dark,0,-.189,.154,.027)
    }
  }
  if(id===13||id===43){
    for(let j=0;j<2;j++){
      const vein=(u,t,d=0)=>{
        const a=s*(3.67*t+.38*u-1.97+j*2.16)
        const r=.083-.026*t+.014*sin(t*PI)+d
        return [r*sin(a),.023-.427*t,r*cos(a)-.012*t]
      }
      weave(shin,id===13?0x59663c:0x682236,4,14,vein)
      weave(shin,gold,1,14,(u,t)=>vein(.063*u,t,.004),188)
      for(let k=0;k<3;k++){
        const t=.22+k*.27
        const [x,y,z]=vein(.42,t)
        facet(shin,id===13?primary:light,[x,y,z],[x*1.51,y+.078,z*1.43],.019,.022,[x*11,0,z*11])
      }
    }
  }
  if(id===15){
    const oval=(u,t,d=0)=>{
      const a=tau*u,x=.085+.025*sin(t*PI)+d
      return [s*x,-.168+(.122+.015*t)*cos(a),(.075+.013*t)*sin(a)]
    }
    weave(thigh,gold,20,4,oval,188)
  }
  if([8,10,18,22,26,30,39,50].includes(id)){
    const spare=id===8||id===30||id===39
    if(s===(spare?1:-1)){
      const knee=group(shin,0,-.037,.075)
      knee.rotation.x=PI/2
      shaped(knee,p,spare?leather:dark,[[-.03,.079,.091],[.008,.085,.097],[.026,.068,.078]],
        {section:.61,finish:spare?0:188,n:12})
      rim(knee,p,gold,.021,.072,.081,.017)
      rim(knee,p,dark,.031,.056,.064,.014)
    }
  }
}

export function armCut(upper,forearm,p,s){
  if(p.detail===false&&p.hero!==11)return
  const {hero:id,primary,light,gold,dark}=p
  if([3,14,25,49].includes(id)){
    const color=id===14?dark:p.coat
    const accent=id===3?0xd9b582:id===14?light:id===49?0x4a3f60:dark
    const pick=(u,t,d=0)=>{
      const a=s*(-.133+3.53*u)
      const r=.093+.037*sin(t*PI)+.013*t+.008*sin(a*4+t*4)+d
      return [r*sin(a),-.038-.198*t-.027*cos(3*a+.77*t),r*cos(a)]
    }
    weave(upper,color,16,9,pick)
    weave(upper,accent,16,2,(u,t)=>pick(u,.913+.079*t,.005))
    if(id===14||id===49){
      for(const side of sides){
        weave(upper,accent,3,8,(u,t)=>pick(.384+side*(t-.5)*.225+.059*u,.19+.62*t,.007))
      }
    }else{
      for(let j=0;j<(id===25?2:1);j++)
        weave(upper,accent,16,2,(u,t)=>pick(u,.143+.188*j+.089*t,.004))
    }
  }
  if([5,8,9,18,20,31,42,48,52,54].includes(id)){
    const linen=({5:0x716052,8:pearl,9:primary,18:0xdbbe99,20:pearl,31:pearl,42:p.coat,
      48:p.coat,52:pearl,54:primary})[id]
    const puff=id===20||id===8
    const cuff=(u,t,d=0)=>{
      const a=tau*u+.189*t
      const r=.085+(puff?.042:.016)*sin(t*PI)+.006*sin(5*a+2*t)+d
      return [r*sin(a),-.057-t*.179+.015*cos(2*a),r*cos(a)]
    }
    weave(upper,linen,18,7,cuff)
    weave(upper,id===5||id===54?gold:light,18,2,(u,t)=>cuff(u,.892+.095*t,.004))
    if(p.detail!==false)for(let j=0;j<2;j++){
      const a=s*(.165+.118*j)
      tube(upper,linen,Array.from({length:6},(_,i)=>cuff(a+.039*i,.79-.118*i,.004)),.005,5)
    }
  }
  if(id===11){
    const drop=(u,t,d=0)=>{
      const a=u*tau
      const r=.072+.071*t+.012*sin(5*a)*t+d
      return [r*sin(a),-.037-t*(.224+.072*sin(3*a)**2),r*cos(a)-.037*t]
    }
    weave(forearm,primary,24,8,drop)
    weave(forearm,dark,24,2,(u,t)=>drop(u,.907+t*.093,.004))
    for(const side of sides)weave(forearm,light,3,7,(u,t)=>drop(s*(.108+side*(t-.5)*.14+.028*u),.19+.68*t,.01))
  }
  if(id===21||id===51||id===50){
    const dye=id===21?0x903840:id===51?0x363868:0x613955
    for(let j=0;j<3;j++){
      const line=(u,t)=>{
        const a=s*(.07+2.72*t+.24*j)
        const r=.077+.004*cos(PI*t)
        return [r*sin(a),-.045-.039*j-.012*u-.029*cos(6*t+.511*j),r*cos(a)]
      }
      weave(upper,dye,2,11,line)
      if(id===50)for(let k=1;k<4;k++){
        const [x,h,z]=line(0,k*.182)
        rod(upper,leather,[x,h-.017,z],[x,h+.009,z],.004)
      }
    }
  }
  if([1,2,16,19,27,32,40,44,58,60].includes(id)){
    const panel=(u,t,d=0)=>{
      const a=s*(-1.043+3.82*u)
      const r=.081-.014*t+.008*sin(t*PI)+d
      return [r*sin(a),-.013-.201*t+.029*cos(a*2)*(1-t),r*cos(a)]
    }
    weave(forearm,id===16?primary:id===44?0x827f83:dark,12,5,panel,188)
    weave(forearm,gold,12,2,(u,t)=>panel(u,.912+.089*t,.004),188)
    if(p.detail!==false)weave(forearm,gold,2,6,(u,t)=>panel(.741+.024*u,t,.004),188)
  }
}

export function accents(node,p,cloth){
  if(p.detail===false&&p.hero!==42)return
  const {hero:id,gold,light,primary,dark}=p
  if(id===42){
    const mask=group(node,.166,-.028,.139)
    mask.rotation.set(.133,.585,-.25)
    const front=(u,t,d=0)=>{
      const a=(u-.5)*2.78
      const r=.093*(1-.86*t*t)+d
      return [r*sin(a),.048-.216*t,.064*cos(a)+d]
    }
    weave(mask,pearl,10,6,front)
    for(const s of sides){
      facet(mask,dark,[s*.012,-.031,.073],[s*.068,.013,.048],.014,.009)
      facet(mask,pearl,[s*.051,.026,.035],[s*.086,.089,.026],.026,.022)
    }
    clasp(mask,gold,dark,0,.037,.064,.021)
  }
  if(id===37||id===56||id===24||id===46){
    const scarlet=id===37?0x7f1c2b:id===46?0x78314d:primary
    for(const s of sides){
      const collar=(u,t,d=0)=>{
        const a=s*(.438+2.687*u)
        const r=.137+.159*t+.013*sin(4*PI*u)+d
        return [r*sin(a),.469+t*(.104+.114*cos(a)**2+.067*sin(a)**2),r*.56*cos(a)-.07*t]
      }
      weave(node,scarlet,12,6,collar)
      weave(node,id===37?dark:gold,12,2,(u,t)=>collar(u,.941+.059*t,.006),188)
    }
  }
  if(id===6||id===29||id===43||id===13){
    const color=id===6?0x863462:id===29?0x641831:id===43?0x611f26:0x8d3541
    for(const s of sides)for(let j=0;j<3;j++){
      const petal=(u,t,d=0)=>{
        const a=s*(.114+.95*t+.49*j+.63*(u-.5)*(.11+sin(PI*t)))
        return cloth(a,.35-.067*j+.179*t,.027+.016*sin(PI*u)+d)
      }
      weave(node,color,6,7,petal)
      weave(node,id===13?0x8f9e58:light,1,6,(u,t)=>petal(.056*u,t,.004))
    }
  }
}
