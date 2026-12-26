// Build the offline reference and portrait styles from the supplied season files.
import {readFileSync,writeFileSync,existsSync,readdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {champions} from '../game/season-data.js'
const input='resource/S13_双城传说Ⅱ'
const source=readFileSync('resource/jincc.txt','utf8').replace(/\r/g,'')
const chapters=source.split(/(?=^第\d\d章　)/m).slice(1).map(s=>{
  const [heading,...lines]=s.trim().split('\n')
  return {heading,lines:lines.map(l=>l.trim()).filter(Boolean)}
})
assert.equal(chapters.length,8)
const css=[]
for(const [type,prefix] of [['头像','face'],['全身图','figure']]){
  const files=readdirSync(input+'/'+type,{recursive:true}).filter(f=>f.endsWith('.png'))
  assert.equal(files.length,63)
  for(const [i,h] of champions.entries()){
    const file=h.cost+'费/'+String(i+1).padStart(2,'0')+'_'+h.name+'.png'
    assert.ok(files.includes(file),file)
    const src=input+'/'+type+'/'+file,dest='assets/'+prefix+i+'.webp'
    const png=readFileSync(src)
    assert.equal(png.toString('ascii',1,4),'PNG')
    if(!existsSync(dest)||statSync(src).mtimeMs>statSync(dest).mtimeMs||process.argv.includes('--force')){
      execFileSync('ffmpeg',['-v','error','-nostdin','-y','-i',src,'-frames:v','1','-c:v','libwebp','-q:v','91','-compression_level','6',dest])
    }
    const aspect=png.readUInt32BE(16)+'/'+png.readUInt32BE(20)
    css.push('.'+prefix+i+'{--aspect:'+aspect+';background-image:url(../'+dest+')}')
  }
}
writeFileSync('ui/album.css',css.join('\n')+'\n')
writeFileSync('game/handbook.js','// Generated from resource/jincc.txt by scripts/import-resources.mjs\nexport const chapters = [\n'+chapters.map(c=>JSON.stringify(c)).join(',\n')+'\n]\n')
console.log('已核对 63 组头像、全身像和 8 章玩法资料。')
