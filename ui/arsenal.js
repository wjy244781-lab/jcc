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
function gemSocket(g,p,x,y,z,w=.058,h=w*1.4){
  jewel(g,p.gold,x,y,z,w,h,.031)
  jewel(g,p.gem,x,y,z+.018,w*.69,h*.7,.032)
}
function tassel(g,p,x,y,z,h,c=red){
  const knot=group(g,x,y,z)
  shaft(knot,p.gold,-.054,.054,.009,.015,5)
  jewel(knot,p.gem,0,-.056,0,.031,.035,.031)
  loft(knot,c,[[-h,.036,.021,.02,-.04],[-h*.78,.031,.02,.005,-.016],[-.081,.015,.013]],6)
  shaft(knot,p.gold,-.092,.024,.021,.019,6)
}
function guard(g,p,w=.15){
  for(const s of sides){
    const fluke=turn(group(g),0,0,-s*1.42)
    blade(fluke,p.gold,ivory,[[0,0,.034],[0,w*.47,.039],[-s*.022,w*.83,.025],[s*.026,w,.002]],.031)
  }
  gemSocket(g,p,0,.017,.014,.043)
}
function sword(hand,p,style='jian',side=-1) {
  const g=turn(group(hand),1.17,side*.65,-side*.19)
  const small=style==='knife'||style==='claw'
  const length=small?.53:style==='heavy'?1.18:1.02
  const width=style==='heavy'?.148:style==='dao'?.098:.065
  const sweep=style==='dao'?.18:small?.115:0
  shaft(g,p.dark,-.16,.29,.026,.032)
  for(const y of [-.166,-.10,.09])shaft(g,p.gold,y,.021,.035,.036)
  const h=group(g,0,.127,0)
  guard(h,p,small?.108:.178)
  const base=style==='ice'?p.gem:style==='heavy'?p.primary:steel
  blade(h,base,style==='heavy'?p.gold:silver,[
    [0,0,width*.67],[0,.085,width],[0,length*.52,width*.81],
    [side*sweep*.43,length*.82,width*.79],[side*sweep,length,.002]
  ])
  blade(h,p.primary,p.gem,[[0,.045,width*.34,.025],[0,length*.29,width*.2,.035],[0,length*.52,.001,.031]],.012)
  if(!small)tassel(g,p,0,-.146,0,.245,p.id===0?red:p.light)
  if(style==='ice'||style==='claw'){
    for(const s of sides){
      const sideblade=turn(group(h,s*.041,.044,-.012),0,0,-s*.37)
      blade(sideblade,p.primary,p.gem,[[0,0,.026],[0,.16,.041],[-s*.046,.31,.002]])
    }
  }
}
function pole(hand,p,style) {
  const g=turn(group(hand),.16,-.08,.346)
  const bronze=p.gold
  shaft(g,p.dark,-.76,1.43,.023,.029)
  for(const y of [-.74,-.19,.23,.5,.64])shaft(g,bronze,y,.042,.035,.036)
  shaft(g,bronze,-.847,.111,.002,.038,6)
  const h=group(g,0,.64,0)
  if(style==='rod'){
    for(const y of [-.03,.112])shaft(h,bronze,y,.12,.049,.052)
    shaft(h,p.gem,.09,.04,.056)
    jewel(h,ivory,0,.234,0,.034,.046)
    return
  }
  guard(h,p,style==='trident'?.23:.152)
  const halberd=style==='glaive'
  blade(h,halberd?steel:p.primary,silver,[[0,0,.042],[0,.16,halberd?.129:.074],[0,.31,halberd?.115:.042],[halberd?-.106:0,.52,.002]],.047)
  for(const s of sides){
    if(style==='trident')
      blade(h,p.gold,p.gem,[[s*.104,0,.021],[s*.201,.086,.046],[s*.191,.22,.034],[s*.241,.389,.002]])
    if(style==='axe'||style==='crescent'&&s<0)
      blade(h,p.primary,p.gold,[[s*.23,-.09,.003],[s*.15,.06,.119],[s*.146,.187,.084],[s*.23,.327,.002]],.053)
  }
  tassel(g,p,-.047,.612,0,.29,p.id===9?red:p.light)
}
function hammer(hand,p,axe=false,s=-1){
  const g=turn(group(hand),.64,s*.27,-s*.557)
  shaft(g,p.dark,-.25,.94,.032,.036)
  for(const y of [-.25,.1,.394,.481])shaft(g,p.gold,y,.05,.048,.055)
  const h=group(g,0,.66,0)
  turn(h,0,-s*.38,PI/2)
  shaft(h,p.dark,-.245,.49,.155,.155,8)
  for(const s of sides){
    const cap=turn(group(h,0,s*.194,0),0,0,s===1?0:PI)
    shaft(cap,p.gold,-.044,.088,.184,.189)
    if(axe&&s===1){
      blade(cap,steel,p.gold,[[0,.04,.112],[0,.145,.216],[0,.235,.24],[0,.31,.008]],.09)
    }else{
      shaft(cap,p.primary,.044,.044,.177,.15)
      shaft(cap,p.gem,.088,.01,.096,.078)
    }
  }
  gemSocket(h,p,0,0,.144,.103,.135)
  gemSocket(turn(group(h),0,PI,0),p,0,0,.144,.103,.135)
}
function bow(hand,p){
  const h=turn(group(hand),-.045,.41,.36)
  const long=p.id===61||p.id===35
  const R=long?.754:.636
  const g=turn(group(h),0,PI/2,0)
  shaft(g,p.dark,-.108,.216,.03)
  for(const s of sides){
    const limb=turn(group(g,0,.082*s,0),s===1?0:PI,0,0)
    const v=R-.082
    blade(limb,p.primary,p.gold,[[0,0,.034],[-.045,v*.32,.058],[.01,v*.67,.039],[.148,v*.92,.02],[.137,v,.005]],.035)
    blade(limb,p.gold,p.gem,[[0,.04,.012],[-.107,v*.29,.022],[-.145,v*.54,.002]],.026)
    if(long||p.id===6)blade(limb,ivory,p.light,[[.07,v*.67,.028],[.167,v*.71,.031],[.233,v*.82,.002]])
    for(const face of sides)jewel(limb,p.gem,-.037,v*.3,.031*face,.046,.078,.028)
    rod(g,ivory,[.147,s*(R-.04),0],[.238,.052,0],.006,.006,4)
    jewel(limb,p.gold,.142,v-.037,0,.026,.057,.03)
  }
  const arrow=turn(group(h,0,.052,-.238),PI/2,0,0)
  shaft(arrow,p.gold,0,.65,.013,.01,5)
  for(const s of sides){
    const fin=turn(group(arrow),0,s*PI/2,0)
    blade(fin,p.light,p.primary,[[.02,.01,.018],[.021,.07,.023],[0,.126,.002]],.009)
  }
  blade(arrow,p.gem,silver,[[0,.56,.018],[0,.6,.065],[0,.745,.001]])
}
function shield(hand,p,style='kite'){
  const g=turn(group(hand,.025,.022,.115),.11,.41,-.078)
  const tall=style==='kite'
  const n=tall?8:12
  const contour=tall?
    [[0,.486],[.267,.352],[.313,.161],[.21,-.215],[0,-.476],[-.21,-.215],[-.313,.161],[-.267,.352]]:
    Array.from({length:n},(_,i)=>[.35*Math.sin(i*2*PI/n),.35*Math.cos(i*2*PI/n)])
  const shell=(c,outer,inner,z,t)=>{
    const v=[],f=[]
    for(const [x,y] of contour)v.push([x*outer,y*outer,z],[x*inner,y*inner,t])
    for(let i=0;i<n;i++){const a=i*2,b=(a+2)%v.length;f.push([a,a+1,b+1,b])}
    fold(g,c,v,f)
  }
  shell(p.dark,.005,1,-.066,-.026)
  shell(p.gold,1,.87,-.026,.036)
  shell(p.primary,.87,.23,.036,.123)
  shell(p.gold,.23,.002,.123,.141)
  for(let i=0;i<n;i+=2){
    const [x,y]=contour[i]
    const f=turn(group(g,0,0,.123),0,0,-Math.atan2(x,y))
    const d=Math.hypot(x,y)
    blade(f,p.gold,p.light,[[0,.078,.033],[0,d*.61,.024,-.032],[0,d*.895,.002,-.079]])
  }
  gemSocket(g,p,0,0,.143,.11,.133)
}
function gauntlet(hand,p,side){
  const g=group(hand)
  shaft(g,p.dark,-.096,.237,.107,.087,7)
  shaft(g,p.gold,.088,.065,.127,.095,7)
  shaft(g,p.primary,-.111,.085,.085,.121,7)
  gemSocket(g,p,0,.019,.098)
  for(let i=-1;i<=1;i++){
    const claw=turn(group(g,side*.067,0,i*.052),0,0,side*2.8)
    blade(claw,p.gold,p.gem,[[0,0,.026],[0,.11,.03],[-side*.047,.194,.002]])
  }
}
function cannon(hand,p,heavy){
  const gun=turn(group(hand,0,.1,0),PI/2,0,0)
  const r=heavy?.14:.099
  shaft(gun,p.dark,-.167,.736,r,r*.85,8)
  for(const y of [-.195,.08,.382,.521])shaft(gun,p.gold,y,.067,r*1.13,r*1.075)
  shaft(gun,p.primary,.147,.222,r*1.045,r*.902)
  shaft(gun,p.ink,.587,.006,r*.84)
  shaft(gun,p.gem,.594,.011,r*.56)
  for(const s of sides)box(gun,p.light,s*r,.255,0,.024,.173,.054)
  const glass=group(gun,0,.05,-r-.035)
  shaft(glass,p.gold,-.16,.306,.048,.067,6)
  shaft(glass,p.gem,.146,.015,.051)
  box(gun,p.dark,0,-.052,.112,.068,.133,.185)
  jewel(gun,p.gem,0,-.216,0,.08,.074,.08)
}

