import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {HEROES} from '../game/content.js'

const input=process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href
const chrome=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
const cpu=process.env.WEBGL==='0'
const browser=await chromium.launch({...(chrome?{executablePath:chrome}:{channel:'chrome'}),
  args:['--no-proxy-server',cpu?'--disable-webgl':'--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1152,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
page.on('response',r=>{if(r.status()>=400)errors.push([r.url().slice(0,100),r.status()])})
const shots=process.env.SCREENSHOTS
if(shots)mkdirSync(shots,{recursive:true})
async function capture(label){
  if(!shots)return
  await page.waitForTimeout(300)
  await page.screenshot({path:resolve(shots,label+'.png')})
}
const view=k=>page.locator('[data-view="'+k+'"]')
const canvas=page.locator('.showcase .model-canvas[data-count="1"]')
try{
  await page.goto(input,{waitUntil:'domcontentloaded',timeout:90000})
  await page.locator('[data-a=model]').click()
  await canvas.waitFor()
  assert.equal(await canvas.getAttribute('data-engine'),cpu?'cpu':'webgl2')
  const switchTo=async id=>{
    await page.locator('.showcase [data-hero="'+id+'"]').evaluate(b=>b.click())
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
    assert.equal(await page.locator('.model-name h2').textContent(),HEROES[id].name)
    assert.equal(await canvas.count(),1)
  }
  for(const {id} of HEROES){
    if(id===53)continue
    await switchTo(id)
    if([4,5,6,20,44,55,61,62].includes(id)){
      await capture(id+'-idle')
      await view('closeup').click()
      assert.equal(await view('closeup').getAttribute('aria-pressed'),'true')
      await capture(id+'-focus')
      await view('attack').click()
      assert.equal(await view('closeup').getAttribute('aria-pressed'),'false')
      await view('walk').click()
      await view('skill').click()
      await capture(id+'-cast')
      await view('idle').click()
    }
    if(errors.length)throw Error(errors[0])
  }
  await switchTo(53)
  await switchTo(61)
  await view('closeup').click()
  for(const [width,height] of [[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    const rect=await view('closeup').boundingBox()
    assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width+1&&rect.y+rect.height<=height+1)
    const model=await canvas.boundingBox(),info=await page.locator('.showcase .bio').boundingBox()
    assert.ok(width>height?model.x+model.width<=info.x:model.y+model.height<=info.y)
    await capture('mobile-'+width)
  }
  await view('close').click()
  assert.deepEqual(errors,[])
  console.log('62 名角色逐一打开，切回金克丝，检查 8 人近景与动作以及横竖屏，渲染模式 '+(cpu?'CPU':'WebGL2'))
}finally{
  if(errors.length)console.error(errors.slice(0,4))
  await browser.close()
}
