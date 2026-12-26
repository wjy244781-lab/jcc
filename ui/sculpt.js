import {group,ball,rod,tube,loft,poly} from './mini.js'

// Torso, skirt and sleeve cuts follow the portrait order. All coordinates are
// local to the joint being dressed (metres, with the pelvis 0.94 m above ground).
const cuts = [
  'wanderer','orchid','scholar','ranger','general','dragon',
  'ranger','brawler','dancer','captain','general','phoenix',
  'fish','wave','brute','scholar','siren','dragon',
  'knight','court','captain','queen','brute','emperor',
  'assassin','assassin','witch','wraith','captain','demon',
  'fur','hunter','duelist','general','emperor','queen',
  'bud','leaf','scholar','rose','tree','butterfly',
  'wanderer','duelist','monk','ranger','scholar','general',
  'tinker','brass','tinker','gunner','empress','brass',
  'assassin','orchid','scholar','priest','knight','queen',
  'general','moon','wanderer','phoenix'
]
const pi=Math.PI, {sin,cos,abs}=Math
const suits=new Set(['general','captain','demon','knight','leaf','brass','dragon'])
const robes=new Set(['scholar','emperor','empress','moon','wave','phoenix','witch','queen','rose','priest','orchid','court','wraith','fur'])
const gown=new Set(['dancer','phoenix','wave','siren','queen','witch','rose','butterfly','priest','moon','empress'])
const fullyDressed=new Set([1,7,30,36,42,48,55])
const front=[0,0,1]
function strip(parent,color,steps,lines,sample){
  const vertices=[],faces=[]
  for(let j=0;j<=lines;j++)for(let i=0;i<=steps;i++){
    const n=vertices.length
    vertices.push(sample(i/steps,j/lines))
    if(i&&j)faces.push([n-steps-2,n-steps-1,n,n-1])
  }
  return poly(parent,color,vertices,faces)
}

// A raised facet with a bevel. The local surface normal also chooses which
// way the enamel points, so the same cut works for a buckle or a shoulder.
function leaf(parent,color,base,tip,width,depth,normal=front){
  const [x,y,z]=base,[u,v,w]=tip, [a,b,c]=normal
  const dx=u-x, dy=v-y, dz=w-z
  const tx=dy*c-dz*b, ty=dz*a-dx*c, tz=dx*b-dy*a
  const scale=width/(Math.hypot(tx,ty,tz)||1)
  const pt=(t,d,h)=>[x+t*dx+tx*scale*d+a*depth*h,
    y+t*dy+ty*scale*d+b*depth*h,z+t*dz+tz*scale*d+c*depth*h]
  poly(parent,color,[base,pt(.36,-1,0),tip,pt(.36,1,0),pt(.44,0,1)],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]])
}
function brooch(parent,p,x,y,z,k=1){
  leaf(parent,p.gold,[x,y+.054*k,z],[x,y-.073*k,z],.044*k,.021*k)
  leaf(parent,p.gem,[x,y+.037*k,z+.014*k],[x,y-.045*k,z+.014*k],.026*k,.020*k)
}
function band(node,color,y,rx,rz,h=.024,x=0,z=0){
  loft(node,color,[[y-h/2,rx*.98,rz*.98,x,z],[y,rx,rz,x,z],[y+h/2,rx*.98,rz*.98,x,z]],10)
}
// Contrast linings and embroidered accents draw from the individual portraits.
const fabrics={
  1:['#78ce93','#fffbe4','#086953'],2:['#efeee9','#d2e8ff','#313958'],
  3:['#23623a','#a2e295','#102e23'],5:['#18ad8b','#fbffda','#063e4c'],
  7:['#8e271e','#ff9945','#2c1725'],8:['#ff3461','#ffcc89','#a1123b'],
  11:['#ff8b1e','#ffef93','#ad1a10'],13:['#63b7ef','#f4fcff','#37347c'],
  16:['#8be9fd','#fcf8ff','#3757ae'],19:['#ffc876','#ffe6bd','#a12522'],
  21:['#ffdd8e','#fff5de','#aa4e27'],24:['#301752','#dd74ff','#180f35'],
  28:['#81203c','#e07756','#260f22'],30:['#eff9ff','#a0daff','#295e97'],
  36:['#9bcd41','#fffbb7','#206948'],39:['#f16499','#ffebf2','#993767'],
  41:['#9a77ed','#fbe5ff','#4e256f'],43:['#7b56da','#f3edff','#331076'],
  44:['#1959a1','#aedcff','#161536'],45:['#431e67','#bc97ff','#201139'],
  48:['#934727','#ffd978','#6a1727'],51:['#ab3138','#ffbb71','#30202b'],
  52:['#ffefd9','#fff6b5','#a56220'],53:['#8f231d','#ffbc6a','#231121'],
  55:['#8ac5f7','#f1fdff','#2161ac'],57:['#2764c1','#cbf3ff','#171c57'],
  59:['#8b56c0','#ffe094','#2c184e']
}
function dress(p){
  const style=cuts[p.id],armor=suits.has(style),long=robes.has(style)
  const broad=p.heavy||p.beast||style==='brute'||style==='general'
  const adult=p.female&&!fullyDressed.has(p.id)
  const [primary,light,dark]=fabrics[p.id]||[p.primary,p.light,p.dark]
  return {...p,primary,light,dark,style,armor,long,broad,adult,open:adult&&gown.has(style),
    w:adult ? 1 : p.female ? .97 : broad ? 1.27 : 1.11,
    bare:!fullyDressed.has(p.id)&&['monk','brawler','brute'].includes(style)}
}

