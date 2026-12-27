import {shaped,rim as bezel,weave,ombre} from './tailoring-surface.js'
import {breastFur,bellyScales,bearing,engine,piston,impeller,locks,carapace,vertebrae} from './tailoring-chassis.js'
import {ball, box, group, loft, poly, rod, tube} from './mini.js'
import {band, brass, buckle, charcoal, clasp, facet, fit, leather, patch, pelt, sides, steel, tau} from './cuts.js'

export function spirit(node,p) {
  for(let i=0;i<4;i++) {
    const spiral=(u,t,d=0)=>{
      const a=u*tau+4*t+i*1.5
      const size=(.152-i*.022)*(1-.94*t)+d
      return [size*Math.cos(a)+Math.sin(t*6+i*.53)*.117,
        .21-(1.14-i*.148)*t,size*Math.sin(a)-t*t*.234+i*.024]
    }
    const mist=[p.dark,p.primary,0x275da2,p.light][i]
    ombre(patch(node,mist,p.detail===false?8:18,p.detail===false?13:30,spiral),p.light,mist)
    for(const side of sides){
      const curl=(u,t)=>{
        const [x,h,z]=spiral(.13+.48*side+.079*u,t)
        const bend=.164*Math.sin(Math.PI*t)*Math.sin(7*t+side*.96+i)
        return [x+side*bend,h-.069*t,z-.071*Math.sin(t*4)]
      }
      weave(node,i%2?p.gem:0x295486,3,20,curl,i%2?255:0)
    }
    patch(node,i===2 ? p.gem : p.light,2,12,(u,t)=>spiral(u*.056+.07,t,.008))
    // Slim separate wisps peel away from the vortex as the spiral tapers.
    patch(node,i%2 ? p.light : 0x367fb5,2,15,(u,t)=>{
      const [x,y,z]=spiral(.36+.149*u*(1-.76*t),t,.014)
      const a=4*t+i*1.5+2.69,r=.139*Math.sin(t*Math.PI)**2
      return [x+Math.cos(a)*r,y-.089*t,z+Math.sin(a)*r]
    })
  }
}

export function mermaid(node,p) {
  const sea=0x257685, aqua=0x71d0d0
  const profile=[[-.68,.034,.05,.279,-.234],[-.56,.062,.064,.098,-.179],
    [-.39,.096,.093,-.028,-.086],[-.19,.137,.121,-.065,-.032],
    [-.043,.171,.13,0,0],[.104,.162,.114,0,0],[.17,.11,.094,0,0]]
  shaped(node,p,sea,profile,{n:24})
  // The scales follow the bent centreline, including the narrow tail tip.
  for(let i=1;i<=4;i++){
    for(let j=-6;j<=7;j++){
      weave(node,(i+j)%2 ? 0x429795 : 0x348689,4,4,(u,v)=>{
        const a=(u+j-.5)*tau/14
        const t=.26*(1-Math.abs(2*u-1))+.7*v
        const [y,w,d,x,z]=profile[i+1].map((n,k)=>n+(profile[i][k]-n)*t)
        return [x+(w+.006)*Math.sin(a),y,z+(d+.009)*Math.cos(a)]
      })
    }
  }
  for(const s of sides){
    tube(node,p.gold,[[s*.118,.149,.033],[s*.168,.027,.039],[s*.134-.055,-.18,.024],
      [s*.087-.026,-.374,-.053],[.111+s*.046,-.556,-.136],[.269,-.669,-.212]],.011,5)
    const membrane=(u,t)=>{
      const r=Math.sin(Math.PI*u),f=Math.sin(Math.PI*t)
      const length=.437+.127*r+.021*Math.cos(u*tau*6)
      return [.245+length*t*(1-.27*u),-.641-.155*t+s*(.053+.276*t)*u+.046*f,
        -.196-t*(.309-.131*u)-.088*f+.024*t*Math.sin(u*tau*6)]
    }
    ombre(patch(node,aqua,24,12,membrane),s<0?0xf9afa4:0x52c0c6,s<0?0x64c8c4:0xf7c6b2)
    for(let j=0;j<7;j++)weave(node,0xf2ddb6,2,10,(u,t)=>{
      const [x,y,z]=membrane((j+.042*u)/6.05,t)
      return [x,y,z+.003]
    })
    for(let i=0;i<5;i++){
      const tip=[.336+.081*i,-.739+s*(.25-.031*i),-.323-.077*i]
      facet(node,i%2 ? aqua : 0x97dad4,[.226,-.61,-.205],tip,.068,.038,[0,.26,1])
      facet(node,i%2 ? 0xdbc8c4 : 0xeff3cb,[.286,-.659,-.18],tip,.019,.017,[0,.26,1])
    }
    facet(node,aqua,[s*.103,.121,.041],[s*.37,-.165,-.198],.1,.036,[s*.34,.17,1])
  }
}

