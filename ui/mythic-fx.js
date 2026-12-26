// Distances are in tiles, time is the normalized replay cursor. Nothing is
// stored between frames, so scrubbing or pausing also freezes every filament.
const TAU = Math.PI*2
const {sin,cos,max,min,abs} = Math
const sat = t=>max(0,min(1,t))
const smooth = t=>t*t*(3-2*t)
const step = (t,lo,hi)=>smooth(sat((t-lo)/(hi-lo)))
const pulse = (t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d))
const noise = n=>{
  const x=sin(n*12.9898+4.1414)*43758.5453
  return x-Math.floor(x)
}
function line(c,color,width) {
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function poly(c,points,fill,edge,width=.012) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fillStyle=fill
  c.fill()
  if (edge) line(c,edge,width)
}
function haze(c,x,y,r,ink) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,ink)
  g.addColorStop(1,ink.slice(0,7)+'00')
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
}
function arc(c,x,y,r,h,tilt,angle,sweep,color,width) {
  c.beginPath()
  c.ellipse(x,y,r,h,tilt,angle,angle+sweep)
  line(c,color,width)
}
function cutGem(c,x,y,r,angle,fill) {
  const dx=r*cos(angle),dy=r*sin(angle)
  poly(c,[x+dx,y+dy,x-dy*.29,y+dx*.29,x-dx,y-dy,x+dy*.29,y-dx*.29],fill)
}

// A train of tapering embers. Changing detail removes the smallest sparks,
// without resampling the trajectories of the ones already on screen.
function shards(c,f,x,y,start,angle,spread,radius,color,count) {
  const {p,seed,detail}=f
  for (let i=0;i<Math.ceil(count*detail);i++) {
    const n=seed+i*13.7
    const t=(p-start-.15*noise(n))/(.36+.23*noise(n+1))
    if(t<=0 || t>=1) continue
    const theta=angle+spread*(noise(n+2)-.5)
    const r=radius*(.35+.65*noise(n+3))*(1-(1-t)**3)
    const l=(.044+.072*noise(n+4))*sin(Math.PI*Math.sqrt(t))
    cutGem(c,x+cos(theta)*r,y+sin(theta)*r+.42*t*t,l,theta+t*.7,i%4?color:'#fffde3')
  }
}

// A quadratic flight path, parameterized by its head and the length of the
// luminous tail. Used for both the curved gold darts and the tracking rush.
function trail(c,x,y,bend,head,tail,width,color,light) {
  const lo=sat(head-tail), hi=sat(head)
  if (lo>=hi) return
  const h=Math.hypot(x,y)||1
  const nx=-y/h, ny=x/h
  c.beginPath()
  const at=(t,w)=>{
    const r=4*bend*t*(1-t)+w
    c.lineTo(x*t+nx*r,y*t+ny*r)
  }
  at(lo,0)
  for (let i=1;i<=12;i++) {
    const k=i/12
    at(lo+(hi-lo)*k,width*k*k)
  }
  for (let i=12;i>=0;i--) {
    const k=i/12
    at(lo+(hi-lo)*k,-width*k*k*.5)
  }
  c.closePath()
  c.fillStyle=color
  c.fill()
  line(c,light,.011)
  const bendAt=4*bend*hi*(1-hi)
  const ax=x*hi+nx*bendAt, ay=y*hi+ny*bendAt
  cutGem(c,ax,ay,width*2.6,Math.atan2(y+ny*4*bend*(1-2*hi),x+nx*4*bend*(1-2*hi)),light)
}

// 维克托 · 混乱风暴。沿同一组锚点扭曲电弧，不逐帧重抽闪电形状。
function lightning(c,x0,y0,x1,y1,p,seed,w) {
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1
  const n=min(18,Math.ceil(len*3)+5)
  c.beginPath()
  c.moveTo(x0,y0)
  for(let i=1;i<n;i++){
    const u=i/n
    const amp=sin(u*Math.PI)*(.11+.035*min(len,4))
    const offset=amp*(noise(seed+i)*1.7-.85+.36*sin(p*21+i*3))
    c.lineTo(x0+u*dx-offset*dy/len,y0+u*dy+offset*dx/len)
  }
  c.lineTo(x1,y1)
  line(c,'#823dff68',w*4.6)
  line(c,'#ab94ff',w*1.75)
  line(c,'#efffff',w*.67)
}

