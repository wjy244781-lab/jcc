import * as THREE from 'three'
import { group, ball, loft } from './mini.js'

// Each row follows a row of the portrait atlas. Hair form, headpiece and facial
// details are independent so they remain recognizable from behind on the board.
const styles = [
  'tail pin', 'half jasmine', 'silk coronet sage', 'tail kasa',
  'knot band beard','silk dragon', 'tail quill','wild coal',
  'half poppy','fire band','tail wing','silk phoenix',
  'fish','wave shell','knot reef beard','wave tide',
  'silk fin','mane dragon sage','wild crown','half jasmine',
  'tail coronet goatee','wave empress','knot band beard','silk emperor mask',
  'bob cat','short band patch','wave witch mask','silk wisp spirit',
  'tail quill','mane demon spirit','silk fox','wild band',
  'tail frost','bear','silk glacier','wave frost',
  'wave deer','short leaf','half pin sage','half peony',
  'oak','silk moth','tail bolt','bob bolt',
  'wave halo','tail tempest','silk pin goatee','mane storm',
  'bob goggle','machine','silk pin glasses','wild brass lens',
  'wave diadem','dragon','silk night blind','bob jasmine',
  'silk star sage','silk diadem','short plume','wave star',
  'lion','half rabbit','mane yin','wave rainbow'
].map(row=>row.split(' '))

const tau=Math.PI*2
const sides=[-1,1]
const white='#fffaf5', kohl='#211328', vermilion='#b91c3d'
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
      const wide=unit(cross(axis,tangent)), front=cross(tangent,wide)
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
  return {skin,sweep,stroke,lock,bead,stone}
}

