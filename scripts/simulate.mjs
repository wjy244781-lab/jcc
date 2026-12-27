// Run from the repository root with "node scripts/simulate.mjs [games per difficulty]".
import assert from 'node:assert/strict'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import { createMatch, act, POOL_SIZES, prepareBotForSimulation, mutationTargets, ROUND_LIMIT } from '../game/match.js'
import { HEROES } from '../game/content.js'
import { STRATEGIES } from '../game/ai.js'

const input = workerData?.games ?? process.argv[2] ?? '7'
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
    assert(p.hp >= 0 && p.hp <= p.maxHp, '弈师生命值异常')
    assert.equal(p.board.length,28)
    assert.equal(p.bench.length,9)
    assert(p.board.filter(Boolean).length <= p.capacity, '超出上阵人数')
    const units = p.board.concat(p.bench,p.season.storage||[],p.season.away).filter(Boolean)
    assert(units.filter(u => u.mutation != null).length <= 1, '同一玩家有多名觉醒棋子')
    // Eliminated boards are snapshots. Their units have already re-entered the pool.
    if (!p.hp) continue
    p.shop.forEach((id,i)=>{if(id!=null)stock[id]+=p.shopStars[i]===2?3:1})
    for (const u of units) stock[u.id] += u.copies??3**(u.star-1)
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
      assert(g.round <= ROUND_LIMIT,'对局超过结算上限')
      check(g)
      if (g.phase === 'choice') {
        const pos=g.choice.type==='mutation'?mutationTargets(p,g.choice.options[0])[0]:undefined
        assert.equal(act(g, 'choose', 0, pos), null)
      }
      // Only the purchasing/placement policy of seat zero stays at normal.
      // Its event choices always go through the same command boundary as the UI.
      g.difficulty = 'normal'
      try { prepareBotForSimulation(g,p) } finally { g.difficulty = difficulty }
      check(g)
      assert.equal(act(g,'start'),null)
      for(const {a,b,winner,ghost,damageA,damageB} of g.battle.results) {
        const wolfHits=id=>ghost||g.pve ? 0 : g.battle.outcomes[id].stats
          .filter(u=>u.id===62 && u.star===3 && !u.summon)
          .reduce((hits,u)=>hits+u.casts,0)
        assert.equal(damageA,(winner===0?0:4)+20*wolfHits(b))
        assert.equal(damageB,(ghost||g.pve||winner===1?0:4)+20*wolfHits(a))
      }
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
    rounds:tier===1?turn-1:3+(tier-2)*6+turn-Number(turn>4),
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
function summary(mode) {
  const rows = Array.from({length:count}, (_, index) => play(index,mode))
  const bots = rows.flatMap(row => row.rivals)
  return '| ' + [
    mode, mean(rows,r => r.placement), rate(rows,r => r.placement === 1),
    rate(rows,r => r.placement <= 4), rate(rows,r => r.awakened), mean(rows,r => r.rounds),
    mean(bots,b => b.level), mean(bots,b => b.triples), mean(bots,b => b.legends)
  ].join(' | ') + ' |'
}
// Independent streams use exactly the same seeds. Keep the order stable
// when running the larger three-difficulty verification in parallel.
if(!isMainThread) {
  parentPort.postMessage(summary(workerData.mode))
} else {
  console.log('每档 ' + count + ' 局，种子 ' + firstSeed + '–' + (firstSeed+count-1))
  console.log('| 难度 | 平均名次 | 第一名 | 前四 | 到达 4-6 | 全局平均回合 | 对手平均等级 | 对手人均三星 | 对手人均六费 |')
  console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  const run=mode=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{mode,games:input}})
    worker.once('message',resolve)
    worker.once('error',reject)
    worker.once('exit',code=>{if(code)reject(new Error(mode+' 模拟中断'))})
  })
  const modes=['easy','normal','hard']
  const lines=count<30?modes.map(summary):await Promise.all(modes.map(run))
  for(const line of lines)console.log(line)
}