export function coils(r,p) {
  const wine=0x7a203c, obsidian=0x2c2037
  shaped(r.body,p,wine,[[-.544,.146,.136,.096,-.087],[-.44,.156,.152,.087,-.034],
    [-.29,.133,.126,.015,-.009],[-.075,.172,.135],[.095,.163,.108],[.19,.117,.092]],{n:24})
  for(const [i,s] of sides.entries()){
    for(let j=0;j<7;j++){
      const y=.122-j*.076,x=Math.max(0,.017*j-.017)
      facet(r.body,j%2 ? wine : 0x992643,[x,y,.112-j*.002],[x+s*.14,y-.126,.037-j*.007],.045,.03)
    }
    facet(r.legs[i],wine,[0,.011,.047],[s*.083,-.317,-.059],.071,.051,[s,0,.2])
    facet(r.knees[i],p.gold,[0,.083,.051],[s*.089,-.069,.054],.032,.03)
  }
  // A thick spiral supports the waist. Its ground contact stays fixed while
  // the upper spine flexes and the paired scales travel with the gait.
  function loop(u,t,extra=0){
    const turn=10.99*t-.5
    const radius=.05+.51*Math.sin(t*2.5)
    const thick=(.173-.095*t**5)*(1-.95*t**13)+extra
    const ring=radius+thick*Math.cos(tau*u)
    return [Math.cos(turn)*ring,.522-.372*t+.9*thick*Math.sin(tau*u),.77*ring*Math.sin(turn)-.1]
  }
  weave(r.root,obsidian,p.detail===false?12:20,p.detail===false?58:84,loop)
  if(p.detail!==false){
    vertebrae(r.root,p,loop)
    bellyScales(r.body,p)
  }
  for(let i=0;i<30;i++){
    const gold=i%3===0
    patch(r.root,gold ? p.gold : 0x5b3445,16,gold ? 3 : 1,(u,v)=>{
      const raised=gold ? (v===0||v===1 ? -.006 : .024) : .009
      return loop(u,(i+v*(gold ? .136 : .067)+.39*Math.sin(u*tau))/31+.014,raised)
    })
  }
  patch(r.root,0x64253e,2,58,(u,t)=>loop(.153+u*.128,t,.004))
  for(let i=0;i<31;i++){
    for(const u of [-.038,.055,.148]){
      const t=(i+.5)/32
      patch(r.root,i%2 ? 0x5b2b42 : 0x492638,4,3,(v,w)=>{
        const edge=1-Math.abs(v*2-1)
        return loop(u+.087*v,t+.026*w+.006*edge,.011+.009*edge*Math.sin(w*Math.PI))
      })
    }
  }
  const tip=loop(.3,1)
  rod(r.root,p.gold,tip,[tip[0]+.124,.26,tip[2]],.041,.002,6)
}

export function aircraft(r,p) {
  const red=0xb43527,rim=0xe5d7b3,iron=0x3d393b
  const fuselage=group(r.body,0,-.052,0)
  const hull=group(fuselage)
  hull.rotation.x=Math.PI/2
  shaped(hull,p,red,[[-.905,.063,.067],[-.681,.102,.124],[-.39,.18,.18],
    [.12,.305,.301],[.416,.286,.275],[.508,.234,.239]],{n:28,finish:188})
  band(hull,rim,.379,.294,.293,.075)
  band(hull,iron,.456,.279,.278,.061)
  band(hull,p.gold,.496,.254,.252,.021)
  band(hull,rim,-.627,.127,.141,.053)
  band(fuselage,leather,.218,.243,.25,.074,0,-.034)
  band(fuselage,p.gold,.251,.247,.255,.018,0,-.034)
  ball(fuselage,0x799ca7,0,.268,.167,.153,.136,.067)
  tube(fuselage,p.gold,[[-.154,.236,.186],[-.112,.362,.172],[0,.398,.171],[.112,.362,.172],[.154,.236,.186]],.014)
  for(const [i,s] of sides.entries()){
    const wing=group(fuselage)
    wing.rotation.z=s*.101
    impeller(wing,p,s)
    poly(wing,red,[[s*.208,-.045,-.268],[s*.252,-.062,.274],[s*.992,-.074,.176],
      [s*1.024,-.067,.034],[s*.983,-.06,-.128],[s*.942,.004,.05],[s*.23,.048,.076]],
      [[0,1,2,3,4],[0,1,6],[1,6,5,2],[2,5,3],[3,5,4],[4,5,6,0]])
    for(const x of [.76,.87])box(wing,rim,s*x,-.023,.012,.063,.06,.3)
    for(const a of [-.7,.7])box(wing,rim,s*.46,.025,.049,.222,.02,.043).rotation.y=a
    rod(wing,steel,[s*.565,-.124,-.099],[s*.565,-.124,.206],.09,.111)
    rod(wing,iron,[s*.565,-.124,.193],[s*.565,-.124,.259],.114,.101)
    port(wing,s*.565,-.124,.277,.091,p.gold,0x4f798a)
    port(wing,s*.565,-.124,-.112,.093,steel,0xe77132).rotation.y=Math.PI
    for(let j=0;j<4;j++){
      const x=s*(.38+j*.18),h=.021-j*.014
      rod(wing,rim,[x,h-.033,-.086],[x,h,-.086],.012,.014,6)
    }
    for(let j=0;j<3;j++)box(fuselage,iron,s*.284,.041,-.041+j*.071,.039,.142,.04).rotation.x=-.26
    const upper=[s*.146,-.116,-.095],lower=[s*.161,-.339,.12]
    rod(r.legs[i],steel,[0,.003,0],upper,.042,.028)
    rod(r.legs[i],iron,upper,lower,.037,.032)
    const wheel=group(r.knees[i],s*.16,.02,.119)
    const tire=group(wheel)
    tire.rotation.z=Math.PI/2
    shaped(tire,p,iron,[[-.048,.082,.082],[-.038,.104,.104],[-.017,.112,.112],
      [.017,.112,.112],[.038,.104,.104],[.048,.082,.082]],{n:22})
    if(p.detail!==false)for(const y of [-.016,.016])bezel(tire,p,charcoal,y,.115,.115,.016,0,0,0)
    rod(wheel,p.gold,[s*.047,0,0],[s*.059,0,0],.057)
    rod(wheel,steel,[s*.058,0,0],[s*.072,0,0],.029,.022)
  }
  const tail=group(r.back,0,-.316,-.598)
  ball(tail,red,0,.107,-.033,.044,.228,.135).rotation.x=-.33
  ball(tail,red,0,.011,-.021,.39,.043,.117)
  box(tail,rim,0,.169,-.055,.092,.047,.206)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=.142*Math.sin(a),y=.142*Math.cos(a)
    rod(fuselage,iron,[x,y,.486],[x,y,.564],.062,.054)
    rod(fuselage,steel,[x,y,.563],[x,y,.571],.026,.019,6)
    rod(fuselage,brass,[x*1.65,y*1.65,.48],[x*1.65,y*1.65,.517],.014,.016,6)
  }
  // In the pilot's rig the trailing-hair slot is a rotor axle on the nose.
  const prop=group(r.hair)
  prop.rotation.z=.706
  for(const s of sides){
    ball(prop,iron,0,s*.318,0,.085,.316,.038)
    ball(prop,0xeaba41,0,s*.57,.001,.055,.079,.032)
  }
  rod(prop,brass,[0,0,-.051],[0,0,.055],.126,.108)
  rod(prop,iron,[0,0,.054],[0,0,.15],.11,.04)
}

