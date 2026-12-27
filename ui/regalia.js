import {weave} from './tailoring-surface.js'
import {box,group,loft,rod,tube} from './mini.js'
import {patch,sides,facet,band,clasp,leather,brass,tau} from './cuts.js'

const {sin,cos,PI,abs}=Math
const pearl=0xffefd8, rose=0xe14478

// A tilted strap rotates around the limb at its attachment point.
export function biasBand(node,color,y,rx,rz,h,x=0,z=0){
  const pivot=group(node,x,y,z)
  band(pivot,color,0,rx,rz,h)
  return pivot
}

// Measured from the mantle pivot. The train is cut to the actual leg length.
// Each row gives span, drop, lateral sweep, outer velvet and inner facing.
const trains={
  1:[.56,.94,-.15,0x8f1932,0x431626],
  16:[.47,.89,.14,0xe4a189,0x9e4652],
  24:[.67,1,.16,0x942038,0x5e152e],
  32:[.55,.86,-.14,0x9f2727,0x522331],
  37:[.69,.99,.08,0x312833,0x991d30],
  38:[.69,.81,-.27,0x19357e,0x16639e],
  42:[.55,.83,.22,0x444831,0x767039],
  44:[.56,.88,.18,0x233d89,0x303661],
  46:[.52,.85,.15,0x28202e,0x851c38],
  52:[.5,.89,.15,0xe8d7bb,0x982439],
  54:[.61,.9,.19,0x253d99,0x182865],
  56:[.72,1.01,.04,0x841b37,0x561226],
  58:[.57,.96,.13,0x782139,0x411625],
  59:[.29,.61,-.29,0x892435,0x54192b],
  60:[.36,.96,.38,0x703882,0x4a1e56],
  63:[.55,.91,-.18,0x49309d,0x282049]
}

