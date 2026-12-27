import {Matrix4} from 'three'

// A small depth-buffered renderer for machines with WebGL disabled. Uses
// exactly the same joint matrices and indexed mesh as the hardware renderer.
export function drawCPU(stage) {
  const {width:w,height:h,canvas}=stage
  const ctx=canvas.getContext('2d')
  if(stage.pixels?.width!==w || stage.pixels.height!==h){
    stage.pixels=ctx.createImageData(w,h)
    stage.depth=new Float32Array(w*h)
  }
  const data=stage.pixels.data,zbuf=stage.depth
  zbuf.fill(-Infinity);data.fill(0)
  for(const {mesh,rig} of stage.actors.values()){
    if(!mesh.visible)continue
    mesh.updateMatrix()
    const matrices=stage.matrices??=rig.bones.map(()=>new Matrix4())
    for(let j=0;j<rig.bones.length;j++)matrices[j].multiplyMatrices(mesh.matrix,rig.bones[j].matrixWorld)
    const {position,normal,joint,paint,flex}=mesh.geometry.attributes
    const blink=mesh.material.uniforms.blink.value
    const breeze=mesh.material.uniforms.breeze.value
    const tips=rig.tips.matrix.elements
    const rgb=paint.array,n=position.count,verts=position.array,axes=normal.array
    if(!stage.coords || stage.coords.length<3*n){
      stage.coords=new Float32Array(3*n)
      stage.light=new Float32Array(n)
    }
    const {coords,light}=stage
    const inv=1/(mesh.scale.x*32767)
    for(let i=0,j=0;i<n;i++,j+=3){
      const index=joint.array[i],m=matrices[index].elements
      let x=verts[j],y=verts[j+1],z=verts[j+2]
      if(index===2)y+=flex.array[i]*blink
      if(index===3 && flex.array[i]>0){
        const phase=breeze.x+4.7*y+3.1*x,weight=breeze.y*flex.array[i]
        z+=weight*.78*Math.sin(1.46*phase+x)
        x+=weight*Math.sin(phase)
        y+=weight*.46*Math.cos(phase)
      }
      if(index===14 && flex.array[i]>0){
        const weight=flex.array[i]
        const tx=tips[0]*x+tips[4]*y+tips[8]*z
        const ty=tips[1]*x+tips[5]*y+tips[9]*z
        const tz=tips[2]*x+tips[6]*y+tips[10]*z
        x+=(tx-x)*weight
        y+=(ty-y)*weight
        z+=(tz-z)*weight
      }
      coords[j]=m[0]*x+m[4]*y+m[8]*z+m[12]+w/2
      coords[j+1]=h/2-m[1]*x-m[5]*y-m[9]*z-m[13]
      coords[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
      const a=axes[j],b=axes[j+1],c=axes[j+2]
      const nx=m[0]*a+m[4]*b+m[8]*c,ny=m[1]*a+m[5]*b+m[9]*c,nz=m[2]*a+m[6]*b+m[10]*c
      light[i]=Math.max(.57,.79+(-nx*.21+ny*.26+nz*.24)*inv*(nz<0?-1:1))
    }
    const tri=mesh.geometry.index.array,flash=mesh.material.uniforms.flash.value*118
    for(let i=0;i<tri.length;i+=3){
      const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3
      const ax=coords[a],ay=coords[a+1],az=coords[a+2],bx=coords[b],by=coords[b+1],cx=coords[c],cy=coords[c+1]
      const xmin=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),xmax=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
      if(xmin>xmax)continue
      const ymin=Math.max(0,Math.ceil(Math.min(ay,by,cy))),ymax=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
      const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
      if(ymin>ymax||Math.abs(den)<1e-7)continue
      const m=tri[i]*4,lum=(light[tri[i]]+light[tri[i+1]]+light[tri[i+2]])/3
      const red=rgb[m]*lum+flash,green=rgb[m+1]*lum+flash,blue=rgb[m+2]*lum+flash
      for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){
        const s=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den
        if(s<0)continue
        const t=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den
        if(t<0||s+t>1)continue
        const z=s*az+t*coords[b+2]+(1-s-t)*coords[c+2],k=y*w+x
        if(z<=zbuf[k])continue
        zbuf[k]=z
        data[k*4]=red;data[k*4+1]=green;data[k*4+2]=blue;data[k*4+3]=255
      }
    }
  }
  ctx.putImageData(stage.pixels,0,0)
}