// A recessed mouth, with an annular lip so the cavity remains visible at an angle.
function port(node,x,y,z,r,metal,core) {
  const socket=group(node,x,y,z)
  socket.scale.setScalar(r)
  rod(socket,charcoal,[0,0,-.44],[0,0,.11],1,.95,10)
  patch(socket,metal,10,3,(u,t)=>{
    const i=Math.round(t*3),radius=[1,1,.74,.69][i]
    return [Math.sin(u*tau)*radius,Math.cos(u*tau)*radius,[-.12,.44,.44,.07][i]]
  })
  rod(socket,core,[0,0,.115],[0,0,.151],.44,.39,8)
  return socket
}

function hydraulic(node,x1,y1,x2,y2) {
  const midX=(x1+x2)*.5,midY=(y1+y2)*.5
  rod(node,charcoal,[x1,y1,0],[x2,y2,0],.064)
  for(const s of sides){
    const z=s*.059
    rod(node,0xc2c9d4,[x1,y1,z],[midX,midY,z],.027)
    rod(node,brass,[midX,midY,z],[x2,y2,z],.04)
    rod(node,charcoal,[midX,midY,z],[midX+.19*(x2-midX),midY+.19*(y2-midY),z],.046)
  }
}

export function crab(r,p) {
  const g=r.body
  const pump=group(g,-.246,.518,-.195)
  pump.rotation.z=.235
  loft(pump,p.dark,[[-.186,.113,.117],[.076,.149,.158],[.223,.113,.123]],9)
  band(pump,p.gold,.178,.148,.155,.053)
  port(pump,0,.218,0,.104,p.gold,p.gem).rotation.x=-Math.PI/2
  port(pump,0,.025,-.15,.109,p.gold,p.gem).rotation.y=Math.PI
  tube(g,p.dark,[[-.246,.476,-.294],[-.045,.537,-.343],[.179,.33,-.227],[.196,.075,-.148]],.049)
  tube(g,p.gem,[[-.234,.476,-.329],[-.057,.537,-.38],[.184,.33,-.266],[.196,.075,-.171]],.02)
  shaped(g,p,p.dark,[[-.274,.219,.213],[-.089,.377,.315],[.11,.35,.274],[.194,.279,.244]],{finish:188,n:24})
  for(const y of [-.22,-.166])bezel(g,p,steel,y,.286+.84*(y+.22),.267+.7*(y+.22),.032)
  band(g,steel,.169,.304,.249,.047)
  for(let i=0;i<6;i++){
    const a=i*tau/6,x=Math.sin(a),z=Math.cos(a)
    const tank=group(g,x*.305,-.047,z*.271)
    tank.rotation.y=a
    ombre(shaped(tank,p,p.gem,[[-.091,.064,.064],[-.074,.074,.074],
      [.091,.074,.074],[.116,.058,.058]],{finish:255}),0x609525,0xdafa58,255)
    if(p.detail!==false)for(let j=0;j<5;j++){
      const y=.068-j*.027
      rod(tank,p.gold,[.018,y,.072],[j%2?.031:.042,y,.066],.004,.004,5)
    }
    for(const h of [-.096,.113])band(tank,p.gold,h,.097,.087,.051)
    box(tank,0xdffa8c,-.031,.018,.07,.012,.126,.013)
    for(const s of sides)box(tank,p.dark,s*.077,.001,.012,.036,.275,.101)
  }
  for(const [i,s] of sides.entries()){
    for(const angle of [-1.05,1.05]){
      const support=group(g)
      support.rotation.y=angle
      const elbow=[s*.411,.026,0],knee=[s*.56,-.29,0],end=[s*.642,-.854,.037]
      hydraulic(support,0,0,elbow[0],elbow[1])
      bearing(support,p,knee[0],knee[1],-.075,.087,steel,p.gold,Math.PI)
      tube(support,p.gold,[[s*.345,.076,-.028],[s*.452,.107,-.068],[s*.536,-.115,-.08],[s*.549,-.271,-.071]],.014)
      if(p.detail!==false)for(const v of sides){
        rod(support,steel,[s*.48,-.066,v*.098],[s*.555,-.262,v*.078],.019,.014)
        rod(support,charcoal,[s*.433,-.015,v*.101],[s*.509,-.161,v*.087],.032,.029)
      }
      rod(support,p.dark,elbow,knee,.122,.079,6)
      rod(support,p.gold,[s*.494,-.158,0],[s*.516,-.194,0],.11,.109,6)
      rod(support,p.primary,knee,end,.104,.007,5)
      facet(support,0x574d42,[s*.506,-.114,.112],[s*.647,-.593,.053],.071,.051)
      facet(support,steel,[s*.474,-.146,.095],end,.061,.04)
      facet(support,p.gold,[s*.562,-.243,.103],[s*.652,-.779,.053],.025,.021)
      port(support,knee[0],knee[1],.084,.076,p.gold,steel)
      tube(support,charcoal,[[s*.291,.079,0],[s*.445,.136,0],[s*.571,-.06,0],knee],.026)
      clasp(support,charcoal,brass,elbow[0],elbow[1],.057,.115)
    }
    const thigh=r.legs[i],shin=r.knees[i]
    hydraulic(thigh,0,0,s*.266,.061)
    rod(thigh,p.dark,[s*.266,.061,0],[s*.39,-.426,0],.129,.072,6)
    clasp(thigh,steel,brass,s*.266,.05,.065,.117)
    rod(shin,p.primary,[s*.39,.044,0],[s*.532,-.529,.055],.112,.009,6)
    facet(shin,steel,[s*.38,.059,.066],[s*.532,-.529,.056],.056,.034)
    port(shin,s*.39,.034,.081,.082,p.gold,steel)
    bearing(shin,p,s*.39,.034,-.076,.085,steel,p.gold,Math.PI)
  }
}

