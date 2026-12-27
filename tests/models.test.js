import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { HEROES } from '../game/content.js'
import { Figurine, modelData } from '../ui/figures.js'

const idle = { x: 240, y: 350, size: 46, time: 1.3, phase: .12 }

test('金克丝的角色、独立鲨鱼炮与游戏网格共用贴图、骨骼和三角面预算', () => {
  function asset(name) {
    const bytes = readFileSync(new URL('../art/jinx/' + name + '.glb', import.meta.url))
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
    assert.equal(bytes.readUInt32LE(8), bytes.length)
    const end = 20 + bytes.readUInt32LE(12)
    const doc = JSON.parse(bytes.toString('utf8', 20, end))
    assert.deepEqual(doc.images.map(i => i.name).sort(), ['normal', 'orm', 'paint'])
    for (const image of doc.images) {
      const view = doc.bufferViews[image.bufferView]
      const start = end + 8 + (view.byteOffset ?? 0)
      const texture = readFileSync(new URL('../assets/jinx-' + image.name + '.png', import.meta.url))
      assert.ok(texture.equals(bytes.subarray(start, start + view.byteLength)), image.name)
    }
    const indices = doc.meshes.flatMap(m => m.primitives)
      .reduce((total, p) => total + doc.accessors[p.indices].count, 0)
    return { doc, indices }
  }
  const actor = new Figurine(53)
  try {
    const { doc, indices } = asset('Jinx')
    const geo = actor.mesh.geometry
    const { weapon, uv } = geo.attributes
    assert.equal(indices, geo.index.count)
    assert.equal(asset('Fishbones').indices, geo.index.array.reduce((n, i) => n + weapon.getX(i), 0))
    for (const i of new Set(geo.index.array)) {
      const u = uv.getX(i), v = uv.getY(i)
      assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1, '贴图坐标越界 ' + i)
    }
    assert.deepEqual(doc.animations.map(a => a.name).sort(), ['attack', 'cast', 'idle', 'walk'])
    assert.deepEqual(doc.meshes.find(m => m.extras?.targetNames)?.extras.targetNames, ['Blink', 'Gaze', 'Smirk'])
    assert.ok(geo.attributes.expression.array.some(x => x > .003))
    actor.set({ ...idle, action: .4, cast: true }, 1024, 768)
    assert.ok(actor.mesh.material.uniforms.smirk.value > .95)
    actor.set(idle, 1024, 768)
    assert.ok(actor.mesh.material.uniforms.smirk.value < .33)
    assert.deepEqual(doc.skins[0].joints.map(i => doc.nodes[i].name), actor.rig.bones.map(b => b.name))
    assert.deepEqual(actor.rig.braids.chains.map(chain => chain.length), [9, 9])
  } finally {
    actor.dispose()
  }
})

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

test('枪炮与重剑以主手为基准，副手在出手期间保持贴合握柄', () => {
  const grip = new Vector3(), support = new Vector3()
  for (const id of [5, 22, 44, 47, 53, 54]) {
    const f = new Figurine(id), primary = id === 53 ? 1 : 0
    const [weapon, other] = [f.rig.hands[primary], f.rig.hands[1 - primary]]
    for (let n = 0; n <= 100; n++) {
      // 金克丝与凯特琳在待机时单手持械，瞄准后才用副手托枪。
      if ((id === 53 || id === 54) && (n < 35 || n > 46)) continue
      f.set({ ...idle, action: n / 100, time: n / 100 }, 1024, 768)
      grip.set(0, id === 44 ? -.125 : 0, id === 44 ? 0 : .32).applyMatrix4(weapon.matrixWorld)
      support.setFromMatrixPosition(other.matrixWorld)
      assert.ok(grip.distanceTo(support) < .001, HEROES[id].name + ' 第 ' + n + ' 帧')
    }
    f.dispose()
  }
})

test('行进时脚掌和足爪不穿过地面，支撑脚贴地', () => {
  const point = new Vector3()
  for (const id of [0, 5, 22, 28, 34, 36, 44, 53, 54, 55, 62]) {
    const f = new Figurine(id)
    const { position, joint } = f.mesh.geometry.attributes
    const feet = f.rig.feet.map(bone => f.rig.bones.indexOf(bone))
    const vertices = []
    for (let i = 0; i < joint.count; i++) if (feet.includes(joint.getX(i))) vertices.push(i)
    assert.ok(vertices.length > 0)
    for (let n = 0; n < 32; n++) {
      f.set({ ...idle, move: 1, gait: n * Math.PI / 16 }, 1024, 768)
      let low = Infinity
      for (const i of vertices) {
        const matrix = f.rig.bones[joint.getX(i)].matrixWorld
        low = Math.min(low, point.fromBufferAttribute(position, i).applyMatrix4(matrix).y)
      }
      assert.ok(low > -.001 && low < .005, HEROES[id].name + ' 脚底高度 ' + low)
    }
    f.dispose()
  }
})

test('眨眼、发梢与披风形变按部位独立生效', () => {
  for (const [id, jointId] of [[53, 2], [53, 14], [54, 3]]) {
    const { joint, flex } = modelData(id).geo.attributes
    assert.equal(flex.count, joint.count)
    assert.ok(flex.array.every(Number.isFinite))
    assert.ok(flex.array.some((weight, i) => joint.getX(i) === jointId && Math.abs(weight) > .001))
  }
  const actor = new Figurine(53)
  frame(actor, { phase: 0, time: 1.3 })
  assert.ok(actor.mesh.material.uniforms.blink.value > .99)
  frame(actor, { phase: 0, time: 1.5 })
  assert.equal(actor.mesh.material.uniforms.blink.value, 0)
  actor.dispose()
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
