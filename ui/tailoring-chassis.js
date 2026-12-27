import {group,rod,tube} from './mini.js'
import {brass,charcoal,facet,sides,steel,tau} from './cuts.js'
import {shaped,rim,weave,ombre} from './tailoring-surface.js'

const {cos,sin,PI}=Math

// Two flanges around a recessed hub. Keep the axle on the animated hinge
// itself, never across two independently transformed bones.
export function bearing(node,p,x,y,z,r,metal,core,axis=0){
  const socket=group(node,x,y,z)
  socket.rotation.set(PI/2,axis,0,'YXZ')
  socket.scale.setScalar(r)
  shaped(socket,p,charcoal,[[-.37,.87,.87],[-.29,1,1],[.06,1,1],[.17,.94,.94]],{hard:true,finish:188})
  rim(socket,p,metal,.134,.974,.974,.2)
  rim(socket,p,0x39363c,.233,.749,.749,.088)
  shaped(socket,p,core,[[.266,.54,.54],[.314,.51,.51],[.382,.396,.396]],{hard:true,n:8,finish:core===p.gem?255:188})
  if(p.detail!==false)for(let j=0;j<6;j++){
    const a=j*tau/6,u=.84*sin(a),v=.84*cos(a)
    rod(socket,steel,[u,.214,v],[u,.275,v],.069,.06,6).userData.finish=188
  }
}

export function engine(body,p){
  const porcelain=p.hero===28
  for(const s of sides){
    if(porcelain){
      // The ceramic cover arcs around the central sun. The ribs terminate at
      // the underside instead of projecting straight through the boiler.
      const vessel=(u,t,d=0)=>{
        const a=s*(.54+1.74*u+.142*sin(t*PI))
        const y=.182+.447*t+.039*cos(PI*u),bulge=cos((y-.416)*3.15)
        return [(bulge*.34+.083+d)*sin(a),y,(bulge*.296+.063+d)*cos(a)]
      }
      weave(body,p.primary,16,12,vessel,188,(u,t)=>.76+.24*sin(PI*t)+.047*cos(PI*u*6))
      for(let j=0;j<3;j++)weave(body,p.gold,4,13,(u,t)=>
        vessel(.037+j*.348+.023*u+.08*t*t,t,.011*sin(PI*u)+.004),188)
      for(let j=0;j<5;j++){
        const a=s*(.64+j*.4)
        facet(body,p.gold,[.262*sin(a),.158,.256*cos(a)],
          [.392*sin(a),.371,.361*cos(a)],.036,.023,[sin(a),0,cos(a)]).userData.finish=188
      }
    }else{
      const fender=group(body,s*.31,.334,.206)
      fender.rotation.set(-.091,s*.69,-s*.067)
      shaped(fender,p,p.primary,[[-.14,.07,.058],[-.127,.104,.076],[.151,.133,.093],[.173,.108,.071]],
        {section:.36,finish:188,hard:true,n:16})
      for(let j=0;j<4;j++){
        const vent=group(fender,0,.094-.046*j,.089)
        vent.rotation.x=-.45
        rim(vent,p,0x332d30,0,.09,.019,.032)
        rim(vent,p,steel,.009,.084,.023,.012)
      }
      bearing(body,p,s*.258,.182,.182,.069,brass,charcoal,s*.64)
      tube(body,brass,[[s*.259,.48,-.254],[s*.34,.269,-.263],[s*.267,.146,-.25],[s*.086,.072,-.222]],.018)
      for(let j=0;j<3;j++){
        const line=group(body,s*(.086+.025*j),.433,-.343)
        line.rotation.z=s*.16
        shaped(line,p,j===1?brass:steel,[[-.196,.012,.015],[.079,.012,.015]],{hard:true,n:8,finish:188})
      }
    }
  }
}

export function piston(leg,p,s,frame){
  bearing(leg,p,s*.115,-.026,0,.099,frame?p.gold:steel,frame?p.gem:brass,s*PI/2)
  for(const v of sides){
    const cover=(u,t,d=0)=>{
      const a=v*(.13+1.36*u)
      const width=.152-.043*t+.016*sin(PI*t)+d
      return [width*sin(a),.006-.348*t+.054*u*t,width*cos(a)+.025]
    }
    weave(leg,frame?p.primary:p.dark,10,6,cover,188)
    weave(leg,frame?p.gold:steel,2,7,(u,t)=>cover(.84+.087*u,t,.009),188)
    if(p.detail!==false)for(let j=0;j<4;j++){
      const a=[v*.071,-.078-j*.059,-.131]
      rod(leg,steel,a,[v*.072,a[1]-.035,-.126],.021,.022,8).userData.finish=188
    }
  }
}

export function impeller(node,p,s){
  const axle=group(node,s*.565,-.124,.286)
  for(let i=0;i<9;i++){
    const vane=group(axle)
    vane.rotation.z=tau*i/9
    weave(vane,steel,4,4,(u,t)=>[(u-.5)*(.015+.02*t)+.017*t*t,.019+.047*t,.012*u+.017*t],188)
  }
  rod(axle,p.gold,[0,0,-.021],[0,0,.031],.024,.013,10)
  const tip=group(node,s*1.008,-.044,.019)
  shaped(tip,p,s<0?0xd74227:0x59ca8b,[[-.018,.013,.038],[.012,.019,.047],[.031,.008,.016]],{finish:255,n:10})
  if(p.detail===false)return
  for(let i=0;i<9;i++){
    const x=.31+i*.076
    rod(node,brass,[s*x,-.072,.227-.092*x],[s*x,.054-.05*x,.227-.092*x],.009,.012,6)
  }
}

