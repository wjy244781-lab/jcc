import {bezel,clockDetails,glass,helm} from './portrait-armor.js'
import { ball, box, loft, rod, tube, poly } from './mini.js'

const sides=[-1,1]
const white='#fff2cf', soot='#241729', gold='#d7a855'
const tau=Math.PI*2

export function ear(s,d,x,y,outer,inner){
  const base=[d*.719,-.286,-.078],tip=[d*x,y,-.191]
  const a=[d*1.207,-.426,-.208],b=[d*x*.835,y*.802,-.214]
  s.sweep(outer,base,a,b,tip,[.246,.441,.391,.251,.146,.003],.437)
  s.sweep(inner,[d*.968,-.253,.016],[a[0],a[1]+.066,.043],[b[0],b[1],.036],[d*x*.983,y*.942,-.141],[.082,.29,.241,.102,.002],.267)
}

export function hood(s,cloth,edge){
  const hem=Array.from({length:27},(_,i)=>{
    const angle=i*tau/26
    const x=Math.sin(angle),y=Math.cos(angle)
    const width=1.435-.245*y
    return [x*width,y*1.316+.136+.323*Math.max(0,y)**21,1.129-.624*Math.abs(x)]
  })
  const fabric=Array.from({length:10},(_,i)=>hem.map(([x,y,z])=>{
    const k=i/9
    const r=Math.sqrt(1-.997*k**5)
    return [x*r,y*r+.157*k,z-(z+1.511)*k]
  }))
  s.paint(s.skin(cloth,fabric,false),0,i=>{
    const v=Math.floor(i/27)/9,a=tau*(i%27)/26
    return [.69+.31*Math.cos(v*3)+.207*Math.sin(a*7-v*2),.021]
  })
  const lining=hem.map(([x,y,z])=>[x*.624,y*.614,z-.711])
  s.paint(s.skin('#17182d',[hem,lining],false),0,i=>[i<27?.936:.452])
  tube(s.root,cloth,hem.map(([x,y,z])=>[x*1.018,y*1.018,z-.092]),.089)
  s.bead(cloth,0,.168,-1.462,.169,.151,.114)
  tube(s.root,edge,hem,.065)
}

export function goggles(s,y,z,lens,r=.427,metal=gold){
  rod(s.root,metal,[-.113,y,z],[.113,y,z],r*.168)
  for(const d of sides){
    const x=d*(r+.067)
    const ring=Array.from({length:15},(_,i)=>{
      const a=tau*i/14
      return [x+r*Math.sin(a),y+r*.882*Math.cos(a),z]
    })
    if(s.detail)bezel(s,x,y,z+.053,r,metal,.882)
    else tube(s.root,metal,ring,r*.146,5)
    if(lens){
      s.bead(soot,x,y,z-.098,r*1.106,r,.207)
      glass(s,x,y,z+.049,r*.912,r*.811,r*.378,lens,lens==='#d71636'||lens==='#b4d821')
    }
    tube(s.root,metal,[[x+d*r,y,z],[d*1.089,y,.45],[d*1.009,y*.84,-.306]],r*.11)
  }
}

