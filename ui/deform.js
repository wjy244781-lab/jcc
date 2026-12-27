import {jointCount} from './rig.js'

// All depth and colour passes use the same animated surface. Hair tips share
// the root of the lock. Weighting by length keeps the parting on the scalp.
export const deform = `
  #ifdef JINX
    uniform mat4 bones[40];
    attribute float expression;
    uniform float smirk;
  #else
    uniform mat4 bones[${jointCount}];
  #endif
  uniform float blink;
  uniform float gazeOffset;
  attribute float gaze;
  uniform vec2 breeze;
  attribute float joint;
  attribute float flex;
  #ifdef JINX
    uniform mat4 braidMatrices[18];
    attribute float chain;
  #endif
  mat4 jointTransform(){
    #ifdef JINX
      if(joint==38. && flex>0.){
        mat4 fingers=bones[39];
        fingers[3]+=fingers[0]*.022+fingers[1]*.036;
        return bones[38]+(fingers-bones[38])*flex;
      }
      if(chain>0.){
        int k=int(chain)-19;
        return braidMatrices[k]+(braidMatrices[k+1]-braidMatrices[k])*fract(chain);
      }
    #endif
    mat4 base=bones[int(joint)];
    if(joint==14. && flex>0.)base+=(bones[18]-base)*flex;
    if(flex>0. && (joint==4. || joint==9. || joint==7. || joint==12.)){
      mat4 lower=bones[int(joint)+1];
      float lengthToHinge=(joint==4. || joint==9.)?.29565:.479325;
      lower[3]+=lower[1]*lengthToHinge;
      base+=(lower-base)*flex;
    }
    if(flex<0. && (joint==7. || joint==12.)){
      mat4 pelvis=bones[17];
      pelvis[3]+=pelvis[0]*(joint==7.?-.09737:.09737);
      base+=(pelvis-base)*(-flex);
    }
    return base;
  }
  vec4 localVertex(){
    vec3 p=position;
    if(joint==2.){
      p.y+=flex*blink;
      p.x+=gazeOffset*gaze;
      #ifdef JINX
        p.y+=expression*smirk;
      #endif
    }
    if(joint==18. && flex>0.){
      float t=breeze.x+3.41*p.y+p.x;
      p.x+=breeze.y*flex*sin(t);
      p.z+=breeze.y*flex*.68*cos(t+.63);
    }
    if(joint==3. && flex>0.){
      float t=breeze.x+4.7*p.y+3.1*p.x;
      p+=flex*breeze.y*vec3(sin(t),.46*cos(t),.78*sin(1.46*t+p.x));
    }
    return vec4(p,1.);
  }
`

// Rapid refocus between longer holds, with no random state in a replay.
export function gazePose(time,phase){
  const t=(time+phase*.19)%6.36
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  return .85*(smooth((t-1.74)/.094)-smooth((t-2.55)/.16))
    -.7*(smooth((t-4.86)/.12)-smooth((t-5.4)/.079))
}

// One-sided lip lift with an answering movement in the brow. Anticipation
// leads the shot and the expression softens before the gun reaches rest.
export function smirkPose(time,phase,action=0,cast=false){
  const glance=.16*(1-Math.cos(2.34*time+phase))
  const u=Math.max(0,Math.min(1,action))
  const wind=Math.sin(Math.PI*Math.min(1,u*1.26))**2
  return glance*(1-wind)+(cast?1:.79)*wind
}

export function eyelidPose(time,phase) {
  const seconds=(time+phase*1.8+1.1)%7.5
  // A quick downstroke, then a slower release.
  const offset=seconds<4?seconds-2.4:seconds-6.83
  const amount=Math.max(0,1-Math.abs(offset)/(offset<0?.075:.123))
  return amount*amount*(3-2*amount)
}
