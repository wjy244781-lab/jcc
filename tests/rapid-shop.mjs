import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {createMatch} from '../game/match.js'

// Normal 6-3 rolls at this RNG position show 60, then 62 and 60 after buying 60.
const key='yunhai.match.s13.v2'
const url=process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:process.env.WEBGL==='0'?['--disable-webgl','--no-proxy-server']:['--no-proxy-server']
})
try{
  for(const mode of ['click','tap','key','slow','poor','full']){
    const g=createMatch(21339),p=g.players[0]
    Object.assign(g,{stage:'6-3',round:32,tier:6,turn:3,pve:false,opponent:1,rng:4031634051})
    g.enemy=g.players[1]
    Object.assign(p,{level:10,capacity:10,gold:mode==='poor'?7:50,freeRolls:0})
    if(mode==='full')p.bench=p.bench.map((_,id)=>{
      g.pool[id]--
      return {id,uid:g.uid++,star:1,items:[],mutation:null}
    })

    const page=await browser.newPage(mode==='tap'?{viewport:{width:844,height:390},hasTouch:true}:{viewport:{width:1440,height:900}})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.setDefaultTimeout(5000)
    const now=Date.now()
    await page.clock.install({time:now})
    await page.clock.pauseAt(now+5000)
    await page.addInitScript(({key,g})=>localStorage.setItem(key,JSON.stringify(g)),{key,g})
    const read=()=>page.evaluate(key=>{
      const {players:[p],rng}=JSON.parse(localStorage.getItem(key))
      return {gold:p.gold,shop:p.shop,bench:p.bench.filter(Boolean).map(u=>u.id),rng}
    },key)
    const refresh=page.locator('[data-a=roll]')
    const roll=()=>mode==='key'?page.keyboard.press('d'):mode==='tap'?refresh.tap():refresh.click()
    await page.goto(url,{timeout:60000})
    await page.clock.fastForward(1500)
    await page.locator('[data-a=resume]').click()
    await page.clock.fastForward(1400)
    await roll()
    const first=await read()
    assert.equal(first.gold,p.gold-2)
    assert.deepEqual(first.shop,[13,50,55,55,60])
    assert.deepEqual(first.bench,p.bench.filter(Boolean).map(u=>u.id))
    await page.clock.fastForward(mode==='slow'?1201:200)
    await roll()
    const second=await read()
    if(mode==='slow'){
      assert.equal(second.gold,46)
      assert.deepEqual(second.bench,[])
      assert.notEqual(second.rng,first.rng)
    }else if(mode==='poor'||mode==='full'){
      assert.deepEqual(second,first)
      assert.match(await page.locator('#toast.on').innerText(),mode==='poor'?/金币/:/备战席|空位/)
      await page.clock.fastForward(200)
      await roll()
      assert.deepEqual(await read(),first)
    }else{
      assert.equal(second.gold,50-2*2-3*6)
      assert.deepEqual(second.bench.slice().sort(),[60,60,62])
      assert.deepEqual(second.shop,[45,47,51,null,null])
      assert.match(await page.locator('#toast.on').innerText(),/自动买入.*维克托.*沃里克.*18/)
      if(['click','tap'].includes(mode)&&process.env.SCREENSHOTS){
        mkdirSync(process.env.SCREENSHOTS,{recursive:true})
        await page.clock.fastForward(250)
        await page.screenshot({animations:'disabled',path:resolve(process.env.SCREENSHOTS,mode==='tap'?'rapid-shop-mobile.png':'rapid-shop.png')})
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Rapid shop checks passed')
}finally{await browser.close()}
