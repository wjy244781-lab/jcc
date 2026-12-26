import * as THREE from 'three'
import { group, ball, box, loft, rod, tube } from './mini.js'
import { armoredHead, animalHead, ear, goggles, hood, grin, riderHead } from './headpieces.js'

const tau=Math.PI*2
const sides=[-1,1]
const white='#fffaf5', kohl='#211328'
const hue = (color,to,t)=>'#'+new THREE.Color(color).lerp(new THREE.Color(to),t).getHexString()
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const curve=(a,b,c,d,t)=>a.map((v,i)=>v*(1-t)**3+3*b[i]*t*(1-t)**2+3*c[i]*t*t*(1-t)+d[i]*t**3)

// Surface rings have positive winding when advancing upward. The layered
// strands each have their own gently curved spine and elliptical section.
function atelier(root){
  function skin(color,rows,loop=true){
    const n=rows[0].length,indices=[]
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-(loop?0:1);j++){
      const k=i*n+j,l=i*n+(j+1)%n
      indices.push(k,l,k+n,l,l+n,k+n)
    }
    const geom=new THREE.BufferGeometry()
    geom.setAttribute('position',new THREE.Float32BufferAttribute(rows.flat(2),3))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    const part=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}))
    root.add(part)
    return part
  }
  function sweep(color,a,b,c,d,radii,depth=.62,axis=[0,0,1],n=6){
    const points=radii.map((_,i)=>curve(a,b,c,d,i/(radii.length-1)))
    return skin(color,points.map((v,i)=>{
      const before=points[i-1]||v, after=points[i+1]||v
      const tangent=unit(after.map((x,k)=>x-before[k]))
      const normal=cross(axis,tangent)
      const wide=unit(Math.hypot(...normal)<.001?cross([0,1,0],tangent):normal)
      const front=cross(tangent,wide)
      const r=Math.max(radii[i],.002)
      return Array.from({length:n},(_,j)=>v.map((x,k)=>x+r*(Math.cos(tau*j/n)*wide[k]+Math.sin(tau*j/n)*depth*front[k])))
    }))
  }
  function lock(color,a,b,c,d,w,depth=.55,axis=[0,0,1]){
    sweep(color,a,b,c,d,[w*.24,w*.87,w,w*.83,w*.44,0],depth,axis)
  }
  function stroke(color,a,b,c,d,w){
    sweep(color,a,b,c,d,[w*.26,w,w,w*.79,w*.14],.84,[0,0,1],4)
  }
  function bead(color,x,y,z,w,h=w,d=w){
    return skin(color,[-1.55,-.72,0,.72,1.55].map(t=>Array.from({length:8},(_,i)=>{
      const a=i*tau/8
      return [x+w*Math.sin(a)*Math.cos(t),y+h*Math.sin(t),z+d*Math.cos(a)*Math.cos(t)]
    })))
  }
  function stone(color,x,y,z,w,h,d){
    return skin(color,[-.99,-.12,.25,.99].map((t,j)=>Array.from({length:5},(_,i)=>{
      const a=i*tau/5,r=j===0||j===3?.03:1
      return [x+r*w*Math.sin(a),y+h*t,z+r*d*Math.cos(a)]
    })))
  }
  return {root,skin,sweep,stroke,lock,bead,stone}
}

