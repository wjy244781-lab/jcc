// 五费技能。以施法点为原点，一格为长度单位。所有几何由同一回放进度重建。
const tau = Math.PI * 2
const {sin, cos, hypot, atan2, max, min, abs} = Math
const clamp = n => max(0,min(1,n))
const ease = n => 1-(1-clamp(n))**3
const envelope = (p,hit=.3,life=.7) => clamp((p-hit)*18)*clamp(1-(p-hit)/life)
const frost='#bcffff', brass='#ffcc65', ice='#46dfff', pink='#ff469e', fire='#ff582b', gold='#ffec90'

function tools(c,seed,detail) {
  const opacity=c.globalAlpha
  const noise = i => {
    const f=sin((i+3.7)*72.163+seed*.179)*43475.247
    return f-Math.floor(f)
  }
  function local(x,y,angle,paint) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    paint()
    c.restore()
  }
  function stroke(color,width,alpha) {
    c.strokeStyle=color
    c.lineWidth=width
    c.globalAlpha=clamp(alpha)*opacity
    c.stroke()
  }
  function path(points,color,width,alpha=1) {
    if (alpha<=0) return
    c.beginPath()
    c.moveTo(points[0],points[1])
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
    if (width) return stroke(color,width,alpha)
    c.closePath()
    c.fillStyle=color
    c.globalAlpha=clamp(alpha)*opacity
    c.fill()
  }
  function arc(x,y,rx,ry,color,width,alpha=1,start=0,end=tau,angle=0) {
    if (alpha<=0||rx<=0||ry<=0)return
    c.beginPath()
    c.ellipse(x,y,rx,ry,angle,start,end)
    stroke(color,width,alpha)
  }
  function glow(x,y,r,color,alpha) {
    if(alpha<=0||r<=0)return
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(.38,color+'89')
    g.addColorStop(1,color+'00')
    c.fillStyle=g
    c.globalAlpha=clamp(alpha)*opacity
    c.fillRect(x-r,y-r,r*2,r*2)
  }
  function kite(x,y,angle,l,w,color,alpha=1) {
    const dx=cos(angle),dy=sin(angle)
    path([x-l*dx,y-l*dy,x+w*dy,y-w*dx,x+l*dx,y+l*dy,x-w*dy,y+w*dx],color,0,alpha)
  }
  function scatter(x,y,t,r,color,other,n=16,tilt=0) {
    if (t<=0||t>=1)return
    for(let i=0;i<Math.ceil(n*detail);i++){
      const a=tau*noise(i),travel=ease(t)*r*(.4+.7*noise(i+15))
      const dy=sin(a)*.8*travel+tilt*t*t
      const l=(.04+noise(i+26)*.15)*(1-.62*t)
      kite(x+cos(a)*travel,y+dy,a,l,l*.21,i%3?color:other,(1-t)**.8)
    }
  }
  // 投射物使用抛物线及其切向；截取落点前的一段作拖尾，保持长短程飞行的一致性。
  function shot(x,y,fromX,fromY,t,lift,color,head) {
    if(t<=0||t>=1.4)return
    const u=clamp(t), dx=x-fromX,dy=y-fromY
    const px=v=>fromX+dx*v, py=v=>fromY+dy*v-4*lift*v*(1-v)
    const pts=[]
    for(let j=0;j<=6;j++){
      const v=clamp(t-.4+j*.4/6)
      pts.push(px(v),py(v))
    }
    const fade=clamp((1.4-t)*2.5)
    path(pts,color,.12,.17*fade)
    path(pts,color,.058,.71*fade)
    path(pts,'#fffeeb',.016,.95*fade)
    if(t>=1)return
    glow(px(u),py(u),.32,color,.64)
    local(px(u),py(u),atan2(dy-4*lift*(1-2*u),dx),head)
  }
  return {noise,local,path,arc,glow,kite,scatter,shot}
}

