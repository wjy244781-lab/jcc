import { champions, bonds, heroPerks } from './season-data.js'
import { seasonItems } from './season-items.js'

const index = rows => rows.map((data, id) => ({ id, ...data }))
export const starHp = star => [1, 1.8, 3.24, 5.832][star - 1] ?? 1
export const starPower = star => [1, 1.5, 2.25, 3.375][star - 1] ?? 1
export const HEROES = index(champions)
export const TRAITS = index(bonds)

export function traitLevel(id,count) {
  if (id === 11 && ![1,4].includes(count)) return 0
  return TRAITS[id].levels.filter(n => count >= n).length
}

// 同名单位只计一次。纹章放在第二个同名单位身上也应该生效。
export function synergies(player) {
  const groups = new Map(), field = new Set()
  const add = (id,hero) => {
    if (!groups.has(id)) groups.set(id,new Set())
    groups.get(id).add(hero)
  }
  for (const u of player.board) if (u) {
    field.add(u.id)
    for (const id of HEROES[u.id].traits) add(id,u.id)
    for (const item of u.items || []) {
      const id = ITEMS[item]?.emblem
      if (id != null) add(id,u.id)
    }
  }
  for (const id of player.augments || []) {
    const trait = AUGMENTS[id]?.trait
    if (trait == null) continue
    const pair = TRAITS[trait].members
    for (const hero of pair) if (field.has(hero)) add(trait,hero)
    if (trait === 31 && pair.every(x=>field.has(x))) add(23,7)
  }
  return Array.from(groups, ([id,units]) => ({
    id, count:units.size, level:traitLevel(id,units.size)
  })).sort((a,b)=>b.level-a.level || b.count-a.count || a.id-b.id)
}

export function skillText(unit, rank=1, boardIndex) {
  if (rank === 4 && unit.fourStar) return unit.fourStar
  const form = unit.back && boardIndex >= 14 && boardIndex < 28 ? unit.back : unit
  return form.desc.replace(/\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?){2,3}/g, numbers => {
    const levels = numbers.split('/')
    return levels[rank-1] ?? levels.at(-1)
  })
}

const teamPerks = TRAITS.slice(29).map(t => ({
  trait:t.id, name:t.name, desc:t.desc, effect:'team'
}))
const championPerks = heroPerks.map(a=>({
  ...a, desc:'获得 '+(a.hero===30?2:1)+' 个'+HEROES[a.hero].name+'，其中最强的一名获得强化。'+a.desc
}))