// Profiles are joined with angularly varying heights to make a sweetheart
// neckline, curved princess seams and an inset front panel without clipping.
function bodice(node,p){
  const {skin,primary,dark,light,gold,id}=p
  const midnight=[26,57,59].includes(id)
  const porcelain=[16,35,61].includes(id)
  const cloth=porcelain?light:midnight?dark:primary
  const inset=porcelain?primary:midnight?primary:dark
  const edge=a=>.414+.047*Math.sin(Math.min(pi,abs(a)*3))-.046*Math.max(0,1-abs(a)/.35)
  const shape=(a,t,offset=0)=>{
    const f=Math.max(0,cos(a)), span=sin(t*pi/2)
    const rx=.111+.074*span**1.7+offset
    const rz=.082+.034*span**1.45+offset
    const y=.13+(edge(a)-.13)*t
    const curve=.057*f*(.61+.39*Math.sin(Math.min(pi,abs(a)*3)))*sin(t*pi*.68)**4
    return [sin(a)*rx,y,cos(a)*rz+curve]
  }
  const along=(t,r)=>Array.from({length:25},(_,i)=>shape((i/12-1)*pi,t,r))
  strip(node,cloth,24,6,(u,t)=>shape((2*u-1)*pi,t))
  strip(node,skin,24,3,(u,t)=>{
    const a=(2*u-1)*pi,[x,y,z]=shape(a,1,-.002)
    return [x*(1-t)+sin(a)*t*.20,y+(.528-y)*t,z*(1-t)+cos(a)*.093*t]
  })
  loft(node,skin,[[.521,.199,.094],[.553,.154,.084],[.584,.056,.055],[.70,.055,.051]],16)
  tube(node,gold,along(1,.003),.009,5)
  // Deliberate asymmetry on the dancer's half-sari and the flower court robes.
  const bias=[8,13,39,63].includes(id) ? .52 : 0
  strip(node,inset,8,4,(u,t)=>shape((2*u-1)*(.29+.38*t)+bias*(1-t),t*.65,.005))
  for(const s of [-1,1]){
    tube(node,gold,Array.from({length:6},(_,i)=>{
      const t=i/5
      return shape(s*(.29+.38*t)+bias*(1-t),t*.65,.008)
    }),.007,5)
    const a=shape(s*.95,.92,.01), b=shape(s*.08,.43,.009)
    leaf(node,light,b,a,.022,.009)
    if(id%3===0||id===26||id===57){
      tube(node,gold,[[s*.093,.462,.131],[s*.095,.518,.089],[s*.07,.561,.05],[s*.09,.58,0],[s*.118,.538,-.068],[s*.105,.416,-.098]],.007,5)
    }
  }
  if([11,35,52,59,63].includes(id)){
    // Ornate wing collar that fans out along the clavicles.
    for(const s of [-1,1])for(let i=0;i<4;i++){
      leaf(node,i%2===0?gold:light,[0,.496-i*.008,.122],
        [s*(.097+i*.04),.598-.016*i,.049-i*.002],.019,.022)
    }
  }
  band(node,gold,.593,.061,.06,.022)
  brooch(node,p,0,.53,.105,.66)
  brooch(node,p,0,.35,.146,.78)
}

