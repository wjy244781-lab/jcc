import {armCut,accents,bodice,legCut,stole,silkTrain,gorget,shieldCap,bladeLeg,walker} from './tailoring-couture.js'
import {grasp} from './grasp.js'
import {shaped,rim,weave} from './tailoring-surface.js'
import {bootsAt,ratFoot} from './tailoring-boots.js'
import {insignia,pauldron,biasBand,mantle,tassets,greaves,train,uniform,sleeves} from './regalia.js'
import {ball, box, group, loft, poly, rod, tube} from './mini.js'
import {band, brass, buckle, charcoal, clasp, facet, fit, leather, patch, pelt, sides, steel, tau} from './cuts.js'
import {aircraft, beast, coils, crab, mermaid, robot, spirit} from './chassis.js'

const {sin,cos,abs,PI}=Math
const ivory=0xf5e5ce, crimson=0x9b2634
const shirts = {
  0:0x384051, 1:0x34313e, 3:0x342732, 4:0x303965, 5:0x27355c, 6:0x35213e,
  7:0x7f416d, 8:0x483638, 9:0x28344a, 11:0x70375f, 12:0xe3cfbb, 13:0x363627,
  14:0x282e3c, 15:0x1d2743, 16:ivory, 17:0x182443, 18:0xe3c498, 19:0x3f3740,
  20:0x80235a, 22:ivory, 24:0x431c30, 25:0x302c36, 26:0x382a2c, 27:0x23397c,
  29:0x352337, 30:0x53562f, 31:ivory, 32:0x332b32, 33:0x703344, 35:0x1b6068,
  37:0x343038, 38:0x423239, 39:0x484139, 40:0x3d2a2c, 41:0xb27b3d, 42:0x988e76,
  43:0x321c25, 44:0xa4a1a7, 45:0x3d3244, 46:0x622339, 47:0x485038, 48:0xead6bc,
  49:0x262339, 50:0xe0cbad, 51:0x283976, 52:0x6f2636, 53:0x282030, 54:0x19203a,
  56:0x302034, 57:ivory, 58:0x343438, 59:0x392e34, 60:0x302842, 61:0x392c30
}
const jackets = {
  3:0x29439c, 4:ivory, 5:0x2c3e6b, 8:0xe1c5a0, 9:0x253051, 11:0x2a2237, 12:0x852a3d,
  14:0x303d52, 15:0x263859, 18:leather, 20:0xf4e6d9, 21:0x272039, 24:0x8f273f,
  25:0xefd621, 31:0x2a4075, 32:0x8d302b, 33:0x372e38, 37:0x322d31, 38:0x1f3a86,
  42:0x495947, 45:0x952a28, 46:0x2c2530, 47:0x4c5236, 48:0xb32840, 49:0xc8d93a,
  52:0xf1e2c7, 54:0x293774, 56:0x7c2038, 57:0x343c83
}
const trousers = {
  2:charcoal, 3:0x312b40, 4:0x32263f, 5:charcoal, 7:0x513543, 8:0x474039, 9:charcoal,
  10:0x483939, 11:0x352b40, 12:0x423235, 13:0x455135, 14:charcoal, 15:0x232540, 16:0xede0ce,
  18:0x383035, 19:0x36333e, 20:0xf2e2d8, 21:0x232640, 22:0x543b33, 24:0x251e29,
  25:0x3c3438, 26:0x533934, 27:0x302c39, 30:0x41422b, 31:0x252437, 32:0x302936,
  37:0x28242a, 38:0x222438, 39:0x413638, 40:0x342830, 42:0x473933, 43:0x2e1f2e,
  45:0x3f3240, 46:0x27212a, 48:0x272837, 49:0x292336, 50:0x3a3240, 51:0x292d42,
  52:0x2c2232, 53:0x812c56, 54:0x171b32, 56:0x2f1c30, 57:0x242347, 58:0x322e38,
  59:0x32262b, 60:0x332841, 61:0x32242d
}
const bareChest = new Set([2,10,21,23])
const crop = new Set([3,14,25,48,51,53])
const plate = new Set([1,16,17,19,27,32,40,44,58,60,63])
const gowns = new Set([6,13,29,35,43,56,61])
const street = new Set([3,14,25,49])
const military = new Set([5,9,15,54])
const flared = new Set([3,5,8,9,12,14,18,21,22,25,26,30,39,42,45,48,51,59])
const bracers = new Set([1,2,9,10,13,16,17,19,21,27,30,32,35,40,44,51,57,58,60,63])
const skirtLengths = {
  1:.63, 2:.4, 4:.38, 6:1.085, 7:.38, 8:.91, 9:.81, 10:.533, 11:.62, 13:1.01,
  15:.59, 16:.32, 18:.37, 19:.82, 20:.87, 22:.33, 24:.985, 27:.61, 29:.41, 30:.37,
  31:.44, 32:.65, 33:.55, 37:.79, 38:.9, 40:.87, 42:.83, 43:.94, 44:.59,
  45:.53, 46:.84, 47:.58, 50:.43, 51:.5, 52:.88, 54:.35, 56:1.06, 57:.99,
  58:.87, 59:.54, 60:.39, 61:1.075, 63:.7
}
const hemlines = {
  1:0x802634, 2:0x8b2938, 4:0x22284d, 6:0x3d263f, 7:0x654155, 10:0x713833, 11:0x352739,
  13:0x8c1532, 16:ivory, 19:0x292631, 22:0x83303f, 27:0x1e3782, 29:0x772344,
  30:0x585734, 40:0x852534, 43:0x83192c, 44:0x2c4189, 50:0xc6b39c, 51:0x375091,
  56:0x382037, 57:0x293987, 58:0x891c30, 60:0x231d3f, 61:ivory
}
const satin = new Set([6,13,20,24,29,35,43,46,56,57,60,61])
const torn = new Set([1,6,7,8,10,11,13,29,40,43,47,50,58])
const legArmor = new Set([1,16,19,32,40,44,58,60,63])
const shoulderArmor = new Set([1,16,17,19,27,30,32,40,44,52,58,63])
const belts = new Set([2,3,5,7,8,9,10,12,14,18,21,22,24,25,26,27,30,31,32,33,37,38,39,42,45,48,50,51,52,53,54,59])
// Use one radial profile for a tunic, its lapels, straps and stitching. Each
// successive layer follows the rib cage instead of sitting on a flat plane.
function tailor(node,p) {
  const {hero:id,female,shirt,skin}=p
  const fitted=female && ![7,11,12,22,30,49,51].includes(id)
  const waist=fitted ? .103 : p.heavy ? .146 : .128
  const neckZ=p.anatomy.neckZ/p.anatomy.width
  const form=[
    [-.087,.151,.109],[.015,.175,.128],[.084,.154,.114],[.168,waist,fitted?.082:.091],
    [.231,waist+.009,.095],[.328,.173,.119,.014],[.397,.189,.136,.012],
    [.462,.195,.12,.009],[.509,.218,.102],[.552,.18,.088],[.579,.088,.068]
  ]
  if(bareChest.has(id)||id===50){
    for (const row of form) if(row[0]>.12&&row[0]<.53)row[2]+=.026
  }
  function cloth(a,h,d=0){
    const j=form.findIndex(row=>row[0]>=h)
    const i=j===-1?form.length-1:Math.max(1,j)
    const [b,x,z,o=0]=form[i-1],[e,x2,z2,o2=0]=form[i]
    const t=(h-b)/(e-b)
    return [(x+(x2-x)*t+d)*sin(a), h, (z+(z2-z)*t+d)*cos(a)+o+(o2-o)*t]
  }
  const exposed=bareChest.has(id)||crop.has(id)
  shaped(node,p,exposed?skin:shirt,form.slice(2).map(([y,x,z,o])=>[y,x,z,0,o]),{
    fold:exposed||plate.has(id)?0:.003,n:26
  })
  const neck=[17,58,60].includes(id)?p.ink:skin
  shaped(node,p,neck,[[.486,.121,.079],[.56,.082,.071,0,neckZ*.23],
    [.617,.058,.056,0,neckZ*.5],[.683,.056,.054,0,neckZ*.83],[.77,.068,.066,0,neckZ]])
  if([17,58,60].includes(id))band(node,p.gold,.646,.065,.064,.022,0,neckZ*.69)
  const hip=id===35 ? 0x257685 : id===29 ? 0x7a203c : id===61 ? ivory : trousers[id]??p.dark
  shaped(node,p,hip,[[-.1,.128,.091],[-.065,.17,.112,0,-.007],
    [.015,fitted?.187:.181,.133],[.099,fitted?.151:.165,.127]])
  if(crop.has(id)){
    const top=id===53 ? .508 : .552
    const low=id===48 ? .226 : .29
    patch(node,shirt,20,6,(u,t)=>cloth(tau*u,low+(top-low)*t,.007))
    patch(node,p.dark,20,1,(u,t)=>cloth(tau*u,low+.029*t,.011))
    for(const s of sides){
      tube(node,shirt,[[s*.111,.402,.129],[s*.12,.506,.091],[s*.101,.561,.042],
        [s*.11,.571,-.051],[s*.124,.448,-.099]],.022,5)
    }
  }
  if(bareChest.has(id)){
    // One surface across the sternum, pectorals and obliques; no intersecting
    // spheres on the abdomen. Fade the muscle relief at the armholes.
    const relief=(u,t)=>{
      const angle=(u-.5)*PI,h=.125+.42*t
      const x=abs(sin(angle)),pec=Math.exp(-(((h-.43)/.084)**2))
      const core=Math.exp(-(((h-.243)/.115)**2))
      const shape=.034*pec*(.39+.61*sin(PI*x))+.023*core*(.7-.3*cos(91*h))*sin(PI*x)
      return cloth(angle,h,.007+shape*cos(angle))
    }
    weave(node,skin,p.detail===false?14:32,p.detail===false?12:28,relief,62,
      (u,t)=>.91+.08*sin(PI*t)-.045*Math.exp(-(((u-.5)/.024)**2)))
  }
  if(p.coat)jacket(node,p,cloth)
  if(plate.has(id))armor(node,p,cloth)
  if(gowns.has(id))corset(node,p,cloth)
  if(belts.has(id)||bareChest.has(id)){
    biasBand(node,leather,.096,.185,.142,.07).rotation.z=id===53 ? .187 : -.079
    buckle(node,p.gold,0,.095,.146,p.heavy ? 1.19 : 1)
    if([3,5,8,9,12,14,25,26,30,39,42,48,54].includes(id)){
      const s=[3,14,30].includes(id) ? -1 : 1
      const pouch=group(node,s*.172,.011,.092)
      pouch.rotation.set(-.07,s*.59,-s*.12)
      box(pouch,leather,0,0,0,.134,.133,.066)
      box(pouch,0x84583f,0,.027,.037,.142,.064,.022)
      clasp(pouch,brass,leather,0,.006,.051,.014)
    }
  }
  accents(node,p,cloth)
  bodice(node,p,cloth)
  details(node,p,cloth)
  uniform(node,p,cloth)
  insignia(node,p)
}

