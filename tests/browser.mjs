// Integration tests exercise the shipping offline document without a game debug API.
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const build=resolve('dist/Yunhai.html')
if(!existsSync(build))throw Error('Run npm run build first')
const chrome=process.env.CHROME_PATH || ['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
const cpu=process.env.WEBGL==='0'
const options=chrome?{executablePath:chrome}:{channel:'chrome'}
const browser=await chromium.launch({...options,args:cpu?['--disable-webgl']:[]})
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.setDefaultTimeout(5000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.on('requestfailed',req=>errors.push(req.url().slice(0,60)))
page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('offline request: '+req.url())})
const game=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('yunhai.match.s13.v2')))
const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('yunhai.profile.v1')))
const act=(a,i)=>page.locator('[data-a="'+a+'"]'+(i!=null?'[data-i="'+i+'"]':'')).first()
const click=(a,i)=>act(a,i).click()
const snap=async name=>{
  if(!process.env.SCREENSHOTS)return
  mkdirSync(process.env.SCREENSHOTS,{recursive:true})
  await page.waitForTimeout(230)
  await page.screenshot({path:resolve(process.env.SCREENSHOTS,name+'.png')})
}
try{
  // Reproducible game seed, without changing the clock used for rendering.
  await page.addInitScript(()=>{ Date.now=()=>21339 })
  await page.goto(pathToFileURL(build).href)
  await page.waitForFunction(()=>document.fonts.check('40px Brush'))
  await page.waitForTimeout(1150)
  await snap('lobby')
  const systemBack=()=>page.evaluate(()=>window.yunhaiBack())
  assert.equal(await systemBack(),false)
  await click('settings')
  assert.equal(await systemBack(),true)
  assert.equal(await page.locator('.veil').count(),0)
  await click('model')
  const model=page.locator('.showcase canvas[data-count="1"]')
  await model.waitFor()
  const backend=await model.getAttribute('data-engine')
  if(cpu)assert.equal(backend,'cpu')
  const view=k=>page.locator('[data-view="'+k+'"]').click()
  const featured=await page.locator('.model-name h2').textContent()
  await snap('showcase')
  await page.keyboard.press('ArrowRight')
  assert.notEqual(await page.locator('.model-name h2').textContent(),featured)
  await view('prev')
  assert.equal(await page.locator('.model-name h2').textContent(),featured)
  const draggable=await model.boundingBox()
  await page.mouse.move(draggable.x+120,draggable.y+130)
  await page.mouse.down()
  await page.mouse.move(draggable.x+365,draggable.y+110,{steps:5})
  await page.mouse.up()
  await view('plus')
  await view('skill')
  await snap('showcase-back')
  await view('reset')
  await view('skill')
  await page.waitForTimeout(300)
  await snap('casting')
  await view('reset')
  await view('idle')
  await page.setViewportSize({width:390,height:844})
  await page.waitForFunction(()=>{
    const active=document.querySelector('.reel [aria-current]').getBoundingClientRect()
    return active.x>0&&active.right<innerWidth
  })
  await snap('showcase-mobile')
  await page.setViewportSize({width:844,height:390})
  await snap('showcase-wide')
  await page.setViewportSize({width:1440,height:900})
  await view('close')
  await model.waitFor({state:'detached'})
  await click('heroes')
  await page.locator('[data-tab=items]').click()
  await snap('items')
  await page.locator('nav [data-tab=heroes]').click()
  await snap('heroes')
  assert.equal(await page.locator('.yb-cards [data-unit]').count(),63)
  await page.fill('.codex-library input[type=search]','船长')
  assert.equal(await page.locator('.yb-cards [data-unit]').count(),1)
  assert.match(await page.locator('.codex-library').textContent(),/烈焰之获[\s\S]*粘性炸弹/)
  await page.click('[data-rank="3"]')
  assert.match(await page.locator('.codex-library').textContent(),/290% AD/)
  await page.click('nav [data-tab=traits]')
  assert.equal(await page.locator('.yb-traits [data-trait]').count(),37)
  await page.click('.yb-traits [data-trait="31"]')
  assert.match(await page.locator('.codex-library').textContent(),/二星爆爆/)
  await snap('traits')
  await page.click('nav [data-tab=heroes]')
  await page.locator('[data-model]').first().click()
  await model.waitFor()
  await page.keyboard.press('Escape')
  await model.waitFor({state:'detached'})
  assert.equal(await page.locator('.codex-library').count(),1)
  await page.keyboard.press('Escape')
  await click('profile')
  await page.fill('#nickname','弈师<青>')
  await page.locator('#profile button').click()
  assert.equal((await profile()).name,'弈师<青>')
  await click('profile')
  await page.fill('#nickname','云游弈师')
  await page.locator('#profile button').click()
  await click('store')
  await page.locator('.panel [data-a=pay]').click()
  await click('pack',0);await click('yes')
  assert.equal((await profile()).gems,120)
  await click('close');await click('skin',3);await click('yes')
  assert.equal((await profile()).gems,0)
  await click('skin',0);await click('close')
  await click('plans');await page.locator('[data-plan]').first().click()
  assert.ok((await page.evaluate(()=>JSON.parse(localStorage.getItem('yunhai.plan.s13.v1')))).length>=6)
  await page.keyboard.press('Escape')
  await click('difficulty');await click('mode',0)
  await click('new')
  const initial=await game()
  assert.equal(initial.players.length,8)
  assert.equal(initial.difficulty,'easy')
  assert.equal(initial.stage,'1-2')
  await click('lock')
  assert.equal((await game()).players[0].locked,true)
  await click('lock')
  assert.equal((await game()).players[0].locked,false)
  await click('buy')
  const cell=page.locator('.bench .occupied').first()
  const dest=page.locator('.slot[data-a=cell]:not(.occupied)').first()
  const idx=+(await dest.getAttribute('data-i'))
  await cell.dragTo(dest)
  assert.ok((await game()).players[0].board[idx])
  await page.waitForTimeout(110)
  await click('rail',1);await click('gear',0);await click('cell',idx)
  assert.equal((await game()).players[0].board[idx].items.length,1)
  assert.equal(Number(await page.locator('.prep-3d canvas').getAttribute('data-count')),await page.locator('.slot.occupied').count())
  await click('cell',idx)
  await click('model')
  await model.waitFor()
  assert.equal(await systemBack(),true)
  await model.waitFor({state:'detached'})
  // The permanent remover must still be available next round.
  await click('clear')
  await click('start');await click('skip')
  assert.equal((await game()).stage,'1-3')
  await click('cell',idx)
  await click('unequip',0)
  assert.equal((await game()).players[0].board[idx].items.length,0)
  await click('clear')
  await click('arrange')
  await click('yes')
  await click('timeline')
  await click('close')
  await click('scout',3)
  assert.equal(Number(await page.locator('.formation canvas').getAttribute('data-count')),await page.locator('.formation [data-preview]').count())
  await snap('scout')
  await click('close')
  await click('leave');await click('resume')
  await click('start')
  assert.ok(Number(await page.locator('.combat-3d canvas').getAttribute('data-count'))>1)
  await click('heroes')
  const frozen=await page.locator('#clock').textContent()
  await page.waitForTimeout(245)
  assert.equal(await page.locator('#clock').textContent(),frozen)
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{
    window.dispatchEvent(new Event('yunhaihide'))
    window.dispatchEvent(new Event('yunhaishow'))
  })
  const pausedAt=await page.locator('#clock').textContent()
  await page.waitForTimeout(185)
  assert.equal(await page.locator('#clock').textContent(),pausedAt)
  assert.match(await act('pause').textContent(),/继续/)
  await click('speed')
  await click('pause')
  await page.reload()
  await click('resume')
  assert.equal((await game()).phase,'battle')
  await click('skip');await click('report');await click('metric');await click('side')
  await click('again');await click('skip')
  assert.equal((await game()).stage,'1-4')
  await click('report');await click('close')
  const seen=new Set()
  // Use the rendered controls for every purchase, choice, combat and settlement.
  // Pick high costs on level-up turns, keep pairs and equip the front row.
  for(let turn=0;turn<80;turn++){
    let m=await game()
    if(!m)break
    if(m.phase==='choice'){
      const type=m.choice.type
      seen.add(type)
      if(type==='augment')await click('rerollChoice',1)
      if(type==='mutation')await page.locator('[data-a=target]:enabled').first().click()
      if(type==='draft'||type==='mutation'){
        assert.equal(Number(await page.locator('.panel canvas').getAttribute('data-count')),await page.locator('.panel [data-preview]').count())
      }
      await snap(type)
      if(type==='draft'&&m.stage==='2-4'){
        assert.ok(await page.locator('.draft button').last().evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
        await page.setViewportSize({width:390,height:844})
        await snap('draft-portrait')
        await page.setViewportSize({width:1440,height:900})
        await snap('draft-desktop')
        await page.setViewportSize({width:844,height:390})
      }
      await click('choose',0)
    }
    while ((await game())?.players[0].season.offers.length) {
      const offer=(await game()).players[0].season.offers[0]
      if (!seen.has(offer.kind)) await snap(offer.kind)
      seen.add(offer.kind)
      await click('season',offer.options.findIndex(o=>!o.cost))
    }
    await page.evaluate(()=>{
      const p=()=>JSON.parse(localStorage.getItem('yunhai.match.s13.v2')).players[0]
      const tap=selector=>document.querySelector(selector)?.click()
      const ui=(a,i)=>tap('[data-a="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]'))
      for(let j=0;j<3 && p().gold>10 && p().level<9;j++)ui('xp')
      const options=Array.from(document.querySelectorAll('.offer')).sort((a,b)=>
        Number(b.classList.contains('upgrade'))-Number(a.classList.contains('upgrade')) ||
        Number(b.querySelector('.cardname span').textContent)-Number(a.querySelector('.cardname span').textContent))
      for(const el of options){
        if(!p().bench.includes(null)&&!el.classList.contains('upgrade'))break
        if(p().gold<2)break
        ui('buy',el.dataset.i)
      }
      if(p().bench.filter(Boolean).length>6){
        const i=p().bench.findIndex(u=>u?.star===1)
        if(i>=0){ui('cell',28+i);ui('sell',28+i)}
      }
      if(p().items.length&&p().board.some(Boolean)){
        const i=p().board.findIndex(u=>u&&u.items.length<3)
        if(i>=0){ui('gear',0);ui('cell',i);ui('yes')}
      }
    })
    if(m.stage==='2-1'){
      await page.setViewportSize({width:390,height:844})
      await snap('mobile')
    }
    if(m.stage==='2-3')await page.setViewportSize({width:844,height:390})
    if(m.stage==='2-5')await page.setViewportSize({width:1440,height:900})
    if(m.stage==='3-1'){
      await click('arrange')
      await click('yes')
      await page.waitForTimeout(280)
      await snap('formation')
    }
    await click('start')
    if(m.stage==='3-2'){await page.waitForTimeout(900);await snap('fight')}
    await click('skip')
    if(m.stage==='3-2'&&!await page.locator('.panel').count()){
      await click('report');await snap('report');await click('close')
    }
    assert.equal(await act('next').count(),0)
  }
  assert.equal(await game(),null)
  assert.ok(seen.has('augment')&&seen.has('draft'))
  assert.equal(await page.locator('.final-ranks .past').count(),8)
  await snap('podium')
  await click('home')
  const u=await profile()
  assert.equal(u.history.length,1)
  assert.equal(u.plays,1)
  await click('quests');await click('claim',0);await click('close')
  assert.ok((await profile()).claimed.includes(0))
  await click('history')
  assert.equal(await page.locator('.past').count(),1)
  await page.evaluate(()=>localStorage.setItem('yunhai.match.s13.v2', JSON.stringify({players:[],phase:'prep'})))
  await page.reload()
  assert.equal(await act('resume').count(),0)
  assert.equal(await act('new').count(),1)
  // Load a late-game formation for a specific deployment and replay regression.
  await click('new')
  await page.evaluate(()=>{
    const k='yunhai.match.s13.v2',g=JSON.parse(localStorage.getItem(k)),p=g.players[0]
    p.board.fill(null)
    p.bench.fill(null)
    for (const [cell,id] of [[24,52],[4,43],[12,24],[23,6]]) {
      p.board[cell]={id,uid:g.uid++,star:1,mutation:null,items:[]}
    }
    p.capacity=4
    p.level=4
    localStorage.setItem(k,JSON.stringify(g))
  })
  await page.reload()
  await click('resume')
  await click('cell',24)
  await click('positionForge')
  await click('forgeCell',22)
  assert.equal((await game()).players[0].board[24].forgeCell,22)
  await click('start')
  const summons=(await game()).battle.frames[0].units.filter(u=>u.summon)
  assert.equal(summons.find(u=>u.name==='海克斯科技锻炉').pos,50)
  assert.ok(summons.some(u=>u.name==='赛恩'))
  await page.waitForSelector('.combat-3d canvas')
  await snap('forge')
  await click('skip')
  // A genuine touch swipe over a packed inventory must not combine items.
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  mobile.on('pageerror',e=>errors.push(e.message))
  await mobile.goto(pathToFileURL(build).href)
  await mobile.tap('[data-a=new]')
  await mobile.evaluate(()=>{
    const k='yunhai.match.s13.v2',g=JSON.parse(localStorage.getItem(k))
    g.players[0].season.offers=[]
    g.players[0].items=Array.from({length:18},(_,i)=>i%8)
    localStorage.setItem(k,JSON.stringify(g))
  })
  await mobile.reload()
  await mobile.tap('[data-a=resume]')
  await mobile.tap('[data-a=rail][data-i="1"]')
  const box=await mobile.locator('.goods').boundingBox()
  const client=await mobile.context().newCDPSession(mobile)
  const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:box.y+box.height/2}]})
  await touch('touchStart',box.x+box.width-5)
  for(let dx=box.width-20;dx>=10;dx-=20)await touch('touchMove',box.x+dx)
  await touch('touchEnd')
  await mobile.waitForFunction(()=>document.querySelector('.goods').scrollLeft>15)
  assert.equal(await mobile.locator('.panel').count(),0)
  await mobile.close()
  assert.deepEqual(errors,[])
  console.log('Offline UI passed',backend,u.history[0].stage,'#'+u.history[0].pos,[...seen])
} catch(e) {
  console.error(errors, (await game())?.stage)
  await snap('failure')
  throw e
} finally {
  await browser.close()
}
