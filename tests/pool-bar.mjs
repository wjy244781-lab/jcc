import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {createMatch} from '../game/match.js'
import {HEROES} from '../game/content.js'

const key='yunhai.match.s13.v2',dir=process.env.SCREENSHOTS
const url=process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href
const g=createMatch(21339),p=g.players[0]
Object.assign(g,{stage:'6-3',round:32,tier:6,turn:3,pve:false,opponent:1,rng:4031634051,enemy:g.players[1]})
Object.assign(p,{level:10,capacity:10,gold:50,freeRolls:0})
// Opponents hold three two-stars of 52 and two two-stars of 53.
for(const [i,id] of [52,52,52,53,53].entries()){
  const bench=g.players[i+1].bench
  bench[bench.indexOf(null)]={id,uid:g.uid++,star:2,items:[],mutation:null}
  g.pool[id]-=3
}
for(const [i,id] of [53,60,61].entries()){
  g.pool[p.shop[i]]+=p.shopStars[i]===2?3:1
  p.shop[i]=id
  p.shopStars[i]=1
  g.pool[id]--
}
if(dir)mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:process.env.WEBGL==='0'?['--disable-webgl','--no-proxy-server']:['--no-proxy-server']
})
try{
  for(const [width,height] of [[1440,900],[844,390],[390,844]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.setDefaultTimeout(5000)
    const now=Date.now()
    await page.clock.install({time:now})
    await page.clock.pauseAt(now+5000)
    await page.addInitScript(({key,g})=>localStorage.setItem(key,JSON.stringify(g)),{key,g})
    const strip=page.locator('button.pool-strip'),detail=page.locator('.pool-detail')
    const shot=async name=>dir&&page.screenshot({animations:'disabled',path:resolve(dir,'pool-'+name+'.png')})
    const check=async (root=strip)=>{
      const pool=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pool,key)
      const rows=await root.locator('.pool-entry').evaluateAll(els=>els.map(el=>[
        +el.dataset.id,el.querySelector('.pool-name').textContent.trim(),el.querySelector('b').textContent.trim()
      ]))
      assert.deepEqual(rows.sort((a,b)=>a[0]-b[0]),pool.slice(52,63).map((n,i)=>[52+i,HEROES[52+i].name,String(n)]))
      return pool
    }
    await page.goto(url,{timeout:60000})
    await page.clock.fastForward(1500)
    await page.locator('[data-a=resume]').click()
    await page.clock.fastForward(1400)
    assert.deepEqual(await check(),g.pool)
    assert.equal(await strip.locator('.depleted b').textContent(),'0')
    assert.equal(await strip.locator('.scarce b').textContent(),'2')
    await shot(width)
    const visible=await strip.locator('.pool-entry .portrait,.pool-entry b').evaluateAll(els=>els.filter(el=>{
      const r=el.getBoundingClientRect()
      return el.checkVisibility({opacityProperty:true,visibilityProperty:true})&&r.width>0&&r.height>0&&
        r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
        document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.pool-strip')
    }).length)
    assert.equal(visible,22,'Visible portraits and numbers at width '+width)
    await strip.click()
    await detail.waitFor()
    await check(detail)
    const y=await detail.locator('.pool-entry .portrait').evaluateAll(els=>els.slice(0,2).map(el=>el.getBoundingClientRect().top))
    assert.ok(Math.abs(y[0]-y[1])<1,'Align depleted and available cards')
    if(width===1440)await shot('detail')
    await page.locator('[data-a=close]:visible').first().click()
    await detail.waitFor({state:'hidden'})
    await page.locator('[data-a=buy][data-i="3"]').click()
    assert.deepEqual(await check(),g.pool)
    await page.locator('.bench .occupied').first().click()
    await page.locator('[data-a=sell]').click()
    assert.equal((await check())[60],9)
    await page.locator('[data-a=roll]').click()
    const rolled=await check()
    assert.notDeepEqual(rolled.slice(52),g.pool.slice(52).map((n,i)=>i===8?n+1:n))
    await page.locator('[data-a=fold]').click()
    assert.equal(await strip.isVisible(),false)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Pool bar checks passed')
}finally{await browser.close()}