function jacket(node,p,cloth){
  const {hero:id,coat,gold}=p
  const short=street.has(id)||[4,12,21,48].includes(id)
  const open=street.has(id)||id===21
  const tailored=military.has(id)
  const edge=tailored||[4,38,45,52,56,57].includes(id) ? gold : p.dark
  const collar=[24,38,46,56,57].includes(id)
  const low=open ? .244 : short ? .171 : .064
  const seam=(u,t,d)=>{
    const opening=open ? .971 : tailored ? .119 : .422
    const gap=opening+(.23-t*.49)+.17*sin(PI*t)
    const angle=gap+u*(tau-2*gap)
    const length=low-.072*sin(angle)*sin(angle)
    return cloth(angle,length+(.553-length)*t,.018+d+(open?.027:0))
  }
  const panels=p.detail===false?24:44
  weave(node,coat,panels,p.detail===false?8:15,(u,t)=>seam(u,t,0),0,
    (u,t)=>.79+.22*sin(t*PI)+.048*cos(12*PI*u))
  for(const side of [0,1]){
    const sign=side?-1:1
    weave(node,edge,3,14,(u,t)=>seam(side+sign*.014*u,t,.005*sin(PI*u)+.003),tailored?188:0)
    if(p.detail!==false)for(let j=0;j<13;j++)
      patch(node,tailored?gold:p.light,1,1,(u,t)=>seam(side+sign*(.019+.003*u),(.17+j+t*.51)/13,.004))
  }
  patch(node,edge,panels,1,(u,t)=>seam(u,.045*t,.003))
  for(const s of sides){
    const end=s*(open?.17:tailored?.041:.062)
    const lapel=[[s*.063,.559,.074],[s*.165,.535,.088],
      [s*(open?.183:.112),.418,open?.121:.163],[end,open?.287:.236,open?.095:.112]]
    if(!tailored){
      poly(node,coat,[...lapel,[s*.056,.45,.162]],[[0,1,4],[1,2,4],[2,3,4]])
      if(!open)facet(node,coat,lapel[1],lapel[3],.054,.019)
      tube(node,edge,lapel,.009,4)
      clasp(node,gold,leather,lapel[2][0],.415,lapel[2][2]+.009,.012)
    }
    if(collar){
      const tip=[s*.274,.682,-.065]
      poly(node,coat,[lapel[0],lapel[1],tip,[s*.104,.606,-.106],[s*.189,.598,.049]],
        [[0,1,4],[1,2,4],[2,3,4],[3,0,4]])
      rod(node,edge,lapel[0],tip,.009)
    }
    if(tailored||[20,24,33,45,46,52].includes(id)){
      const offset=tailored ? .433 : .151
      const run=[.174,.249,.32,.398,.483].map(h=>cloth(s*offset,h,.033))
      tube(node,edge,run,.007,5)
      for(const [x,h,z] of run)clasp(node,gold,gold,x,h,z,.013)
    }
  }
  if(tailored){
    band(node,p.ink,.558,.118,.109,.106)
    band(node,gold,.612,.107,.107,.013)
  }
  if([4,31].includes(id)){
    facet(node,crimson,[0,.57,.121],[.047,.217,.139],.049,.05)
    clasp(node,gold,crimson,0,.52,.156,.044)
  }
}