export function mantle(back,p){
  const {hero:id,gold,anatomy:{leg,width,torso}}=p
  if(!trains[id])return
  const [span,drop,sweep,cloth,lining]=trains[id]
  const torn=[1,42,58,59].includes(id)
  const side=id===59?-1:id===60?1:0
  const ripple=[24,38,56,60].includes(id)
  const g=group(back,0,.079*torso,-.04*width)
  g.userData.cloth=true
  const length=(.9*leg+.55*torso)*drop
  const folds=side?4:7
  const cape=(u,t,d=0)=>{
    const a=2*u-1, edge=a*a
    const twist=t*t, wave=sin(u*tau*folds+.66*sin(t*5+u*4))
    const fold=wave*(.013+.068*t)+.036*t*sin(u*13+4*t)
    const r=(side?.114:.238)*(1-t)+span*t+.056*sin(t*PI)
    const x=a*(r+.43*fold)+sweep*t**1.4+side*.153*(1-t)+.051*t*sin(t*6+id)
    const cut=torn?.15*sin(u*folds*PI)**2+.086*sin(29*u+id):.022*wave
    const y=-t*length+twist*(cut+edge*(ripple?.31:.16))-.045*edge*(1-t)
    const z=.096*edge+.155*edge*twist-.179*t-(ripple?.58:.391)*twist+fold+d
    return [width*x,y,width*z]
  }
  const n=folds*(p.detail===false?4:6)
  const tone=(u,t)=>.82+.107*t+.095*sin(u*tau*folds+.66*sin(t*5+u*4))
  weave(g,cloth,n,10,cape,0,tone)
  weave(g,lining,n,10,(u,t)=>cape(u,t,.012),0,tone)
  if(p.detail!==false){
    weave(g,lining,n,2,(u,t)=>cape(u,1,.012*t))
    for(const side of [0,1])weave(g,lining,2,10,(u,t)=>cape(side,t,.012*u))
  }
  for(const sign of sides){
    const edge=sign===1?1:0
    patch(g,torn?p.dark:gold,2,10,(u,t)=>cape(edge-sign*.021*u,t,.018))
    if(!torn)tube(g,gold,Array.from({length:11},(_,j)=>cape(edge,j/10,.007)),.01,5)
    if([16,38,44,54,56,60].includes(id)){
      for(let j=0;j<3;j++){
        const u=edge-sign*(.058+.037*j)
        const from=cape(u,.71+j*.065,.023), tip=cape(u-sign*.027,.959,.024)
        facet(g,j===1?p.light:gold,from,tip,.014,.008)
      }
    }
  }
  for(const d of [-.006,.019]){
    patch(g,torn?p.dark:gold,n,1,(u,t)=>cape(u,.966+.034*t,d))
    if(!torn)patch(g,gold,n,1,(u,t)=>cape(u,.936+.009*t,d))
  }
  if([16,37,44,54,56,63].includes(id)){
    // Embroidery samples the fold itself so its tips do not float above or
    // disappear into the corrugations on the back of the coat.
    const mark=(color,x,y,u,v,w,d)=>{
      patch(g,color,2,9,(a,t)=>{
        const dx=u-x, dy=v-y
        const normal=(a-.5)*w*(.04+.96*sin(PI*t))/Math.hypot(dx,dy)
        return cape(.5+x+dx*t+dy*normal,y+dy*t-dx*normal*.61+(id===16?.147:0),d)
      })
    }
    for(const s of sides){
      if(id===16||id===56){
        for(let j=0;j<5;j++){
          const a=(j+.5)*PI/5
          mark(gold,s*.018*sin(a),.397+.026*cos(a),s*.166*sin(a),
            .397+(id===16?.124:.166)*cos(a),.038,-.024)
        }
      }else{
        const wings=id===37?5:id===44?2:3
        for(let j=0;j<wings;j++){
          const up=j/(wings-1)
          mark(id===37&&j%2?0xd7545e:gold,s*.025,.45-.092*up,
            s*(.106+.072*up),.368-.091*up,id===44?.084:.047,-.025)
        }
      }
    }
    mark(gold,0,.269,0,.556,.088,-.033)
    mark(p.gem,0,.323,0,.467,.055,-.044)
  }
}

// Both selvedges follow the cloth, including the underside of turned ends.
function sash(g,color,edge,path){
  patch(g,color,5,12,(u,t)=>path(u,t,0))
  for(const side of [0,1]){
    patch(g,edge,1,12,(u,t)=>path(side+(1-2*side)*u*.082,t,.004))
  }
}

export function train(hem,p){
  const {hero:id,gold,primary,dark}=p
  if([3,14,25,49,42,48].includes(id)){
    const color=({3:rose,14:0x508cb2,25:0xecfc31,49:0xc334ac,42:0xc84227,48:0x982334})[id]
    for(const s of sides){
      const long=id===3||id===42
      const length=long?s<0?.74:.53:.32+.084*s
      sash(hem,color,id===3?0xff8c9c:dark,(u,t,d)=>{
        const a=u-.5, w=(.04+.068*sin(t*PI))*(long?1:.63)
        return [s*(.146+.14*t+.166*sin(t*PI*1.22)+.16*t*t+a*w*cos(5*t)),
          .119-length*t+.091*t*sin(7*t+s)+a*w*sin(t*5)-.072*u*t*t,
          .076-.57*t*t-.12*t+.06*sin(t*7)+a*w*sin(t*5)+d]
      })
    }
  }
  if(![6,13,24,29,38,43,56,57,60,61].includes(id))return
  const goddess=id===61, blood=id===13||id===43||id===29
  for(const s of sides){
    const count=goddess||blood||id===6?3:2
    for(let j=0;j<count;j++){
      const color=goddess?[pearl,0xdeb983,0xf4debe][j]:blood?[0xb62140,0x6d172d,0x8e2033][j]:id===57&&j===0?pearl:j===1?dark:primary
      const length=(id===29?.51:id===60?.77:goddess?1.03:1)-j*.143
      sash(hem,color,blood?0x551832:id===6?0xac3f74:gold,(u,t,d)=>{
        const a=u-.5, bend=sin(t*PI)
        const curl=sin(t*7+j+s)
        const w=(.075+.147*bend+.063*t)*(1-.73*t**4)
        const swing=sin(4*t+j*.91)
        return [s*(.139+.348*t+.112*bend+.093*t*curl+a*w*cos(4*t+j*.91)),
          .128-length*t+.041*t*curl-.093*t*t*sin(u*PI)+a*w*swing,
          .091-.091*j-.429*t*t+.091*bend+.129*t*swing+a*w*(.74+.26*swing)+d]
      })
    }
  }
}

