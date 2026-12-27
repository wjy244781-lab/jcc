import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-proxy-server','--disable-webgl']})
try{
  const page=await browser.newPage({hasTouch:true})
  await page.goto(process.env.URL||'http://127.0.0.1:4183/')
  await page.addStyleTag({url:'/ui/combat-meter.css'})
  await page.evaluate(async()=>{
    const {mountMeter}=await import('/ui/combat-meter.js')
    const arena=document.createElement('div')
    arena.className='arena playing'
    arena.style.cssText='position:fixed;inset:0;background:#a1cdd9;z-index:99'
    document.body.append(arena)
    const units=[{key:0,id:5,star:1,side:0,hp:100},{key:1,id:3,side:1,hp:100}]
    const events=[
      {type:'hit',from:0,to:1,amount:200},{type:'hit',from:0,to:1,amount:766,magic:true},
      {type:'hit',from:1,to:0,amount:75},{type:'heal',from:0,to:0,amount:23}
    ]
    arena.onclick=()=>arena.dataset.bubbled='yes'
    const battle={frames:[{t:0,units,events:[]},{t:1,units,events}]}
    mountMeter(arena,battle)
    window.advanceMeter=mountMeter(arena,battle)
  })
  const meter=page.locator('.combat-meter'), score=meter.locator('.cm-row b')
  assert.equal(await score.textContent(),'0')
  await page.evaluate(()=>window.advanceMeter(1))
  for(const [width,height] of [[2400,1080],[844,390],[667,375],[390,844]]){
    await page.setViewportSize({width,height})
    if(width<height){
      assert.equal(await score.isVisible(),false)
      await meter.locator('.cm-toggle').tap()
    }
    for(const [key,total] of [['taken',75],['healing',23],['damage',966]]){
      await meter.locator('button[data-metric='+key+']').tap()
      assert.equal(await score.textContent(),String(total))
    }
    assert.equal(await meter.evaluate(el=>el.scrollWidth<=el.clientWidth&&!el.parentNode.dataset.bubbled),true)
    if(process.env.SCREENSHOTS)await meter.screenshot({path:process.env.SCREENSHOTS+'/meter-'+width+'.png'})
    if(width<height){
      await meter.locator('.cm-toggle').tap()
      assert.equal(await score.isVisible(),false)
    }
  }
}finally{await browser.close()}