function armor(node,p,cloth) {
  const {hero:id,gold,light,shirt,dark,gem}=p
  const metal=id===58 ? 0x52555b : id===1 ? 0x544956 : id===60 ? 0x453b59 : shirt
  const trim=id===58 ? 0x999798 : gold
  for(let i=0;i<3;i++){
    const h=.135+i*.067
    const panel=(u,t,d)=>{
      const a=(u-.5)*tau
      return cloth(a,h+.075*t+.074*abs(sin(a)),.019+.012*(1-t)+d)
    }
    weave(node,i===2 ? metal : dark,p.detail===false?16:24,p.detail===false?2:5,(u,t)=>panel(u,t,.004*sin(PI*t)),188,
      (u,t)=>.74+.27*sin(PI*t)+.09*cos(u*tau*4))
    patch(node,trim,16,1,(u,t)=>panel(u,t*.14,.003))
  }
  for(const s of sides){
    const end=[s*.221,.519,.059]
    facet(node,metal,[0,.279,.136],end,.107,.066)
    facet(node,metal,[s*.018,.336,.186],[s*.16,.565,.054],.088,.031)
    tube(node,trim,[[0,.322,.175],[s*.107,.354,.165],[s*.171,.427,.135],end],.013,5)
    facet(node,light,[s*.072,.523,.127],[s*.208,.513,.079],.022,.022)
    if(id===58){
      facet(node,0x39ef94,[0,.404,.217],[s*.153,.501,.163],.032,.009)
      facet(node,0x39ef94,[s*.111,.416,.182],[s*.032,.484,.201],.024,.019)
    }
  }
  facet(node,trim,[0,.56,.107],[0,.267,.162],.049,.067)
  if([16,17,27,32,44,60].includes(id))clasp(node,trim,gem,0,.443,.189,.05)
  band(node,trim,.575,.111,.095,.037)
  if(id===16)facet(node,crimson,[0,.578,.107],[.036,.358,.216],.031,.018)
}

function corset(node,p,cloth) {
  const {hero:id,gold,dark,primary}=p
  const accent=id===13 || id===43 ? 0xb62e42 : id===61 ? brass : primary
  const diagonal=id===61 || id===6
  const trim=[13,43].includes(id)?0xbd784b:gold
  for(const s of sides){
    const seam=(u,t,d)=>{
      const a=s*(.105+u*1.81+.086*sin(PI*t))
      const low=.029+.112*sin(a)**2
      return cloth(a,low+(.447+.041*sin(a*4)**2-low)*t,d)
    }
    patch(node,s<0&&diagonal ? accent : dark,9,6,(u,t)=>seam(u,t,.013))
    patch(node,trim,9,1,(u,t)=>seam(u,.974+.026*t,.018))
    tube(node,trim,[0,.23,.51,.72,.94].map(t=>seam(.37*t,t,.021)),.009,4)
    facet(node,accent,[s*.047,.179,.112],[s*.194,.448,.096],.036,.074)
    for(let i=0;i<3;i++){
      facet(node,trim,[s*.011,.181+.041*i,.121+.017*i],[s*.147,.334+.057*i,.102],.015,.024)
    }
    const shoulder=s<0&&diagonal ? accent : trim
    facet(node,shoulder,[0,.471,.152],[s*.175,.554,.088],.038,.014)
    if(id===61){
      band(node,gold,.586,.094,.081,.04)
      facet(node,gold,[s*.043,.565,.076],[s*.133,.263,.102],.04,.064)
    }
  }
  clasp(node,gold,p.gem,0,.43,.163,.038)
}