function jayce(f) {
  const {p,x,y,angle,len,back,under,aims,path,arc,kite,scatter,local,glow,shot}=f
  if(back){
    for(let i=0;i<3;i++){
      const [tx,ty]=aims[i%aims.length]
      const hit=.3+i*.052, t=(p-hit)/.49, h=envelope(p,hit,.5)
      if(under){
        arc(tx,ty+.23,.87,.49,ice,.019,h)
        for(let j=0;j<6;j++){
          const a=tau*j/6+p*.7
          kite(tx+cos(a)*.83,ty+.23+sin(a)*.48,a,.13,.045,brass,h)
        }
        continue
      }
      shot(tx,ty,0,0,(p-i*.052)/.3,.35+i*.52,ice,()=>{
        path([-.29,0,-.04,-.135,.29,0,-.04,.135],ice)
        path([-.29,0,-.04,-.135,.29,0,-.04,-.025],frost)
        path([-.29,0,-.04,.135,.29,0,-.04,.035],'#357cff')
        arc(-.05,0,.065,.155,brass,.025)
      })
      scatter(tx,ty,t,1.1,ice,frost,11)
    }
    return
  }
  const h=envelope(p),open=ease(p/.26)*clamp((.92-p)*3)
  local(0,0,angle,()=>{
    for(const s of [-1,1]){
      const mid=len+s*(.24+.34*open)
      if(under){
        glow(mid,0,open,ice,.55*open)
        arc(mid,0,.26*open,.82*open,ice,.14,.25*open)
      }
      const start=under?Math.PI/2:-Math.PI/2
      arc(mid,0,.25*open,.82*open,frost,.033,open,start,start+Math.PI)
      for(let j=0;j<6;j++){
        const a=p*3*s+tau*j/6
        if((cos(a)<0)!==under)continue
        arc(mid,0,.31*open,.93*open,brass,.056,open,a,a+.73)
        kite(mid+.31*open*cos(a),.93*open*sin(a),a,.12,.05,frost,open)
      }
    }
    if(!under){
      const q=clamp((p-.09)/.21),tip=len*q+.48*sin(clamp((p-.3)/.31)*Math.PI)
      kite(tip*.5,0,0,tip*.5,.16,ice,open*.45)
      path([.05,0,tip,0],frost,.057,open)
      for(const side of [-1,1])path([tip-.48,side*.44,tip-.17,side*.33,tip,0],brass,.055,open)
    }
  })
  if(!under)scatter(x,y,(p-.3)/.68,1.41,brass,frost,21,.56)
  else glow(x,y,1.5,h>.3?ice:brass,h*.48)
}

function jinx(f) {
  const {p,variant,under,x,y,aims,angle,len,local,path,arc,kite,scatter,glow,shot,noise}=f
  if(variant===0){
    const q=ease((p-.05)/.32),fade=clamp((.72-p)*3),end=(len+.54)*q
    local(0,0,angle,()=>{
      if(under){
        kite(end*.51,0,0,end*.51,.46,ice,.24*fade)
        return
      }
      for(const s of [-1,1]){
        const pts=[]
        for(let i=0;i<=28;i++){
          const t=i/28
          pts.push(end*t,s*sin(t*tau*2.7-p*16)*sin(Math.PI*t)*.18+(noise(i)-.5)*.12*q)
        }
        path(pts,s===1?pink:ice,.145,.19*fade)
        path(pts,s===1?pink:ice,.051,fade)
        path(pts,frost,.014,fade)
      }
      kite(end*.5,0,0,end*.5,.04,frost,fade)
      for(let i=0;i<4;i++){
        const t=p*1.65-i*.15
        if(t<0||t>1)continue
        arc(t*end,0,.12,.36,t>.7?pink:frost,.028,fade*sin(t*Math.PI))
      }
    })
    if(!under)scatter(x,y,(p-.3)/.63,1.2,pink,ice)
    return
  }
  if(variant===1){
    for(let i=0;i<3;i++){
      const [tx,ty]=aims[i]??[x+(i===1?-.82:.82),y+.23]
      const hit=.3+.047*i,h=envelope(p,hit,.53),r=.9*ease(h+.25)
      if(under){
        const a=clamp(p*9)*clamp((.89-p)*4)
        glow(tx,ty+.2,r,pink,h*.68)
        arc(tx,ty+.2,r,r*.57,pink,.043,a)
        for(let j=0;j<6;j++){
          const t=j*tau/6+p
          arc(tx,ty+.2,r*.87,r*.5,ice,.036,a,t,t+.64)
        }
      }else{
        shot(tx,ty,0,0,(p-i*.047)/.3,.7+.31*i,pink,()=>{
          arc(0,0,.15,.15,ice,.074)
          kite(0,0,p*14,.22,.1,pink)
          kite(0,0,p*14,.15,.04,frost)
        })
        scatter(tx,ty,(p-hit)/.54,1.05,pink,gold,14,.52)
        for(const s of [-1,1])path([tx+s*.41,ty+.18,tx+s*.33,ty-.88*h,tx+s*.12,ty-.16],s===1?pink:ice,0,h*.85)
      }
    }
    return
  }
  const t=clamp((p-.3)/.7),h=envelope(p),r=.51+ease(t)*1.84
  if(under){
    glow(x,y,r*1.17,pink,h*.74)
    for(let i=0;i<2;i++){
      const pts=[]
      for(let j=0;j<42;j++){
        const a=j*tau/42+i*.19
        const l=r*(j%2?.4+.18*noise(j):.67+.45*noise(j))*(1-i*.26)
        pts.push(x+l*cos(a),y+.78*l*sin(a))
      }
      path(pts,i?ice:pink,0,h*.63)
      path(pts,i?frost:pink,.019,h*.88)
    }
    arc(x,y,r*1.04,r*.8,frost,.039,h)
    return
  }
  shot(x,y,x-.85,y-3.4,(p-.015)/.285,.17,pink,()=>{
    path([.51,0,.08,-.2,-.39,-.2,-.56,-.38,-.49,0,-.56,.38,-.39,.2,.08,.2],pink)
    path([.42,0,-.27,-.12,-.4,0,-.27,.12],frost)
    path([-.4,-.09,-.98,0,-.4,.09],ice)
    arc(-.13,0,.085,.085,ice,.08)
  })
  for(let i=0;i<9;i++){
    const a=i*tau/9+p*.4
    local(x,y,a,()=>path([r*.54,0,r*.72,-.09,r*.68,.02,r*1.12,0],i%2?ice:pink,.048,h))
  }
  scatter(x,y,t,2.6,gold,frost,32,.81)
}