function chest(node,p){
  if(p.open){bodice(node,p);return}
  const {w,style,armor,skin,bare,dark,primary,light,gold,female,adult}=p
  const bareNeck=adult&&['ranger','duelist','gunner'].includes(style)
  const color=bare?skin:style==='tree'?0x714428:armor?dark:primary
  const depth=female?.15:.132*w
  const waist=female?.116:.129*w
  const rx=.184*w
  const shell=[
    [.06,waist+.04,.106*w],[.149,waist,.086*w],
    [.235,waist+.013,.094*w],[.346,rx-.011,depth-.008,0,.012],
    [.417,rx,depth,0,.014],[.478,rx+.015,.115*w,0,.006],
    [.53,rx+.018,.099*w],[.565,.112*w,.078*w],
    [.582,.059*w,.06*w]
  ]
  loft(node,color,shell,14)
  loft(node,skin,[[.545,.068*w,.066*w],[.60,.059*w,.056*w],[.71,.06*w,.06*w]],10)
  if(bareNeck){
    // Sculpted collarbone and off-shoulder textile edge.
    loft(node,skin,[[.483,rx+.017,.117*w,0,.004],[.534,rx+.021,.102*w],[.579,.063,.059]],14)
    band(node,gold,.484,rx+.023,.121*w,.014,0,.004)
    band(node,dark,.601,.062,.061,.036)
  }else if(!bare){
    band(node,style==='assassin'?primary:dark,.578,.092*w,.088*w,.068)
    band(node,gold,.612,.091*w,.088*w,.011)
  }
  if(style==='tree'||style==='brass'){
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const t=i*.04
      leaf(node,style==='tree'?(i===2?light:primary):gold,[0,.22+t,.132*w],[s*(.20+t/2),.42+t,.094*w],.053,.048)
    }
    brooch(node,p,0,.398,.155*w,1.65)
  }else if(armor){
    for(const s of [-1,1]){
      // Lamellar breastplate, scrolled across the collar and reflected on the back.
      for(let i=0;i<3;i++){
        const h=.218+i*.052,z=(.10+i*.017)*w
        leaf(node,i===2?light:primary,[0,h,z],[s*(.155+.022*i)*w,h+.087,z*.5],.048,.042)
        tube(node,gold,[[0,h,z+.018],[s*.093*w,h+.016,z+.009],[s*(.146+.021*i)*w,h+.067,z*.65]],.008,4)
      }
      const end=s*(rx+.026)
      tube(node,gold,[[0,.31,depth+.019],[s*.103*w,.39,depth*.963],[end*.75,.471,.118*w],[end,.529,.062]],.018,6)
      leaf(node,primary,[0,.348,depth+.03],[end,.525,.08],.062,.03)
      leaf(node,gold,[s*.05,.536,.111*w],[s*.133,.45,.127*w],.028,.022)
      leaf(node,primary,[0,.28,-depth],[end,.53,-.065],.059,.036,[0,0,-1])
    }
    brooch(node,p,0,.405,depth+.044,1.2)
  }else if(bare){
    // Heroic wraps and prayer beads. The monk's scarf drapes diagonally.
    for(const s of [-1,1]){
      leaf(node,dark,[s*.053,.175,.105*w],[s*.19*w,.253,.055],.031,.021)
      if(style==='brute'||style==='monk'){
        for(let i=1;i<=5;i++){
          const t=i/5
          ball(node,style==='monk'?0x6a2f1e:gold,s*.174*t,.421+.132*t*t,.162*w-.088*t*t,.027,.027,.028)
        }
      }
    }
    if(style==='monk'||style==='brawler'){
      const diag=[[.137,.55,.077],[.095,.48,.136],[.016,.381,depth+.022],[-.072,.318,depth*.92],[-.162,.22,.058]]
      tube(node,primary,diag,.046,7)
      tube(node,gold,diag.map(([x,y,z])=>[x+.035,y,z+.029]),.009,4)
    }
    if(style==='brute')brooch(node,p,0,.416,.178*w,1.08)
  }else {
    // Crossed lapels. Offset the upper fold on scholars and travelling swordsmen.
    const bicolor=p.id===62
    for(const s of [-1,1]){
      const end=s>0?.28:.184
      const lapel=[[s*.074,.587,.055*w],[s*.126,.51,.1*w],[s*.096,.446,depth*.965],
        [s*.04,.368,depth+.014],[s*-.008,.32,depth*.966],[s*-.118,end,.076*w]]
      if(s>0)lapel.pop()
      if(bareNeck)lapel.splice(0,1)
      tube(node,bicolor&&s<0?0xf9f5ef:dark,lapel,.031,6)
      tube(node,gold,lapel.map(([x,y,z])=>[x-.012*s,y,z+.025]),.007,4)
      tube(node,light,lapel.map(([x,y,z])=>[x+.012*s,y,z+.029]),.008,4)
    }
    if(style==='court'||style==='emperor')brooch(node,p,0,.412,depth+.035,1.08)
  }
}