function lotus(g,p,r=.14){
  ball(g,p.gem,0,r*.45,0,r*.5,r*.6,r*.5)
  for(let i=0;i<8;i++){
    const leaf=turn(group(g),i%2?.82:1.14,PI*i/4,0)
    blade(leaf,p.light,i%2?p.gold:p.primary,[[0,0,r*.09],[0,r*.73,r*.38],[0,r*1.35,.001,-r*.25]],.024)
  }
}
function focus(g,p,style){
  if(style==='lotus')return lotus(group(g,0,-.065,0),p,.176)
  if(style==='bubble'){
    ball(g,p.gem,0,0,0,.127)
    ball(g,ivory,-.052,.041,.103,.04)
    for(const s of sides)ball(g,p.light,.108*s,.11*s,0,.047)
    return
  }
  if(style==='star'||style==='ice'){
    const k=style==='ice'?6:4
    for(let i=0;i<k;i++){
      const spoke=turn(group(g),0,0,PI*2*i/k)
      blade(spoke,p.gem,silver,[[0,.013,.018],[0,.091,.052],[0,.201,.002]])
    }
    jewel(g,p.primary,0,0,0,.078,.11,.067)
    return
  }
  const gems=style==='sun'?8:4
  halo(g,p.gold,.169,.016,14)
  halo(turn(group(g),.59,.61,0),p.light,.153,.011,12)
  jewel(g,p.gem,0,0,0,.09,.131,.08)
  for(let i=0;i<gems;i++){
    const a=2*PI*i/gems
    jewel(turn(group(g),0,0,a),gems===8?ivory:p.light,0,.177,0,.03,.062,.03)
  }
}
function staff(hand,p,style){
  const g=turn(group(hand),.106,-.08,.37)
  shaft(g,p.dark,-.777,1.443,.025,.023)
  shaft(g,p.gold,-.794,.145,.023,.041)
  shaft(g,p.primary,.288,.391,.033,.033)
  for(const y of [-.661,-.14,.125,.31,.57,.638])shaft(g,p.gold,y,.033,.042,.038)
  for(const s of sides){
    const hook=turn(group(g,0,.61,0),0,0,-s*.77)
    blade(hook,p.gold,ivory,[[0,0,.034],[0,.165,.04],[-s*.034,.265,.002]])
  }
  focus(group(g,0,.867,0),p,style)
}
function orb(hand,p,style='orb'){
  const g=group(hand,0,.26,.094)
  focus(g,p,style)
  if(style!=='lotus')jewel(g,p.gold,0,-.171,0,.036,.065,.036)
}
function fan(hand,p,s=-1){
  const root=turn(group(hand),.26,.37*s,-s*.58)
  const point=(a,r,z)=>[r*Math.sin(a),r*Math.cos(a),z]
  const seg=12,r=.446
  for(let i=0;i<=seg;i++){
    const a=(i/seg-.5)*2.61,b=((i+1)/seg-.5)*2.61
    const z=i%2?.018:-.018
    if(i<seg){
      const cloth=[point(a,.128,z),point(a,r-.042,z),point(b,r-.042,-z),point(b,.128,-z)]
      fold(root,i%2?p.primary:p.light,cloth,[[0,1,2,3]])
      fold(root,p.gold,[cloth[1],point(a,r,z),point(b,r,-z),cloth[2]],[[0,1,2,3]])
    }
    if(i%2===0)rod(root,ivory,[0,0,0],point(a,r+.018,z),.012,.005,4)
  }
  gemSocket(root,p,0,.036,.03)
  tassel(root,p,0,-.019,0,.245,p.light)
}
function flute(hand,p){
  const g=turn(group(hand),.63,-.34,.425)
  shaft(g,p.primary,-.175,.824,.025,.027)
  for(const y of [-.179,.073,.435,.56,.631])shaft(g,p.gold,y,.028,.031,.032)
  for(let i=0;i<5;i++)jewel(g,p.ink,0,.136+.054*i,.026,.01,.014,.004)
  tassel(g,p,-.03,-.164,0,.26)
}
function lantern(hand,p,glass=false){
  const g=group(hand,-.055,-.3,.034)
  if(glass){
    shaft(g,p.gold,-.18,.328,.008,.009)
    loft(g,p.gem,[[-.154,.07,.07],[-.078,.129,.129],[.018,.103,.103],[.072,.041,.041],[.113,.069,.069],[.174,.043,.043]],9)
    shaft(g,p.gold,.166,.044,.05,.04)
    halo(g,p.gold,.072,.014,10,0,.245)
  }else{
    shaft(g,p.gold,.157,.147,.013)
    loft(g,p.light,[[-.124,.087,.087],[0,.135,.135],[.125,.087,.087]],8)
    for(const s of sides)shaft(g,p.gold,.137*s-.025,.05,.111,.111)
    for(let i=0;i<8;i++){
      const wire=turn(group(g),0,PI*i/4,0)
      tube(wire,p.gold,[[0,-.14,.079],[0,0,.135],[0,.14,.079]],.008,4)
    }
  }
  tassel(g,p,0,-.143,0,.248,glass?p.primary:red)
}
function harp(hand,p){
  const h=turn(group(hand),.22,-.56,.17)
  tube(h,p.gold,[[0,-.179,0],[.104,.087,0],[.189,.427,0],[-.145,.478,0],[-.22,.099,0],[0,-.179,0]],.038,6)
  for(let i=0;i<6;i++){
    const x=-.122+i*.044
    rod(h,ivory,[x,Math.abs(x)*1.39-.14,0],[x,.479-x*.18,0],.006,.006,4)
  }
  gemSocket(h,p,0,.476,.035)
}

