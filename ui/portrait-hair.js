// Front strands follow the reference parting, separate from the moving
// shoulder locks. Coordinates are in the rest frame of the head joint.
export function parting(s,p,ink,shade,glint){
  const id=p.hero
  const sides=[-1,1]
  if(id===31||id===25||id===49){
    // Tuck the hair under the goggles instead of ending the fringe at a
    // round cap. Widen the part on the side that carries the lens strap.
    for(const d of sides)for(let i=0;i<3;i++){
      const y=.101+i*.184
      const tip=[d*(1.143+.146*i),y-.433+.108*i,.171]
      s.lock(i===1?glint:ink,[d*.294,.822,.581],[d*.692,.637,.939],
        [d*1.122,y+.06,.649],tip,.124,.887)
    }
  }
  if(id===7){
    // Two curtains over the temples, a short forelock above the left eye.
    for(const d of sides)for(let i=0;i<4;i++){
      const k=i/3
      s.lock(i===0?'#2970aa':ink,[.137,.896+.201*k,.701],[d*.46,1.275,.994],
        [d*(.912+.217*k),.228-.209*k,1.117],[d*(.614+.276*k),-.051-.53*k,.883-.275*k],.133,.748)
    }
    s.lock(ink,[.191,.947,.733],[.043,.569,1.174],[-.35,.268,1.072],[-.191,.014,.969],.109)
  }
  if(id===12||id===48||id===43||id===59){
    // The two ages of Vi have a different shaved temple and fringe length.
    const older=id===48,mid=id===43,black=id===59
    const tip=older?-1.12:mid?-1.026:black?-1.316:-.681
    for(let i=0;i<4;i++){
      const k=i/3
      const c=i===2&&mid?'#e01a49':i===1&&older?glint:i===3?shade:ink
      const x=mid?-.72:older?-.159:id===12?-.426:-.084
      s.sweep(c,[.527,.842+.212*k,.571],[-.02,1.51+.122*k,1.047],
        [x-.562*k,.225,1.357-.137*k],[x-(id===12?.766:.933)*k,tip*(.078+.98*k)+(id===12?.192:0),1.091-.357*k],
        [.096,.17,.162,.137,.09,.038,.002],.778)
    }
    if(!mid){
      for(let i=0;i<5;i++){
        const y=.179+.063*i
        s.lock(i===2&&older?glint:shade,[.52,.639,.659],[.92,y+.365,.778],
          [1.076,y+.105,.161],[1.02,y-.271,-.209],.047,.577)
      }
    }
  }
  if(id===9||id===18||id===27||id===46){
    const silver=id===46,marine=id===9
    const spread=marine?.72:silver?.79:.756
    for(let i=-4;i<=4;i++){
      const k=i/4,x=spread*k
      const tint=silver&&i<1?glint:i%3===1?shade:ink
      const y=.49+.172*(1-k*k)
      s.sweep(tint,[x,y,.835-.306*k*k],
        [x*1.089+(marine?.214:-.112),1.194+.216*Math.cos(i*1.379),.927-.268*k*k],
        [x*1.226-.024,1.593-.603*k*k,-.334],
        [x*.992-.109,.698+.269*Math.sin(i),-1.213],[.068,.14,.17,.201,.15,.072,.003],.836)
    }
  }
  if(id===18||id===27){
    for(const d of sides)for(let i=0;i<5;i++){
      const k=i/4
      const c=i%3===1?shade:ink
      const tip=[d*(1.129+.226*k),.366-1.379*k,-.426]
      s.sweep(c,[d*.389,1.119-.498*k,.346],[d*.916,1.431-.65*k,.937-.281*k],
        [d*1.289,.563-.925*k,.043],tip,[.093,.169,.173,.151,.100,.026,.002],.827)
    }
  }
  if(id===21||id===31){
    for(const d of sides)for(let i=0;i<3;i++){
      const k=i/2
      s.lock(i===1?glint:ink,[.258,.903+.248*k,.466],[d*.538,1.435-.167*k,1.16],
        [d*(1.008+.211*k),.067+.418*k,1.064],[d*(1.531-.371*k),-.029+.541*k,.222],.141,.847)
    }
  }
  if(id===19||id===40||id===4||id===16){
    const pale=id===19||id===40,short=id===40
    const split=id===16?-.287:id===4?-.192:.216
    for(const d of sides)for(let i=0;i<(pale?6:4);i++){
      const k=i/5
      const y=(short?.367:.171)-.939*k
      const l=short?1.454:pale?1.891:1.373
      const color=i%3===1?shade:i%4===3?glint:ink
      const base=[split+.118*d,.867+.216*k,.582]
      const a=[d*(.632+.395*k),1.236-.496*k,1.214]
      const b=[d*(.804+.678*k),y-.857,.874-.26*k]
      const end=[d*(l+.138*Math.sin(i)),y+.334*Math.cos(i*3),.264]
      s.sweep(color,base,a,b,end,[.065,.157,.152,.121,.085,.052,.003],.923)
    }
  }
  if(id===3||id===6||id===20||id===54||id===56){
    const split=id===54?.301:id===3?.214:-.079
    const length=id===54?1.59:id===20?1.189:1.002
    for(const d of sides)for(let i=0;i<4;i++){
      const k=i/3
      const x=d*(.889+.276*k)
      const tint=i===2?shade:i===3&&id===3?glint:ink
      s.sweep(tint,[split,1.103-.297*k,.489+.275*k],
        [d*(.938-.359*k),1.379-.504*k,1.144],
        [x,.287-.314*k,.987-.099*k],
        [d*(1.027+.256*k),.352-length*k,.412+.298*k],
        [.071,.153,.136,.124,.076,.048,.003],.689)
    }
  }
  if(id===13){
    for(const d of sides)for(let i=0;i<4;i++){
      const k=i/3,x=d*(.46+.324*k)
      const tip=[d*(1.736+.32*k),1.447-1.214*k,.312]
      s.sweep(i%2?ink:glint,[x,.933-.836*k,.683],[d*1.826,2.027-1.764*k,.639],
        [d*1.611,.798-1.377*k,.427],tip,[.063,.184,.207,.212,.152,.061,.001],.433)
    }
  }
}

// Flow across the shoulders. Displace whole cross-sections together, keeping
// the animated hair root fixed. A breeze affects the exposed ends most.
export function combLengths(root,id){
  const settings={
    3:[-1.201,.585],4:[.517,.871],6:[-.71,.606],13:[-.818,.711],
    16:[-1.011,.531],19:[-.887,.492],20:[-.356,.461],29:[.693,.501],
    35:[.981,.589],37:[-.581,.327],40:[-.452,.637],54:[.346,.379],56:[-.413,.448]
  }[id]
  if(!settings)return
  const [wind,wave]=settings
  for(const object of root.children){
    if(!object.isMesh)continue
    const g=object.geometry,a=g.attributes.position
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
      const w=Math.max(0,Math.min(1,(.34-y)*.417))
      const f=w*w*(3-2*w),side=Math.tanh(x*2)
      const bend=Math.sin(y*1.52+id*.997+side*.712)
      a.setX(i,x+f*(wind*.77+wave*.59*bend)+side*.248*f)
      a.setZ(i,z-f*.36+f*.151*Math.sin(y*1.43))
    }
    g.computeVertexNormals()
  }
}
