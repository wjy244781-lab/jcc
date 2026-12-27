// Render the actual exhibit geometry, shader and skeleton at repeatable times.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync, mkdirSync} from 'node:fs'
import {resolve,basename} from 'node:path'
const out=resolve(process.argv[2]||'dist/jinx/final')
mkdirSync(out,{recursive:true})
const result=await build({stdin:{contents:`
  import {exhibitStage} from './ui/stage.js'
  window.stage=exhibitStage()
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'})
try{
  const page=await browser.newPage({viewport:{width:1200,height:1024}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('http://model.local/**',route=>{
    const name=new URL(route.request().url()).pathname
    if(name==='/')return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}canvas{width:100%;height:100%}</style><div id="viewer"></div>'})
    if(/^\/assets\/jinx-[a-z]+\.png$/.test(name))return route.fulfill({path:resolve('.'+name)})
    return route.abort()
  })
  await page.goto('http://model.local/')
  await page.addScriptTag({content:result.outputFiles[0].text})
  await page.evaluate(async()=>{
    if(!stage.renderer)throw Error('WebGL2 required for material review')
    const container=document.querySelector('#viewer')
    container.style='width:640px;height:880px'
    stage.attach(container)
    stage.draw([{key:0,id:53,x:320,y:813,size:345,time:1.35}])
    window.originalShader=stage.actors.get(0).mesh.material.fragmentShader
    await Promise.all(Object.values(stage.actors.get(0).mesh.material.uniforms)
      .map(u=>u.value?.userData?.ready))
  })
  const views=[
    ['front',0],['three-quarter',.7854],['profile',1.5708],['back',Math.PI],
    ['face',0],['weapon',.46],['clay',-.18],['wire',.34],['face-profile',-1.64],['face-angle',-.84],
    ['walk',.53],['attack',.94],['cast',.705]
  ]
  const wanted=process.argv.slice(3)
  for(const [name,angle] of views){
    if(wanted.length&&!wanted.includes(name))continue
    const data=await page.evaluate(({name,angle})=>{
      const face=name.startsWith('face'),gun=name==='weapon',close=gun||face
      const w=close?860:720,h=close?810:990
      const container=document.querySelector('#viewer')
      container.style.width=w+'px'
      container.style.height=h+'px'
      stage.resize()
      const a={id:53,key:0,x:w*.5,y:h*.922,size:h*.396,tilt:.054,heading:angle,
        phase:53*.31,time:1.35,move:name==='walk'?1:0,gait:1.15,
        action:name==='attack'?.406:name==='cast'?.51:0,cast:name==='cast'}
      const f=stage.actors.get(0),m=f.mesh.material
      if(name==='clay'||name==='wire'){
        m.fragmentShader=`
          varying vec3 surface;
          varying vec3 viewUV;
          void main(){
            vec3 n=normalize(surface);
            if(n.z<0.)n=-n;
            float value=.53+.32*dot(n,normalize(vec3(-.5,.8,.54)))+.07*n.y;
            gl_FragColor=vec4(`+(name==='clay'?'vec3(value)':'vec3(.075,.115,.135)')+`,1.);
          }`
        m.needsUpdate=true
      }
      const geo=f.mesh.geometry
      if(gun||name==='face-profile'){
        const {joint,weapon}=geo.attributes
        const subset=[]
        for(let i=0;i<geo.index.count;i+=3){
          const id=geo.index.array[i],b=joint.getX(id)
          if(gun?(weapon?.getX(id)??(b===11)):[1,2,14].includes(b))subset.push(...geo.index.array.subarray(i,i+3))
        }
        f.mesh.geometry=geo.clone().setIndex(subset)
        if(face)a.tilt=.29
      }
      if(close){
        f.set(a,w,h)
        f.mesh.updateMatrix()
        const local=f.rig.head.position.clone()
        if(face)local.set(-.016,.005,.005).applyMatrix4(f.rig.head.matrixWorld)
        else local.set(.014,.189,-.005).applyMatrix4(f.rig.hands[1].matrixWorld)
        const k=(face?1.82:1.035)*w/a.size
        local.applyMatrix4(f.mesh.matrix)
        a.x-=k*local.x
        a.y=h*.5+k*(local.y+a.y-h*.5)
        a.size*=k
      }
      stage.camera.position.z=10000
      stage.draw([a])
      const sheet=document.createElement('canvas')
      sheet.width=stage.canvas.width
      sheet.height=stage.canvas.height
      const ctx=sheet.getContext('2d')
      const bg=ctx.createRadialGradient(sheet.width*.5,sheet.height*.38,0,sheet.width*.5,sheet.height*.44,sheet.height*.72)
      bg.addColorStop(0,'#425a6e')
      bg.addColorStop(1,'#101e2a')
      ctx.fillStyle=bg;ctx.fillRect(0,0,sheet.width,sheet.height)
      ctx.drawImage(stage.canvas,0,0)
      if(name==='wire'){
        m.wireframe=true
        m.fragmentShader='void main(){gl_FragColor=vec4(.51,.82,.89,1.);}'
        m.needsUpdate=true
        stage.renderer.autoClear=false
        stage.renderer.render(stage.scene,stage.camera)
        stage.renderer.autoClear=true
        ctx.drawImage(stage.canvas,0,0)
        m.wireframe=false
      }
      if(name==='clay'||name==='wire'){
        m.fragmentShader=window.originalShader
        m.needsUpdate=true
      }else window.originalShader=m.fragmentShader
      if(f.mesh.geometry!==geo){
        f.mesh.geometry.dispose()
        f.mesh.geometry=geo
      }
      return sheet.toDataURL('image/webp',.96).split(',')[1]
    },{name,angle})
    writeFileSync(resolve(out,name+'.webp'),Buffer.from(data,'base64'))
  }
  if(errors.length)throw Error(errors.join('\n').slice(0,1400))
  console.log(basename(out),await page.evaluate(()=>stage.actors.get(0).mesh.geometry.index.count/3),'triangles')
}finally{await browser.close()}
