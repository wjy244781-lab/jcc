import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {encounter} from './mythic-fixture.js'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:['--no-proxy-server',...(process.env.WEBGL==='0'?['--disable-webgl']:[])]})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
const key='yunhai.match.s13.v2',dir=process.env.SCREENSHOTS
if(dir)mkdirSync(dir,{recursive:true})
const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const shot=name=>dir&&page.screenshot({path:resolve(dir,name+'.png')})
const click=a=>page.locator('[data-a="'+a+'"]').first().click({timeout:4500})
const step=ms=>page.clock.fastForward(ms)
try{
  const now=Date.now()
  await page.clock.install({time:now})
  await page.clock.pauseAt(now+5000)
  await page.addInitScript(()=>{Date.now=()=>21339})
  await page.goto(process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href,{timeout:60000})
  await step(1200)
  for(const id of [60,61,62,53,52,54,55,56,57,58,59]){
    const g=encounter(id)
    await page.evaluate(([k,g])=>localStorage.setItem(k,JSON.stringify(g)),[key,g])
    await page.reload({timeout:60000})
    await step(1400)
    await click('resume')
    await step(1400)
    await click('start')
    let found=false
    for(let t=0;t<60;t++){
      await step(95)
      assert.deepEqual(errors,[])
      const p=await page.evaluate(id=>Number(document.querySelector('.mythic-wave[data-hero="'+id+'"]:not([hidden])')?.dataset.progress),id)
      if(!(p>=.395&&p<.7))continue
      found=true
      const box=await page.locator('.mythic-wave').boundingBox()
      assert.equal(box.width,1440)
      assert.equal(box.height,900)
      await shot('hero-'+id)
      if(id===61||id===53){
        await click('pause')
        for(const [width,height] of [[844,390],[390,844],[1440,900]]){
          await page.setViewportSize({width,height})
          await step(80)
          if(width<1440)await shot('hero-'+id+'-'+width)
        }
        await click('pause')
      }
      break
    }
    assert.ok(found,'未见全屏技能 '+id)
    if(id<60)await click('skip')
    let seen=false
    for(let t=0;t<52;t++){
      await step(125)
      if(id>=61&&!seen&&await page.locator('.life-loss:visible').count()){
        const labels=await page.locator('.life-loss:visible').allTextContents()
        assert.ok(labels.includes(id===61?'+10000':'−24'),labels.join(' '))
        await shot('life-'+id)
        seen=true
      }
      if(!(await page.locator('.yh-replay').count()))break
    }
    assert.deepEqual(errors,[])
    assert.equal(await page.locator('.mythic-wave').count(),0)
    if(id===60){
      assert.match(await page.locator('body').innerText(),/三星维克托.*直接夺冠/)
      await step(500)
      await shot('winner')
    }else{
      const after=await save()
      assert.notEqual(after.phase,'battle')
      assert.equal(after.players[0].hp,id===61?10100:100)
      assert.equal(after.players[1].hp,id===62?76:96)
      if(id>=61)assert.ok(seen)
    }
    console.log('通过',id)
  }
}finally{await browser.close()}
