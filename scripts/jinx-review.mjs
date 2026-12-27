// Build an offline review book from Blender renders, artwork and the shipping viewer.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {copyFileSync,writeFileSync,existsSync} from 'node:fs'

const root=resolve('dist/jinx')
const path=file=>resolve(root,file)
const source='resource/S13_双城传说Ⅱ/'
copyFileSync(source+'全身图/5费/54_金克丝.png',path('reference.png'))
copyFileSync(source+'头像/5费/54_金克丝.png',path('portrait.png'))
if(process.argv[2])copyFileSync(process.argv[2],path('before.png'))
const previous=existsSync(path('before.png'))?'before.png':'blender/00/front.png'
const labels={
  front:'正面', 'three-quarter':'45°',profile:'侧面',back:'背面',
  face:'面部', 'face-angle':'面部 45°','face-profile':'侧脸',
  weapon:'鲨鱼炮',clay:'灰模',wire:'三角网格',walk:'行走',attack:'普攻',cast:'施法'
}
const stages=[
 ['五官与表情','收窄颊部和下巴，抬起单侧唇峰与眉尾。加深眼窝，保留粉紫色虹膜和细小雀斑。'],
 ['人体与重心','修整锁骨、肱三头肌、手指和小腿轮廓。对照灰模检查肩胯倾斜、腰腹转折和关节。'],
 ['发束与服装','调整偏分刘海的分叉、垂落方向和双辫弧线。调整皮革侧缝、膝部布褶和辫尾收束。'],
 ['鲨鱼火箭炮','重构锯齿形上颚、粉色下牙、机械转轴、管线和膛内结构，细调炮口锥度和前缘。'],
 ['材质与布光','在三张 2048 × 2048 贴图基础上调整皮肤散射、发丝方向高光和金属反射。增加柔光与落地阴影。'],
 ['骨骼与动作','双辫分别由九节骨骼驱动。折叠握柄、掌心和指节随抬炮动作联动，待机和射击分别设姿。'],
 ['游戏接入','将 Blender 形态键偏移写回游戏网格。在赏鉴界面检查四段动作、放大视角和握柄收放。']
]
const pane=(src,label)=>'<a href="'+src+'"><img src="'+src+'" alt="'+label+'"><span>'+label+'</span></a>'
const sections=stages.map(([title,note],i)=>{
 const n='0'+(i+1),dir='blender/'+n+'/'
 const shots=Object.entries(labels).filter(([k])=>existsSync(path(dir+k+'.png')))
 const detail=['face','clay','back','weapon','face','attack','face'][i]
 const hero='<div class="compare">'+pane(previous,'修改前')+pane('reference.png','原画')+
    pane(dir+'front.png','Blender · '+title)+pane(dir+detail+'.png',labels[detail])+'</div>'
 return '<section id="s'+n+'"><div class="plate"><h2><b>'+n+'</b>'+title+'</h2>'+hero+'<p>'+note+'</p></div>'+
  '<div class="grid">'+shots.map(([k,label])=>pane(dir+k+'.png',label)).join('')+'</div></section>'
}).join('')
const game=Object.entries(labels).filter(([k])=>existsSync(path('game/'+k+'.webp'))).map(([k,label])=>pane('game/'+k+'.webp',label))
const screens=['idle','detail','walk','attack','skill','return'].filter(k=>existsSync(path('game/gallery-'+k+'.png')))
const ui=screens.map(k=>pane('game/gallery-'+k+'.png',({idle:'待机',walk:'行走',attack:'普攻',skill:'施法',detail:'放大',return:'收势'})[k]))
const html=`<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>金克丝 · 模型审阅</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#0b141f;color:#f0eeed;font:16px/1.65 system-ui,sans-serif;max-width:1540px}
a{color:#98c9ef;text-decoration:none}img{width:100%;object-fit:contain;display:block;background:#142330}a:hover img{outline:1px solid #8fd8f3}
h1,h2,p{margin:0}h1{font-size:38px}h2{font-size:27px;font-weight:560;letter-spacing:1px}
b{color:#eb9bbb;letter-spacing:3px;padding-right:18px}p{margin-top:22px;color:#b8cbd9}
span{display:block;padding-top:8px;color:#d2e5f5;text-align:center;font-size:15px}
header,.plate,footer{padding:30px 3%}nav{display:flex;gap:22px;flex-wrap:wrap;margin-top:18px}
section{border-top:1px solid #293e4e;padding-bottom:48px}
.compare,.grid,.ui{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:20px}
.compare img{height:39vw;max-height:646px}.grid,.ui{margin:8px 3%;gap:18px;grid-template-columns:repeat(5,1fr)}.grid img{aspect-ratio:.78}
.ui{grid-template-columns:repeat(2,1fr);margin-top:28px}
@media(max-width:840px){.compare,.grid,.ui{grid-template-columns:repeat(2,1fr)}.compare img{height:65vw}h2{font-size:22px}}
</style><header><h1>金克丝 · 角色制作记录</h1><nav>${stages.map(([title],i)=>'<a href="#s0'+(i+1)+'">'+title+'</a>').join('')}<a href="#runtime">实时画面</a></nav>
<div class="compare">${pane('portrait.png','头像参考')}${pane('blender/07/face.png','Blender 特写')}${pane('game/face.webp','游戏特写')}${pane('game/front.webp','游戏全身')}</div>
<p>点击任意图片查看原尺寸。背面、侧面和动作依据正面原画推演。各阶段截图记录了当时的制作状态。</p></header>
${sections}<section id="runtime"><div class="plate"><h2>游戏实时渲染</h2></div><div class="grid">${game.join('')}</div><div class="ui">${ui.join('')}</div></section>
<footer>${existsSync(path('Jinx.mp4'))?'<video controls preload="none" poster="blender/07/front.png" style="width:100%;max-height:81vh" src="Jinx.mp4"></video>':''}<nav><a href="blender/Jinx.blend">Blender 工程</a><a href="Jinx.glb">动画角色 GLB</a><a href="Fishbones.glb">独立武器 GLB</a></nav></footer></html>`
writeFileSync(path('index.html'),html)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'})
try{
 const page=await browser.newPage({viewport:{width:1480,height:950},offline:true})
 await page.goto(pathToFileURL(path('index.html')).href)
 for(let i=1;i<=7;i++){
   const plate=page.locator('#s0'+i+' .plate')
   await plate.screenshot({path:path('blender/0'+i+'/comparison.png')})
 }
}finally{await browser.close()}
