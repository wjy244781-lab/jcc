// Validate the actual GLBs, not only their source geometries.
import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {HEROES} from '../game/content.js'
import {modelData} from '../ui/figures.js'

const root='dist/atelier/'
const report=JSON.parse(readFileSync(root+'manifest.json','utf8'))
assert.deepEqual(report.map(row=>row.id),HEROES.map(h=>h.id).filter(id=>id!==53))
let total=0
for(const {id,name,bones,exhibit,board} of report){
  assert.equal(name,HEROES[id].name)
  const label=String(id).padStart(2,'0'),stem=label+'-'+name
  const bytes=readFileSync(root+'glb/'+stem+'.glb')
  assert.equal(bytes.toString('ascii',0,4),'glTF')
  assert.equal(bytes.readUInt32LE(4),2)
  assert.equal(bytes.readUInt32LE(8),bytes.length)
  const end=20+bytes.readUInt32LE(12),start=end+8
  const doc=JSON.parse(bytes.toString('utf8',20,end))
  assert.equal(doc.buffers[0].byteLength,bytes.length-start)
  function data(n){
    const a=doc.accessors[n],v=doc.bufferViews[a.bufferView]
    const Type=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    const size=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[a.type]
    assert.equal(v.byteLength,a.count*size*Type.BYTES_PER_ELEMENT,name)
    return new Type(bytes.buffer,bytes.byteOffset+start+v.byteOffset,a.count*size)
  }
  assert.deepEqual(doc.images.map(i=>i.name).sort(),['normal','orm','paint'])
  for(const i of doc.images){
    const v=doc.bufferViews[i.bufferView],offset=start+v.byteOffset
    const texture=readFileSync('assets/'+(i.name==='paint'?'atelier-':'jinx-')+i.name+'.png')
    assert.ok(texture.equals(bytes.subarray(offset,offset+v.byteLength)),name)
  }
  assert.equal(doc.skins[0].joints.length,bones)
  assert.equal(bones,19)
  assert.deepEqual(doc.animations.map(a=>a.name),['idle','walk','attack','cast'])
  for(const clip of doc.animations){
    assert.ok(clip.channels.length>=bones)
    for(const {input,output} of clip.samplers){
      const times=data(input),values=data(output)
      assert.ok(times.every((v,k)=>!k||v>times[k-1]))
      assert.ok(values.every(Number.isFinite),name)
    }
  }
  let count=0
  for(const {indices,attributes:a} of doc.meshes.flatMap(m=>m.primitives)){
    const n=doc.accessors[a.POSITION].count
    const w=data(a.WEIGHTS_0),j=data(a.JOINTS_0),ix=data(indices)
    for(const k of ['TEXCOORD_0','NORMAL','TANGENT','POSITION']){
      assert.equal(doc.accessors[a[k]].count,n)
      assert.ok(data(a[k]).every(Number.isFinite),name)
    }
    assert.ok(ix.every(v=>v<n),name)
    assert.ok(j.every(v=>v<bones),name)
    for(let i=0;i<w.length;i+=4)assert.equal(w[i]+w[i+1]+w[i+2]+w[i+3],65535,name)
    count+=ix.length/3
  }
  assert.equal(count,exhibit,name)
  assert.equal(modelData(id).geo.index.count/3,exhibit,name)
  assert.equal(modelData(id,false,false).geo.index.count/3,board,name)
  assert.ok(statSync(root+'blend/'+stem+'.blend').size>100000)
  assert.ok(statSync(root+'cycles/'+label+'.png').size>10000)
  total+=count
}
console.log(report.length+' GLBs, '+total+' triangles, '+report.length*4+' clips. Textures, skin weights, indices and scene files OK.')