// The split overskirt is a ruled fan. The scalloped hem is cut on the same
// surface as the gold piping, with a second, contrasting layer underneath.
function overskirt(node,p){
  const {id,w,long,style,primary,dark,light,gold,open,armor}=p
  if(style==='siren'||style==='fish'||style==='tree')return
  const feather=['phoenix','rose','butterfly','bud','leaf','moon'].includes(style)
  const full=long||open||style==='dragon'
  const length=style==='dancer'?.72:full?.895:armor?.445:.365
  const slices=feather?9:armor?8:7
  const gap=open?.61:armor?.38:.27
  function cloth(f,t,raised=0){
    const split=.06+gap*t
    const angle=split+(2*pi-2*split)*f+(id%2?.21:-.11)*t*t
    const ridges=sin(f*slices*pi)**2
    const t2=t*t,tip=(feather?.13:armor?.069:.038)*ridges
    const rx=.134*w+t*(full?.287:.20),rz=.1*w+t*(full?.219:.134)
    const swing=t2*(.015*sin(angle*5)+.03*ridges)
    const z=cos(angle)*(rz+raised+swing)-.045*t2
    const y=.129-length*t-t2*tip+Math.max(0,cos(angle))*t2*(full?.41:.08)
    return [sin(angle)*(rx+raised+swing)+.04*t2*sin(id),y,z]
  }
  const n=slices*4
  strip(node,dark,n,4,(u,t)=>cloth(u,t))
  for(let i=0;i<slices;i++){
    const alt=feather&&id===63?['#fb5693','#ef4129','#ffb911','#45d184','#30c3e4','#584bda','#be51e8'][i%7]:
      id===62&&i<slices/2?0xfdf2dd: i%3===id%3?light:primary
    strip(node,alt,4,4,(u,t)=>cloth((i+.042+.916*u)/slices,t*.93,.009))
    const theta=(i+.5)*pi*2/slices
    const normal=[sin(theta),0,cos(theta)]
    const center=(t,d)=>cloth((i+.5)/slices,t,d)
    if(full||armor){
      leaf(node,gold,center(.74,.024),center(.9,.024),.031,.018,normal)
      leaf(node,p.gem,center(.757,.033),center(.864,.036),.014,.011,normal)
    }
    if(feather){
      for(const sign of [-1,1]){
        leaf(node,i%2?gold:light,center(.62,.031),
          cloth((i+.5+sign*.31)/slices,.4,.03),.018,.014,normal)
      }
    }
  }
  strip(node,gold,n,1,(u,t)=>cloth(u,.93+t*.034,.013))
  for(const edge of [0,1])tube(node,gold,[0,.25,.5,.75,.96].map(t=>cloth(edge,t,.009)),.009,4)
  // Central apron tapers to a point. A slanted cut leaves a walking slit.
  const len=open?.27+.035*(id%3):long?.61:armor?.38:.31
  const tilt=(id%2?1:-1)*(open?.157:style==='assassin'?.118:.014)
  const tab=(f,t,k=0)=>{
    const x=(f-.5)*(.186+(armor?.096:.03)*t)+tilt*t
    return [x,.127-len*t-.082*t*t*(1-abs(2*f-1)),.112*w+(.078+.01*cos(f*4*pi))*t+.046*t*t+k]
  }
  strip(node,id===62?0x202637:dark,6,5,(u,t)=>tab(u,t))
  strip(node,gold,6,1,(u,t)=>tab(u,.88+t*.035,.002))
  for(const side of [0,1])tube(node,gold,[0,.25,.49,.75,1].map(t=>tab(side,t,.004)),.007,4)
  const n0=tab(.5,.32,.016),n1=tab(.5,.83,.015)
  leaf(node,p.gold,n0,n1,.044,.012)
  leaf(node,p.gem,tab(.5,.39,.026),tab(.5,.69,.028),.025,.013)
}
function ornament(node,p,x,y,z,r){
  for(let j=0;j<6;j++){
    const a=j*pi/3
    leaf(node,p.light,[x,y,z],[x+sin(a)*r,y+cos(a)*r,z+.011],r*.29,r*.33)
    leaf(node,p.gold,[x,y,z+.016],[x+sin(a)*r*.6,y+cos(a)*r*.6,z+.022],r*.12,r*.2)
  }
  brooch(node,p,x,y,z+.027,.4)
}
function waist(node,p){
  const {primary,gold,dark,style,w}=p
  const a=style==='dancer'?primary:dark
  loft(node,a,[[-.108,.159*w,.13*w],[.013,.179*w,.128*w],[.095,.146*w,.109*w],[.156,.121*w,.093*w]],12)
  band(node,a,.123,.157*w,.124*w,.084)
  band(node,gold,.167,.144*w,.108*w,.017)
  band(node,gold,.084,.169*w,.133*w,.019)
  brooch(node,p,0,.124,.137*w,p.broad?1.42:1)
  const side=p.id%2?1:-1
  const start=[side*.123*w,.112,.082*w], end=[side*.204*w,-.156,.149*w]
  tube(node,gold,[start,[side*.198*w,.01,.139*w],end],.008,5)
  if(['rose','butterfly','bud','moon','orchid'].includes(style)){
    ornament(node,p,side*.125,.085,.117,.077)
    ornament(node,p,-side*.115,.111,.103,.049)
  }else if(style==='tinker'||style==='gunner'){
    for(let i=0;i<3;i++){
      const x=side*(.075+.042*i)
      rod(node,p.gold,[x,.011,.141],[x,.12,.141],.019,.022,7)
      rod(node,p.gem,[x,.12,.141],[x,.166,.141],.021,.004,7)
    }
  }
  rod(node,p.gem,end,[end[0],-.267,end[2]],.014,.029,6)
  band(node,gold,-.16,.023,.024,.032,end[0],end[2])
}
// Bark and roots follow the shin and thigh separately so the tree can walk.
function treeLimbs(r,p,i,s){
  const thigh=r.legs[i],calf=r.knees[i],arm=r.arms[i]
  loft(thigh,0x735136,[[-.46,.082,.09],[-.32,.098,.116,0,-.01],[-.133,.114,.118],[.103,.096,.102]],9)
  loft(calf,0x825636,[[-.509,.128,.135],[-.4,.112,.093],[-.26,.087,.109,0,-.022],[-.13,.107,.118],[.036,.093,.087]],9)
  for(let j=0;j<6;j++){
    const a=j*pi/3,x=sin(a),z=cos(a)
    const bark=[0x5c3927,0x996c38,0x6e4527][j%3]
    const radius=j===0?.286:.206
    tube(calf,bark,[[x*.074,-.14,z*.096],[x*.093,-.371,z*.084],
      [x*.116,-.455,z*.142],[x*radius,-.486,z*radius]],.04,5)
    leaf(thigh,j%2?p.primary:p.dark,[x*.095,.041,z*.114],
      [x*.149,-.25+.057*(j%2),z*.151],.073,.032,[x,0,z])
    leaf(arm,j%2?p.primary:p.dark,[x*.06,.05,z*.054],
      [s*.078+x*.155,-.162+.06*(j%2),z*.169],.089,.046,[x,0,z])
  }
  const vine=Array.from({length:13},(_,j)=>[.108*sin(j*.68),-.061-j*.027,.118*cos(j*.68)])
  tube(calf,0x56942e,vine,.013,5)
  leaf(calf,p.light,vine[1],[s*.178,.08,.115],.049,.021)
}
function paw(node,p){
  loft(node,p.skin,[[.005,.108,.127,0,.053],[.054,.125,.151,0,.058],
    [.104,.108,.099,0,.008],[.148,.069,.079]],10)
  for(let j=-1;j<=1;j++){
    const x=j*.076,z=.172-.022*abs(j)
    loft(node,p.skin,[[.004,.046,.051,x,z],[.055,.052,.072,x,z],[.093,.029,.041,x,z-.01]],7)
    rod(node,p.id===60?p.light:p.ink,[x,.055,z+.039],[x*1.25,.009,z+.114],.025,.002,5)
  }
}
function legs(r,p,i,s){
  if(p.id===40){treeLimbs(r,p,i,s);return}
  const thigh=r.legs[i],calf=r.knees[i]
  const {dark,skin,light,primary,gold,style,broad,adult,armor,open}=p
  const k=adult?.97:broad?1.24:1.05
  const bare=adult&&(open||['ranger','assassin','duelist','gunner'].includes(style))
  const tint=dark
  const shin=armor||p.id%3===1?primary:tint
  // Anatomical knee, high boot and shaped instep. Toe points out slightly.
  loft(thigh,bare?skin:tint,[[-.451,.048*k,.053*k,0,.015],[-.414,.063*k,.065*k,0,.014],
    [-.326,.067*k,.073*k],[-.195,.086*k,.091*k],[-.094,.091*k,.094*k],[.025,.075*k,.082*k]],10)
  if(bare){
    loft(thigh,tint,[[-.177,.097,.102],[-.105,.101,.105],[.014,.092,.09]],10)
    band(thigh,gold,-.178,.098,.104,.014)
  }
  const thighHigh=adult&&!armor&&p.id%3!==1
  if(thighHigh||broad){
    const height=thighHigh?-.287:-.345
    loft(thigh,shin,[[-.448,.061*k,.06*k,0,.014],[height,.08*k,.086*k]],10)
    band(thigh,gold,height,.083*k,.089*k,.017)
  }
  const heel=adult?.059:.031
  loft(calf,shin,[[-.482,.053*k,.064*k,0,.009],[-.421,.046*k,.062*k],[-.361,.046*k,.057*k,0,-.012],
      [-.199,.064*k,.076*k,0,-.024],[-.108,.071*k,.076*k,0,-.02],[-.049,.067*k,.073*k,0,-.004],[.018,.058*k,.06*k,0,.006]],10)
  band(calf,gold,-.384,.051*k,.066*k,.018,0,-.009)
  band(calf,armor?light:gold,-.079,.075*k,.083*k,.025,0,-.014)
  leaf(calf,armor?primary:gold,[0,-.031,.078*k],[s*.018,-.341,.048*k],.027*k,.019)
  leaf(calf,gold,[0,.062,.073*k],[0,-.132,.078*k],.055*k,.028)
  leaf(calf,p.gem,[0,.031,.09*k],[0,-.081,.094*k],.031*k,.018)
  if(armor||adult){
    for(const side of [-1,1])tube(calf,gold,[[side*.058*k,-.092,.035*k],[side*.038*k,-.19,.042*k],[0,-.337,.046*k]],.007,4)
  }
  const shoe=group(calf,0,-.525,0)
  shoe.rotation.y=s*.14
  if(p.id===33||p.id===60){paw(shoe,p);return}
  loft(shoe,dark,[[0,adult?.018:.058*k,.035*k,0,-.029],
    [heel,.058*k,.077*k,0,-.006],[.109,.049*k,.061*k,0,.004]],9)
  loft(shoe,shin,[[.006,.061*k,.061*k,0,.124*k],[.022,.066*k,.093*k,0,.096*k],
     [.047,.064*k,.113*k,0,.073*k],[.072,.057*k,.104*k,0,.051*k],[.121,.041*k,.058*k]],10)
  leaf(shoe,gold,[0,.098,.062*k],[0,.035,.203*k],.042*k,.014,[0,1,.45])
}
function shoulder(arm,p,s){
  const {gold,primary,dark,light,style,broad}=p
  const k=broad?1.22:1
  const normal=[s*.78,.33,.61]
  if(style==='fur'||style==='hunter'||p.id===33||p.id===32){
    for(let i=0;i<6;i++){
      const a=i*pi/3
      leaf(arm,p.id===31?0xcdc3b8:0xe7f4fd,[0,.12,0],[.147*sin(a)+s*.07,-.108,.137*cos(a)],.103,.073,[sin(a),.2,cos(a)])
    }
  }
  if(['orchid','rose','wave','moon','court','queen'].includes(style)){
    // Bell petal flounces, cut as a ring with a scalloped lower edge.
    const flounce=(u,t,d)=>{
      const theta=u*2*pi,r=.064+.085*t+d
      return [r*sin(theta),-.066-t*(.104+.034*sin(theta*3)**2),r*cos(theta)]
    }
    strip(arm,primary,24,2,(u,t)=>flounce(u,t,0))
    strip(arm,gold,24,1,(u,t)=>flounce(u,.83+.12*t,.004))
    ornament(arm,p,s*.05,-.086,.085,.044)
  }else if(p.armor||style==='brute'||style==='hunter'||style==='tinker'&&s===1||style==='gunner'&&s===1){
    const shells=style==='general'||p.id===53?3:2
    for(let j=shells-1;j>=0;j--){
      const h=-.052*j
      loft(arm,j===0?primary:dark,[[h-.045,.132*k,.134*k,s*.052],[h+.015,.121*k,.114*k,s*.04],[h+.085,.064*k,.067*k,s*.035]],9)
      band(arm,gold,h-.04,.138*k,.139*k,.017,s*.052)
    }
    const crown=['general','demon','dragon','brass'].includes(style)
    for(let i=0;i<(crown?3:1);i++){
      const tip=[s*(.24-.022*i)*k,(crown?.207:.122)-i*.084,-.017*i]
      leaf(arm,gold,[s*.017,-.048-i*.03,.132*k],tip,.049,.036,normal)
      leaf(arm,light,[s*.067,-.028-i*.03,.133*k],[tip[0],tip[1]-.019,tip[2]+.024],.024,.035,normal)
    }
    brooch(arm,p,s*.086,-.041,.134*k,.8)
  }else if(p.open||style==='ranger'||style==='bud'){
    const petal=p.id===41||p.id===39||p.id===63
    for(let j=0;j<(petal?3:1);j++){
      leaf(arm,j===0?gold:light,[s*.03,-.125,.068],[s*(.15-.018*j),.046-j*.052,.021*j],.028,.017,normal)
    }
  }
}
function arms(r,p,i,s){
  const arm=r.arms[i],elbow=r.elbows[i],hand=r.hands[i]
  const {style,broad,female,adult,skin,primary,dark,light,gold,long,armor,bare}=p
  const k=female?.94:broad?1.32:1.09
  const show=bare||adult&&!armor
  const sleeve=style==='tree'?0x835633:show?skin:primary
  loft(arm,sleeve,[[-.301,.048*k,.049*k],[-.264,.051*k,.055*k],[-.166,.06*k,.061*k],
        [-.059,.067*k,.071*k],
        [.002,.069*k,.072*k,-s*.008],[.035,.056*k,.057*k,-s*.022],[.049,.028*k,.034*k,-s*.035],[.051,.01*k,.015*k,-s*.044]],10)
  band(arm,show?gold:dark,-.14,.069*k,.07*k,.03)
  shoulder(arm,p,s)
  // Wraps fit tightly to the wrist. Flowing sleeves flare from the elbow.
  const flowing=long&&(!p.open||s===1)
  const gauntlet=style==='monk'?skin:armor?primary:dark
  loft(elbow,gauntlet,[[-.272,.04*k,.04*k],[-.215,.041*k,.043*k],
        [-.113,.056*k,.055*k],[-.052,.064*k,.066*k],[.014,.051*k,.054*k]],9)
  if(flowing){
    loft(elbow,primary,[[-.228,.118*k,.122*k,0,-.055],[-.161,.094*k,.098*k,0,-.036],
      [-.042,.067*k,.072*k],[.011,.06*k,.062*k]],10)
    band(elbow,gold,-.221,.121*k,.123*k,.021,0,-.057)
    leaf(elbow,light,[s*.058,-.036,.021],[s*.107,-.353,-.115],.061,.025,[s*.85,0,.42])
  }else{
    band(elbow,gold,-.218,.051*k,.052*k,.02)
    band(elbow,gold,-.042,.068*k,.068*k,.018)
    leaf(elbow,light,[s*.05,-.039,.04],[s*.033,-.22,.029],.028,.015,[s*.85,0,.63])
    if(style==='brawler'||style==='monk')for(const h of [-.09,-.126,-.16])band(elbow,light,h,.058*k,.059*k,.017)
  }
  const palm=armor||style==='assassin'||style==='brass'?dark:skin
  loft(hand,palm,[[-.062,.039*k,.041*k],[-.029,.053*k,.058*k],[.016,.05*k,.052*k],[.046,.035*k,.037*k]],8)
  rod(hand,palm,[-s*.036*k,.027,.029*k],[-s*.043*k,-.011,.046*k],.024*k,.018*k,6)
  for(let j=0;j<3;j++)rod(hand,palm,[s*.023*k,-.042+j*.024,.035*k],[-s*.018*k,-.046+j*.024,.048*k],.015*k,.013*k,5)
}

