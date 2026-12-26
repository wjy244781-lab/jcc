import {ball,group,loft,rod,tube} from './mini.js'

// Cloud hares carry the players' life totals. The articulated fins, feet,
// ears and silk tail use the same joint palette as the combat figurines.
export const hareId=66
export function sculptHare(r,p){
  const foe=p.hero===hareId+1
  const fur=foe?'#fff2da':'#ecffff', ink=foe?'#48233d':'#11244a'
  const coat=foe?'#ee5a45':'#1ab7c3',dark=foe?'#80254b':'#2255a0'
  const enamel=foe?'#ffc58c':'#8dffeb', blush='#ff9994'
  const gold=p.gold='#efb14d',light='#fff3b0'
  p.gem=foe?'#ff6345':'#31f1f9'
  const head=r.head,body=r.body
  ball(body,coat,0,0,0,.389,.419,.326)
  ball(body,fur,0,-.041,.135,.326,.34,.24)
  ball(head,fur,0,0,0,.559,.462,.46)
  ball(head,coat,0,.119,-.065,.574,.407,.455)
  ball(head,fur,0,-.051,.102,.551,.366,.407)
  for(let i=0;i<2;i++){
    const s=i*2-1
    const ear=r.elbows[i]
    loft(ear,dark,[[0,.119,.105],[.19,.156,.12],[.44,.114,.082],[.69,.012,.009]],10)
    loft(ear,coat,[[.022,.107,.101,0,.017],[.17,.145,.121,0,.017],[.43,.105,.08,0,.02],[.68,.009,.007,0,.01]])
    loft(ear,enamel,[[.087,.04,.032,0,.107],[.24,.092,.037,0,.105],[.5,.031,.036,0,.052],[.57,.004,.008,0,.045]])
    rod(ear,gold,[0,.151,0],[0,.197,0],.16,.16,12).scale.z=.91
    ball(ear,light,0,.174,.147,.037)
    const cheek=group(head,s*.25,-.045,.44)
    cheek.rotation.y=s*.41
    ball(cheek,ink,0,0,0,.103,.146,.057)
    ball(cheek,dark,0,-.019,.016,.093,.12,.05)
    ball(cheek,coat,0,-.067,.035,.077,.067,.032)
    ball(cheek,ink,0,.022,.04,.081,.098,.039)
    ball(cheek,'#fffefa',-.032,.061,.075,.039)
    ball(cheek,light,.037,-.054,.068,.019)
    ball(cheek,blush,s*.133,-.122,-.046,.087,.042,.025)
    tube(head,ink,[[0,-.145,.497],[s*.05,-.167,.491],[s*.096,-.138,.488]],.012)
    const paw=r.legs[i]
    ball(paw,dark,0,-.083,.053,.132,.118,.178)
    ball(paw,fur,0,-.072,.081,.13,.112,.17)
    const wing=r.arms[i]
    for(let j=0;j<3;j++){
      const feather=group(wing,s*.046*j,-.077*j,-.058*j)
      feather.rotation.z=-s*(.84+.41*j)
      loft(feather,j===1?fur:coat,[[-.03,.05,.043],[.11,.113,.065],[.265,.09,.05],[.48-.043*j,.006,.004]],8)
      rod(feather,j===1?gold:enamel,[0,.045,.059],[0,.32,.044],.031,.005)
    }
    ball(wing,gold,0,0,.041,.109)
    ball(wing,p.gem,0,0,.102,.072)
    const tuft=group(head,s*.38,-.2,-.068)
    tuft.rotation.z=-s*1.61
    rod(tuft,fur,[0,-.08,0],[0,.3,0],.134,.006)
  }
  ball(head,ink,0,-.111,.503,.041,.029,.024)
  // Gold browpiece with an inset, faceted star.
  for(let i=0;i<4;i++){
    const prong=group(head,0,.257,.386)
    prong.rotation.z=i*Math.PI/2
    rod(prong,gold,[0,0,0],[0,i%2?.177:.218,.008],.102,.005,5)
  }
  ball(head,p.gem,0,.259,.463,.068,.092,.032)
  ball(body,dark,0,.167,0,.424,.105,.397)
  ball(body,gold,0,.113,.378,.126,.132,.046)
  ball(body,p.gem,0,.113,.407,.089,.091,.047)
  rod(body,gold,[0,.029,.381],[0,-.109,.385],.027,.061,5)
  const tail=r.back
  tube(tail,coat,[[0,0,0],[.09,.12,-.27],[.43,.29,-.47],[.49,.5,-.53]],.116)
  ball(tail,fur,.487,.5,-.53,.196)
  rod(tail,gold,[.47,.62,-.53],[.48,.84,-.53],.133,.006,5)
}

export function poseHare(r,state) {
  const {time:t=0,move=0,hit=0,phase=0,celebrate=0}=state
  const bounce=Math.cos(t*4.1+phase)
  const hop=Math.sin(t*18)
  r.body.position.set(.026*Math.sin(t*3),.575+.043*bounce+.14*move*(1+hop)+.23*hit+.23*celebrate,0)
  r.body.rotation.set(.23*move-.49*hit,-.08*Math.sin(t*2),.06*bounce-.21*hit+.18*celebrate)
  r.head.position.set(0,.545,0)
  r.head.rotation.set(-.084+.038*bounce,-.132*Math.sin(t*1.74+phase),.087*Math.cos(t*2.6+phase))
  r.back.position.set(0,-.128,-.22)
  r.back.rotation.set(.19*bounce,.61*Math.sin(t*3),0)
  for(let i=0;i<2;i++){
    const s=i*2-1
    // Original forearm joints double as ear pivots, relative to the head.
    if(r.elbows[i].parent!==r.head)r.head.add(r.elbows[i])
    r.elbows[i].position.set(s*.269,.322,-.064)
    r.elbows[i].rotation.set(-.25-.55*move+.12*hop*move-.45*hit,.24*s,-s*(.41+.078*bounce+.15*celebrate))
    r.arms[i].position.set(s*.34,.06,0)
    r.arms[i].rotation.set(.1,.25*s,s*(.28*Math.sin(t*6)+move*.47*hop+.62*celebrate))
    r.legs[i].position.set(s*.178,r.body.position.y-.348,0)
    r.legs[i].rotation.x=s*.84*move*hop-.33*hit
  }
}