function caitlyn(f) {
  const {c,p,under,aims,kite,path,arc,local,glow,scatter}=f
  for(let i=0;i<4;i++){
    const [x,y]=aims[i%aims.length]
    const at=.3+i*.13,q=clamp((p-at+.27)/.27),h=envelope(p,at,.29)
    const alpha=clamp((p-at+.29)*14)*clamp((at+.22-p)*6)
    if(alpha<=0)continue
    if(under){
      glow(x,y,.84,brass,h*.64)
      arc(x,y,.41+h*.44,.3+h*.32,brass,.05,h)
      continue
    }
    local(x,y,(1-q)*1.26,()=>{
      const r=.51+(1-q)*.47
      for(let j=0;j<4;j++){
        c.rotate(tau/4)
        arc(0,0,r,r,f.ink??'#367cff',.094,alpha*.36,.15,1.42)
        arc(0,0,r,r,brass,.032,alpha,.15,1.42)
        path([r-.18,0,r+.14,0],frost,.032,alpha)
      }
      arc(0,0,r*.76,r*.76,ice,.017,.86*alpha)
    })
    if(q<1){
      const dx=(1-q)*.66,dy=-3.1*(1-q*q)
      kite(x+dx,y+dy,-1.35,.26,.086,brass,alpha)
      path([x+dx,y+dy,x+dx+.18,y+dy-.86],frost,.039,.85*alpha)
    }
    path([0,0,x,y],brass,.047,h)
    scatter(x,y,(p-at)/.31,.85,gold,ice,8)
  }
}

function rumble(f) {
  const {p,under,x,y,aims,path,arc,glow,kite,shot,scatter,noise}=f
  for(let i=0;i<5;i++){
    const offset=i-2,tx=x+offset*(aims.length===1?.29:.79),ty=y+.16
    const hit=.3+.061*i,t=(p-hit)/.45,h=envelope(p,hit,.45)
    if(under){
      const w=.4
      path([tx-w,ty-.24,tx+w,ty-.24,tx+w,ty+.24,tx-w,ty+.24],fire,0,.35*clamp(p*8)*clamp(1-t))
      for(const s of [-1,1])path([tx-w,ty+s*.28,tx+w,ty+s*.28],brass,.028,.74*clamp(p*10)*clamp(1-t))
      glow(tx,ty,.95,fire,h*.95)
      continue
    }
    shot(tx,ty,0,0,(p-i*.061)/.3,.77+noise(i)*.72,fire,()=>{
      path([.24,0,-.13,-.087,-.2,-.16,-.2,.16,-.13,.087],brass)
      kite(0,0,0,.22,.063,'#ffffcd')
      kite(-.32,0,0,.16,.058,fire)
    })
    if(h<=0)continue
    for(let k=0;k<4;k++){
      const xx=tx+(k-1.5)*.16
      const height=(.55+noise(4*i+k)*.9)*h
      const dx=.23*sin(13*p+i+k)
      path([xx-.19,ty,xx+dx,ty-height,xx+.13,ty-.25*height,xx+.17,ty],k%2?fire:brass,0,h*.72)
    }
    arc(tx,ty,.42,.17,gold,.045,h)
    scatter(tx,ty,t,.83,brass,fire,8,-.57)
  }
}