function storm(c,f) {
  const {x,y,p,under,targets,detail,seed}=f
  const rise=step(p,0,.24), burst=pulse(p,.21,.3,.34,.52)
  const q=step(p,.27,.91)
  // For the top rank suspend the core beside its target instead of clipping
  // it against the top of the board. The bolt still lands at the model.
  const lift=min(1.28,max(.13,f.room-.5))
  const cx=x+(x>0?-1:1)*(.91-.91*step(lift,.93,1.27))
  const cy=y-lift*(.82+.18*rise-.21*step(p,.56,.92))
  const radius=(.25+.07*burst)*rise*(1-step(p,.56,.88))
  const alpha=c.globalAlpha
  if(under) {
    c.globalAlpha=alpha*pulse(p,.08,.28,.56,1)
    haze(c,x,y+.29,1.92,'#6232e9b8')
    for(let i=0;i<5;i++){
      const phase=i*TAU/5+q*2.4
      const r=.9+.43*rise+.52*q
      c.beginPath()
      for(let j=0;j<23;j++) {
        const t=j/22, a=phase+2.7*t, l=r*(1-t*.91)
        c.lineTo(x+cos(a)*l,y+.32+sin(a)*l*.48-.24*t)
      }
      line(c,'#7149fd77',.067)
      line(c,i%2?'#88ddffbb':'#bc96ffbb',.014)
    }
    // Geometric debris rises in the field and falls back after the release.
    for(let i=0;i<Math.ceil(detail*19);i++){
      const a=i*2.4+q*1.8,r=(.8+noise(seed+i)*.9)*(1-.42*q)
      const lift=sin(Math.PI*q)*(.42+noise(i+2))
      const sx=x+cos(a)*r,sy=y+.35+sin(a)*r*.5-lift
      cutGem(c,sx,sy,.05+.091*noise(i+1),a+q*3,'#c4adff')
      cutGem(c,sx+.01,sy,.042+.078*noise(i+1),a+q*3,'#462677')
    }
    return
  }
  if(p<.35) {
    c.globalAlpha=alpha*pulse(p,.02,.15,.24,.35)
    trail(c,cx,cy,-.38,(p-.02)/.2,.62,.045,'#6f55eee0','#bdfcff')
  }
  if (p>.19 && p<.67) {
    for(let i=0;i<targets.length;i++){
      const t=targets[i],k=i/targets.length
      c.globalAlpha=alpha*pulse(p,.19+.08*k,.3+.01*k,.33+.11*k,.5+.16*k)*(i?.63:1)
      const edge=i>2
      const startX=edge?t.x+.19*cos(i*3):cx
      const startY=edge?t.y-1.2:cy
      lightning(c,startX,startY,t.x,t.y,p,seed+i*43,edge?.016:.024)
      if(i<3 && detail>.6) lightning(c,t.x-.06,t.y-.43,t.x+.22,t.y-.08,p,seed+i*13,.01)
      arc(c,t.x,t.y+.25,.28+q*.5,.095+.15*q,-.08,0,TAU,'#a7f9ffbd',.025)
    }
  }
  if(radius>.002) {
    c.globalAlpha=alpha
    haze(c,cx,cy,radius*2.8,'#9273ffff')
    for(let i=0;i<3;i++){
      const tilt=(i-1)*.88-.25+p*.34
      arc(c,cx,cy,radius*(i===1?2.9:2),radius*.71,tilt,0,TAU,'#b0baffc9',.012)
      arc(c,cx,cy,radius*(i===1?2.9:2),radius*.71,tilt,i*2+p*7,1.42,'#c9faff',.035)
    }
    const iris=c.createRadialGradient(cx,cy,0,cx,cy,radius)
    iris.addColorStop(0,'#5319b0')
    iris.addColorStop(.54,'#150937')
    iris.addColorStop(.78,'#391377')
    iris.addColorStop(1,'#b16bff')
    c.fillStyle=iris
    c.beginPath()
    c.arc(cx,cy,radius*.93,0,TAU)
    c.fill()
    line(c,'#f6dfff',.025)
    arc(c,cx,cy,radius,radius,.2,p*8,2.6,'#59f5ff',.043)
    arc(c,cx,cy,radius*2.9,radius*.71,-.25+p*.34,.23,2.6,'#f6ebff',.024)
    for(let i=0;i<4;i++){
      const angle=i*TAU/4+1.2+p*6
      cutGem(c,cx+cos(angle)*radius*1.25,cy+sin(angle)*radius*1.25,radius*.24,angle,'#e8e5ff')
    }
    cutGem(c,cx,cy,radius*.59,Math.PI*.5,'#a2e5ff')
    cutGem(c,cx,cy,radius*.29,Math.PI*.5,'#ffffff')
  }
  c.globalAlpha=alpha
  shards(c,f,x,y+.12,.29,-Math.PI/2,Math.PI*1.4,1.32,'#b8afff',15)
}

