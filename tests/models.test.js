import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { HEROES } from '../game/content.js'
import { Figurine, modelData } from '../ui/figures.js'

const idle = { x: 240, y: 350, size: 46, time: 1.3, phase: .12 }

test('63 名棋子各有独立的立体网格，三角面、法向及顶点色有效', () => {
  assert.equal(HEROES.length, 63)
  const shapes = []
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for (const { id, name } of HEROES) {
    const { geo, p } = modelData(id)
    assert.equal(p.id, id)
    const { position, normal, paint, joint } = geo.attributes
    assert.ok(position.count > 0 && position.array.every(Number.isFinite), name)
    for (const [attr, size] of [[position, 3], [normal, 3], [paint, 4], [joint, 1]]) {
      assert.equal(attr.itemSize, size, name)
      assert.equal(attr.count, position.count, name)
    }
    assert.ok(paint.normalized && paint.array instanceof Uint8Array, name)
    assert.ok(paint.array.some((v, i) => i % 4 !== 3 && v > 0), name)
    assert.ok(!joint.normalized && joint.array instanceof Uint8Array, name)
    // 同一网格仅换颜色也会在这里被发现。
    const coords = Buffer.from(position.array.buffer, position.array.byteOffset, position.array.byteLength)
    assert.ok(!shapes.some(other => coords.equals(other)), name)
    shapes.push(coords)
    const indices = geo.index.array
    assert.ok(indices.length > 0 && indices.length % 3 === 0, name)
    assert.ok(indices.every(i => Number.isInteger(i) && i >= 0 && i < position.count), name)
    for (let i = 0; i < indices.length; i += 3) {
      const x = indices[i], y = indices[i + 1], z = indices[i + 2]
      // 单关节刚性蒙皮的同一三角形不应跨越两根骨骼。
      if (joint.getX(x) !== joint.getX(y) || joint.getX(x) !== joint.getX(z)) {
        assert.fail(`${name} 第 ${i / 3} 个三角面跨关节`)
      }
      a.fromBufferAttribute(position, x)
      b.fromBufferAttribute(position, y)
      c.fromBufferAttribute(position, z)
      if (!(b.sub(a).cross(c.sub(a)).lengthSq() > 0)) assert.fail(`${name} 退化三角面 ${i / 3}`)
    }
    // 法向上传前压缩到带符号的 16 位，按着色器实际读取的归一化值检查。
    for (let i = 0; i < normal.count; i++) {
      const length = a.fromBufferAttribute(normal, i).length()
      if (!(Math.abs(length - 1) < 1e-4)) assert.fail(`${name} 法向 ${i} 长度异常 ${length}`)
    }
  }
})

test('骨骼与着色器关节顺序一致，鱼尾和幽灵等特殊身形均能正确组装', () => {
  const point = new Vector3()
  for (const { id, name } of HEROES) {
    const f = new Figurine(id)
    f.set(idle, 1024, 768)
    const { rig, mesh } = f
    const matrices = mesh.material.uniforms.bones.value
    const { joint, position } = mesh.geometry.attributes
    const used = new Set(joint.array)
    assert.equal(matrices.length, rig.bones.length, name)
    assert.equal(new Set(rig.bones).size, rig.bones.length, name)
    for (const [i, bone] of rig.bones.entries()) {
      assert.ok(bone.isBone && matrices[i] === bone.matrixWorld, name)
      if (bone !== rig.root) assert.ok(rig.bones.includes(bone.parent), name)
    }
    for (const index of used) assert.ok(index < matrices.length, name)
    const expected = [rig.body, rig.head, rig.back]
    if (f.p.skinId !== 12) expected.push(...rig.arms, ...rig.elbows, ...rig.hands)
    if (![12, 16, 27].includes(f.p.skinId)) expected.push(...rig.legs, ...rig.knees)
    for (const bone of expected) assert.ok(used.has(rig.bones.indexOf(bone)), `${name} 缺少 ${bone.name}`)

    // 几何体的位置在各自关节的局部坐标系下，须先应用与顶点着色器相同的变换。
    const bounds = new Box3()
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrices[joint.getX(i)])
      bounds.expandByPoint(point)
    }
    const { x, y, z } = bounds.getSize(point)
    assert.ok(x > .4 && y > 1 && z > .4 && Math.max(x, y, z) < 4, name)
    f.dispose()
  }
})

