import * as T from 'three'
import {Figurine} from './figures.js'
import {drawCPU} from './raster.js'
import {Studio} from './studio.js'

// Reuse the same WebGL context even when a purchase replaces all arena nodes.
// The inspection window gets a separate context so it can cover a paused replay.
class Stage{
  constructor(exhibit=false){
    this.exhibit=exhibit
    this.canvas=document.createElement('canvas')
    const context=this.canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
    if(context){
      this.renderer=new T.WebGLRenderer({canvas:this.canvas,context,alpha:true,antialias:true})
      this.renderer.setClearColor(0,0)
      if(exhibit)this.studio=new Studio()
    }
    this.canvas.setAttribute('aria-hidden','true')
    this.canvas.className='model-canvas'
    this.canvas.dataset.engine=this.renderer?'webgl2':'cpu'
    this.scene=new T.Scene()
    this.camera=new T.OrthographicCamera(-1,1,1,-1,1,20000)
    this.camera.position.z=10000
    this.actors=new Map()
  }
  attach(parent){
    clearTimeout(this.reclaim)
    parent.appendChild(this.canvas)
    this.resize()
  }
  resize(){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    if(!(w*h))return
    const quality=this.studio?1.65:w<220&&h<220?2:1
    const ratio=this.renderer?Math.max(1,Math.min(2,Math.max(quality,window.devicePixelRatio||1),Math.sqrt(2200000/(w*h)))):1
    if(this.width===w&&this.height===h&&this.ratio===ratio)return
    this.width=w; this.height=h; this.ratio=ratio
    if(this.renderer){
      this.renderer.setDrawingBufferSize(w,h,ratio)
    }else{
      this.canvas.width=w;this.canvas.height=h
    }
    Object.assign(this.camera,{top:h/2,bottom:-h/2,left:-w/2,right:w/2})
    this.camera.updateProjectionMatrix()
  }
  draw(states){
    if(!this.width||!this.height)return
    const frame=new Set()
    for(const state of states){
      const key=state.key
      let f=this.actors.get(key)
      if(!f || f.p.id!==state.id){
        if(f)this.remove(key,f)
        f=new Figurine(state.id,this.studio,this.exhibit)
        this.actors.set(key,f)
        this.scene.add(f.mesh)
      }
      frame.add(key)
      f.set(state,this.width,this.height)
    }
    for(const [key,actor] of this.actors)if(!frame.has(key))this.remove(key,actor)
    if(this.canvas.dataset.count!==String(this.actors.size))this.canvas.dataset.count=this.actors.size
    if(this.studio&&states.length)this.studio.light(this,states[0])
    if(this.renderer)this.renderer.render(this.scene,this.camera)
    else drawCPU(this)
  }
  remove(key,f){
    this.scene.remove(f.mesh)
    f.dispose()
    this.actors.delete(key)
  }
  clear(keepWarm=false){
    if(!keepWarm)for(const [key,actor] of this.actors)this.remove(key,actor)
    this.canvas.remove()
    this.renderer?.renderLists.dispose()
    // A round transition reattaches immediately. After closing a modal or
    // leaving a match let the device reclaim the large detached framebuffers.
    clearTimeout(this.reclaim)
    this.reclaim=setTimeout(()=>{
      if(this.canvas.isConnected)return
      if(keepWarm)for(const [key,actor] of this.actors)this.remove(key,actor)
      this.width=this.height=0
      if(this.renderer){
        this.renderer.setDrawingBufferSize(1,1,1)
        this.studio?.target.dispose()
        this.studio?.contact.dispose()
      }else{
        this.canvas.width=this.canvas.height=1
        this.pixels=this.depth=this.coords=this.light=null
      }
    },2500)
  }
}
let board,viewer,preview
export const battleStage=()=>board??=new Stage()
export const exhibitStage=()=>viewer??=new Stage(true)
export const previewStage=()=>preview??=new Stage()
const spirits=[]
export const spiritStage=side=>spirits[side]??=new Stage()