// 梅尔 · 魔法导管。以两组折叠金箔翼为盾骨，能量沿上扬的弧线射出。
function conduit(c,f) {
  const {p,under,targets,seed}=f
  const empowered=f.castNo%3===0
  const unfold=step(p,.01,.31)
  const recoil=step(p,.39,.95)
  const alpha=c.globalAlpha
  const size=(.39+.61*unfold)*(1-.33*recoil)*(empowered?1.15:1)*(f.preview?1.25:1)
  if(under) {
    c.globalAlpha=alpha*pulse(p,0,.2,.51,.92)
    haze(c,0,0,1.55,'#ffb12a9c')
    for (const sign of [-1,1]) {
      c.save()
      c.scale(sign*size,size)
      for(let i=4;i>=0;i--) {
        c.save()
        c.rotate(-1.05+(i*.32+.12)*unfold+.34*recoil)
        const r=1.49-.15*i
        const gold=c.createLinearGradient(.18,0,r,0)
        gold.addColorStop(0,'#ce682422')
        gold.addColorStop(.62,'#ffb42ca2')
        gold.addColorStop(1,'#fff5b8eb')
        poly(c,[.22,.1,r*.69,-.18,r,-.24,r*.76,-.006,r*.62,.025,.39,.21],gold,'#ffe38e',.016)
        poly(c,[.42,.13,r*.67,-.09,r*.88,-.16,r*.65,-.04],'#fffee2')
        cutGem(c,r+.08,-.256,.059,-.38,i%2?'#fdf8d3':'#ffbb49')
        c.restore()
      }
      c.restore()
    }
    return
  }
  c.save()
  if(f.preview) c.scale(1.65,1.65)
  c.globalAlpha=alpha*pulse(p,.04,.19,.57,.95)
  const r=.51+.15*unfold+.045*sin(12*p)
  const glass=c.createRadialGradient(0,0,r*.43,0,0,r)
  glass.addColorStop(0,'#fff7ac00')
  glass.addColorStop(.81,'#ffcc551b')
  glass.addColorStop(1,'#fcb23189')
  c.beginPath()
  c.arc(0,0,r,0,TAU)
  c.fillStyle=glass
  c.fill()
  for(let i=0;i<6;i++) {
    const a=i*TAU/6+.25+.65*p
    arc(c,0,0,r,r,0,a+.08,.9,'#fff5b4',.019)
    cutGem(c,r*cos(a),r*sin(a),.062,a,'#ffdc72')
  }
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    c.beginPath()
    c.moveTo(.04,r+.052)
    c.quadraticCurveTo(.59,r*.58,.67,-.06)
    c.quadraticCurveTo(.4,r*.68,.04,r+.052)
    c.fillStyle='#ffe183'
    c.fill()
    c.restore()
  }
  cutGem(c,0,r*.92,.145,Math.PI/2,'#ffffcc')
  cutGem(c,0,r*.92,.08,Math.PI/2,'#ffa529')
  c.restore()
  const count=min(targets.length,empowered?5:3)
  for(let i=0;i<count;i++){
    const target=targets[i]
    const bend=(i%2?1:-1)*(.39+.25*noise(seed+i))
    const t=(p-.08-i*.015)/.22
    c.globalAlpha=alpha*(1-step(t,1,1.81))
    trail(c,target.x,target.y,bend,t,.79,.069,'#ffa721cb','#fff5b5')
    if (empowered) trail(c,target.x,target.y,-bend*.67,t-.12,.68,.047,'#ff904bdb','#fffce5')
    const k=sat((p-.275-i*.015)/.49)
    c.globalAlpha=alpha*pulse(k,0,.1,.48,1)
    const x=target.x,y=target.y
    for(let n=0;n<4;n++){
      const a=n*TAU/4+.5+k*.6
      const reach=.12+.49*k
      cutGem(c,x+reach*cos(a),y+reach*sin(a),sin(Math.PI*k)*.15,a,'#ffe786')
    }
    if(empowered) arc(c,x,y,.13+k*.67,.13+k*.67,0,0,TAU,'#ffc34d',.015)
  }
  c.globalAlpha=alpha
  shards(c,f,0,.13,.2,-Math.PI/2,TAU,1.61,'#ffe285',18)
}