function details(node,p,cloth) {
  const {hero:id,primary,gold,light}=p
  const strap=(s,color,start=.15)=>{
    const width=id===2||id===23||id===50?.307:.209
    const curve=(u,t,d)=>cloth(s*(-1.128+1.86*t+width*u),start+(.553-start)*t,d+.004*sin(PI*u))
    const lift=id===50?.071:.045
    weave(node,color,4,12,(u,t)=>curve(u,t,lift))
    weave(node,gold,1,12,(u,t)=>curve(u*.096,t,lift+.003),188)
    if(p.detail!==false)for(const t of [.178,.383,.766,.886])clasp(node,gold,p.dark,...curve(.5,t,lift+.005),.009)
  }
  if([2,5,8,10,14,23,26,30,39,40,42,50,51].includes(id))strap(1,id===40?crimson:leather)
  if([2,10,23,50].includes(id))strap(-1,leather,.2)
  if([22,39,42,44,51].includes(id)){
    const scarf=id===22 || id===42 ? crimson : id===39 ? 0x97913c : primary
    gorget(node,p,scarf)
    if(id!==44)facet(node,scarf,[-.028,.608,.131],[.042,.331,.211],.117,.019)
  }
  if([8,22,25,26,30,39].includes(id)){
    const ammo=group(node,-.081,.069,.137)
    ammo.rotation.z=-.13
    for(let i=0;i<2;i++){
      const x=-i*.045
      rod(ammo,leather,[x,-.06,0],[x,.041,0],.021)
      rod(ammo,[8,25,30,39].includes(id) ? p.gem : gold,[x,-.045,0],[x,.034,0],.023)
      rod(ammo,brass,[x,.034,0],[x,.069,0],.019,.009)
    }
  }
  if(id===0){
    for(let i=0;i<7;i++){
      const h=.035+i*.074
      biasBand(node,i%2 ? light : 0xa98968,h,.188,.153,.079).rotation.z=(i%2 ? 1 : -1)*.213
    }
    facet(node,gold,[0,.498,.14],[0,.143,.176],.133,.071)
    facet(node,p.gem,[0,.442,.192],[0,.246,.199],.072,.055)
  }
  if(id===11)for(const s of sides)rod(node,0xbe5987,[s*.067,.233,.126],[-s*.067,.352,.177],.016)
  if(id===53||id===49){
    for(const s of sides)rod(node,primary,[s*.065,.325,.161],[-s*.054,.436,.16],.013)
    if(id===53)clasp(node,brass,p.ink,0,.397,.168,.038)
  }
  if(id===58)band(node,0x474750,.068,.165,.143,.111)
  if([4,16,19,29,35,43,49,56,57,60,61].includes(id)){
    const metal=id===49 ? 0xbc54c8 : gold
    const core=id===61 ? 0x794830 : id===49 ? 0x302133 : p.dark
    band(node,core,.109,.17,.132,.06)
    for(const s of sides){
      const path=[[s*.139,.172,.062],[s*.093,.125,.117],[0,.057,.157]]
      tube(node,metal,path,.013,5)
      facet(node,id===61 ? ivory : primary,[s*.137,.138,.084],[s*.233,-.071,.108],.057,.02)
    }
    clasp(node,metal,id===49 ? light : p.gem,0,.069,.157,.038)
  }
  if([9,15,22,30,32,37,38,46,54,59].includes(id)){
    const fabric=id===46 || id===59 ? 0x6f263e : id===30 ? 0x4b4a2c : p.coat??p.dark
    band(node,fabric,.565,.132,.121,.09)
    band(node,gold,.604,.131,.12,.013)
    for (const s of sides) {
      const seam=[[s*.117,.572,.093],[s*.13,.482,.132],[s*.077,.395,.181],[s*.033,.347,.168],[0,.313,.152]]
      tube(node,gold,seam,.008,5)
      facet(node,fabric,seam[0],seam[2],.052,.033)
    }
    clasp(node,gold,p.gem,0,.511,.148,.034)
  }
  if(street.has(id)){
    const color=streetBand(id)
    const knot=group(node,.156,.117,.083)
    ball(knot,color,.008,.007,0,.052,.044,.052)
    for(const s of sides){
      const length=s<0 ? .127 : .194
      patch(knot,color,2,5,(u,t)=>[.021+.107*t+.077*u*s+.05*sin(t*5),-length*t-.09*u*t*t,-.021-s*.14*t-.23*t*t])
      tube(node,p.dark,[[s*.172,.526,.033],[s*.07,.57,.069],[s*.022,.51,.119],[s*.022,.411,.173]],.007)
    }
    if(id===14||id===25)clasp(node,brass,color,.075,.135,.161,.026)
  }
  if(id===50){
    for(const s of sides){
      const offset=s*.037
      tube(node,0x927260,[[offset,.524,.123],[-s*.081,.438,.191],[s*.051,.396,.182],[-offset,.257,.138]],.014,4)
      for(let i=0;i<4;i++)rod(node,leather,[s*.054,.423-.034*i,.177],[-s*.032,.378-.034*i,.181],.006)
    }
  }
}
function streetBand(id) {
  return ({3:0xd4396d,14:0x69a9d4,25:0xe5f711,49:0xaf3baa})[id]
}