// 被动标记由 combat.js 战斗事件驱动。相同被动只触发一次，基础属性累加。
const labels = {
  hp:'生命',ad:'攻击',armor:'双防',speed:'攻速',ap:'法强',start:'初始法力',
  crit:'暴击率',vamp:'全能吸血',critDmg:'暴击伤害',amp:'伤害',reduction:'减伤',
  bonusHp:'生命上限',bonusAd:'攻击力',manaHit:'每次普攻回蓝',regen:'每秒回蓝',reach:'射程'
}
function attributes(stats = {}) {
  return Object.entries(stats).map(([key, value]) => {
    const percent = ['speed','crit','vamp','critDmg','amp','reduction','bonusHp','bonusAd'].includes(key)
    return labels[key] + (value >= 0 ? '+' : '') + value + (percent ? '%' : '')
  }).join('，')
}
const components = [
  ['云锋剑',{ad:10}],
  ['青竹弓',{speed:12}],
  ['聚灵符',{ap:12}],
  ['鲛人泪',{start:15}],
  ['玄铁甲',{armor:18}],
  ['紫金带',{hp:160}],
  ['赤曜环',{crit:15}],
  ['灵犀玉',{vamp:8}]
]
// 按散件序号从小到大，两两组合（包括同一散件）。
const recipes = []
for (let i = 0; i < components.length; i++) {
  for (let j = i; j < components.length; j++) recipes.push([i,j])
}
export const ITEMS = index([ ...[...components,
  ['断岳',{ad:36,bonusAd:18}],
  ['逐日弩',{ad:15,speed:18},'wind','每次普攻后增加 5% 攻速，至多 12 层。'],
  ['破魔剑',{ad:18,ap:22},'rend','伤害使目标双防降低 30%，持续 6 秒。'],
  ['回澜刃',{ad:15,start:20,manaHit:5}],
  ['金刚杵',{ad:16,armor:30},'splash','普攻溅射目标相邻敌人，造成 40% 攻击力的物理伤害。'],
  ['虎魄',{ad:18,hp:280},'rage','生命低于一半时增加 30% 伤害。'],
  ['流星剑',{ad:24,crit:30,critDmg:40}],
  ['饮霞',{ad:20,vamp:22},'veil','首次跌至半血时获得最大生命 25% 的护盾。'],
  ['惊鸿弓',{speed:48,reach:1}],
  ['射月',{speed:24,ap:24},'spark','普攻附带 45 点法术伤害，受法强加成。'],
  ['破浪弩',{speed:24,start:20,regen:4}],
  ['风雷甲',{speed:20,armor:30},'focus','受击时提高 6% 攻速与 4 点双防，至多 8 层。'],
  ['猎神弓',{speed:22,hp:260},'giant','对最大生命超过 1400 的敌人增伤 35%。'],
  ['雁回',{speed:28,crit:25},'echo','每第 3 次普攻额外对同一目标发射一支 90% 攻击力的箭。'],
  ['明心弦',{speed:28,vamp:20},'mend','普攻时恢复 25 点生命。'],
  ['八荒印',{ap:65}],
  ['天机书',{ap:26,start:25,regen:4}],
  ['困兽印',{ap:30,armor:32},'flame','施法后灼烧相邻敌人 4 秒，每秒造成其最大生命 2% 的法术伤害。'],
  ['青莲盏',{ap:25,hp:300},'growth','每 4 秒获得 15 点法强，最多 5 层。'],
  ['玄星环',{ap:24,crit:30,critDmg:18},'spellCrit','技能可以暴击。'],
  ['春水镜',{ap:32,vamp:13},'share','造成伤害时为生命比例最低的友军恢复伤害量 20% 的生命。'],
  ['沧海珠',{start:45},'return','每次施法后恢复 18 点法力。'],
  ['静水盾',{start:25,armor:32},'bastion','首次跌至半血时获得 400 点护盾和 30 点双防。'],
  ['定海绫',{start:25,hp:290},'aura','开战时为自身与相邻友军施加 220 点护盾。'],
  ['望月环',{start:25,crit:28},'luck','暴击后回复 5 点法力。'],
  ['甘露瓶',{start:25,vamp:15},'nectar','每次施法后恢复 160 点生命。'],
  ['玄武甲',{armor:75},'spines','每次受到普攻时反弹 55 点法术伤害。'],
  ['不动如山',{hp:350,armor:32,reduction:12}],
  ['百炼衣',{armor:36,crit:20},'resist','承受暴击时忽略暴击额外伤害。'],
  ['龙鳞袍',{armor:32,vamp:15},'recover','每 2 秒恢复最大生命的 5%。'],
  ['万寿带',{hp:750,bonusHp:10}],
  ['千重纱',{hp:340,crit:24},'cleanse','免疫眩晕和减速。'],
  ['再生藤',{hp:320,vamp:16},'revive','首次受到致命伤时立即恢复 25% 最大生命。'],
  ['星陨戒',{crit:48,critDmg:52}],
  ['飞虹镯',{crit:28,vamp:16},'hunt','击杀后恢复 20% 最大生命并获得 20% 攻速。'],
  ['双鱼佩',{vamp:30},'overflow','溢出治疗会转为护盾，最多储存最大生命的 30%。']
].map(([name, stats, passive, detail], id) => ({
  name, stats, passive, parts: recipes[id - components.length] || [],
  desc: attributes(stats) + '。' + (detail || '')
})),
  {name:'朔极之矛',stats:{ad:15,start:20,manaHit:5},parts:[],desc:'攻击 +15，初始法力 +20，每次普攻额外获得 5 法力。'},
  {name:'珠光护手',stats:{ap:30,crit:35},passive:'spellCrit',parts:[],desc:'法强 +30，暴击率 +35%，技能可以暴击。'},
  ...seasonItems
])

const economy = [
  ['开门红','gold',12,'立即获得 12 金币。'],
  ['天禄','gold',20,'立即获得 20 金币。'],
  ['一日千里','xp',16,'立即获得 16 经验，满级时以等量金币代替。'],
  ['点将台','roll',7,'获得 7 次免费刷新，可留到之后的回合使用。'],
  ['福地','interest',2,'每回合的利息上限增加 2 金币。'],
  ['八方来财','income',2,'每回合额外获得 2 金币。'],
  ['援军','capacity',1,'可额外上阵 1 名棋子。'],
  ['百草汤','heal',20,'恢复棋手 20 点生命，不超过初始上限。'],
  ['千金一掷','item',1,'随机获得 1 件成装。'],
  ['铸造坊','component',3,'随机获得 3 件散件。'],
  ['广纳贤才','randomUnit',4,'按当前商店概率随机获得 4 名棋子。']
].map(([name, effect, value, desc]) => ({name, effect, value, desc}))