function frame(f, state) {
  f.set({ ...idle, ...state }, 1024, 768)
  const matrices = f.mesh.material.uniforms.bones.value
  for (const matrix of matrices) {
    assert.ok(matrix.elements.every(Number.isFinite))
    assert.ok(Math.abs(matrix.determinant() - 1) < 1e-6)
  }
  return matrices.flatMap(matrix => matrix.toArray())
}

test('各棋子待机、行进、蓄力、出手、施法、受击和眩晕有动作，跳帧回看完全一致', () => {
  for (const { id, name } of HEROES) {
    const f = new Figurine(id)
    const states = {
      idle: {}, breathe: { time: 2 }, walk: { move: 1 }, windup: { action: .25 },
      attack: { action: .68 }, cast: { action: .68, cast: true },
      hit: { hit: 1 }, stun: { stun: true }, fall: { fall: .9 }
    }
    const frames = {}
    for (const [key, state] of Object.entries(states)) {
      frames[key] = frame(f, state)
      if (key !== 'idle') assert.ok(frames[key].some((x, j) => Math.abs(x - frames.idle[j]) > .001), `${name} 动作 ${key}`)
    }
    assert.notDeepEqual(frames.windup, frames.attack, name)
    for (const key of Object.keys(states).reverse()) {
      assert.deepEqual(frame(f, states[key]), frames[key], `${name} 回放 ${key}`)
    }
    f.dispose()
  }
})

test('同名棋子共享网格但状态独立，退场、复用及销毁不会影响其他副本', () => {
  const first = new Figurine(62), second = new Figurine(62)
  assert.equal(first.mesh.geometry, second.mesh.geometry)
  assert.notEqual(first.mesh.material, second.mesh.material)
  assert.notEqual(first.rig.root, second.rig.root)
  const still = frame(second, {})
  const u = first.mesh.material.uniforms
  frame(first, { action: .5, cast: true, hit: 1, selected: true, stun: true, tilt: 0 })
  assert.ok(first.mesh.position.toArray().every(Number.isFinite))
  assert.equal(u.highlight.value, 1)
  assert.equal(u.charge.value, 1)
  assert.equal(u.flash.value, 1)
  assert.ok(u.muted.value > 0)
  assert.equal(second.mesh.material.uniforms.charge.value, 0)
  assert.deepEqual(second.rig.bones.flatMap(b => b.matrixWorld.toArray()), still)
  frame(first, { fall: 1 })
  assert.equal(first.mesh.visible, false)
  assert.deepEqual(frame(first, {}), still)
  assert.ok(first.mesh.visible)
  assert.equal(first.mesh.scale.x, idle.size)
  for (const key of ['highlight', 'charge', 'flash', 'muted']) assert.equal(u[key].value, 0)
  let released = false
  first.mesh.material.addEventListener('dispose', () => { released = true })
  const prematureRelease = () => assert.fail('共享网格提前释放')
  first.mesh.geometry.addEventListener('dispose', prematureRelease)
  first.dispose()
  first.mesh.geometry.removeEventListener('dispose', prematureRelease)
  assert.ok(released)
  assert.deepEqual(frame(second, {}), still)
  second.dispose()
})

test('浏览整个图鉴时释放冷门网格，始终保留场上与其他窗口共用的网格', () => {
  const active = new Figurine(0), preview = new Figurine(0)
  const retained = new Set()
  function fetch(id) {
    const { geo } = modelData(id)
    if (!retained.has(geo)) {
      retained.add(geo)
      geo.addEventListener('dispose', () => retained.delete(geo))
    }
    return geo
  }
  const first = fetch(0)
  preview.dispose()
  preview.dispose() // A second cleanup cannot unpin the copy on the board.
  const unused = fetch(1)
  for (const { id } of HEROES.slice(2)) fetch(id)
  assert.ok(retained.has(first))
  assert.ok(!retained.has(unused))
  assert.ok(retained.size <= 24)
  assert.equal(fetch(0), first)
  assert.notEqual(fetch(1), unused)
  active.dispose()
  for (const { id } of HEROES.slice(2)) fetch(id)
  assert.ok(!retained.has(first))
})