function drape(node,p) {
  const {hero:id,gold,light,dark}=p
  const length=skirtLengths[id]
  if(!length)return
  const cloth=hemlines[id]??p.coat??p.primary
  const pleats=id===4 || id===16
  const full=[4,6,7,11,16,56,61].includes(id)
  const raincoat=[8,9,24,37,38,42,46,52].includes(id)
  const flare=pleats ? .209 : satin.has(id) ? .261 : raincoat ? .21 : .151
  const gap=full ? 0 : id===13 || id===43 ? .55 : raincoat ? .812 : .768
  const panels=pleats ? 14 : torn.has(id) ? 9 : 8
  const split=(u,t,d)=>{
    const edge = gap*(.239+.761*t)
    const a=edge+u*(tau-2*edge)+(id===61 ? .874 : -.135)*t
    const folds=sin(u*PI*panels)**2
    const bottom=t*t
    const wave=bottom*(folds*(pleats?.043:.023)+.017*cos(5*a))
    const rx=.167+flare*t+wave+d
    const rz=.129+(.046+flare*.478)*t+wave+d+([4,7].includes(id)?.047*bottom:0)
    let y=.152-t*length
    if(torn.has(id))y-=bottom*folds*.096
    if(!full)y+=bottom*Math.max(0,cos(a))*length*.54
    if(id===61)y+=bottom*.014*sin(a-.4)
    return [sin(a)*rx,y,cos(a)*rz-.058*bottom]
  }
  const cuts=p.detail===false?4:8,steps=p.detail===false?4:length>.7?12:7
  weave(node,dark,panels*cuts,steps,(u,t)=>split(u,t,0),0,
    (u,t)=>.74+.17*t+.12*sin(u*PI*panels)**2)
  if(p.detail!==false){
    weave(node,cloth,panels*cuts,2,(u,t)=>split(u,1,-.012*t))
    if(!full)for(const side of [0,1])
      weave(node,cloth,2,steps,(u,t)=>split(side,t,-.012*u))
  }
  for(let j=0;j<panels;j++){
    let fabric=cloth
    if(id===61)fabric=[ivory,0xd1a976,0xf7e7c9][j%3]
    if(id===56||id===43)fabric=j%2 ? p.primary : p.dark
    if(id===6)fabric=j%3 ? p.dark : 0x782954
    if(id===57)fabric=[p.primary,ivory,p.dark][j%3]
    const panel=(u,t,d)=>split((j+.028+.944*u)/panels,t,d)
    if(id===4){
      weave(node,ivory,6,4,(u,t)=>{
        const [x,y,z]=panel(u,.81+.17*t,-.021)
        return [x,y-.064*t-.024*t*sin(PI*u)**2,z]
      })
    }
    if(id===7&&j===0)for(const s of sides){
      weave(node,0xc24a7b,3,7,(u,t)=>panel(.418+.122*u+s*(t-.5)*.64,.369+.449*t,.017))
    }
    weave(node,fabric,cuts,steps,(u,t)=>panel(u,t*.981,.01),0,
      (u,t)=>.72+.19*sin(PI*u)+.13*sin(.74*PI*t)+.049*cos(7*t+j))
    if(p.detail!==false&&satin.has(id))
      weave(node,id===61?gold:p.light,2,steps,(u,t)=>panel(.06+.021*u,t*.976,.012),id===61?188:0)
    if([4,16,19,24,38,44,54,56,57,60,61].includes(id)){
      patch(node,gold,cuts,1,(u,t)=>panel(u,.907+t*.035,.014))
    }
    if([6,13,29,43,56,61].includes(id)){
      const a=(j+.5)*tau/panels
      const metal=id===61||id===56 ? gold : light
      facet(node,metal,panel(.456,.32,.036),panel(.557,.97,.028),.029,.024,[sin(a),0,cos(a)])
    }
  }
  if(id===57){
    for(let j=0;j<4;j++){
      const panel=(u,t,d=0)=>{
        const a=-.84+.432*j+.654*u-.489*t
        const radius=.176+.152*t+.029*sin(u*PI)+d
        return [radius*sin(a),.112-(.624+.075*j-.157*u)*t-.091*t*t*sin(PI*u),radius*cos(a)]
      }
      weave(node,j%2?ivory:p.primary,8,9,panel)
      weave(node,gold,8,2,(u,t)=>panel(u,.96+.04*t,.006),188)
    }
  }
  if(id===61)silkTrain(node,p)
  if(id===6||id===56){
    // Overlapping panels with graduated lengths form the outer skirt.
    for(let j=0;j<3;j++){
      const silk=id===6?[0x401d3e,0x78234b,0x942d61][j]:j===1?p.primary:p.dark
      const fold=(u,t,d)=>{
        const a=(u-.5)*1.58+(j-1)*.71-.78*t
        const radius=.182+.18*t+.041*sin(PI*t)+.022*t*sin(10*u+3*t)+d
        const length=.45+.202*j-.284*u
        return [radius*sin(a),.124-t*length-t*t*.187*sin(PI*u)**.71,radius*.885*cos(a)+.021*t]
      }
      weave(node,silk,9,6,(u,t)=>fold(u,t,j*.007))
      weave(node,id===6?0x57273e:gold,9,1,(u,t)=>fold(u,.963+.037*t,j*.007+.004),id===6?0:188)
    }
  }
  if(!full&&[1,2,10,19,27,40,44,51,57,58].includes(id)){
    const panel=(u,t,d)=>[(u-.5)*(.16+t*.08)+.03*sin(t*PI),
      .113-t*(length*(id===57 ? .883 : .831))-.128*t*t*sin(PI*u),.14+(id===44?.078:.129)*t+.067*t*t+d]
    patch(node,id===19 ? crimson : cloth,6,5,(u,t)=>panel(u,t,0))
    for(const i of [0,1])tube(node,gold,[0,.354,.703,.98].map(t=>panel(i,t,.002)),.009,4)
    facet(node,id===57 ? ivory : gold,panel(.5,.108,.012),panel(.5,.778,.018),.054,.031)
  }
}

