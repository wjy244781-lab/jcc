import {rod,tube} from './mini.js'

const tau=2*Math.PI
const sides=[-1,1]

// A convex hammered plate. Derive the shadowed bevel and upper highlight
// from the very same perimeter, including for the mirrored cheek guards.
function plate(s,d,color,rim,path,crown=.038){
  const pts=path.map(([x,y,z])=>[x*d,y,z])
  const n=pts.length
  const centre=[0,1,2].map(k=>pts.reduce((v,p)=>v+p[k]/n,0))
  const rows=[[1,-.031],[1,0],[.92,.027],[.81,.034],[.018,crown]]
    .map(([t,lift])=>pts.map(pt=>pt.map((x,k)=>centre[k]+(x-centre[k])*t+(k===2?lift:0))))
  const shell=s.skin(color,rows)
  s.paint(shell,188,i=>{
    const row=Math.floor(i/n),corner=i%n
    return [[.48,.78,1.17,.93,.76][row]+.23*(pts[corner][1]-centre[1]),row===2?.13:0]
  })
  if(rim)tube(s.root,rim,[...rows[2],rows[2][0]],.016,5)
}

// The reflected horizon follows the lens rather than a flat decal.
export function glass(s,x,y,z,w,h,depth,color,hot=false){
  const n=s.detail?28:14,m=s.detail?8:5
  const shape=s.skin(color,Array.from({length:m+1},(_,j)=>{
    const r=.007+j/m*.993
    return Array.from({length:n},(_,i)=>{
      const a=tau*i/n
      return [x+w*Math.sin(a)*r,y+h*Math.cos(a)*r,z+depth*Math.sqrt(1-.988*r*r)]
    })
  }))
  s.paint(shape,hot?255:0,i=>{
    const a=tau*(i%n)/n,r=Math.floor(i/n)/m
    const u=Math.sin(a)*r,v=Math.cos(a)*r
    const reflection=Math.exp(-((v-.32-.29*u+.32*u*u)**2)*34)
    const rim=Math.exp(-((r-.88)**2)*72)
    return [1.04-.55*r*r-.29*v+.36*rim,.13*rim+.246*reflection+.076*(1-r)]
  })
  const glint=s.bead('#fff9e1',x-w*.273,y+h*.282,z+depth*.946,w*.14,h*.071,.009)
  glint.userData.finish=255
  s.bead('#fefdfb',x+w*.51,y-h*.386,z+depth*.808,w*.054,h*.044,.009)
}

export function bezel(s,x,y,z,r,color,ratio=1){
  const n=s.detail?28:14
  const rows=[[1.175,-.12],[1.18,-.061],[1.107,.005],[.97,.029],[.911,.018],[.869,-.037]]
  const rings=rows.map(([radius,dz])=>Array.from({length:n},(_,i)=>{
    const a=i*tau/n
    return [x+r*radius*Math.sin(a),y+r*ratio*radius*Math.cos(a),z+dz]
  }))
  s.paint(s.skin(color,rings),188,i=>{
    const j=Math.floor(i/n),a=(i%n)*tau/n
    return [[.51,.71,.94,1.23,.748,.447][j]+.21*Math.cos(a),.229*(Math.cos(3*a+.4)**10)*(j===2||j===3)]
  })
  if(s.detail)for(let j=0;j<6;j++){
    const a=tau*(j+.5)/6
    s.bead('#493539',x+1.036*r*Math.sin(a),y+1.036*r*ratio*Math.cos(a),z+.021,.019,.019,.008)
  }
}