function leblanc(f) {
  const {p,under,aims,local,path,arc,kite,glow,scatter}=f
  const colors=['#ff538f','#e5adff','#ad64ff'],fade=clamp((1-p)*4)
  let ax=0,ay=0
  for(const [x,y] of aims.slice(0,4)){
    const dx=x-ax,dy=y-ay,l=hypot(dx,dy),h=envelope(p)
    if(under){
      glow(x,y,.94,colors[2],h*.82)
      for(let i=0;i<8;i++){
        const a=i*tau/8-p*.8
        local(x,y,a,()=>{
          const r=.93*ease(h)
          path([.04,0,.47*r,-.24*r,r,0,.47*r,.24*r],colors[i%3],0,h*.53)
        })
      }
    }else{
      local(ax,ay,atan2(dy,dx),()=>{
        const n=min(27,max(2,Math.ceil(l/.21))),step=l/n
        for(let i=0;i<n;i++){
          const t=(i+.5)/n,alpha=clamp((ease(p/.31)-t)*8)*fade
          const sag=sin(t*Math.PI)*.18*sin(p*8)
          arc(l*t,sag,step*.73,i%2?.04:.076,colors[i%2],.033,alpha)
          if(i%3===0)kite(l*t,sag-.065,-1.05,.11,.036,brass,alpha)
        }
      })
      const a=clamp(p*4)*fade
      for(let i=0;i<6;i++){
        const angle=i*tau/6+p
        arc(x,y,.54,.54,colors[1],.021,a,angle,angle+.66)
        kite(x+.54*cos(angle),y+.54*sin(angle),angle+.64,.18,.057,colors[0],a)
      }
      scatter(x,y,(p-.3)/.7,.95,colors[2],colors[0],12,.66)
    }
    ax=x;ay=y
  }
}

function malzahar(f){
  const {p,under,x,y,local,path,arc,kite,glow,noise}=f
  const purple='#9a52ff',mint='#52ffd6',fade=clamp((1-p)*3.7)
  const w=2.48*ease(p/.34),h=ease((p-.13)/.2)*fade
  local(x,y+.14,0,()=>{
    if(under){
      path([-w,0,0,-.75*h,w,0,0,.75*h],'#180a3a',0,.89*fade)
      glow(0,0,1.68,purple,h*.77)
    }
    for(const s of [-1,1]){
      const line=[]
      for(let i=0;i<=26;i++){
        const t=i/26,m=sin(Math.PI*t)
        line.push((t*2-1)*w,s*m*(.3+.29*noise(i))*h)
      }
      path(line,under?purple:mint,under?.22:.023,fade*(under?.55:.91))
    }
    if(under)return
    for(let i=0;i<12;i++){
      const a=i*tau/12+p*2
      arc(0,0,.82*h,.66*h,i%2?purple:brass,.067,h,a,a+.31)
    }
    arc(0,0,.52*h,.31*h,mint,.04,h)
    kite(0,0,Math.PI/2,.33*h,.085,mint,h)
    for(let i=0;i<5;i++){
      const xx=(i-2)*w*.39,yy=-.37-h*(.51+.36*sin(p*9+i*1.7))
      const a=clamp((p-.2-i*.024)*6)*fade
      path([xx,0,xx-.18,yy*.5,xx,yy],purple,.037,a)
      kite(xx,yy,p*3,.16,.086,mint,a)
      kite(xx,yy,p*3,.087,.042,'#272261',a)
      arc(xx,yy,.22,.22,purple,.041,a,i+p*5,i+p*5+4)
    }
  })
}

function mordekaiser(f){
  const {p,under,angle,len,local,path,kite,arc,glow,scatter,x,y}=f
  const q=ease((p-.06)/.24),pull=ease((p-.34)/.54),fade=clamp((1-p)*4)
  const reach=(len+.21)*q*(1-.8*pull),a=clamp(p*6)*fade
  const teal='#40ffcc',steel='#43839a'
  local(0,0,angle,()=>{
    if(under){
      glow(reach,0,1.22,teal,a*.59)
      kite(reach*.5,0,0,reach*.5,.79,f.ink??steel,a*.54)
      for(const s of [-1,1])path([0,0,reach*.4,.51*s,reach,.66*s],teal,.035,a)
      return
    }
    for(let j=-2;j<=2;j++){
      const side=j===0?1:Math.sign(j)
      const base=reach-.59*q,end=reach+(.65-.077*j*j)*q
      const spread=j*(.39-.24*pull)*q
      const hook=spread-side*(.29+.2*pull)*q
      const joints=[base,spread*.42,reach-.08,spread,end,spread*.91,end-.12-.27*pull,hook]
      path(joints,'#163248',.149,a*.81)
      path(joints,f.ink??steel,.094,a*.67)
      path(joints,j===0?brass:teal,.045,a)
      kite(end-.07,spread*.91,-side*(1.1+pull),.24,.067,frost,a)
      arc(reach-.08,spread,.069,.069,brass,.026,a)
    }
    for(let j=1;j<=4;j++){
      const mid=reach*j/5
      arc(mid,0,.08,.28,steel,.066,a)
      arc(mid,0,.08,.28,frost,.018,a,-1,1)
    }
  })
  if(!under)scatter(x,y,(p-.3)/.62,1.05,teal,brass)
}