function legs(r,p,i,s) {
  const {hero:id,anatomy:a,gold,dark,skin,primary}=p
  const thigh=fit(r.legs[i],a.width,a.leg), shin=fit(r.knees[i],a.width,a.leg)
  const ink=trousers[id]??dark
  const boots=id===16||id===20 ? ivory : id===53||id===48||id===42 ? leather : dark
  const armor=legArmor.has(id), wide=flared.has(id)
  const shorts=[4,7,16,53].includes(id)
  if([6,56,61].includes(id)){
    const lining=id===61 ? 0xe2bc82 : primary
    // The inner fabric travels with each step beneath the floor-length dress.
    loft(thigh,lining,[[-.462,.09,.119,0,-.038],[-.224,.072,.089],[-.024,.063,.063]],8)
    loft(shin,lining,[[-.463,.134,.167,0,-.059],[-.234,.116,.133,0,-.036],[.047,.088,.11]],8)
    band(shin,gold,-.421,.139,.172,.027,0,-.06)
    return
  }
  if(id===33){
    walker(thigh,shin,p,s)
    for(const joint of [thigh,shin]){
      rod(joint,leather,[0,0,0],[0,-.41,0],.047,.036,7)
      rod(joint,gold,[s*.036,-.011,.031],[s*.028,-.405,.021],.013)
      band(joint,gold,-.057,.068,.068,.058)
      band(joint,gold,-.368,.058,.06,.043)
    }
    clasp(shin,steel,brass,0,0,.052,.058)
    return
  }
  if(id!==53){
    const trouser=id===10||id===47||shorts ? skin : ink
    shaped(thigh,p,trouser,[[-.463,.021,.026,0,.011],[-.44,.052,.058,0,.012],
      [-.409,.062,.071,0,.013],[-.366,.063,.071,-.003*s,.008],[-.303,.073,.079,-.005*s,.003],
      [-.226,.08,.091,0,-.004],[-.123,.093,.102,0,-.005],[-.045,.101,.107],[.04,.087,.089]],{side:s})
  }
  greaves(thigh,shin,p,s)
  legCut(thigh,shin,p,s)
  if(id===15){
    bladeLeg(thigh,shin,p,s)
    const steelTip=0xb9c7df
    for(const side of sides){
      facet(shin,side===1 ? gold : steelTip,[0,.046,.024],[s*.009,-.539,.041],.069,.069,[0,0,side])
    }
    rod(shin,steelTip,[0,.01,0],[s*.014,-.537,.05],.065,.002,5)
    clasp(shin,gold,0x2a3b54,0,0,.071,.076)
    facet(thigh,gold,[0,-.087,.105],[0,-.342,.08],.044,.032)
    return
  }
  if(id===53){
    const end=s===1 ? -.397 : -.182
    if(s===-1)loft(thigh,skin,[[-.454,.061,.068,0,.014],[-.361,.073,.077],[-.175,.084,.091]],10)
    const stripe=(u,t,d)=>{
      const h=.028+(end-.028)*t, r=.109-.016*t*t+d
      return [r*sin(u*tau),h,(r+.008)*cos(u*tau)+.008*t]
    }
    loft(thigh,ink,[[end-.012,.094,.105,0,.008],[-.079,.108,.118],[.023,.108,.113],[.049,.075,.071]],12)
    for(let j=0;j<9;j++){
      patch(thigh,0xd25a8b,2,4,(u,t)=>stripe((j+.22*u)/9,t,.006))
    }
    band(thigh,leather,end+.007,.103,.114,.047,0,.007)
  }else if(wide||shorts||id===10){
    const end=id===7?-.305:id===4?-.238:shorts?-.182:id===10?-.212:-.415
    const radius=wide ? .123 : id===7?.112:.105
    shaped(thigh,p,ink,[[end,.081,.092,0,.013],[end+.055,radius,radius+.004,0,.019],
      [end+.113,radius-.01,radius,0,-.002],[-.027,radius,radius+.018],[.028,.103,.107]],
      {side:s,fold:wide?.01:.004,n:22})
    band(thigh,wide ? dark : leather,end+.009,.093,.103,.051,0,.017)
    if([3,14,25,30,42].includes(id)){
      const pouch=group(thigh,s*.092,-.164,.032)
      pouch.rotation.y=s*1.15
      box(pouch,id===30 ? p.primary : dark,0,0,0,.142,.162,.081)
      box(pouch,id===14 ? p.light : gold,0,.048,.041,.128,.016,.019)
    }
    if(id===14||id===25||id===3){
      const accent=id===3 ? 0x99615d : streetBand(id)
      facet(thigh,accent,[-s*.06,-.298,.124],[s*.064,-.21,.086],.013,.009)
      facet(thigh,accent,[-s*.055,-.303,.124],[s*.044,-.379,.125],.009,.009)
    }
  }
  const tall=[4,16,54,58].includes(id)
  if(tall){
    loft(thigh,ink,[[-.443,.063,.071,0,.011],[-.232,.089,.093]],10)
    band(thigh,gold,-.229,.094,.096,.018)
  }
  const sneaker=[7,25,49].includes(id)
  if(id===53)band(shin,leather,-.019,.074,.084,.088,0,.008)
  const bareCalf=[7,10,12,22,25,47,49].includes(id)
  shaped(shin,p,bareCalf?skin:id===20?ivory:sneaker?ink:boots,
    [[-.46,.046,.056],[-.409,.052,.059],[-.352,.046,.055,0,-.011],[-.277,.051,.063,0,-.015],
      [-.204,.065,.077,-s*.004,-.021],[-.147,.074,.082,-s*.005,-.021],[-.095,.074,.078,0,-.01],
      [-.055,.066,.071],[0,.062,.071,0,.01],[.034,.051,.058,0,.009],[.057,.019,.022]])
  if(bareCalf&&id!==47){
    const low=id===49?-.316:id===7||id===25?-.202:-.155
    shaped(shin,p,boots,[[-.447,.056,.061],[-.337,.057,.068,0,-.011],
      [low,.08,.091,0,-.018]],{fold:.004,side:s})
    rim(shin,p,p.primary,low,.086,.097,.033,0,-.018,0)
  }
  if(id===47)for(let j=0;j<5;j++)
    biasBand(shin,j%2?0xbfa18a:0xd4bfaa,-.204-j*.044,.071-j*.004,.081-j*.005,.057,0,-.01).rotation.z=s*.25
  if(!bareCalf)rim(shin,p,armor||tall ? gold : leather,-.095,.083,.088,.038,0,-.012,armor||tall?188:0)
  if(armor){
    loft(shin,id===16 ? ivory : p.ink,[[-.408,.069,.074],[-.099,.088,.103,0,-.009],[.009,.093,.082]],8)
    facet(shin,gold,[0,.034,.071],[0,-.393,.079],.087,.048)
    facet(shin,shirts[id]??primary,[0,.007,.089],[0,-.365,.097],.071,.049)
    facet(shin,gold,[0,.106,.073],[0,-.111,.143],.072,.049)
    for(const side of sides){
      facet(shin,p.light,[side*.068,.053,.072],[side*.046,-.27,.056],.026,.036)
    }
  }else if(id===20){
    loft(shin,ivory,[[-.458,.151,.132,0,.03],[-.316,.089,.078],[-.141,.081,.085],[.041,.072,.078]],10)
    facet(shin,0xd9bba8,[0,-.038,.079],[0,-.463,.168],.043,.021)
  }else if(id===0){
    for(let j=0;j<5;j++)band(shin,j%2 ? p.light : 0xb08d75,-.043-j*.072,.088,.09,.081)
  }else if(!satin.has(id)&&id!==47){
    const cuff=id===53 || id===7 ? primary : id===49 ? 0xc383dc : id===25 ? 0xe8d933 : gold
    band(shin,boots,-.341,.074,.085,.079)
    band(shin,cuff,-.291,.078,.08,.029)
    if([2,5,7,12,22,25,48,49].includes(id)){
      for(let j=0;j<3;j++){
        const h=(bareCalf?-.21:-.137)-j*.045
        rod(shin,cuff,[-.048,h,.067],[.048,h-.03,.068],.008,.007,4)
        rod(shin,cuff,[.048,h,.067],[-.048,h-.03,.068],.008,.007,4)
      }
    }
  }
  const shoe=group(fit(r.feet[i],a.width,a.leg),0,-.113,0)
  shoe.rotation.y=s*.115
  const heel=satin.has(id)||tall
  const wideBoot=id===0||sneaker
  if(wideBoot)shoe.scale.set(1.36,1.22,1.22)
  if(id===0)shoe.scale.set(1.61,1.98,1.66)
  if(id===47)ratFoot(shoe,p,s)
  else bootsAt(shoe,p,s,boots,armor,tall,sneaker,heel)
}