function machineLeg(r,p,i,s) {
  const frame=p.hero===28,t=r.legs[i],shin=r.knees[i],a=p.anatomy
  const thigh=fit(t,1,a.leg),leg=fit(shin,1,a.leg)
  hydraulic(thigh,0,.023,0,-.391)
  clasp(thigh,charcoal,p.gold,0,-.367,.079,.11)
  piston(leg,p,s,frame)
  shaped(leg,p,frame ? p.light : p.primary,
    [[-.401,.102,.11],[-.193,.119,.142],[-.044,.139,.15],[.032,.093,.104]],{finish:188,n:18,section:frame?.9:.58})
  facet(leg,frame ? p.primary : steel,[0,.02,.142],[s*.018,-.341,.143],.11,.034)
  band(leg,p.gold,-.36,.129,.124,.057)
  tube(leg,charcoal,[[s*.091,.016,-.042],[s*.159,-.109,-.079],[s*.144,-.298,-.091],[s*.068,-.373,-.03]],.022)
  port(leg,s*.014,-.036,.147,.083,p.gold,frame ? p.gem : steel)
  if(!frame){
    loft(thigh,p.primary,[[-.305,.094,.109],[-.158,.119,.142],[-.072,.106,.129]],8)
    band(thigh,p.dark,-.273,.113,.132,.044)
    for(let j=0;j<3;j++)box(thigh,charcoal,0,-.129-.04*j,.136,.109,.02,.018)
  }
  const shoe=fit(r.feet[i],1,a.leg)
  shaped(shoe,p,charcoal,[[-.113,.146,.208,0,.074],[-.096,.161,.224,0,.074],
    [-.05,.156,.209,0,.065],[.052,.123,.173,0,.028]],{finish:188,n:18,hard:true,section:frame?.77:.48})
  band(shoe,frame ? p.gold : steel,-.089,.163,.226,.041,0,.076)
  port(shoe,s*.138,.016,.003,.069,brass,charcoal).rotation.y=s*Math.PI/2
  for(let j=-1;j<=1;j++){
    const toe=group(shoe,j*.094,0,.188-.026*Math.abs(j))
    shaped(toe,p,frame ? p.gold : steel,[[-.103,.046,.114],[-.09,.054,.121],
      [-.052,.054,.116],[.051,.045,.076,0,-.042],[.064,.037,.061,0,-.048]],
      {finish:188,n:12,hard:true,section:frame?.72:.33})
    box(toe,frame ? p.primary : charcoal,0,-.039,.101,.071,.022,.021)
  }
}