export function grin(s,w,y,z,h,tooth,ivory=white,tongue=false,snarl=false){
  // The lip curves into the cheeks and wraps behind the jaw hinge.
  const n=s.detail?36:18
  const gumRings=[[.919,.138],[1,.092],[1.043,.024],[1.079,-.092],[1.09,-.261]]
  const lip=gumRings.map(([r,depth])=>Array.from({length:n},(_,i)=>{
    const a=i*tau/n,x=Math.sin(a),v=Math.cos(a)
    return [x*w*r,y+h*(v*r+(snarl?-.037:.157)*x*x),z+depth-.097*x*x]
  }))
  s.paint(s.skin('#9a4655',lip),62,i=>[[.742,1.104,.944,.618,.399][Math.floor(i/n)]])
  s.bead('#371526',0,y,z,w,h,.142)
  s.bead('#c45966',0,y-h*.489,z+.068,w*.538,h*.393,.093)
  // Build a shallow dental arch. Both rows meet the gums and curve into
  // the mouth. The outer canines emerge farther forward than the incisors.
  for(const d of sides){
    const gum=snarl?'#802c43':'#692a38'
    for(const top of [-1,1]){
      const v=top*h
      s.sweep(gum,[0,y+v*.896,z+.129],[d*w*.492,y+v*.918,z+.143],
        [d*w*.893,y+v*.729,z+.078],[d*w*.968,y+v*.09,z],
        [.065,.069,.072,.066,.053,.016].map(r=>r*Math.min(1,h*3.4)),.86)
      const count=top>0?4:snarl||tongue?4:3
      for(let i=0;i<count;i++){
        const canine=i===2
        const t=(i+.5)*.235
        const x=d*w*t,base=y+v*.886*Math.sqrt(1-t*t)
        const r=w*(canine?.137:.115)
        const length=h*tooth*(canine?(snarl?1.533:1.13):i===3?.611:.736)*(top>0?1:.703)
        const front=z+.14+Number(canine)*.064-.09*t*t
        const pointy=canine||snarl||top<0
        s.sweep(ivory,[x,base+v*.062,front-.012],[x+d*.018,base-top*length*.39,front+.046],
          [x,base-top*length*.82,front+.049],[x*(pointy?.843:.932),base-top*length,front+.024],
          [r*.81,r,r*(pointy?.69:.916),r*(pointy?.33:.822),pointy?.003:r*.63],.738)
      }
    }
  }
  if(tongue)s.sweep('#d55a85',[0,y-h*.303,z+.143],[w*.639,y-h*.307,z+.847],[w*.265,y-h*2.086,z+.42],[w*.938,y-h*1.93,z+.472],[.127,.191,.168,.138,.103,.042],.62,[0,.481,1])
}

