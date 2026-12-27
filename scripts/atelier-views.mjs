// Capture real, animated meshes through the game's exhibit camera and WebGL renderer.
// node scripts/atelier-views.mjs dist/atelier/new [front,face,...] [0,1,...]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { HEROES } from '../game/content.js'

const out=resolve(process.argv[2]||'dist/atelier/new')
mkdirSync(out,{recursive:true})
const views=(process.argv[3]||'front,face,angle,profile,back,clay,wire,weapon,walk,attack,cast').split(',')
const ids=process.argv[4]?.split(',').map(Number)??HEROES.map(h=>h.id).filter(i=>i!==53)
const contents='import {exhibitStage} from "./ui/stage.js";window.stage=exhibitStage()'
const bundle=process.env.EXHIBIT_BUNDLE?readFileSync(process.env.EXHIBIT_BUNDLE,'utf8'):
  (await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})).outputFiles[0].text
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
const errors=[]
try {
  const queue=[...ids]
  async function run(){
    const page=await browser.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.route('http://atelier.local/**',route=>{
      const name=new URL(route.request().url()).pathname
      if(name==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}canvas{width:100%;height:100%}</style><main></main>'})
      if(/^\/assets\/[\w.-]+\.png$/.test(name))return route.fulfill({path:resolve('.'+name)})
      return route.abort()
    })
    await page.goto('http://atelier.local/')
    await page.addScriptTag({content:bundle})
    await page.evaluate(size=>{
      const e=document.querySelector('main')
      e.style='width:'+size+'px;height:'+Math.round(size*1.29)+'px'
      stage.attach(e)
      if(!stage.renderer)throw Error('WebGL2 required')
    },+(process.env.REVIEW_WIDTH||310))
    while(queue.length){
      const id=queue.shift()
      for(const name of views){
        const path=resolve(out,String(id).padStart(2,'0')+'-'+name+'.webp')
        if(process.env.RESUME&&existsSync(path))continue
        const data=await page.evaluate(async({id,name})=>{
          const angle=({angle:.785398,profile:Math.PI/2,back:Math.PI,clay:-.35,wire:.34,weapon:.4,walk:.54,attack:.79,cast:.61,portrait:-.42,left:-1.57})[name]??0
          const w=stage.width,h=stage.height
          const s={id,key:0,x:w/2,y:h*.91,size:h*.39,tilt:.054,heading:angle,phase:id*.31,time:1.35,
            move:name==='walk'?1:0,gait:1.15,action:name==='attack'?.42:name==='cast'?.53:0,cast:name==='cast'}
          if(stage.actors.get(0)?.p.id!==id)stage.draw([s])
          const f=stage.actors.get(0),m=f.mesh.material,geo=f.mesh.geometry
          await Promise.all(Object.values(m.uniforms).map(u=>u.value?.userData?.ready))
          f.set(s,w,h)
          const {position:P,joint:J}=geo.attributes
          const v=f.rig.head.position.clone()
          const close=['face','portrait','left'].includes(name),weapon=name==='weapon'
          const equipment=weapon&&geo.attributes.weapon?.array.some(Boolean)
          let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
          for(let i=0;i<P.count;i++){
            const j=J.getX(i)
            if(weapon&&(equipment?!geo.attributes.weapon.getX(i):![6,11].includes(j))||close&&j!==2)continue
            v.fromBufferAttribute(P,i).applyMatrix4(f.rig.bones[j].matrixWorld).applyQuaternion(f.mesh.quaternion)
            x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y)
          }
          if(!Number.isFinite(x0)){x0=-1;x1=1;y0=0;y1=2}
          if(close){
            v.set(0,.002,.015).applyMatrix4(f.rig.head.matrixWorld).applyQuaternion(f.mesh.quaternion)
            s.size=w/Math.max(.42,Math.min(.82,(x1-x0)*1.09))
            s.x=w/2-v.x*s.size;s.y=h*.49+v.y*s.size
          }else{
            s.size=.91*Math.min(w/Math.max(weapon?.42:.99,x1-x0),h/Math.max(weapon?.51:1.49,y1-y0))
            s.x=w/2-(x1+x0)*s.size/2;s.y=h/2+(y1+y0)*s.size/2
          }
          const original=m.fragmentShader
          if(name==='clay'||name==='wire'){
            m.fragmentShader='varying vec3 surface;void main(){vec3 n=normalize(surface);if(n.z<0.)n=-n;float a=.5+.36*dot(n,normalize(vec3(-.52,.76,.6)));gl_FragColor=vec4('+(name==='wire'?'vec3(.04,.07,.08)':'vec3(a)')+',1.);}'
            m.needsUpdate=true
          }
          stage.draw([s])
          const sheet=document.createElement('canvas')
          sheet.width=stage.canvas.width;sheet.height=stage.canvas.height
          const ctx=sheet.getContext('2d'),cx=sheet.width/2,cy=sheet.height/2
          const bg=ctx.createRadialGradient(cx,cy*.8,0,cx,cy,cy*1.24)
          bg.addColorStop(0,'#405970');bg.addColorStop(1,'#0a1724')
          ctx.fillStyle=bg;ctx.fillRect(0,0,2*cx,2*cy);ctx.drawImage(stage.canvas,0,0)
          if(name==='wire'){
            m.fragmentShader='void main(){gl_FragColor=vec4(.42,.75,.84,1.);}'
            m.wireframe=true;m.needsUpdate=true
            stage.renderer.autoClear=false
            stage.renderer.render(stage.scene,stage.camera)
            stage.renderer.autoClear=true
            ctx.drawImage(stage.canvas,0,0);m.wireframe=false
          }
          if(m.fragmentShader!==original){m.fragmentShader=original;m.needsUpdate=true}
          return sheet.toDataURL('image/webp',.94).split(',')[1]
        },{id,name})
        writeFileSync(path,Buffer.from(data,'base64'))
        if(errors.length)throw Error(errors.join('\n'))
      }
      console.log(id,HEROES[id].name,views.length)
    }
    await page.close()
  }
  await Promise.all(Array.from({length:Number(process.env.JOBS||1)},run))
}finally{await browser.close()}
