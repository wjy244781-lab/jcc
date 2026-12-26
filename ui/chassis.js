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
    patch(node,[p.dark,p.primary,0x275da2,p.light][i],8,13,spiral)
    patch(node,i===2 ? p.gem : p.light,2,12,(u,t)=>spiral(u*.056+.07,t,.008))
  }
}

export function mermaid(node,p) {
  const sea=0x257685, aqua=0x71d0d0
  loft(node,sea,[[-.68,.034,.05,.279,-.234],[-.56,.062,.064,.098,-.179],
    [-.39,.096,.093,-.028,-.086],[-.19,.137,.121,-.065,-.032],
    [-.043,.171,.13],[.104,.162,.114],[.17,.11,.094]],14)
  for(const s of sides){
    tube(node,p.gold,[[s*.118,.149,.033],[s*.168,.027,.039],[s*.134-.055,-.18,.024],
      [s*.087-.026,-.374,-.053],[.111+s*.046,-.556,-.136],[.269,-.669,-.212]],.011,5)
    for(let i=0;i<5;i++){
      const tip=[.336+.081*i,-.739+s*(.25-.031*i),-.323-.077*i]
      facet(node,i%2 ? aqua : 0x97dad4,[.226,-.61,-.205],tip,.068,.038,[0,.26,1])
      facet(node,i%2 ? 0xdbc8c4 : 0xeff3cb,[.286,-.659,-.18],tip,.019,.017,[0,.26,1])
    }
    facet(node,aqua,[s*.103,.121,.041],[s*.37,-.165,-.198],.1,.036,[s*.34,.17,1])
    for(let j=0;j<5;j++){
      const m=(.14-.011*j)*s,h=.09-.066*j
      facet(node,j%2 ? p.primary : p.light,[-.011*j,h,.128-j*.009],[m-.017*j,h-.136,.047-j*.009],.035,.016)
    }
  }
}

export function coils(r,p) {
  const wine=0x7a203c, obsidian=0x2c2037
  loft(r.body,wine,[[-.544,.146,.136,.096,-.087],[-.44,.156,.152,.087,-.034],
    [-.29,.133,.126,.015,-.009],[-.075,.172,.135],[.095,.163,.108],[.19,.117,.092]],14)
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
  patch(r.root,obsidian,12,58,loop)
  for(let i=0;i<30;i++){
    patch(r.root,i%3===0 ? p.gold : 0x5b3445,8,1,(u,v)=>loop(u,(i+v*.067+.39*Math.sin(u*tau))/31+.014,.009))
  }
  patch(r.root,0x64253e,2,58,(u,t)=>loop(.153+u*.128,t,.004))
  const tip=loop(.3,1)
  rod(r.root,p.gold,tip,[tip[0]+.124,.26,tip[2]],.041,.002,6)
}