export function uniform(node,p,cloth){
  const {hero:id,gold,dark,primary,gem}=p
  if([4,5,9,15,20,31,38,45,46,52,54].includes(id)){
    const blazer=[4,31,45,46,52].includes(id)
    for(const s of sides){
      const cut=(u,t,d)=>cloth(s*(.12+.69*t+.33*u+.12*sin(t*4)),.182+.364*t-.046*u,d+.033)
      patch(node,blazer?dark:primary,3,7,(u,t)=>cut(u,t,0))
      patch(node,gold,1,7,(u,t)=>cut(.14*u,t,.005))
      const notch=[s*.219,.532,.067]
      facet(node,gold,[s*.059,.568,.092],notch,.061,.034)
      facet(node,blazer?p.coat:primary,[s*.063,.575,.099],[s*.201,.547,.087],.04,.032)
      if([15,54].includes(id)){
        const fin=(u,t,d)=>{
          const a=s*(.42+1.74*u)
          const r=.165+t*.16
          return [r*sin(a),.56-.291*t*t-.033*sin(4*u)+.023*cos(6*u),r*cos(a)+d]
        }
        patch(node,primary,9,6,(u,t)=>fin(u,t,0))
        patch(node,gold,9,1,(u,t)=>fin(u,.938+t*.062,.005))
      }
    }
    if(id===54||id===5||id===9){
      for(const s of sides){
        const cape=(u,t,d)=>{
          const a=s*(.304+2.6*u-.204*t)
          const r=.122+.21*t+.014*sin(u*15)*t+d
          return [r*sin(a),.617-t*(.157+.058*sin(u*5)+.058*u),r*.71*cos(a)]
        }
        patch(node,id===54?0x304ba6:primary,16,5,(u,t)=>cape(u,t,0))
        patch(node,gold,16,1,(u,t)=>cape(u,.888+t*.112,.006))
        patch(node,gold,1,5,(u,t)=>cape(u*.034,t,.006))
      }
      clasp(node,gold,gem,0,.477,.194,.045)
    }
  }
  if(id===53){
    // A diagonal articulated row of cartridge cases around the exposed hip.
    for(let i=0;i<9;i++){
      const a=-1.84+.267*i
      const shell=group(node,.215*sin(a),.076+.052*sin(a),.178*cos(a))
      shell.rotation.set(.08,a,-.2,'YXZ')
      rod(shell,brass,[0,-.063,0],[0,.043,0],.022,.021)
      rod(shell,0xf8ca72,[0,-.066,0],[0,-.054,0],.025)
      rod(shell,0xb66647,[0,.043,0],[0,.083,0],.018,.005)
      band(shell,leather,-.012,.024,.025,.035)
    }
    for(const s of sides){
      tube(node,0x251e2e,[[s*.149,.116,.082],[s*.082,.071,.169],[s*.018,.023,.171]],.013,5)
    }
    for(const [a,h,k] of [[-.46,.235,.034],[-.78,.27,.023],[-.31,.207,.017]]){
      tube(node,0x49a4da,Array.from({length:10},(_,i)=>{
        const angle=i*.72, r=k*(1-i*.086)
        return cloth(a+7*r*cos(angle),h+r*sin(angle),.004)
      }),.006,5)
    }
  }
  if([3,7,11,12,14,21,25,48,49,53].includes(id)){
    const lining=id===3?0xecd5b1:id===49||id===53?rose:p.light
    for(const s of sides){
      const fold=(u,t,d)=>cloth(s*(.69+.22*sin(PI*t)+u*.55),.288+.249*t,.059+d)
      if([3,14,25,49].includes(id)){
        patch(node,dark,4,6,(u,t)=>fold(u,t,0))
        patch(node,lining,1,6,(u,t)=>fold(u*.11,t,.004))
      }
      const belt=group(node,s*.123,.091,.124)
      belt.rotation.set(0,s*.617,s*.18)
      for(let j=0;j<3;j++)box(belt,j===1?gold:leather,.041*j-.043,0,0,.015,.087,.029)
      if(id===7||id===12||id===48) {
        tube(node,leather,[[s*.094,.555,.069],[s*.135,.461,.131],[s*.127,.347,.131],[s*.081,.133,.116]],.017,5)
      }
    }
  }
  if(id===61){
    for(const s of sides){
      const edge=(u,t,d)=>cloth(s*(.04+.66*t+.66*u),.054+.48*t+.049*u,.031+d)
      patch(node,pearl,6,9,(u,t)=>edge(u,t,0))
      patch(node,gold,2,9,(u,t)=>edge(u*.21,t,.006))
      facet(node,gold,[0,.076,.167],[s*.189,.18,.119],.033,.021)
      tube(node,gold,[[0,.457,.173],[s*.099,.536,.123],[s*.066,.596,.069]],.012)
    }
    facet(node,gold,[0,.188,.124],[0,-.117,.202],.057,.031)
  }
}

