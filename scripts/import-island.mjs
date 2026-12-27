// Bake the empty arena texture from the player-provided 2400 x 1080 landscape.
// node scripts/import-island.mjs <capture.jpg> [destination.webp]
// Only the scenery is needed. Actors, panels, HP bars and the spire are live game objects.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [, , source,output='assets/island.webp']=process.argv
const width=2400,height=1080
const ff=(args,input)=>execFileSync('ffmpeg',['-v','error',...args,'pipe:1'],{input,maxBuffer:16<<20})
const raw=ff(['-i',source,'-frames:v','1','-c:v','ppm','-f','image2pipe'])
const header='P6\n2400 1080\n255\n'
assert.equal(raw.toString('ascii',0,header.length),header)
const tex=raw.subarray(header.length)
const target=Buffer.from(tex)
const clamp=t=>Math.max(0,Math.min(1,t))
function fade(t) {
  const x=clamp(t)
  return x*x*(3-2*x)
}
// Project unobstructed material swatches back onto the same terrain plane.
// The interpolation band is outside the footprint of each foreground object.
function patch(l,t,r,b,feather,uv) {
  for(let y=Math.max(0,t-feather);y<Math.min(height,b+feather);y++)
    for(let x=Math.max(0,l-feather);x<Math.min(width,r+feather);x++){
      const a=fade(1-Math.hypot(Math.max(0,l-x,x-r),Math.max(0,t-y,y-b))/feather)
      if(!a)continue
      const [u,v,gain=1,alpha=1]=uv(x,y)
      const tx=Math.max(0,Math.min(width-2,u)),ty=Math.max(0,Math.min(height-2,v))
      const i=3*(Math.floor(ty)*width+Math.floor(tx)),o=3*(y*width+x)
      const sx=tx%1,sy=ty%1
      for(let c=0;c<3;c++){
        const sample=k=>tex[k+c]+sx*(tex[k+c+3]-tex[k+c])
        const f=sample(i)*(1-sy)+sample(i+3*width)*sy
        target[o+c]=Math.min(255,Math.round(target[o+c]*(1-a*alpha)+f*gain*a*alpha))
      }
    }
}
// Keep a continuous sky at the far edge. The camera sees more of it on wide screens.
patch(934,-4,1506,48,31,(x,y)=>[x,60+.18*y+6*Math.sin(x*.023),1.035])
// The translucent panel leaves the cloud contours intact below the score.
// Compensate its 40% tint, using only sky above and below the two button rows.
patch(1940,-4,2401,291,41,(x,y)=>{
  const a=fade((x-1950)/161)
  const u=2108-Math.abs(2108-x)*.59
  return [u,y+12*a*Math.cos(.017*x),1+.072*a,a*(1-fade((y-250)/65)*Math.max(0,1-fade((x-2090)/30),fade((x-2356)/30)))]
})
patch(2118,253,2357,755,6,(x,y)=>{
  const u=Math.max(2128,Math.min(2349,x))
  return [u,Math.min(750,Math.max(262,y)),1.65,fade((y-253)/56)]
})
patch(2118,754,2357,822,11,(x,y)=>[Math.max(2129,Math.min(2348,x)),724+.25*(y-754),1.65])
patch(2118,770,2357,841,11,(x,y)=>[x,824+.24*(y-770),1,fade((y-773)/58)])
patch(2114,530,2160,569,22,(x,y)=>[x+94,y+71,1.62,fade((y-518)/21)])
// Recede into the hillside behind the temple roof.
patch(74,-4,205,32,12,(x,y)=>[178+.34*x,34+y])
patch(279,-4,562,97,11,(x,y)=>{
  const edge=461+12*Math.cos(.038*y)-.045*y
  const stone=x>edge
  if(stone)return [x+Math.max(0,96-y)*.21,96+y*.22,1.02]
  if(x>464-.94*y+6*Math.cos(y*.14))return [383+(x-370)*.39,102+y*.20,1.015]
  if(x>372-.33*y)return [191+(x-370)*.72,44+y*.5,.95]
  return [194+(x-280)*.59,50+y*.5,.96]
})
// Dark foliage over the left bank. Its broken silhouette follows the branches.
patch(-4,62,329,417,46,(x,y)=>{
  const edge=38+.13*x+16*Math.sin(.016*x)+6*Math.sin(.09*x)
  return [508-.91*x,421+.48*(y-90)+23*Math.cos(.016*x),1,fade((y-edge)/28)]
})
patch(64,319,191,617,33,(x,y)=>[235+(x-64),413+.54*(y-319),.95])
// Reuse grass from the corresponding side of the spiral. Avoid cutting across the curls.
patch(810,374,863,483,14,(x,y)=>[x+55,y+6,.984])
patch(817,596,930,628,15,(x,y)=>[x-10,y-46])
patch(854,627,951,772,27,(x,y)=>[995+.55*(x-855),751+.29*(y-625),1.06])
patch(1396,695,1545,813,22,(x,y)=>[1099+(x-1396)*.94,740+(y-695)*.5,.945])
// Track the seams of the reserve stones at the bottom of the walkable surface.
patch(1402,801,1549,904,20,(x,y)=>[x-343,y-1,.99])
patch(647,756,774,825,12,(x,y)=>{
  const d=708+16*Math.cos(y*.092)-(y-780)*.5
  return x<d?[631-(x-650)*.38,y+4,1.22]:[789+(x-d)*.57,y-7,.77]
})
patch(656,818,771,914,10,(x,y)=>{
  const side=683-.19*(y-817)
  return x<side?[x-44,y+8]:[x+116,y]
})
const encoded=ff(['-f','rawvideo','-pix_fmt','rgb24','-s',width+'x'+height,'-i','pipe:0',
  '-frames:v','1','-c:v','libwebp','-quality','97','-compression_level','6','-f','image2pipe'],target)
assert.equal(encoded.readUInt32LE(4),encoded.length-8)
writeFileSync(output,encoded)
