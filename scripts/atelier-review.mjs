// An offline contact book. All model images are rendered from the mesh,
// with the two source images available only in the reference column.
import {copyFileSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {HEROES} from '../game/content.js'

const root='dist/atelier/'
const roster=JSON.parse(readFileSync(root+'manifest.json','utf8'))
const views={front:'正面',face:'面部',angle:'45°',profile:'侧面',back:'背面',weapon:'装备与手部',
  walk:'行走',attack:'普攻',cast:'施法',clay:'灰模',wire:'线框',cycles:'Cycles'}
mkdirSync(root+'refs',{recursive:true})
for(const row of roster){
  const {id}=row
  row.cost=HEROES[id].cost
  row.code=String(id).padStart(2,'0')
  for(const kind of ['face','figure'])copyFileSync('assets/'+kind+id+'.webp',root+'refs/'+kind+id+'.webp')
  for(const view of Object.keys(views))for(const dir of ['new','before']){
    if(dir==='before'&&!['front','face'].includes(view))continue
    const file=view==='cycles'?'cycles/'+row.code+'.png':dir+'/'+row.code+'-'+view+'.webp'
    if(statSync(root+file).size<1500)throw Error('Invalid capture '+file)
  }
}
if(roster.length!==62)throw Error('Incomplete roster')
writeFileSync(root+'index.html',`<!doctype html><html lang="zh-CN"><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>云海弈境 · 弈子造型对照</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1580px;min-height:100vh;background:radial-gradient(ellipse at 54% 26%,#173748,#0a1724 62%,#07131c);color:#eaf0f1;font:15px/1.5 system-ui,"Microsoft YaHei",sans-serif;padding:0 clamp(16px,4vw,72px) 20px}
header,.line,nav,aside,footer{display:flex;align-items:center;gap:12px}header{height:72px;border-bottom:1px solid #92784c80;justify-content:space-between}
strong{color:#ecd6a1;font:600 20px serif;letter-spacing:2px}small{font-size:13px;color:#aac2cb;letter-spacing:1px}
button,select{font:inherit;color:inherit;background:#112936;border:1px solid #3d5865;padding:6px 12px;border-radius:4px;cursor:pointer}
button:is(:hover,:focus-visible),select:hover,button.active{color:#ffdf95;border-color:#dfc184;background:#26333a}
button:active{transform:scale(.98)}select{max-width:174px}nav{gap:7px}nav button{font:23px/1 system-ui}
.line{margin:18px 0;justify-content:space-between;flex-wrap:wrap}h1{margin:0;font:600 29px serif;letter-spacing:3px}
aside{color:#bdd5dc;gap:22px}b{font-variant-numeric:tabular-nums;color:#ffe4ab;margin-left:7px}
main{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
figure{position:relative;margin:0;border:1px solid #ffffff20;background:radial-gradient(ellipse at 50% 42%,#34485a,#0b1824);overflow:hidden;border-radius:5px}
figure:last-child{border-color:#ccb17c99}figcaption{padding:10px 14px;border-bottom:1px solid #ffffff16;letter-spacing:2px;color:#c1d3da;background:#0e202d}
figcaption span{font-size:12px;letter-spacing:1px;color:#82a7ba;float:right;line-height:23px}
figure:last-child figcaption{color:#ffe2a7}figure img{display:block;width:100%;height:min(55vh,36vw,700px);object-fit:contain;cursor:zoom-in}
section{display:grid;grid-template-columns:repeat(12,1fr);gap:7px;margin:18px 0}
section button{padding:0 0 6px;min-width:0;overflow:hidden;font-size:clamp(11px,1vw,15px);white-space:nowrap;color:#b5c6cd}
section img{display:block;width:100%;height:min(7vw,11vh);object-fit:cover;object-position:50% 30%;margin-bottom:5px}
footer{justify-content:space-between;font-size:13px;color:#87a6b2}dialog{background:#07131c;border:1px solid #967743;padding:4px;cursor:zoom-out}dialog::backdrop{background:#020a10ee}dialog img{display:block;max-width:92vw;width:auto;height:89vh;object-fit:contain}
@media(max-width:850px){body{padding:0 10px 20px}header{height:auto;padding:14px 0;flex-wrap:wrap}.line{margin:12px 0}main{gap:5px}figcaption{font-size:12px;padding:6px;letter-spacing:0}figcaption span,footer small{display:none}nav{gap:5px}nav>*{padding:5px 8px}h1{font-size:23px}aside{font-size:12px;gap:10px}section{grid-template-columns:repeat(6,1fr);gap:5px}section img{height:13vw}section button{font-size:11px}figure img{height:43vw}}
</style>
<header><strong>云海弈境　<span style="color:#9cb9c3">弈子造型对照</span></strong>
<nav><select aria-label="筛选费用" id="cost"><option value="0">全部费用</option>${[1,2,3,4,5,6].map(c=>'<option value="'+c+'">'+c+' 费</option>').join('')}</select>
<button id="prev" aria-label="上一位">‹</button><select aria-label="选择弈子" id="hero"></select><button id="next" aria-label="下一位">›</button>
</nav></header>
<div class="line"><nav><h1></h1><small></small></nav><aside></aside></div>
<main>
<figure><figcaption>参考原画<span>项目素材</span></figcaption><img alt="原画"></figure>
<figure><figcaption>改造前<span>1.8.7</span></figcaption><img alt="原模型"></figure>
<figure><figcaption id="current"></figcaption><img alt="新模型"></figure>
</main>
<section aria-label="切换视角"></section>
<footer>点击图片放大　·　← → 切换弈子　·　Esc 退出大图<small>62 名弈子　/　金克丝沿用原模型</small></footer>
<dialog aria-label="放大查看"><img alt="大图"></dialog>
<script>
const all=${JSON.stringify(roster)},views=${JSON.stringify(views)}
const get=q=>document.querySelector(q),cost=get('#cost'),hero=get('#hero'),dialog=get('dialog')
const [ref,old,updated]=document.querySelectorAll('figure img')
let roster=all,which='front'
const source=(r,v)=>v==='cycles'?'cycles/'+r.code+'.png':'new/'+r.code+'-'+v+'.webp'
function refresh(id){
  roster=all.filter(r=>!+cost.value||r.cost==cost.value)
  hero.replaceChildren(...roster.map(r=>new Option(r.name,r.id)))
  if(roster.some(r=>r.id===id))hero.value=id
  show()
}
function show(){
  const r=roster[hero.selectedIndex]
  get('h1').textContent=r.name
  get('.line small').textContent=r.cost+' 费　·　'+(hero.selectedIndex+1)+' / '+roster.length
  get('aside').innerHTML='赏鉴三角面 <b>'+r.exhibit.toLocaleString()+'</b>　棋盘三角面 <b>'+r.board.toLocaleString()+'</b>　骨骼 <b>'+r.bones+'</b>'
  get('#current').innerHTML='改造后 · '+views[which]+'<span>'+(which==='cycles'?'Blender':'WebGL 2')+'</span>'
  ref.src='refs/'+(which==='face'?'face':'figure')+r.id+'.webp'
  old.src='before/'+r.code+'-'+(which==='face'?'face':'front')+'.webp'
  updated.src=source(r,which)
  for(const b of document.querySelectorAll('section button')){
    b.classList.toggle('active',b.value===which)
    b.setAttribute('aria-pressed',String(b.value===which))
    b.firstChild.src=source(r,b.value)
  }
  history.replaceState(null,'','#'+r.id+'-'+which)
}
for(const [v,title] of Object.entries(views)){
  const b=document.createElement('button')
  b.value=v
  const img=new Image()
  img.alt=''
  b.append(img,title)
  b.onclick=()=>{which=v;show()}
  get('section').append(b)
}
function step(dir){hero.selectedIndex=(hero.selectedIndex+roster.length+dir)%roster.length;show()}
get('#prev').onclick=()=>step(-1)
get('#next').onclick=()=>step(1)
cost.onchange=()=>refresh(+hero.value)
hero.onchange=show
for(const img of [ref,old,updated])img.onclick=()=>{dialog.firstChild.src=img.src;dialog.showModal()}
dialog.onclick=()=>dialog.close()
document.onkeydown=e=>{
  if(dialog.open||e.target.tagName==='SELECT')return
  if(e.key==='ArrowLeft')step(-1)
  if(e.key==='ArrowRight')step(1)
}
const [id,v]=location.hash.slice(1).split('-')
if(Object.hasOwn(views,v))which=v
refresh(id?+id:61)
</script></html>`)