export function sleeves(upper,forearm,p,s){
  const {hero:id,primary,gold,dark,light}=p
  if(id===53){
    const cobalt=0x488fd2
    if(s<0){
      for(const [h,k,a] of [[-.05,.039,.95],[-.119,.027,.46],[-.159,.016,1.57],[-.026,.02,-.03]]){
        tube(upper,cobalt,Array.from({length:12},(_,j)=>{
          const v=j*.668, r=k*(1-.071*j), b=a+13*r*cos(v)
          return [s*.078*sin(b),h+r*sin(v),.083*cos(b)]
        }),.007,5)
      }
      band(upper,leather,-.216,.068,.073,.026)
    }else{
      loft(forearm,0x7c2353,[[-.246,.054,.061],[-.123,.071,.072],[.014,.07,.078]])
      for(let j=0;j<3;j++)biasBand(forearm,dark,-.067-j*.068,.074,.076,.019).rotation.z=.3
    }
  }
  if([3,7,11,12,14,25,48,49].includes(id)){
    const k=[7,12,48].includes(id)?.079:.129
    const ink=id===3?0xe5ba88:id===49?0x51306b:id===25?dark:light
    const badge=group(upper,s*k*.708,-.124,k*.748)
    badge.rotation.y=s*.76
    const sign=id===3||id===25?1:-1
    for(const side of sides){
      facet(badge,ink,[side*.051,.048,0],[sign*side*.014,-.062,.007],.019,.009)
    }
    if(id===3||id===14||id===49)clasp(badge,dark,ink,0,.029,.008,.018)
    for(let i=0;i<3;i++){
      band(forearm,i===1?ink:dark,-.163-.036*i,.062-i*.003,.066-i*.003,.029)
    }
  }
  if([6,13,24,29,35,43,56,57,60,61].includes(id)){
    const silk=id===61?pearl:id===24?0x932442:primary
    for(let j=0;j<2;j++){
      biasBand(upper,gold,-.077-.049*j,.082,.086,.019).rotation.z=s*.233
    }
    if([6,24,56,57,60].includes(id)){
      sash(forearm,silk,id===6?light:gold,(u,t,d)=>{
        const w=.109+.104*sin(PI*t)
        return [s*(.053+.138*t+w*(u-.5)*cos(4*t)+d),
          -.135-.317*t-.192*t*t*u+w*(u-.5)*sin(4*t),
          -.046-.436*t-.129*t*sin(5*t)+.086*u-.043*sin(PI*u)]
      })
    }
  }
}

