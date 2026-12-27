// node scripts/import-equipment-icons.mjs basic.jpg combined-top.jpg combined-bottom.jpg
// The three original 2400×1080 captures are only needed when rebuilding the atlas.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const files = process.argv.slice(2)
assert.equal(files.length, 3, 'Expected basic, combined-top and combined-bottom screenshots')

// Rows of item IDs in each capture. A few recipes have different names in S13.
// 15 汲取剑, 18 虚空之杖, 22 海妖之怒, 31 振奋盔甲, 39 强袭者的链枷, 41 秘法手套.
const captures = [
  { y:243, ids:[0,1,2,3,4, 7,5,44,6,45] },
  { y:188, ids:[14,10,11,12,15, 13,16,17,18,19, 22,20,23,24,25, 28,26,29,30,33] },
  { y:158, ids:[31,34,37,35,43, 40,38,67,21,27, 32,36,42,39,41, 8,9,69,68] }
]
const columns = [459,721,982,1244,1505]
const size = 128, width = size*7
const pixels = Buffer.alloc(width*width*3)
const seen = new Set()
function ffmpeg(args, input) {
  return execFileSync('ffmpeg', ['-v','error', ...args, 'pipe:1'], { input, maxBuffer:10*1024*1024 })
}
for (const [index, {y, ids}] of captures.entries()) {
  const source = ffmpeg(['-i', files[index], '-frames:v','1','-c:v','ppm','-f','image2pipe'])
  const header = 'P6\n2400 1080\n255\n'
  assert.equal(source.subarray(0, header.length).toString(), header, 'Expected 2400×1080 RGB')
  for (const [i, id] of ids.entries()) {
    // Atlas slots 0–45 match the game IDs. Crowns 67–69 follow immediately.
    const slot = id>=67 ? id-21 : id
    assert.ok(slot>=0 && slot<49 && !seen.has(slot))
    seen.add(slot)
    const x0 = columns[i%5], y0 = y+213*Math.floor(i/5)
    for (let row=0; row<size; row++) {
      const from = header.length + ((y0+row)*2400+x0)*3
      const to = ((Math.floor(slot/7)*size+row)*width + slot%7*size)*3
      source.copy(pixels, to, from, from+size*3)
    }
  }
}
assert.equal(seen.size, 49)
const webp = ffmpeg(['-f','rawvideo','-pix_fmt','rgb24','-s',width+'x'+width,'-i','pipe:0',
  '-frames:v','1','-c:v','libwebp','-lossless','1','-compression_level','6','-f','image2pipe'], pixels)
// Stream a single, complete image. The animation muxer needs a seekable output.
assert.equal(webp.toString('ascii', 0, 4), 'RIFF')
assert.equal(webp.readUInt32LE(4),webp.length-8)
const decoded = ffmpeg(['-i','pipe:0','-f','rawvideo','-pix_fmt','rgb24'], webp)
assert.ok(decoded.equals(pixels), 'Atlas pixels changed during encoding')
writeFileSync(new URL('../assets/equipment.webp',import.meta.url), webp)
