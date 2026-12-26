// Run from the repository root with "node scripts/simulate.mjs [games per difficulty]".
import assert from 'node:assert/strict'
import { createMatch, act, POOL_SIZES, prepareBotForSimulation } from '../game/match.js'
import { HEROES } from '../game/content.js'
import { STRATEGIES } from '../game/ai.js'

const input = process.argv[2] ?? '7'
const count = Number(input)
if (!/^[1-9]\d*$/.test(input) || !Number.isSafeInteger(count)) {
  console.error('用法  node scripts/simulate.mjs [每档正整数局数，默认 7]')
  process.exit(1)
}
const firstSeed = 21339
const totals = HEROES.map(h => POOL_SIZES[h.cost])

function check(g) {
  const stock = [...g.pool]
  assert(stock.every(n => Number.isInteger(n) && n >= 0), '出现负库存或非整数库存')
  for (const p of g.players) {
    assert(Number.isInteger(p.gold) && p.gold >= 0, '金币异常')
    assert(p.hp >= 0 && p.hp <= 100, '弈师生命值异常')
    assert.equal(p.board.length,28)
    assert.equal(p.bench.length,9)
    assert(p.board.filter(Boolean).length <= p.capacity, '超出上阵人数')
    const units = p.board.concat(p.bench).filter(Boolean)
    assert(units.filter(u => u.mutation != null).length <= 1, '同一玩家有多名觉醒棋子')
    // Eliminated boards are snapshots. Their units have already re-entered the pool.
    if (!p.hp) continue
    for (const id of p.shop) if (id != null) stock[id]++
    for (const u of units) stock[u.id] += 3 ** (u.star - 1)
  }
  if (g.choice?.type === 'draft') for (const card of g.choice.options) stock[card.id]++
  assert.deepEqual(stock, totals, '共享棋池不守恒')
}

function play(index, difficulty) {
  const g = createMatch(firstSeed + index, difficulty)
  const p = g.players[0]
  p.plan = index % STRATEGIES.length
  p.favored = HEROES[p.board.find(Boolean).id].traits[0]
  try {
    while (g.phase !== 'end') {
      assert(g.round <= 100,'对局超过 100 轮，疑似未正确结束')
      check(g)
      if (g.phase === 'choice') {
        const pos = p.board.concat(p.bench).findIndex(Boolean)
        assert.equal(act(g, 'choose', 0, pos), null)
      }
      // Only the purchasing/placement policy of seat zero stays at normal.
      // Its event choices always go through the same command boundary as the UI.
      g.difficulty = 'normal'
      try { prepareBotForSimulation(g,p) } finally { g.difficulty = difficulty }
      check(g)
      assert.equal(act(g,'start'),null)
      check(g)
      assert.equal(act(g,'next'),null)
    }
    check(g)
    assert.deepEqual(g.ranking.map(i => g.players[i].rank), [1,2,3,4,5,6,7,8])
    assert.equal(g.ranking[g.placement-1],0)
  } catch (error) {
    console.error('模拟失败', {difficulty, seed:g.seed, stage:g.stage, phase:g.phase})
    throw error
  }
  const [tier,turn] = g.finalStage.split('-').map(Number)
  return {
    placement:g.placement,
    rounds:tier === 1 ? turn : 3 + (tier-2)*7 + turn,
    awakened:g.history.some(h => h.stage === '4-6'),
    rivals:g.players.slice(1).map(bot => ({
      level:bot.level,
      triples:bot.board.filter(u => u?.star === 3).length,
      legends:bot.board.filter(u => u && HEROES[u.id].cost === 6).length
    }))
  }
}

const sum = (rows, value) => rows.reduce((total, row) => total + Number(value(row)), 0)
const mean = (rows, value) => (sum(rows,value)/rows.length).toFixed(2)
const rate = (rows, value) => (100*sum(rows,value)/rows.length).toFixed(1) + '%'
console.log('每档 ' + count + ' 局，种子 ' + firstSeed + '–' + (firstSeed+count-1))
console.log('| 难度 | 平均名次 | 第一名 | 前四 | 到达 4-6 | 全局平均回合 | 对手平均等级 | 对手人均三星 | 对手人均六费 |')
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
for (const mode of ['easy','normal','hard']) {
  const rows = Array.from({length:count}, (_, index) => play(index,mode))
  const bots = rows.flatMap(row => row.rivals)
  console.log('| ' + [
    mode, mean(rows,r => r.placement), rate(rows,r => r.placement === 1),
    rate(rows,r => r.placement <= 4), rate(rows,r => r.awakened), mean(rows,r => r.rounds),
    mean(bots,b => b.level), mean(bots,b => b.triples), mean(bots,b => b.legends)
  ].join(' | ') + ' |')
}