export function robot(r,p) {
  const frame=p.hero===28,body=r.body
  engine(body,p)
  shaped(body,p,charcoal,[[-.144,.187,.15],[.125,.252,.207],[.351,.232,.18]],{finish:188})
  for(let j=0;j<4;j++)bezel(body,p,j%2?steel:brass,-.107+j*.033,.214+.01*j,.182+.009*j,.018)
  band(body,brass,.036,.245,.221,.079)
  if(frame){
    shaped(body,p,p.primary,[[.099,.226,.243],[.204,.346,.294],[.371,.406,.342],
      [.519,.389,.327],[.684,.287,.227],[.74,.148,.147]],{n:32,finish:188})
    clasp(body,0x775033,0x274389,0,.449,.339,.179)
    port(body,0,.449,.384,.139,p.gold,p.gem)
    clasp(body,0x468aff,p.gem,0,.449,.427,.091)
    for(let j=0;j<8;j++){
      const x=Math.sin(j*tau/8),y=Math.cos(j*tau/8)
      facet(body,p.gold,[x*.114,.449+y*.114,.446],[x*.227,.449+y*.227,.303],.051,.029)
    }
    band(body,p.gold,.711,.264,.202,.034)
    const motor=port(body,0,.413,-.377,.213,p.gold,0x26416d)
    motor.rotation.y=Math.PI
    for(let j=0;j<8;j++){
      const vane=group(motor)
      vane.rotation.z=j*tau/8
      facet(vane,steel,[0,.101,.174],[.35,.631,.242],.131,.109)
    }
    clasp(motor,p.gold,p.gem,0,0,.287,.237)
    for(const s of sides){
      for(let j=0;j<4;j++)facet(body,p.gold,[s*.119,.367-.044*j,.343-j*.013],[s*(.329-.012*j),.573-.062*j,.211],.036,.024,[s*.4,.1,1])
      facet(body,0x23356b,[s*.019,.325,.36],[s*.065,.01,.287],.076,.045)
      rod(body,p.gold,[s*.13,.336,.323],[s*.062,.008,.288],.012)
      tube(body,p.gold,[[s*.145,.624,-.11],[s*.242,.799,-.15],[s*.223,.893,-.198]],.019)
      for(let j=0;j<4;j++)facet(body,p.gold,[s*(.178+.018*j),.659+.047*j,-.139],[s*(.312-.005*j),.749+.054*j,-.138],.035,.026)
    }
  }else{
    shaped(body,p,p.primary,[[.103,.214,.27],[.136,.245,.281],[.307,.399,.321],
      [.524,.421,.314],[.555,.427,.307]],{n:20,section:.75,finish:188,hard:true})
    band(body,steel,.552,.432,.319,.036)
    box(body,0x8e362c,0,.343,.31,.451,.244,.034)
    box(body,p.dark,0,.35,-.311,.344,.241,.059)
    for(let j=0;j<4;j++)box(body,steel,0,.269+j*.053,-.343,.298,.027,.041).rotation.x=.31
    for(const x of [-.193,.193])for(const h of [.252,.434])rod(body,p.gold,[x,h,.319],[x,h,.349],.016)
    for(let i=0;i<5;i++){
      const x=.076*(i-2)
      facet(body,0xffaa29,[x,.45,.327],[x+.041,.237+.053*(i%2),.333],.055,.016)
    }
    loft(body,leather,[[.48,.184,.154],[.701,.169,.103],[.829,.071,.052]])
    for(const s of sides){
      const exhaust=group(body,s*.326,.451,-.225)
      exhaust.rotation.z=-s*.28
      loft(exhaust,p.dark,[[0,.077,.077],[.182,.071,.071],[.305,.059,.059]],8)
      for(const y of [.112,.231])band(exhaust,brass,y,.084,.084,.037)
      port(exhaust,0,.303,0,.083,steel,p.gem).rotation.x=-Math.PI/2
      tube(body,charcoal,[[s*.324,.448,-.231],[s*.468,.291,-.208],[s*.392,.088,-.084],[s*.168,.024,-.031]],.041)
      for(let j=0;j<3;j++)box(body,p.dark,s*.301,.435-.051*j,.213,.117,.029,.042).rotation.y=s*.708
      for(const h of [.274,.486])rod(body,brass,[s*.25,h,.197],[s*.259,h,.27],.017,.022,6)
      tube(body,brass,[[s*.132,.54,.074],[s*.112,.732,.089],[s*.136,.723,-.038],[s*.144,.591,-.093]],.022)
      rod(body,p.dark,[s*.126,.693,0],[s*.223,.568,.195],.057,.045)
      rod(body,charcoal,[s*.178,.509,.186],[s*.216,.654,.201],.021)
      ball(body,p.gold,s*.211,.603,.197,.043)
    }
  }
  for(const [i,s] of sides.entries()){
    machineLeg(r,p,i,s)
    const shoulder=fit(r.arms[i],1,p.anatomy.arm),elbow=fit(r.elbows[i],1,p.anatomy.arm)
    if(frame){
      ball(shoulder,p.primary,0,-.016,0,.205,.2,.203)
      band(shoulder,p.gold,.001,.217,.213,.043)
      band(shoulder,p.dark,-.056,.209,.21,.056)
      facet(shoulder,p.gold,[0,.175,.092],[s*.126,-.094,.184],.059,.026)
      port(shoulder,0,.026,.198,.071,p.gold,0x274389)
    }else{
      port(shoulder,0,-.024,.068,.123,brass,steel)
      tube(shoulder,charcoal,[[s*.061,0,0],[s*.143,-.094,-.023],[s*.129,-.215,0],[s*.05,-.263,0]],.021)
    }
    hydraulic(shoulder,0,-.063,0,-.275)
    bearing(elbow,p,s*.062,0,0,.079,brass,frame?p.gem:steel,s*Math.PI/2)
    if(frame){
      for(let j=0;j<4;j++){
        const shell=(u,t,d=0)=>{
          const a=tau*(j+.04+.92*u)/4,r=.225*Math.sin(.4+1.18*t)+d
          return [r*Math.sin(a),.182*Math.cos(.4+1.18*t),r*Math.cos(a)]
        }
        weave(shoulder,j===2?p.dark:p.primary,8,7,shell,188)
        weave(shoulder,p.gold,8,2,(u,t)=>shell(u,.886+.1*t,.006),188)
      }
    }
    loft(elbow,p.dark,[[-.262,.082,.08],[-.143,.116,.103],[.041,.071,.072]],8)
    for(const y of [-.226,-.09])band(elbow,p.gold,y,.119,.111,.038)
    ball(r.hands[i],charcoal,0,0,0,.072)
  }
}

