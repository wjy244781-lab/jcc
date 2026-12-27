// node scripts/atelier.mjs source | pack | glb [character IDs ...]
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {HEROES} from '../game/content.js'
import {modelData} from '../ui/figures.js'
import {surfaceId} from '../ui/atelier.js'
import {createRig} from '../ui/rig.js'

const [mode,...args]=process.argv.slice(2)
const ids=(args.length?args.map(Number):HEROES.map(h=>h.id)).filter(id=>id!==53)
const out='dist/atelier',src=out+'/input'
for(const path of [src,out+'/glb',out+'/shading'])mkdirSync(path,{recursive:true})
if(mode==='source'){
  // Bind space, not the silhouette in a particular frame. Use only occluders on
  // the same bone so a moving hand cannot cast a permanent mark on a tunic.
  for(const id of ids){
    const {geo}=modelData(id,true)
    const {position,joint,normal}=geo.attributes
    const n=position.count, indices=Uint32Array.from(geo.index.array)
    const sig=surfaceId(position.array)
    const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
    const blocks=[Uint32Array.of(n,indices.length,sig),position.array,normal.array,joint.array,indices]
    writeFileSync(src+'/'+id+'.mesh',Buffer.concat(blocks.map(bytes)))
  }
}else if(mode==='pack'){
  const fields={},report=[]
  for(const id of ids){
    const {geo}=modelData(id,true),board=modelData(id,true,false).geo
    const field=JSON.parse(readFileSync(out+'/shading/'+id+'.json'))
    if(field[0]!==surfaceId(geo.attributes.position.array))throw Error('Rebake '+id)
    fields[id]=field
    report.push({id,name:HEROES[id].name,exhibit:geo.index.count/3,board:board.index.count/3,
      vertices:geo.attributes.position.count,bones:createRig(id).bones.length})
  }
  if(ids.length!==62)throw Error('Pack all characters together')
  writeFileSync('ui/atelier-bake.js','// Bind-space occlusion baked by scripts/atelier-blender.py\nexport const shading={\n'+
    Object.entries(fields).map(([id,field])=>'  '+id+':'+JSON.stringify(field)).join(',\n')+'\n}\n')
  writeFileSync(out+'/manifest.json',JSON.stringify(report,null,2))
  for(const key of ['exhibit','board']){
    const n=report.map(r=>r[key])
    console.log(key,Math.min(...n),Math.round(n.reduce((a,b)=>a+b)/n.length),Math.max(...n))
  }
}else if(mode==='glb'){
  const queue=[...ids]
  async function exportNext(){
    while(queue.length){
      const id=queue.shift()
      if(!modelData(id).geo.userData.baked)throw Error('Rebake '+id)
      await new Promise((ok,fail)=>{
        const child=spawn(process.execPath,['scripts/jinx-export.mjs',out+'/glb','--hero='+id],{stdio:'inherit'})
        child.on('error',fail)
        child.on('exit',code=>code===0?ok():fail(Error('Export failed '+id)))
      })
    }
  }
  await Promise.all(Array.from({length:4},exportNext))
}else throw Error('Expected source, pack or glb')