function clockwork(s,p){
  const {root}=s
  const wrapped=p.hero===0
  const radius=wrapped?1.082:.975
  ball(root,wrapped?'#292136':'#172447',0,0,0,radius,radius,radius)
  loft(root,wrapped?'#32447e':gold,[[.013,1.117,1.119],[.41,1.066,1.061],[.753,.853,.841],[.974,.547,.548],[1.081,.251,.241],[1.095,.031,.031]],18)
  loft(root,'#ffc878',[[.027,1.117,1.131],[.106,1.129,1.135]],18)
  if(wrapped){
    for(const [offset,tilt,color] of [[-.719,.129,'#ae8871'],[-.796,-.105,'#d0ae99'],[-.043,.289,'#c2a38c'],[.086,-.268,'#e6c6b4']]){
      const wrap=[-.122,.122].map(dy=>Array.from({length:25},(_,i)=>{
        const a=tau*i/24,y=offset+tilt*Math.sin(a)+dy
        const w=Math.sqrt(Math.max(.04,1.272-y*y))
        return [w*Math.sin(a),y,w*Math.cos(a)]
      }))
      s.skin(color,wrap,false)
    }
    for(const d of sides){
      s.sweep('#dfc1a9',[d*1.077,-.089,0],[d*1.763,-.919,-.221],[d*.735,-1.343,-.371],[d*1.547,d===1?-1.523:-2.397,-.627],[.147,.153,.132,.112,.107,.06,.002],.226)
      tube(root,gold,[[0,.47,1.023],[d*.527,.452,.932],[d*.96,.448,.574],[d*1.098,.234,.098],[d*.914,.509,-.598],[d*.567,.51,-.844]],.074)
      s.stone(gold,d*.636,.409,.916,.214,.224,.142)
      s.stone('#41baff',d*.641,.411,1.016,.123,.132,.084)
    }
    s.bead(gold,0,.617,.95,.416,.414,.109)
    s.bead('#513534',0,.612,1.03,.332,.324,.122)
    s.bead('#169afa',0,.614,1.09,.279,.274,.134)
    s.bead('#8df2ff',-.078,.705,1.217,.077)
    tube(root,gold,[[0,.783,.754],[0,1.058,.297],[0,1.098,-.271],[0,.909,-.681]],.099)
  }else{
    loft(root,'#2e3558',[[-1.385,.714,.74],[-.873,.713,.77],[-.612,.962,.93]])
    loft(root,gold,[[-1.173,.78,.797],[-1.056,.78,.8]])
    loft(root,'#202238',[[-.704,1.09,1.09],[-.078,1.081,1.081],[.035,.944,.934]])
    for(const y of [-.572,-.226])loft(root,gold,[[y,1.122,1.122],[y+.112,1.119,1.119]])
  }
  for(const d of sides){
    const y=wrapped?-.317:.381
    const x=d*.451
    s.bead(wrapped?'#100e26':'#6a3f18',x,y,.902,.391,.34,.127)
    s.bead(wrapped?'#00d2f2':'#0273d3',x,y,.952,.277,.241,.12)
    s.bead('#95ffff',x,y-.037,1.019,.163,.147,.075)
    s.bead('#ffffff',x-.065,y-.061,1.086,.072,.051,.022)
    if(wrapped)s.sweep('#cfb4a6',[d*.041,.03,1.132],[d*.29,-.032,1.131],[d*.635,-.2,1.109],[d*.901,-.318,.714],[.065,.079,.084,.068,.041],.594)
    rod(root,gold,[d*.904,.111,0],[d*1.217,.111,0],.414,.325,10)
    rod(root,soot,[d*1.139,.111,0],[d*1.254,.111,0],.285,.219,10)
    rod(root,gold,[d*1.182,.111,0],[d*1.303,.111,0],.136,.125,8)
  }
  clockDetails(s,p,wrapped)
}
function voidMaw(s,p){
  const {gold}=p
  ball(s.root,p.dark,0,.043,-.088,1.141,1.152,.897)
  s.bead(p.dark,0,-.081,.548,.968,1.016,.357)
  const ring=(r,z)=>Array.from({length:21},(_,i)=>{
    const a=tau*i/20
    return [Math.sin(a)*r,-.214+Math.cos(a)*r*.98,z]
  })
  for(const [r,z,c] of [[.784,.799,soot],[.664,.834,'#101555'],[.51,.866,'#02478e'],[.381,.899,'#06a1dc'],[.205,.927,'#9bfbff']]){
    s.bead(c,0,-.214,z,r,r,.042)
  }
  bezel(s,0,-.214,.879,.73,gold)
  // Luminous helical throat. Darken the lip along the outer shell.
  for(let i=0;i<12;i++){
    const a=tau*i/12
    const at=(offset,r,z)=>[Math.sin(a+offset)*r,-.214+Math.cos(a+offset)*r,z]
    s.lock(i%2?'#5cfcff':'#3997ff',at(0,.597,.916),at(.117,.488,.957),
      at(.233,.231,.996),at(.817,.041,.978),.036).userData.finish=255
    s.stone(gold,...at(0,.734,.914),.089,.107,.062)
  }
  s.bead('#c4fdff',0,-.214,.981,.134,.142,.039).userData.finish=255
  tube(s.root,p.light,ring(.47,.906),.037)
  for(const d of sides){
    for(const k of [-1,1]){
      for(let i=0;i<3;i++){
        const a=(i+.463)*.417
        const tip=i===0?.432:.498
        rod(s.root,gold,[d*.787*Math.sin(a),-.214+k*.776*Math.cos(a),.856],[d*tip*Math.sin(a),-.214+k*tip*Math.cos(a),1.042],.151,.003,5)
      }
    }
    for(let i=0;i<2;i++){
      const x=d*(.463+i*.393),y=.698-i*.372
      s.bead(gold,x,y,.684,.391,.261,.129)
      s.bead(soot,x,y,.769,.291,.191,.109)
      s.bead('#278aff',x,y,.84,.203,.123,.099)
      glass(s,x,y,.921,.203,.127,.099,'#007aff',true)
      bezel(s,x,y,.914,.222,gold,.678)
    }
    s.lock(gold,[0,.627,.753],[d*.433,.96,.553],[d*.863,.927,.369],[d*1.24,1.09,-.207],.165)
    s.stone('#268af4',d*.511,1.038,-.062,.259,.587,.272)
  }
  s.stone(gold,0,.862,.673,.252,.346,.124)
  s.stone('#00c9ff',0,.916,.794,.112,.161,.103)
}