function rider(back) {
  const jacket=0x48758c, glove=0x492f2e
  const g=group(back,0,.378,-.038)
  loft(g,jacket,[[0,.091,.083],[.168,.092,.086],[.253,.123,.087],[.304,.058,.054]])
  for (const y of [.061,.151,.188])band(g,0x325067,y,.101,.092,.025)
  band(g,0xe36c29,.254,.125,.104,.059)
  for (const s of sides){
    rod(g,0x393844,[s*.054,.027,0],[s*.221,.004,.095],.061,.052)
    rod(g,glove,[s*.222,.007,.094],[s*.249,-.113,.149],.043,.051)
    ball(g,glove,s*.253,-.114,.164,.062,.053,.071)
    rod(g,jacket,[s*.096,.221,0],[s*.207,.249,.03],.051,.064)
    rod(g,jacket,[s*.204,.243,.034],[s*.271,.369,.063],.064,.039)
    ball(g,glove,s*.276,.381,.077,.051,.054,.044)
  }
}

function paw(node,p) {
  const monster=p.hero===34, wolf=p.hero===62
  const base=monster ? p.dark : wolf ? 0x393442 : 0x51413c
  shaped(node,p,base,[[0,.108,.127,0,.053],[.054,.125,.151,0,.058],
    [.104,.108,.099,0,.008],[.162,.069,.079]],{finish:monster?188:124})
  for(let j=-1;j<=1;j++){
    const x=j*.076,z=.172-.022*Math.abs(j)
    loft(node,base,[[0,.046,.051,x,z],[.055,.052,.072,x,z],[.093,.029,.041,x,z-.01]],7)
    const nail=monster ? p.gold : wolf ? 0xd5c8b0 : 0xb1a18a
    shaped(node,p,nail,[[.005,.002,.003,x*1.28,z+.146],[.061,.028,.043,x*1.14,z+.092],
      [.081,.035,.036,x,z+.045],[.093,.012,.014,x,z+.024]],{n:12,finish:monster?188:0})
    facet(node,monster ? p.primary : p.skin,[x,.113,z-.046],[x,.065,z+.059],.035,.019,[0,1,.23])
  }
}

function wolfMantle(r,p){
  const g=r.back
  // The arch shares its mantle joint with the three lower tanks.
  const arch=group(g,0,.515,-.219)
  for(const [z,c] of [[-.039,0x638327],[.005,p.gem]]){
    tube(arch,c,[[-.327,-.024,z],[-.18,.061,z],[0,.095,z],[.18,.061,z],[.327,-.024,z]],.05,8)
  }
  for(const x of [-.188,0,.188]){
    const brace=group(arch,x,x===0 ? .093 : .056,0)
    brace.rotation.z=Math.PI/2-Math.sign(x)*.39
    band(brace,0x966d4a,0,.068,.089,.047,0,-.016)
  }
  for(const s of sides){
    const vessel=group(g,s*.268,.349,-.218)
    vessel.rotation.z=-s*.344
    loft(vessel,p.gem,[[-.141,.08,.08],[.113,.079,.079],[.157,.061,.061]],10)
    for(const y of [-.127,.091,.152])band(vessel,0x9e764d,y,.096,.096,.036)
    tube(vessel,p.gem,[[s*.04,-.12,0],[s*.141,-.164,.039],[s*.152,-.259,.137],[s*.074,-.304,.304],[-s*.039,-.325,.361]],.019)
    rod(vessel,brass,[s*.066,-.306,.307],[s*.014,-.318,.344],.036,.033)
    for(let j=0;j<6;j++){
      const y=.445-.054*j,x=.114+.033*j
      const tip=[s*(x+.23),y+.094-.041*j,-.186+.044*j]
      facet(g,j%2?p.primary:p.dark,[s*x,y-.121,.198],tip,.131,.096,[s*.61,.45,.62])
      facet(g,0x645c70,[s*(x+.069),y-.033,.191],tip,.042,.036,[s*.51,.42,.74])
    }
  }
}

