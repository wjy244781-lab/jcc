import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  args:process.env.WEBGL==='0'?['--disable-webgl','--no-proxy-server']:['--no-proxy-server']
})
const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true})
const errors=[]
page.on('pageerror',error=>{errors.push(error.message);console.error(error)})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
const shot=async name=>{
  if(!process.env.SCREENSHOTS)return
  mkdirSync(process.env.SCREENSHOTS,{recursive:true})
  await page.screenshot({path:resolve(process.env.SCREENSHOTS,name+'.png')})
}
const key='yunhai.match.s13.v2'
const game=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
const click=selector=>page.locator(selector).first().click()
const rect=selector=>page.locator(selector).first().boundingBox()
const frame=ms=>page.clock.fastForward(ms)
const assertClear=()=>assert.deepEqual(errors,[])
page.setDefaultTimeout(5000)
try{
  const now=Date.now()
  await page.clock.install({time:now})
  await page.clock.pauseAt(now+5000)
  await page.addInitScript(()=>{Date.now=()=>21339})
  await page.goto(process.argv[2]||pathToFileURL(resolve('dist/Yunhai.html')).href,{timeout:60000})
  await frame(1500)
  await click('[data-a=new]')
  await frame(2500)
  await shot('first')
  assertClear()
  // Use a real save with late-game gear and enemy augments to cover both sides.
  await page.evaluate(key=>{
    const g=JSON.parse(localStorage.getItem(key))
    const p=g.players[0],q=g.players[1]
    g.stage='4-3';g.round=19;g.tier=4;g.turn=3
    g.pve=false;g.opponent=1;g.pairs=[{a:0,b:1},{a:2,b:3},{a:4,b:5},{a:6,b:7}]
    for(const player of [p,q]){
      player.board.fill(null);player.bench.fill(null);player.season.offers=[]
      player.level=8;player.capacity=8;player.gold=46
    }
    p.items=[2,5,6,7,19,23];p.augments=[5,119,248];q.augments=[52,170,261]
    const unit=(id,items=[],star=1)=>({id,uid:g.uid++,star,items,mutation:null})
    p.board[1]=unit(48,[35,38],2)
    p.board[3]=unit(18,[],2)
    p.board[5]=unit(28)
    p.board[16]=unit(42)
    p.board[21]=unit(53,[8,11,46],2)
    p.board[24]=unit(61,[29])
    p.board[27]=unit(54)
    for(const [i,id] of [5,11,22,12,43,40,44].entries())p.bench[i]=unit(id,i===2?[3,16]:[])
    for(const [i,id] of [62,58,50,30,60,52,56,45].entries()){
      q.board[[0,2,4,6,21,23,25,27][i]]=unit(id,i%2?[11,20,28]:[35,38],3)
    }
    g.enemy=q
    localStorage.setItem(key,JSON.stringify(g))
  },key)
  await page.reload()
  await frame(1200)
  await click('[data-a=resume]')
  await frame(1400)
  assertClear()
  assert.equal(await page.locator('.companion').count(),2)
  assert.equal(await page.locator('.spire .socket.lit').count(),6)
  assert.equal(await page.locator('.piece-info:not(.rival)[data-pos="21"] .worn').count(),3)
  assert.equal(await page.locator('.piece-info .worn [data-crest="铁血征服者"]').count(),1)
  assert.equal(await page.locator('.reserve .worn').count(),2)
  const field=await rect('.field')
  await page.mouse.move(10,10)
  await shot('formation')
  await click('.goods [data-a=gear]')
  assert.ok(await page.locator('.wear-preview.blocked').count()>0)
  assert.ok(await page.locator('.wear-preview .relic').count()>0)
  await shot('gear')
  await click('[data-a=clear]')
  await click('.spire .socket.lit')
  await frame(200)
  await page.waitForSelector('.yb-effects .is-active')
  await page.keyboard.press('Escape')
  const target={x:field.x+field.width*.59,y:field.y+field.height*.68}
  await page.mouse.click(target.x,target.y,{button:'right'})
  await frame(70)
  await shot('waypoint')
  for(let i=0;i<20;i++)await frame(80)
  const hero=await rect('.companion .hare-model')
  assert.ok(Math.abs(hero.x+hero.width/2-target.x)<2)
  assert.ok(Math.abs(hero.y+hero.height*.917-target.y)<2)
  await click('[data-a=cell][data-i="21"]')
  assert.ok(await page.locator('.reachable').count()>6)
  await frame(70)
  await shot('range')
  await click('[data-a=clear]')
  for(const [width,height] of [[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await frame(220)
    await shot('board-'+width)
    if(width<height){
      const inventory=await rect('.goods')
      const bench=await rect('.bench')
      const shop=await rect('.dock')
      assert.ok(inventory.y>=bench.y+bench.height&&inventory.y+inventory.height<=shop.y)
      assert.ok(inventory.height>20)
    }
    const hud=await rect(width>height?'.hud':'.leftbar')
    const tops=await page.locator('.first-row .worn').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().top))
    assert.ok(Math.min(...tops)>hud.y+hud.height,'装备行与顶栏重叠 '+width+'px')
  }
  const empty=await rect('.field [data-a=cell][data-i="10"]')
  const xy=[empty.x+empty.width*.5,empty.y+empty.height*.5]
  await page.touchscreen.tap(...xy)
  await frame(35)
  assert.ok(await page.locator('.waypoint').isVisible())
  for(let i=0;i<20;i++)await frame(80)
  const arrival=await rect('.companion .hare-model')
  assert.ok(Math.abs(arrival.x+arrival.width/2-xy[0])<2)
  assert.ok(Math.abs(arrival.y+arrival.height*.917-xy[1])<2)
  await page.setViewportSize({width:1440,height:900})
  await frame(120)
  await page.mouse.click(field.x+field.width*.126,field.y+field.height*.85,{button:'right'})
  for(let i=0;i<20;i++)await frame(80)
  await click('[data-a=start]')
  await frame(60)
  const match=await game()
  assert.ok(match.battle.damage>0)
  assert.ok(await page.locator('.yh-token:not([hidden]) .worn').count()>=20)
  assert.equal(await page.locator('.yh-token .worn [data-crest="铁血征服者"]').count(),1)
  await frame(110)
  await shot('combat')
  for(const [width,height] of [[844,390],[390,844],[1440,900]]){
    await page.setViewportSize({width,height})
    await frame(40)
    await shot('combat-'+width)
    const hud=await rect(width>height?'.hud':'.leftbar')
    const tops=await page.locator('.first-row .worn:visible').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().top))
    assert.ok(Math.min(...tops)>hud.y+hud.height,'战斗装备行与顶栏重叠 '+width+'px')
  }
  await click('[data-a=pause]')
  const clock=await page.textContent('#clock')
  await frame(450)
  assert.equal(await page.textContent('#clock'),clock)
  await click('[data-a=pause]')
  for(let n=0;n<3&&await page.textContent('[data-a=speed]')!=='4×';n++)await click('[data-a=speed]')
  assert.equal(await page.textContent('[data-a=speed]'),'4×')
  for(let i=0;i<100&&!(await page.locator('.life-fx').count());i++)await frame(149)
  assert.equal(await page.locator('.life-fx').count(),1)
  await frame(140)
  await frame(140)
  await shot('volley')
  await frame(130)
  await frame(90)
  await shot('life')
  const remaining=Math.max(0,match.players[0].hp-match.battle.damage)
  assert.equal(+(await page.textContent('.companion .hare-vital em')),remaining)
  assert.equal((await game()).players[0].hp,match.players[0].hp)
  for(let i=0;i<5;i++)await frame(140)
  await click('[data-a=again]')
  assert.equal(+(await page.textContent('.companion .hare-vital em')),match.players[0].hp)
  await click('[data-a=skip]')
  await click('[data-a=next]')
  assert.equal((await game()).players[0].hp,remaining)
  assertClear()
  console.log('双方海克斯柱、头顶装备、右键移动、射程、战斗、伤害投射、重播与单次结算通过')
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
