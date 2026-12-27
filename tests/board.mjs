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
  await page.screenshot({path:resolve(process.env.SCREENSHOTS,name+'.png'),animations:name==='baron-market'?'disabled':'allow'})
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
    for(const [i,hp] of [59,90,78,71,59,51,49,46].entries())g.players[i].hp=hp
    g.ranking=[1,2,3,0,4,5,6,7]
    g.stage='4-3';g.round=18;g.tier=4;g.turn=3
    g.pve=false;g.opponent=1;g.pairs=[{a:0,b:1},{a:2,b:3},{a:4,b:5},{a:6,b:7}]
    for(const player of [p,q]){
      player.board.fill(null);player.bench.fill(null);player.season.offers=[]
      player.level=8;player.capacity=8;player.gold=46
    }
    p.items=[2,5,6,7,76,115,189];p.augments=[5,119,248];q.augments=[52,170,261]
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
  const late=await game()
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
  await click('[data-a=fold]')
  await frame(300)
  await page.setViewportSize({width:2363,height:1053})
  await frame(230)
  await shot('folded')
  const checkPlates=async selector=>{
    const plates=await page.locator(selector).evaluateAll(els=>els.map(el=>{
      const bar=el.querySelector('.yh-gauge').getBoundingClientRect()
      const pip=el.querySelector('.rank-pip').getBoundingClientRect()
      const badges=[...el.querySelectorAll('.worn')].map(n=>n.getBoundingClientRect())
      return bar.width>0&&pip.width>0&&badges.every(r=>r.top>=bar.bottom&&r.left>=pip.left-1&&r.right<=bar.right+1)
    }))
    assert.ok(plates.length>5&&plates.every(Boolean),'星级、血条、装备行的布局错误')
  }
  await checkPlates('.nameplate')
  await click('.hex-spire:not(.spire-foe) .hex-coffer')
  assert.equal(await page.locator('.battle-augments button:visible').count(),3)
  await click('.battle-tabs [data-i="0"]')
  await page.setViewportSize({width:1440,height:900})
  await frame(230)
  await click('.hud [data-a=fold]')
  await click('[data-a=rail][data-i="1"]')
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
      const hud=await rect('.hud')
      const arena=await rect('.field')
      assert.ok(inventory.y>=hud.y+hud.height&&inventory.y+inventory.height<=arena.y)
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
  assert.equal(match.battle.damage,4)
  assert.ok(await page.locator('.yh-token:not([hidden]) .worn').count()>=20)
  assert.equal(await page.locator('.yh-token .worn [data-crest="铁血征服者"]').count(),1)
  await frame(110)
  await shot('combat')
  await checkPlates('.yh-token:not([hidden]) .yh-loadout:not([hidden])')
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
  assert.equal(await page.locator('[data-a=next]').count(),0)
  assert.equal((await game()).phase,'choice')
  await click('.draft [data-a=choose]')
  const advanced=await game()
  assert.equal(advanced.phase,'prep')
  await click('[data-a=report]')
  await click('[data-a=again]')
  assert.equal(+(await page.textContent('.companion .hare-vital em')),match.players[0].hp)
  await click('[data-a=skip]')
  assert.deepEqual(await game(),advanced)
  assert.equal((await game()).players[0].hp,remaining)
  // Use a mid-match snapshot to inspect three real gold augments at screen size.
  await page.evaluate(key=>{
    const g=JSON.parse(localStorage.getItem(key))
    g.stage='4-2';g.quality[2]=2;g.players[0].augments=[5,119]
    g.phase='choice';g.choice={type:'augment',tier:2,options:[207,171,69],
      skipped:[],used:[0,1,0],rerolled:[false,true,false]}
    localStorage.setItem(key,JSON.stringify(g))
  },key)
  await page.reload()
  await frame(1200)
  await click('[data-a=resume]')
  for(const [width,height] of [[1920,864],[844,390],[390,844]]){
    await page.setViewportSize({width,height})
    await frame(400)
    assert.equal(await page.locator('.hx-choice .hx-card:visible').count(),3)
    assert.equal(await page.locator('.hx-roll:disabled').count(),1)
    assert.ok(await page.locator('.hx-roll').last().evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight+1))
    await shot('hex-'+width)
  }
  await click('.hx-roll:enabled')
  assert.equal(await page.locator('.hx-roll:disabled').count(),2)
  await click('.hx-card')
  assert.equal((await game()).phase,'prep')
  assertClear()
  // Play the third loss against the same opponent, then skip the market.
  late.stage='4-2';late.turn=2;late.round=17
  const p=late.players[0]
  p.streak=-2;p.items=[189,204];p.augments=[]
  p.board.fill(null);p.bench.fill(null)
  for(const [i,id] of [8,30,59,33,20,46,53].entries()){
    p.board[[1,3,4,8,22,24,26][i]]={id,uid:late.uid++,items:[],star:1,mutation:null}
  }
  await page.setViewportSize({width:1920,height:864})
  await page.evaluate(([key,g])=>localStorage.setItem(key,JSON.stringify(g)),[key,late])
  await page.reload()
  await frame(1500)
  await click('[data-a=resume]')
  await frame(800)
  const baron='.rail-trait[data-i="6"]'
  assert.equal(await page.textContent(baron+' .lit'),'6')
  await click('[data-a=rail][data-i="1"]')
  await click('.goods [data-item="204"]')
  await click('[data-a=cell][data-i="26"]')
  await click('[data-a=rail][data-i="0"]')
  assert.equal(await page.textContent(baron+' .lit'),'7')
  assert.equal(await page.locator('.worn [data-crest="炼金男爵"]').count(),1)
  await click('[data-a=start]')
  await frame(180)
  await click('[data-a=skip]')
  await frame(500)
  assert.equal((await game()).players[0].streak,-3)
  assert.equal((await game()).players[0].hp,late.players[0].hp-4)
  assert.equal((await game()).players[0].season.shimmer,100)
  const skip='[data-a=season][data-i="3"]'
  assert.match(await page.textContent(skip),/跳过黑市.*220/)
  await shot('baron-market')
  await click(skip)
  assert.equal((await game()).players[0].season.baronHp,220)
  assert.match(await page.textContent(baron+' .chem-progress'),/微光 100.*生命 \+220/)
  await click('.hud [data-a=fold]')
  await frame(650)
  await shot('baron-board')
  for (const [width,height] of [[844,390],[390,844]]) {
    await page.setViewportSize({width,height})
    await frame(250)
    const visible=await page.locator(baron+' .chem-progress').evaluate(el=>{
      const rail=el.closest('.battle-traits').getBoundingClientRect()
      const box=el.getBoundingClientRect()
      return box.bottom<=rail.bottom+1 && box.right<=rail.right+1
    })
    assert.ok(visible,'微光与生命数值应完整可见 '+width)
    await shot('baron-'+width)
  }
  assertClear()
  console.log('双方海克斯柱、头顶装备、右键移动、射程、战斗、伤害投射、重播、单次结算及七炼金黑市通过')
}finally{
  if(errors.length)console.error(errors)
  await browser.close()
}