function face(root,s,p,kind,ornament,feature){
  const {female:f,heavy,id,gem,gold}=p
  const spectral=feature==='spirit'
  const porcelain=kind==='machine'
  const tone=spectral?'#a087d6':porcelain?'#ffe4bf':p.skin
  const brow=spectral?'#47326b':hue(p.hair,kohl,.55)
  const jaw=(heavy?1.15:f?.966:1)*(1+.026*(id%4-1.5))
  const rows=[[-1.22,.055,.06,.42],[-1.15,.31*jaw,.39,.24],[-.93,.59*jaw,.61,.11],
    [-.68,.77*jaw,.766,.052],[-.42,.89,.882,0],[-.21,.925,.896,0],
    [.08,.948,.87,0],[.34,.965,.9,-.02],[.65,.916,.833,-.04],[.93,.746,.706,-.055],
    [1.11,.489,.442,-.08],[1.21,.06,.05,-.08]]
  const exp=.78
  function depth(x,j){
    const [,rx,rz,cz]=rows[j]
    return cz+rz*Math.max(.001,1-(Math.abs(x)/rx)**(2/exp))**(exp/2)
  }
  function z(x,y){
    const j=Math.max(1,rows.findIndex(r=>r[0]>=y)),lo=rows[j-1][0]
    const t=Math.min(1,Math.max(0,(y-lo)/(rows[j][0]-lo)))
    return depth(x,j-1)*(1-t)+depth(x,j)*t
  }
  const pow=v=>Math.sign(v)*Math.abs(v)**exp
  s.skin(tone,rows.map(([y,rx,rz,cz])=>Array.from({length:20},(_,i)=>{
    const a=i*tau/20
    return [rx*pow(Math.sin(a)),y,cz+rz*pow(Math.cos(a))]
  })))
  // Nose bridge meets the brow and splits into a small modeled tip.
  s.skin(tone,[[ -.605,.051,.021],[-.526,.108,.123],[-.44,.087,.125],[-.16,.067,.053],[.12,.09,.003]]
    .map(([y,r,d])=>Array.from({length:9},(_,i)=>{
      const t=i/4-1
      return [t*r,y,z(t*r,y)+d*(1-Math.abs(t)**1.2)-.011]
    })),false)
  const lip=f?'#982542':hue(kohl,'#872e29',.45)
  if(f)s.bead('#e36470',0,-.792,z(0,-.792)+.012,.139,.032,.023)
  const smile=[1,6,8,13,19,36,39,41,48,55,61].includes(id)
  for(const d of sides){
    const mouth=[d*(f?.171:.186),smile?-.724:-.76,z(.17,-.76)+.013]
    s.stroke(lip,[0,-.756,z(0,-.756)+.026],[d*.052,-.748,.836],[d*.092,-.771,.834],mouth,f?.022:.016)
    const ear=[16,36].includes(id)
    s.bead(tone,d*.902,-.362,0,.14,.241,.123)
    if(ear)s.lock(tone,[d*.8,-.3,0],[d*.98,-.58,.08],[d*1.19,-.12,.11],[d*1.51,.1,.02],.19)
    if(f||id===5||id===44||id===29){
      s.bead(gold,d*1.073,-.536,.5,.077)
      s.stroke(gold,[d*1.073,-.536,.5],[d*1.114,-.706,.64],[d*1.138,-.933,.51],[d*1.131,-1.072,.501],.022)
      s.stone(gem,d*1.131,-1.072,.501,.072,.178,.077)
    }
    if(feature==='blind')continue
    if(feature==='patch'&&d===-1){
      s.bead(p.ink,-.44,-.187,.826,.282,.245,.097)
      s.stroke(p.ink,[-.88,-.4,.29],[-.47,-.22,.88],[.02,.16,1.06],[.9,.42,.51],.055)
      continue
    }
    const h=f?.158+.011*(id%3-1):heavy?.097:.114
    const x0=.41+.012*(id%4),w=f?.266:.244
    const yt=t=>-.196+(f?.021+.014*(id%3):.056)*t
    const surface=(x,y,offset=.051)=>[d*x,y,z(x,y)+offset]
    const iris=spectral?'#daafff':porcelain?'#ffaf31':hue(gem,kohl,.32)
    // Convex almond eyes with flared outer lashes, separate irises and catchlights.
    const eyeRows=[-1,0,1].map(level=>Array.from({length:9},(_,i)=>{
      const t=i/4-1,x=x0+w*t,y=yt(t)+h*(level<0?.77:1)*level*(1-t*t)
      return surface(x,y,.034+.021*(1-level*level))
    }))
    if(d<0)eyeRows.reverse()
    s.skin(spectral?'#f3dfff':'#fff7f3',eyeRows,false)
    const xc=x0-.035, yc=yt(-.09)
    const eyeColor=spectral?'#ffbfff':iris
    const irisPatch=(c,r,k,offset)=>s.skin(c,[.035,1].map(scale=>Array.from({length:10},(_,i)=>{
      const a=-tau*i*d/10,x=xc+Math.cos(a)*r*scale,y=yc+Math.sin(a)*k*scale
      return surface(x,y,offset)
    })))
    irisPatch(eyeColor,f?.13:.093,h*.908,.068)
    if(!spectral)irisPatch(kohl,h*.451,h*.693,.075)
    s.bead(white,d*xc-.041,yc+.052,z(xc,yc)+.094,.029,.033,.012)
    const eye=(t,v,off)=>surface(x0+w*t,yt(t)+h*v,off)
    s.stroke(kohl,eye(-1,.01,.063),eye(-.42,1.36,.098),eye(.53,1.27,.109),eye(1.21,.16,.046),f?.042:.034)
    s.stroke(hue(kohl,tone,.23),eye(.02,-.73,.07),eye(.58,-.95,.066),eye(.75,-.58,.052),eye(1.02,.05,.054),.013)
    if(f)s.stroke(kohl,eye(.53,.86,.08),eye(.83,.82,.089),eye(1.07,.61,.072),eye(1.23,.72,.062),.022)
    const stern=f?.105+.017*(id%3):.042
    s.stroke(brow,surface(.135,stern),surface(.305,f?.222:.142),surface(.595,.261),surface(.765,f?.12:.16),heavy?.074:f?.029:.052)
    if(feature==='glasses'||(feature==='lens'&&d===1)||feature==='mask'&&(d===1||id===26)){
      const lens=feature==='lens',ring=feature==='glasses'
      if(lens)s.bead(gem,.44,-.14,.916,.181,.181,.09)
      for(const side of sides){
        const point=(t,k)=>surface(x0+.309*t,-.16+k*side,.126)
        s.stroke(gold,point(-1,0),point(-.91,.319),point(.78,.36),point(1,0),ring?.022:.054)
      }
      if(!ring)s.stone(gold,d*.708,-.084,.806,.115,.336,.084)
    }
  }
  if(feature==='blind'){
    s.skin(p.dark,[-.435,.125].map(y=>Array.from({length:13},(_,i)=>{
      const x=(i-6)*.157
      return [x,y+.129*x*x,z(x,y)+.136]
    })),false)
    s.stone(gold,0,-.14,1.048,.144,.202,.027)
    s.stone(gem,0,-.14,1.08,.068,.117,.023)
  }
}

