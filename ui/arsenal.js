// All dimensions are in rig units (2 = standing height). A weapon's grip is
// centred on the palm. Props share the corresponding hand/back animation.
import { group, ball, box, rod, tube, loft, poly } from './mini.js'

const PI = Math.PI
const sides = [-1,1]
const ivory = '#fff3ce', steel = '#c9dded', silver = '#f0faff', red = '#f74336'
const turn = (o,x,y,z)=>{o.rotation.set(x,y,z,'YXZ');return o}
const shaft = (g,c,y,h,r,R=r,n=8)=>rod(g,c,[0,y,0],[0,y+h,0],r,R,n)
const fold = (g,c,v,faces)=>poly(g,c,v,faces)

// A sequence of cross-sections forms a double-edged, ridged blade. Deliberately
// keep the facets sharp: they read as contrasting edges even on the small board.
function blade(g,coat,edge,rows,depth=.03) {
  const v=[],a=[],b=[]
  for(const [x,y,w,z=0] of rows){
    const d=Math.min(depth,w*1.25),i=v.length
    v.push([x-w,y,z],[x,y,z+d],[x+w,y,z],[x,y,z-d])
    if(i){
      a.push([i-4,i-3,i+1,i],[i-1,i-4,i,i+3])
      b.push([i-3,i-2,i+2,i+1],[i-2,i-1,i+3,i+2])
    }
  }
  const j=v.length-4
  a.push([0,3,2,1],[j,j+1,j+2,j+3])
  fold(g,coat,v,a);fold(g,edge,v,b)
}

function jewel(g,c,x,y,z,w,h=w,d=w) {
  return fold(g,c,[
    [x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z],[x,y,z+d],[x,y,z-d]
  ],[[0,4,1],[1,4,2],[2,4,3],[3,4,0],[0,1,5],[1,2,5],[2,3,5],[3,0,5]])
}

function halo(g,c,radius,wire,n=20,x=0,y=0,z=0,start=0,end=PI*2){
  const pts=[]
  for(let i=0;i<=n;i++){
    const t=start+(end-start)*i/n
    pts.push([x+radius*Math.sin(t),y+radius*Math.cos(t),z])
  }
  tube(g,c,pts,wire,4)
}

// Grip coordinates are shared with pose() in rig.js: +Z points at the target,
// +Y points up a staff, and the second grip on a rifle is .32 units forward.
const brass='#dca254', pale='#ffe6ab', iron='#524454', black='#241f31'
const blue='#4fdeff', lime='#bcff31', rose='#fa295d', amber='#ffb72c'

function bands(g,color,heights,radius,width=.028) {
  for (const y of heights) shaft(g,color,y,width,radius,radius*1.07)
}
function socket(g,p,x,y,z,r) {
  jewel(g,p.gold,x,y,z,r,r*1.1,r*.5)
  jewel(g,p.gem,x,y,z+r*.3,r*.72,r*.83,r*.48)
  jewel(g,ivory,x-r*.19,y+r*.29,z+r*.59,r*.135,r*.184,r*.08)
}
function flare(g,color,r,points=4) {
  for(let i=0;i<points;i++) {
    const ray=turn(group(g),0,0,2*PI*i/points)
    blade(ray,color,ivory,[[0,0,r*.33],[0,r*.37,r*.22],[0,r,.001]],r*.22)
  }
}
function axe(hand,p) {
  const g=turn(group(hand),.163,-.12,.265)
  shaft(g,black,-.91,1.58,.032,.035)
  bands(g,p.gold,[-.89,-.69,-.36,-.13,.13,.39,.52],.04)
  jewel(g,p.gold,0,-.91,0,.064,.119,.06)
  const h=group(g,0,.62,0)
  blade(h,p.dark,steel,[[0,-.164,.049],[0,.035,.117],[0,.231,.003]],.065)
  for(const s of sides) {
    const edge=group(h)
    edge.scale.x=s
    if(s>0)edge.scale.y=.59
    blade(edge,p.dark,iron,[[.258,-.329,.003],[.167,-.025,.141],[.097,.096,.13],[.068,.23,.002]],.052)
    blade(edge,p.primary,red,[[.262,-.329,.002],[.286,-.028,.036],[.199,.13,.036],[.08,.211,.003]],.025)
    blade(edge,'#817685',p.gold,[[.054,-.061,.002,.043],[.082,.033,.029,.051],[.061,.127,.003,.043]],.012)
    jewel(edge,p.gold,.137,.043,.048,.018,.037,.014)
  }
}

