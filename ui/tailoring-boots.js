import {group,loft,rod,tube} from './mini.js'
import {brass,charcoal,leather,sides,tau} from './cuts.js'
import {dye,rim,shaped,weave} from './tailoring-surface.js'

const {abs,cos,sin,PI}=Math
const rubber=0x28232d,canvas=0xe1d6ca

// Sections run heel to toe. A longitudinal last gives the instep and toe box
// separate heights, with a raised arch only on shoes that have a built heel.
export function bootsAt(shoe,p,s,boots,armor,tall,sneaker,heel){
  const {hero:id,primary,gold,dark}=p
  const work=[5,8,10,12,18,21,22,26,30,39,42,45,48,50,51,59].includes(id)
  const iron=armor||[0,2,10,27,57].includes(id)
  const plate=id===1||id===58?0x746f78:gold
  const toe=id===49?0x8865b9:sneaker?primary:id===0?brass:boots
  const accent=id===7?0xc34a94:id===25?0xd7d531:id===49?0xe4d3ee:work?leather:plate
  const detail=p.detail!==false, n=detail?20:10
  const last=[
    [-.085,.028,.106],[-.073,.051,.134],[-.044,.061,.158],
    [.003,.06,.165],[.036,.058,.154],[.068,.061,.122],
    [.095,.068,.099],[.125,.069,.082],[.16,.066,.073],
    [.185,heel?.042:.056,.064],[.202,heel?.022:.038,.054],[.211,.013,.042]
  ]
  const arch=z=>heel?.052/(1+Math.exp(53*(z-.06))):.005*Math.exp(-((z-.035)**2)/.001)
  const welt=z=>arch(z)+.003+Math.max(0,z-.161)*.18
  const thick=sneaker?.032:work?.024:.018
  const ribs=last.map(([z,w])=>[z,w,.02])
  const lastPoint=(j,a,sole,lift=0)=>{
    const [z,w,h]=last[j],bottom=welt(z)
    const height=sole?thick:h-bottom-thick*.82
    const r=cos(a)
    const y=bottom+(sole?0:thick*.82)+height*(.5+.5*Math.sign(r)*abs(r)**(sole?.3:.66))
    const x=(w+(sole?.004:0))*Math.sign(sin(a))*abs(sin(a))**.77-s*.008*Math.max(z,0)/.211
    return [x+lift*sin(a),y+lift*cos(a),z]
  }
  for(const sole of [true,false]){
    const mesh=loft(shoe,sole?(sneaker&&id!==7?canvas:rubber):toe,ribs,n)
    const g=mesh.geometry,pos=g.attributes.position,shade=[]
    for(let i=0;i<pos.count;i++){
      const j=i<last.length*n?Math.floor(i/n):i<(last.length+1)*n?0:last.length-1
      const a=(.5-i%n/n)*tau
      pos.setXYZ(i,...lastPoint(j,a,sole))
      shade.push(.87+.16*cos(a)+.06*sin(PI*j/(last.length-1)))
    }
    g.computeVertexNormals()
    dye(mesh,sole?0:id===0?188:0,i=>shade[i])
  }
  if(heel){
    shaped(shoe,p,boots,[[0,.024,.026,0,-.05],[.009,.026,.029,0,-.05],
      [.036,.028,.029,0,-.043],[.066,.05,.052,0,-.027]],{section:.74,n:12})
    rim(shoe,p,plate,.009,.026,.029,.009,0,-.049)
  }
  if(!detail)return
  if(work||sneaker){
    for(let j=0;j<(id===42?2:4);j++){
      const z=.04+.019*j,h=.151-.019*j
      for(const v of sides){
        const start=[v*.036,h-.009,z]
        rod(shoe,gold,[v*.035,h-.019,z],start,.009,.008,7)
        tube(shoe,accent,[start,[0,h-.002,z+.009],[-v*.036,h-.025,z+.018]],.0045,5)
      }
    }
    for(const v of sides){
      if(id!==42)tube(shoe,accent,[2,3,4,5,6,7].map(j=>lastPoint(j,v*1.32,false,.002)),.003,5)
      for(let j=0;j<4;j++){
        const z=-.057+j*.063
        const tread=group(shoe,v*.037,welt(z)+.008,z)
        tread.rotation.y=v*.22
        shaped(tread,p,charcoal,[[-.008,.027,.013],[.006,.031,.017]],{n:8,section:.52,hard:true})
      }
    }
  }
  if(iron||tall||sneaker||heel){
    const start=iron?6:7
    const cap=(u,t,d)=>lastPoint(start+Math.round((11-start)*t),(u-.5)*3.55,false,d)
    weave(shoe,iron?plate:sneaker?id===7?charcoal:canvas:dark,12,11-start,
      (u,t)=>cap(u,t,.004),iron?188:0)
    tube(shoe,iron?dark:accent,Array.from({length:9},(_,i)=>cap(i/8,0,.006)),.004,6)
    if(iron)for(const v of sides){
      tube(shoe,boots,[4,5,6,7,8].map((j,i)=>lastPoint(j,v*(1.31-.24*i),false,.008)),.007,5)
    }
  }
}

export function ratFoot(node,p,s){
  const skin=0xa77676
  shaped(node,p,skin,[[.006,.05,.099,0,.053],[.041,.066,.11,0,.047],
    [.073,.055,.077,0,.019],[.141,.042,.05]],{finish:62})
  for(let j=-1;j<=1;j++){
    const x=j*.055
    shaped(node,p,skin,[[.004,.018,.032,x,.159],[.028,.023,.049,x,.14],
      [.051,.021,.038,x*.8,.113],[.059,.011,.023,x*.7,.095]],{finish:62,n:10})
    rod(node,0xc6b9aa,[x,.031,.168],[x*1.26,.005,.23-.02*abs(j)],.014,.001)
  }
}