function combatPerk([name, stats, passive, detail], prefix) {
  return {name, effect:'combat', stats, passive, desc:
    (Object.keys(stats).length ? prefix + attributes(stats) + '。' : '') + (detail || '')}
}
export const AUGMENTS = index([...economy, ...[
  ['铜墙铁壁',{armor:22}],
  ['追风',{speed:22}],
  ['壮志',{hp:200}],
  ['七星灯',{ap:28}],
  ['箭雨',{ad:15}],
  ['金露',{vamp:13}],
  ['先发制人',{start:22}],
  ['破势',{crit:18,critDmg:20}],
  ['灵气充盈',{manaHit:3}],
  ['以守为攻',{},'front','前两排棋子获得 300 生命和 18 双防。'],
  ['高台狙击',{},'rear','后两排棋子获得 20% 攻速和 12% 攻击力。'],
  ['独当一面',{},'solo','开战时没有相邻友军的棋子获得 25% 增伤和 15% 减伤。'],
  ['整军',{},'formation','每有一名相邻友军，棋子获得 8 点双防和 5% 攻速。'],
  ['烈焰',{},'burn','全队普攻点燃目标 4 秒，每秒造成其最大生命 1.5% 的法术伤害。'],
  ['逆风',{},'comeback','全队每损失 10% 生命，提高 4% 伤害。'],
  ['悲歌',{},'sorrow','每名友军阵亡时，幸存者获得 8% 攻速与 8 点法强，持续至战斗结束。'],
  ['孤注一掷',{},'last','最后一名存活的棋子获得 50% 攻速、30% 全能吸血和 30% 增伤。'],
  ['连战',{},'hunt','击杀后恢复 20% 最大生命并获得 20% 攻速。'],
  ['雷鸣',{},'spellCrit','全队技能可以暴击。'],
  ['雾墙',{},'veil','首次跌至半血时获得最大生命 25% 的护盾。'],
  ['淬炼',{},'armed','每件装备额外为携带者提供 6% 增伤与 80 点生命。'],
  ['道法自然',{},'unarmed','没有装备的棋子获得 35% 攻速与 25 点双防。'],
  ['破阵',{},'giant','全队对最大生命超过 1400 的敌人增伤 35%。'],
  ['清风',{},'cleanse','全队免疫眩晕和减速。'],
  ['心火',{},'rage','棋子生命低于一半时增加 30% 伤害。']
].map(row => combatPerk(row, '全队')), ...teamPerks, ...championPerks])

export const MUTATIONS = index([
  ['不灭金身',{hp:350},'revive','首次受到致命伤时立即恢复 25% 最大生命。'],
  ['风行九天',{speed:55,reach:1}],
  ['龙血',{bonusHp:55,armor:20}],
  ['天地共鸣',{ap:50,regen:6}],
  ['神射',{crit:40,critDmg:30},'spellCrit','技能可以暴击。'],
  ['潮汐之心',{start:35},'return','每次施法后恢复 18 点法力。'],
  ['重刃',{bonusAd:60,crit:15}],
  ['噬魂',{vamp:25},'overflow','溢出治疗会转为护盾，最多储存最大生命的 30%。'],
  ['越战越勇',{ad:15},'wind','每次普攻后增加 5% 攻速，至多 12 层。'],
  ['夜巡',{amp:20},'hunt','击杀后恢复 20% 最大生命并获得 20% 攻速。'],
  ['裂空',{speed:20},'splash','普攻溅射目标相邻敌人，造成 40% 攻击力的物理伤害。'],
  ['化境',{armor:32},'recover','每 2 秒恢复最大生命的 5%。'],
  ['无垢',{reduction:20},'cleanse','免疫眩晕和减速。'],
  ['天雷',{ap:40},'spark','普攻附带 45 点法术伤害，受法强加成。'],
  ['穿云',{bonusAd:25},'rend','伤害使目标双防降低 30%，持续 6 秒。'],
  ['无涯',{hp:300,ap:36},'share','造成伤害时为生命比例最低的友军恢复伤害量 20% 的生命。'],
  ['荆棘',{armor:55},'spines','每次受到普攻时反弹 55 点法术伤害。'],
  ['重影',{speed:30},'echo','每第 3 次普攻额外对同一目标发射一支 90% 攻击力的箭。']
].map(row => combatPerk(row, '')))