// Gold claws hold two hooked half-moons. Each curve has a separate bevel
// and a continuous ridge on both faces, so it also reads in profile.
function crescent(hand,p,s,paired=false) {
  const g=turn(group(hand),.49,s*.12,-s*.48)
  shaft(g,black,-.138,.29,.025)
  bands(g,brass,[-.146,.111],.04)
  for(const end of paired?sides:[1]) {
    const h=turn(group(g,0,end*.132),0,0,end===1?0:PI)
    const edge=paired?steel:p.gold
    h.scale.x=s
    if(!paired)h.scale.set(s*1.05,1.37,1.12)
    blade(h,brass,pale,[[0,-.026,.046],[.035,.066,.069],[.128,.182,.017]],.037)
    blade(h,edge,ivory,[[.046,.028,.001],[.124,.131,.069],[.141,.258,.059],[.083,.373,.036],[-.041,.47,.002]],.035)
    blade(h,iron,brass,[[-.053,.033,.011],[-.071,.121,.035],[-.048,.192,.004]])
    socket(h,p,.004,.019,.037,.039)
  }
}
function sabre(hand,p) {
  const large=p.hero===44,curved=p.hero===32
  const g=large?group(hand):turn(group(hand),.486,-.077,.422)
  const width=large?.137:curved?.092:.075
  const length=large?1.155:curved?.81:1.015
  const h=group(g,0,.13)
  shaft(g,black,-.196,.334,.03)
  bands(g,p.gold,[-.18,-.115,.091],.039)
  jewel(g,p.gold,0,-.212,0,.046,.093)
  for(const s of sides) {
    const hook=turn(group(h),0,0,-s*1.39)
    const w=large?.226:.166
    blade(hook,brass,pale,[[0,0,.057],[0,w*.7,.036],[s*.052,w,.002]])
  }
  const rows=[[0,.018,width*.65],[0,.156,width],[0,length*.59,width*.88],
    [curved?-.065:0,length*.8,width*.77],[curved?-.178:0,length,.002]]
  const bright=curved?'#ffa040':large?silver:'#fff3a1'
  blade(h,curved?iron:large?'#81859d':brass,bright,rows,.046)
  blade(h,curved?red:p.gold,bright,[[0,.05,.023,.045],[0,.28,.017,.05],[0,length*.68,.002,.046]],.008)
  socket(h,p,0,.037,.046,.064)
  if(large){
    for(const s of sides){
      const face=turn(group(h),0,s<0?PI:0,0)
      socket(face,p,0,.045,.065,.077)
      blade(face,'#45658f',brass,[[0,.122,.046,.055],[0,.21,.031,.055],[0,.858,.002,.048]],.011)
      for(const edge of sides){
        const wing=group(face)
        wing.scale.x=edge
        blade(wing,p.gold,pale,[[.172,-.035,.002,.024],[.137,.04,.027,.04],[.089,.126,.019,.047],[.035,.243,.001,.053]],.012)
        blade(wing,'#bccae4',silver,[[.132,.161,.006],[.114,.62,.009],[.1,.91,.006],[0,1.157,.001]],.008)
      }
      for(let j=0;j<3;j++)jewel(face,j===0?p.gem:p.gold,0,.188+j*.078,.071,.016-j*.003,.032-j*.007,.006)
    }
  }
}
function shield(hand,p) {
  const tower=p.hero===27
  const g=turn(group(hand,.016,-.209,.098),.1,.33,-.06)
  const contour=tower?[[0,.637],[.212,.61],[.32,.515],[.32,-.541],[.2,-.69],[0,-.7]]:
    [[0,.64],[.16,.508],[.289,.593],[.283,.167],[.183,-.34],[0,-.73]]
  for(const s of sides) {
    const h=group(g)
    h.scale.x=s
    for(let i=1;i<contour.length;i++) {
      const [x,y]=contour[i-1], [u,v]=contour[i]
      const panel=[[x,y,-.062],[u,v,-.062],[u,v,0],[x,y,0],[x*.88,y*.9,.034],[u*.88,v*.9,.034],[0,.08,.12]]
      fold(h,p.dark,panel,[[0,1,2,3],[0,1,6]])
      fold(h,p.gold,panel,[[3,2,5,4]])
      fold(h,i%2?p.primary:tower?'#3a5299':'#fff0da',panel,[[4,5,6]])
    }
    const hook=turn(group(h,0,.125,.122),0,0,-1.09)
    blade(hook,p.gold,pale,[[0,0,.059],[0,.147,.045,-.025],[-.044,.258,.003,-.066]])
    if(tower) {
      box(h,brass,.253,0,.045,.017,1.005,.02)
      for(const y of [.397,.208,-.207,-.406])jewel(h,pale,.277,y,.043,.011,.019,.014)
    } else {
      blade(h,brass,pale,[[.032,-.514,.002,.05],[.105,.121,.022,.11],[.201,.375,.012,.079],[.276,.573,.002,.019]])
    }
  }
  blade(g,p.gold,pale,[[0,-.59,.004,.053],[0,.117,.053,.122],[0,.58,.003,.061]],.026)
  if(tower)halo(g,p.gold,.138,.022,10,0,.126,.133)
  socket(g,p,0,.126,.16,.107)
}
function junkClub(hand,p) {
  const g=turn(group(hand),.275,-.132,.329)
  shaft(g,'#765240',-.76,1.5,.05,.042)
  bands(g,p.gold,[-.763,-.63,-.254,.117,.262],.063,.044)
  for(let i=0;i<6;i++) {
    const plank=turn(group(g),0,i*PI/3,0)
    box(plank,i%2?iron:p.primary,0,.5,.125,.143,.56,.071)
    jewel(plank,p.gold,0,.322,.165,.024,.027,.019)
    rod(plank,p.gold,[0,.7,.15],[0,.78,.27],.05,.002,5)
  }
  shaft(g,black,.42,.181,.235,.229,12)
  for(let i=0;i<12;i++) {
    const tire=turn(group(g),0,i*PI/6,0)
    turn(box(tire,'#383243',0,.51,.227,.033,.151,.019),0,0,.35)
  }
}
function lance(hand,p) {
  const g=turn(group(hand),.19,-.1,.31)
  shaft(g,black,-.22,.441,.036)
  for(const s of sides) {
    const h=turn(group(g),0,0,s>0?0:PI)
    const r=s>0?.105:.136
    bands(h,brass,[.11,.17,.263],.051,.042)
    shaft(h,p.dark,.17,.19,.064,r,7)
    shaft(h,p.gold,.317,.055,r*1.06,r,7)
    shaft(h,s>0?p.gold:p.dark,.362,.705,r,.002,7)
    for(let i=0;i<4;i++) {
      const rib=turn(group(h),0,PI*i/2,0)
      blade(rib,brass,pale,[[0,.304,.037,r*.86],[0,.388,.021,r],[0,1.048,.003,.004]],.014)
    }
  }
}
function saw(hand,p) {
  const g=turn(group(hand),.28,-.16,.32)
  shaft(g,iron,-.93,1.28,.032)
  bands(g,p.gold,[-.923,-.714,-.144,.125,.253],.05)
  box(g,black,0,.534,0,.244,.566,.096)
  shaft(g,iron,.73,.132,.10,.057)
  for(const s of sides) {
    for(let i=0;i<8;i++){
      const tooth=turn(group(g,s*.112,.265+.072*i),0,0,-s*.93)
      blade(tooth,steel,p.gold,[[0,0,.036],[0,.08,.002]],.025)
    }
    rod(g,p.gold,[s*.084,.252,.05],[s*.084,.791,.05],.012)
  }
  canister(group(g,0,.368,.094),lime,.28,.059)
  tube(g,black,[[.113,.5,.02],[.201,.355,0],[.123,.145,0],[0,.168,0]],.018)
}
function maul(hand,p) {
  const g=turn(group(hand),.25,-.18,.31)
  shaft(g,iron,-.929,1.63,.039)
  bands(g,p.gold,[-.866,-.659,-.335,-.151,.13,.422,.511],.055,.039)
  loft(g,p.gold,[[-1.113,.028,.028],[-1.025,.079,.079],[-.987,.065,.065],[-.94,.068,.068],[-.801,.043,.043]],8)
  bands(g,iron,[-.971,.295,.333],.055,.021)
  for(const s of sides){
    rod(g,brass,[s*.036,.171,0],[s*.057,.521,0],.01,.018)
    rod(g,brass,[s*.046,-.896,0],[s*.038,-.198,0],.014,.006)
  }
  const head=group(g,0,.715)
  shaft(head,brass,-.254,.46,.122)
  bands(head,iron,[-.203,.175],.129)
  for(const s of sides) {
    const cap=turn(group(head),0,0,-s*PI/2)
    loft(cap,p.gold,[[.038,.157,.142],[.159,.214,.195],[.218,.21,.191],
      [.235,.175,.158],[.264,.217,.199],[.321,.238,.209],[.353,.198,.174]],8)
    loft(cap,'#62617b',[[.157,.22,.197],[.196,.213,.195],[.209,.215,.197]],8)
    shaft(cap,iron,.354,.012,.153,.138)
    shaft(cap,p.gem,.367,.007,.115,.105)
    for(let i=0;i<8;i++){
      const rib=turn(group(cap),0,PI*i/4,0)
      blade(rib,brass,pale,[[0,.066,.009,.176],[0,.128,.031,.202],
        [0,.297,.026,.228],[0,.341,.004,.224]],.012)
      jewel(rib,'#442f32',0,.283,.239,.012)
    }
    const seal=turn(group(head),0,s<0?PI:0,0)
    rod(seal,iron,[0,0,.121],[0,0,.201],.158,.137,10)
    halo(seal,p.gold,.135,.021,14,0,0,.202)
    halo(seal,pale,.103,.007,14,0,0,.209)
    socket(seal,p,0,0,.213,.122)
    for(let i=0;i<4;i++){
      const prong=turn(group(seal),0,0,(i+.5)*PI/2)
      blade(prong,p.gold,pale,[[0,.068,.002,.264],[0,.132,.023,.222],[0,.216,.018,.19]],.013)
    }
  }
}
function mace(hand,p) {
  const g=turn(group(hand),.306,-.082,.272)
  shaft(g,iron,-.188,.967,.044)
  bands(g,p.gold,[-.175,.147,.349,.528],.06,.042)
  const h=group(g,0,.798)
  shaft(h,p.dark,-.223,.418,.173,.21)
  for(let i=0;i<6;i++){
    const fin=turn(group(h),0,PI*i/3,0)
    blade(fin,iron,'#8b8590',[[0,-.254,.008,.12],[0,-.125,.124,.208],[0,.07,.106,.236],[0,.24,.006,.116]],.081)
    rod(fin,p.primary,[0,.02,.26],[0,.061,.408],.088,.002,5)
    blade(fin,p.gem,'#ceff98',[[0,-.186,.002,.279],[0,-.061,.041,.302],[0,.013,.004,.321]],.014)
    jewel(fin,p.gem,0,-.07,.288,.047,.074,.026)
  }
  shaft(h,p.gold,.154,.215,.127,.003,6)
}

