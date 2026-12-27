// A thousand units on the short axis. All movement is a function of replay time.
const {sin,cos,min,max,hypot,PI}=Math
const turn=2*PI
const rnd=i=>{const v=sin(i*24.371+9)*13651.19; return v-Math.floor(v)}
function ramp(t,a,b){
  const x=min(1,max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
function stops(g,colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function glow(c,x,y,r,...colors){
  c.fillStyle=stops(c.createRadialGradient(x,y,0,x,y,r),colors)
  c.fillRect(x-r,y-r,r*2,r*2)
}
function stroke(c,color,width){
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function shape(c,color,...coords){
  c.beginPath()
  c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.closePath()
  c.fillStyle=color
  c.fill()
}
function ring(c,r,color,width,start=0,end=turn){
  c.beginPath()
  c.arc(0,0,r,start,end)
  stroke(c,color,width)
}
function flare(c,x,y,w,h,color){
  shape(c,color,x-w,y,x-w*.05,y-h*.07,x,y-h,x+w*.05,y-h*.07,x+w,y,x+w*.05,y+h*.07,x,y+h,x-w*.05,y+h*.07)
}
const gold='#ffcc69',ivory='#fff9dc'

// Interlocking escapements peel away from the eclipse after impact.
function eclipse(c,{p,charge,burst,hit,reach,detail}){
  c.save()
  c.translate(0,-128+60*burst)
  c.scale(.46+.54*charge,.46+.54*charge)
  glow(c,0,0,550,'#33154ae0','#822cf292','#4625ed00')
  c.save()
  c.rotate(-.26+p*.35)
  c.scale(1,.28)
  for(let i=0;i<10;i++){
    const r=220+41*i+burst*130
    ring(c,r,i%3?'#987eff99':gold,4+i%3*4,p*6+i,p*6+i+4)
  }
  c.restore()
  for(let i=0;i<3;i++){
    c.save()
    c.rotate((i%2?-1:1)*(p+burst)*(.8+i*.42))
    const r=178+i*61+burst*burst*(55+i*70)
    for(let j=0;j<12;j++){
      c.rotate(turn/12)
      c.save()
      c.translate(burst**3*rnd(i*57+j)*200,0)
      ring(c,r,'#160e32d0',16,0,.47)
      ring(c,r-8,'#fdb752',2,0,.47)
      ring(c,r+8,ivory,2,0,.47)
      ring(c,r+2,j%3?gold:'#e8c0ff',5,0,.26)
      shape(c,gold,r-18,0,r,-7,r+24,0,r,7)
      shape(c,'#813cbd',r-6,0,r,5,r+18,0,r,-5)
      if(detail>.7)for(let k=1;k<6;k++){
        const a=k*.074
        c.fillStyle=ivory
        c.fillRect((r+13)*cos(a),(r+13)*sin(a),k===3?13:5,2)
      }
      c.restore()
    }
    c.restore()
  }
  // Curved plasma filaments feed the dark core.
  for(let i=0;i<18*detail;i++){
    c.save()
    c.rotate(turn*i/(18*detail)+p*2)
    c.beginPath()
    c.moveTo(0,-118)
    c.bezierCurveTo(220,-103,130,260,reach*rnd(i)+270,190)
    stroke(c,'#7128ff55',10)
    stroke(c,i%3?'#d39bffb0':gold,2)
    c.restore()
  }
  const r=(124+hit*24)*(1-.95*ramp(p,.44,.81))
  glow(c,0,0,r*1.43,'#040011','#080317','#120120','#ce78ff','#7100ff00')
  ring(c,r,ivory,4)
  c.rotate(-.19)
  flare(c,0,0,reach*(.28+hit),8+25*hit,'#efdeff')
  c.restore()
}

// Articulated foil feathers open from the shoulders in three staggered rows.
function wings(c,{p,charge,burst,hit,reach,detail}){
  c.save()
  c.translate(0,-118+55*burst)
  glow(c,0,0,490,'#fffbd799','#ffb72259','#ff910000')
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.translate(85,50)
    c.rotate(-.9*(1-charge)+.19*burst-.14*sin(PI*p))
    const span=min(reach*.97,1170)
    for(let row=0;row<3;row++){
      const count=detail>.65?13:9
      for(let i=count-1;i>=0;i--){
        const f=i/(count-1),len=span*(1-row*.22)*(1-.59*f)*(.45+.55*charge)
        c.save()
        c.translate(row*12+92*sin(f*PI),row*14+94*f)
        c.rotate(-.47+f*1.39-row*.13+.18*sin(6*p-f*4))
        const y=-(100+len*.18)*(1-.72*f),b=42+row*3
        c.beginPath()
        c.moveTo(0,0)
        c.bezierCurveTo(len*.36,-b*2,len*.63,y+72,len,y)
        c.quadraticCurveTo(len*.68,y+145,len*.43,37)
        c.lineTo(len*.51,36)
        c.quadraticCurveTo(len*.16,b*1.9,0,0)
        c.fillStyle=stops(c.createLinearGradient(0,0,len,y),['#713717da','#ec9629ee',i%2?'#fff8b8':'#ffda64','#fffff5'])
        c.fill()
        stroke(c,'#fffedb',2)
        c.beginPath()
        c.moveTo(0,0)
        c.quadraticCurveTo(len*.53,29,len,y)
        stroke(c,i%2?'#fffde2':'#af541488',4)
        c.restore()
      }
    }
    c.restore()
  }
  const r=104+charge*62+hit*22
  c.rotate(p*.65)
  ring(c,r,gold,10)
  ring(c,r+16,ivory,2)
  ring(c,r-17,ivory,3)
  for(let i=0;i<32;i++){
    c.rotate(turn/32)
    const length=i%4?i%2?40:99:185
    shape(c,'#ffbd32bf',r,-12,r+length,0,r,12,r-7,0)
    shape(c,ivory,r,-6,r+length,0,r,2)
    if(!(i%4))flare(c,r+length,0,60,28,ivory)
  }
  glow(c,0,0,r,'#fff2c22b','#ffb62333','#ffffceaa')
  c.restore()
  // Rising lights frame the protective aura.
  for(let i=0;i<50*detail;i++){
    const x=(rnd(i)-.5)*reach*2,y=(rnd(i+96)-.5)*reach*2+410-900*p
    flare(c,x,y,8,14+22*rnd(i+76),ivory)
  }
}

function hunt(c,{p,charge,burst,reach,hit}){
  c.save()
  c.translate(0,-190+100*burst)
  const size=.65+.35*charge+.44*burst
  c.scale(size,size)
  glow(c,0,0,395,'#a0001e','#ff361b','#e90621bd','#b8001700')
  ring(c,242,'#ff9d58',3)
  ring(c,250,'#ff3b1e',6,.3+p,4.8+p)
  // Mirror the brow, serrated mane, muzzle and fang around the nose.
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    shape(c,'#160819f5',-1,-135,72,-121,196,-216,169,-72,253,5,187,-11,283,106,199,70,230,147,134,104,130,145,76,126,0,177)
    shape(c,'#880e23',94,-93,181,-191,142,-43,146,-111)
    shape(c,'#461024',0,-131,91,-112,54,-94,117,-72,61,-52,12,5,28,-61)
    shape(c,'#a31c28',193,-39,87,-53,33,19,112,-17,145,-17,120,-29)
    shape(c,'#700e25',205,22,136,21,72,63,121,49,61,102,160,53,249,88)
    shape(c,'#490b1a',0,42,26,7,40,64,85,75,23,121,0,100)
    shape(c,'#ffe4ac',57,112,89,95,61,171)
    shape(c,'#c1412b',57,112,66,111,61,171)
    glow(c,76,-4,70,'#ff8b00','#ff170070','#ff000000')
    shape(c,'#fff797',29,9,69,-18,132,-34,82,5)
    shape(c,'#26000a',73,-21,82,-23,75,4)
    flare(c,84,-9,64+charge*205,6,'#ffc32a')
    c.restore()
  }
  c.restore()
  // The gouges extend from upper right to lower left over the strike.
  for(let i=-1;i<=1;i++){
    const t=ramp(p,.19+i*.027,.345+i*.027)
    if(!t)continue
    c.save()
    c.globalAlpha*=1-ramp(p,.52,.94)
    c.rotate(.66+i*.05)
    c.translate(i*(105+burst*92),0)
    const l=reach*.99,y=l*(2*t-1),b=(20+hit*26)*(1-burst*.71)
    c.beginPath()
    c.moveTo(78,-l)
    c.quadraticCurveTo(-152-b,(-l+y)*.5,57,y)
    c.quadraticCurveTo(-152+b*1.7,(-l+y)*.5,78,-l)
    c.fillStyle='#340017'
    c.fill()
    stroke(c,'#fe072771',31)
    stroke(c,'#ff4731',11)
    stroke(c,'#fffac3',3)
    flare(c,57,y,115,46,'#ffe9bc')
    c.restore()
  }
}

const spells=[
  [eclipse,'#160934e8','#a25aff','#ecdeff'],
  [wings,'#512014d9','#ffb724',ivory],
  [hunt,'#220013ed','#ff223e','#ffc08b']
]

function connections(c,{p,hit,origin,targets,tint,light}){
  c.save()
  const q=ramp(p,.01,.24)
  c.globalAlpha*=1-ramp(p,.24,.38)
  c.beginPath()
  c.moveTo(origin.x,origin.y)
  c.quadraticCurveTo(origin.x*(1-q*.5),origin.y*(1-q)-q*120,origin.x*(1-q),origin.y*(1-q)-120*q)
  stroke(c,tint+'77',21)
  stroke(c,light,3)
  glow(c,origin.x,origin.y,122,light,tint+'88',tint+'00')
  c.restore()
  if(!hit)return
  c.save()
  c.globalAlpha*=hit
  for(const {x,y} of targets){
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x*.75-40,y*.45-133,0,-107)
    stroke(c,tint+'99',10)
    stroke(c,light,2)
    flare(c,x,y,38,81,light)
  }
  c.restore()
}

export function drawMythicSix(c,{id,w,h,p,origin,targets=[],detail=1}){
  const spell=spells[id-60]
  if(!spell||!(p>0&&p<1&&w>0&&h>0))return
  const [draw,shade,tint,light]=spell
  const unit=min(w,h)/1000,x=w/(2*unit),y=h/(2*unit),reach=hypot(x,y)
  const local=v=>({x:v.x/unit-x,y:v.y/unit-y})
  const charge=ramp(p,0,.285),burst=ramp(p,.3,.9)
  const hit=ramp(p,.23,.30)*(1-ramp(p,.30,.49))
  const f={p,detail,charge,burst,hit,reach,tint,light,origin:origin?local(origin):{x:0,y:0},targets:targets.map(local)}
  c.save()
  c.translate(w/2,h/2)
  c.scale(unit,unit)
  c.globalAlpha*=ramp(p,0,.11)*(1-ramp(p,.68,1))
  c.lineJoin='round'
  const sky=c.createRadialGradient(0,0,50,0,0,reach)
  sky.addColorStop(0,shade.slice(0,7)+'3a')
  sky.addColorStop(.67*max(x,y)/reach,shade)
  sky.addColorStop(1,tint+'b0')
  c.fillStyle=sky
  c.fillRect(-x,-y,2*x,2*y)
  draw(c,f)
  connections(c,f)
  if(p>=.30){
    const wave=1-(1-ramp(p,.3,.78))**4
    c.save()
    c.globalAlpha*=1-wave
    ring(c,85+reach*wave,tint+'77',65)
    ring(c,85+reach*wave,light,5)
    c.restore()
  }
  // Seeded splinters reverse their travel at the instant of impact.
  for(let i=0;i<104*detail;i++){
    const angle=i*2.39996+burst*.23
    const d=83+reach*(rnd(i+8)*.79+.54*(1-charge)+burst*(.38+rnd(i)))
    const length=3+rnd(i+46)**4*(47+hit*136),b=1+rnd(i+91)*5
    const u=cos(angle),v=sin(angle),a=u*d,k=v*d
    if(Math.abs(a)>x+length||Math.abs(k)>y+length)continue
    shape(c,i%3?tint:light,a-u*length,k-v*length,a-v*b,k+u*b,a+u*length*.55,k+v*length*.55,a+v*b,k-u*b)
  }
  if(hit) {
    c.globalAlpha*=hit*.37
    glow(c,0,-60,reach,light,tint+'55',tint+'00')
  }
  c.restore()
}
