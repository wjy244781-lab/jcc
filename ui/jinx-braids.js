import * as T from 'three'
import {group} from './mini.js'
import {loft,rivet} from './jinx-detail.js'
import {patchUV} from './jinx-surface.js'

const {PI,sin,cos}=Math
const vector=([x,y,z])=>new T.Vector3(x,y,z)
const fibre=new T.MeshBasicMaterial({color:0xffffff})

// Transport a narrow oval section along a lock. The colour profile runs along
// each lock rather than around the entire braid, preserving the woven pattern.
function lock(parent,points,radius,shade,segments,sides,flatness=.83,first=0){
  const path=new T.CatmullRomCurve3(points)
  const frame=path.computeFrenetFrames(segments,false)
  const stride=sides+1
  const vertices=[],colours=[],indices=[]
  for(let j=0;j<=segments;j++){
    const t=j/segments,center=path.getPointAt(t),size=radius(t)
    const along=frame.normals[j],across=frame.binormals[j]
    for(let i=0;i<=sides;i++){
      const a=i*PI*2/sides
      const v=center.clone().addScaledVector(along,cos(a)*size).addScaledVector(across,sin(a)*size*flatness)
      vertices.push(v.x,v.y,v.z)
      const value=shade*(.7+.17*sin(3*a+.5*t)+.16*cos(5*a+1.7*t)+.09*cos(a*11)+.096*t)
      colours.push(.016+.079*value,.088+.329*value,.235+.526*value)
      if(j&&i<sides){
        const k=j*stride+i,q=k+1
        indices.push(k-stride,q-stride,k,q-stride,q,k)
      }
    }
  }
  const geo=new T.BufferGeometry()
  if(first){
    const chain=new Float32Array(vertices.length/3)
    for(let j=0;j<=segments;j++)
      chain.fill(first+Math.min(7.999,j*8/segments),j*stride,(j+1)*stride)
    geo.setAttribute('chain',new T.BufferAttribute(chain,1))
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('tint',new T.Float32BufferAttribute(colours,3))
  patchUV(geo,stride)
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const n=geo.attributes.normal,edge=new T.Vector3(),other=new T.Vector3()
  for(let j=0;j<=segments;j++){
    const a=j*stride,b=a+sides
    edge.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize()
    n.setXYZ(a,edge.x,edge.y,edge.z)
    n.setXYZ(b,edge.x,edge.y,edge.z)
  }
  const o=new T.Mesh(geo,fibre)
  o.userData.finish=124
  parent.add(o)
}

function ribbon(parent,base,tangent){
  const knot=group(parent,...base.toArray())
  knot.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tangent)
  loft(knot,0x6f2147,[[-.057,.037,.036],[-.049,.042,.042],[-.016,.036,.037],
    [.016,.037,.038],[.051,.042,.039],[.057,.033,.036]],24)
  for(const y of [-.045,.042])loft(knot,0x967454,[[y-.003,.041,.041],[y+.003,.041,.041]],22).userData.finish=188
  rivet(knot,0,.022,.038,.0065)
  for(let i=0;i<4;i++){
    const wrap=loft(knot,[0x942e62,0xad4276,0x99305a,0x742044][i],
      [[-.015,.038,.037],[-.012,.041,.041],[.007,.042,.042],[.016,.039,.038]],24)
    wrap.position.y=(i-1.5)*.025
    wrap.rotation.z=.16*sin(i*2+.83)
  }
}