// The numbers are the figure indices, independent of the old atlas slots.
// Values in this file use the unscaled skull radius as the length unit.
const size = {
  0:.33, 7:.194, 10:.193, 11:.237, 12:.164, 22:.239, 23:.153, 26:.258,
  28:.155, 33:.193, 34:.36, 36:.238, 41:.229, 45:.233, 47:.172, 49:.175,
  50:.195, 55:.181, 58:.166, 62:.214
}
const irisByHero = {
  1:'#6b3932', 2:'#724b27', 3:'#7b58de', 4:'#238be2', 5:'#4987ab', 6:'#c355ff', 7:'#3b9aff',
  8:'#d49b2a', 9:'#ddab21', 10:'#ffaa19', 11:'#fc2998', 12:'#37749b', 13:'#e9ad30', 14:'#45547d',
  15:'#33cfff', 16:'#be6328', 18:'#694734', 19:'#8c562f', 20:'#707e94', 21:'#5468ab', 22:'#f59e10',
  23:'#5186a6', 24:'#ad1b33', 25:'#b9dc14', 27:'#656679', 29:'#ed102c', 30:'#9c993a', 31:'#2b70cb',
  35:'#21c2eb', 37:'#b20120', 38:'#4774a8', 39:'#f6be15', 40:'#ac4916', 42:'#732e1f', 43:'#f61026',
  44:'#625745', 46:'#80a0c4', 48:'#446097', 49:'#9923db', 50:'#ff8aff', 51:'#452115', 52:'#715442',
  53:'#ff32b4', 54:'#477cb1', 56:'#dcb84a', 59:'#513339', 61:'#803921'
}
const tones = { 8:'#c59887', 11:'#aaa0bf', 22:'#b19bdd', 23:'#c6a197', 33:'#e2d6c8', 39:'#a37c96', 50:'#9b6699' }
const shortFaces = new Set([7,11,22,49])
const glint = '#fff8d5'
function humanFace(s,p) {
  const { hero:id, female, heavy, gold, hair, gem }=p
  const round=shortFaces.has(id), broad=heavy&&!female
  const tone=tones[id]??p.skin
  const jaw=broad?1.18:round?1.015:[25,40,51,59].includes(id)?1.027:female?.924:1.05
  const chin=round?-.95:female?-1.19:-1.245
  const rows=[[chin,.14,.22,.395], [chin+.07,.33*jaw,.39,.3],[-.85,.636*jaw,.626,.146],
    [-.65,.79*jaw,.762,.083],[-.44,.896,.877,.018],[-.24,.922,.902,0],
    [.05,.932,.889,0],[.245,.965,.919,-.021],[.56,.951,.891,-.031],[.85,.847,.745,-.045],
    [1.09,.61,.53,-.068],[1.213,.328,.304,-.071],[1.25,.04,.035,-.071]]
  const exponent=broad?.71:.815
  const curvePoint=v=>Math.sign(v)*Math.abs(v)**exponent
  const depth=(x,[,rx,rz,cz])=>cz+rz*Math.max(.001,1-(Math.abs(x)/rx)**(2/exponent))**(exponent/2)
  function surface(x,y,off=.025) {
    const j=Math.max(1,rows.findIndex(r=>r[0]>=y))
    const low=rows[j-1],high=rows[j]
    const t=THREE.MathUtils.clamp((y-low[0])/(high[0]-low[0]),0,1)
    return [x,y,depth(x,low)*(1-t)+depth(x,high)*t+off]
  }
  s.skin(tone,rows.map(([y,rx,rz,cz])=>Array.from({length:24},(_,i)=>{
    const a=i*tau/24
    return [rx*curvePoint(Math.sin(a)),y,cz+rz*curvePoint(Math.cos(a))]
  })))
  const nose=round?.84:broad?1.27:1
  s.skin(tone,[[-.59,.041,0],[-.516,.126,.131],[-.452,.103,.172],[-.243,.069,.077],[.133,.109,0]]
    .map(([y,r,d])=>Array.from({length:9},(_,i)=>{
      const t=i/4-1
      return surface(t*r*nose,y+(round?.057:0),d*nose*(1-Math.abs(t)**1.3)-.012)
    })),false)
  if(id===10||id===11||id===22||id===39||id===50){
    s.bead(id===11?'#714057':hue(tone,'#d14f62',.35),0,-.438,1.011,id===11?.1:.149,.081,.073)
  }
  const smiling=[2,4,22,25,31,49,53].includes(id)
  const laughing=[2,22,49,50,53].includes(id)
  const lipstick=({6:'#742244',11:'#463044',13:'#851a2d',35:'#b3164d',43:'#a20b26',53:'#780941',56:'#60112c',61:'#592134'})[id]
  const lip=lipstick??(female?hue('#b01f38',tone,.22):hue(kohl,tone,.17))
  const mouth=round?-.632:-.746
  if (id===50)grin(s,.69,-.717,1.03,.36,.54,'#e8d4ad',true)
  else if(laughing){
    const width=id===2?.415:.334
    const smile=(color,y,dy,off)=>s.skin(color,[-1,1].map(level=>Array.from({length:13},(_,i)=>{
      const k=i/6-1
      return surface(k*width,mouth+y+k*k*.077+level*dy*(1-k*k*.99),off)
    })),false)
    smile(lip,0,.105,.036)
    smile('#341323',0,.082,.055)
    smile(white,.023,.039,.057)
  }else{
    if(female&&id!==11){
      s.bead(hue(lip,tone,.25),...surface(0,mouth-.038),.157,.047,.027)
      s.bead(hue(lip,white,.6),...surface(-.025,mouth-.044,.056),.057,.008,.004)
    }
    for(const d of sides){
      const height=id===11?-.086:smiling?.076:-.007
      const w=(female?.196:.226)*(id===10?2.2:1)
      s.stroke(lip,surface(0,mouth,.045),surface(d*.067,mouth+(female?.035:0),.047),
        surface(d*w*.61,mouth-.017,.053),surface(d*w,mouth+height,.032),female?.041:.022)
    }
  }

  for(const d of sides){
    if([10,22,39].includes(id))ear(s,d,id===22?2.00:1.86,id===22?.37:.753,tone,id===22?'#eb889d':'#713d61')
    else if(id!==11)s.bead(tone,d*.919,-.309,.013,.139,.234,.128)
    const bright=(id===46&&d===1)||(id===32&&d===-1)||id===50||id===11
    const iris=bright&&id!==50&&id!==11?'#ff8205':irisByHero[id]??gem
    const dark=hue(kohl,hair,.1)
    const h=round?.197:[4,16,25,35,53].includes(id)?.151:female?.131:broad?.094:.108
    const width=round?.316:female?.284:broad?.25:.271
    const x0=round?.429:.407
    const tilt=id===7?-.019:id===11?.126:round?.038:female?.062:.078
    const point=(t,y,off)=>surface(d*(x0+width*t),-.196+tilt*t+h*y,off)
    // Each eyelid, iris, lash and highlight follows the convex cheek surface.
    function lid(color,height,off){
      const eyeRows=[-1,0,1].map(k=>Array.from({length:11},(_,i)=>{
        const t=i/5-1
        return point(t,k*height*(k<0?.79:1)*(1-.999*t*t),off+.014*(1-k*k))
      }))
      s.skin(color,d<0?eyeRows.reverse():eyeRows,false)
    }
    const shadow=bright?'#441837':hue(tone,[6,43,53,56].includes(id)?'#4e123b':kohl,.42)
    lid(shadow,1.29,.025)
    lid(bright?iris:white,1,.048)
    function irisPatch(c,r,k,off){
      s.skin(c,[.025,1].map(scale=>Array.from({length:12},(_,i)=>{
        const a=-tau*i*d/12,x=x0-.022+Math.cos(a)*r*scale,y=-.174+Math.sin(a)*h*k*scale
        return surface(x*d,y,off)
      })))
    }
    irisPatch(dark,h*.971,1.01,.07)
    irisPatch(iris,h*.826,.87,.081)
    if(bright&&id!==11)irisPatch('#ffec98',h*.506,.641,.091)
    else irisPatch(kohl,h*.474,.714,.091)
    s.bead(white,...surface(d*(x0-.022)-.044,-.132,.102),.031,.035,.014)
    s.stroke(kohl,point(-1,0,.065),point(-.45,1.375,.104),point(.49,1.36,.12),point(female?1.30:1.05,.204,.048),female?.046:.032)
    s.stroke(shadow,point(-.98,0,.052),point(-.41,-1.1,.061),point(.65,-1.025,.072),point(1,0,.049),.016)
    if(female)s.stroke(kohl,point(.53,.87,.082),point(.84,.9,.079),point(1.074,.638,.081),point(1.24,.75,.061),.026)
    const brow=id===7?.219:smiling?.164:round?.022:female?.067:.016
    const browColor=hue(hair,kohl,[19,25,40,42].includes(id)?.94:.66)
    s.stroke(browColor,surface(d*.105,brow),surface(d*.299,.13,.059),surface(d*.599,.328,.052),surface(d*.793,.158),broad?.092:female?.047:.075)
    if([4,5,7,30,53].includes(id)){
      for(let i=0;i<6;i++){
        const x=d*(.325+(i*3%7)*.072)
        const y=-.453-.098*Math.sin(i*1.8)
        s.bead(hue('#8d3c2f',tone,.405),...surface(x,y,.01),.015,.013,.014)
      }
    }
  }
  faceMarks(s,p,surface)
}
function faceMarks(s,p,at){
  const {hero:id,gold}=p
  const line=(color,x,y,toX,toY,r=.021)=>{
    const a=at(x,y),b=at((x+toX)*.5,(y+toY)*.5,.044),c=at(toX,toY)
    s.stroke(color,a,b,b,c,r)
  }
  const scar=hue('#611b2d',p.skin,.24)
  if([1,3,6,19,21,25,27,32,37,40,46,59].includes(id)){
    const d=id===46||id===59?1:-1
    line(scar,d*.461,-.341,d*.58,-.49,.028)
    line(scar,d*.58,-.49,d*.63,-.729)
    if([1,27,37,59].includes(id))line(scar,d*.51,-.576,d*.718,-.42,.028)
    if(id===46)line(scar,.289,.15,.12,.76,.022)
  }
  if([7,30,31].includes(id)){
    const patch=box(s.root,'#dcb492',...at(id===31?.572:-.572,-.54,.035),.269,.117,.049)
    patch.rotation.set(.32,id===31?.51:-.51,id===31?.56:id===30?1.16:-.42,'YXZ')
  }
  if(id===12||id===48){
    const ink='#5a3641'
    line(ink,.46,-.41,.554,-.60)
    line(ink,.554,-.60,.59,-.39)
    line(ink,.634,-.382,.69,-.553)
    line(ink,.439,-.413,.681,-.369,.016)
    line(ink,.511,-.608,.724,-.548,.016)
  }
  if(id===14){
    line('#4678b1',-.716,-.398,-.473,-.579,.031)
    line('#4678b1',-.659,-.555,-.464,-.42,.031)
  }
  if(id===42||id===51||id===61){
    const dye=id===42?'#f6eccf':id===51?'#42599b':gold
    for(const d of sides){
      line(dye,d*.366,.474,d*.017,.191,.045)
      line(dye,d*.366,.474,d*.015,.508,.057)
      if(id===42)line(dye,d*.157,.308,0,.024,.057)
      else line(dye,d*.487,-.418,d*.674,-.594,.046)
      if(id===61)line(gold,d*.672,-.586,d*.487,-.828,.031)
    }
    s.stone(dye,0,.128,.955,.074,.127,.037)
  }
  if(id===56){
    for(const d of sides){
      s.stone('#742339',...at(d*.497,-.52,.057),.072,.195,.024)
      line('#862b44',d*.5,-.43,d*.53,-.896,.022)
      s.stone('#742339',...at(d*.542,.179,.042),.061,.121,.022)
    }
  }
  if(id===9||id===15){
    for(const d of sides){
      const ink=id===9?'#603143':'#968582'
      line(ink,d*.81,-.368,d*.631,-.543)
      line(ink,d*.773,-.491,d*.634,-.632)
      if(id===15)line(ink,d*.625,-.53,d*.44,-.9,.018)
    }
  }
  if(id===10||id===39){
    const f=id===10?1:.54
    for(const d of sides){
      s.sweep('#ffe4a1',[d*.302,-.849,.847],[d*.451,-.893,.996],[d*.591,-.807,1.04],[d*(.33+.251*f),-.846+f*.521,1.05],[.087*f,.123*f,.102*f,.068*f,.04*f,.002],.82)
    }
  }
  if(id===13)s.stone('#b42642',0,.301,.936,.094,.243,.057)
  if(id===43)s.bead(kohl,...at(-.613,-.539),.025)
}

