// Render an offline review from the archived Cycles frames, including historical passes.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve('dist/jinx-polish')
const file = name => join(root, name)
const observations = [
  '抬起下巴，重新调整颧骨和鼻梁。下颌外轮廓仍偏圆。',
  '收窄下颌，压低上眼睑，调整虹膜大小和两侧嘴角的高度差。',
  '把脸部单独展开到纹理图集，补眼周过渡、雀斑和闭眼时的睫毛线。',
  '分开主发束与细发，顺着发流绘制高光，降低发根亮度。',
  '重塑耳廓，检查颈部到肩带的过渡，调整手指弯曲与握持。',
  '改变抬炮轨迹和前握柄位置，给手掌留出空间，调整辫梢避开小腿。',
  '联动眨眼、视线和单侧挑眉，调整托炮、收手和迈步时的动作。',
  '补发际线碎发、唇缘和眼中反光，在游戏中放大检查表情。',
  '将鼻翼融入连续的面部曲面，柔化颈部色调，仰角下仍能看见鼻翼边缘的细缝。',
  '修整鼻尖与鼻翼的过渡，复查双侧轮廓、眨眼、握持和四段动作。'
]
const labels = {
  'key-art':'紫色棚光', portrait:'头像机位', face:'面部', 'face-angle':'面部斜角', 'face-left':'左前侧',
  'face-right':'右前侧', 'face-profile':'面部侧视', level:'平视', temple:'鬓角', aim:'瞄准', blink:'眨眼',
  front:'正面', 'three-quarter':'右前 45°', profile:'右侧', 'rear-right':'右后 45°', back:'背面',
  'rear-left':'左后 45°', reverse:'左侧', left:'左前 45°', weapon:'鲨鱼炮', grip:'持炮手', free:'放松手',
  support:'托炮手', walk:'行走', stride:'跨步', attack:'普攻', cast:'施法', kick:'后坐力', clay:'灰模', wire:'线框',
  'gallery-portrait':'游戏面部特写','gallery-orbit':'旋转','gallery-idle':'待机','gallery-detail':'放大',
  'gallery-mobile':'手机竖屏模拟','gallery-walk':'行走','gallery-attack':'普攻','gallery-skill':'施法','gallery-return':'返回'
}
function image(src, label, eager=false) {
  return `<a href="${src}"><figure><img src="${src}" loading="${eager?'eager':'lazy'}" alt="${label}"><figcaption>${label}</figcaption></figure></a>`
}
function gallery(folder) {
  const views = Object.keys(labels).map(name => [name, ['png','webp'].map(ext=>folder+'/'+name+'.'+ext).find(f=>existsSync(file(f)))])
  return views.filter(([,src])=>src).map(([name,src])=>image(src,labels[name])).join('')
}
function copy(from,to) {
  if (existsSync(from)) copyFileSync(from,file(to))
}
mkdirSync(file('process'), {recursive:true})
copy('dist/audit-work/original-dense/summary.txt','00/summary.txt')
for (const pass of ['before','pass1','pass2','pass3','pass4','after']) {
  for (const view of ['trigger','free','attack']) copy(`dist/hand-work/${pass}/${view}.png`,`process/${view}-${pass}.png`)
}
for (const pass of ['before','first','second','third','after','walk','motion-review','hand-test/latest','hand-test/finalviews']) {
  copy('dist/motion-work/'+pass+'.jpg','process/motion-'+pass.split('/').pop()+'.jpg')
}
const processLabel = {trigger:'扳机手',free:'放松手',attack:'托炮手',motion:'动作',before:'修改前',after:'合并前复查',
  first:'第一轮',second:'第二轮',third:'第三轮',latest:'收手',finalviews:'托炮复查',walk:'行走',review:'连贯性'}