export function beast(r,p) {
  const wolf=p.hero===62, yeti=p.hero===36, beetle=p.hero===34
  const fur=wolf ? 0x373342 : yeti ? 0x788f48 : p.primary
  const belly=wolf ? 0x87746f : yeti ? 0xbac782 : p.dark
  const {width,torso,arm,leg}=p.anatomy
  const body=fit(r.body,width,torso)
  shaped(body,p,fur,[[-.113,.136,.125],[.114,yeti ? .226 : .164,.143],
    [.27,.201,.158],[.459,.232,.184],[.588,.23,.186],[.703,.147,.116],[.77,.101,.108]],{finish:beetle?188:124,n:24,fold:beetle?0:.007})
  shaped(body,p,belly,[[yeti?-.086:.014,.041,.043,0,.074],[.129,.158,.096,0,.08],
    [.266,.18,.113,0,.079],[.414,.188,.128,0,.071],[.565,.147,.094,0,.074],[.661,.069,.062,0,.066]],
    {finish:beetle?188:124,n:22})
  if(beetle)carapace(body,p)
  else{
    if(p.detail!==false)breastFur(body,p)
    locks(body,p,fur,belly,.565,.198,.169,.189,15)
    locks(body,p,fur,yeti?0x536736:0x655465,.332,.178,.141,.17,13,.52)
  }
  if(yeti){
    rider(r.back)
    for(let i=0;i<3;i++){
      const y=.596-i*.166
      for(let j=-2;j<=2;j++)facet(body,(i+j)%2 ? fur : 0x627c40,
        [j*.049,y,-.147],[j*.079+.023*Math.cos(i+j),y-.26+.037*Math.sin(i+j*3),-.213+.021*Math.abs(j)],
        .063,.048,[j*.21,.11,-1])
    }
    for(const s of sides){
      const armJoint=group(r.body,s*.271,.315,-.094)
      rod(armJoint,fur,[0,0,0],[s*.284,-.174,-.119],.126,.111)
      rod(armJoint,belly,[s*.284,-.174,-.119],[s*.367,-.367,.056],.105,.089)
      ball(armJoint,0x423a3c,s*.37,-.383,.076,.093,.121,.09)
      for(let j=-1;j<=1;j++){
        const x=s*.37+j*.052
        rod(armJoint,0x423a3c,[x,-.372,.12],[x,-.457,.177],.037,.028,6)
        rod(armJoint,0xbeb489,[x,-.457,.177],[x,-.509,.223],.031,.002,6)
      }
      pelt(armJoint,fur,belly)
    }
    tube(body,leather,[[-.16,.021,.074],[-.092,.189,.196],[.041,.376,.193],[.191,.53,.099]],.011)
    for(let i=0;i<5;i++){
      const x=i*.047-.123,h=.155+.069*i
      rod(body,leather,[x,h+.021,.199],[x+.062,h-.031,.204],.011)
    }
  }
  if(wolf){
    wolfMantle(r,p)
    for(const s of sides){
      tube(body,leather,[[s*.166,.588,-.078],[s*.133,.399,-.149],[s*.071,.237,-.163],[s*.019,.073,-.147]],.026)
      facet(body,0x544450,[s*.199,.565,-.077],[s*.077,.153,-.161],.064,.052,[s*.419,0,-1])
      port(body,s*.084,.259,-.188,.028,brass,charcoal).rotation.y=Math.PI
    }
    pelt(group(body,0,.626,-.06),0x342f3d,0x515269,.186)
    for(const s of sides)for(let j=0;j<3;j++){
      facet(body,j===0 ? p.skin : belly,[s*.161,.56-.055*j,.104],
        [s*.009,.382-.072*j,.218],.044,.045)
      facet(body,j%2 ? p.primary : 0x534752,[s*.119,.469-.061*j,.17],
        [s*.204,.29-.069*j,.111],.048,.053,[s*.55,.169,.87])
    }
    band(body,leather,.072,.172,.156,.075)
    buckle(body,brass,0,.074,.172)
    for(let j=0;j<15;j++){
      const a=j*tau/15,x=Math.sin(a),z=Math.cos(a)
      facet(body,j%2 ? charcoal : 0x483b42,[x*.154,.055,z*.14],
        [x*.217,-.34+.07*(j%3),z*.207],.08,.047,[x,0,z])
    }
  }
  if(beetle){
    for(let j=0;j<3;j++){
      const y=.259+j*.166
      band(body,p.gold,y,.25,.206,.066)
      for(const s of sides){
        facet(body,p.primary,[0,y,.197],[s*.241,y+.166,.047],.117,.077)
        facet(body,p.light,[s*.094,y,.194],[s*.293,y+.155,.045],.037,.043)
      }
    }
  }
  for(const [i,s] of sides.entries()){
    const k=wolf ? 1.43 : 1.71
    const shoulder=fit(r.arms[i],k,arm), forearm=fit(r.elbows[i],k,arm)
    const thigh=fit(r.legs[i],k,leg), shin=fit(r.knees[i],k,leg)
    const hand=fit(r.hands[i],k,k)
    shaped(shoulder,p,p.skin,[[-.331,.026,.034],[-.298,.061,.067],[-.22,.083,.078],
      [-.134,.098,.092],[.011,.086,.097],[.081,.034,.043]],{finish:beetle?188:62})
    shaped(forearm,p,p.skin,[[-.282,.047,.061],[-.193,.072,.073],[-.126,.091,.089],
      [-.056,.098,.093],[.016,.075,.079],[.063,.033,.034]],{finish:beetle?188:62})
    if(beetle){
      ball(shoulder,p.primary,0,0,0,.091,.118,.119)
      facet(shoulder,p.gold,[s*.022,.048,.119],[s*.139,-.168,.044],.081,.04)
      facet(shoulder,p.gem,[s*.034,.016,.142],[s*.111,-.116,.092],.043,.029)
      band(shoulder,p.gold,-.061,.102,.109,.049)
      band(forearm,p.gold,-.17,.092,.092,.046)
    }else{
      locks(shoulder,p,fur,wolf?0x625568:belly,.04,.092,.099,.186,11,.41)
      locks(forearm,p,wolf?p.skin:fur,fur,-.053,.091,.097,.159,9)
      pelt(shoulder,fur,wolf ? 0x5d5362 : belly,.198)
      pelt(group(forearm,0,-.014,-.019),wolf ? p.skin : fur,fur,.204)
      if(wolf){
        loft(forearm,0x54464a,[[-.23,.082,.084],[-.141,.098,.107],[-.066,.116,.118]],8)
        band(forearm,brass,-.104,.121,.128,.029)
        band(forearm,p.gold,-.222,.078,.077,.029)
        facet(forearm,brass,[0,-.024,.133],[0,-.248,.094],.092,.036)
        facet(forearm,0x514858,[0,-.053,.151],[0,-.226,.112],.071,.035)
        facet(forearm,p.gem,[0,-.074,.183],[0,-.183,.15],.014,.009)
        for(let j=0;j<3;j++)facet(forearm,0x685968,[s*.068,-.189+.045*j,.07],
          [s*(.157+.018*j),-.082+.054*j,.015],.037,.024)
      }else if(yeti){
        band(shoulder,leather,-.033,.139,.137,.051)
        tube(forearm,0x5b4940,[[-.034,-.059,.081],[.006,-.124,.095],[.011,-.19,.075]],.009)
        for(let j=0;j<3;j++)rod(forearm,leather,[-.041,-.063-.04*j,.088],[.019,-.091-.04*j,.087],.008)
      }
    }
    ball(hand,wolf ? fur : p.dark,0,0,0,.076,.078,.073)
    if(!wolf)for(let j=-1;j<=1;j++){
      const x=.044*j
      shaped(hand,p,p.dark,[[-.091,.021,.021,x,.06],[-.063,.026,.031,x,.053],
        [-.024,.027,.025,x,.046],[.011,.023,.024,x,.041]],{n:10,finish:beetle?188:124})
      shaped(hand,p,beetle?p.gold:0xc9b79d,[[-.139,.002,.003,x*1.14,.115],[-.122,.011,.014,x*1.06,.082],
        [-.1,.018,.021,x,.064],[-.079,.021,.021,x,.056]],{n:9,finish:beetle?188:0})
    }
    shaped(thigh,p,fur,[[-.478,.034,.036],[-.434,.072,.074],[-.258,.096,.121,0,.051],
      [-.107,.106,.118,0,.017],[-.051,.103,.112],[.036,.09,.092]],{finish:beetle?188:124})
    shaped(shin,p,fur,[[-.47,.054,.074],[-.243,.067,.081,0,-.046],
      [-.177,.078,.076,0,-.05],[-.044,.061,.092],[.043,.072,.067],[.089,.032,.038]],{finish:beetle?188:124})
    if(beetle){
      band(shin,p.gold,-.092,.081,.098,.052)
      band(shin,p.gold,-.341,.075,.106,.057)
      facet(shin,p.gold,[0,.031,.093],[s*.012,-.291,.083],.092,.055)
      facet(shin,p.gem,[0,-.014,.128],[s*.012,-.21,.114],.047,.037)
    }else{
      pelt(group(thigh,0,-.071,0),fur,p.skin,.273)
      pelt(group(shin,0,-.117,-.058),fur,p.skin,.228)
    }
    paw(group(fit(r.feet[i],k,leg),0,-.113,0),p)
  }
}
