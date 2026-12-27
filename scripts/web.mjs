// 生产网页与 Android 共用打包入口。版本目录长期缓存，根文档可独立切换。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { androidAssets } from './android-assets.mjs'

const {version}=JSON.parse(readFileSync('package.json','utf8'))
const files=await androidAssets()
const hash=createHash('sha256')
for (const name of Array.from(files.keys()).sort()) {
  const bytes=files.get(name)
  hash.update(name+'\0'+bytes.length+'\0').update(bytes)
}
const folder='v'+version+'-'+hash.digest('hex').slice(0,12)
const root='dist/web'
const rewrite=(name,fn)=>files.set(name,Buffer.from(fn(files.get(name).toString())))
rewrite('index.html',s=>s.replace(' data-boot="scene"','')
  .replace(/(href|src)="(assets\/|ui\/|game\.js)/g,'$1="/'+folder+'/$2'))
rewrite('game.js',s=>s.replace(/assets\/(?:clouds\.mp3|(?:atelier-paint|jinx-(?:paint|normal|orm))\.png)/g,path=>'/'+folder+'/'+path))
for(const [name,data] of files) {
  const dest=join(root,name==='index.html'?'':folder,name)
  mkdirSync(dirname(dest),{recursive:true})
  writeFileSync(dest,data)
  if (/\.(js|css|txt|svg)$/.test(name)) writeFileSync(dest+'.gz',gzipSync(data,{level:9}))
}
console.log(folder)
