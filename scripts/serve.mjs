import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.svg':'image/svg+xml'}
const port = Number(process.env.PORT || 4183)
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  if (/^vendor\/three\.(module|core)\.min\.js$/.test(path)) {
    try {
      const src = new URL('../node_modules/three/build/'+path.slice(7),import.meta.url)
      const source = await readFile(src)
      return res.writeHead(200, {'Content-Type':types['.js']}).end(source)
    } catch { return res.writeHead(404).end() }
  }
  if (!/^(index\.html|(ui|assets|game)\/[a-zA-Z0-9_.-]+)$/.test(path) || !types[extname(path)]) {
    res.writeHead(404).end()
    return
  }
  try {
    const file = await readFile(new URL('../'+path, import.meta.url))
    res.writeHead(200, {'Content-Type':types[extname(path)], 'Cache-Control':'no-store'}).end(file)
  } catch { res.writeHead(404).end() }
}).listen(port,'127.0.0.1',()=>console.log('云海弈境  http://127.0.0.1:'+port))