function shoulder(node,p,s) {
  const {hero:id,primary,gold,light,dark}=p
  const normal=[s*.64,.3,.74]
  if([2,21,37].includes(id)||id===40&&s===-1){
    const fur=id===2 ? 0xe8d9ba : id===40 ? 0x988578 : id===21 ? 0x514680 : 0x302834
    pelt(node,fur,id===37?crimson:light,.197)
  }else if(shoulderArmor.has(id)||id===10&&s===1){
    const large=[1,10,17,27,32,44,58,63].includes(id)
    const color=id===1||id===58 ? 0x48434a : id===16||id===52 ? ivory : primary
    const shell=group(node,s*.021,0,0)
    shell.scale.setScalar(large ? 1.105 : .91)
    pauldron(shell,p,s)
    if(large&&p.detail!==false)shieldCap(shell,p,s)
    for(let j=large ? 2 : 1;j>=0;j--){
      const h=.027-.071*j
      loft(shell,j===0 ? color : dark,[[h-.047,.136,.14,s*.036],[h+.012,.128,.123,s*.034],[h+.091,.061,.072,s*.018]],8)
      band(shell,gold,h-.039,.144,.148,.019,s*.033)
    }
    if([1,10,19,58,63].includes(id)){
      for(let i=0;i<3;i++){
        const start=[s*(.122-.048*i),.027,.08-i*.043]
        const tip=[s*(.261-.099*i),.106+i*.078,.096-i*.08]
        rod(shell,id===19 ? brass : steel,start,tip,.071,.002,5)
      }
    }else{
      facet(shell,gold,[0,-.095,.132],[s*.195,.117,.093],.056,.041,normal)
      clasp(shell,gold,light,s*.078,-.03,.149,.03)
    }
  }else if(military.has(id)){
    band(node,gold,.016,.103,.105,.053,s*.009)
    for(let j=-2;j<=2;j++){
      const x=s*(.113-.012*abs(j)),z=.032*j
      rod(node,gold,[x,.007,z],[x+s*.008,-.062+.009*abs(j),z],.011,.007,4)
    }
  }else if([6,13,29,43,56,57].includes(id)){
    for(let j=0;j<3;j++){
      facet(node,j%2 ? dark : primary,[0,-.098,.076],
        [s*(.17-.019*j),.121-.08*j,.037-j*.032],.056,.031,normal)
    }
  }
}