function tail(node,p){
  const {dark,primary,light,gold}=p
  const fish=p.id===12
  const trunk=group(node)
  if(fish){ trunk.scale.set(1.25,.75,1.15);trunk.position.y=.11 }
  loft(trunk,primary,[[-.654,.018,.033,.28,-.293],[-.601,.057,.047,.182,-.206],
    [-.48,.078,.071,.036,-.11],[-.29,.123,.111,-.042,-.015],[-.141,.155,.138],
    [.066,.163,.119],[.14,.112,.089]],14)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const x=.265+j*.024, z=-.278+.055*j
      leaf(trunk,j%2?primary:light,[x-.05,-.609,z-.022],[x+s*(.27-j*.064),-.805+j*.013,z-.115],
        .071,.04,[0,-.15,1])
    }
    leaf(trunk,light,[s*.105,.11,.045],[s*.281,-.229,-.14],.069,.046,[s*.4,.1,1])
    tube(trunk,gold,[[s*.117,.136,.016],[s*.162,-.054,.006],[s*.137-.037,-.267,-.03],[.069+s*.063,-.498,-.109],[.242,-.64,-.26]],.009,5)
    for(let j=0;j<3;j++)leaf(trunk,j===1?p.gem:dark,[s*.021,-.015-j*.068,.141-j*.007],[s*.118,-.104-j*.068,.095-j*.012],.028,.017)
  }
  if(!fish)return
  loft(node,p.skin,[[.004,.131,.115],[.156,.179,.153],[.399,.253,.211],[.567,.22,.19],[.721,.13,.104]],16)
  ball(node,light,0,.356,.1,.197,.269,.146)
  for(const s of [-1,1])for(let i=0;i<4;i++){
    leaf(node,i%2?light:primary,[s*.118,.426,.124],[s*(.544-.065*i),.3-.085*i,-.081],.082,.045)
  }
  brooch(node,p,0,.349,.246)
}

export function sculptBody(r,palette){
  const p=dress(palette), node=r.body
  if(p.id===12){tail(node,p);return}
  chest(node,p)
  if(p.id===16)tail(node,p)
  overskirt(node,p)
  waist(node,p)
  for(let i=0;i<2;i++){
    const s=i*2-1
    if(![16,27].includes(p.id))legs(r,p,i,s)
    arms(r,p,i,s)
  }
}