function canister(g,color,length,r) {
  const y=length*.5
  shaft(g,color,-y,length,r)
  for(const s of sides) {
    shaft(g,iron,s*y-.027,.054,r*1.22)
    shaft(g,brass,s*y-.012,.023,r*1.28)
    shaft(g,black,s*(y+.03)-.016,.032,r*.57)
    box(g,pale,s*r*.83,0,r*.46,r*.21,length*.84,r*.16)
  }
  box(g,ivory,-r*.37,.023,r*.94,.012,length*.42,.008)
}
function tanks(back,p,count,r,length) {
  for(let i=0;i<count;i++) {
    const t=i-(count-1)/2
    const g=turn(group(back,t*2.26*r,-.021,-.117-r),-.25,0,-t*.17)
    canister(g,p.hero===26?'#cf4441':lime,length,r)
    shaft(g,brass,length/2,.111,r*.39)
    shaft(g,iron,length/2+.085,.035,r*.66)
    bands(g,p.dark,[-length*.31],r*1.09,.048)
  }
  tube(back,'#47403b',[[-r*count,-.138,-.127],[-.107,-.347,-.139],[.109,-.323,-.157],[r*count,-.137,-.127]],.03)
}
function doubleGrip(hand,height,offset=0) {
  for(const z of [0,.32]) {
    const grip=group(hand,0,0,z)
    const bottom=Math.min(-.098,height), top=Math.max(.09,height)
    shaft(grip,black,bottom,top-bottom,.035)
    bands(grip,brass,[-.1,.061],.04,.02)
    if(offset) {
      box(grip,iron,offset/2,height,0,Math.abs(offset)+.049,.054,.063)
      jewel(grip,brass,0,height,0,.037)
    }
  }
  return turn(group(hand,offset,height,0),PI/2,0,0)
}
function rifle(hand,p) {
  const g=doubleGrip(hand,.098,-.064)
  const heavy=p.hero===54, length=heavy?1.07:.86, wood=heavy?'#27304c':'#825139'
  const stock=[[-.056,-.426,-.064],[.056,-.426,-.064],[.046,-.219,-.045],[-.046,-.219,-.045],
    [-.056,-.426,.133],[.056,-.426,.133],[.044,-.218,.02],[-.044,-.218,.02]]
  fold(g,wood,stock,[[0,1,2,3],[0,4,5,1],[0,3,7,4],[2,1,5,6],[4,7,6,5],[3,2,6,7]])
  for(const s of sides)rod(g,p.gold,stock[s<0?4:5],stock[s<0?7:6],.014)
  box(g,p.gold,0,-.423,.03,.125,.028,.204)
  shaft(g,iron,-.224,length+.228,.042,.022)
  box(g,wood,0,.076,.026,.096,.64,.089)
  box(g,brass,0,.088,-.017,.104,.557,.025)
  bands(g,p.gold,[.289,.46,length-.061],.043,.058)
  shaft(g,black,length-.003,.01,.024)
  const scope=group(g,0,.046,-.136)
  for(const y of [-.047,.152])box(g,brass,0,y,-.082,.042,.034,.105)
  shaft(scope,heavy?'#285ba8':iron,-.164,.334,.04,.06)
  bands(scope,p.gold,[-.167,.064,.141],.061)
  shaft(scope,p.gem,.17,.009,.052)
  if(heavy)for(const s of sides) {
    const lock=turn(group(g,s*.057,.035,0),0,PI*s/2,0)
    blade(lock,brass,pale,[[0,-.195,.001],[0,-.053,.107],[0,.201,.056],[0,.3,.002]])
    socket(lock,p,0,-.033,.035,.062)
  }
}
function blaster(hand,p) {
  const g=turn(group(hand,0,.095),PI/2,0,0)
  shaft(hand,iron,-.12,.26,.033)
  canister(group(g,0,.122),p.gem,.369,.052)
  for(const s of sides)box(g,iron,s*.055,.089,.023,.025,.313,.059)
  shaft(g,p.gold,.335,.042,.079)
  shaft(g,black,.376,.009,.061)
  if(p.hero===25) {
    turn(box(g,black,0,.193,.123,.07,.097,.15),.27,0,0)
    for(const s of sides)tube(g,lime,[[.05*s,.32,0],[.1*s,.39,.025],[.072*s,.422,.026],[.103*s,.488,.046]],.008,4)
  }
}
function bombard(hand,p) {
  const shark=p.hero===53
  // Sling the short operator's mortar under the grips. The wide shoulder
  // launcher is cantilevered outboard so recoil clears the cheek and braids.
  const g=shark?doubleGrip(hand,.181,.073):doubleGrip(hand,-.183,-.158)
  shaft(g,iron,-.276,.793,.145,.155,10)
  bands(g,p.gold,[-.284,-.13,.21,.439],.167,.045)
  for(const s of sides)box(g,p.dark,s*.152,.01,0,.023,.264,.105)
  if(!shark) {
    shaft(g,black,.446,.197,.141,.201,12)
    shaft(g,p.gold,.596,.041,.21,.217,12)
    shaft(g,'#785234',.644,.006,.181)
    shaft(g,black,.65,.006,.153)
    shaft(g,'#18141d',.656,.006,.119)
    for(const s of sides)flare(turn(group(g,.151*s,.088,-.009),0,s*PI/2,0),red,.102)
    return
  }
  const spine=turn(group(g,0,.092,-.14),0,PI/2,0)
  blade(spine,'#39324c',p.light,[[.006,-.143,.005],[.09,-.086,.088],[.11,.066,.043],[.019,.188,.005]],.018)
  for(let i=0;i<9;i++){
    const heat=turn(group(g),0,i*PI*2/9,0)
    box(heat,black,0,.329,.151,.063,.147,.017)
    box(heat,i%3?rose:brass,0,.33,.16,.022,.12,.006)
    jewel(heat,pale,0,.207,.171,.012)
  }
  shaft(g,black,-.309,.035,.135)
  shaft(g,p.light,-.313,.014,.095)
  // Open jaws. The teeth are individually tapered into two curved rows.
  shaft(g,'#471239',.48,.044,.159)
  shaft(g,p.gem,.52,.031,.094,.074)
  for(const s of sides) {
    const jaw=turn(group(g,0,.45),s*.34,0,0)
    const shade=s===1?'#706076':'#cfa9c8'
    const ridge=[[-.164,0,0],[.164,0,0],[.129,.232,0],[0,.341,0],[-.129,.232,0],
      [0,.007,s*.157],[0,.205,s*.127]]
    fold(jaw,shade,ridge,[[0,5,6,4],[1,2,6,5],[2,3,6],[4,6,3],[0,4,3,2,1],[0,1,5]])
    for(let i=-2;i<=2;i++){
      const y=.303-Math.abs(i)*.043
      rod(jaw,ivory,[i*.054,y,.004*s],[i*.054,y+.006,-.066*s],.033,.001,4)
    }
    const eye=turn(group(g,s*.165,.494,-.058),0,s*PI/2,-.21)
    jewel(eye,black,0,0,0,.046,.072,.025)
    jewel(eye,rose,0,0,.021,.024,.046,.013)
    jewel(eye,ivory,0,.011,.034,.009,.018,.006)
    for(let k=0;k<3;k++){
      const gill=turn(group(g,.153*s,.053*k-.073,0),0,s*PI/2,.29)
      blade(gill,black,rose,[[-.057,0,.008],[0,.026,.014],[.061,0,.002]],.009)
    }
    const fin=turn(group(g,s*.122,-.097),0,PI*s/2,0)
    blade(fin,black,p.light,[[0,-.108,.022,.121],[0,.076,.095,.092],[0,.13,.01,.008]])
  }
}
function crossbow(hand,p) {
  const g=doubleGrip(hand,.078,-.126)
  shaft(g,iron,-.151,.958,.05,.029)
  canister(group(g,0,.418),lime,.268,.052)
  bands(g,p.gold,[-.13,.138,.615],.062)
  shaft(g,lime,.79,.116,.048,.003,5)
  for(const s of sides) {
    const arm=turn(group(g,0,.625),0,0,-s*PI/2)
    blade(arm,iron,p.gold,[[0,0,.04],[s*.033,.149,.072],[-s*.025,.36,.029],[s*.135,.463,.012]],.03)
    rod(g,pale,[0,.108,-.041],[s*.447,.511,-.019],.006,.006,4)
    jewel(arm,brass,0,.291,.028,.023)
  }
}
function mechGun(hand,p) {
  const g=turn(group(hand),PI/2,0,0)
  const mech=p.hero===55
  shaft(g,p.gold,-.211,.193,.174,.13)
  shaft(g,iron,-.063,.404,.118)
  canister(group(g,0,.174),mech?amber:lime,.261,.124)
  for(let i=0;i<6;i++){
    const a=turn(group(g),0,i*PI/3,0)
    box(a,iron,0,.166,.126,.055,.255,.023)
  }
  if(mech) {
    shaft(g,iron,.31,.22,.145,.161)
    shaft(g,black,.525,.01,.123)
    shaft(g,amber,.533,.01,.092)
    for(let i=0;i<6;i++){
      const a=turn(group(g),0,i*PI/3,0)
      box(a,p.gold,0,.389,.15,.029,.147,.016)
      box(a,'#7b362e',0,.469,.15,.086,.142,.024)
      box(a,amber,0,.47,.164,.025,.082,.012)
      rod(a,brass,[0,.532,.091],[0,.584,.091],.038)
      rod(a,black,[0,.584,.091],[0,.59,.091],.026)
      jewel(a,ivory,0,.591,.091,.015)
    }
  } else {
    for(let i=0;i<5;i++){
      const a=turn(group(g),0,i*2*PI/5,0)
      rod(a,p.gold,[0,.31,.08],[0,.475,.08],.042)
      rod(a,black,[0,.475,.08],[0,.478,.08],.029)
    }
  }
}
function rockets(hand,p) {
  const g=turn(group(hand),PI/2,0,0)
  shaft(g,p.primary,-.22,.268,.127,.114)
  bands(g,p.gold,[-.177,.026],.129,.048)
  for(const s of sides) {
    const jaw=turn(group(g,s*.071,.036),0,0,-s*.23)
    blade(jaw,iron,p.gold,[[0,0,.063],[0,.16,.04],[-s*.108,.26,.002]],.063)
  }
  for(let i=-1;i<=1;i++){
    const rocket=group(g,i*.081,-.108,-.144)
    shaft(rocket,p.gold,-.092,.391,.025)
    shaft(rocket,steel,.263,.135,.049,.002)
  }
}
function gauntlet(hand,p,s) {
  const g=turn(group(hand),PI/2,0,0)
  const machine=p.hero===28
  if(p.hero===31)g.scale.setScalar(.66)
  if(machine)g.scale.setScalar(1.34)
  const enamel=machine?'#35457b':p.hero===48?'#393857':brass
  shaft(g,enamel,-.194,.347,.133,.137)
  bands(g,p.gold,[-.185,-.046],.143,.051)
  if(machine) {
    shaft(g,enamel,-.123,.207,.147,.161,10)
    for(let i=0;i<8;i++) {
      const knuckle=turn(group(g),0,i*PI/4,0)
      blade(knuckle,p.gold,pale,[[0,-.144,.021,.122],[0,-.039,.048,.154],[0,.105,.033,.118]],.018)
    }
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.073
    const finger=group(g,x,.108+(.101-Math.abs(x))*.37)
    box(finger,iron,0,0,0,.076,.13,.191)
    box(finger,p.gold,0,.024,-.004,.063,.112,.212)
    box(finger,enamel,0,.049,.074,.065,.065,.081)
  }
  if(machine)socket(turn(group(g,0,.194),-PI/2,0,0),p,0,0,0,.062)
  turn(box(g,p.gold,-s*.139,.024,.019,.076,.16,.092),0,0,s*.48)
  const badge=turn(group(g,s*.143,-.002),0,s*PI/2,0)
  socket(badge,p,0,0,0,.09)
  socket(turn(group(g,0,.018,-.122),0,PI,0),p,0,0,.014,.078)
}
function claws(hand,p,s) {
  const g=turn(group(hand),PI/2,0,0)
  const wolf=p.hero===62
  const c=wolf?'#564759':p.hero===37?'#cc2037':p.gold
  if(wolf)g.scale.setScalar(1.34)
  if(p.hero===59){
    g.scale.setScalar(1.216)
    g.rotation.x+=.401
    shaft(g,p.dark,-.185,.231,.125,.101)
    bands(g,p.gold,[-.202,-.085,.035],.121)
    for(let i=-1;i<=1;i++) {
      box(g,p.gem,i*.064,-.144,-.095,.023,.099,.035)
      box(g,pale,i*.064,-.019,-.116,.057,.095,.034)
      jewel(g,rose,i*.064,-.019,-.136,.018,.031,.007)
    }
  }
  ball(g,wolf?p.hair:p.hero===59?iron:c,0,.023,0,.112,.084,.06)
  for(let i=-2;i<=1;i++) {
    const digit=turn(group(g,(i+.5)*.044,.056),0,0,-(i+.5)*.201)
    const len=(i===-2?.73:1)*(wolf?.92:1)
    rod(digit,c,[0,0,0],[0,.106*len,-.03],.025,.021,6)
    rod(digit,c,[0,.106*len,-.03],[0,.178*len,.013],.022,.018,6)
    if(wolf){
      ball(digit,p.hair,0,.089*len,-.018,.033,.057,.038)
      jewel(digit,'#918893',0,.107*len,-.056,.026,.046,.018)
      rod(digit,iron,[0,.153*len,-.004],[0,.184*len,.018],.032,.029,7)
      const talon=turn(group(digit,0,.178*len,.013),0,s*PI/2,0)
      blade(talon,'#8f8497','#fff3c8',[[0,-.004,.03],[-s*.024,.056,.021],[-s*.079,.099,.011],[-s*.142,.117,.001]],.021)
    }else rod(digit,c,[0,.178*len,.013],[0,.209*len,.09],.019,.001,5)
  }
  rod(g,c,[-s*.079,.012,.025],[-s*.126,.065,.092],.029,.017,5)
}