export function helm(s,p,plateColor,border){
  const {hero:id,gem}=p
  const iron=id===58,oracle=id===60,wraith=id===17
  const drape=id===57
  const dark=iron?'#1c2023':drape?'#1e1842':'#131630'
  const spark=iron?'#c4ff99':'#e6ffff'
  for(const d of sides){
    if(iron){
      plate(s,d,plateColor,border,[[0,.362,1.245],[.269,.748,1.103],[.02,1.786,.468],[.716,1.027,.722],[.924,.714,.692],[.76,.371,.979]],.183)
      plate(s,d,border,null,[[.206,.544,1.153],[.904,.824,.723],[1.335,2.102,-.135],[1.176,.635,.547],[.863,.283,.869]],.089)
      plate(s,d,plateColor,border,[[.263,-.11,1.232],[.826,.116,.979],[.951,-.093,.821],[.824,-1.084,.654],[.463,-1.399,.833],[.568,-.319,1.04]],.074)
      plate(s,d,dark,null,[[.154,-.269,1.224],[.43,-.344,1.038],[.344,-1.411,.958],[.102,-1.497,1.018]])
      s.lock(gem,[d*.168,-.24,1.288],[d*.266,-.492,1.205],[d*.173,-1.064,1.194],[d*.185,-1.508,1.056],.036)
    }else if(oracle){
      plate(s,d,'#eee4d6',border,[[0,.129,1.261],[0,1.472,.261],[.847,.742,.864],[1.232,.389,.681],[.691,.246,1.03]],.147)
      plate(s,d,'#ead2ae',border,[[0,-1.391,1.064],[.892,-.223,.937],[.488,-.269,1.202],[.154,-.125,1.313]],.101)
      plate(s,d,'#f7f0e4',null,[[0,-1.309,1.108],[.239,-.061,1.27],[0,.527,1.369]],.118)
      s.sweep(border,[d*.039,.446,1.369],[d*.487,1.274,1.041],[d*.726,.758,.952],[d*1.316,.363,.605],[.033,.072,.061,.041,.006])
      s.stone(border,d*.078,.721,1.211,.071,.195,.043)
    }else if(wraith){
      plate(s,d,'#20244b',border,[[0,.139,1.284],[.083,.479,1.239],[.32,1.475,.417],[.814,.747,.903],[.677,.328,1.049]],.137)
      plate(s,d,dark,border,[[.062,-1.376,1.101],[.973,-.281,.834],[.784,-.156,1.022],[.32,-.3,1.179]],.069)
      s.lock(gem,[0,-1.379,1.098],[d*.216,-.702,1.327],[d*.296,-.271,1.317],[d*.881,-.118,1.021],.048)
      for(let j=0;j<3;j++){
        const x=.15+.381*j
        const tip=[d*(x+.53),2.426-.29*j,-1.276]
        s.sweep(j===1?'#3068c8':'#308ad6',[d*x,.65,.1],[d*(x-.416),1.52,.179],[d*(x+.867),1.489,-.698],tip,[.137,.224,.143,.057,.002],.686).userData.finish=255
      }
    }else if(drape){
      plate(s,d,'#1b1935',null,[[0,.361,1.199],[0,1.304,.671],[.754,.751,.879],[.856,.184,.998]],.157)
      plate(s,d,'#352454',null,[[.097,-1.29,1.111],[.86,-.562,.758],[.801,-.161,.998],[.295,-.238,1.198]],.126)
      for(let j=0;j<3;j++){
        const y=-.151-.191*j
        s.lock('#594274',[d*.087,y-.362,1.261],[d*.456,y-.124,1.231],[d*.683,y,.996],[d*.867,y+.043,.792],.058)
      }
      plate(s,d,'#a67644',border,[[0,-1.103,1.242],[.206,-.059,1.274],[0,.581,1.332]],.133)
    }
    const a=[d*.149,-.122,1.295],b=[d*.313,.058,1.297]
    const c=[d*.613,.104,1.201],end=[d*.804,.164,1.007]
    s.sweep(gem,a,b,c,end,[.021,.081,.093,.071,.017],.46)
    s.sweep(spark,a,[b[0],b[1],1.331],[c[0],c[1],1.242],end,[.008,.038,.043,.026,.004],.66).userData.finish=255
  }
}

