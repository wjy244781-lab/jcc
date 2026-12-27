import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {boardPoint} from '../ui/board-space.js'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:process.env.WEBGL==='0'?['--disable-webgl','--no-proxy-server']:['--no-proxy-server']})
try{
  const page=await browser.newPage({viewport:{width:2400,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(8000)
  const key='yunhai.match.s13.v2'
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const click=selector=>page.locator(selector).first().click()
  const frame=ms=>page.clock.fastForward(ms)
  const capture=async name=>{
    if(!process.env.SCREENSHOTS)return
    mkdirSync(process.env.SCREENSHOTS,{recursive:true})
    await page.screenshot({path:resolve(process.env.SCREENSHOTS,name+'.png')})
  }
  const now=Date.now()
  await page.clock.install({time:now})
  await page.clock.pauseAt(now+3000)
  await page.addInitScript(()=>{Date.now=()=>21339})
  await page.goto(process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href,{timeout:60000})
  await frame(1400)
  await click('[data-a=new]')
  await frame(2400)
  // A single carry facing the first neutral group, plus a reserve. This is a
  // throwaway browser context. No game code or recorded combat is mocked.
  await page.evaluate(k=>{
    const g=JSON.parse(localStorage.getItem(k)),p=g.players[0]
    const unit=id=>({id,uid:g.uid++,items:[],star:1,mutation:null})
    p.level=1;p.capacity=1;p.board.fill(null);p.bench.fill(null)
    p.bench[0]=unit(5);p.bench[2]=unit(53);p.items=[188,188,188,1]
    localStorage.setItem(k,JSON.stringify(g))
  },key)
  await page.reload({timeout:60000})
  await frame(1500)
  await click('[data-a=resume]')
  await frame(2000)
  const field=await page.locator('.field').boundingBox()
  const slots=await page.locator('.hexrow .slot').evaluateAll(nodes=>nodes.map(el=>{
    const box=el.getBoundingClientRect()
    return {x:box.x+box.width/2,y:box.y+box.height/2}
  }))
  assert.equal(slots.length,56)
  slots.forEach((actual,i)=>{
    const p=boardPoint(i,field.width,field.height)
    assert.ok(Math.abs(actual.x-p.x-field.x)<1&&Math.abs(actual.y-p.y-field.y)<1)
  })
  const reserve=await page.locator('.bench [data-i="30"]').boundingBox()
  await page.mouse.move(reserve.x+reserve.width*.5,reserve.y+reserve.height*.5)
  await page.mouse.down()
  await page.mouse.move(slots[49].x,slots[49].y,{steps:4})
  await frame(120)
  assert.equal(await page.locator('.over').getAttribute('data-i'),'21')
  await page.mouse.up()
  await frame(1300)
  assert.equal((await save()).players[0].board[21].id,53)
  await page.mouse.move(1,1)
  await capture('island-prep')
  await click('[data-a=start]')
  await frame(80)
  await page.mouse.move(1,1)
  assert.equal(await page.locator('.bench .occupied').count(),1)
  assert.equal(await page.locator('.battle-gear button').count(),2)
  assert.equal(await page.locator('.battle-gear b').textContent(),'3')
  await capture('island-start')
  for(let i=0;i<80&&+await page.locator('.cm-row b').first().textContent()===0;i++)await frame(130)
  assert.ok(+await page.locator('.cm-row b').first().textContent()>0)
  await frame(140)
  await click('[data-a=pause]')
  await page.mouse.move(1,1)
  await capture('island-battle')
  for(const [width,height] of [[2400,1080],[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await frame(200)
    if(width<height)await click('.cm-toggle')
    for(const metric of ['taken','healing','damage']){
      await click('[data-metric='+metric+']')
      assert.equal(await page.locator('.combat-meter').getAttribute('data-metric'),metric)
    }
    if(width<height)await click('.cm-toggle')
    await click('[data-a=standings]')
    assert.ok(await page.locator('.rightbar').isVisible())
    await click('[data-a=standings]')
    await click('[data-a=rail][data-i="0"]')
    assert.ok(await page.locator('.battle-traits').isVisible())
    await click('[data-a=rail][data-i="1"]')
    assert.ok(await page.locator('.battle-gear').isVisible())
  }
  await click('.battle-gear button[data-i="1"]')
  assert.ok(await page.locator('.codex-library').isVisible())
  await page.keyboard.press('Escape')
  assert.deepEqual(errors,[])
  console.log('浮岛透视、拖放上阵、实战装备堆叠、统计与横竖屏切换通过')
}finally{await browser.close()}