function staff(hand,p) {
  const g=turn(group(hand),.076,-.09,.245)
  shaft(g,black,-.989,1.528,.024,.019)
  bands(g,p.gold,[-.91,-.689,-.168,.152,.424,.501],.033,.039)
  shaft(g,p.gold,-1.082,.175,.006,.049,6)
  const crest=group(g,0,.713)
  shaft(crest,p.gold,-.224,.142,.029,.062,6)
  if(p.hero===4) {
    halo(crest,p.gold,.184,.012,18)
    flare(crest,p.gold,.271)
    socket(crest,p,0,0,.052,.098)
    for(let i=0;i<4;i++)jewel(turn(group(crest),0,0,(i+.5)*PI/2),brass,0,.182,0,.025,.073)
  } else if(p.hero===20) {
    canister(crest,p.gem,.244,.105)
    shaft(crest,p.gold,.161,.116,.045,.019)
    for(const s of sides)tube(crest,s>0?p.gem:p.gold,[[0,-.177,0],[s*.171,-.07,0],[s*.154,.133,0],[0,.135,0]],.018)
  } else {
    const sea=p.hero===35
    const dark=p.hero===56
    for(const s of sides){
      const hook=turn(group(crest),0,s<0?PI:0,dark?s*.4:0)
      blade(hook,p.gold,pale,[[.015,-.182,.024],[.116,-.087,.034],[.152,.033,.019],[.101,.165,.031],[.038,.237,.002]])
      blade(hook,brass,pale,[[.103,-.089,.013],[.179,-.044,.024],[.226,.039,.002]])
    }
    if(sea) {
      halo(crest,blue,.128,.02,14,0,0,-.018,0,PI)
      ball(crest,'#effaff',0,0,0,.097)
    } else if(dark) {
      jewel(crest,p.gem,0,.035,0,.065,.212,.062)
      jewel(crest,pale,0,.037,.049,.014,.092,.012)
    } else {
      halo(crest,p.gem,.072,.012,10)
      flare(crest,p.gem,.119)
      ball(crest,p.gem,0,0,0,.057)
    }
  }
}
function sorcery(hand,p) {
  const g=group(hand,0,p.hero===61?.281:.239,.091)
  if(p.hero===24)ball(g,p.primary,0,0,0,.103)
  if(p.hero===57)jewel(g,p.gem,0,0,0,.058,.126,.055)
  for(let i=0;i<3;i++){
    const light=turn(group(g),.43+i*.45,i*.47,-.71+i*.69)
    const color=p.hero===61&&i===0?ivory:p.gem
    const start=i*.57
    halo(light,color,.183-i*.024,.009,12,0,0,0,start,start+3.45)
    if(p.hero===61 || p.hero===57) {
      const star=group(light,0,.158,.013)
      if(p.hero===61)flare(star,amber,i===0?.105:.051)
      else jewel(star,p.gem,0,0,0,.023,.047,.026)
    } else jewel(light,color,0,.143,0,.019,.039,.021)
  }
}
function cards(hand,p){
  for(let i=-1;i<=1;i++) {
    const card=turn(group(hand,i*.139,.231-.061*Math.abs(i),.112),.14,i*.22,-.38*i)
    const c=[p.gem,'#ee5873','#ffce58'][i+1]
    box(card,c,0,0,0,.129,.192,.009)
    box(card,i===1?'#ac631b':p.primary,0,0,0,.108,.168,.011)
    for(const s of sides)jewel(card,c,0,0,s*.006,.034,.057,.007)
  }
}
function toy(hand,p) {
  const g=turn(group(hand,.05,.152,.023),-.12,.465,-.08)
  shaft(g,'#8e4240',-.15,.196,.08,.074)
  shaft(g,brass,-.042,.019,.083)
  ball(g,'#563633',0,.115,0,.123,.117,.105)
  ball(g,pale,0,.087,.069,.09,.073,.053)
  box(g,ivory,0,.061,.122,.095,.026,.017)
  for(const s of sides){
    ball(g,brass,s*.112,.123,0,.049,.046,.02)
    ball(g,black,s*.047,.128,.11,.016)
    shaft(group(g,.046*s,-.152),brass,-.083,.102,.033,.026,6)
    halo(g,p.gold,.034,.01,8,-.155,s*.036,-.053)
  }
  rod(g,p.gold,[-.148,0,-.053],[0,0,-.053],.015)
}
function flower(g,p) {
  for(let i=0;i<5;i++){
    const petal=turn(group(g),.69,PI*i*.4,0)
    blade(petal,p.primary,p.gem,[[0,0,.012],[0,.096,.047],[0,.165,.002,.036]])
  }
  jewel(g,'#ff9374',0,.082,0,.031,.067)
}
function vines(back,p) {
  for(const s of sides) {
    const g=turn(group(back,s*.19,-.405,-.025),.09,s*.16,0)
    const path=[[0,-.834,0],[s*.283,-.703,.038],[s*.323,-.52,-.124],[s*.153,-.3,-.109],[s*.325,.023,-.055]]
    tube(g,'#6e3040',path,.026)
    for(let i=1;i<4;i++) {
      const [x,y,z]=path[i]
      rod(g,p.primary,[x,y,z],[x+s*.08,y+.05,z],.025,.002,5)
    }
    flower(group(g,...path[4]),p)
  }
}
function wings(back,p) {
  for(const s of sides) {
    const w=turn(group(back,s*.145,.032,-.085),0,s*.28,0)
    w.scale.x=s
    tube(w,p.dark,[[0,0,0],[.228,.342,-.047],[.341,.437,-.061],[.636,.031,-.048]],.074)
    for(let i=0;i<9;i++){
      const y=.061+.325*Math.sin(PI*i/8), x=.091+i*.062
      const h=turn(group(w,x,y,-.017*i),.054,0,.058*i-.063)
      const length=1.06-.061*i
      blade(h,i%2?'#4f284f':p.dark,p.primary,[
        [-.012,-length,.003,-.063],[.038,-length*.72,.061,-.043],
        [.053,-length*.38,.086,-.016],[0,-.063,.096],[0,.088,.014]
      ],.039)
      blade(h,p.primary,i%2?'#9b5d89':'#69335d',[
        [.134,-length*.486,.003,.064],[.079,-.14,.064,.067],[0,.091,.022,.051]
      ],.029)
    }
  }
}
function spider(back,p) {
  for(const s of sides) {
    for(let i=0;i<3;i++){
      const g=turn(group(back,s*.198,-.193*i,-.1),.12,s*.4,0)
      const joint=[s*(.234+.061*i),.506-.128*i,-.117]
      const pivot=[s*(.554+.024*i),.221-.069*i,-.152]
      rod(g,black,[0,0,0],joint,.049,.035,5)
      rod(g,p.dark,joint,pivot,.033,.052,5)
      jewel(g,p.primary,...joint,.045,.095,.044)
      jewel(g,rose,...pivot,.023,.034,.06)
      blade(g,p.dark,'#811e36',[[s*.685,-.415,.002,-.089],[s*.679,-.113,.033,-.144],[pivot[0],pivot[1],.052,pivot[2]]])
    }
  }
}
function blades(back,p) {
  for(const s of sides)for(const i of [0,1]){
    const g=turn(group(back,s*(.621-i*.103),-.301+i*.681,-.196),-.14,s*.268,s*(i?.24:-.23))
    blade(g,steel,p.gem,[[0,-.351,.002],[s*.036,-.081,.023],[s*.035,.072,.048],[-s*.066,.353,.002]])
    jewel(g,p.gold,s*.027,.069,.016,.043,.065,.012)
  }
}
function crown(g,p) {
  const half=p.hero===60
  const radius=half?.341:.451
  const root=group(g,0,half?.428:.171,-.169)
  halo(root,p.gold,radius,half?.012:.019,18,0,0,0,-PI*.541,PI*(half?.541:1.459))
  for(let i=-3;i<=3;i++){
    const point=turn(group(root),0,0,PI*i/6)
    if(half)jewel(point,p.gold,0,radius+.041,0,.024,.106,.018)
    else box(point,p.gold,0,radius,0,.045,.106,.044)
  }
}
function bird(back,p) {
  const g=turn(group(back,.355,.192,.033),0,.72,0)
  ball(g,black,0,.022,-.016,.096,.105,.139)
  ball(g,p.ink,0,.105,.065,.072)
  rod(g,iron,[0,.106,.117],[0,.086,.199],.031,.002,5)
  for(const s of sides) {
    jewel(g,p.gem,s*.054,.115,.108,.012)
    rod(g,black,[s*.055,.011,-.061],[s*.062,-.142,-.259],.054,.007,5)
    rod(g,p.gold,[s*.044,0,0],[s*.044,-.104,.014],.009)
  }
}
function bomb(hand,p) {
  const g=group(hand,0,.133,.061)
  ball(g,black,0,0,0,.166)
  shaft(g,p.gold,.156,.045,.041)
  tube(g,brass,[[0,.174,0],[.042,.241,0],[0,.29,0],[.081,.324,0]],.013)
  flare(group(g,.078,.324),amber,.068,6)
  flare(group(g,0,0,.151),steel,.091)
}
function hoverboard(hand,p) {
  const g=turn(group(hand,-.092,-.053,.061),.02,-.25,.082)
  loft(g,p.dark,[[-.671,.094,.041],[-.544,.193,.066],[-.244,.151,.058],[.278,.14,.05],[.4,.193,.061],[.552,.141,.051]],8)
  rod(g,iron,[.063,-.144,-.064],[.063,.199,-.064],.026)
  for(const s of sides) {
    const y=s*.357-.051
    tube(g,p.gold,[[s*.087,-.649,0],[s*.167,-.51,.022],[s*.131,-.176,.017],
      [s*.132,.228,.017],[s*.165,.422,.029],[s*.113,.525,0]],.017,5)
    halo(g,p.gold,.124,.024,12,0,y,.043)
    socket(g,p,0,y,.071,.073)
    turn(box(g,'#dfae39',0,-.034,.059,.231,.033,.014),0,0,s*.726)
  }
}
function tail(back,p) {
  const quilled=p.hero===34
  if(!quilled){
    tube(back,'#a46d72',[[0,-.392,0],[-.081,-.674,-.411],[-.482,-.56,-.69],[-.553,-.34,-.476],[-.487,-.356,-.389]],.021)
    return
  }
  const knots=[[0,-.247,0],[-.18,-.149,-.502],[-.39,.145,-.596],[-.531,.454,-.504],[-.46,.622,-.336]]
  for(let i=1;i<knots.length;i++){
    rod(back,p.dark,knots[i-1],knots[i],.065,.049,7)
    jewel(back,p.gold,...knots[i],.079,.081,.073)
  }
  jewel(back,p.gem,-.443,.672,-.286,.08,.131,.084)
  for(let i=-2;i<=2;i++){
    const crystal=turn(group(back,.128*i,.069,-.243),-.64,0,-i*.315)
    rod(back,p.dark,[.065*i,-.133,.022],[.128*i,.069,-.243],.064,.055)
    jewel(crystal,p.gold,0,.12,0,.116,.162,.114)
    jewel(crystal,p.gem,0,.269,0,.082,.225,.093)
  }
}
function idol(hand,p) {
  const g=group(hand,0,-.376,.033)
  tube(g,p.gold,[[-.134,.133,0],[-.145,.341,0],[0,.377,0],[.145,.341,0],[.134,.133,0]],.023)
  shaft(g,p.gold,-.164,.318,.145,.204)
  shaft(g,p.gem,-.262,.12,.089,.121)
  bands(g,p.gold,[-.284,.156],.134,.044)
  for(const s of sides) {
    const face=turn(group(g),0,s>0?0:PI,0)
    for(const x of sides) {
      const brow=turn(group(face,x*.079,.014,.153),0,0,x*.24)
      jewel(brow,black,0,0,0,.087,.082,.041)
      jewel(brow,p.gem,0,.018,.021,.067,.027,.033)
      rod(face,pale,[x*.087,-.096,.14],[x*.063,-.219,.124],.025,.002,5)
    }
  }
}

