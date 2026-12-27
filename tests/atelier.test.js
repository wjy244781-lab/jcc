import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {HEROES} from '../game/content.js'
import {modelData,Figurine} from '../ui/figures.js'
import {shading} from '../ui/atelier-bake.js'

const roster=HEROES.filter(h=>h.id!==53)

test('62 名角色各有独立的赏鉴和棋盘网格，烘焙与 UV 对应最终几何体',()=>{
  assert.deepEqual(Object.keys(shading).map(Number),roster.map(h=>h.id))
  const signatures=new Set()
  for(const {id,name} of roster){
    const full=modelData(id),board=modelData(id,false,false)
    assert.equal(full.p.detail,true,name)
    assert.equal(board.p.detail,false,name)
    assert.equal(full.geo.userData.baked,true,name)
    signatures.add(shading[id][0])
    assert.notEqual(full.geo,board.geo)
    assert.equal(modelData(id).geo,full.geo)
    assert.equal(modelData(id,false,false).geo,board.geo)
    assert.ok(full.geo.index.count>board.geo.index.count,name)
    assert.ok(full.geo.index.count<=300000&&board.geo.index.count<=75000,name)
    const {uv,position,weapon}=full.geo.attributes
    assert.equal(uv.count,position.count)
    assert.equal(weapon.count,position.count)
    assert.ok(uv.array.every(v=>v>=0&&v<=1),name)
    assert.equal(board.geo.attributes.uv,undefined)
    assert.equal(board.geo.attributes.weapon,undefined)
    for(const {geo} of [full,board]){
      assert.ok(geo.attributes.joint.array.every(v=>v<19),name)
      assert.ok(geo.index.array.every(v=>v<geo.attributes.position.count),name)
    }
  }
  assert.equal(signatures.size,62)
})

test('旋转、行走和动作切换时，面部特写跟随头部，两个精度档位共享姿势',()=>{
  const target=new Vector3()
  for(const {id,name} of roster){
    const f=new Figurine(id),b=new Figurine(id,null,false)
    assert.equal(f.rig.bones.length,19,name)
    for(const [i,state] of [{},{move:1,gait:2.1},{action:.45},{cast:true,action:.72}].entries()){
      const s={...state,time:1.3,heading:i*Math.PI/2,phase:.31*id,x:220,y:480,size:790}
      f.set({...s,faceFocus:1},800,520)
      b.set(s,800,520)
      f.mesh.updateMatrixWorld(true)
      target.set(0,.002,.012).applyMatrix4(f.rig.head.matrixWorld).applyMatrix4(f.mesh.matrixWorld)
      assert.ok(Math.hypot(target.x,target.y)<1e-4,name)
      for(const [j,bone] of f.rig.bones.entries()){
        assert.ok(bone.matrixWorld.elements.every(Number.isFinite),name)
        // The contact solver measures each mesh's sole. The coarser
        // silhouette shifts the ankle slightly while the toes roll.
        const board=b.rig.bones[j].matrixWorld.elements
        assert.ok(bone.matrixWorld.elements.every((v,k)=>Math.abs(v-board[k])<.0001),name)
      }
    }
    f.dispose()
    b.dispose()
  }
})