export function aircraft(r,p) {
  const red=0xb43527,rim=0xe5d7b3,iron=0x3d393b
  const fuselage=group(r.body,0,-.052,0)
  const hull=group(fuselage)
  hull.rotation.x=Math.PI/2
  loft(hull,red,[[-.905,.063,.067],[-.681,.102,.124],[-.39,.18,.18],
    [.12,.305,.301],[.416,.286,.275],[.508,.234,.239]],16)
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
    poly(wing,red,[[s*.208,-.045,-.268],[s*.252,-.062,.274],[s*.992,-.074,.176],
      [s*1.024,-.067,.034],[s*.983,-.06,-.128],[s*.942,.004,.05],[s*.23,.048,.076]],
      [[0,1,2,3,4],[0,1,6],[1,6,5,2],[2,5,3],[3,5,4],[4,5,6,0]])
    for(const x of [.76,.87])box(wing,rim,s*x,-.023,.012,.063,.06,.3)
    for(const a of [-.7,.7])box(wing,rim,s*.46,.025,.049,.222,.02,.043).rotation.y=a
    rod(wing,steel,[s*.565,-.124,-.099],[s*.565,-.124,.206],.09,.111)
    rod(wing,iron,[s*.565,-.124,.193],[s*.565,-.124,.259],.114,.101)
    rod(wing,p.gold,[s*.565,-.124,.26],[s*.565,-.124,.297],.079,.053)
    const upper=[s*.146,-.116,-.095],lower=[s*.161,-.339,.12]
    rod(r.legs[i],steel,[0,.003,0],upper,.042,.028)
    rod(r.legs[i],iron,upper,lower,.037,.032)
    const wheel=group(r.knees[i],s*.16,.02,.119)
    rod(wheel,iron,[-.048,0,0],[.048,0,0],.112)
    rod(wheel,p.gold,[s*.047,0,0],[s*.059,0,0],.057)
  }
  const tail=group(r.back,0,-.316,-.598)
  ball(tail,red,0,.107,-.033,.044,.228,.135).rotation.x=-.33
  ball(tail,red,0,.011,-.021,.39,.043,.117)
  box(tail,rim,0,.169,-.055,.092,.047,.206)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=.142*Math.sin(a),y=.142*Math.cos(a)
    rod(fuselage,iron,[x,y,.486],[x,y,.564],.062,.054)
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

function hydraulic(node,x1,y1,x2,y2) {
  const midX=(x1+x2)*.5,midY=(y1+y2)*.5
  rod(node,charcoal,[x1,y1,0],[x2,y2,0],.064)
  for(const s of sides){
    const z=s*.046
    rod(node,steel,[x1,y1,z],[midX,midY,z],.027)
    rod(node,brass,[midX,midY,z],[x2,y2,z],.04)
  }
}

export function crab(r,p) {
  const g=r.body
  loft(g,p.dark,[[-.274,.219,.213],[-.089,.377,.315],[.11,.35,.274],[.194,.279,.244]],12)
  band(g,steel,.169,.304,.249,.047)
  for(let i=0;i<6;i++){
    const a=i*tau/6,x=Math.sin(a),z=Math.cos(a)
    const tank=group(g,x*.305,-.047,z*.271)
    tank.rotation.y=a
    rod(tank,p.gem,[0,-.08,0],[0,.117,0],.074)
    for(const h of [-.096,.113])band(tank,p.gold,h,.097,.087,.051)
    for(const s of sides)box(tank,p.dark,s*.077,.001,.012,.036,.275,.101)
  }
  for(const [i,s] of sides.entries()){
    for(const angle of [-1.05,1.05]){
      const support=group(g)
      support.rotation.y=angle
      const elbow=[s*.411,.026,0],knee=[s*.56,-.29,0],end=[s*.642,-.854,.037]
      hydraulic(support,0,0,elbow[0],elbow[1])
      rod(support,p.dark,elbow,knee,.122,.079,6)
      rod(support,p.primary,knee,end,.104,.007,5)
      facet(support,steel,[s*.474,-.146,.095],end,.061,.04)
      clasp(support,charcoal,brass,elbow[0],elbow[1],.057,.115)
    }
    const thigh=r.legs[i],shin=r.knees[i]
    hydraulic(thigh,0,0,s*.266,.061)
    rod(thigh,p.dark,[s*.266,.061,0],[s*.39,-.426,0],.129,.072,6)
    clasp(thigh,steel,brass,s*.266,.05,.065,.117)
    rod(shin,p.primary,[s*.39,.044,0],[s*.532,-.529,.055],.112,.009,6)
    facet(shin,steel,[s*.38,.059,.066],[s*.532,-.529,.056],.056,.034)
  }
}