function ends(parent,base,s){
  const point=(x,y,z)=>base.clone().add(new T.Vector3(s*x,y,z))
  // Curved tufts gather around a common spine, then split into soft hooks.
  for(let k=0;k<7;k++){
    const f=k/6,angle=f*PI*2,dx=.034*cos(angle),depth=.021*sin(angle)
    const sweep=s>0?.117:.071
    const points=[
      point(-.002,0,0),point(dx*.4-.012,-.059,depth*.88),
      point(sweep*.31+dx,-.127,depth*1.17),point(sweep+dx,-.172-.04*f,depth+.019),
      point(sweep*.96+dx*1.3,-.224-.059*f,depth+.035),
      point(sweep*.29+dx*1.6,-.253-.085*f,depth+.052)]
    lock(parent,points,t=>.029*(1-.999*t**1.52)*(.69+.39*sin(PI*t)),1.22+.22*cos(angle),15,6,.55)
  }
  for(const [x,y,z] of [[.201,-.192,.063],[.114,-.311,.053],[-.047,-.19,.02]]){
    const curl=[point(-.01,0,0),point(.009,-.065,z*.4),point(x*.8,-.121,z),
      point(x,y,z),point(x*.67,y-.036,z-.034)]
    lock(parent,curl,t=>.0045*(1-t*.99),1.6,16,4)
  }
}

export function braidPath(s){
  const knots=s<0?
    [[-.058,-.022,-.063],[-.111,-.157,-.149],[-.199,-.329,-.212],[-.327,-.567,-.211],
     [-.441,-.909,-.138],[-.499,-1.141,-.014],[-.456,-1.253,.059]]:
    [[.047,-.026,-.08],[.012,-.171,-.206],[.162,-.41,-.407],[.407,-.705,-.415],
     [.579,-.985,-.322],[.566,-1.164,-.183],[.474,-1.348,-.115]]
  return new T.CatmullRomCurve3(knots.map(vector))
}

export function jinxBraids(r){
  // The two locks leave the nape together and fall on opposite sides of the
  // silhouette. Keep the far braid behind the stock when the shoulder turns.
  for(const s of [-1,1]){
    const path=braidPath(s)
    const parent=r.tips,first=s<0?19:28
    const points=path.getSpacedPoints(164)
    const across=new T.Vector3(),outward=new T.Vector3(),front=new T.Vector3(0,0,1)
    // The three strands exchange sides at different depths. The second
    // harmonic places each strand alternately above and below its neighbours.
    for(let i=0;i<3;i++){
      const strand=points.map((center,j)=>{
        const t=j/164,tangent=path.getTangentAt(t)
        across.crossVectors(tangent,front).normalize()
        outward.crossVectors(across,tangent).normalize()
        const a=t*PI*(s<0?9.6:10.15)+.23*sin(13*t+s)+i*2*PI/3
        const size=.034*(1-.41*t+.042*sin(16*t))*Math.min(1,.44+t*10)
        return center.clone().addScaledVector(across,size*sin(a)).addScaledVector(outward,.69*size*sin(2*a))
      })
      lock(parent,strand,t=>.025*(1-.376*t+.044*cos(t*16)),1.02+i*.084,126,8,.83,first)
    }
    const base=path.getPoint(1)
    const tail=group(parent)
    tail.userData.chain=first+7.999
    ribbon(tail,base,path.getTangent(1))
    ends(tail,base,s)
  }
}

// The mesh is authored in tips space. Each joint starts with parallel axes,
// so the inverse bind relative to tips is a translation along the rest path.
export function bindBraids(tips,bone){
  const matrices=[]
  const chains=[-1,1].map(side=>{
    const points=braidPath(side).getSpacedPoints(8)
    let parent=tips
    return points.map((point,i)=>{
      const offset=i?point.clone().sub(points[i-1]):point
      parent=bone('braid'+(side<0?'R':'L')+'.'+i,parent,...offset.toArray())
      const matrix=new T.Matrix4()
      matrices.push(matrix)
      return {joint:parent,matrix,inverse:new T.Matrix4().makeTranslation(-point.x,-point.y,-point.z)}
    })
  })
  return {chains,matrices}
}

export function updateBraids(braids){
  for(const chain of braids.chains)for(const b of chain)
    b.matrix.multiplyMatrices(b.joint.matrixWorld,b.inverse)
}

// Round the first contact over a small interval while keeping the minimum
// clearance. This is a smooth approximation to max(depth, 0).
function deflection(depth,margin){
  const overlap=Math.max(0,margin-Math.abs(depth))
  return Math.max(depth,0)+overlap*overlap/(4*margin)
}