// 沃里克 · 鲜血追猎。狼影沿突进方向扑出，三道爪痕在落点交错撕开。
function wolf(c,x,y,scale) {
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  haze(c,0,-.17,1.08,'#ec4023c0')
  const mane=c.createLinearGradient(0,-.53,0,.57)
  mane.addColorStop(0,'#8b1f1dae')
  mane.addColorStop(.53,'#321621c7')
  mane.addColorStop(1,'#e7371f54')
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    poly(c,[0,-.48,.22,-.42,.6,-.79,.52,-.16,.73,.01,.45,-.025,.61,.23,.31,.14,.15,.47,0,.55],
      mane,'#ff6f39',.02)
    poly(c,[.26,-.36,.56,-.69,.4,-.19],'#ff6d2f')
    poly(c,[0,-.4,.29,-.24,.58,-.31,.34,-.135,.11,.025],'#fe702b')
    poly(c,[0,-.48,.12,-.31,.04,-.115,0,-.18],'#ffa64f')
    poly(c,[.65,.008,.46,.035,.32,.016,.51,-.086],'#ff884baa')
    poly(c,[.32,.12,.46,.22,.27,.178,.18,.32],'#f8703e')
    haze(c,.248,-.044,.19,'#c4ff796f')
    poly(c,[.05,.02,.25,-.108,.43,-.107,.21,.049],'#bcffac')
    poly(c,[.126,.006,.251,-.064,.33,-.064,.204,.013],'#ffffeb')
    poly(c,[.249,-.094,.256,.016,.224,-.037],'#236434')
    poly(c,[.065,.13,.4,.059,.17,.19,.14,.36],'#ffbd58')
    poly(c,[0,.54,.13,.43,.22,.23,0,.37],'#fe542b')
    c.restore()
  }
  cutGem(c,0,-.272,.125,Math.PI/2,'#ffdc8b')
  cutGem(c,0,.278,.081,0,'#ffcc81')
  c.restore()
}

