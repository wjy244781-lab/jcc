import {readFileSync} from 'node:fs'
import {build} from 'esbuild'

// Use the same bundle as the stand-alone game, but with separate web assets.
// Large data URLs in a single document delay the Android WebView's first frame.
export async function androidAssets(){
  const files=new Map()
  const load=file=>files.set(file,readFileSync(file))
  const html=readFileSync('index.html','utf8')
    .replace('<html lang="zh-CN">','<html lang="zh-CN" data-boot="scene">')
    .replace(/<script type="importmap">.*?<\/script>/,'')
    .replace('<script type="module" src="ui/app.js"></script>','<script src="game.js"></script>')
  for(const [,path] of html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)){
    load(path)
    for(const [,src] of files.get(path).toString().matchAll(/\.\.\/(assets\/[\w.-]+)/g))load(src)
  }
  for(const file of ['assets/mark.svg','assets/clouds.mp3','assets/MaShanZheng-OFL.txt','assets/Three-LICENSE.txt','assets/atelier-paint.png','assets/jinx-paint.png','assets/jinx-normal.png','assets/jinx-orm.png'])load(file)
  const bundle=await build({entryPoints:['ui/app.js'],bundle:true,write:false,format:'iife',target:'es2020',minify:true})
  files.set('game.js',Buffer.from(bundle.outputFiles[0].contents))
  files.set('index.html',Buffer.from(html))
  return files
}
