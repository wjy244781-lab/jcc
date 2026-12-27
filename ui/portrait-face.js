import {Float32BufferAttribute} from 'three'
import {ear,grin} from './headpieces.js'

// Individual proportions read from the two S13 plates, in skull radii.
//   Jaw width, chin drop, malar plane, nasal projection, half eye width,
//   lid opening, outer canthus rise, brow pitch, lip width, smile, smirk.
// Keep the orbital landmarks in the same space as respirators and goggles.
const likeness={
  1:[1.19,1.26,.093,1.20,.246,.091,.079,.224,.302,-.042,-.012],
  2:[1.05,1.18,.095,1.13,.249,.093,.042,.138,.477,.118,.038],
  3:[.87,1.16,.063,.92,.268,.113,.062,.079,.234,-.019,.018],
  4:[.94,1.09,.061,.81,.274,.146,.034,.058,.221,.047,.022],
  5:[.95,1.13,.079,.93,.261,.125,.044,.083,.241,.014,.006],
  6:[.89,1.18,.082,.97,.279,.111,.075,.115,.256,-.019,.032],
  7:[1.00,1.00,.066,.67,.289,.189,-.019,-.111,.173,-.036,.012],
  8:[.96,1.21,.111,1.28,.231,.107,.075,.228,.21,-.056,0],
  9:[.92,1.26,.112,.86,.267,.081,.089,.179,.23,-.044,.009],
 10:[1.19,1.26,.085,1.32,.262,.093,.105,.227,.398,-.091,.014],
 11:[1.07,.97,.056,.66,.338,.142,.142,.152,.20,-.082,.008],
 12:[.93,1.12,.108,1.02,.252,.103,.09,.224,.219,-.034,-.018],
 13:[.88,1.18,.109,1.04,.286,.09,.089,.175,.243,-.027,.019],
 14:[.92,1.13,.079,.91,.265,.096,.064,.146,.212,-.017,.018],
 15:[.87,1.22,.123,1.12,.263,.091,.076,.197,.236,-.042,.008],
 16:[.96,1.16,.083,.94,.254,.111,.06,.137,.241,-.021,.016],
 18:[1.18,1.27,.087,1.31,.233,.096,.063,.198,.334,-.056,.019],
 19:[.99,1.13,.118,.99,.268,.103,.063,.171,.252,-.024,.026],
 20:[.86,1.23,.123,1.10,.274,.094,.048,.103,.23,-.035,0],
 21:[1.11,1.18,.105,1.12,.254,.09,.061,.182,.291,.036,.036],
 22:[1.09,.946,.074,.68,.329,.144,.084,.067,.368,.104,.029],
 23:[1.21,1.29,.102,1.22,.237,.081,.094,.252,.34,-.06,0],
 24:[.91,1.25,.111,1.15,.276,.064,.032,.056,.246,.009,.022],
 25:[.978,1.10,.086,.89,.261,.12,.057,.122,.225,.021,.02],
 27:[1.16,1.29,.099,1.24,.243,.084,.069,.178,.327,-.063,.014],
 29:[.86,1.16,.103,.96,.291,.105,.091,.126,.247,-.027,.017],
 30:[1.073,1.16,.098,1.04,.242,.103,.087,.194,.247,-.031,-.016],
 31:[.99,1.108,.071,.96,.253,.116,.056,.086,.243,.062,.049],
 32:[1.117,1.25,.109,1.34,.262,.087,.098,.209,.311,-.066,-.016],
 35:[.89,1.12,.084,.77,.305,.141,.108,.09,.224,-.011,.006],
 37:[1.05,1.29,.138,1.38,.237,.093,.065,.167,.265,-.05,-.011],
 38:[.98,1.239,.115,1.21,.258,.081,.028,.096,.261,.045,.052],
 39:[1.125,1.16,.135,.94,.271,.092,.092,.214,.344,.023,.022],
 40:[1.06,1.187,.126,1.02,.245,.089,.057,.185,.276,-.043,.01],
 42:[1.035,1.118,.083,.892,.253,.099,.057,.164,.262,-.033,.004],
 43:[.89,1.197,.088,1.014,.272,.112,.076,.117,.259,.016,.014],
 44:[1.204,1.192,.076,1.057,.263,.098,.056,.144,.298,-.018,.009],
 46:[.872,1.312,.166,1.405,.241,.088,.071,.183,.25,-.055,-.029],
 48:[.976,1.176,.112,1.02,.258,.104,.089,.186,.241,-.018,.022],
 49:[1.025,1.01,.072,.727,.291,.165,.04,.04,.355,.106,.025],
 50:[1.24,1.34,.079,1.157,.246,.12,.072,.146,.453,.146,.044],
 51:[1.107,1.2,.112,1.065,.256,.091,.066,.172,.273,-.032,-.019],
 52:[1.067,1.286,.121,1.297,.241,.083,.022,.193,.264,-.036,-.018],
 54:[.919,1.206,.083,1.011,.248,.103,.044,.142,.228,-.036,.005],
 56:[.851,1.231,.132,1.132,.268,.092,.064,.127,.264,-.027,.012],
 59:[1.056,1.191,.121,1.074,.261,.094,.077,.19,.271,-.043,-.032],
 61:[.938,1.137,.108,.967,.278,.107,.066,.101,.265,-.018,.019]
}
const {sin,cos,abs,exp,sqrt,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const bell=(x,y=0)=>exp(-x*x-y*y)
const colors=new Map()
function rgb(hex){
  if(!colors.has(hex)){
    const c=parseInt(hex.slice(1),16)
    colors.set(hex,[(c>>16)/255,(c>>8&255)/255,(c&255)/255])
  }
  return colors.get(hex)
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*clamp(t))
function sample(rows,y){
  let i=0
  while(i<rows.length-2&&rows[i+1][0]<y)i++
  const b=rows[i],c=rows[i+1],a=rows[i-1]??b,d=rows[i+2]??c
  const h=c[0]-b[0],t=clamp((y-b[0])/h)
  return b.map((x,k)=>x+(c[k]-x)*t*t*(3-2*t)+h*t*(1-t)*(
    (1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-x)/(d[0]-b[0])))
}

export function portrait(s,p,tone,irisColor){
  const {hero:id,female}=p
  const [jaw,chin,cheek,nose,span,opening,rise,pitch,width,curl,slant]=likeness[id]
  const child=id===7||id===49
  const small=child||id===11||id===22
  const w=span*(small?.951:.879),h=opening*(small?.95:.895),tilt=rise*(small?.9:.76)
  const detail=p.detail!==false
  const ink=rgb('#23152a'),skin=rgb(tone)
  const cool=[9,10,11,13,22,35,39,50].includes(id)
  const rouge=cool?mix(skin,ink,.47):mix(skin,rgb('#aa3e44'),.7)
  const dusk=mix(skin,ink,.55),light=mix(skin,rgb('#fff6df'),.54)
  const eyeshadow=({3:'#843971',6:'#702559',11:'#382642',13:'#503833',20:'#89395e',29:'#932035',
    35:'#1b5c73',43:'#a5193c',49:'#8436cc',54:'#594259',56:'#631745',61:'#432033'})[id]
  const smoky=eyeshadow?rgb(eyeshadow):dusk
  const tip=small?-.386:-.46-(nose-1)*.148
  const mouth=-.601*chin
  const center=small?.421:.386+(jaw-1)*.067
  const eyeY=small?-.183:-.092
  const length=(nose-1)*.08
  const bridge=(id===42||id===51||id===61||id===19)?1.23:1
  const beard=[1,2,18,27,32,38,44,52].includes(id)
  // Horizontal sections: width, anterior and posterior depth. Lift the back
  // of the jaw separately to preserve a defined angle under the ear.
  const rows=[[-chin,.009,.48,.462],[-.969*chin,.215*jaw,.659,.21],
    [-.867*chin,.381*jaw,.748,-.017],[-.735*chin,.562*jaw,.768,-.263],
    [-.57*chin,.714*jaw,.831,-.526],[-.40*chin,.824+.32*(jaw-1),.868,-.763],
    [-.277,.928,.893,-.902],[-.075,.941,.885,-.966],[.178,.953,.921,-.981],
    [.465,.961,.917,-.964],[.781,.897,.809,-.873],[1.044,.674,.571,-.719],
    [1.187,.423,.339,-.457],[1.264,.012,-.041,-.065]]
  function relief(x,y){
    const a=abs(x),n=a/bridge,t=y-tip
    return cheek*bell((a-.566)/.218,(y+.386)/.163)
      -(.058+cheek*.172)*bell((a-center)/.286,(y-eyeY-tilt*(a-center)/w)/.153)
      +(.031+pitch*.143)*bell((a-.327)/.344,(y-.047-pitch*(a-.286))/.138)
      -cheek*.42*bell((a-.629)/.139,(y+.673)/.215)
      +(.136+length)*bell(n/.117,(t-.262)/.317)
      +.189*nose*bell(n/.125,(t-.015)/.108)
      +.103*nose*bell((n-.127)/.066,(t+.032)/.068)
      +.05*bell(n/.041,(t+.082)/.052)
      -.03*bell((n-.082)/.046,(t+.075)/.028)
      +.019*bell((a-.043)/.027,(t+.149)/.064)
      +.046*bell(a/.29,(y-mouth)/.135)
      -.032*bell(a/.215,(y-mouth+.122)/.051)
      +.046*jaw*bell(a/.247,(y+.853*chin)/.109)
  }
  function profile(x,y,row=sample(rows,y)){
    const [,r,f,b]=row,c=sqrt(clamp(1-(x/r)**2))
    return (f+b)/2+(f-b)/2*c**(small?.96:.85)+clamp(c*3)*relief(x,y)
  }
  const at=(x,y,z=.017)=>[x,y,profile(x,y)+z]
  function complexion(x,y){
    const a=abs(x),t=y-tip,e=y-eyeY-tilt*(a-center)/w
    let c=mix(skin,rouge,(child?.67:.38)*bell((a-.548)/.241,(y+.451)/.148)+.57*bell(a/.216,t/.133))
    c=mix(c,dusk,.49*bell((a-.717)/.172,(y+.688)/.21)+.41*bell(a/.216,(y-mouth+.112)/.058))
    c=mix(c,light,.45*bell((a-.492)/.183,(y+.357)/.074)+.24*bell(x/.39,(y-.325)/.19))
    c=mix(c,smoky,(eyeshadow?1.24:.62)*bell((a-center-.044)/.318,(e-.069)/.158))
    c=mix(c,ink,.59*bell((a-center)/.267,e/.104))
    c=mix(c,dusk,.44*bell((a-.118)/.061,(t-.142)/.172)+.78*bell(a/.178,(t+.083)/.039))
    c=mix(c,light,.68*bell((x+.017)/.068,(t-.047)/.039)+.34*bell(x/.051,(t-.216)/.158)+.31*bell(a/.147,(y+.849*chin)/.064))
    if(beard)c=mix(c,rgb(p.hair),(id===52?.48:id===44?.086:.27)*clamp((-y-.63+.39*a)*4)*clamp((a-.3)*4+(-y-.847)*7))
    if((id===46&&x>0)||(id===32&&x<0))c=mix(c,rgb(id===46?'#6c302b':'#612b26'),.86*bell((a-.404)/.335,(y+.201)/.35))
    return c
  }
  function patch(color,m,n,fn,flip=false,finish=62,eye=false,gaze=0,wrap=false){
    const tint=[]
    const grid=Array.from({length:n+1},(_,j)=>Array.from({length:wrap?m:m+1},(_,i)=>{
      const [x,y,z,c]=fn((flip?m-i:i)/m,j/n)
      if(c)tint.push(...c)
      return [x,y,z]
    }))
    const o=s.skin(color,grid,wrap)
    if(tint.length)o.geometry.setAttribute('tint',new Float32BufferAttribute(tint,3))
    o.userData={finish,eyelid:eye,gaze}
    return o
  }
  // Spend samples near the bridge and lips. Close the loop at the occiput.
  patch(tone,detail?88:40,detail?56:23,(u,v)=>{
    const t=u*2-1,q=2*v-1
    const y=(1.264-chin)/2+(1.264+chin)/2*(.85*q+.15*q**3)
    const density=.31+.54*clamp((y-.091)*2.46)
    const a=PI*t*(density+(1-density)*t*t)
    const row=sample(rows,y),[,r,f,b]=row,x=r*sin(a),z=cos(a)>0?profile(x,y,row):(f+b)/2+(f-b)/2*cos(a)
    const lift=clamp((-y-.42)*1.58)*clamp(.58-z)*.263
    const c=cos(a)>0?complexion(x,y):skin
    return [x,y+lift,z,mix(c,dusk,clamp((-y-.86*chin+.31*abs(x)-.14*z)*4))]
  },false,62,false,0,true)
  for(const d of [-1,1]){
    patch('#602e33',detail?14:6,3,(u,v)=>{
      const x=d*(.041+.091*u)*bridge,y=tip-.078+.012*u+.015*Math.max(.004,sin(u*PI))*(2*v-1)
      return [...at(x,y,.011),mix(dusk,ink,.79*sin(PI*u)*v)]
    },d<0)
    if([10,22,39].includes(id))ear(s,d,id===22?2:1.86,id===22?.37:.753,tone,id===22?'#eb889d':'#713d61')
    else if(id!==11){
      patch(tone,detail?20:10,detail?12:6,(u,v)=>{
        const a=2*PI*u,r=sin(v*PI),b=cos(a)*r,k=sin(a)*r
        const rim=bell((r-.796)/.167),pit=bell((r-.25)/.397)
        const x=.945+.167*b*(1+.193*k)+.05*k
        const z=.018+.101*cos(PI*v)+(v<.5?.061*rim-.051*pit:0)-.038*b
        return [d*x,-.292+.276*k,z,mix(mix(rouge,dusk,pit),skin,.91*rim)]
      },d>0,62,false,0,true)
      if(detail)s.stroke(tone,[d*.923,-.421,.108],[d*1.061,-.388,.128],[d*.958,-.225,.141],[d*1.062,-.181,.117],.021)
    }
    eye(d)
  }
  if([10,11,22,39,50].includes(id))s.bead(id===11?'#714057':tone,0,tip,1.104,id===11?.101:.162,.084,.077)
  if(id===50)grin(s,.697,-.733,1.013,.377,.54,'#ead7b6',true)
  else {
    const start=s.root.children.length
    lips()
    for(const o of s.root.children.slice(start))o.userData.mood='lip'
  }
  return at

  function eye(d){
    const raised=d===1&&abs(slant)>.018
    const bright=(id===46&&d===1)||(id===32&&d===-1)||id===50||id===11||id===15
    const iris=rgb(bright&&[32,46].includes(id)?'#ff6506':irisColor)
    const sclera=bright?mix(iris,ink,.42):rgb('#fff4ec')
    const flip=d<0
    function lens(u,v){
      const t=u*2-1,q=Math.max(.002,sin(PI*u))**.786
      const x=d*(center+w*t),y=eyeY+tilt*t+h*q*(v*1.87-.825+.08*t+(raised?.085:0))
      return at(x,y,.012+q*(.047+.038*sin(PI*v)))
    }
    const n=detail?24:12
    patch('#fff4ec',n,detail?7:3,(u,v)=>[...lens(u,v),mix(sclera,smoky,.56*v**3+.75*(2*u-1)**4)],flip,bright?255:0,true)
    for(const top of [0,1]){
      const sign=top?1:-1
      patch(tone,n,detail?4:2,(u,v)=>{
        const [x,y,z]=lens(u,top)
        const dy=sign*(top?.079:.068)*sin(PI*u)*v
        const end=profile(x,y+dy)
        return [x,y+dy,z*(1-v)+(end-.009)*v+.017*sin(v*PI),mix(top?smoky:rouge,complexion(x,y+dy),v)]
      },top?flip:!flip,62,true)
      patch('#261427',n,2,(u,v)=>{
        const [x,y,z]=lens(u,top)
        const size=top?(female&&!child?.041:.028):.015
        return [x,y+sign*size*(.29+u+.33*sin(PI*u))*(v-.28),z+.014+.006*v,
          mix(ink,smoky,top?.24*v:.63*v)]
      },top?flip:!flip,0,true)
    }
    const offset=id===7?.032:id===38?.023:-.012
    const radius=Math.min(w*.566,Math.max(.101,h*.989))
    const centre=center+offset
    patch(irisColor,detail?24:12,detail?12:6,(u,v)=>{
      const k=(v-.54)*1.76
      const x=centre+radius*(u*2-1)*sqrt(1-k*k)
      const [a,y,z]=lens(.5+.5*(x-center)/w,v)
      const dy=(y-eyeY-.13*h)/radius,dx=(x-centre)/radius
      const r=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)
      const ray=.23*sin(13*angle+4*r)+.19*cos(26*angle+2*r)
      let c=mix(iris,rgb('#fff1c7'),(.49+ray)*bell((r-.693)/.213)*(1-v))
      c=mix(c,ink,Math.max(.79*v*v,(r-.786)*5.91))
      c=mix(c,bright?rgb('#ffefc9'):ink,(.578-r)*9)
      return [a,y,z+.013+.006*bell(r),c]
    },flip,bright?255:0,true,1)
    for(const [side,v,r] of [[-1,.686,.019],[1,.316,.011]]){
      const [x,y,z]=lens(.5+.5*(offset+d*radius*.409*side)/w,v)
      const dot=s.bead('#fff9ea',x,y,z+.024,r,r*.937,.009)
      dot.userData={eyelid:true,gaze:1,finish:255}
    }
    if(female&&!child){
      const count=detail?7:2
      for(let i=0;i<count;i++){
        const k=i/count,[x,y,z]=lens(.58+.419*k,1)
        const l=(eyeshadow?.105:.074)*(.63+k*.54)
        s.stroke('#241425',[x,y+.016,z+.012],[x+d*l*.31,y+.039,z+.034],
          [x+d*l*.73,y+l*.71,z+.031],[x+d*l,y+l*(.93-.51*k),z+.021],.011+.007*k).userData.eyelid=true
      }
    }
    const shape=raised?.046:0
    const base=eyeY+h+.119+(child?.071:0)-pitch*.458
    const brow=mix(rgb(p.hair),ink,[4,15,19,24,25,37,40,42].includes(id)?.84:.54)
    patch('#302033',n,detail?5:2,(u,v)=>{
      const x=.113+.662*u-.021*v*(1-u)
      const arch=female?.057:.029
      const line=base+pitch*Math.min(.93,u*(id===46?1.17:1.42))+(arch+shape)*sin(PI*u)-(.061+arch)*u**5
      const r=(id===52?.144:female?.078:.116)*(small?.76:1)*(.81+.216*sin(PI*u)-.786*u**3)
      const y=line+r*(v-.5)
      return [...at(d*x,y,.021+.019*sin(PI*v)),mix(brow,ink,.43*(1-v)+.18*cos(51*u-4*v))]
    },flip,124).userData.mood='brow'
    if(detail){
      patch('#613442',18,1,(u,v)=>{
        const [x,y]=lens(.068+.84*u,1)
        const yy=y+.062*sin(PI*u)+.014*v+.016
        return [...at(x,yy,.012),mix(complexion(x,yy),ink,.56*sin(u*PI))]
      },flip)
    }
    if([4,5,7,25,30,31].includes(id))for(let i=0;i<(detail?13:5);i++){
      const x=d*(.245+.429*(.5+.5*sin(17*i+d)))
      const y=-.439-.074*cos(11*i)
      s.bead('#ad6554',...at(x,y,.011),.009+.004*(i%3),.01,.007)
    }
  }
  function lips(){
    const lipstick=({6:'#652139',11:'#493348',13:'#862b37',16:'#ae464b',19:'#703232',29:'#920f30',35:'#af2758',43:'#aa1131',56:'#702239',61:'#511c35'})[id]
    const pigment=lipstick?rgb(lipstick):mix(skin,rgb('#8c273a'),female?.61:.44)
    const fullness=child?.039:lipstick?.077:female?.063:.038
    const open=({2:.108,7:.018,22:.052,49:.098})[id]??.009
    const n=detail?30:14
    const edge=t=>mouth+curl*t*t+slant*t
    for(const d of [-1,1])patch(tone,n,detail?5:2,(u,v)=>{
      const t=2*u-1,q=1-.994*t*t
      const r=fullness*(d>0?.802+.347*sin(abs(t)*6):1.041)
      const y=edge(t)+d*q*(open+r*v)
      const z=.011+q*(.028*(1-v)+.028*sin(PI*v))
      const color=mix(pigment,d===1?ink:light,d===1?.41*(1-v):.34*sin(PI*v))
      return [...at(width*t,y,z),mix(color,light,d<0?.33*bell((t+.134)/.31,(v-.377)/.217):0)]
    },d<0)
    patch('#321628',n,3,(u,v)=>{
      const t=2*u-1,q=1-.994*t*t
      return at(t*width,edge(t)+open*q*(2*v-1),.017+.037*q)
    },false,0)
    if(open>.031)patch('#fff0da',n,3,(u,v)=>{
      const t=(2*u-1)*.949,q=1-.994*t*t
      const y=edge(t)+open*q*(.89-(1-v)*(id===49?.792:1.357))
      return [...at(width*t,y,.024+.036*q),mix(rgb('#fff7dc'),dusk,.38*v+.36*t*t+.106*cos(29*t))]
    },false,0)
  }
}