// Overlapping tassets articulate with the skirt. Each plate has a rolled rim,
// a central ridge and two rivets. The lower layers slide below the upper one.
export function tassets(hem,p){
  const {hero:id,gold,primary,dark,shirt,ink}=p
  const plated=[1,16,19,27,32,40,44,58,63].includes(id)
  const leatherwork=[2,3,5,8,9,10,14,18,21,22,25,26,30,31,37,38,39,42,45,48,51,52,59].includes(id)
  if(!plated&&!leatherwork)return
  const enamel=id===58?0x424349:id===1?0x494153:id===44?0xa8a6a0:shirt
  const layers=plated?id===16?1:3:1
  for(const s of sides){
    if(leatherwork&&s>0&&![3,9,10,30,38,51].includes(id))continue
    for(let j=layers-1;j>=0;j--){
      const panel=(u,t,d)=>{
        const a=s*(.423+.987*u+.11*t)
        const r=.198+.066*t+.03*j+.025*sin(PI*u)+d
        const tip=plated?.08*(1-abs(2*u-1)):.128*(1-u)
        const h=.107-j*.113-.026*u-t*(.144+tip)
        return [sin(a)*r,h,cos(a)*(r*.77+.024)]
      }
      weave(hem,plated?enamel:dark,8,4,(u,t)=>panel(u,t,0),plated?188:0)
      if(plated&&p.detail!==false)weave(hem,ink,8,2,(u,t)=>panel(u,1,-.019*t),188)
      patch(hem,plated?gold:leather,8,1,(u,t)=>panel(u,.903+.097*t,.006))
      for(const edge of [0,1]){
        patch(hem,plated?gold:ink,1,4,(u,t)=>panel(edge+(1-edge*2)*.056*u,t,.004))
        if(!j)clasp(hem,gold,ink,...panel(.174+.641*edge,.218,.006),.013)
      }
      if(plated){
        facet(hem,j===0?gold:primary,panel(.5,.034,.006),panel(.5,.942,.006),.031,.022,[s*.77,0,.64])
      }else if(id===3||id===14){
        patch(hem,gold,8,1,(u,t)=>panel(u,.81+.034*t,.006))
      }
    }
  }
}