export function armoredHead(s,p){
  const { hero:id, gold:trim, gem }=p
  if(id===0||id===28){clockwork(s,p);return true}
  if(id===34||id===65){voidMaw(s,p);return true}
  if(![17,57,58,60,63].includes(id))return false
  const {root}=s
  const steel=id===58, ivory=id===60, hooded=id===57
  const plate=ivory?'#ede6de':steel?'#414249':hooded?'#9e6b37':p.dark
  const border=steel?'#928f90':trim
  const shade=steel?'#151619':'#17152a'
  loft(root,shade,[[-1.243,.392,.552,0,.124],[-.632,.872,.719],[.186,1.024,.917],[.906,.767,.708,0,-.113],[1.335,.198,.497,0,-.39]],10)
  loft(root,shade,[[-1.201,.172,.189,0,.714],[-.594,.619,.527,0,.506],[.124,.768,.599,0,.472],[.417,.431,.369,0,.295]],10)
  if(!hooded){
    for(const d of sides){
      s.sweep(plate,[d*.922,.319,.338],[d*1.026,.467,-.284],[d*.657,.622,-.897],[0,.773,-.931],[.167,.271,.32,.284,.106],.813,[0,1,0])
      tube(root,border,[[d*.905,.313,.587],[d*1.036,.302,-.048],[d*.623,.486,-.882],[0,.577,-1.008]],.064)
    }
    s.stone(border,0,.612,-1.017,.209,.548,.158)
  }
  if(hooded)hood(s,'#2a3271',trim)
  for(const d of sides){
    const wing=hooded?.958:ivory?1.43:1.228
    const beak=steel?-1.566:-1.307
    const mask=(color,points)=>poly(root,color,points.map(([x,y,z])=>[x*d,y,z]),[[0,1,2],[0,2,3]])
    mask(plate,[[0,.271,1.218],[0,.906,.916],[.862,.521,.791],[.803,.229,.934]])
    mask(plate,[[0,.906,.916],[0,1.419,.063],[.703,.769,.433],[.862,.521,.791]])
    mask(border,[[.803,.229,.934],[.862,.521,.791],[wing,.344,.445],[.858,-.146,.757]])
    mask(plate,[[0,beak,1.053],[.991,-.328,.721],[.714,-.13,.972],[.235,-.297,1.154]])
    mask(border,[[0,beak,1.053],[.235,-.297,1.154],[.168,.128,1.193],[0,.271,1.218]])
    mask(plate,[[0,beak,1.053],[.172,.109,1.243],[0,.424,1.155],[0,-.214,1.381]])
    mask(shade,[[.131,-.111,1.148],[.283,.128,1.135],[.949,.251,.813],[.679,-.251,1.071]])
    s.lock(border,[0,.189,1.227],[d*.215,.334,1.316],[d*.754,.304,1.112],[d*wing,.332,.457],.077)
    s.lock(gem,[d*.156,-.152,1.208],[d*.321,.012,1.228],[d*.502,.045,1.186],[d*.822,.158,.93],.108,.57)
    s.lock('#d5ffff',[d*.207,-.128,1.231],[d*.393,-.069,1.287],[d*.467,.041,1.239],[d*.677,.072,1.093],.049,.842)
    if(!hooded&&!ivory){
      const height=steel?2.26:1.843
      s.sweep(plate,[d*.692,.162,.394],[d*1.217,.573,.074],[d*.923,.852,-.243],[d*1.39,height,-.481],[.359,.358,.304,.215,.138,.002],.967)
      s.lock(border,[d*.12,.154,1.17],[d*1.039,.322,1.064],[d*1.107,.376,.168],[d*1.39,height,-.481],.086)
      s.stone(border,d*1.047,.489,.246,.395,.382,.298)
    }
    if(ivory){
      s.lock(trim,[d*.371,.422,1.052],[d*.243,.899,.879],[d*.67,.799,.75],[d*1.232,.417,.485],.092)
      mask(plate,[[0,1.419,.063],[0,.721,1.065],[.763,.569,.847],[1.212,.428,.516]])
    }
  }
  helm(s,p,plate,border)
  if(!ivory){
    s.stone(border,0,.617,1.124,.183,.322,.082)
    s.stone(gem,0,.621,1.18,.129,.248,.081)
  }
  return true
}

function mane(s,tint,shade,wolf,ogre){
  for(let i=0;i<19;i++){
    const a=tau*i/19,x=Math.sin(a)
    const y=Math.cos(a)*(ogre&&Math.cos(a)>.66?.681:1)
    const r=(i%2?.257:.003)+(wolf?1.439:1.308)
    if(s.detail||i%2===0){
      const wave=.25*Math.sin(i*12.39)
      const tip=[x*(r+.38)+y*(.457+wave),y*(r+.163)-x*(.352+wave),-.882]
      const base=[x*.687,y*.718,.254],mid=[x*1.627+y*.643,y*1.611-x*.423,.952]
      const end=[x*1.582+y*.313,y*1.679-x*.287,.175]
      s.lock(i%3===0?tint:shade,base,mid,end,tip,.157,.859).userData.finish=124
      s.lock(tint,base,[mid[0]*1.12,mid[1]*1.14,1.117],[end[0]*.93,end[1]*1.067,.586],
        [tip[0]*1.08,tip[1]*1.083,-.38],.096,.762).userData.finish=124
    }
    s.sweep(i%2?tint:shade,[x*.756,y*.757,.219],[x*1.417+y*.356,y*1.327-x*.29,.678],[x*1.424+y*.223,y*1.52-x*.196,-.463],[x*r+y*.223,y*r-x*.283,-1.194],[.119,.265,.362,.326,.267,.187,.021],1.094)
  }
}