// Absolute time gives identical poses on replay and on random-access scrubs.
// Work in actor space so that the floor still constrains a falling character.
export function poseBraids(r,clip,action){
  const {time,phase,gait,move,spell,hit}=clip
  const point=b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld)
  const capsules=[]
  function capsule(a,b,radius){
    const start=point(a),axis=point(b).sub(start)
    capsules.push({start,axis,len:axis.lengthSq()||1,radius})
  }
  r.root.updateMatrixWorld(true)
  capsule(r.head,r.head,.148)
  capsule(r.body,r.back,.174)
  capsule(r.arms[0],r.arms[1],.132)
  for(let i=0;i<2;i++){
    capsule(r.arms[i],r.elbows[i],.103)
    capsule(r.elbows[i],r.hands[i],.096)
    capsule(r.legs[i],r.knees[i],.122)
    capsule(r.knees[i],r.feet[i],i?.202:.175)
  }
  const origin=point(r.tips),frame=new T.Quaternion().setFromRotationMatrix(r.tips.matrixWorld)
  const start=new T.Vector3(),end=new T.Vector3(),delta=new T.Vector3(),rest=new T.Vector3()
  const rotation=new T.Quaternion(),angles=new T.Euler(),parent=new T.Quaternion()
  for(const [index,chain] of r.braids.chains.entries()){
    const side=index?1:-1
    start.copy(chain[0].joint.position).applyQuaternion(frame).add(origin)
    parent.copy(frame)
    for(let i=0;i<chain.length;i++){
      const t=i/8,lag=t*(1.54+.23*side),beat=gait-1.6*lag+.39*side
      const wave=time*2.34+phase+.54*side-lag
      const elapsed=Math.max(0,action-.32-.19*t)
      const recoil=sin(16*elapsed)*Math.exp(-5*elapsed)*sin(PI*action)*T.MathUtils.smoothstep(elapsed,0,.08)
      const gain=.24+.76*t
      rotation.setFromEuler(angles.set(
        gain*(.046*sin(wave)+.139*move*cos(beat)+(.37+.21*spell)*recoil-.13*hit),
        gain*side*(.079*cos(wave)+.11*move*sin(beat)+.19*recoil),
        gain*(.078*sin(wave+.61)+.15*move*sin(beat)+side*.225*recoil+(index?.114:0))
      )).premultiply(frame)
      // The last joint steers the loose curls beyond the ribbon.
      if(i===8)rest.set(.043*side,-.35,.051)
      else rest.copy(chain[i+1].joint.position)
      const length=rest.length()
      end.copy(rest).applyQuaternion(rotation).add(start)
      for(let pass=0;pass<4;pass++){
        for(const {start:a,axis,len,radius} of capsules){
          delta.subVectors(end,a)
          delta.addScaledVector(axis,-T.MathUtils.clamp(delta.dot(axis)/len,0,1))
          const d=delta.lengthSq()
          // Begin deflecting just before contact so a grazing strand changes
          // course gradually. Subsequent passes only correct penetration.
          if(d<(radius+.03)**2&&d>1e-12){
            const distance=Math.sqrt(d),depth=radius-distance
            const push=pass?Math.max(0,depth-.012):deflection(depth,.03)
            end.addScaledVector(delta,push/distance)
          }
        }
        end.sub(start).setLength(length).add(start)
        const lift=pass?Math.max(0,.064-end.y):deflection(.064-end.y,.044)
        if(lift>0){
          const dy=Math.min(length,end.y+lift-start.y)
          end.sub(start).setY(0).setLength(Math.sqrt(Math.max(0,length*length-dy*dy))).setY(dy).add(start)
        }
      }
      const joint=chain[i].joint
      joint.quaternion.setFromUnitVectors(rest.applyQuaternion(rotation).normalize(),delta.subVectors(end,start).normalize())
      rotation.premultiply(joint.quaternion)
      joint.quaternion.copy(parent).invert().multiply(rotation)
      parent.copy(rotation)
      start.copy(end)
    }
  }
}
