// Screen space, 1000 units on the short edge. Every trajectory is evaluated
// directly from replay time, including debris that survives the main strike.
const {sin,cos,PI,hypot,min,max,abs}=Math
const tau=2*PI
const clamp=x=>max(0,min(1,x))
const step=(x,a,b)=>{
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
const out=t=>1-(1-clamp(t))**3
const rand=i=>{const v=sin(i*72.13+44.8)*43758.54;return v-Math.floor(v)}
const themes=[
  ['#11dfff','#ffb63e','#082453'],['#ff328e','#3efaff','#3a073a'],
  ['#338eff','#96faff','#040e31'],['#ff4310','#ffdb47','#400911'],
  ['#be4fff','#ff9fcc','#210935'],['#7342ff','#50ffe0','#0e0738'],
  ['#ff1647','#ff9b62','#350619'],['#ff761c','#ffdc50','#451026']
]
const white='#fffbe6'
function path(c,pts,fill,edge,width=1){
  c.beginPath()
  c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function ring(c,x,y,r,col,width=2,a=0,b=tau){
  c.beginPath();c.arc(x,y,r,a,b)
  c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function local(c,x,y,a,s=1){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
}
function flare(c,x,y,r,col,a=0){
  local(c,x,y,a)
  path(c,[-r,0,-r*.08,-r*.05,0,-r*.51,r*.08,-r*.05,r,0,r*.08,r*.05,0,r*.51,-r*.08,r*.05],col)
  c.restore()
}
function beam(c,x,y,X,Y,width,col){
  local(c,x,y,Math.atan2(Y-y,X-x))
  const d=hypot(X-x,Y-y)
  path(c,[0,0,d,-width,d,width],col+'45')
  path(c,[0,0,d,-width*.42,d,width*.42],col)
  path(c,[0,0,d,-width*.17,d,width*.17],white)
  c.restore()
}
function gem(c,x,y,a,r,col,edge){
  local(c,x,y,a,r)
  path(c,[-1,0,-.28,-.38,.3,-.31,1,0,.2,.36,-.36,.32],col,edge,.04)
  path(c,[-1,0,-.28,-.38,.3,-.31,.08,-.08],white+'ad')
  path(c,[-1,0,.08,-.08,.2,.36],'#190d5199')
  path(c,[1,0,.08,-.08,.3,-.31],white)
  c.restore()
}

function forge(c,f){
  const {p,W,H,surge,charge,back,targets,A,B}=f
  // Two synchronized gates, counter-rotating locks and inset crystal teeth.
  for(const sign of [-1,1]){
    local(c,sign*W*(.45-.11*charge+.11*surge),-sign*H*.13,.21)
    c.scale(.39+.12*charge,.92)
    const r=180+150*charge+70*surge
    glow(c,0,0,r*1.35,A+'8a')
    ring(c,0,0,r,'#03112f',34)
    ring(c,0,0,r-23,A,7)
    ring(c,0,0,r+22,B,3)
    for(let i=0;i<12;i++){
      const a=i*tau/12+sign*p*2
      ring(c,0,0,r,i%3?B:A,18,a,a+.42)
      ring(c,0,0,r-53,white,4,-a,-a+.36)
      gem(c,r*cos(a),r*sin(a),a,i%3?24:57,A,white)
    }
    c.restore()
  }
  if(back){
    c.save();c.globalAlpha*=1-step(p,.30,.43)
    targets.forEach(({x,y},i)=>{
      const a=i%2?1:-1,u=out((p-.06*rand(i)) / (.30-.06*rand(i)))
      const X=(1-u)*a*W*.4+u*x,Y=(1-u)*(-a*H*.13)+u*y-sin(u*PI)*220
      const angle=Math.atan2(y+a*H*.13+300*u,x-a*W*.4)
      local(c,X,Y,angle)
      beam(c,-370,0,0,0,24,A)
      gem(c,0,0,0,65,A,white)
      c.restore()
    })
    c.restore()
  }else{
    local(c,-110+100*charge,-H*.65*(1-charge)-95-180*surge,-1.1+1.43*charge+.45*surge)
    c.globalAlpha*=1-.88*surge
    path(c,[-17,0,-13,560,13,560,17,0],'#193362',B,7)
    path(c,[-210,-104,190,-104,233,-58,233,93,169,125,80,94,-163,94,-225,42],'#122352',B,12)
    for(const s of [-1,1]){
      path(c,[s*126,-113,s*196,-99,s*216,80,s*133,115,s*102,40],B,white,4)
      path(c,[s*149,-100,s*174,-98,s*182,92,s*147,99],A)
    }
    glow(c,0,0,168,A)
    gem(c,0,0,PI*.5,124,A,white)
    c.restore()
  }
  for(let i=0;i<24*f.detail;i++){
    const a=i*2.4+p*.26,r=(140+rand(i)*f.D*.67)*surge
    if(r>0)gem(c,r*cos(a),r*sin(a),a+p*3,(15+rand(i+4)*48)*surge,i%4?A:B,white)
  }
}

function riot(c,f){
  const {p,W,H,D,variant,charge,surge,A,B}=f
  // Ink speed lines behind three separate projectile silhouettes.
  for(let i=0;i<64*f.detail;i++){
    const a=i*2.4,r=(.24+.23*rand(i))*1000+surge*270
    local(c,0,0,a)
    path(c,[r,0,D,-(13+40*rand(i+2)),D,12],i%3?A+'66':B+'81')
    c.restore()
  }
  if(p<.36){
    c.save();c.globalAlpha*=1-step(p,.30,.36)
    if(variant===0){
      for(let j=-1;j<=1;j++){
        const pts=[]
        for(let i=0;i<=32;i++)pts.push((i/32-.5)*W,j*45+(rand(i+j*7)-.5)*119+sin(i+p*22)*24)
        path(c,pts,null,B+'64',34);path(c,pts,null,j?B:white,6)
      }
    }else if(variant===1){
      for(let j=-1;j<=1;j++){
        local(c,j*205,-H*.61*(1-charge)+abs(j)*70,j+p*5)
        ring(c,0,0,51,'#170d39',86);ring(c,0,0,88,A,11)
        for(let i=-2;i<=2;i++)path(c,[i*27-13,-16,i*27+13,-21,i*27,24],white)
        flare(c,0,-92,74,B)
        c.restore()
      }
    }else{
      local(c,-W*.58*(1-charge),H*.46*(1-charge),-.61)
      beam(c,-W,0,-320,0,115,B)
      path(c,[-236,-74,-394,-154,-343,0,-394,154,-236,74],A,'#1d0d38',13)
      path(c,[-350,-58,-147,-99,-61,-75,0,0,-61,75,-147,99,-350,58],'#302058',A,10)
      path(c,[-144,-32,-48,-12,-117,5],B)
      for(let i=0;i<5;i++)path(c,[-60-i*34,22,-90-i*34,22,-81-i*34,56],white)
      c.restore()
    }
    c.restore()
  }
  if(p<.285)return
  local(c,0,0,-.22+.15*surge,.2+surge*1.12)
  for(let j=0;j<4;j++){
    const pts=[]
    for(let i=0;i<40;i++){
      const a=i*PI/20,r=(i%2?190:260+rand(i)*240)*(1-j*.15)
      pts.push(r*cos(a)*1.4,r*sin(a))
    }
    path(c,pts,[A+'ab','#240733df',B+'cf',white+'d8'][j])
  }
  for(const s of [-1,1]){
    for(const t of [-1,1])path(c,[s*126-38,t*43,s*126+34,-t*40],null,'#280c44',22)
  }
  c.beginPath();c.moveTo(-150,65);c.quadraticCurveTo(0,127,150,65)
  c.quadraticCurveTo(0,239,-150,65);c.fillStyle='#280c44';c.fill()
  for(let i=-2;i<=2;i++)path(c,[i*34-14,97,i*34+15,97,i*32,132],white)
  c.restore()
}

function airstrike(c,f){
  const {p,W,H,D,charge,surge,targets,A,B}=f
  const r=480-180*charge+250*surge
  ring(c,0,0,r,A+'55',45)
  ring(c,0,0,r-27,B,2)
  ring(c,0,0,r+45,A,4)
  for(let i=0;i<60;i++){
    local(c,0,0,i*tau/60)
    path(c,[r-15,0,r+(i%5?5:35),0],null,B,i%5?2:7)
    if(i%15===0){
      path(c,[78,0,D,0],null,B,2)
      path(c,[r-82,0,r-27,-18,r-27,18],white)
    }
    c.restore()
  }
  for(const side of [-1,1]){
    local(c,side*W*.39,0,0)
    for(let i=-12;i<=12;i++){
      const y=i*H/26
      path(c,[0,y,side*(i%3?18:50),y],null,B+'ae',3)
    }
    c.restore()
  }
  for(const {x,y} of targets){
    const d=68-38*charge+42*surge
    for(let j=0;j<4;j++)ring(c,x,y,d,'#ff575e',4,j*PI/2+.24,j*PI/2+1.29)
  }
  // Staggered passes leave a visible runway between successive detonations.
  for(let i=0;i<20;i++){
    const {x,y}=targets[i%targets.length],t=p-.30-.018*i
    if(t<-.21||t>.18)continue
    const X=x+(i<targets.length?0:(rand(i)-.5)*120)
    if(t<0){
      const Y=y+H*t*4.9
      beam(c,X+180-H*t*1.25,Y-H*.7,X-H*t*1.25,Y,17,A)
      flare(c,X-H*t*1.25,Y,59,B)
    }else{
      c.save();c.globalAlpha*=1-t/.18
      glow(c,X,y,116,'#ffb457')
      ring(c,X,y,16+86*out(t/.18),white,4)
      flare(c,X,y,153,B,-.13);c.restore()
    }
  }
}

function inferno(c,f){
  const {p,W,H,D,surge,A,B}=f
  const g=c.createLinearGradient(0,H*.5,0,-H*.42)
  g.addColorStop(0,'#ffae23ed');g.addColorStop(.25,'#ff370183');g.addColorStop(1,'#80090000')
  c.fillStyle=g;c.fillRect(-W/2,-H/2,W,H)
  for(let i=0;i<31*f.detail;i++){
    const x=(rand(i)-.5)*W,y=H*(.53-.12*rand(i+15))
    const h=H*(.22+rand(i+12)*.48)*(.36+surge),w=32+65*rand(i+7)
    const u=sin(i+p*23)*.14*h
    c.beginPath();c.moveTo(x-w,y+H*.2)
    c.bezierCurveTo(x-w*2,y-h*.6,x+u*2,y-h*.4,x+u,y-h)
    c.bezierCurveTo(x+w+u,y-h*.64,x-u,y-h*.5,x+w,y+H*.2)
    c.fillStyle=i%3?'#ff4a1266':'#ffc23273';c.fill()
  }
  for(let i=0;i<30;i++){
    const x=W*((i%10+.5)/10-.5),y=H*(Math.floor(i/10)-1)*.235
    const t=p-.30-.013*(i%10)-.084*Math.floor(i/10)
    if(t<-.25||t>.28)continue
    if(t<0){
      local(c,x-D*t*1.5,y+H*t*4.6,-1.23)
      beam(c,H*.8,0,0,0,29,A)
      path(c,[75,-16,9,-15,-19,0,9,15,75,16],'#38142b',B,4)
      flare(c,0,0,57,B);c.restore()
    }else{
      c.save();c.globalAlpha*=1-t/.28
      glow(c,x,y,162,A)
      beam(c,x+55,y-out(t/.21)*380,x,y,70,B)
      flare(c,x,y,134,white)
      c.restore()
    }
  }
}

function chains(c,f){
  const {p,W,H,charge,surge,targets,A,B}=f
  const top=-H*.31
  local(c,0,top,0,.5+charge*.55)
  glow(c,0,0,305,A+'c9')
  for(let i=0;i<12;i++){
    local(c,0,0,i*PI/6+p*.39)
    path(c,[97,0,163,-24,i%2?204:260,0,163,24],'#2f1256',B,3)
    gem(c,169,0,0,36,A,white);c.restore()
  }
  path(c,[-221,0,0,-96,221,0,0,96],'#19082e',B,6)
  ring(c,0,0,58,A,17)
  gem(c,0,0,PI/2,72,B,white);c.restore()
  targets.forEach(({x,y},i)=>{
    const sx=i%3===0?0:(i%2?1:-1)*W*.55,sy=i%3===0?top:(rand(i)-.5)*H
    const d=hypot(x-sx,y-sy),angle=Math.atan2(y-sy,x-sx)
    local(c,sx,sy,angle)
    const end=d*charge
    path(c,[0,0,end,0],null,A+'70',22)
    path(c,[0,0,end,0],null,B,2)
    const gap=26/f.detail
    for(let j=0;j*gap<end;j++){
      c.beginPath()
      c.ellipse(j*gap,0,gap*.72,j%2?5:12,0,0,tau)
      c.strokeStyle=j%2?B:A;c.lineWidth=5;c.stroke()
    }
    gem(c,end,0,0,48,A,white)
    c.restore()
    local(c,x,y,p*.9+i,charge+.03)
    for(let k=0;k<4;k++){
      c.rotate(PI/2)
      path(c,[25,0,67,-13,86+35*surge,0,67,13],'#350c4a',B,3)
    }
    c.restore()
  })
}

function rift(c,f){
  const {p,W,H,D,charge,surge,A,B}=f
  local(c,0,-H*.06,-.28)
  c.scale(1,.14+charge*.39)
  const r=140+charge*178+surge*57
  glow(c,0,0,D*.63,A+'a1')
  for(let j=0;j<9;j++){
    const pts=[]
    for(let i=0;i<=30;i++){
      const t=i/30,a=t*2.6-p*3.8+j*tau/9,d=r*.48+D*.57*t*t
      pts.push(d*cos(a),d*sin(a))
    }
    path(c,pts,null,A+'66',30)
    path(c,pts,null,j%3?A:B,4)
  }
  ring(c,0,0,r*.5,'#080118cc',r)
  ring(c,0,0,r,A,29)
  ring(c,0,0,r+15,white,7)
  ring(c,0,0,r-39,B,3)
  for(let i=0;i<24;i++){
    local(c,0,0,i*tau/24+p*.75)
    path(c,[r+25,-30,r+79,-21,r+79,21,r+25,30],'#1c1545',B,3)
    path(c,[r-20,-16,r-97-30*sin(p*9+i),0,r-20,16],A)
    c.restore()
  }
  c.restore()
  for(let i=0;i<21*f.detail;i++){
    const t=clamp((p-.20-rand(i+2)*.28)*1.85),a=i*2.4+t
    if(!t)continue
    const d=min(D*.57,1170)*t
    local(c,d*cos(a),d*sin(a)-H*.06,a,.24+1.1*t)
    for(const side of [-1,1]){
      path(c,[-57,0,-97,side*55,-14,side*36,42,side*84,14,side*17],'#10052e',A,5)
      path(c,[0,0,48,side*28,79,side*9,49,side*11],B)
    }
    gem(c,0,0,0,46,A,B);c.restore()
  }
}

function grasp(c,f){
  const {p,W,H,charge,surge,A,B}=f
  for(const side of [-1,1]){
    local(c,side*(W*.55-W*.27*charge+W*.12*surge),0,-.24)
    c.scale(-side,1)
    glow(c,0,0,355,A+'9f')
    path(c,[-W*.5,-80,-210,-157,-66,-192,84,-119,90,105,-17,193,-221,122,-W*.5,95],'#1b0b22',A,8)
    for(let i=0;i<4;i++){
      const y=(i-1.5)*98
      local(c,10-abs(y)*.31,y,-.31*y/150)
      path(c,[-210,0,-16,-52,119,-33,137,29,0,46],'#3e1730',A,5)
      path(c,[-167,0,24,-41,112,-20,10,-16],'#c34954')
      ring(c,95,0,23,B,6)
      local(c,115,0,-.42+.66*charge)
      path(c,[0,-26,78,-62,162,-32,223,55,131,7,51,21,0,11],'#210b23',A,5)
      path(c,[0,-26,78,-62,162,-32,223,55,140,-15,79,-32],B)
      path(c,[78,-62,162,-32,223,55,153,-23],white)
      c.restore();c.restore()
    }
    gem(c,-92,0,PI/2,119,A,B)
    c.restore()
  }
  if(p>.266){
    local(c,0,0,.52)
    c.globalAlpha*=1-step(p,.37,.73)
    for(let i=-1;i<=1;i++){
      const x=i*117
      path(c,[x,-H,x+69,0,x,H,x-51,71],A+'85')
      path(c,[x,-H*.81,x+25,0,x,H*.81,x-15,55],white)
    }
    c.restore()
  }
}

function machine(c,f){
  const {p,W,H,variant,charge,surge,A,B}=f
  const jackpot=variant===3
  for(const side of [-1,1]){
    local(c,side*W*(.59-.31*charge+.15*surge),side*H*.09,0)
    c.scale(-side,1)
    path(c,[-W*.53,-64,-195,-64,-132,-134,0,-117,0,117,-132,134,-195,64,-W*.53,64],'#42192c',A,9)
    for(let i=0;i<6;i++)path(c,[-164-i*42,-72,-181-i*42,72],null,B,11)
    ring(c,0,0,96,'#280f26',86)
    ring(c,0,0,116,B,12)
    for(let i=0;i<12;i++){
      const a=i*tau/12+p*3
      ring(c,0,0,97,i%2?A:white,17,a,a+.35)
    }
    gem(c,0,0,p*4,74,B,white)
    if(variant===0){
      path(c,[98,-62,202,-90,202,90,98,62],'#632632',B,7)
      for(let i=-2;i<=2;i++)beam(c,W*.61,i*166+sin(i+p*17)*65,196,i*26,39,A)
    }else if(variant===1){
      for(let j=0;j<4;j++){
        const y=(j-1.5)*64
        local(c,95,y,0)
        path(c,[0,-29,103,-31,154,-13,143,27,13,31],'#ad4528',B,6)
        path(c,[5,-21,101,-21,134,-10,41,-6],white)
        c.restore()
      }
    }else if(variant===2){
      for(const s of [-1,1]){
        local(c,64,s*45,s*(1-charge)*.6)
        c.scale(1,s)
        path(c,[0,0,46,94,218,143,172,46,86,52],'#892f32',B,7)
        for(let j=0;j<4;j++)path(c,[61+j*32,55,92+j*32,55,106+j*32,0],white)
        c.restore()
      }
    }
    c.restore()
  }
  for(let i=0;i<(jackpot?56:20)*f.detail;i++){
    const t=clamp((p-.16*rand(i))/.81),x=(rand(i+6)-.5)*W,y=H*(t*1.49-.76+rand(i+3)*.27)
    local(c,x,y,i+t*8,.44+rand(i+4))
    c.scale(.18+.82*abs(sin(i+12*t)),1)
    ring(c,0,0,22,A,43);ring(c,0,0,37,B,8)
    gem(c,0,0,PI/2,27,B,white)
    c.restore()
  }
}

const scenes=[forge,riot,airstrike,inferno,chains,rift,grasp,machine]

export function drawMythicFive(ctx,{id,w,h,p,origin,targets=[],detail=1,variant=0,back=false}){
  const scene=scenes[id-52]
  if(!scene||p<=0||p>=1||!(w>0&&h>0))return
  const scale=min(w,h)/1000,W=w/scale,H=h/scale,D=hypot(W,H)
  const center=({x,y})=>({x:x/scale-W/2,y:y/scale-H/2})
  const hits=targets.length?targets.map(center):[{x:0,y:0}]
  const [A,B,dark]=themes[id-52]
  const charge=step(p,0,.30),surge=out((p-.30)/.42)
  const c=ctx
  c.save()
  c.translate(w/2,h/2);c.scale(scale,scale)
  c.globalAlpha*=step(p,0,.085)*(1-step(p,.68,1))
  c.lineJoin='round'
  const shade=c.createRadialGradient(0,0,32,0,0,D*.52)
  shade.addColorStop(0,dark+'11');shade.addColorStop(.64,dark+'80');shade.addColorStop(1,dark+'ed')
  c.fillStyle=shade;c.fillRect(-W/2,-H/2,W,H)
  if(origin&&p<.36){
    const {x,y}=center(origin)
    glow(c,x,y,80+charge*140,A+'a8')
    flare(c,x,y,55+charge*108,white,p*2)
  }
  c.save()
  c.globalAlpha*=1-.74*step(p,.40,.84)
  if(id===53||id===57)c.globalAlpha*=1-.40*step(p,.25,.38)
  scene(c,{W,H,D,p,A,B,targets:hits,charge,surge,detail,variant,back})
  c.restore()
  if(p>=.275){
    const heat=step(p,.275,.30)*(1-step(p,.30,.52))
    const r=60+surge*D*.59
    c.save();c.globalAlpha*=1-step(p,.36,.70)
    ring(c,0,0,r,A+'50',42);ring(c,0,0,r+18,B,4)
    c.restore()
    if(heat>0){
      c.save();c.globalAlpha*=heat
      for(const {x,y} of hits){
        glow(c,x,y,103,A+'dc')
        flare(c,x,y,99,white,-.21)
        ring(c,x,y,31+surge*70,B,4)
      }
      c.restore()
    }
    for(let i=0;i<106*detail;i++){
      const t=(p-.28-rand(i)*.11)/(.4+rand(i+5)*.32)
      if(t<=0||t>=1)continue
      const a=i*2.4,d=out(t)*(.12+rand(i+3)*.51)*D
      const x=d*cos(a),y=d*sin(a)+t*t*160
      if(abs(x)>W/2+90||abs(y)>H/2+90)continue
      const l=(7+rand(i+1)*45)*sin(PI*Math.sqrt(t))
      flare(c,x,y,l,i%4?B:white,a)
    }
  }
  c.restore()
}