export function greaves(thigh,shin,p,s){
  const {hero:id,gold,dark,primary,light,ink}=p
  if(id===53){
    const long=s>0
    const end=long?-.338:-.143
    for(const j of [0,1]){
      biasBand(thigh,j?leather:ink,end+j*.062,.114,.121,.034,0,.01).rotation.z=s*(j?.217:-.13)
    }
    if(!long)band(thigh,leather,-.283,.087,.095,.033,0,.007)
    clasp(thigh,gold,ink,s*.066,end,.113,.024)
    for(let j=0;j<4;j++){
      facet(thigh,light,[-.095,-.032-.027*j,.087],[-.063,-.054-.027*j,.109],.006,.004)
    }
    band(shin,ink,-.037,.097,.111,.087)
    band(shin,primary,-.009,.099,.112,.016)
    facet(shin,leather,[0,.028,.118],[0,-.295,.087],.066,.016)
    for(let j=0;j<4;j++)for(const side of sides){
      const h=-.074-j*.049
      rod(shin,rose,[side*.049,h,.112],[-side*.049,h-.044,.113],.008,.007,5)
    }
  }else if([1,2,16,19,27,32,40,44,58,63].includes(id)){
    const plate=id===16?pearl:id===44?0x9f9b94:id===58?0x535157:dark
    for(const side of sides){
      const line=[[side*.039,-.369,.082],[side*.087,-.183,.077],[side*.095,-.074,.079],[0,.054,.152]]
      tube(shin,gold,line,.009,4)
      facet(shin,plate,line[0],line[2],.046,.027,[side*.55,0,.81])
      facet(shin,gold,[side*.036,-.086,.113],[side*.115,.049,.047],.024,.019)
    }
    facet(shin,gold,[0,.053,.134],[0,-.139,.152],.054,.027)
    facet(shin,plate,[0,.024,.155],[0,-.101,.166],.032,.023)
    if([1,2,58].includes(id))rod(shin,gold,[s*.066,-.064,.052],[s*.154,.062,.063],.038,.003,5)
  }else if([4,5,9,15,20,24,31,37,38,46,52,54].includes(id)){
    const high=id===4||id===54
    if(id===15){
      for(const side of sides)facet(shin,gold,[side*.064,.038,.062],[0,-.249,.083],.028,.017)
      return
    }
    if(high){
      facet(thigh,gold,[0,-.152,.097],[0,-.345,.103],.049,.025)
      facet(thigh,dark,[0,-.19,.116],[0,-.31,.121],.034,.012)
    }
    const end=high?-.036:-.086
    const tip=(u,t,d)=>{
      const a=u*tau,r=.091-.022*t+.008*sin(t*PI)+d
      return [r*sin(a),end-.267*t+.053*cos(a)*(1-t),r*cos(a)-.012*t]
    }
    patch(shin,dark,16,4,(u,t)=>tip(u,t,0))
    patch(shin,gold,16,1,(u,t)=>tip(u,t*.07,.004))
    tube(shin,gold,[tip(.81,.009,.003),tip(.97,.144,.006),tip(1,.858,.003)],.006,4)
    clasp(shin,gold,primary,0,end-.023,.077,.019)
  }else if([3,7,8,10,11,12,14,18,21,22,25,26,30,39,42,45,47,48,49,51,59].includes(id)){
    const trim=[3,7,11,14,25,49].includes(id)?light:gold
    biasBand(shin,leather,-.318,.086,.092,.058,0,-.009).rotation.z=.219*s
    const stud=group(shin,s*.054,-.309,.059)
    stud.rotation.y=s*.729
    box(stud,trim,0,0,0,.057,.053,.017)
    box(stud,ink,0,0,.011,.039,.036,.012)
    if(![7,10,12,22,25,47,49].includes(id))facet(shin,leather,[0,-.044,.092],[s*.021,-.124,.086],.057,.014)
    if([3,14,21,25,30,42,48,51].includes(id)){
      const fold=(u,t,d)=>{
        const a=tau*u
        const r=.129-.017*t+d
        return [r*sin(a),-.32+.033*cos(2*a)+t*(.047+.038*sin(a)),r*cos(a)+.013]
      }
      patch(thigh,dark,14,2,(u,t)=>fold(u,t,0))
      patch(thigh,trim,14,1,(u,t)=>fold(u,.92+.08*t,.004))
    }
  }
}