function hair(root,s,p,kind,ornament,feature){
  const {id,female:f,gold,gem}=p
  const shade=p.hair, light=hue(shade,'#c7c2f4',.068), deep=hue(shade,'#0e1125',.42)
  const odd=id%2 ? 1:-1, short=['short','bob','wild'].includes(kind)
  const tied=['tail','knot','half'].includes(kind)
  const main=d=>id===62?(d===1?white:'#252339'):shade
  const lightAt=d=>id===62?main(d):light
  // A hairline follows the temples and scoops down around the occiput.
  s.skin(deep,Array.from({length:8},(_,i)=>Array.from({length:20},(_,j)=>{
    const a=j*tau/20,c=Math.cos(a), lower=.94*c-.461
    const t=lower+(1.56-lower)*i/7
    return [1.106*Math.sin(a)*Math.cos(t),.12+1.283*Math.sin(t),1.159*c*Math.cos(t)-.07]
  })))
  const swing=odd*(.25+id%4*.12)
  for(const d of sides){
    const ink=main(d),gleam=lightAt(d)
    const asym=d*odd*.15
    // Split fringe. The two temple curls are swept clear of both pupils.
    s.lock(ink,[.07*odd,1.24,.03],[d*.31,1.42,.64],[d*.74,1.06,.99],[d*1.06,.04,.41],.359,.64)
    s.lock(ink,[.1*odd,1.23,.36],[d*.12,1.06,1.03],[d*.7,.68,1.12],[d*(.9-asym*.52),-.12,.57],.25,.61)
    s.stroke(gleam,[.08*odd,1.24,.42],[d*.2,1.13,1.19],[d*.71,.83,1.24],[d*.86,.27,.75],.041)
    const loose=kind==='wave'||kind==='silk'||kind==='mane'
    s.lock(ink,[d*.812,.77,.31],[d*1.16,.12,.51],[d*.78,-1.13,.72],[d*(loose?1.37:.92),loose?-1.87:-1.11,.71],.187,.81)
    if(f||loose)s.lock(gleam,[d*.887,.47,.48],[d*.987,-.02,.58],[d*.69,-.71,.83],[d*.84,-1.2,.72],.047)
    // Directional locks on the back of the head. Their tips fan from the nape.
    for(let i=0;i<4;i++){
      const angle=.18+i*.413
      const x=d*Math.sin(angle),z=-Math.cos(angle)
      const flame=kind==='fire'||kind==='wild'
      const len=flame?.57+i*.101:short||kind==='knot'?1.23:kind==='tail'?1.05:3.07+(id%4)*.29-i*.268
      const spread=flame?1.76:loose?1.34:1.13
      const col=(i===2&&id!==62)?deep:ink
      const flow=kind==='wave'||kind==='mane'?1.18:len>2?.62:.14
      const tip=[x*spread+swing*flow*1.14,-len+(i%2)*.16,z*1.65-.49-(i%2)*.27]
      s.sweep(col,[x*.28,1.21,z*.4],[x*1.56+.09*swing,1.06,z*1.52],[x*1.21-swing*flow,-len*.79,z*1.22-.34],tip,[.115,.308,.402,.416,.433,.338,.231,.105,0],.85,[x,0,z])
      if(i%2)s.lock(gleam,[x*.26,1.18,z*.39],[x*1.6,1.07,z*1.75],[x*1.46-swing*flow,-len*.71,z*1.57-.36],tip,.056,.53,[x,0,z])
    }
    if(kind==='fire'||kind==='wild'||kind==='mane'){
      for(let i=0;i<3;i++)s.lock(i===1?gleam:ink,[d*.2,.78,.1],[d*.72,.72,.51],[d*1.13,.4+.24*i,.37],[d*(1.52-.12*i),.56*i+.08,-.2],.202)
    }
  }
  if(kind==='wild'||kind==='bob'||kind==='short'||id%5===0){
    const count=kind==='bob'?4:2
    for(let i=0;i<count;i++){
      const t=odd*(i/count-.51)
      s.lock(i===1?light:shade,[t*.6,1.15,.4],[t+.16,1.14,1],[t,.55,1.16],[t-.16*odd,kind==='bob'?.108:-.09+.25*i,.922],kind==='bob'?.18:.136)
    }
  }else if(!['sage','blind'].includes(feature)){
    s.lock(main(odd),[0,1.14,.4],[.16*odd,.89,1.17],[-.11*odd,.63,1.08],[-.026*odd,.228,.984],.109)
  }
  if(tied){
    const bun=kind==='knot'||kind==='half'
    const cx=kind==='half'?-.44*odd:0
    ball(root,shade,cx,1.24,-.51,bun?.487:.33,bun?.48:.33,.423)
    loft(root,gold,[[1.113,.427,.405,cx,-.48],[1.221,.476,.426,cx,-.48]],10)
    s.stone(gem,cx,1.366,-.087,.154,.231,.181)
    s.stroke(gold,[cx-.8,1.41,-.523],[cx-.38,1.54,-.518],[cx+.45,1.39,-.45],[cx+.88,1.27,-.462],.048)
    if(kind==='tail'){
      for(let i=-1;i<=1;i++){
        const x=i*.21
        s.lock(i?shade:light,[0,1.26,-.53],[x+.75*swing,2.03,-1.86],[x+swing,-.65,-1.72],[x+swing*2,-2.08+i*.37,-1.98+i*.23],.356,.87)
      }
    }
  }
  if(['wave','silk','half'].includes(kind)){
    for(const d of sides){
      s.sweep(main(d),[d*.786,.54,.12],[d*1.447,-.702,-.49],[d*.533,-2.479,.026],[d*1.276+swing,-2.851,-.947],[.06,.214,.234,.259,.223,.16,.086,.002],.689)
      s.stroke(lightAt(d),[d*.842,.426,.183],[d*1.574,-.683,-.332],[d*.694,-2.376,.076],[d*1.276+swing,-2.851,-.894],.062)
    }
  }
  const beard=feature==='glasses'?'sage':feature
  if(['sage','beard','goatee'].includes(beard)){
    const long=beard==='sage', thin=beard==='goatee'
    const len=long?2.76:thin?1.43:1.72
    for(let i=-2;i<=2;i++){
      const x=i*.22
      s.lock(i%2?shade:deep,[x,-.88,.563],[x*1.4,-1.08,.692],[x,-1.48,.892],[x*.81+.24*swing,-len+i*i*.099,1.094],thin?.136:.228,.94)
    }
    for(const d of sides){
      s.lock(shade,[0,-.643,.866],[d*.32,-.59,.866],[d*.477,-.78,.769],[d*(long?.56:.657),long?-1.861:-.859,.633],thin?.052:.122)
      if(!thin)s.lock(shade,[d*.808,-.362,.086],[d*.907,-.824,.32],[d*.48,-1.034,.71],[d*.338,-len+.24,1],.217)
    }
  }
}