// Tufts grow in overlapping whorls. Move the outer ridge relative to the
// concave underside as each lock sweeps back and narrows to the tip.
export function locks(node,p,base,tip,y,rx,rz,length,count,phase=0){
  const dark=p.hero===62
  for(let j=0;j<count;j++){
    const a=tau*(j+phase)/count
    const l=length*(.88+.17*cos(j*2.7+phase))
    const lean=.2*sin(j*1.7+phase)
    const lock=(u,t)=>{
      const bend=a+(u-.5)*(1-.94*t*t)*8.7/count+lean*t
      const ridge=.041*sin(PI*u)*sin(PI*t)+.035*t
      return [(rx+ridge)*sin(bend),y+.019*sin(a*4)-l*t,
        (rz+ridge)*cos(bend)-t*t*(dark?.04:.019)]
    }
    const surface=weave(node,base,p.detail===false?3:6,p.detail===false?3:7,lock,124)
    ombre(surface,j%3?tip:base,base,124)
    if(p.detail!==false&&j%2===0){
      weave(node,tip,2,6,(u,t)=>{
        const [x,h,z]=lock(.42+.069*u,.13+.8*t)
        return [x+.003*sin(a),h,z+.003*cos(a)]
      },124)
    }
  }
}

export function carapace(body,p){
  for(let j=0;j<4;j++){
    const plate=(u,t,d=0)=>{
      const a=PI*(.47+1.06*u)
      const r=.176+.071*sin(PI*t)+.017*j+d
      return [r*sin(a),.09+.147*j+.241*t-.068*sin(PI*u),r*cos(a)-.024*j]
    }
    weave(body,p.primary,16,8,plate,188)
    weave(body,p.gold,16,3,(u,t)=>plate(u,.102*t,.014*sin(PI*t)+.003),188)
    for(const s of sides){
      const jewel=group(body,s*(.149-.012*j),.216+.151*j,-.192-.034*j)
      jewel.rotation.set(.44,-s*.51,-s*.45)
      shaped(jewel,p,p.gold,[[0,.071,.058],[.048,.079,.073],[.06,.072,.068]],{n:8,hard:true,finish:188})
      shaped(jewel,p,j===2?p.gem:0x429ff1,[[.059,.065,.061],[.113,.076,.069],[.207,.006,.006]],{n:6,hard:true,finish:255})
    }
  }
}

export function vertebrae(node,p,loop){
  for(let j=0;j<24;j++){
    for(let i=0;i<4;i++){
      const scale=(u,t,d=0)=>{
        const ridge=sin(u*PI)
        return loop(.24+i*.109+.109*u,(j+.47*(i%2)+.93*t+.24*ridge)/25.75,
          .006+.017*ridge*sin(PI*t)+d)
      }
      weave(node,(j+i)%3?0x40263b:0x502938,5,4,scale,0,
        (u,t)=>.74+.21*sin(u*PI)+.22*t)
      if(j%4===0)weave(node,p.gold,5,1,(u,t)=>scale(u,.84+.073*t,.004),188)
    }
  }
}

export function breastFur(body,p){
  const wolf=p.hero===62
  const base=wolf?0x514453:0x9bad62, tips=wolf?0xa28c8d:0xc9d589
  // Chevron growth along the sternum with secondary locks tucked underneath.
  for(let j=0;j<4;j++)for(const side of sides){
    const n=wolf?3:2
    for(let i=0;i<n;i++){
      const root=.042+.062*i+.018*cos(3*j+i+side)
      const lock=(u,t)=>{
        const a=u-.5
        const w=.096*(.074+sin(PI*(.31+.68*t)))
        const x=side*(root*(1-.57*t)+a*w+.013*sin(3*t+i))
        const h=.536-.086*j+.032*i-(.139+.032*cos(j+i*2+side))*t+.013*sin(side+j*3.2+i)
        const z=.214-.035*(root/.17)**2-.008*j+.018*(1-t)+.027*sin(u*PI)*sin(PI*t)
        return [x,h,z]
      }
      ombre(weave(body,base,5,6,lock,124),i%2?base:tips,base,124)
    }
  }
}

export function bellyScales(node,p){
  // On the upright part the centreline leans toward the first coil; alternate
  // each row by half a scale so the dark seam remains even on the bend.
  for(let j=0;j<8;j++)for(let i=-4;i<=4;i++){
    const face=(u,t,d=0)=>{
      const v=(j+t+.32*sin(u*PI))/8.4
      const a=(i+u-.5+.5*(j%2))*.39
      const x=.09*v*v-.018*sin(4*v)
      const radius=.174-.026*sin(v*PI)+.016*v+d+.013*sin(u*PI)*sin(t*PI)
      return [x+radius*sin(a),.031-.563*v,.856*radius*cos(a)-.052*v*v]
    }
    weave(node,i===0?0xad384d:j%2?0x78223e:0x902339,4,3,face,0,
      (u,t)=>.77+.228*sin(u*PI)+.099*t)
  }
}