export function animalHead(s,p){
  const { hero:id }=p
  if(![26,33,36,41,45,47,55,62].includes(id))return false
  const {root}=s
  const wolf=id===62,ogre=id===36,rat=id===47,pilot=id===41,engineer=id===45
  const fur=({26:'#da8231',33:'#bcb2b2',36:'#a6be69',41:'#b66e3e',45:'#edb655',47:'#5b525b',55:'#7a78b5',62:'#41394a'})[id]
  const muzzle=({26:'#f3cb9b',33:'#efe1db',36:'#c0ce8d',41:'#e2ab7e',45:'#d69b7e',47:'#b69fa1',55:'#b3afe0',62:'#837276'})[id]
  const iris=wolf?'#ff181b':engineer?'#4e97ff':ogre||id===33?'#b2fd13':'#ffa31d'
  ball(root,fur,0,0,-.038,1.147,1.083,.969)
  if(wolf||ogre||engineer)mane(s,fur,wolf?'#25222f':ogre?'#819354':'#d58c29',wolf,ogre)
  if(pilot||id===26){
    loft(root,'#4b2e2b',[[.118,1.118,1.11],[.491,1.107,1.076],[.88,.872,.874],[1.162,.239,.26]],14)
    box(root,'#91432f',0,1.071,-.047,.238,.281,1.044)
  }
  if(rat)hood(s,'#384334','#9c885f')
  const reach=wolf?1.49:rat?1.596:1.016
  const narrow=wolf||rat
  s.bead(muzzle,0,-.381,.661,.927,.721,.496)
  if(!engineer){
    const teeth=id===33?'#d6a454':white
    const open=wolf?.476:rat?.483:ogre?.429:pilot?.454:id===33?.127:id===55?.231:.403
    grin(s,wolf?.532:rat?.434:pilot?.424:.737,wolf?-.648:-.586,reach+.071,open,wolf?.71:rat?.648:ogre?.531:.486,teeth,ogre,wolf||rat||id===55)
    if(narrow){
      s.bead(muzzle,0,-.783,reach-.266,.52,.497,.351)
      s.bead(muzzle,0,-.346,1.048,.582,.657,.441)
      for(const d of sides)s.lock(fur,[d*.179,-.082,1.459],[d*.738,-.148,1.361],[d*.927,-.755,.533],[d*1.168,-.686,.041],.228,.767)
    }
  }
  for(const d of sides){
    if(!pilot&&!ogre){
      const x=wolf?1.34:rat?1.841:1.978
      const y=wolf?1.971:rat?1.606:engineer?-.247:id===33?.381:1.023
      ear(s,d,x,y,fur,'#b85c63')
    }
    if(wolf||rat||ogre)s.bead(muzzle,d*.17,-.18,reach-.138,.366,.243,.332)
    if(ogre){
      s.sweep('#b8a479',[d*.81,.071,0],[d*2.113,.034,0],[d*1.964,1.046,.159],[d*1.389,1.334,.257],[.283,.277,.251,.218,.174,.091,.002],.942)
      s.lock('#c1d790',[d*.851,-.371,.177],[d*.997,-1.126,.371],[d*.071,-1.819,.45],[d*.371,-1.819,.568],.416,.863)
    }
    if(pilot||engineer){
      const tint=engineer?'#f8e3d1':'#fff0cb'
      for(let i=0;i<3;i++)s.lock(i===1?white:tint,[0,-.14,1.078],[d*.331,-.261,1.318],[d*1.102,-.964+i*.271,1.343],[d*(1.663-i*.217),-.112+i*.161,.775],.239,.93)
      if(engineer)s.lock(tint,[d*.028,.528,1.032],[d*.327,.824,1.219],[d*1.061,.513,.942],[d*1.341,.961,.406],.258,.928)
    }
    if(!pilot){
      const x=d*.474
      s.bead(soot,x,.148,.893,.305,.211,.143)
      s.bead(iris,x,.152,.984,.204,.143,.116)
      if(!wolf)s.bead(soot,x,.154,1.074,.076,.113,.058).userData.gaze=1
      s.bead('#ffe5a1',x+.04,.092,1.113,.022)
      s.stroke(soot,[d*.218,.128,1.004],[d*.327,.381,1.112],[d*.629,.339,1.074],[d*.82,.231,.961],.038)
      s.bead('#ffffff',x-.063,.184,1.1,.039).userData.gaze=1
      if(!engineer&&id!==26){
        s.lock(fur,[d*.064,.126,1.113],[d*.564,.293,1.193],[d*.739,.619,.716],[d*1.376,.556,.11],.192,.801)
      }
      if(wolf){
        s.bead('#ff994d',x,.106,1.084,.041,.076,.021)
        // Tufts follow the cheekbones and frame the corners of the jaw.
        for(let i=0;i<5;i++){
          const a=[d*(.312+i*.032),-.221-i*.052,1.122-i*.071]
          const b=[d*.798,-.219-i*.117,1.093-i*.074]
          const c=[d*(1.134+i*.071),.098-i*.21,.718]
          const end=[d*(1.546-.047*i*i),.352-i*.393,.048+i*.083]
          s.lock(i%2?'#524655':fur,a,b,c,end,.178,.821)
          s.stroke('#74606a',a,[b[0],b[1],b[2]+.151],[c[0],c[1],c[2]+.16],end,.032)
        }
        s.sweep('#51414a',[d*.064,-.192,1.611],[d*.358,-.097,1.636],[d*.625,-.318,1.483],
          [d*.708,-.652,.902],[.076,.142,.169,.14,.103,.044],.87)
        for(let j=0;j<3;j++){
          s.bead(soot,d*(.247+j*.084),-.181-.027*(j%2),1.741-.032*j,.019)
          s.stroke('#6f6165',[d*.081,-.006+j*.061,1.558-j*.114],
            [d*.215,.032+j*.076,1.515-j*.088],[d*.237,.013+j*.054,1.434-j*.141],[d*.331,-.081+j*.041,1.183-j*.101],.04)
        }
        s.lock('#262130',[d*.073,.228,1.148],[d*.416,.41,1.388],[d*.832,.517,.893],[d*1.329,.92,.038],.197,.743)
        s.lock('#60576a',[d*.196,.339,1.062],[d*.663,.417,1.151],[d*.828,.641,.795],[d*1.082,1.211,-.313],.116)
      }
      if(!wolf&&!ogre){
        for(let j=0;j<3;j++)s.lock(muzzle,[d*.531,-.201,.771],[d*.819,-.412,.972],[d*1.072,-.734,.601],[d*(1.452-j*.163),-.195-j*.315,.169],.194,.942)
      }
    }
    if(rat){
      for(let j=0;j<3;j++){
        s.stroke('#e0d3c0',[d*.2,-.201,reach],[d*.944,.17,reach],[d*1.443,-j*.251,1.376],[d*1.882,-j*.399,.962],.014)
      }
    }
  }
  if(!pilot&&!wolf&&!rat&&!ogre&&id!==26){
    const max=engineer?2.189:id===33?1.31:1.602
    const color=id===55?'#eeeeff':fur
    for(let i=-3;i<=3;i++){
      const k=i/3
      s.sweep(color,[k*.667,.639,.131],[k*1.159,1.126,.749],[k*.894-.397,max-.071,.054],[k*1.398+.382,max-.374*k*k,-.374],[.181,.36,.319,.241,.179,.083,.004],1)
    }
  }
  if(wolf)s.lock(muzzle,[0,-1.015,1.06],[.073,-1.099,1.296],[0,-1.341,1.201],[0,-1.515,.97],.172,.923)
  s.bead(wolf||ogre?soot:'#c86a61',0,-.086,reach+.129,.229,.147,.149)
  if(wolf||ogre){
    for(const d of sides){
      s.bead('#0d0d17',d*.113,-.089,reach+.255,.056,.044,.032)
      s.stroke('#675469',[0,.017,reach+.208],[d*.068,.056,reach+.226],[d*.147,.018,reach+.238],[d*.193,-.023,reach+.19],.022)
      if(ogre){
        for(let i=0;i<4;i++){
          s.lock(i%2?'#98ac61':'#cdd999',[d*.813,-.383+i*.103,.553],[d*1.046,-.397+i*.148,.883],
            [d*1.477,-.637+i*.244,.373],[d*(1.157+i*.141),-1.308+i*.327,.297],.195,.779)
        }
      }
    }
  }
  creatureDetail(s,p,fur,muzzle,reach)
  if([26,33,41,45,47].includes(id)){
    const color=pilot?'#334b67':rat?'#d71636':id===26?'#b4d821':null
    goggles(s,.191,1.113,color,id===33||rat?.362:.468)
  }
  if(id===55)goggles(s,.793,.941,'#c6142e',.451)
  return true
}