// The cape widens above the calves, with raised piping along each edge.
// Pleat width and hem length alternate so it has depth when seen from above.
function cape(back,p,long=true){
  const g=group(back,0,.051,-.028)
  const len=long?1.19:.79
  const row=(i,t)=>{
    const a=i/5-1
    return [a*(.216+.197*t),-len*t+(Math.abs(a)*.115+(i%2)*.045)*t,
      .037*a*a-.347*t*t-.16*t+(i%2)*.056*(.42+t)]
  }
  for(let i=0;i<10;i++){
    const v=[row(i,0),row(i,.59),row(i,.947),row(i,1),row(i+1,0),row(i+1,.59),row(i+1,.947),row(i+1,1)]
    fold(g,i%2?p.primary:p.dark,v,[[0,1,5,4],[1,2,6,5]])
    fold(g,p.gold,v,[[2,3,7,6]])
  }
  for(const i of [0,10])tube(g,p.gold,[row(i,0),row(i,.59),row(i,1)],.013,4)
  // Raised silk applique follows the centre crease, avoiding a flat cape back.
  const crest=turn(group(g,0,-.597*len,-.266),-Math.atan(.554/len),PI,0)
  if(!long)crest.scale.set(.84,.84,.84)
  jewel(crest,p.gold,0,-.02,0,.091,.163,.022)
  jewel(crest,p.gem,0,-.012,.018,.048,.092,.012)
  for(const s of sides){
    const border=turn(group(crest,s*.1,0,.009),0,0,-s*.48)
    blade(border,p.gold,p.light,[[0,-.181,.002],[0,-.039,.039],[s*.034,.078,.023],[s*.094,.13,.003]],.009)
  }
}
function streamers(back,p){
  for(const s of sides){
    const g=group(back,.15*s,-.157,-.044)
    const edge=[]
    for(let i=0;i<=8;i++){
      const t=i/8,x=s*(.145*Math.sin(1.6*PI*t)+.3*t),y=-.63*t-.128*Math.sin(PI*t),z=-.729*t
      const w=.035+.051*t
      edge.push([x-w,y-.042*t,z],[x+w,y+.042*t,z])
      if(i)fold(g,i<7?p.light:p.gold,edge.slice(-4),[[0,2,3,1]])
    }
    tube(g,p.gold,edge.filter((_,i)=>i%2===0),.008,4)
  }
}
function wing(back,p,style){
  const deities=style==='phoenix'||style==='prism'
  const colors=['#ff6046','#fca649','#fff683','#70e993','#64ddf7','#7c99fd','#ea84fb']
  for(const s of sides){
    const g=turn(group(back,.077*s,.007,-.068),-.057,s*.428,0)
    if(style==='fins')g.scale.set(.74,.8,.65)
    const n=style==='petal'?4:deities?7:style==='fins'?3:5
    for(let i=0;i<n;i++){
      const a=i/(n-1)
      const feather=turn(group(g,.047*s*i,.054-.036*i,-.05*i),0,0,-s*(.737+1.898*a))
      const w=style==='petal'?.16:style==='crystal'?.071:style==='fins'?.15:.101
      const len=(deities?1.04:.856)*(.93-.383*Math.sin(PI*.87*a))
      const hue=style==='prism'?colors[i]:i%2?p.primary:p.light
      blade(feather,hue,style==='crystal'?silver:i%2?p.gem:p.gold,[
        [0,0,w*.22],[0,.28*len,w*.68],[s*.032,.57*len,w],
        [s*.054,.83*len,w*(style==='petal'?.94:.52)],[0,len,.002]
      ],.046)
      if(style==='petal' || style==='prism'){
        jewel(feather,p.gold,s*.03,.654*len,-.04,.048,.098,.017)
        jewel(feather,p.gem,s*.03,.654*len,-.056,.03,.068,.012)
      }
      if(style!=='crystal')blade(feather,p.gold,ivory,[
        [0,.062,.021,.028],[0,.34*len,.029,.049],[s*.034,.714*len,.003,.038]
      ],.013)
    }
    jewel(g,p.gold,s*.152,.109,.034,.095,.13,.065)
    jewel(g,p.gem,s*.152,.109,.084,.057,.094,.034)
  }
}
function quiver(back,p){
  const g=turn(group(back,.141,-.116,-.124),-.09,0,-.484)
  shaft(g,p.dark,-.36,.528,.067,.103)
  for(const y of [-.356,.147])shaft(g,p.gold,y,.038,y<0?.08:.112)
  for(let i=-1;i<=1;i++){
    const f=turn(group(g,i*.045,.174,0),0,0,-.109*i)
    shaft(f,ivory,0,.286,.01,.01,5)
    blade(f,p.light,p.primary,[[0,.174,.019],[0,.246,.03],[0,.303,.021]])
  }
}
function mandala(back,p,style){
  const g=group(back,0,.204,-.246)
  const gear=style==='gear',R=gear?.487:.546
  halo(g,p.gold,R,.02,20)
  halo(g,gear?p.dark:p.gem,R-.057,.011,20)
  const n=gear?12:8
  for(let i=0;i<n;i++){
    const a=turn(group(g),0,0,PI*2*i/n)
    if(gear)box(a,p.gold,0,R,0,.096,.117,.066)
    else if(style==='swords'){
      blade(a,p.gold,p.gem,[[0,R-.182,.016],[0,R-.045,.044],[0,R+.232,.001]],.019)
      box(a,p.gold,0,R-.108,0,.125,.016,.032)
    }else{
      jewel(a,p.gold,0,R,0,.046,.085,.036)
      jewel(a,i%2?p.light:p.gem,0,R,-.031,.033,.056,.027)
    }
  }
}
function tails(back,p,fox){
  const n=fox?5:1
  for(let i=0;i<n;i++){
    const t=i-(n-1)/2, s=fox?t:1.45
    const g=turn(group(back,0,-.446,-.038),.04,0,-.28*s)
    const k=fox?1:.72
    rod(g,fox?silver:p.primary,[0,0,.032],[.135*s,-.05,-.264],.068*k,.089*k,7)
    loft(g,fox?silver:p.primary,[
      [-.13,.067*k,.067*k,.069*s,-.213],[.06,.129*k,.132*k,.17*s,-.316],
      [.309,.137*k,.151*k,.181*s,-.45],[.481,.092*k,.106*k,.155*s,-.457],
      [.724,.004,.006,.165*s,-.36]
    ],7)
    jewel(g,p.gem,.161*s,.536,-.427,.073,.134,.063)
  }
}
function branches(back,p){
  for(const s of sides){
    const g=turn(group(back,s*.206,-.23,0),-.26,s*.21,-s*.42)
    loft(g,'#70452a',[[0,.106,.082],[.43,.092,.083],[.706,.061,.056,s*.042],[.95,.021,.021]],7)
    for(let i=0;i<3;i++){
      const x=(i%2?-.114:.178)*s,y=.461+.214*i
      rod(g,'#89552b',[0,y-.114,0],[x,y,0],.034,.015,6)
      for(const a of sides){
        const sprig=turn(group(g,x,y,0),.22*a,0,a*.78)
        blade(sprig,p.primary,p.gem,[[0,0,.013],[0,.094,.068],[0,.215,.001]],.032)
      }
    }
  }
}

