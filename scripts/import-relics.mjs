// Authoring only. Supply the original, uncropped encyclopedia captures:
// node scripts/import-relics.mjs radiant.png noncraftable.png gold-remover.png artifacts.png
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { ITEMS } from '../game/content.js'
import { lootIds } from '../ui/loot-icons.js'

const [radiant, supplies, tools, artifacts] = process.argv.slice(2)
assert.ok(artifacts, 'Expected four PNGs: radiant (2363×1053), supplies and gold remover (2340×1063 each), artifacts (2371×1093)')
const asset = name => fileURLToPath(new URL('../assets/'+name, import.meta.url))
const size = 128, bytes = size*size*3
function sheet(file,width,height) {
  const image=execFileSync('ffmpeg',['-v','error','-i',file,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:10<<20})
  assert.equal(image.length,width*height*3,'Unexpected dimensions for '+file)
  return (x,y)=>{
    const tile=Buffer.alloc(bytes)
    for(let row=0;row<size;row++){
      const start=((y+row)*width+x)*3
      image.copy(tile,row*size*3,start,start+size*3)
    }
    return tile
  }
}

const normal=sheet(asset('equipment.webp'),896,896)
const light=sheet(radiant,2363,1053)
const other=sheet(supplies,2340,1063)
const gold=sheet(tools,2340,1063)
const forge=sheet(artifacts,2371,1093)
const tiles=new Map()
// The Void Staff and Kraken's Fury on this sheet aren't in this season.
// Leave those cells empty and use the corresponding *local* completed items.
const rows=[
  [76,72,73,74,77],
  [75,78,79,null,81],
  [null,82,85,86,87],
  [90,88,91,92,95]
]
rows.forEach((ids,row)=>ids.forEach((id,col)=>{
  if(id!=null)tiles.set(id,light(465+239*col,169+212*row))
}))

// The first cell is the radiant Giant Slayer. The remaining 19 cells
// are artifacts, and the partially visible fifth row is on the supplies page.
tiles.set(71,forge(465,166))
const artifactRows=[
  [null,'大亨之铠','死亡之蔑','三相之力','魔蕴'],
  ['金币收集者','中娅悖论','碎舰者','投机者之刃','飞升护符'],
  ['鱼骨头','连指手套','卢登的激荡','密银黎明','智慧末刃'],
  ['禁忌雕像','视界专注','疾射火炮','枯萎珠宝','探索者的护臂']
]

// Transfer only the original gold rim and the curled ornament. In the lower
// right, the ornament is common to all the radiant tiles whereas the art varies.
const frames=[...tiles.values()]
const rim=Buffer.alloc(bytes)
const mask=new Float32Array(size*size)
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x
  if(x>=9&&x<119&&y>=9&&y<119&&(x<52||y<52||x+y<157))continue

  for(let c=0;c<3;c++){
    const values=frames.map(tile=>tile[3*i+c]).sort((a,b)=>a-b)
    rim[3*i+c]=values[9]
  }
  // Trace the two symmetrical curls along their outside black keyline.
  const t=Math.min(x,y)
  const outside=97+Math.max(0,89-t)**1.55*.10
  mask[i]=x<9||x>=119||y<9||y>=119 ? 1 : Math.max(0,Math.min(1,Math.max(x,y)-outside+1))
}
for(const {id,base} of ITEMS){
  if(base==null||tiles.has(id))continue
  const art=normal(base%7*size,Math.floor(base/7)*size)
  const tile=Buffer.from(rim)
  for(let i=0;i<mask.length;i++){
    if(mask[i]===1)continue
    const x=(i%size-9)*127/110,y=(Math.floor(i/size)-9)*127/110
    const u=x%1,v=y%1
    for(let c=0;c<3;c++){
      const src=(Math.floor(y)*size+Math.floor(x))*3+c
      const line=n=>art[n]*(1-u)+art[n+3]*u
      const color=line(src)*(1-v)+line(src+size*3)*v
      tile[i*3+c]=Math.round(tile[i*3+c]*mask[i]+color*(1-mask[i]))
    }
  }
  tiles.set(id,tile)
}

artifactRows.forEach((names,row)=>names.forEach((name,col)=>{
  if(!name)return
  const item=ITEMS.find(i=>i.name===name&&i.category==='神器')
  assert.ok(item,name)
  tiles.set(item.id,forge(465+239*col,166+212*row))
}))
// Additional matching artifacts and support item on the supplies pages.
tiles.set(128,other(441,149)) // 光盾徽章
tiles.set(127,other(680,149)) // 巫妖之祸
tiles.set(155,gold(1397,805)) // 基克的先驱
tiles.set(188,other(441,786)) // 装备拆卸器
tiles.set(189,gold(919,168))  // 金制拆卸器
tiles.set(190,other(1397,574)) // 装备重铸器
tiles.set(192,gold(1158,168)) // 杰作升级
tiles.set(193,other(1158,574)) // 英雄复制器
tiles.set(196,other(680,786)) // 灌铅骰子

// Preserve the provided silhouettes, distinguishing variants by palette.
function palette(id,source,channels) {
  const tile=tiles.get(source)
  tiles.set(id,tile.map((_,i)=>tile[i-i%3+channels[i%3]]))
}
palette(191,190,[0,2,1]) // 变废为宝 · magenta
palette(194,193,[2,1,0]) // 次级 · blue
palette(195,193,[1,0,2]) // 微型 · green

assert.equal(tiles.size,lootIds.length)
const columns=10, height=Math.ceil(lootIds.length/columns)
const atlas=Buffer.alloc(bytes*columns*height)
lootIds.forEach((id,n)=>{
  const tile=tiles.get(id)
  assert.ok(tile,ITEMS[id].name)
  for(let row=0;row<size;row++){
    const start=((Math.floor(n/columns)*size+row)*columns+n%columns)*size*3
    tile.copy(atlas,start,row*size*3,(row+1)*size*3)
  }
})
execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',`${size*columns}x${size*height}`,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-lossless','1',asset('relics.webp')],{input:atlas})