export function clockDetails(s,p,wrapped){
  const {root}=s
  const metal='#d7a855'
  for(const d of sides){
    const x=d*(wrapped?.448:.431),y=wrapped?-.298:.388
    const z=wrapped?1.049:1.028
    if(!wrapped)bezel(s,x,y,z,.257,metal)
    glass(s,x,y,z,wrapped?.289:.225,wrapped?.246:.219,.124,wrapped?'#11d8ed':'#118dfe',true)
    if(wrapped){
      s.sweep('#cbaa96',[d*.01,.037,1.128],[d*.181,-.007,1.226],[d*.572,-.115,1.221],[d*.926,-.347,.766],[.089,.094,.095,.108,.061],.875)
      s.sweep('#76553f',[0,.12,1.133],[d*.236,.097,1.133],[d*.726,-.082,1.123],[d*.968,-.268,.623],[.014,.023,.026,.019,.016])
    }else{
      for(let i=0;i<5;i++){
        const a=i*.279+.134
        const x=d*1.096*Math.sin(a),z=1.096*Math.cos(a)
        rod(root,'#0d1831',[x,-.426,z],[x,-.276,z],.044,.044,6)
        s.bead(metal,x,-.518,z,.033)
      }
      tube(root,'#f7d997',[[d*.063,1.121,0],[d*.57,.932,0],[d*1.025,.524,0],[d*1.088,.091,0]],.026)
      bezel(s,d*.897,.257,.552,.105,metal)
    }
  }
  if(wrapped){
    bezel(s,0,.622,1.157,.327,metal)
    glass(s,0,.622,1.157,.281,.281,.126,'#087bef',true)
  }
}

export function respirator(s,p){
  const {hero:id}=p
  if(id!==20&&id!==23)return
  const metal=id===20?'#dca951':'#a89064'
  const dark=id===20?'#472341':'#1d211c'
  const paint=id===20?'#ad7736':'#383934'
  const root=s.root
  for(const d of sides){
    plate(s,d,paint,metal,[[.044,-.374,1.224],[.541,-.564,1.077],[.856,-.571,.731],
      [.793,-1.106,.584],[.433,-1.18,1.027],[.163,-.931,1.194]],.091)
    for(let i=0;i<3;i++){
      const x=.301+.139*i,y=-.718-.059*i,z=1.209-.074*i
      const a=[d*(x-.139),y+.158,z+.074],b=[d*x,y,z],c=[d*(x+.124),y-.128,z-.073]
      s.sweep(dark,a,b,c,[d*(x+.159),y-.241,z-.149],[.006,.041,.052,.053,.027,.004],.594)
      s.stroke(metal,[d*(x-.067),y+.204,z+.062],[d*(x+.096),y+.036,z-.019],
        [d*(x+.207),y-.097,z-.109],[d*(x+.213),y-.209,z-.209],.018)
    }
    s.bead(metal,d*.842,-.604,.781,.069,.074,.047)
    s.bead('#463637',d*.842,-.604,.827,.031)
    if(id===20){
      s.sweep(metal,[.014*d,-.314,1.251],[d*.166,-.411,1.321],[d*.093,-1.006,1.271],
        [d*.017,-1.269,1.094],[.034,.059,.056,.047,.022],.733)
    }else{
      s.sweep('#575447',[d*.059,-.314,1.242],[d*.321,-.367,1.291],
        [d*.761,-.488,1.016],[d*.972,-.491,.243],[.027,.058,.092,.101,.119],.802)
    }
  }
  if(id===20)s.stone(metal,0,-.413,1.296,.083,.154,.047)
  else{
    bezel(s,0,-.957,1.338,.364,metal)
    for(let j=0;j<2;j++){
      const t=.167+.087*j
      const path=u=>[1.899*u*u-.953*u*u*u,-.965-1.275*u,1.183+2.18*u-2.432*u*u]
      const from=path(t),to=path(t+.034)
      rod(root,dark,from,to,.262,.264,14)
    }
  }
}
