// Inspect the shipping game without adding test-only hooks to the client.
import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const exe=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
const browser=await chromium.launch({...(exe?{executablePath:exe}:{channel:'chrome'}),args:process.env.WEBGL==='0'?['--disable-webgl']:[]})
const page=await browser.newPage({viewport:{width:1280,height:760}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const dir=process.env.SCREENSHOTS
if(dir)mkdirSync(dir,{recursive:true})
const snap=async label=>dir&&page.screenshot({path:resolve(dir,label+'.png')})
const click=async selector=>page.locator(selector).first().evaluate(e=>e.click())
const frame=ms=>page.clock.fastForward(ms)
const pixels=selector=>page.locator(selector).evaluate(c=>{
  const w=c.width,h=c.height
  const a=c.getContext('2d').getImageData(0,0,w,h).data
  let painted=0
  for(let i=3;i<a.length;i+=4) if(a[i]>12)painted++
  return painted
})
try {
  const now=Date.now()
  await page.clock.install({time:now})
  await page.clock.pauseAt(now+5000)
  await page.goto(process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href)
  await frame(1300)
  await click('[data-a=model]')
  await click('[data-view=skill]')
  const selected=[60,61,62,53,44,38,16,11,32,52,59,0,25,3,49]
  for (const id of new Set([...selected,...Array.from({length:63},(_,i)=>i)])) {
    await click('[data-hero="'+id+'"]')
    await frame(id===62?370:530)
    assert.ok(await pixels('.trial-ground')>300,'ground '+id)
    assert.ok(await pixels('.trial-light')>100,'light '+id)
    if(selected.includes(id))await snap('skill-'+id)
    if([53,32,52,59].includes(id)){
      const first=await page.textContent('.trial-caption')
      await frame(2060)
      assert.notEqual(await page.textContent('.trial-caption'),first)
      await snap('variant-'+id)
      if(id===53||id===59){
        await frame(2060)
        await snap('variant-2-'+id)
      }
    }
    assert.deepEqual(errors,[])
  }
  await page.selectOption('.filter-cost','6')
  assert.equal(await page.locator('.reel [data-hero]:visible').count(),3)
  for(const [key,id] of [['prev',62],['next',60],['next',61]]){
    await click('[data-view='+key+']')
    await frame(510)
    assert.equal(await page.getAttribute('.reel [aria-current]','data-hero'),String(id))
    assert.ok(await pixels('.trial-light')>100)
  }
  await snap('filter-six')
  await click('[data-view=idle]')
  assert.equal(await pixels('.trial-light'),0)
  await click('[data-view=close]')
  await frame(100)
  await click('[data-a=new]')
  const match='yunhai.match.s13.v2'
  await page.evaluate(key=>{
    const g=JSON.parse(localStorage.getItem(key)),p=g.players[0]
    p.season.offers=[]
    p.season.dummies=[]
    p.board.fill(null)
    p.bench.fill(null)
    p.board[23]={id:61,uid:g.uid++,star:2,items:[29,3],mutation:null}
    p.board[3]={id:16,uid:g.uid++,star:2,items:[],mutation:null}
    g.enemy.board.fill(null)
    for(const i of [1,3,5])g.enemy.board[i]={id:18,uid:g.uid++,star:3,items:[38],mutation:null}
    localStorage.setItem(key,JSON.stringify(g))
  },match)
  await page.reload()
  await frame(200)
  await click('[data-a=resume]')
  await click('[data-a=start]')
  await frame(45)
  await frame(145)
  await click('[data-a=pause]')
  const frozen=await pixels('.cast-fx')
  assert.ok(frozen>200)
  await frame(700)
  assert.equal(await pixels('.cast-fx'),frozen)
  await snap('spell-fight')
  await page.setViewportSize({width:844,height:390})
  await frame(100)
  await snap('spell-mobile')
  await click('[data-a=pause]')
  await click('[data-a=speed]')
  await frame(40)
  await frame(130)
  await click('[data-a=skip]')
  // Shield/stun indicators can legitimately remain on the last combat
  // frame. The transient spell circles and floating labels must be gone.
  assert.equal(await pixels('.ground-fx'),0)
  assert.equal(await pixels('.numbers'),0)
  await click('[data-a=again]')
  await frame(30)
  await frame(140)
  assert.ok(await pixels('.cast-fx')>100)
  await click('[data-a=skip]')
  await click('[data-a=next]')
  assert.deepEqual(errors,[])
  console.log('施法预览、变招、实战、暂停、缩放、加速、跳过与重播通过')
} finally {
  if(errors.length)console.error(errors)
  await browser.close()
}
