import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname } from 'node:path'

const read = path => readFileSync(path, 'utf8')
const types = { '.png':'image/png', '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg' }
const inline = path => 'data:'+types[extname(path)]+';base64,'+readFileSync(path).toString('base64')
const code = await build({entryPoints:['ui/app.js'],bundle:true,write:false,format:'iife',target:'es2020', minify:true})
const js = code.outputFiles[0].text.replace(/assets\/(?:clouds\.mp3|(?:atelier-paint|jinx-(?:paint|normal|orm))\.png)/g,inline).replace(/<\/script/gi,'<\\/script')
const html = read('index.html')
  .replace(/<script type="importmap">.*?<\/script>/,'')
  .replace('assets/mark.svg',()=>inline('assets/mark.svg'))
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_,path) =>
    '<style>'+read(path).replace(/\.\.\/(assets\/[\w.-]+)/g, (_,p)=>inline(p))+'</style>')
  .replace('<script type="module" src="ui/app.js"></script>', ()=>'<script>'+js+'</script>')
  .replace('</body>',()=>'<template id="font-license">'+read('assets/MaShanZheng-OFL.txt')+'</template><template id="three-license">'+read('assets/Three-LICENSE.txt')+'</template></body>')
mkdirSync('dist', {recursive:true})
writeFileSync('dist/Yunhai.html',html)
console.log('dist/Yunhai.html', (Buffer.byteLength(html)/1048576).toFixed(2),'MiB')