function claws(c,x,y,time,angle,scale) {
  const alpha=c.globalAlpha
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(scale,scale)
  for(let i=-1;i<=1;i++){
    const t=time-.014*(i+1)
    const head=step(t,.154,.3),tail=step(t,.34,.8)
    if(head<=tail) continue
    c.globalAlpha=alpha*pulse(t,.15,.24,.39,.79)
    const h=i===0?1.12:.97
    const X=k=>i*.225+sin(k*Math.PI)*.19
    const Y=k=>(k*2-1)*h
    c.beginPath()
    for(let j=0;j<=18;j++){
      const k=tail+(head-tail)*j/18
      c.lineTo(X(k),Y(k))
    }
    for(let j=18;j>=0;j--){
      const k=tail+(head-tail)*j/18
      c.lineTo(X(k)+.102*sin(j*Math.PI/18),Y(k))
    }
    c.closePath()
    c.fillStyle='#531322dd'
    c.fill()
    line(c,'#ff382f77',.13)
    line(c,'#ff722e',.035)
    c.beginPath()
    for(let j=0;j<=18;j++){
      const k=tail+(head-tail)*j/18
      c.lineTo(X(k),Y(k))
    }
    line(c,'#ffe8a4',.024)
    cutGem(c,X(head),Y(head),.116*(1-tail),Math.PI*.5,'#faffbc')
  }
  c.restore()
}

function hunt(c,f) {
  const {x,y,p,under}=f
  const alpha=c.globalAlpha
  const rush=step(p,.05,.34)
  const faceX=x*rush,faceY=y*rush-.49-.33*rush-.18*sin(rush*Math.PI)
  const dir=x<0?-1:1
  if(under) {
    c.globalAlpha=alpha*pulse(p,0,.15,.32,.66)
    wolf(c,faceX,faceY,.85+.38*rush)
    c.globalAlpha=alpha*pulse(p,.17,.3,.61,1)
    haze(c,x,y+.28,1.38,'#fa41189c')
    const r=.28+step(p,.22,.76)
    for(let i=0;i<8;i++){
      const a=i*TAU/8+.4+p*1.6
      const px=cos(a),py=.48*sin(a)
      poly(c,[x+.32*px,y+.33+.32*py,x+r*px,y+.33+r*py,x+.61*r*px+.17*py,y+.33+.61*r*py-.09*px],
        i%2?'#ff8d46c2':'#ba201d9f','#ffa057b0',.011)
    }
    return
  }
  c.globalAlpha=alpha*pulse(p,.02,.12,.31,.5)
  for(let i=-1;i<2;i++) trail(c,x,y,(.2+i*.151)*dir,(p-.034-.02*i)/.235,.7,.028,'#d52c29d1',i?'#ffac43':'#b8ff92')
  c.globalAlpha=alpha
  claws(c,x,y,p,.78*dir,1)
  if(p>.38){
    c.globalAlpha=alpha*.58
    claws(c,x,y,p-.23,-.91*dir,.78)
  }
  c.globalAlpha=alpha
  shards(c,f,x,y,.27,1.58+dir*.7,2.5,1.36,'#ff9b4c',17)
  shards(c,f,x,y,.48,4.7-dir*.72,1.88,1.2,'#cbff8d',10)
}

export function drawMythic(c,fx) {
  const {a,b=a,d,p,id}=fx
  if(!(d>0) || !(p>0 && p<1)) return
  const local=t=>({x:(t.x-a.x)/d,y:(t.y-a.y)/d})
  const primary=local(b)
  const targets=[primary]
  for (const point of fx.targets||[]) {
    const t=local(point)
    if (targets.some(v=>abs(t.x-v.x)+abs(t.y-v.y)<.08)) continue
    targets.push(t)
  }
  const f={
    ...primary,targets,p,under:fx.layer==='under',room:b.y/d,preview:fx.preview,
    detail:(fx.detail??1)*(fx.preview?1.32:1),seed:fx.seed||0,castNo:fx.castNo||1
  }
  c.save()
  c.translate(a.x,a.y)
  c.scale(d,d)
  c.lineJoin=c.lineCap='round'
  c.globalAlpha*=pulse(p,0,.085,.83,1)
  if (id===60) storm(c,f)
  if (id===61) conduit(c,f)
  if (id===62) hunt(c,f)
  c.restore()
}