function sickle(hand,p) {
  const g=turn(group(hand),.61,-.111,.679)
  shaft(g,black,-.149,.384,.023)
  bands(g,p.gold,[-.151,.129,.186],.031)
  const arc=turn(group(g,0,.228),0,0,-PI/2)
  blade(arc,iron,silver,[[.148,-.327,.002],[.012,-.209,.052],[-.015,-.081,.064],[0,.048,.042],[.09,.189,.002]])
  socket(g,p,0,.218,.028,.033)
}
function ghost(back,p) {
  const g=turn(group(back,.492,.568,-.128),0,.16,-.53)
  loft(g,p.ink,[[-.617,.011,.012,.211,-.232],[-.476,.058,.039,.073,-.114],
    [-.326,.039,.04,.198,-.03],[-.143,.051,.055,.06],[.002,.167,.089],
    [.091,.124,.054,-.046],[.142,.014,.012,-.171]],7)
  for(const s of sides)turn(jewel(g,p.gem,s*.064,-.014,.083,.046,.016,.012),0,0,.375*s)
}
function medicalBag(g,p) {
  const kit=group(g,-.277,-.416,.128)
  box(kit,'#674237',0,0,0,.192,.211,.295)
  box(kit,'#84553e',-.016,.056,0,.209,.12,.315)
  for(const s of sides) {
    box(kit,black,-.116,.035,s*.078,.017,.158,.026)
    box(kit,p.gold,-.126,.011,s*.078,.014,.032,.036)
    canister(group(kit,s*.035,0,.176),p.gem,.119,.026)
  }
  tube(g,'#6e5243',[[-.276,-.357,.182],[-.191,.097,.121],[-.148,.13,.246],[-.258,-.347,.173]],.018,5)
}
function hookBlades(hand,p,s) {
  const g=turn(group(hand),.567,s*.158,-s*.537)
  g.scale.x=s
  shaft(g,p.dark,-.157,.34,.084,.112)
  bands(g,p.gold,[-.149,.138],.102)
  blade(g,iron,p.gem,[[0,.123,.102],[.034,.307,.111],[.132,.556,.071],[.04,.849,.002]],.052)
  blade(g,steel,p.gem,[[.021,.201,.059,.026],[.082,.468,.05,.045],[.12,.603,.038,.032],[.04,.836,.002]],.023)
  blade(g,p.gold,steel,[[0,.086,.023],[.005,.258,.028],[-.13,.341,.002]])
  socket(g,p,0,.039,.105,.073)
}
function rings(hand,p) {
  const u=p.hero===21?1.23:1
  const g=group(hand)
  g.scale.setScalar(u)
  for(let i=-1;i<=1;i++)box(g,p.gold,i*.044,.002,.06,.039,.077,.041)
  box(g,iron,0,0,.036,.142,.089,.029)
  if(p.hero===21)socket(g,p,0,0,.085,.035)
}
function bat(hand,p) {
  const g=turn(group(hand),.424,-.17,.516)
  shaft(g,iron,-.167,.996,.031,.045)
  bands(g,p.gold,[-.176,.128,.283,.514,.704],.049,.053)
  halo(g,brass,.109,.028,12,0,.809)
  halo(g,p.gem,.07,.018,10,0,.809,0,-.6,3.27)
  jewel(g,pale,0,.809,0,.033)
}
function cleaver(hand,p) {
  const g=turn(group(hand),.543,.091,.289)
  shaft(g,'#765141',-.181,.429,.043)
  bands(g,p.gold,[-.175,.141],.058)
  box(g,iron,-.096,.448,0,.338,.524,.057)
  box(g,steel,-.264,.451,0,.049,.519,.037)
  for(const s of sides){
    for(const x of [-.139,-.188,-.251])jewel(g,p.gem,x,.399,.033*s,.018,.086,.009)
    ball(g,black,.019,.644,.023*s,.023,.023,.013)
  }
}
function bandages(hand,p) {
  for(let i=0;i<4;i++){
    const knot=turn(group(hand,0,-.035+i*.026),.077*i,.03*i,-.2)
    shaft(knot,i%2?ivory:'#baa896',-.014,.028,.063,.064)
  }
}