export function riderHead(s) {
  loft(s.root,'#b35c28',[[-1.557,.527,.487],[-1.107,.441,.413],[-.753,.298,.383]])
  loft(s.root,'#f19334',[[-1.314,.586,.541],[-1.096,.648,.583],[-.964,.442,.462]])
  ball(s.root,'#d79873',0,0,0,.939,1.001,.922)
  loft(s.root,'#de621e',[[.341,1.119,1.102],[.559,1.123,1.11],[1.072,.863,.891],[1.337,.246,.267]])
  s.bead('#ff9233',-.206,1.492,-.085,.428,.462,.439)
  for(const d of sides){
    s.bead('#48302a',d*.362,-.094,.887,.126,.159,.063)
    s.bead('#fff1dc',d*.361-.032,-.049,.939,.034)
    for(let i=0;i<3;i++){
      s.bead('#a35544',d*(.392+i*.087),-.291+.037*(i%2),.849-i*.053,.025)
      s.lock(i%2?'#562917':'#7b3620',[d*.299,.493,.637],[d*.768,.49,.734],
        [d*1.015,.038+i*.078,.741],[d*(.731+i*.197),-.548+i*.233,.493],.127,.789)
    }
    s.lock('#4e2d21',[d*.627,.447,.532],[d*.897,.124,.751],[d*1.243,-.121,.253],[d*1.219,.177,.036],.241)
  }
  // Round toddler smile, with one continuous upper dental arch.
  s.bead('#471a25',0,-.436,.808,.361,.211,.071)
  s.bead('#e9807d',0,-.527,.854,.238,.089,.043)
  const teeth=[.013,.107].map(h=>Array.from({length:15},(_,i)=>{
    const t=i/7-1
    return [.317*t,-.421+.066*t*t+h*(1-.918*t*t),.901-.061*t*t]
  }))
  s.skin('#fff0d8',teeth,false)
  s.bead('#bb664c',0,-.227,.903,.086,.057,.041)
  for(const d of sides){
    s.stroke('#43261d',[d*.184,.094,.928],[d*.263,.269,.921],[d*.452,.304,.893],[d*.621,.169,.741],.036)
    s.bead('#211d21',d*.364,-.108,.939,.066,.089,.031)
    s.bead('#fff3d4',d*.364-.029,-.056,.97,.027)
  }
  goggles(s,.838,.771,'#243f58',.344)
}