// Explicit load-outs follow the atlas and spell order, with silhouettes chosen
// for recognisability from the isometric camera as well as the inspection view.
const equipment = [
  // 青岚
  ['jian','silk'],['flute','silk','lotus'],['orb','swords'],['knife','silk','knife'],['glaive','cape'],['trident','halo','orb'],
  // 绯羽
  ['bow','quiver'],['fist','short'],['fan','silk','fan'],['axe','cape'],['bow','wings'],['sun','phoenix','sun'],
  // 沧溟
  ['bubble','fins'],['orb','fins','bubble'],['claws','short','round'],['water','halo'],['harp','silk','bubble'],['trident','cape','round'],
  // 金阙
  ['jian','short','kite'],['fan','short'],['crescent','cape'],['sun','halo','orb'],['hammer','short'],['sceptre','cape','sun'],
  // 夜魇
  ['claw','cat','claw'],['dao','short','knife'],['orb','silk','lamp'],['crescent','short','claw'],['bow','cape'],['axe','wings','orb'],
  // 雪境
  ['bubble','fox'],['bow','short'],['ice','silk'],['claws','crystal','kite'],['frost','crystal'],['bow','crystal'],
  // 百草
  ['lotus','petal','flask'],['fist','silk'],['flower','short','flask'],['fan','petal','lotus'],['fist','branches'],['flower','petal','orb'],
  // 雷庭
  ['rod','short'],['star','silk','star'],['fist','halo'],['bow','halo'],['jian','swords','star'],['hammer','wings','hammer'],
  // 机关
  ['gun','short','flask'],['fist','gear','round'],['cleaver','gear'],['gun','gear'],['orb','gear','star'],['cannon','wings'],
  // 星宿
  ['claw','halo','star'],['lamp','short','star'],['water','swords','orb'],['sceptre','halo','lotus'],['heavy','cape','kite'],['star','halo','orb'],
  // 天命
  ['cleaver','cape','claws'],['bow','silk'],['fan','halo','fan'],['lotus','prism','lotus']
]