// Parting, hair volume and curl length are chosen from the two views of each
// character. The hair bone only carries locks that extend past the nape.
const lengths = { 3:4.2,4:4.05,5:1.27,6:5.31,7:1,13:4.62,15:1.15,16:4.58,18:1.72,
  19:3.12,20:3.017,22:1.42,24:1.46,25:1.23,29:4.7,35:4.57,37:3.15,38:1.57,40:2.13,
  43:1.415,54:4.11,56:3.44,59:1.74 }
const swept = new Set([12,14,31,43,48,50,51,53,59])
const flying = new Set([9,10,13,15,19,21,22,24,31,39,40,52])
const closeCut = new Set([1,9,10,12,14,18,19,21,27,30,37,39,40,42,44,46,48,49,50,51,52,53,59,61])
const brightStreaks = { 3:'#429dff',6:'#a448b1',13:'#ed284a',19:'#f6ce92',31:'#ffdf7b',35:'#3db1b2',
  43:'#f42644',46:'#d4cfd9',48:'#fd528d',49:'#28b2fc',51:'#1654c0',53:'#2fb9ff' }

function hair(s,flow,p) {
  const {hero:id}=p
  if([8,23,63].includes(id))return
  const len=lengths[id]??.77
  const short=closeCut.has(id), sideBang=swept.has(id)
  const ink=id===11?'#498792':id===14?'#182e59':p.hair
  const glint=brightStreaks[id]??hue(ink,'#fde4fe',.078)
  const shade=hue(ink,kohl,.37)
  const part=id===14?-1:1
  const tousled=flying.has(id)
  const wide=[13,19,22,40].includes(id)
  // Curved hairline which drops behind the ears, exposing shaved sides.
  const undercut=id===19||sideBang?hue(ink,kohl,.72):shade
  // The hairline follows the jaw's superellipse to avoid exposed scalp when
  // the head turns. Cropped sides stop just above the ear.
  const contour=v=>Math.sign(v)*Math.abs(v)**.712
  const cap=Array.from({length:10},(_,i)=>Array.from({length:24},(_,j)=>{
    const angle=j*tau/24,c=Math.cos(angle)
    const lower=(short?.756:.994)*c-(short?.243:.439)
    const t=lower+(1.565-lower)*i/9
    const width=(short?1.074:1.09)*Math.cos(t)
    return [width*contour(Math.sin(angle)),.088+1.293*Math.sin(t),1.053*width*contour(c)-.048]
  }))
  s.skin(undercut,cap)
  s.skin(undercut,[cap[0].map(([x,y,z])=>[x*.837,y+.052,z*.834]),cap[0]])
  if(id===42){
    for(let i=0;i<15;i++){
      const angle=i*tau/15,lift=i%3===0?.66:1.19
      const x=Math.cos(angle)*lift,z=Math.sin(angle)*lift
      const end=[1.31*x-.16,2.155-lift*.917+.094*(i%4),z*1.058]
      const color=i%4===0?shade:ink
      s.sweep(color,[x*.24,.958,z*.126],[x*.44,1.563,z*.381],[x*1.172,1.88,z*.72],end,[.106,.169,.141,.132,.112,.094],1,[x,0,z])
      s.bead(color,...end,.091)
    }
    return
  }
  if(id===61){
    s.bead(shade,0,.39,-.873,1.113,1.309,.861)
    for(let i=0;i<14;i++){
      const a=tau*i/14
      const x=Math.cos(a),y=Math.sin(a)
      const w=i%2?.41:.359
      s.bead(i%2?ink:shade,x*.926,.314+y*1.073,-.937,w,w,.671)
      if(i%3===0)s.bead(p.gold,x*1.147,.309+y*1.212,-.811,.147,.133,.432)
    }
    return
  }
  if(id===11){
    for(const d of sides){
      s.lock(ink,[0,1.005,.024],[d*.83,1.1,.931],[d*.789,-.99,.853],[d*.43,-.761,.741],.312,.87)
      s.lock(glint,[0,.99,.51],[d*.418,.623,1.08],[d*1.096,.262,.898],[d*1.253,.491,.592],.23,.72)
    }
    s.lock(ink,[.16,1.14,.118],[.17,.763,1.208],[-.305,.404,1.236],[-.147,-.274,.999],.31,.691)
    return
  }
  if(id!==30&&id!==2){
    for(const d of sides){
      const long=len>2, outer=sideBang&&d===part
      const roots=id===19?'#422b24':ink
      const foreHeight=id===10?1.84:short?1.361:1.247
      if(!outer){
        s.lock(roots,[.15*part,foreHeight,.09],[d*.423,foreHeight+.128,.89],[d*.846,.73,1.029],[d*1.01,short?.33:-.081,.423],.322,.7)
        if(!short){
          s.lock(ink,[.154*part,1.217,.258],[d*.302,1.356,1.21],[d*1.131,.29,.895],[d*1.328,.358,.063],.241,.71)
          s.stroke(glint,[.153*part,1.267,.47],[d*.262,1.348,1.267],[d*.969,.541,1.217],[d*1.241,.367,.176],.041)
          s.lock(ink,[d*.622,.863,.561],[d*1.086,.429,.721],[d*.721,-.623,.656],[d*(long?1.277:1.015),long?-1.653:-.954,.687],.167,.74)
        }
      }
      if(outer)continue
      for(let i=0;i<4;i++){
        const angle=.178+i*.417
        const x=d*Math.sin(angle),z=-Math.cos(angle)
        const spread=wide?1.867:tousled?1.46:short?1.041:1.27
        const length=len*(1-.091*i)+(i%2)*.16
        const tip=[x*spread-.157*length,-length,z*(long?2.02:1.329)-.273*i]
        if(tousled&&!long)tip[1]+=.36+i*.137
        const tail=long?flow:s
        const color=i===1?shade:i===3&&[13,19,43].includes(id)?glint:ink
        const base=[x*.34,1.18,z*.281]
        const a=[x*(wide?2.032:short?.995:1.36),1.21,z*(wide?2.042:1.534)]
        const b=[x*(short?1.018:1.321)+.047*length,-length*.787,z*1.41-.481]
        tail.sweep(color,base,a,b,tip,[.121,.346,.421,.42,.41,.346,.251,.118,.002],wide?1.205:.859,[x,0,z])
        if(i%2===1)tail.lock(glint,base,[a[0]*1.21,a[1]+.122,a[2]*1.213],[b[0]*1.21,b[1],b[2]*1.158],tip,.061,.55,[x,0,z])
      }
      if(tousled){
        for(let i=0;i<3;i++){
          const tipX=wide?1.965:1.616, rise=id===10?.728:.169
          s.lock(i===1?glint:ink,[d*.291,.591,.087],[d*.751,.563,.427],[d*1.269,.4+i*.327,.458],[d*(tipX-.19*i),.461*i+rise,-.342],.244,.817)
        }
      }
      if(long&&!short){
        // Spiral locks around the cheek, then out beyond the shoulder. Keep
        // the near end under the fringe throughout the hair bone's motion.
        const loose=[3,4,6,13,16,35].includes(id)
        const reach=loose?1.778:1.287
        const tip=[d*reach-.462,-len*.758,-1.19]
        const base=[d*.672,.702,.327]
        const mid=[d*1.546,-.268,.437]
        const lower=[d*(loose?.811:1.123),-len*.694,.539]
        flow.sweep(ink,base,mid,lower,tip,[.061,.21,.227,.265,.209,.178,.119,.002],.617)
        flow.lock(glint,base,[d*1.668,-.361,.582],[lower[0],lower[1],.727],tip,.056)
        if(loose){
          const arch=[d*1.136,.134,-.176]
          flow.lock(ink,arch,[d*1.24,-.698,.043],[d*2.427,-.791,-.641],[d*2.111,-1.953,-.714],.168)
        }
      }
    }
  }
  if(sideBang){
    // Broad asymmetrical swept fringe. The other temple stays exposed.
    const length=id===31?.412:id===50?.71:id===53?1.641:1.284
    for(let i=0;i<5;i++){
      const z=.024+.146*i
      const tip=[-part*(1.824-i*.159),.682-i*.37*length,-.047+.218*i]
      const start=[part*.329,1.066,z*.6], mid=[-part*.538,1.839,z+1.048], end=[-part*1.077,.342,z+.293]
      s.sweep(i===1||id===51?glint:ink,start,mid,end,tip,[.145,.375,.333,.31,.208,.103,.002],.883)
      if(i===4)s.lock(glint,start,[-part*.519,1.874,1.998],[-part*1.213,.326,1.197],tip,.055)
    }
  }else if([1,10,21,22,39,44,46,52].includes(id)){
    for(let i=-2;i<=2;i++){
      const x=i*.277
      const end=id===10?[x*1.74,2.191-Math.abs(x),-.387]:[x*1.128-.51,1.637-x*x,-.743]
      const spikeColor=id===46&&i<=0?glint:ink
      s.lock(spikeColor,[x,.553,.869],[x-.182,1.173,1.24],[x-.303,1.478,.367],end,.236,1.033,[0,1,.42])
    }
    if(id!==10&&id!==46)s.lock(ink,[.36,1.137,.442],[.45,.97,1.224],[-.214,.661,1.065],[-.077,.31,.932],.139)
  }
  if([2,14,30,49].includes(id)){
    const boss=id===49?-.71:id===14?-.86:0
    const knot=id===30
    s.bead(ink,boss,1.066,-.476,.501,.457,.526)
    if(knot)s.bead(ink,0,1.337,-.779,.772,.541,.729)
    for(let i=-2;i<=2;i++){
      const x=i*.233
      const color=i===-1?glint:ink
      const tip=id===49?[x-2.743,-4.435+i*.452,-1.133+x]:id===14?[x-2.862,-.771+i*.537,-1.597]:knot?[x*1.7,1.094+i*.19,-1.383]:[x-1.636,1.356+i*.273,-1.317]
      const base=[boss+x*.48,1.085,-.432]
      const mid=[boss+x*.935-.1,knot?2.15:2.678,-1.396]
      const end=[tip[0]-.766,tip[1]+(id===49?1.893:.67),-1.968]
      if(id===49){
        const sample=t=>curve(base,mid,end,tip,t)
        flow.sweep(color,base,mid,sample(.432),sample(.663),[.144,.399,.486,.427,.394,.333,.218],.93)
        flow.sweep(i%2?'#cb69ea':'#9258e4',sample(.562),sample(.818),[tip[0]+.81,tip[1]+.127,tip[2]],tip,[.151,.29,.342,.26,.21,.119,.002],.96)
      }else flow.sweep(color,base,mid,end,tip,[.131,.367,.412,.377,.293,.167,.002],.971)
    }
  }
  if(id===25){
    for(const d of sides){
      s.bead(ink,d*.986,1.077,-.401,.692,.749,.571)
      for(let i=0;i<6;i++){
        const a=i*.536
        s.lock(i%2?ink:glint,[d*.693,.701,-.542],[d*1.182,1.332,.283],[d*(1.13+.933*Math.sin(a)),1.327+.664*Math.cos(a),-.229],[d*(.956+1.024*Math.sin(a)),1.167+1.038*Math.cos(a),-.682],.212,.923)
      }
    }
  }
  if(id===7||id===51||id===53){
    const count=id===7?7:id===51?10:17
    const tint=id===51?'#242039':ink
    const band=id===51?p.gold:'#c63a7d'
    for(const side of id===7?[-1]:sides){
      for(let j=0;j<(id===51?2:1);j++){
        const point=t=>[side*(.483+j*.361+.127*t+.437*Math.sin(t*.23)),-.467-t*.467,-.712-.951*Math.sin(t*.143)-t*.055-j*.286]
        for(let i=0;i<count;i++){
          const [x,y,z]=point(i)
          const radius=(id===7?.26:.304)-.086*i/count
          const part=flow.bead(i%2?tint:hue(tint,kohl,.18),0,0,0,radius,.449,radius*.951)
          part.position.set(x,y,z)
          part.rotation.z=i%2?-.57:.883
          flow.lock(tint,[x-.166,y+.26,z],[x-.291,y+.115,z+.179],[x+.116,y-.147,z+.353],[x+.217,y-.254,z],.147,.973)
        }
        const [x,y,z]=point(count-.45)
        rod(flow.root,band,[x,y+.175,z],[x,y-.123,z],.241,.207,10)
        flow.lock(tint,[x,y,z],[x+.04,y-.786,z],[x+.63*side,y-.632,z],[x+.617*side,y-1.22,z+.082],.244,.917)
      }
    }
  }
}