function sevika(f){
  const {p,variant,under,x,y,len,angle,aims,local,path,arc,kite,glow,shot,scatter,noise}=f
  const h=envelope(p),acid='#bbff56',violet='#e466ff',fade=clamp((1-p)*3)
  if(variant===3){
    if(under){glow(0,0,1.05,brass,h*.91);return}
    for(let i=0;i<10;i++){
      const [tx,ty]=aims[i%aims.length],q=(p-.052*i)/.3
      shot(tx,ty,0,0,q,.28+noise(i)*1.11,brass,()=>{
        const w=.05+.09*abs(sin(q*6+i))
        arc(0,0,w,.155,brass,.059)
        kite(0,0,0,w,.084,gold)
        kite(0,0,Math.PI/2,.19,.018,frost)
      })
      scatter(tx,ty,q-1,.69,brass,gold,5,.45)
    }
    return
  }
  if(under){
    glow(x,y,1.2,variant===0?acid:violet,h*.73)
    arc(x,y,.88,.43,brass,.059,h)
    return
  }
  local(0,0,angle,()=>{
    if(variant===0){
      const reach=(len+.49)*ease((p-.035)/.3)
      for(let i=-4;i<=4;i++){
        const end=reach*(.87+.13*sin(i*1.97+p*25))
        const side=i*.18
        path([.09,0,end*.47,side*.4-.16,end*.62,side*.69-.03,end,side,end*.43,side*.45+.11],
          i%2?acid:fire,0,.52*fade)
        kite(end,side,side*.4,.17,.042,gold,fade)
      }
    }else if(variant===1){
      const r=len*ease(p/.32)*(1-.8*ease((p-.38)/.51))
      path([0,0,r,0],'#534161',.23,fade)
      for(let i=0;i<7;i++){
        const xx=r*i/7
        path([xx,-.13,xx+.11,.13],i%2?acid:brass,.051,fade)
      }
      for(let i=-1;i<=1;i++){
        const yy=i*.18
        path([r-.35,yy-.081,r+.06,yy-.081,r+.17,yy,r+.06,yy+.081,r-.35,yy+.081],brass,0,fade*.86)
        path([r-.12,yy,r+.1,yy],gold,.041,fade)
      }
    }else{
      const z=.14+.52*(1-ease((p-.16)/.15))+.42*ease((p-.41)/.45)
      for(const s of [-1,1]){
        path([len-.66,0,len-.4,z*s,len+.4,z*s,len+.66,0],violet,.084,fade)
        for(let i=-2;i<=2;i++){
          const xx=len+i*.162
          path([xx-.08,z*s,xx+.08,z*s,xx,(z-.19)*s],i%2?gold:frost,0,fade)
        }
      }
    }
  })
  scatter(x,y,(p-.3)/.68,1.22,variant===0?fire:violet,acid,18,-.63)
}

const legends=[jayce,jinx,caitlyn,rumble,leblanc,malzahar,mordekaiser,sevika]
export function drawLegend(c,fx){
  const draw=legends[fx.id-52]
  if(!draw||fx.p<=0||fx.p>=1||!fx.d)return
  const {a,b,d,targets=[],detail=1,seed=0}=fx
  const x=(b.x-a.x)/d,y=(b.y-a.y)/d
  const aims=[[x,y]]
  for(const target of targets){
    const tx=(target.x-a.x)/d,ty=(target.y-a.y)/d
    if(!aims.some(([u,v])=>hypot(tx-u,ty-v)<.1))aims.push([tx,ty])
    if(aims.length>=10)break
  }
  c.translate(a.x,a.y)
  c.scale(d,d)
  c.lineJoin='round'
  c.lineCap='round'
  draw({...fx,c,x,y,aims,under:fx.layer==='under',angle:atan2(y,x),len:hypot(x,y),...tools(c,seed,detail)})
}