function outfit(hand,p,kind,s){
  switch(kind){
    case 'jian':case 'heavy':case 'dao':case 'knife':case 'claw':case 'ice':
      sword(hand,p,kind,s);return 'sword'
    case 'axe':case 'glaive':case 'trident':case 'rod':case 'crescent':
      pole(hand,p,kind);return 'staff'
    case 'orb':case 'sun':case 'bubble':case 'star':case 'lotus':
      orb(hand,p,kind);return 'magic'
    case 'water':case 'sceptre':case 'frost':case 'flower':
      staff(hand,p,{water:'bubble',sceptre:'sun',frost:'ice',flower:'lotus'}[kind]);return 'staff'
    case 'gun':case 'cannon': cannon(hand,p,kind==='cannon');return 'gun'
    case 'kite':case 'round':shield(hand,p,kind);return 'shield'
    case 'lamp':case 'flask':lantern(hand,p,kind==='flask');return 'magic'
    case 'claws':case 'fist':gauntlet(hand,p,s);return 'fist'
    case 'fan':fan(hand,p,s);return 'magic'
    case 'flute':flute(hand,p);return 'magic'
    case 'harp':harp(hand,p);return 'magic'
    case 'bow':bow(hand,p);return 'bow'
    case 'hammer':case 'cleaver':hammer(hand,p,kind==='cleaver',s);return 'sword'
  }
}

