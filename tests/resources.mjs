import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {HEROES,ITEMS} from '../game/content.js'

const input=process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href
const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
const browser=await chromium.launch({...(executablePath?{executablePath}:{channel:'chrome'}),args:['--no-proxy-server']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
const dir=process.env.SCREENSHOTS
if(dir)mkdirSync(dir,{recursive:true})
const snap=async label=>{
  if(!dir)return
  await page.waitForTimeout(320)
  await page.screenshot({path:resolve(dir,label+'.png')})
}
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
page.on('requestfailed',req=>errors.push(req.url().slice(0,120)))
const ui=sel=>page.locator(sel).first()
const click=sel=>ui(sel).click()
const tab=name=>click('nav [data-tab='+name+']')
const count=sel=>page.locator(sel).count()
const filter=value=>ui('.yb-tools select[name=cost]').selectOption(String(value))
const q=value=>ui('.yb-tools input').fill(value)
const fit=async sel=>{
  const ok=await ui(sel).evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.top>=-1})
  assert.ok(ok,sel)
}
try{
  await page.addInitScript(()=>{Date.now=()=>21339})
  await page.goto(input,{waitUntil:'domcontentloaded',timeout:55000})
  await click('[data-a=heroes]')
  assert.equal(await count('.yb-hero .portrait'),63)
  const inspect=async sel=>page.locator(sel).evaluateAll(async list=>{
    const art=new Set()
    for(let i=0;i<list.length;i+=6)await Promise.all(list.slice(i,i+6).map(async el=>{
      const src=getComputedStyle(el).backgroundImage.slice(5,-2)
      const img=new Image()
      img.src=src
      await img.decode()
      if(img.width<320||img.height<400)throw Error('图片尺寸不符')
      art.add(src)
    }))
    return art.size
  })
  assert.equal(await inspect('.yb-hero .portrait'),63)
  await click('[data-gallery]')
  assert.equal(await inspect('.yb-hero .hero-art'),63)
  await filter(6)
  assert.equal(await count('.yb-hero'),3)
  await click('[data-unit="61"]')
  await snap('figures')
  await click('[data-art="61"]')
  assert.equal(await count('.art-open .gallery-art .figure61:visible'),1)
  await snap('illustration')
  await click('[data-view=face]')
  assert.equal(await count('.gallery-art .face61:visible'),1)
  await snap('face')
  await click('[data-view=next]')
  assert.match(await ui('.model-name').textContent(),/沃里克/)
  await click('[data-view=skill]')
  await page.locator('.model-canvas[data-count="1"]').first().waitFor()
  await click('[data-view=prev]')
  await click('[data-view=idle]')
  await snap('model')
  await click('[data-view=art]')
  for(const [width,height] of [[844,390],[390,844],[320,660]]){
    await page.setViewportSize({width,height})
    await fit('.filter-cost')
    await fit('[data-view=art]')
    await fit('.gallery-art .hero-art')
    await snap('gallery-'+width)
  }
  await click('[data-view=close]')
  await page.setViewportSize({width:390,height:844})
  await fit('[data-gallery]')
  await snap('mobile-codex')
  await filter(0)
  await q('船长')
  assert.equal(await count('.yb-hero'),1)
  assert.match(await ui('.yb-stats').textContent(),/65 \/ 50/)
  await page.setViewportSize({width:1440,height:900})
  await tab('items')
  assert.equal(await count('.eq-grid [data-item]'),ITEMS.length)
  await click('[data-matrix]')
  assert.equal(await count('.yb-matrix button'),120)
  await click('[data-search]')
  await ui('.eq-input input').fill('暴风大剑')
  assert.ok(await count('.eq-matches [data-go=items][data-id="0"]'))
  await ui('.eq-input input').fill('')
  for(const category of new Set(ITEMS.map(it=>it.category))){
    await ui('.eq-input select').selectOption(category)
    const records=await page.locator('.eq-matches [data-go=items]').evaluateAll(els=>els.map(e=>Number(e.dataset.id)))
    assert.deepEqual([...records].sort((a,b)=>a-b),ITEMS.filter(it=>it.category===category).map(it=>it.id))
    await click('.eq-matches [data-go=items]')
    assert.equal(await ui('.eq-summary h3').textContent(),ITEMS[records[0]].name)
    await click('[data-search]')
  }
  await click('[data-cancel]')
  await tab('augments')
  assert.equal(await count('.yb-effects article'),315)
  for(const [v,n] of [[1,68],[2,144],[3,91],[4,12]]){
    await filter(v)
    assert.equal(await count('.yb-effects article'),n)
  }
  await filter(3)
  await q('光荣进化')
  assert.match(await ui('.yb-effects').textContent(),/维克托/)
  await tab('mutations')
  assert.equal(await count('.yb-effects article'),65)
  await tab('help')
  assert.equal(await count('[data-chapter]'),8)
  await snap('manual')
  await click('[data-chapter="7"]')
  assert.match(await ui('.reference').textContent(),/维克托的愿景/)
  await filter(0)
  await q('回合扣血')
  assert.match(await ui('.reference').textContent(),/落败扣 4 点生命，胜方不扣，平局双方各扣 4 点。阶段和敌方幸存棋子数不影响扣血/)
  await q('炼金纹章')
  assert.match(await ui('.reference').textContent(),/7 人.*100 微光.*220 最大生命值/)
  await q('发条猴子')
  assert.match(await ui('.reference').textContent(),/25 金币/)
  await snap('lookup')
  await page.keyboard.press('Escape')
  await click('[data-a=new]')
  await snap('start')
  const key='yunhai.match.s13.v2'
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
  const g=await read()
  assert.equal(g.stage,'1-2')
  assert.equal(g.players.length,8)
  for(const [i,id] of g.players[0].shop.entries()){
    assert.ok(await count('.shop [data-i="'+i+'"] .face'+id),HEROES[id].name)
  }
  await click('[data-a=buy]')
  const saved=await read()
  await page.reload()
  await click('[data-a=resume]')
  assert.deepEqual((await read()).players[0].bench,saved.players[0].bench)
  await click('[data-a=start]')
  await click('[data-a=skip]')
  assert.equal(await page.locator('[data-a=next]').count(),0)
  assert.equal((await read()).stage,'1-3')
  assert.deepEqual(errors,[])
  console.log('已解码 63 张不同头像与 63 张不同全身像，画册、装备分类、强化、突变、手册、手机视口、商店、存档与战斗检查通过。')
}finally{
  if(errors.length)console.error(errors.slice(0,5))
  await browser.close()
}