function machineLeg(r,p,i,s) {
  const frame=p.hero===28,t=r.legs[i],shin=r.knees[i],a=p.anatomy
  const thigh=fit(t,1,a.leg),leg=fit(shin,1,a.leg)
  hydraulic(thigh,0,.023,0,-.391)
  clasp(thigh,charcoal,p.gold,0,-.367,.079,.11)
  loft(leg,frame ? p.light : p.primary,
    [[-.401,.102,.11],[-.193,.119,.142],[-.044,.139,.15],[.032,.093,.104]],8)
  facet(leg,frame ? p.primary : steel,[0,.02,.142],[s*.018,-.341,.143],.11,.034)
  band(leg,p.gold,-.36,.129,.124,.057)
  loft(leg,charcoal,[[-.511,.153,.224,0,.074],[-.451,.156,.209,0,.065],[-.369,.123,.173,0,.028]],8)
  band(leg,p.gold,-.492,.159,.224,.038,0,.076)
  for(let j=-1;j<=1;j++){
    box(leg,frame ? p.primary : steel,j*.086,-.415,.206,.078,.106,.14).rotation.x=.31
  }
}

export function robot(r,p) {
  const frame=p.hero===28,body=r.body
  loft(body,charcoal,[[-.144,.187,.15],[.125,.252,.207],[.351,.232,.18]],10)
  band(body,brass,.036,.245,.221,.079)
  if(frame){
    loft(body,p.primary,[[.099,.226,.243],[.204,.346,.294],[.371,.406,.342],
      [.519,.389,.327],[.684,.287,.227],[.74,.148,.147]],14)
    clasp(body,p.gold,0x497cae,0,.449,.344,.171)
    clasp(body,0x468aff,p.gem,0,.449,.403,.108)
    facet(body,p.light,[0,.513,.444],[0,.296,.444],.069,.059)
    band(body,p.gold,.711,.264,.202,.034)
    for(const s of sides){
      for(let j=0;j<4;j++)facet(body,p.gold,[s*.12,.331-.047*j,.314-j*.013],[s*(.302-.012*j),.558-.062*j,.186],.036,.024,[s*.4,.1,1])
      facet(body,p.dark,[s*.019,.325,.36],[s*.065,.01,.287],.061,.045)
    }
  }else{
    loft(body,p.primary,[[.103,.214,.27],[.307,.399,.321],[.524,.421,.314],[.555,.427,.307]],10)
    band(body,steel,.552,.432,.319,.036)
    box(body,0x8e362c,0,.343,.31,.451,.244,.034)
    for(const x of [-.193,.193])for(const h of [.252,.434])rod(body,p.gold,[x,h,.319],[x,h,.349],.016)
    for(let i=0;i<5;i++){
      const x=.076*(i-2)
      facet(body,0xffaa29,[x,.45,.327],[x+.041,.237+.053*(i%2),.333],.055,.016)
    }
    loft(body,leather,[[.48,.184,.154],[.701,.169,.103],[.829,.071,.052]])
    for(const s of sides){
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
    }else{
      clasp(shoulder,p.dark,brass,0,-.024,.031,.117)
      tube(shoulder,charcoal,[[s*.061,0,0],[s*.143,-.094,-.023],[s*.129,-.215,0],[s*.05,-.263,0]],.021)
    }
    hydraulic(shoulder,0,-.063,0,-.275)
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
  const monster=p.hero===34, fur=p.hero===62 ? 0x393442 : p.skin
  const base=monster ? p.primary : fur
  loft(node,base,[[.005,.108,.127,0,.053],[.054,.125,.151,0,.058],
    [.104,.108,.099,0,.008],[.162,.069,.079]],10)
  for(let j=-1;j<=1;j++){
    const x=j*.076,z=.172-.022*Math.abs(j)
    loft(node,base,[[.004,.046,.051,x,z],[.055,.052,.072,x,z],[.093,.029,.041,x,z-.01]],7)
    rod(node,monster ? p.gold : 0xe2cfad,[x,.055,z+.039],[x*1.25,.009,z+.139],.03,.002,5)
  }
}

export function beast(r,p) {
  const wolf=p.hero===62, yeti=p.hero===36, beetle=p.hero===34
  const fur=wolf ? 0x373342 : yeti ? 0x788f48 : p.primary
  const belly=wolf ? 0x87746f : yeti ? 0xbac782 : p.dark
  const {width,torso,arm,leg}=p.anatomy
  const body=fit(r.body,width,torso)
  loft(body,fur,[[-.113,.136,.125],[.114,yeti ? .226 : .164,.143],
    [.27,.201,.158],[.459,.232,.184],[.588,.23,.186],[.703,.147,.116],[.77,.101,.108]],12)
  ball(body,belly,0,.316,.068,.187,yeti ? .401 : .301,.132)
  if(yeti){
    rider(r.back)
    for(const s of sides){
      const armJoint=group(r.body,s*.271,.315,-.094)
      rod(armJoint,fur,[0,0,0],[s*.284,-.174,-.119],.126,.111)
      rod(armJoint,belly,[s*.284,-.174,-.119],[s*.367,-.367,.056],.105,.089)
      ball(armJoint,0x423a3c,s*.37,-.383,.076,.093,.121,.09)
      pelt(armJoint,fur,belly)
    }
    tube(body,leather,[[-.16,.021,.074],[-.092,.189,.196],[.041,.376,.193],[.191,.53,.099]],.011)
    for(let i=0;i<5;i++){
      const x=i*.047-.123,h=.155+.069*i
      rod(body,leather,[x,h+.021,.199],[x+.062,h-.031,.204],.011)
    }
  }
  if(wolf){
    pelt(group(body,0,.626,-.06),0x342f3d,0x515269,.186)
    for(const s of sides)for(let j=0;j<3;j++){
      facet(body,j===0 ? p.skin : belly,[s*.16,.56-.055*j,.104],
        [s*.017,.388-.072*j,.201],.042,.03)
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
    loft(shoulder,p.skin,[[-.311,.051,.061],[-.22,.083,.078],[-.116,.094,.081],[.031,.079,.087]],9)
    loft(forearm,p.skin,[[-.267,.047,.061],[-.126,.091,.089],[-.056,.098,.093],[.028,.061,.069]],9)
    if(beetle){
      ball(shoulder,p.primary,0,0,0,.091,.118,.119)
      band(shoulder,p.gold,-.061,.102,.109,.049)
      band(forearm,p.gold,-.17,.092,.092,.046)
    }else{
      pelt(shoulder,fur,wolf ? 0x5d5362 : belly,.198)
      pelt(group(forearm,0,-.014,-.019),wolf ? p.skin : fur,fur,.204)
      if(wolf){
        band(forearm,p.gold,-.161,.096,.103,.061)
        band(forearm,p.gold,-.222,.078,.077,.029)
      }
    }
    ball(hand,wolf ? fur : p.dark,0,0,0,.076,.078,.073)
    if(!wolf)for(let j=-1;j<=1;j++){
      const x=.044*j
      rod(hand,p.dark,[x,0,.045],[x,-.084,.056],.021,.024)
      rod(hand,beetle ? p.gold : p.light,[x,-.081,.055],[x,-.126,.104],.022,.003)
    }
    loft(thigh,fur,[[-.441,.063,.069],[-.258,.096,.121,0,.051],[-.051,.103,.112],[.036,.09,.092]],9)
    loft(shin,fur,[[-.47,.054,.074],[-.243,.067,.081,0,-.046],
      [-.177,.078,.076,0,-.05],[-.044,.061,.092],[.043,.072,.067]],9)
    if(beetle){
      band(shin,p.gold,-.092,.081,.098,.052)
      band(shin,p.gold,-.341,.075,.106,.057)
    }else{
      pelt(group(thigh,0,-.071,0),fur,p.skin,.273)
      pelt(group(shin,0,-.117,-.058),fur,p.skin,.228)
    }
    paw(group(shin,0,-.525,0),p)
  }
}