function accessories(s,p){
  const {hero:id,gold,gem,hair,ink}=p
  const {root}=s
  if([2,10,18,27,32,38,39].includes(id)){
    const whiskers=id===18||id===2, long=id===10||id===32
    const len=long?1.945:id===27?1.621:1.326
    if(id!==18){
      for(let i=-3;i<=3;i++){
        const x=i*(long||id===27?.168:.104)
        s.lock(i%2?hair:hue(hair,kohl,.287),[x,-.791,.668],[x*1.612,-1.081,.983],[x,-1.255,.806],[x*.841,-len+i*i*.042,.798],long?.273:.16,.961)
      }
    }
    for(const d of sides){
      if(id!==39&&id!==10)s.lock(hair,[0,-.663,.99],[d*.27,-.551,1.024],[d*.448,-.717,.877],[d*.694,id===2?-.586:-.936,.758],whiskers?.122:.094,.763)
      if(id!==39&&id!==2)s.sweep(hair,[d*.879,-.123,.281],[d*.956,-.867,.437],[d*.647,-1.025,.731],[d*(whiskers?.238:.017),whiskers?-.766:-1.21,.871],[.081,.19,.224,.247,.157,.036],.733)
    }
    if(id===10){
      s.bead(hair,0,-1.86,.812,.33,.438,.276)
      loft(root,gold,[[-2.236,.243,.245,0,.79],[-2.031,.243,.245,0,.79]])
      s.lock(hair,[0,-2.138,.797],[0,-2.38,.897],[.041,-2.524,.87],[0,-2.917,.893],.191)
    }
  }
  if(id===5){
    const cap=group(root,0,.488,0)
    cap.rotation.z=.184
    loft(cap,'#202039',[[.024,1.112,1.109],[.148,1.232,1.158]],20)
    loft(cap,'#303468',[[.121,1.207,1.141],[.224,1.423,1.302,-.178],[.421,1.457,1.332,-.201],[.78,1.181,1.112,-.21],[.993,.378,.429,-.259]],20)
    ball(cap,gold,.58,.474,1.124,.249,.267,.129)
    ball(cap,'#6d4831',.58,.474,1.208,.192,.217,.082)
    box(cap,'#ffe7a7',.58,.474,1.282,.184,.218,.052).rotation.z=.713
  }
  if(id===32||id===38){
    const hat=group(root,0,.589,0)
    hat.rotation.z=id===32?-.096:.219
    const mat=id===32?'#262033':'#1b2550',edge=id===32?gold:'#3de0ff'
    const radius=id===32?1.692:2.041
    loft(hat,mat,[[0,radius,radius],[.091,radius,radius],[.16,1.111,1.124],[.952,.912,.936],[1.013,.721,.755]],20)
    loft(hat,edge,[[-.047,radius*.995,radius*.995],[.016,radius,radius]],20)
    loft(hat,gold,[[.15,1.14,1.149],[.362,1.077,1.091]],18)
    if(id===32){
      const rim=[]
      for(let i=0;i<=14;i++){
        const k=i/7-1
        rim.push([1.947*k,1.178*(1-Math.abs(k)**1.3),1.331-.792*k*k])
      }
      s.skin(mat,[rim.map(([x,,z])=>[x,.561,z]),rim.map(([x,y,z])=>[x,y+.679,z])],false)
      tube(root,gold,rim.map(([x,y,z])=>[x,y+.679,z]),.054)
      s.stone(gold,0,1.214,1.362,.293,.424,.139)
      s.stone('#ff8021',0,1.213,1.439,.207,.328,.122)
    }
  }
  if(id===6){
    for(let i=0;i<3;i++){
      const a=i*.762
      const x=-1.49*Math.cos(a),y=1.375*Math.sin(a)
      s.stone(gold,x,y,-.832,.139,.467,.121)
    }
    tube(root,gold,Array.from({length:12},(_,i)=>[-1.47*Math.cos(i*.146),1.43*Math.sin(i*.146),-.82]),.076)
  }
  if(id===7||id===11){
    const pin=group(root,-.719,.514,id===11?1.184:.862)
    pin.rotation.z=id===7?.529:-.56
    pin.rotation.y=-.51
    const dye=id===7?'#f15793':gold
    box(pin,dye,0,0,0,.173,.658,.086)
    box(pin,dye,0,0,.011,.677,.179,.087)
  }
  if(id===16||id===49){
    for(let i=0;i<4;i++){
      const a=-.387+i*.704
      s.lock('#ffca4e',[-.937,.494,.528],[-1.126,.678,.708],[-.92-.622*Math.cos(a),.426+.624*Math.sin(a),.547],[-.953-.81*Math.cos(a),.439+.788*Math.sin(a),.38],.169,.653)
    }
    s.stone(gold,-1.037,.534,.64,.121,.191,.092)
  }
  if(id===11){
    hood(s,'#2a253e','#4e4660')
    for(const d of sides){
      const base=[d*.846,.483,-.234],tip=[d*2.281,-1.567,-.564]
      s.sweep('#9683a2',base,[d*1.627,.395,-.229],[d*2.34,-.826,-.133],tip,[.211,.388,.481,.439,.271,.002],.657)
      s.lock('#c887a3',[d*1.191,.197,-.239],[d*1.609,.151,.158],[d*2.117,-.783,.14],tip,.293)
    }
  }
  if([8,14,20,23].includes(id)){
    const colour=({8:'#d0b8a0',14:'#202032',20:'#c79a4f',23:'#433b39'})[id]
    const mask=[[-1.263,.521,.669,.391],[-1.011,.817,.902,.233],[-.621,.941,1.068,.126],[-.306,.964,1.08,.102]]
    const sheet=mask.map(([y,w,r,z],i)=>Array.from({length:17},(_,j)=>{
      const a=(j-8)*.202
      return [w*Math.sin(a),y-.27*(i/3)*Math.abs(Math.sin(a)),z+Math.cos(a)*r]
    }))
    s.skin(colour,sheet,false)
    tube(root,id===14?ink:gold,sheet[3],.038)
    for(const d of sides){
      if(id===20||id===23){
        s.stroke(gold,[0,-.321,1.213],[d*.471,-.765,1.264],[d*.818,-.817,.712],[d*.79,-1.081,.396],.069)
        s.stroke(ink,[d*.147,-.548,1.197],[d*.441,-.793,1.12],[d*.533,-.821,1.069],[d*.589,-.935,.913],.071)
      }
      if(id===8)tube(root,'#ecd1b8',sheet[2].map(([x,y,z])=>[x,y+d*.245*x,z+.027]),.069)
    }
    if(id===23){
      s.bead(gold,0,-.963,1.08,.447,.417,.277)
      tube(root,'#b4e22d',[[0,-.965,1.183],[0,-1.352,1.569],[.633,-1.826,1.798],[.91,-2.111,1.474]],.218)
    }
  }
  if([22,25,31].includes(id))goggles(s,.834,1.033,id===31?'#1a75cd':'#523558',id===31?.342:.437)
  if(id===49)goggles(s,-.156,1.012,null,.423,'#9a60ec')
  for(const d of sides){
    if([2,3,6,14,16,20,21,25,31,40,43,48,51,59,61].includes(id)){
      s.bead(gold,d*.995,-.538,.217,.082)
      if([2,14,21,25,31,48,51,59].includes(id)){
        const r=id===51?.22:id===14?.169:.103
        tube(root,gold,Array.from({length:13},(_,i)=>[d*(.993+r*Math.cos(i*tau/12)),-.49-r*1.42+r*1.464*Math.sin(i*tau/12),.215]),.03)
      }else{
        s.stone(gold,d*1.011,-.828,.276,.108,.289,.084)
        if([3,6,43].includes(id))s.stone(gem,d*1.011,-.828,.333,.078,.187,.056)
      }
    }
    if(id===9||id===35){
      const fins=id===9?1.69:2.176
      const rays=Array.from({length:4},(_,i)=>[d*(fins-.24*Math.sin(i*1.1)),-.204+(id===9?.313:.515)*(1.5-i),-.293])
      const base=rays.map(([,y])=>[d*.869,y*.442,.249])
      s.skin(id===9?'#d9a06d':'#ed95ac',[base,rays],false)
      for(const [i,tip] of rays.entries())s.lock(id===9?'#eec28f':'#d6f5ff',base[i],[d*1.249,-.168,.228],[tip[0]*.892,tip[1],0],tip,.058)
    }
    if(id===21)ear(s,d,1.53,1.56,'#293e71','#d78087')
    if([2,4,29,35,61].includes(id)){
      const band=id===4?'#3c2653':gold, start=id===2?.406:id===61?.701:id===4?1.198:.449
      s.sweep(band,[0,start,1.064],[d*.46,start+.168,1.041],[d*1.087,start+.241,.994],[d*1.134,.401,-.44],[.111,.137,.154,.162,.152,.123],.723)
      s.stone(gold,d*.552,start+.15,1.059,.168,.197,.074)
    }
    if(id===29||id===35||id===56){
      const rise=id===56?2.122:1.873
      const width=id===56?2.142:1.952
      s.sweep(gold,[d*.74,.427,.414],[d*1.427,.981,.084],[d*width,.656,-.336],[d*(id===29?1.448:width),rise,-.659],[.101,.266,.27,.214,.139,.062,.001],.887)
      s.lock(gold,[d*.71,.584,.482],[d*1.304,1.047,.663],[d*.803,1.176,.489],[d*.571,rise,.094],.173)
      if(id===56)s.lock(gold,[d*1.12,.835,.221],[d*.773,1.688,.05],[d*.028,1.015,.274],[d*.264,2.16,-.259],.131)
    }
  }
  if([2,29,35].includes(id)){
    s.stone(gold,0,.631,1.124,.318,.418,.126)
    s.stone(id===35?'#126bdb':id===29?'#eb174d':glint,0,.659,1.22,.169,.242,.082)
  }
}

export function sculptHead(r,p) {
  const root=group(r.head)
  root.scale.setScalar(size[p.hero]??.156)
  const s=atelier(root)
  if(p.hero===36){
    const rider=group(r.back,0,.831,-.02)
    rider.scale.setScalar(.128)
    riderHead(atelier(rider))
  }
  if(armoredHead(s,p)||animalHead(s,p))return
  humanFace(s,p)
  const trailing=group(r.hair??r.head)
  trailing.scale.copy(root.scale)
  const cropped=[5,32,38].includes(p.hero)
  if(cropped){
    const cap=group(root,0,-.15,-.043)
    cap.scale.set(1,.792,1)
    hair(atelier(cap),atelier(trailing),p)
  }else hair(s,atelier(trailing),p)
  accessories(s,p)
}