export function insignia(node,p){
  const {hero:id,gold,light,primary,dark,gem}=p
  if([1,16,17,19,27,32,40,44,58,60,63].includes(id)){
    const rim=id===58?0x93979e:gold
    const steel=id===58?0x47484a:id===1?0x544753:id===44?0xbfbeb8:primary
    for(const s of sides){
      const line=[[0,.315,.192],[s*.084,.349,.186],[s*.147,.414,.159],[s*.196,.491,.114]]
      tube(node,rim,line,.009,5)
      if(id===58)continue
      for(let j=0;j<2;j++){
        const tip=[s*(.21-.03*j),.514+.044*j,.099]
        facet(node,j?rim:steel,[s*.022,.365+.033*j,.204],tip,.042-j*.024,.023)
      }
      for(let j=0;j<3;j++)clasp(node,rim,dark,s*(.071+.032*j),.391+.029*j,.19-.013*j,.011)
    }
    if(id!==58){
      const center=id===27||id===44?gold:gem
      facet(node,rim,[0,.536,.189],[0,.293,.203],.052,.037)
      facet(node,center,[0,.49,.217],[0,.351,.227],.029,.026)
    }
  }
  if([8,18,21,26,30,33,39,42,47,50,51,59].includes(id)){
    for(const s of sides){
      const run=[[s*.072,.103,.156],[s*.113,.067,.15],[s*.157,.043,.113],[s*.194,.076,.067]]
      tube(node,gold,run,.007,4)
      if([8,26,30,47].includes(id)){
        const flask=group(node,s*.167,.021,.147)
        flask.rotation.z=s*.18
        loft(flask,gem,[[-.086,.024,.022],[-.065,.033,.034],[.031,.033,.032],[.049,.019,.021],[.066,.017,.017]],8)
        for(const h of [-.074,.061])band(flask,brass,h,.034,.034,.023)
        band(flask,leather,0,.037,.038,.034)
      }
    }
    if([18,21,33,39,42,47,50,51,59].includes(id)){
      for(let j=0;j<3;j++){
        const side=id===59?-1:1
        const x=side*(.14-.042*j)
        const y=.507-.015*j
        facet(node,j%2?dark:light,[x,y,.143],[x-side*.05,y-.097,.193],.024,.011)
      }
    }
  }
  if([4,7,11,12,14,22,25,31,45,48,49].includes(id)){
    const thread=id===14?light:id===7||id===49?rose:gold
    const side=[4,7,11,14,48].includes(id)?1:-1
    const arc=[]
    for(let j=0;j<11;j++){
      const t=j/10, a=side*(.18+t*1.14)
      const v=[.245*sin(a),.087-.132*sin(t*PI),.189*cos(a)+.024]
      arc.push(v)
      if(j%2===0)clasp(node,thread,leather,...v,.011)
    }
    tube(node,thread,arc,.006,4)
    const [x,y,z]=arc[4]
    facet(node,thread,[x,y,z],[x+.018,y-.099,z],.024,.016)
  }
}

export function pauldron(shell,p,s){
  const {hero:id,gold,dark,primary,light}=p
  const spikes=[1,10,19,58,63].includes(id)
  const enamel=id===58?0x46474a:id===1?0x50414e:id===44?0x8b94a5:id===16?pearl:primary
  const cap=(u,t,d)=>{
    const a=PI*(u-.5)*1.33
    const r=.049+.116*sin(t*1.51)+d
    return [s*(.042+r*cos(a)),.148-.181*t-.039*t*t*cos(a*3),r*sin(a)]
  }
  weave(shell,enamel,18,p.detail===false?5:8,(u,t)=>cap(u,t,0),188)
  weave(shell,gold,18,2,(u,t)=>cap(u,1,-.018*t),188)
  patch(shell,gold,18,1,(u,t)=>cap(u,.891+.109*t,.006))
  const border=spikes?dark:gold
  for(let j=0;j<5;j++){
    const u=(j+.55)/5.1
    facet(shell,j===2?light:border,cap(u,.014,.004),cap(u,.92,.011),.016,.021,[s*cos(PI*(u-.5)),.28,sin(PI*(u-.5))])
  }
  if(!spikes&&id!==44&&id!==27){
    for(let j=0;j<3;j++){
      const start=[s*.064,-.123+.024*j,.156]
      const tip=[s*(.213+.032*j),.008+.073*j,.098]
      facet(shell,j===2?gold:enamel,start,tip,.034,.024)
    }
  }else if(id===58||id===1){
    for(const z of [-.057,.057]){
      rod(shell,gold,[s*.176,-.061,z],[s*.321,.047,z*1.33],.045,.002,5)
    }
  }
}