function arms(r,p,i,s) {
  const {hero:id,anatomy:a,shirt,coat,skin,primary,gold,light,dark}=p
  const k=a.width*(p.heavy ? 1.099 : 1)
  const upper=fit(r.arms[i],k,a.arm), forearm=fit(r.elbows[i],k,a.arm)
  const hand=fit(r.hands[i],k,k)
  const bulky=street.has(id)||id===11
  const bare=[2,6,10,12,13,21,23,29,30,35,39,40,43,50,51,53,61].includes(id)||id===59&&s===-1
  const color=bare ? skin : coat??shirt
  shaped(upper,p,color,[[-.318,.021,.022,0,-.006],[-.296,.047,.051,0,-.004],
    [-.266,.055,.056],[-.222,.056,.06,0,-.005],[-.159,.068,.072,0,.002],[-.098,.067,.069,0,.003],
    [-.045,.078,.08,s*.004],[.009,.074,.075,-s*.009],[.047,.057,.056,-s*.023],[.062,.023,.025,-s*.037]],
    {side:s,fold:bare?0:.003})
  if(bulky){
    const low=street.has(id) ? -.066 : .026
    shaped(upper,p,coat,[[-.28,.074,.091],[-.238,.125,.129],[-.139,.116,.119],
      [low,.104,.093],[low+.044,.082,.078]],{fold:.009,side:s,n:22})
    band(upper,dark,-.249,.109,.123,.06)
    for(let j=0;j<2;j++){
      const a=j===1 ? -.177 : -.098
      biasBand(upper,id===49?dark:light,a,.124,.129,.023).rotation.z=s*.265
    }
  }else if([5,8,18,20,31,42,48,52,54].includes(id)){
    band(upper,id===8||id===52?ivory:light,-.204,.087,.092,.072)
  }else if(id===0||id===7||id===12){
    for(let j=0;j<4;j++)band(upper,j%2?light:primary,-.047-j*.06,.074,.076,.061)
  }else if(id!==41){
    band(upper,bracers.has(id)?gold:dark,-.175,.077,.074,.032)
  }
  shoulder(upper,p,s)
  const bracer=bracers.has(id)
  const wrap=[0,7,12,39,42,47].includes(id)
  const sleeve=bracer ? dark : wrap ? ivory : bulky||[5,8,18,20,31,42,48,52,54].includes(id)?skin:color
  shaped(forearm,p,sleeve,[[-.286,.035,.038],[-.254,.042,.043],[-.221,.044,.047,-s*.002],
    [-.144,.052,.056,-s*.004],[-.086,.062,.064,-s*.003],[-.048,.065,.066],
    [-.014,.058,.06,0,-.002],[.02,.053,.054,0,-.003],[.049,.022,.023,0,-.004]],{side:s})
  if([6,11,24,56,57,61].includes(id)){
    const silk=id===61 ? ivory : coat??primary
    shaped(forearm,p,silk,[[-.243,.123,.139,0,-.059],[-.149,.099,.098,0,-.026],[-.032,.071,.079],[.01,.068,.073]],{fold:.004,side:s})
    band(forearm,gold,-.229,.127,.14,.021,0,-.057)
    if(id===61)stole(hand,p,s)
    else facet(forearm,silk,[s*.06,-.062,-.026],[s*.084,-.43,-.357],.12,.064,[s*.92,.011,.2])
  }else if(wrap){
    for(let j=0;j<4;j++)biasBand(forearm,j%2 ? light : ivory,-.032-j*.052,.072-j*.005,.073-j*.005,.05).rotation.z=.16*s
  }else if(bracer){
    const enamel=id===1||id===58 ? steel : primary
    band(forearm,gold,-.031,.078,.081,.029)
    band(forearm,gold,-.217,.062,.066,.031)
    facet(forearm,enamel,[s*.036,.042,.063],[s*.044,-.246,.054],.074,.033,[s*.53,0,.91])
    facet(forearm,gold,[s*.051,-.012,.083],[s*.047,-.211,.071],.021,.028)
  }else{
    band(forearm,dark,-.195,.058,.06,.086)
    band(forearm,gold,-.231,.061,.063,.017)
  }
  armCut(upper,forearm,p,s)
  sleeves(upper,forearm,p,s)
  const palm=bare||[7,11,12,20,22,31,52].includes(id) ? skin : dark
  grasp(hand,p,s,palm)
}

export function sculptBody(r,palette) {
  const id=palette.hero
  const p={...palette,anatomy:r.shape,shirt:shirts[id]??palette.dark,coat:jackets[id]}
  const {width,torso,leg}=r.shape
  // Collar and spine plate move with the mantle, including on figures without a cape.
  const collar=fit(r.back,width,torso)
  mantle(r.back,p)
  band(collar,p.coat??p.dark,.062,.157,.078,.078,0,.048)
  band(collar,p.gold,.092,.163,.08,.014,0,.046)
  if([28,55].includes(id)){robot(r,p);return}
  if([34,36,62,65].includes(id)){beast(r,p);return}
  const body=fit(r.body,width,torso)
  tailor(body,p)
  const hem=fit(r.skirt,width,leg)
  drape(hem,p)
  train(hem,p)
  tassets(hem,p)
  if(id===17)spirit(hem,p)
  if(id===23)crab(r,p)
  if(id===29)coils(r,p)
  if(id===35)mermaid(hem,p)
  if(id===41)aircraft(r,p)
  for(const [i,s] of sides.entries()){
    if(![17,23,29,35,41].includes(id)) legs(r,p,i,s)
    arms(r,p,i,s)
  }
}
