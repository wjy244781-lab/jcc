import {jointCount} from './rig.js'

// All depth and colour passes use the same animated surface. Hair tips share
// the root of the lock. Weighting by length keeps the parting on the scalp.
export const deform = `
  uniform mat4 bones[${jointCount}];
  uniform float blink;
  uniform vec2 breeze;
  attribute float joint;
  attribute float flex;
  mat4 jointTransform(){
    mat4 base=bones[int(joint)];
    if(joint==14. && flex>0.)base+=(bones[18]-base)*flex;
    return base;
  }
  vec4 localVertex(){
    vec3 p=position;
    if(joint==2.)p.y+=flex*blink;
    if(joint==3. && flex>0.){
      float t=breeze.x+4.7*p.y+3.1*p.x;
      p+=flex*breeze.y*vec3(sin(t),.46*cos(t),.78*sin(1.46*t+p.x));
    }
    return vec4(p,1.);
  }
`

export function eyelidPose(time,phase) {
  const seconds=(time+phase*1.8+1.1)%7.5
  // A quick downstroke, then a slower release.
  const offset=seconds<4?seconds-2.4:seconds-6.83
  const amount=Math.max(0,1-Math.abs(offset)/(offset<0?.075:.123))
  return amount*amount*(3-2*amount)
}