// 按实际攻击方式配置武器，两种阵型共用同一套模型。
const loadout={
  1:['axe','cape'],2:['axe','short','axe'],3:['jian','swords','jian'],5:['gun','short'],
  8:['flask','short','round'],10:['cleaver','branches'],12:['fist','short'],14:['knife','silk','knife'],
  15:['claw','cape','claw'],16:['jian','cape','kite'],18:['fist','short'],19:['glaive','short','round'],
  20:['flask','gear','orb'],22:['cannon','short'],25:['gun','halo'],26:['orb','short','orb'],
  30:['fist','short'],31:['gun','short'],32:['dao','cape','gun'],35:['water','fins'],
  38:['fan','short'],40:['glaive','cape','claw'],41:['cannon','wings'],42:['rod','short'],
  43:['orb','wings','orb'],44:['heavy','cape'],45:['orb','gear'],46:['flask','short','lamp'],
  47:['bow','quiver'],48:['fist','gear'],50:['cleaver','short'],51:['lotus','short'],
  52:['hammer','gear'],53:['cannon','silk'],54:['gun','short'],55:['cannon','gear'],
  56:['sceptre','cape','orb'],57:['orb','halo','orb'],58:['hammer','cape'],59:['fist','short'],
  60:['sceptre','gear','orb'],62:['claws','short'],63:['axe','cape']
}
export function equipModel(r,p){
  const [weapon,accessory,offHand]=loadout[p.hero] || equipment[p.id]
  const type=outfit(r.hands[0],p,weapon,-1)
  if(offHand) outfit(r.hands[1],p,offHand,1)
  else if(type==='fist')gauntlet(r.hands[1],p,1)
  switch(accessory){
    case 'cape':case 'short':cape(r.back,p,accessory==='cape');break
    case 'silk':streamers(r.back,p);break
    case 'quiver':quiver(r.back,p);break
    case 'wings':case 'phoenix':case 'fins':case 'crystal':case 'petal':case 'prism':
      wing(r.back,p,accessory);break
    case 'halo':case 'swords':case 'gear':mandala(r.back,p,accessory);break
    case 'cat':case 'fox':tails(r.back,p,accessory==='fox');break
    case 'branches':branches(r.back,p);break
  }
  return type!=='staff' && ['kite','round'].includes(offHand)?'shield':type
}