// Hide the sleeve seam under a moving cuff. Unlike the weapon itself these
// housings have to bend with the arm, not turn with the wrist compensation.
function armature(r,p,side) {
  const index=side===1?1:0
  const arm=r.arms[index], cuff=group(r.elbows[index])
  const id=p.hero, brasswork=id===31||id===33
  const width=id===23?1.36:brasswork?.85:1.06
  cuff.scale.set(width,r.shape.arm,width)
  if(id===37) {
    shaft(cuff,'#630c23',-.226,.248,.051,.083)
    for(let i=0;i<5;i++){
      const vein=turn(group(cuff),0,i*PI*.4,0)
      tube(vein,p.gem,[[.014,-.214,.055],[-.021,-.156,.061],[.021,-.061,.074],[-.011,.015,.084]],.007,4)
    }
    return
  }
  const shell=id===48?'#333466':id===31?'#8a5227':iron
  if(id===23||id===59){
    const shoulder=group(arm)
    shoulder.scale.set(width,r.shape.arm,width)
    shaft(shoulder,shell,-.224,.253,.088,.127)
    bands(shoulder,p.gold,[-.184,-.061,.007],.122,.039)
    const port=turn(group(shoulder,side*.069,-.058,.089),0,side*.74,0)
    socket(port,p,0,0,0,.091)
    tube(shoulder,black,[[0,-.189,-.06],[side*.089,-.147,-.142],[side*.108,.039,-.104],[0,.057,-.063]],.029)
  }
  shaft(cuff,shell,-.243,.267,.08,.115)
  bands(cuff,p.gold,[-.231,-.077,-.019],.113,.035)
  for(let i=0;i<6;i++){
    const rail=turn(group(cuff),0,i*PI/3,0)
    const c=i%2?p.gold:id===33?steel:p.gem
    rod(rail,c,[0,-.219,.08],[0,-.048,.104],.013,.018,5)
  }
  if(id===31||id===48) {
    blade(cuff,brass,pale,[[0,-.239,.013,.094],[0,-.112,.089,.113],[0,.01,.049,.127],[0,.078,.003,.141]],.024)
    socket(cuff,p,0,-.103,.137,.069)
  }
}
function curls(back,p) {
  for(const s of sides) {
    const g=group(back)
    g.scale.x=s
    if(s<0)g.position.y=-.263
    loft(g,'#2ea9b2',[[-.513,.126,.123,.13,-.09],[-.311,.131,.12,.358,-.183],
      [-.118,.116,.111,.512,-.239],[.062,.103,.096,.595,-.267],[.241,.087,.086,.572,-.261],
      [.371,.067,.065,.467,-.221],[.396,.043,.042,.341,-.175],[.334,.029,.028,.269,-.163],
      [.257,.012,.011,.321,-.135]],9)
    for(const [x,y,z] of [[.368,-.277,-.067],[.473,-.134,-.131],[.521,.018,-.176],[.514,.172,-.182],[.466,.285,-.163]]){
      halo(g,p.gem,.036,.009,7,x,y,z)
    }
  }
}

