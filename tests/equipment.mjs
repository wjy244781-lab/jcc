import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {ITEMS} from '../game/content.js'
import {fuse} from '../game/gear.js'

const executablePath=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
const browser=await chromium.launch(executablePath?{executablePath}:{channel:'chrome'})
const page=await browser.newPage({viewport:{width:2400,height:1080},offline:true,reducedMotion:'reduce',hasTouch:true})
const errors=[]
page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
page.on('requestfailed',r=>errors.push(r.url().slice(0,120)))
page.setDefaultTimeout(6500)
const dir=process.env.SCREENSHOTS
if(dir)mkdirSync(dir,{recursive:true})
const sel=s=>page.locator(s)
const click=s=>sel(s).first().click()
const shot=async name=>{
  if (!dir)return
  await page.mouse.move(0,0)
  await page.waitForTimeout(180)
  await page.screenshot({path:resolve(dir,name+'.png')})
}
const title=()=>sel('.eq-summary h3').textContent()
const grid='.eq-grid [data-item]'
const item=id=>'.eq-grid [data-item="'+id+'"]'
const go=i=>click('[data-group-tab="'+i+'"]')
const recipeIds=()=>sel('.eq-formula').evaluateAll(rows=>rows.map(el=>[...el.querySelectorAll('button')].map(b=>Number(b.dataset.item))))
async function fits() {
  const sizes=await page.evaluate(()=>[...document.querySelectorAll('.eq-tools,.yb-head,.eq-list,.eq-detail,.eq-stat,.eq-actions')].map(el=>{
    const {x,y,right,bottom}=el.getBoundingClientRect()
    return [el.className,x,y,right-innerWidth,bottom-innerHeight,el.scrollWidth-el.clientWidth]
  }))
  for(const [name,x,y,r,b,overflow] of sizes)assert.ok(Math.min(x,y)>=-1&&Math.max(r,b,overflow)<=1,name+' '+JSON.stringify(sizes))
}
try {
  await page.addInitScript(()=>{Date.now=()=>21339})
  await page.goto(pathToFileURL(resolve('dist/Yunhai.html')).href,{waitUntil:'domcontentloaded'})
  await click('[data-a=heroes]')
  await click('nav [data-tab=items]')
  await sel('.eq-summary').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await fits()
  assert.equal(await title(),'暴风之剑')
  const ids=await sel(grid).evaluateAll(els=>els.map(e=>+e.dataset.item))
  assert.deepEqual(await sel('[data-group]').evaluateAll(groups=>groups.map(group=>group.querySelectorAll('[data-item]').length)),[10,55,69,36,34])
  assert.equal(ids.length,ITEMS.length)
  assert.deepEqual([...ids].sort((a,b)=>a-b),ITEMS.map(i=>i.id))
  assert.deepEqual(ids.slice(0,15),[0,1,2,3,4,7,5,44,6,45,14,10,11,12,15])
  async function atlas(selector,columns,rows,expected){
    const assets=await sel(grid+' '+selector).evaluateAll(async icons=>{
      const img=new Image()
      img.src=getComputedStyle(icons[0]).backgroundImage.slice(5,-2)
      await img.decode()
      return [img.width,img.height,icons.map(el=>[
        +el.closest('button').dataset.item,el.style.backgroundPosition,getComputedStyle(el).backgroundSize
      ])]
    })
    assert.deepEqual(assets.slice(0,2),[128*columns,128*rows])
    assert.equal(assets[2].length,expected.length)
    assert.equal(new Set(assets[2].map(row=>row[1])).size,expected.length)
    for(const [id,position,size] of assets[2]){
      const n=expected.indexOf(id)
      assert.ok(n>=0,'Unexpected atlas item '+id)
      const [x,y]=position.split(' ').map(parseFloat)
      assert.ok(Math.abs(x-n%columns*100/(columns-1))<.001&&Math.abs(y-Math.floor(n/columns)*100/(rows-1))<.001,ITEMS[id].name)
      assert.equal(size,columns*100+'% '+rows*100+'%')
    }
  }
  const groupIds=category=>ITEMS.filter(i=>i.category===category).map(i=>i.id)
  await atlas('.equipment-art',7,7,[...ITEMS.slice(0,46).map(i=>i.id),...groupIds('冠冕')])
  const forgeNames=['死亡之蔑','三相之力','魔蕴','金币收集者','中娅悖论','投机者之刃','大亨之铠','碎舰者',
    '枯萎珠宝','鱼骨头','禁忌雕像','视界专注','巫妖之祸','光盾徽章','卢登的激荡','连指手套','疾射火炮',
    '探索者的护臂','密银黎明','飞升护符','智慧末刃']
  const forgeIds=forgeNames.map(name=>ITEMS.find(i=>i.category==='神器'&&i.name===name).id)
  await atlas('.loot-art',10,7,[...groupIds('光明装备'),...forgeIds,155,188,189,190,191,192,193,194,195,196])
  assert.equal(await sel(grid+' .loot-art.radiant').count(),36)
  const crests=await sel(grid+' .s13-crest').evaluateAll(async icons=>{
    const img=new Image()
    img.src=getComputedStyle(icons[0]).backgroundImage.slice(5,-2)
    await img.decode()
    return [img.width,img.height,icons.map(e=>[+e.closest('button').dataset.item,e.dataset.crest,e.style.backgroundPosition])]
  })
  assert.deepEqual(crests.slice(0,2),[1080,1572])
  assert.equal(crests[2].length,21)
  assert.equal(new Set(crests[2].map(row=>row[2])).size,21)
  for(const [id,name] of crests[2])assert.equal(name+'纹章',ITEMS[id].name)
  await shot('basic')
  assert.deepEqual((await recipeIds()).slice(0,6),[[6,14],[2,10],[3,11],[4,12],[7,15],[5,13]])
  await go(1)
  await shot('combined')
  assert.equal(await title(),'暴风之剑')
  await sel(item(31)).evaluate(el=>el.scrollIntoView({block:'start'}))
  await shot('combined-lower')
  assert.equal(await title(),'暴风之剑')
  assert.equal(await sel('[data-group-tab="1"]').getAttribute('aria-current'),'true')
  await go(1)
  await click(item(14))
  assert.equal(await title(),'无尽之刃')
  await shot('recipe')
  await click('.eq-upgrade button')
  assert.equal(await title(),'天顶锋刃')
  assert.equal(await sel('[data-group-tab="3"]').getAttribute('aria-current'),'true')
  await shot('radiant')
  await click('.eq-upgrade button')
  await click('.eq-pair [data-item="0"]')
  assert.equal(await title(),'暴风之剑')
  for (const id of ids.slice(0,10)) {
    await click(item(id))
    const pairs=await recipeIds()
    assert.equal(new Set(pairs.map(([other])=>other)).size,10)
    for (const [other,result] of pairs) assert.equal(fuse(id,other),result)
  }
  await click('[data-matrix]')
  assert.equal(await sel('.yb-matrix button').count(),120)
  await click('.yb-matrix [data-item="14"]')
  assert.equal(await title(),'无尽之刃')
  await page.keyboard.press('Escape')
  await go(2)
  await shot('special')
  await click(item(64))
  assert.equal(await title(),'极客纹章')
  assert.equal(await sel('.eq-detail .eq-link .s13-crest').getAttribute('data-crest'),'极客')
  await sel(item(46)).evaluate(el=>el.scrollIntoView({block:'start'}))
  await click(item(47))
  await sel(item(46)).evaluate(el=>el.scrollIntoView({block:'start'}))
  await shot('emblems')
  await click('.eq-link')
  await sel('.yb-emblem').waitFor()
  assert.equal(await sel('.yb-emblem .s13-crest').getAttribute('data-crest'),'蓝发小队')
  await click('.yb-traits [data-trait="6"]')
  assert.equal(await sel('.yb-emblem .s13-crest').getAttribute('data-crest'),'炼金男爵')
  assert.match(await sel('.yb-side').textContent(),/13\.5/)
  await click('nav [data-tab=items]')
  await go(4)
  await shot('artifact')
  await click(item(115))
  assert.equal(await title(),'大亨之铠')
  await go(2)
  await click(item(189))
  assert.match(await title(),/金制.*拆卸器/)
  await shot('remover')
  await click('[data-search]')
  await sel('.eq-input input').fill('汲取剑')
  await click('.eq-matches [data-id="15"]')
  assert.equal(await title(),'饮血剑')
  await click('[data-search]')
  await sel('.eq-input input').fill('金克丝')
  await shot('search')
  await click('[data-go=heroes][data-id="53"]')
  await click('.yb-back')
  assert.equal(await title(),'饮血剑')
  await sel('.eq-opacity select').selectOption('2')
  assert.equal(await sel('.codex-library').getAttribute('data-opacity'),'2')
  await sel('.eq-opacity select').selectOption('0')
  await go(0)
  await click(item(0))
  for (const [width,height] of [[1440,900],[1024,768],[844,390],[740,360],[640,360],[390,844],[320,660],[590,350]]) {
    await page.setViewportSize({width,height})
    await go(0)
    await shot('items-'+width)
    await fits()
    const rows = await sel('[data-group="0"] button').evaluateAll(buttons=>new Set(buttons.map(b=>b.offsetTop)).size)
    assert.equal(rows,2)
    await go(1)
    await click(item(13))
    assert.equal(await title(),ITEMS[13].name)
    await click('.eq-pair [data-item="0"]')
    assert.equal(await title(),'暴风之剑')
  }
  await page.setViewportSize({width:1440,height:900})
  await page.keyboard.press('Escape')
  await click('[data-a=new]')
  await click('[data-a=rail][data-i="1"]')
  await click('[data-a=items]')
  assert.ok(await sel('.eq-list').evaluate(e=>{
    const {x,y,width,height}=e.getBoundingClientRect()
    return e.contains(document.elementFromPoint(x+width/2,y+height*.1))
  }))
  await shot('in-game')
  await page.keyboard.press('Escape')
  assert.equal(await sel('.codex-library').count(),0)
  assert.deepEqual(errors,[])
  console.log('装备百科通过，204 条、49 张基础和合成装备图、67 张光明及特殊装备图、21 枚可用纹章和炼金男爵、100 个合成方向、全局搜索、矩阵、8 种视口和对局入口。')
}finally{await browser.close()}
