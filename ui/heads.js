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
  const jaw=broad?1.098:round?1.015:[25,40,51,59].includes(id)?1.027:female?.924:1.05
  const youthful=[4,5,7,12,25,31,49,53].includes(id)
  const angular=[1,9,15,24,37,43,46,56,59].includes(id)
  const chin=round?-1.034:youthful?-1.105:female?-1.17:-1.245
  const rows=[[chin,.14,.22,.395],[chin+.063,(broad?.386:.305)*jaw,.414,.29],
    [(chin-.85)*.5,(angular&&!broad?.408:broad?.513:.487)*jaw,.55,.212],[-.85,.636*jaw,.626,.146],
    [-.65,.79*jaw,.762,.083],[-.44,.896,.877,.018],[-.24,.922,.902,0],
    [.05,.932,.889,0],[.245,.965,.919,-.021],[.56,.951,.891,-.031],[.85,.847,.745,-.045],
    [1.09,.61,.53,-.068],[1.213,.328,.304,-.071],[1.25,.04,.035,-.071]]
  const exponent=broad?.739:angular?.772:youthful?.901:.835
  const curvePoint=v=>Math.sign(v)*Math.abs(v)**exponent
  const depth=(x,[,rx,rz,cz])=>cz+rz*Math.max(.001,1-(Math.abs(x)/rx)**(2/exponent))**(exponent/2)
  function surface(x,y,off=.025) {
    const j=Math.max(1,rows.findIndex(r=>r[0]>=y))
    const low=rows[j-1],high=rows[j]
    const t=THREE.MathUtils.clamp((y-low[0])/(high[0]-low[0]),0,1)
    return [x,y,depth(x,low)*(1-t)+depth(x,high)*t+off]
  }
  s.skin(tone,rows.map(([y,rx,rz,cz])=>Array.from({length:36},(_,i)=>{
    const a=i*tau/36
    return [rx*curvePoint(Math.sin(a)),y,cz+rz*curvePoint(Math.cos(a))]
  })))
  const nose=round?.78:broad?1.24:youthful?.86:angular?1.06:.96
  const tip=round?-.396:youthful?-.421:-.467
  // Smooth bridge, projected tip, and two separately rounded alar wings.
  const bridge=[[tip-.127,.105,0],[tip-.084,.158,.071],[tip-.042,.154,.14],
    [tip,.144,.167],[tip+.065,.116,.137],[-.235,.108,.067],[-.079,.142,.026],[.117,.18,0]]
  s.skin(tone,bridge.map(([y,r,z],j)=>Array.from({length:13},(_,i)=>{
    const t=i/6-1
    const wing=j>0&&j<4?.055*Math.exp(-((Math.abs(t)-.69)**2)/.043):0
    return surface(t*r*nose,y+(j<4?.033*t*t:0),nose*(z*(1-t*t)**3+wing)-.008)
  })),false)
  for(const d of sides){
    const nostril=hue(tone,'#4d1927',.68)
    s.stroke(nostril,surface(d*.032*nose,tip-.076,.074*nose),
      surface(d*.05*nose,tip-.052,.112*nose),surface(d*.097*nose,tip-.049,.071*nose),
      surface(d*.12*nose,tip-.053,.043*nose),broad?.017:.012)
  }
  if(id===10||id===11||id===22||id===39||id===50){
    s.bead(id===11?'#714057':hue(tone,'#d14f62',.35),0,-.438,1.011,id===11?.1:.149,.081,.073)
  }
  const smiling=[2,4,22,25,31,49,53].includes(id)
  const laughing=[2,22,49,50,53].includes(id)
  const lipstick=({6:'#742244',11:'#463044',13:'#851a2d',35:'#b3164d',43:'#a20b26',53:'#780941',56:'#60112c',61:'#592134'})[id]
  const lip=lipstick??(female?hue('#b01f38',tone,.22):hue(kohl,tone,.17))
  const mouth=round?-.632:youthful?-.682:-.724
  if (id===50)grin(s,.69,-.717,1.03,.36,.54,'#e8d4ad',true)
  else {
    const bold=[6,13,35,43,53,56,61].includes(id)
    const w=id===2?.441:id===10?.47:laughing?.329:broad?.298:smiling?.255:.234
    const fullness=bold?.081:female?.06:.036
    const curl=laughing?.098:smiling?.044:id===11?-.069:angular?-.039:-.018
    const slant=({2:.016,12:-.019,21:.025,31:.054,38:.042,48:.024,53:-.041,59:-.027})[id]??0
    function band(color,lower,upper,z){
      s.skin(color,[lower,upper].map(edge=>Array.from({length:17},(_,i)=>{
        const t=i/8-1, taper=1-.998*t*t
        const y=mouth+curl*t*t+slant*t
        return surface(t*w,y+edge(t)*taper,z*(.53+.47*taper))
      })),false)
    }
    const opening=laughing?.076:.011
    band(lip,()=>.002,t=>opening+fullness*(.71+.44*Math.sin(Math.abs(t)*6)),.042)
    band(hue(lip,tone,female?.21:.57),()=>-opening-fullness,()=>.008,.046)
    band('#381628',()=>-opening,()=>opening,.055)
    if(laughing)band(white,()=>-.024,()=>.059,.066)
    if(female&&id!==11){
      const y=mouth-opening-fullness*.46
      s.stroke(hue(lip,white,.54),surface(-.09,y,.063),surface(-.066,y-.01,.073),
        surface(.016,y-.008,.072),surface(.053,y,.063),.009)
    }
  }

  for(const d of sides){
    if([10,22,39].includes(id))ear(s,d,id===22?2.00:1.86,id===22?.37:.753,tone,id===22?'#eb889d':'#713d61')
    else if(id!==11)s.bead(tone,d*.919,-.309,.013,.139,.234,.128)
    const eyeStart=s.root.children.length
    const bright=(id===46&&d===1)||(id===32&&d===-1)||id===50||id===11
    const iris=bright&&id!==50&&id!==11?'#ff8205':irisByHero[id]??gem
    const dark=hue(kohl,hair,.06)
    const fierce=[1,8,9,10,12,18,27,30,37,44,46,48,52,54,59].includes(id)
    const h=round?.197:id===53?.178:youthful?.158:fierce?.102:angular?.11:female?.133:.115
    const width=round?.316:female?.284:broad?.25:.271
    const x0=round?.429:.407
    const tilt=id===7?-.033:id===11?.126:fierce?.064:round||youthful?.019:angular?.059:.037
    const point=(t,y,off)=>surface(d*(x0+width*t),-.196+tilt*t+h*y,off)
    // Each eyelid, iris, lash and highlight follows the convex cheek surface.
    function lid(color,height,off){
      const eyeRows=[-1,0,1].map(k=>Array.from({length:11},(_,i)=>{
        const t=i/5-1
        return point(t,k*height*(k<0?.79:1)*(1-.999*t*t),off+.014*(1-k*k))
      }))
      s.skin(color,d<0?eyeRows.reverse():eyeRows,false)
    }
    const smoky=[3,6,11,13,15,29,35,43,49,53,56].includes(id)
    const shadow=bright?'#441837':hue(tone,id===53?'#771151':smoky?'#4e123b':kohl,smoky?.67:.35)
    if(id===53||id===49||id===6){
      lid(id===53?'#ad357d':id===6?'#83426e':'#8844cc',1.68,.016)
      s.stroke(kohl,point(.728,-.347,.062),point(1.004,-.364,.062),
        point(1.048,-.442,.068),point(1.157,-.636,.06),.022)
    }
    lid(shadow,smoky?1.46:1.24,.025)
    lid(bright?iris:white,1,.048)
    function irisPatch(c,r,k,off){
      s.skin(c,[.025,1].map(scale=>Array.from({length:12},(_,i)=>{
        const a=-tau*i*d/12,x=x0-.022+Math.cos(a)*r*scale
        const t=(x-x0)/width
        const y=-.196+tilt*t+h*THREE.MathUtils.clamp(.085+Math.sin(a)*k*scale,-.77*(1-t*t),.98*(1-t*t))
        return surface(x*d,y,off)
      })))
    }
    irisPatch(dark,h*.933,1.02,.07)
    irisPatch(iris,h*.789,.836,.081)
    if(bright&&id!==11)irisPatch('#ffec98',h*.506,.641,.091)
    else irisPatch(kohl,h*.453,.613,.091)
    s.bead(hue(iris,white,.47),...surface(d*(x0-.022)+.038,-.196-.46*h,.102),.021,.014,.009)
    s.bead(white,...surface(d*(x0-.022)-.044,-.132,.102),.031,.035,.014)
    s.stroke(kohl,point(-1,0,.065),point(-.45,1.375,.104),point(.49,1.36,.12),point(female?1.30:1.05,.204,.048),female?.046:.032)
    s.stroke(shadow,point(-.98,0,.052),point(-.41,-1.1,.061),point(.65,-1.025,.072),point(1,0,.049),.016)
    if(female)s.stroke(kohl,point(.53,.87,.082),point(.84,.9,.079),point(1.074,.638,.081),point(1.24,.75,.061),.026)
    for(let i=eyeStart;i<s.root.children.length;i++)s.root.children[i].userData.eyelid=true
    const raised=[2,12,21,25,31,38,48,53,59].includes(id)&&d===1
    const brow=id===7?.219:smiling?.132:round?.022:fierce?-.026:female?.074:.016
    const browColor=hue(hair,kohl,[19,25,40,42].includes(id)?.94:.66)
    const arch=raised?.325:fierce?.149:smiling?.248:.196
    const thick=broad?.095:female?.052:.077
    s.sweep(browColor,surface(d*.119,brow,.045),surface(d*.336,arch*.65,.066),
      surface(d*.532,arch+.072,.074),surface(d*.804,raised?.131:smiling?.071:.086,.033),
      [thick*.49,thick,thick*.98,thick*.72,thick*.4,.002],.49)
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
  if([1,8,18,27,32,37,40,46,52].includes(id)){
    const crease=hue(p.skin,'#491f24',.298)
    for(const d of sides){
      s.stroke(crease,at(d*.49,-.366),at(d*.611,-.317),at(d*.7,-.326),at(d*.779,-.251),.017)
      if([8,32,37,46].includes(id)){
        s.stroke(crease,at(d*.138,-.555),at(d*.262,-.549),at(d*.349,-.684),at(d*.358,-.863),.016)
        s.stroke(crease,at(d*.036,.079),at(d*.119,.12),at(d*.067,.234),at(d*.12,.352),.012)
      }
    }
  }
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
      const start=[x*.24,.958,z*.126]
      const curl=t=>curve(start,[x*.44,1.563,z*.381],[x*1.172,1.88,z*.72],end,t)
      if(i%3===1)rod(s.root,p.gold,curl(.62),curl(.704),.147,.148,9)
      s.stroke('#bcb6b4',start,[x*.44,1.614,z*.491],[x*1.172,1.956,z*.72],end,.021)
    }
    return
  }
  if(id===61){
    s.bead(shade,0,.39,-.873,1.113,1.309,.861)
    for(const d of sides)for(let i=0;i<6;i++){
      s.sweep(i%2?ink:shade,[d*.08,1.17-i*.08,.71+i*.064],
        [d*.44,1.57-i*.096,.713+i*.124],[d*1.17,1.2-i*.147,.38+i*.107],
        [d*1.13,.179-i*.087,-.512],[.057,.129,.16,.151,.136,.115,.021],.83)
    }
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
  if(id===37||id===40){
    for(const d of sides){
      s.sweep(ink,[0,.607,.859],[d*.341,.903,1.149],[d*.944,.632,.758],
        [d*.951,.137,.179],[.081,.139,.158,.18,.178,.132,.059],.897)
    }
    for(const d of sides)for(let i=0;i<6;i++){
      const t=i/5
      const a=[d*(.013+.858*t),.628-.219*t,.722-.433*t*t]
      const b=[d*(.624+.793*t),1.771-1.015*t,1.038-.134*t]
      const c=[d*(1.063+.542*t),1.415-1.188*t,-.726]
      const tip=[d*(1.137+.281*t),-.256-t*1.814,-1.292]
      const h=id===37?.182:.238
      s.sweep(i%3===1?shade:ink,a,b,c,tip,[h*.339,h*.975,h,h,h*.847,h*.691,.094,.052,.002],1.08,[d*.64,.6,.288])
      s.stroke(glint,a,[b[0]+d*h,b[1]+h,b[2]+.09],[c[0]+d*h,c[1]+h,c[2]],tip,.036)
      if(id===40&&i===4){
        for(let j=0;j<3;j++){
          const t=.226+j*.068
          rod(s.root,p.gold,curve(a,b,c,tip,t),curve(a,b,c,tip,t+.033),.263,.269,9)
        }
      }
    }
  }
  const feathered=[3,4,5,6,13,15,16,19,20,22,24,29,35,54,56].includes(id)
  if(feathered){
    // The leading edge follows the brow while the outer layer turns away
    // from the face. A few narrower locks carry the highlight past the curl.
    if(id===19){
      for(const d of sides){
        s.sweep('#553023',[0,.598,.869],[d*.44,.964,1.074],[d*1.038,.838,.587],[d*1.03,.102,.254],
          [.124,.204,.224,.199,.131,.028],.866)
      }
    }
    const wave=[4,5,13,15,19,22,24].includes(id)
    const sweptBack=[15,19].includes(id)
    const split=({3:.31,4:-.226,5:.54,15:.23,16:-.207,19:.366,20:.279,24:.348,54:-.13})[id]??.022
    for(const d of sides){
      const flare=id===15?2.051:id===24?1.49:wave?1.89:1.422
      const lift=id===15?.179:id===19?.547:id===5?-.417:.084
      for(let i=0;i<5;i++){
        const low=i*.108
        const start=[split-d*.019*i,1.133-low*.73,.471+low*.83]
        const mid=[d*.475+split,1.76+lift-low,1.105+.092*Math.sin(i)]
        const bend=[d*(.865+.071*Math.sin(i)),.718+lift-low*1.46,1.073+i*.043]
        const end=[d*(flare-.087*i+.124*Math.sin(i*2)),.517+lift-low*1.79+(wave?.232:0),.141+i*.064]
        if(i===4){
          end[0]=d*(sweptBack?1.453:.853)
          end[1]=sweptBack?.184:-.449
          end[2]=sweptBack?.214:.678
        }
        if(id===15){
          end[1]+=.726-i*.097
          end[0]*=.922
          bend[1]-=.364
        }
        if(id===19){
          mid[0]+=.215*d
          end[0]*=1.158
          end[1]+=.251*Math.cos(2*i)
        }
        const width=i===4?.081:.199
        s.sweep(i===3?shade:ink,start,mid,bend,end,[.069,width*.85,width,width,width*.88,width*.689,.066,.032,.002],.878)
        if(i%2===0){
          s.stroke(glint,start,[mid[0],mid[1]+.091,mid[2]+width],[bend[0],bend[1],bend[2]+width*1.214],end,.021)
        }
      }
      if(wave){
        for(let i=0;i<3;i++){
          const x=1.09+i*.127
          const tip=[d*(2.107-i*.327),.438-i*.474,-.375+i*.321]
          const base=[d*.73,.796,.593],a=[d*x,.577,.897],b=[d*1.211,-.683-i*.47,.468]
          const tail=len>2?flow:s
          tail.lock(i===1?shade:ink,base,a,b,tip,.163,.926)
          tail.stroke(glint,base,[a[0],a[1],a[2]+.263],[b[0],b[1],b[2]+.17],tip,.031)
        }
      }
    }
  }
  if([24,51,59].includes(id)){
    const right=id===24?1:-1
    for(let i=0;i<4;i++){
      const a=[-right*.274,1.216,.493]
      const b=[right*.842,1.756,1.46+i*.031]
      const c=[right*(.187+i*.197),.027-i*.083,1.284]
      const tip=[right*(.863+i*.253),id===24?.021-i*.194:-.927+i*.23,.849-i*.082]
      s.sweep(i===3?shade:ink,a,b,c,tip,[.087,.218,.237,.211,.179,.126,.074,.045,.002],.774)
      s.stroke(glint,a,[b[0],b[1]+.156,b[2]+.227],[c[0],c[1],c[2]+.187],tip,.028)
    }
  }
  if(id!==30&&id!==2){
    for(const d of sides){
      const long=len>2, outer=sideBang&&d===part
      const roots=id===19?'#422b24':ink
      const foreHeight=id===10?1.84:short?1.361:1.247
      if(!outer){
        if(id!==37&&id!==40)s.lock(roots,[.15*part,foreHeight,.09],[d*.423,foreHeight+.128,.89],[d*.846,.73,1.029],[d*1.01,short?.33:-.081,.423],.322,.7)
        if(!short&&!feathered){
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
        for(let j=0;j<3;j++){
          const start=[d*(.782+j*.103),.896-j*.176,.617-j*.154]
          const a=[d*(1.317+.196*j),.054-j*.348,.846-j*.114]
          const b=[d*(.784+j*.298),-len*(.671-.053*j),.459-j*.232]
          const end=[d*(reach+j*.372)-.37,-len*(.812-.141*j),-.776+j*.152]
          flow.sweep(j===1?shade:ink,start,a,b,end,[.049,.137,.139,.118,.097,.082,.052,.027,.002],.828)
          flow.stroke(glint,start,[a[0],a[1],a[2]+.192],[b[0],b[1],b[2]+.113],end,.024)
        }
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
    const length=id===31?.412:id===50?.71:id===53?1.641:1.284
    for(let i=0;i<4;i++){
      s.sweep(i===2?glint:ink,[part*.92,.19+i*.153,.323],[part*.807,.681+i*.132,.762],
        [part*.41,1.632,.86],[-part*.713,1.34+i*.107,.264],[.027,.082,.108,.151,.166,.128,.022],.708)
    }
    for(let i=0;i<5;i++){
      const tip=[-part*(1.909-i*.231),1.193-.29*i-length*.512,.116+.198*i]
      const start=[part*.303,1.033,.653]
      const a=[-part*.229,2.016,1.414+i*.092],b=[-part*1.177,.956-i*.216,1.012+i*.105]
      s.lock(i===2?shade:ink,start,a,b,tip,.136,.914)
      s.stroke(glint,start,[a[0],a[1]+.115,a[2]+.13],[b[0],b[1],b[2]+.148],tip,.022)
    }
    // Broad asymmetrical swept fringe. The other temple stays exposed.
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
  if([2,18,27,30,53].includes(id)){
    for(const d of sides){
      for(let i=0;i<5;i++){
        const y=i*.13
        const a=[d*(.388+i*.138),.653-i*.119,(id===53?.718:.781)-.073*i]
        const b=[d*(.739+i*.116),1.36-y,.684]
        const c=[d*(.963+i*.079),1.148-y,-.47]
        const tip=[d*(1.134-i*.118),.67-y,-1.093]
        if(id===2||id===30||id===53){
          c[0]*=.55
          tip[0]*=.254
          tip[1]+=id===53?.076:1.056
        }
        const color=id===53?hue(ink,kohl,.44):i%2===0?ink:shade
        s.sweep(color,a,b,c,tip,[.028,.098,.142,.164,.152,.146,.128,.074,.002],.871,[d,.15,.36])
        s.stroke(id===53?ink:glint,a,[b[0]+d*.156,b[1]+.053,b[2]+.088],
          [c[0]+d*.177,c[1]+.066,c[2]],tip,.022)
      }
    }
  }
  if([1,7,18,21,22,25,27,31,44,46,49,52,53].includes(id)){
    // Offset the forelock across the hairline, varying the direction and
    // projection of the tips for smooth, windblown and closely cropped cuts.
    const lift=id===22?.416:id===7?-.172:id===27?.263:id===52?.211:.092
    const direction=[1,18,27,46].includes(id)?1:-1
    const cropped=[7,30,44,52].includes(id)
    for(let i=0;i<6;i++){
      const x=direction*(i*.123-.462)
      const dy=i*.057
      const tip=[direction*(cropped?.512:1.175)+x*.41,.567+lift+dy+.118*Math.sin(i*2.4),-.251+dy]
      if([18,27,46].includes(id)){
        tip[0]*=id===27?.79:.639
        tip[1]+=.192
        tip[2]-=.732
      }
      if(cropped&&i<3){
        tip[0]=direction*(.71-i*.228)
        tip[1]=id===7?.063+i*.092:.356+i*.09
        tip[2]=1.052
      }
      const a=[x,.549+dy*.79,.873-.091*dy]
      const b=[x-direction*.092,1.161+lift+dy,1.181-dy]
      const c=[direction*.589,1.288+lift+dy,.734-dy]
      const tint=id===46&&i<3?glint:i===4?shade:ink
      s.sweep(tint,a,b,c,tip,[.051,.136,.163,.17,.149,.132,.095,.063,.026,.002],.846)
      s.stroke(hue(tint,'#fff3ce',.048),a,[b[0],b[1]+.081,b[2]+.14],[c[0],c[1]+.172,c[2]+.11],tip,.022)
    }
  }
  if(id===7||id===51||id===53)braids(flow,p,ink)
}

// Three phase-shifted paths trace a figure eight in cross section. Each
// strand alternates over and under the others on consecutive crossings.
function braids(flow,p,ink){
  const child=p.hero===7, royal=p.hero===51
  const tint=royal?'#242039':ink
  const colors=[tint,hue(tint,'#060929',.38),hue(tint,royal?'#484580':'#37c9ff',.17)]
  const turns=child?2:royal?3:5
  const length=child?3.36:royal?4.49:7.51
  for(const d of child?[-1]:sides)for(let j=0;j<(royal?2:1);j++){
    const center=t=>[
      d*(.624+j*.382+(royal?.85:child?.71:1.74)*Math.sin(t*1.94)+.18*Math.sin(t*6.1))-.39*t*t,
      -.401-length*t,
      -.803-.86*Math.sin(t*2.91)-j*.35-.26*t+d*.344*t
    ]
    const radius=t=>(royal?.725:child?.844:1)*(1.09-.449*t)
    for(let k=0;k<3;k++){
      const layers=turns*18
      const rings=Array.from({length:layers+1},(_,i)=>{
        const t=i/layers,phase=tau*(turns*t+k/3)
        const [x,y,z]=center(t),r=radius(t)
        return Array.from({length:6},(_,m)=>{
          const a=m*tau/6
          return [x+r*(d*.221*Math.sin(phase)+.163*Math.cos(a)),y,z+r*(.144*Math.sin(2*phase)+.169*Math.sin(a))]
        })
      })
      flow.skin(colors[k],rings)
    }
    const gold=royal?p.gold:'#d99552'
    for(const t of royal?[.972]:child?[.96]:[.082,.928,.979]){
      const [x,y,z]=center(t),r=radius(t)
      const band=royal?gold:'#91215d'
      loft(flow.root,band,[[y-.172,r*.369,r*.349,x,z],[y+.164,r*.394,r*.363,x,z]],10)
      for(const h of [-.159,.154])rod(flow.root,gold,[x,y+h-.025,z],[x,y+h+.025,z],r*.408,r*.408,10)
      flow.stone('#ff77a5',x,y,z+r*.371,.079,.122,.052)
    }
    const [x,y,z]=center(.978)
    for(let k=-1;k<=1;k++){
      flow.lock(colors[k+1],[x,y,z],[x+d*k*.255,y-.457,z+.173*k],
        [x+d*(.287+.274*k),y-.737,z-.133],[x+d*(.7+.191*k),y-1.23+k*.25,z+.27*k],.158,.926)
    }
  }
}

function accessories(s,p){
  const {hero:id,gold,gem,hair,ink}=p
  const {root}=s
  if([2,10,18,27,32,38,39].includes(id)){
    const whiskers=id===18||id===2, long=id===10||id===32
    const len=long?1.945:id===27?1.621:1.326
    const grey=id===32?'#afa5a5':id===18?'#716363':hue(hair,'#dbc6ae',.051)
    if(id!==18){
      const width=id===27||long?.63:.428
      s.bead(hair,0,-1.041,.712,width,.263,.207)
      if(id===27||id===32)s.bead(hair,0,-1.204,.693,.636,.356,.286)
      for(let i=-6;i<=6;i++){
        const x=i*width/6,t=i/6
        const wave=Math.sin(i*2.13)
        const a=[x,-.869-.052*wave,.792-.153*t*t]
        const b=[x*1.074+.083*wave,-1.057,1.063-.164*t*t]
        const c=[x*.868+wave*.087,-len+.069,.967-.079*t*t]
        const tip=[x*.721+.061*wave,-len-.061+.286*t*t+.079*wave,.722-.123*t*t]
        s.lock(i%3?hair:hue(hair,kohl,.36),a,b,c,tip,long?.132:.086,.885)
        s.stroke(grey,a,[b[0],b[1],b[2]+.109],[c[0],c[1],c[2]+.093],tip,.015)
      }
      for(let i=-2;i<=2;i++){
        const x=i*(long||id===27?.168:.104)
        s.lock(i%2?hair:hue(hair,kohl,.287),[x,-.791,.668],[x*1.612,-1.081,.983],[x,-1.255,.806],[x*.841,-len+i*i*.042,.798],long?.273:.16,.961)
      }
    }
    for(const d of sides){
      if(id!==39&&id!==10){
        const curl=id===2?-.467:id===18?-1.056:-.829
        for(let i=0;i<3;i++){
          const y=.027*i
          const a=[d*.013,-.614-y,.974],b=[d*.21,-.508-y,1.022]
          const c=[d*.509,-.735-y,.941],tip=[d*(.777-i*.08),curl-y*2,.733]
          s.lock(i===1?hair:hue(hair,kohl,.21),a,b,c,tip,whiskers?.074:.059,.774)
          s.stroke(grey,a,[b[0],b[1],b[2]+.083],[c[0],c[1],c[2]+.047],tip,.012)
        }
      }
      if(id===18||id===27||id===32){
        for(let j=0;j<4;j++){
          const a=[d*.887,-.255-j*.127,.358+j*.042]
          const b=[d*.902,-.601-j*.124,.543]
          const c=[d*.615,-.829-j*.154,.745]
          const tip=[d*(id===18?.488:.291),id===18?-.711-j*.092:-1.462+j*.049,.822]
          s.lock(j%2?hair:hue(hair,kohl,.257),a,b,c,tip,.137,.821)
          s.stroke(grey,a,[b[0],b[1],b[2]+.183],[c[0],c[1],c[2]+.125],tip,.021)
        }
      }
      if(id!==39&&id!==2)s.sweep(hair,[d*.879,-.123,.281],[d*.956,-.867,.437],[d*.647,-1.025,.731],[d*(whiskers?.238:.017),whiskers?-.766:-1.21,.871],[.081,.19,.224,.247,.157,.036],.733)
    }
    if(id===10){
      s.bead(hair,0,-1.86,.812,.33,.438,.276)
      loft(root,gold,[[-2.236,.243,.245,0,.79],[-2.031,.243,.245,0,.79]])
      s.lock(hair,[0,-2.138,.797],[0,-2.38,.897],[.041,-2.524,.87],[0,-2.917,.893],.191)
    }
  }
  if(id===13){
    for(const d of sides)for(let i=0;i<3;i++){
      const base=[d*(.457+i*.197),1.044-i*.277,.486]
      const tip=[d*(1.493+i*.281),1.811-i*.691,-.337]
      s.lock('#68172e',base,[d*1.34,1.488-i*.316,.611],
        [d*1.479,.944-i*.492,.183],tip,.164,.712)
      s.stroke('#ef4043',base,[d*1.366,1.622-i*.316,.669],
        [d*1.542,.984-i*.492,.263],tip,.031)
    }
  }
  if(id===16||id===49||id===6){
    const x=id===49?-1.05:-1.104,y=id===49?.444:.853
    const pins=id===49?5:3
    for(let i=0;i<pins;i++){
      const a=id===49?i*tau/5:1.267+i*.653
      const dx=Math.cos(a)*(id===49?.286:.616),dy=Math.sin(a)*(id===49?.286:.616)
      s.lock(gold,[x,y,.672],[x+dx*.332,y+dy*.332,.838],
        [x+dx*.706,y+dy*.706,.791],[x+dx,y+dy,.612],id===49?.074:.126)
    }
    s.stone(id===6?'#9e5ab8':'#fff096',x,y,.784,.108,.161,.093)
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
      const pipe=[[0,-.965,1.183],[0,-1.352,1.569],[.633,-1.826,1.798],[.91,-2.111,1.474],[.977,-2.24,.931]]
      tube(root,'#b4e22d',pipe,.218)
      rod(root,ink,[.929,-2.153,1.348],[1.031,-2.281,.736],.287,.313,10)
      for(const t of [.08,.75]){
        const ring=k=>[.929+.102*k,-2.153-.128*k,1.348-.612*k]
        rod(root,gold,ring(t),ring(t+.153),.333,.333,10)
      }
    }
  }
  if([22,25,31].includes(id))goggles(s,.834,id===22?1.368:1.169,id===31?'#1a75cd':'#523558',id===31?.342:.437)
  if(id===49)goggles(s,-.156,1.012,null,.423,'#9a60ec')
  for(const d of sides){
    if([2,3,6,14,15,16,20,21,25,31,40,43,48,51,59,61].includes(id)){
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
      const raised=id===61||id===4
      const z=raised?1.298:1.064
      const a=[0,start,z],b=[d*.46,start+.168,z+.04],c=[d*1.218,start+.241,z],end=[d*1.116,.401,-.44]
      s.sweep(band,a,b,c,end,[.111,.137,.154,.162,.152,.123],.723)
      if(raised)s.stroke(id===4?gold:'#fff2b3',[0,start+.088,z+.066],[d*.507,start+.276,z+.127],[d*1.254,start+.305,z+.062],end,.028)
      s.stone(gold,d*.552,start+.15,z+.028,.168,.197,.074)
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
  const scale=size[p.hero]??(p.female?.136:.139)
  root.scale.setScalar(scale)
  const s=atelier(root)
  if(p.hero===36){
    const rider=group(r.back,0,.831,-.02)
    rider.scale.setScalar(.128)
    riderHead(atelier(rider))
  }
  if(armoredHead(s,p)||animalHead(s,p))return
  humanFace(s,p)
  const trailing=group(r.hair??r.head)
  trailing.scale.setScalar(Math.max(scale,.152))
  const cropped=[5,32,38].includes(p.hero)
  if(cropped){
    const cap=group(root,0,-.15,-.043)
    cap.scale.set(1,.792,1)
    hair(atelier(cap),atelier(trailing),p)
  }else hair(s,atelier(trailing),p)
  accessories(s,p)
}