const extra = readdirSync(file('process')).filter(x=>/^[a-z0-9-]+\.(jpg|png)$/.test(x)).sort().map(x=>{
  const label=x.split('.')[0].split('-').map(p=>processLabel[p]||p).join(' · ')
  return image('process/'+x,label)
}).join('')
const pad = i=>String(i).padStart(2,'0')
const rounds = observations.map((text,i)=>{
  const n=pad(i+1)
  return `<section id="s${n}"><div class="plate">
    <header><h2>金克丝　<span>面部对照</span></h2><b>BLENDER　 /　 ${n}　—　10</b></header>
    <div class="triptych">${image('00/matched.png','修改前　·　同机位',true)}${image('portrait.png','目标　·　头像原画',true)}${image(n+'/portrait.png','第 '+n+' 轮　·　Cycles 渲染',true)}</div>
    <p>${text}</p></div>
    <div class="triptych full">${image('00/front.png','修改前')}${image('reference.png','目标　·　全身原画')}${image(n+'/front.png','第 '+n+' 轮　·　全身')}</div>
    <details ${n==='10'?'open':''}><summary>查看本轮各机位原图</summary><div class="grid">${gallery(n)}</div></details></section>`
}).reverse().join('')
function sampleStats(path) {
  const lines=readFileSync(file(path),'utf8').split('\n')
  const hits = name=>lines.filter(s=>s.startsWith(name+' | ')).reduce((n,s)=>n+parseInt(s.split('|')[1]),0)
  return [hits('torso / launcher'),hits('handL / launcher'),hits('handR / launcher'),hits('shinL / braidL'),hits('bootL / braidL')]
}
const old=sampleStats('00/summary.txt'), now=sampleStats('10/collision/summary.txt')
const stats=['躯干与炮身','左手与炮身','右手与炮身','左小腿与辫子','左靴与辫子'].map((name,i)=>
  `<tr><td>${name}</td><td>${old[i]}</td><td>${now[i]}</td></tr>`).join('')
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>金克丝 · 角色精修记录</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1440px;background:#0a1220;color:#e8eef9;font:17px/1.6 system-ui,sans-serif;padding:0 20px 70px}
h1,h2,p,figure{margin:0}h1{font-size:clamp(32px,5vw,78px);line-height:1.2}h2{font-size:28px}h2 span,b,a{color:#8adcef}
a{text-decoration:none}a:hover,summary:hover{color:#fc9ece}p{color:#c4d1e4;margin-top:16px}b{letter-spacing:2px;font-size:14px}
nav,header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
nav{padding:18px 0;border-bottom:1px solid #344355}nav a{padding:5px}
main{display:grid;grid-template-columns:48% 52%;align-items:center;background:#121e31}
main>div{padding:8%}main h1{margin:14px 0 32px}img,video{display:block;width:100%;object-fit:contain}video{max-height:82vh;background:#090e17}
section{margin-top:40px;padding:26px 0 0;border-top:1px solid #344355}.plate{padding:26px 28px 20px;background:#111e30}
.triptych,.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:20px}
figcaption{text-align:center;padding:10px;background:#1b2b42;font-weight:600}figure{background:#111e30}
.triptych img{aspect-ratio:1}.triptych a:nth-child(2){color:#fbabd6}.full img{aspect-ratio:3/4}
.grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.grid img{aspect-ratio:1}
summary{padding:16px 0;cursor:pointer;color:#86d8ee}table{width:100%;border-collapse:collapse;margin:18px 0}
th,td{text-align:left;padding:8px;border-bottom:1px solid #253652}td:last-child{color:#8ee0cb}
@media(max-width:740px){main{display:block}.triptych{grid-template-columns:1fr}.plate{padding:12px}h2{font-size:22px}}
</style><body>
<main><img src="10/key-art.png" alt="金克丝特写"><div><b>CHARACTER STUDY　 /　 01</b><h1>金克丝</h1>
<p>十轮角色精修记录。每轮保留当时的 Blender 渲染，面部与全身分别对照两张原画。点击画面可查看原始尺寸。</p>
<p><a href="#s10">面部对照</a>　<a href="#movie">动作短片</a>　<a href="#game">游戏实机</a>　<a href="#audit">穿模复查</a></p>
<p><a href="blender/Jinx.blend">Blender 工程</a>　<a href="Jinx.glb">角色 GLB</a>　<a href="Fishbones.glb">鲨鱼炮 GLB</a></p></div></main>
<nav>按轮次查看 ${observations.map((_,i)=>'<a href="#s'+pad(i+1)+'">'+pad(i+1)+'</a>').join('')}<a href="#process">手部与动作分项</a></nav>
${rounds}
<section id="movie"><h2>动画与表情</h2><p>从保存的 Blender 工程重新渲染，24 帧每秒。<a href="Jinx.mp4">打开 MP4</a></p><video controls playsinline preload="none" poster="10/key-art.png" src="Jinx.mp4"></video></section>
<section id="game"><h2>游戏实机与 WebGL 视图</h2><p>赏鉴里的眼睛图标切换面部特写，拖动可旋转。手机画面来自浏览器竖屏模拟。</p><div class="grid">${gallery('game')}</div></section>
<section id="audit"><h2>动作中的穿模复查</h2><p>待机、行走、普攻和施法共 1,004 个采样点，每隔四分之一帧取样并包含动作末帧。每次检查 24 个区域之间的 276 组组合。表内记录发生表面相交的采样点数。</p>
<table><tr><th>检查区域</th><th>修改前</th><th>第十轮</th></tr>${stats}</table>
<p>炮身与握柄分别统计。辫根与后颈、腰带与弹药绑带连接处仍有接触。检查不覆盖同一区域内部、完全包裹、采样间隙和实机动作混合的全部姿态。</p>
<p><a href="00/summary.txt">上一版记录</a>　<a href="10/collision/summary.txt">第十轮记录</a>　<a href="10/collision/audit.csv">逐帧数据</a></p></section>
<section id="process"><h2>手部与动作分项</h2><p>这些是并入整身模型前的局部试作。发型、面部及光照以本页第十轮为准。</p><div class="grid">${image('reference.png','全身原画')}${extra}</div></section></body></html>`
writeFileSync(file('index.html'),html)
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'})
try {
  const page = await browser.newPage({viewport:{width:1480,height:980},offline:true})
  await page.goto(pathToFileURL(file('index.html')).href)
  for (let i=1;i<=10;i++) {
    const n=pad(i)
    await page.locator('#s'+n+' .plate').screenshot({path:file(n+'/comparison.png')})
  }
} finally {
  await browser.close()
}