function adorn(root,s,p,ornament){
  const {id,gold,gem,light,primary}=p
  function flower(x,y,z,scale,tint){
    for(let i=0;i<6;i++){
      const t=tau*i/6, dx=scale*Math.cos(t),dy=scale*Math.sin(t)
      s.lock(tint,[x,y,z],[x+dx*.19,y+dy*.19,z],[x+dx*.83,y+dy*.83,z+.19],[x+dx,y+dy,z+.07],scale*.289)
    }
    s.bead(gold,x,y,z+.128,scale*.297)
  }
  const blossoms={jasmine:white,peony:'#ff73ab',shell:'#b3f8ff',poppy:'#de1d39',leaf:'#78ba3f',frost:'#d0f9ff'}
  if(ornament==='pin')return
  if(blossoms[ornament]){
    const d=id%2===1?-1:1
    flower(d*.872,.753,.804,.458,blossoms[ornament])
    s.stone(gem,d*.976,.393,.61,.082,.19,.09)
    s.lock(gold,[d*.84,.713,.489],[d*1.19,.7,.21],[d*1.428,1.224,.068],[d*1.42,1.291,-.461],.141)
    if(ornament==='peony'||ornament==='frost')flower(d*.671,1.099,.596,.252,white)
    return
  }
  if(ornament==='kasa'||ornament==='witch'){
    const witch=ornament==='witch'
    const hat=group(root,0,0,0)
    hat.rotation.z=witch?-.16:.126
    const base=witch?'#48246b':'#344339'
    loft(hat,base,witch?[[.691,1.817,1.79],[.86,1.26,1.31],[.93,1.057,.96],[1.387,.73,.8],[1.97,.38,.414,.21],[2.28,.167,.192,.577],[2.121,.01,.01,1.031]]:
     [[.573,1.965,1.973],[.68,1.97,1.97],[1.149,1.303,1.259],[1.547,.47,.47],[1.625,.123,.154]],16)
    const rim=witch?1.824:1.971,y=witch?.692:.643
    loft(hat,gold,[[y,rim,rim],[y+.052,rim+.01,rim+.01]],16)
    loft(hat,gold,[[1.151,witch?.936:1.294,witch?.947:1.294],[1.25,witch?.868:1.095,witch?.87:1.098]],16)
    if(witch)flower(-.71,1,.74,.347,'#c778ee')
    return
  }
  if(ornament==='goggle'){
    for(const d of sides){
      s.bead(gold,d*.478,.856,.93,.433,.356,.182)
      s.bead('#292332',d*.478,.856,1.049,.362,.281,.126)
      s.bead('#b9e4f8',d*.478-.088,.953,1.175,.102,.051,.018)
    }
    return
  }
  const animal=['rabbit','cat','fox'].includes(ornament)
  const antler=['dragon','deer','demon'].includes(ornament)
  const feather=['quill','phoenix','wing','rainbow','tempest','moth','plume','fin','tide','reef'].includes(ornament)
  const crown=['crown','diadem','coronet','empress','emperor','glacier','storm','star','yin','bolt','halo','night','wisp','brass'].includes(ornament)
  const colors=['#f15059','#f2bb39','#3ee9b1','#58e2ff','#9b80fa']
  for(const d of sides){
    if(animal){
      const long=ornament==='rabbit', x=long?1.046:1.208, height=long?2.34:1.717
      const c=ornament==='cat'?'#3d234a':white
      s.sweep(c,[d*.657,.746,-.2],[d*.846,1.193,-.12],[d*.909,height-.34,.012],[d*x,height,-.069],[.233,.381,.312,.225,.128,.002],.669)
      s.lock('#ee8ba3',[d*.702,1,.06],[d*.767,1.259,.126],[d*.945,height-.3,.11],[d*x,height-.083,-.024],.184)
    }
    if(antler){
      const demonic=ornament==='demon'
      const horn=demonic?'#412654':ornament==='deer'?'#c78339':gold
      s.sweep(horn,[d*.691,.704,.21],[d*1.089,1.301,-.04],[d*1.56,1.203,-.165],[d*(demonic?1.083:1.773),1.973,-.419],[.246,.189,.153,.114,.085,0],1)
      s.sweep(demonic?gold:horn,[d*1.144,1.184,-.059],[d*.998,1.542,.178],[d*.887,1.685,.163],[d*.934,1.796,.21],[.137,.079,.067,0],1)
      if(ornament==='deer'){
        s.lock(horn,[d*1.262,1.263,-.233],[d*1.378,1.182,-.743],[d*1.799,1.404,-.721],[d*1.872,1.691,-.632],.083)
        flower(d*.91,.773,.34,.233,white)
      }
    }
    if(feather&&(ornament!=='quill'||d===-1)){
      const count=ornament==='rainbow'?5:3
      for(let i=0;i<count;i++){
        const col=ornament==='rainbow'?colors[i]:[light,gold,primary][i]
        const h=ornament==='phoenix'||ornament==='rainbow'?1.93:.994
        const yy=h-i*.439
        s.lock(col,[d*.781,.606,.676],[d*1.235,.445,.732],[d*1.23,yy+.121,.146],[d*(1.764+i*.039),yy+.093,-.46],.158)
      }
    }
    if(crown||antler||feather){
      s.stroke(gold,[0,.42,.939],[d*.364,.584,1.036],[d*.811,.58,1.058],[d*1.064,1.122,.301],.066)
      if(crown){
        const h=ornament==='emperor'||ornament==='storm'||ornament==='glacier'?1.984:1.4+.071*(id%3)
        s.lock(gold,[d*.073,.59,1],[d*.094,1.022,1.133],[d*.716,.992,.899],[d*.873,h,.179],.137)
        s.lock(ornament==='glacier'?light:gold,[d*.51,.654,.921],[d*.805,1.074,.711],[d*1.115,.984,.35],[d*1.279,h-.34,.04],.104)
        if(id%2)s.stone(gem,d*.453,.996,1.016,.107,.181,.13)
      }
    }
  }
  if(!animal){
    if(crown){
      const rise=(id%3)*.153
      s.stone(gold,0,.893+rise,.951,.182,.39+rise,.212)
      for(const d of sides){
        s.lock(gold,[0,.527,1.105],[d*.517,.98,1.314],[d*.85,.843,1.051],[d*1.12,1.388,.606],.095)
        s.stone(id%2?gem:light,d*.596,.973,1.06,.053,.116,.082)
      }
    }
    s.stone(gold,0,.556,1.018,.187,.277,.137)
    s.stone(gem,0,.571,1.132,.113,.194,.103)
  }
  if(ornament==='yin'){
    s.bead(gold,0,1.306,1.114,.37,.37,.088)
    s.bead(kohl,0,1.306,1.149,.329,.329,.109)
    s.bead(white,0,1.432,1.212,.17,.194,.072)
    s.bead(white,.04,1.13,1.247,.05)
    s.bead(kohl,0,1.46,1.28,.052)
  }
}