// Indexed by the user-supplied figure sheets. Bind each load-out directly to
// its own bones so summoned units and alternate forms keep the same equipment.
export function equipModel(r,p) {
  const [right,left]=r.hands
  const back=r.back
  switch(p.hero) {
    case 0:
      for(const s of sides) {
        const end=turn(group(back,.116*s,.048,-.112),.32,0,s*.29)
        blade(end,'#97795d',p.light,[[0,-.809,.008,-.162],[.071,-.531,.061,-.108],[-.029,-.224,.047,.036],[0,0,.052]])
      }
      return 'fist'
    case 1: case 63:
      axe(right,p)
      return 'sword'
    case 2: case 40:
      crescent(right,p,-1,p.hero===2)
      crescent(left,p,1,p.hero===2)
      return 'sword'
    case 3:
      blades(back,p)
      return 'magic'
    case 4: case 20: case 35: case 56: case 60:
      staff(right,p)
      if(p.hero===20)canister(group(left),p.gem,.111,.059)
      if(p.hero===60)crown(back,p)
      return 'staff'
    case 5: case 54:
      rifle(right,p)
      return 'gun'
    case 6:
      wings(back,p)
      sorcery(left,p)
      return 'magic'
    case 7:
      toy(right,p)
      return 'magic'
    case 8:
      tanks(back,p,1,.159,.426)
      canister(group(left,0,-.211,.032),p.gem,.271,.081)
      tube(back,'#556644',[[0,.209,-.301],[-.151,.352,-.256],[-.287,.053,-.173],[-.121,-.124,-.14]],.026)
      return 'magic'
    case 9:
      medicalBag(back,p)
      return 'fist'
    case 10:
      junkClub(right,p)
      return 'sword'
    case 11:
      ghost(back,p)
      return 'magic'
    case 12:
      for(const hand of r.hands)bandages(hand,p)
      return 'fist'
    case 13:
      vines(back,p)
      flower(group(right,0,.103,.089),p)
      return 'magic'
    case 14:
      sickle(right,p)
      halo(left,p.gold,.047,.012,8,0,.042)
      blade(left,steel,silver,[[0,-.271,.002],[0,-.083,.041],[0,.026,.019]])
      return 'sword'
    case 15:
      // The fitted shin blades are attached directly to the knees in sculpt.js.
      return 'sword'
    case 16:
      sabre(right,p)
      shield(left,p)
      return 'shield'
    case 17:
      hookBlades(right,p,-1)
      hookBlades(left,p,1)
      return 'sword'
    case 18: case 21:
      for(const hand of r.hands)rings(hand,p)
      return 'fist'
    case 19:
      lance(right,p)
      return 'sword'
    case 22: case 53:
      bombard(p.hero===53?left:right,p)
      return 'gun'
    case 23: case 55:
      if(p.hero===23)armature(r,p,-1)
      mechGun(right,p)
      if(p.hero===55)rockets(left,p)
      return 'gun'
    case 24: case 29:
      sorcery(left,p)
      return 'magic'
    case 25:
      blaster(right,p)
      return 'gun'
    case 26:
      bomb(right,p)
      tanks(back,p,2,.062,.272)
      return 'magic'
    case 27:
      shield(left,p)
      return 'shield'
    case 28: case 48:
      if(p.hero===48)for(const side of sides)armature(r,p,side)
      gauntlet(right,p,-1)
      gauntlet(left,p,1)
      return 'fist'
    case 30:
      saw(right,p)
      tanks(back,p,2,.085,.419)
      return 'sword'
    case 31:
      armature(r,p,1)
      gauntlet(left,p,1)
      return 'magic'
    case 32:
      sabre(right,p)
      blaster(left,p)
      return 'sword'
    case 33: case 62:
      claws(right,p,-1)
      claws(left,p,1)
      if(p.hero===33) {
        tanks(back,p,1,.072,.324)
        for(const side of sides)armature(r,p,side)
      } else {
        const rig=group(back,0,.068,-.067)
        tanks(rig,p,3,.097,.466)
        for(const side of sides)tube(rig,black,[[0,.322,-.227],[side*.241,.367,-.177],
          [side*.271,.259,-.105],[side*.276,.192,.045]],.034,5)
      }
      return 'fist'
    case 34:
      tail(back,p)
      return 'magic'
    case 36:
      return 'fist'
    case 37:
      armature(r,p,-1)
      bird(back,p)
      claws(right,p,-1)
      return 'magic'
    case 38:
      cards(right,p)
      return 'magic'
    case 39:
      hoverboard(right,p)
      return 'shield'
    case 41:
      for(const hand of r.hands) {
        shaft(hand,black,-.136,.192,.024)
        ball(hand,red,0,.049,0,.028)
      }
      return 'fist'
    case 42:
      bat(right,p)
      return 'sword'
    case 43:
      spider(back,p)
      sorcery(left,p)
      return 'magic'
    case 44:
      sabre(right,p)
      return 'sword'
    case 45: {
      const gem=turn(group(left,0,.164,.062),.53,.472,.723)
      box(gem,'#3468db',0,0,0,.145,.145,.145)
      for(const s of sides)for(const t of sides){
        for(const axis of [0,1,2]){
          const rib=group(gem)
          rib.rotation.set(axis===0?PI/2:0,0,axis===2?PI/2:0)
          box(rib,p.gem,s*.072,0,t*.072,.009,.145,.009)
        }
        for(const u of sides)jewel(gem,ivory,s*.071,t*.071,u*.071,.013)
      }
      return 'magic'
    }
    case 46:
      canister(group(left,0,.079,.031),p.gem,.148,.036)
      return 'magic'
    case 47:
      crossbow(right,p)
      tanks(back,p,2,.065,.32)
      tail(back,p)
      return 'gun'
    case 49:
      flare(group(left,0,.203,.068),amber,.164,5)
      return 'magic'
    case 50:
      tanks(back,p,3,.067,.44)
      cleaver(right,p)
      return 'sword'
    case 51:
      curls(back,p)
      idol(right,p)
      return 'sword'
    case 52:
      maul(right,p)
      return 'sword'
    case 57: case 61:
      if(p.hero===57)crown(back,p)
      for(const hand of r.hands)sorcery(hand,p)
      return 'magic'
    case 58:
      mace(right,p)
      return 'sword'
    case 59:
      armature(r,p,1)
      claws(left,p,1)
      return 'fist'
    default:
      return 'magic'
  }
}