function creatureDetail(s,p,fur,muzzle,reach){
  const {hero:id}=p
  const wolf=id===62,rat=id===47,ogre=id===36,engineer=id===45,pilot=id===41
  const wild=wolf||ogre||rat
  // Anchor the snout to the bridge, above the front teeth. The broad nose
  // pad and the philtrum project beyond the upper lip at three quarters.
  const z=reach+(wild?.381:.267),y=wolf?-.069:ogre?-.027:rat?-.103:-.091
  const nasal=wolf?'#241d28':ogre?'#392939':id===33?'#9d5253':'#ca625d'
  const r=wolf?.294:ogre?.259:rat?.173:engineer?.153:.193
  s.bead(nasal,0,y,z,r,r*.592,.142)
  for(const d of sides){
    s.bead('#311720',d*r*.49,y-.026,z+.126,r*.208,.033,.017)
    s.stroke('#f8a58a',[0,y+r*.44,z+.074],[d*r*.19,y+r*.53,z+.097],
      [d*r*.56,y+r*.456,z+.102],[d*r*.703,y+r*.247,z+.074],.009)
    if(wild){
      const x=wolf?.511:rat?.424:.769
      const tint=wolf?'#857278':ogre?'#d2d98f':'#cdc0b3'
      s.sweep(muzzle,[d*.014,y-.118,z-.119],[d*x*.457,y+.052,z+.083],
        [d*x*.919,-.098,z-.184],[d*x*1.116,-.529,z-.481],[.096,.137,.163,.128,.104,.074],.873)
      s.lock(tint,[d*.046,y-.166,z-.061],[d*x*.444,y-.066,z+.047],
        [d*x*.863,y-.077,z-.119],[d*x*1.156,-.19,z-.357],.057)
      for(let i=0;i<4;i++){
        const a=[d*(.139+i*.039),y+.011-.018*i,z-.054*i]
        s.lock(i%2?fur:muzzle,a,[d*.442,.134-i*.026,z-.091],[d*.762,.069-i*.134,1.214],
          [d*(1.034+.116*i),-.181-.235*i,.591],.087,.774)
      }
    }
    if(wolf||ogre){
      const amber=wolf?'#fd2022':'#a1f933'
      const iris=wolf?'#ffbb53':'#efff62'
      const x=.444*d
      s.lock('#241a2b',[d*.172,.094,1.186],[d*.376,.171,1.25],[d*.681,.301,1.121],[d*.856,.416,.827],.138,.809)
      s.sweep(amber,[d*.199,.085,1.203],[d*.341,.094,1.294],[d*.627,.224,1.239],[d*.746,.284,.992],[.009,.057,.081,.068,.017],.819).userData.finish=255
      const pupil=s.bead(iris,x,.149,1.281,.041,.056,.019)
      pupil.userData={finish:255,gaze:1}
      s.bead('#fffce3',x-.016,.183,1.31,.018).userData.gaze=1
      if(ogre){
        for(let i=0;i<7;i++){
          const a=i*.308
          const x=1.49+.423*Math.sin(a),y=.167+.416*(1-Math.cos(a))
          rod(s.root,'#7e664f',[d*x,y,.111],[d*(x+.038*Math.cos(a)),y+.038*Math.sin(a),.113],.23-.013*i,.228-.013*i,12)
        }
      }
    }
    if(pilot||engineer||id===26){
      if(!engineer){
        s.sweep('#aa6945',[d*.074,1.207,.152],[d*.471,1.191,.554],[d*1.217,.776,.341],[d*1.123,-.011,.22],[.062,.073,.071,.052,.046])
        s.stone(p.gold,d*.292,.971,.817,.119,.113,.062)
        rod(s.root,'#392331',[d*.919,.102,-.146],[d*1.247,.102,-.146],.398,.361,16)
        rod(s.root,p.gold,[d*1.242,.102,-.146],[d*1.292,.102,-.146],.317,.301,16)
      }
      if(engineer||pilot)for(let i=0;i<6;i++){
        const k=i/5
        const tip=[d*(1.681-.351*k),-.344+.726*k,.897]
        s.sweep(i%2?'#e5bb91':'#ffefd2',[d*.038,-.177,1.273],[d*.332,-.238,1.538],
          [d*1.138,-1.13+.733*k,1.504],tip,[.068,.079,.114,.103,.062,.024,.001],.761).userData.finish=124
      }
    }
    if(id===33||engineer||id===55){
      const hair=id===55?'#efe3ff':engineer?'#ffce69':'#eaddd6'
      for(let i=0;i<6;i++){
        const k=i/5,lift=engineer?.653:.176
        const a=[d*(.066+.466*k),.706,.473]
        const b=[d*(.307+.562*k)-.357,1.691+lift-.361*k,1.071-.612*k]
        const c=[d*(.781+.439*k),1.395+lift-.791*k,.783]
        const tip=[d*(.912+.598*k),1.768+lift-.991*k,-.229]
        s.sweep(i%2?fur:hair,a,b,c,tip,[.074,.182,.226,.199,.136,.061,.002],.764).userData.finish=124
      }
    }
    if(id===33||id===26||id===55||engineer){
      const outer=engineer?-.247:id===33?.381:1.023
      for(let i=0;i<5;i++){
        const k=i/5
        s.lock(i%2?fur:muzzle,[d*.869,-.171,.238],[d*1.164,-.304+.335*k,.464],
          [d*1.398,-.289+.456*k,.101],[d*(1.741-.247*k),outer*.648-.73+.614*k,.018],.079)
      }
    }
    if(wolf){
      for(let i=0;i<5;i++){
        const k=i/4
        s.lock(i%2?'#735865':'#9b6d6b',[d*1.018,.581,.096],[d*1.151,.961,.249],
          [d*1.257,1.181,.187],[d*1.322,1.862-.664*k,-.106],.057)
      }
    }
  }
}