function creature(root,s,p,kind){
  const {gold,gem}=p
  const bear=kind==='bear',lion=kind==='lion',dragon=kind==='dragon',fish=kind==='fish',tree=kind==='oak'
  const base=fish?'#58c6fb':bear?'#dcf2ff':lion?'#f0cca0':tree?'#8b6632':'#632d24'
  const snout=fish?'#effaff':bear?'#f2f6ff':lion?'#ffe1ae':tree?'#543825':'#d58d39'
  ball(root,base,0,.014,-.014,1.207,1.238,1.145)
  if(tree){
    for(let i=-2;i<=2;i++){
      const x=i*.328
      s.lock(i%2?'#614020':'#ab7f48',[x,.959,.511],[x,.112,1.22],[x*.722,-1.461,1.179],[x*.71,-1.951+.184*i*i,1.113],.296)
    }
  }else{
    if(fish){
      s.bead(snout,0,-.342,.382,1.113,.861,.856)
      s.bead('#792448',0,-.416,1.197,.223,.186,.083)
      s.bead('#fd919a',0,-.522,1.253,.145,.085,.043)
    }else{
      for(const d of sides)s.bead(snout,d*.241,-.435,1.037,.467,.492,dragon?.799:.58)
      s.bead('#2e1a1c',0,-.224,dragon?1.758:1.537,.296,.185,.134)
      s.stroke('#432228',[-.386,-.724,1.529],[-.17,-.739,1.63],[.162,-.74,1.63],[.386,-.724,1.529],.038)
    }
  }
  if(lion||dragon||tree){
    const count=16
    for(let i=0;i<count;i++){
      const a=tau*i/count, x=Math.cos(a),y=Math.sin(a), length=1.695+.21*(i%2)
      const col=tree?['#496421','#775123','#719b25'][i%3]:dragon?[gold,'#4a2619','#b76e17'][i%3]:['#981a23','#731129','#e34228'][i%3]
      s.lock(col,[x*.771,y*.771,.361],[x*1.616,y*1.616,.364],[x*1.426+y*.26,y*1.445-x*.22,-.672],[x*length,y*length,-1.13],.388,1.064)
    }
  }
  for(const d of sides){
    const x=d*(fish?.522:.562)
    if(bear||lion){
      s.bead(base,d*.826,.898,-.077,.448,.5,.224)
      s.bead('#996f6b',d*.849,.908,.053,.277,.322,.122)
    }
    const y=fish?.109:.096
    if(fish){
      s.bead('#16305e',x,y,1.048,.283,.364,.154)
      s.bead('#275cb8',x,y-.062,1.126,.219,.254,.095)
      s.bead(white,x-.076,y+.134,1.191,.089)
      for(let i=0;i<3;i++)s.lock(i===1?gold:'#83eafe',[d*.838,-.247,-.137],[d*1.559,-.114,.069],[d*1.687,1.161-.52*i,-.447],[d*1.852,1.159-.637*i,-.633],.275)
      continue
    }
    const brow=tree?'#4f3122':dragon?gold:lion?'#a72d24':'#fffdf6'
    const iris=tree?'#a8f53b':dragon?'#ff674b':lion?'#ffb325':'#8edbff'
    s.bead(kohl,x,y,tree?1.21:1,.274,.173,.133)
    s.bead(iris,x,y,tree?1.294:1.078,.151,.123,.085)
    if(!tree)s.bead(kohl,x,y,1.159,.049,.088,.026)
    s.lock(brow,[d*.151,.157,1.213],[d*.476,.172,1.234],[d*.901,.398,1.099],[d*1.218,.546,.367],.164,.91)
    s.lock(brow,[d*.696,-.061,.962],[d*1.154,-.347,.769],[d*1.065,-.451,.532],[d*1.451,-.663,.032],.211,.931)
    if(dragon){
      s.lock(gold,[d*.468,-.265,1.499],[d*1.06,-.256,1.491],[d*1.534,.134,1.112],[d*1.734,.31,.604],.065)
      s.stone(white,d*.459,-.728,1.583,.11,.258,.113)
    }
  }
  if(dragon||tree)adorn(root,s,p,tree?'deer':'dragon')
  if(lion)adorn(root,s,p,'emperor')
  if(fish)s.lock(gold,[0,.854,.081],[0,1.235,.309],[0,1.746,-.047],[0,1.65,-.996],.145,1.2)
}

export function sculptHead(r,p){
  const root=group(r.head)
  root.scale.setScalar(.16)
  const [kind,ornament,feature]=styles[p.id]
  const s=atelier(root)
  if(['fish','bear','oak','lion','dragon'].includes(kind)){
    creature(root,s,p,kind)
    return
  }
  face(root,s,p,kind,ornament,feature)
  if(kind==='machine'){
    ball(root,p.dark,0,.319,-.317,1.102,1.159,1.036)
    for(const d of sides){
      s.bead(p.gold,d*1,.026,-.023,.278,.569,.505)
      s.bead(p.dark,d*1.109,.026,.026,.211,.389,.398)
      for(let i=0;i<5;i++)s.lock(i%2?p.dark:p.gold,[d*.56,.827,.312],[d*.963,.769,.525],[d*1.317,-.755,.473-i*.274],[d*1.287,-1.521+i*.052,.503-i*.306],.151)
    }
    adorn(root,s,p,'diadem')
  }else{
    hair(root,s,p,kind,ornament,feature)
    adorn(root,s,p,ornament)
  }
}
