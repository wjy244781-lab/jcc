import {traitIcon} from './art.js'

// Jewel hue and setting, indexed by emblem item ID from 46.
const jewels = [
  [355,'gold'], [206,'silver'], [335,'rose'], [26,'rose'], [219,'gold'],
  [187,'gold'], [108,'silver'], [158,'gold'], [16,'silver'], [43,'gold'],
  [268,'gold'], [178,'silver'], [213,'silver'], [3,'rose'], [32,'gold'],
  [293,'silver'], [202,'gold'], [262,'rose'], [67,'gold'], [161,'silver'], [232,'gold']
]

function crest(item, className) {
  const [hue, metal] = jewels[item.id - 46]
  return `<span class="relic jewel-crest crest-${metal} ${className}" style="--jewel:${hue}" title="${item.name}">
    <span class="crest-rim"><span class="crest-cut"></span></span>
    <svg class="crest-inlay" viewBox="0 0 100 100" aria-hidden="true">
      <path fill="#24182d" d="M50 0 65 9 50 20 35 9ZM50 100 65 91 50 80 35 91Z"/>
      <path fill="var(--rim-lit)" d="M50 1 63 9 50 17 37 9ZM50 99 63 91 50 83 37 91ZM1 50 10 39 16 50 10 61ZM99 50 90 39 84 50 90 61Z"/>
      <path fill="var(--rim-dark)" d="M37 9H63L50 17ZM37 91H63L50 99ZM1 50H16L10 61ZM84 50H99L90 61Z"/>
      <path fill="hsl(var(--jewel) 90% 42%)" d="M50 4 58 9 50 14 42 9ZM50 86 58 91 50 96 42 91Z"/>
      <path fill="#fff9" d="M50 4 48 9H42ZM50 86 48 91H42Z"/>
    </svg>
    ${traitIcon(item.emblem,'crest-shadow')}${traitIcon(item.emblem,'crest-mark')}
  </span>`
}

// Atlas cell, hue rotation and optional silhouette. Cell numbers follow
// the artwork itself, which differs from the recipe order.
const art = {
  106:[37,-38], // 生命盔甲
  107:[8,-24], // 死亡之蔑
  108:[19,-51], // 永恒凛冬
  109:[47,0], // 三相之力
  110:[0,17], // 魔蕴
  111:[9,-12], // 金币收集者
  112:[45,-17,'hourglass'],
  113:[12,163], // 钻石之手
  114:[15,20], // 投机者之刃
  115:[36,14], // 大亨之铠
  116:[25,18], // 冥火之拥
  117:[18,-43], // 狙击手的专注
  118:[13,-18], // 碎舰者
  119:[12,-32], // 铁匠手套
  120:[28,75], // 诡术师之镜
  121:[27,-20], // 枯萎珠宝
  122:[10,74], // 黑暗吸血鬼节杖
  123:[18,88,'pistol'],
  124:[25,165], // 禁忌雕像
  125:[45,173], // 视界专注
  126:[23,181], // 激发之匣
  127:[14,-46], // 巫妖之祸
  128:[35,9], // 光盾徽章
  129:[10,-47], // 卢登的激荡
  130:[32,14], // 连指手套
  131:[21,-39], // 暗行者之爪
  132:[20,8,'pistol'],
  133:[5,197], // 探索者的护臂
  134:[11,-26], // 密银黎明
  135:[15,149], // 幽魂弯刀
  136:[39,-19], // 迷离风衣
  137:[7,-90], // 飞升护符
  138:[34,241], // 无终恨意
  139:[0,81], // 智慧末刃
  140:[13,310], // 黑曜石切割者
  141:[34,169], // 兰顿之兆
  142:[29,67], // 兹若特传送门
  143:[3,81], // 无用大宝石
  144:[30,-13], // 军团圣盾
  145:[39,-66], // 女妖面纱
  146:[26,48,'cup'],
  147:[6,12], // 永恒烈焰
  148:[23,-16], // 钢铁烈阳之匣
  149:[43,32], // 月石再生器
  150:[46,27], // 殉道美德
  151:[37,100], // 静止法衣
  152:[41,-45], // 恶意
  153:[30,123], // 骑士之誓
  154:[44,34], // 不稳定的财宝箱
  155:[22,-35], // 基克的先驱
  156:[31,-43], // 灵风
  157:[45,105], 158:[9,73,'pistol'], 159:[12,76], // 回收系列
  184:[24,51], // 高维传家宝
  185:[33,143,'copy'], 186:[33,187,'copy'], 187:[33,218],
  188:[4,-9,'wrench'], 189:[23,0,'wrench'],
  190:[8,0,'hammer'], 191:[29,-63,'hammer'],
  192:[46,8,'up'],
  193:[47,15,'copy'], 194:[3,0,'copy'], 195:[40,0,'copy'],
  196:[27,0,'die'], 197:[36,0,'dummy'],
  198:[12,-71], 199:[29,99], 200:[44,-9,'up'],
  201:[42,0,'candy'], 202:[45,72,'pawn'], 203:[34,16,'golem']
}
const chemtech = [
  [33,0], // 失稳炼金罐
  [8,70], // 行刑官链锯刃
  [13,92], // 裂肉者
  [19,-80], // 皮城海克斯护甲
  [26,120], // 微光绽放
  [3,-103], // 毒素倾泻
  [40,31], // 烈性病毒
  [11,23] // 电震军刀
]

// Outlined pictograms for supplies and tools without a matching atlas silhouette.
const forms = {
  hourglass:'M8 5H32V9H29Q29 16 22 20Q29 24 29 31H32V35H8V31H11Q11 24 18 20Q11 16 11 9H8ZM16 9Q16 15 20 17Q24 15 24 9ZM16 31H24L20 25Z',
  pistol:'M4 15H8V12H14L16 10H36V18H22Q22 26 14 25L12 33H4L9 21H4ZM15 22Q19 22 19 18H16Z',
  cup:'M8 6H32L30 14Q30 22 23 24V29L30 32V35H10V32L17 29V24Q10 22 10 14ZM14 12 20 19 26 12Z',
  copy:'M4 4H26V10H10V26H4ZM14 14H36V36H14ZM25 17 23 23 17 25 23 27 25 33 27 27 33 25 27 23Z',
  wrench:'M24 5Q30 2 33 5L26 12 31 17 37 11Q38 23 25 22L11 36Q4 38 4 30L19 16Q17 9 24 5ZM8 30V33H11V30Z',
  hammer:'M5 10 12 3 29 20 22 27 17 22 8 36 3 31 14 19ZM27 21 34 14 38 18 31 25Z',
  up:'M4 20 20 3 36 20H26V34H14V20ZM20 11 15 16H25Z',
  die:'M6 4H34L36 6V34L34 36H6L4 34V6ZM9 9V15H15V9ZM25 9V15H31V9ZM17 17V23H23V17ZM9 25V31H15V25ZM25 25V31H31V25Z',
  dummy:'M14 4H26V13H14ZM4 15H36V21H28V29H23V37H17V29H12V21H4ZM20 17 16 21 20 25 24 21Z',
  candy:'M4 12 11 17V23L4 28ZM29 17 36 12V28L29 23ZM12 20A8 8 0 1 0 28 20 8 8 0 1 0 12 20ZM16 23 21 14 24 17 19 26Z',
  pawn:'M13 10A7 7 0 1 1 27 10Q27 14 23 16H28V20H24Q24 26 31 30H9Q16 26 16 20H12V16H17Q13 14 13 10ZM7 32H33V36H7Z',
  golem:'M14 4H26V13H14ZM11 15H29L26 29H14ZM2 12H9L11 27H3ZM31 12H38L37 27H29ZM11 31H19V37H10ZM21 31H29L30 37H21ZM20 17 16 21 20 26 24 21Z'
}

export function specialItemIcon(item, className='') {
  if (item.emblem != null) return crest(item, className)
  const id = item.id
  const series = id >= 160 && id <= 183
  const tier = series ? (id - 160) % 3 + 1 : 0
  const [cell, hue, form] = series ? chemtech[Math.floor((id-160)/3)] : art[id]
  const position = `${cell%4*100/3}% ${Math.floor(cell/4)%4*100/3}%`
  const mark = form ? `<svg class="supply-mark mark-${form}" viewBox="0 0 40 40" aria-hidden="true"><path fill-rule="evenodd" d="${forms[form]}"/></svg>` : ''
  const gems = tier ? `<span class="chem-tier">${'<i></i>'.repeat(tier)}</span>` : ''
  return `<span title="${item.name}" class="relic special-relic ${className} ${form?'supply-icon':''} ${tier?'chem-'+tier:''}" style="--tint:${hue}deg">
    <span class="special-art gear${cell>>4}" style="background-position:${position}"></span>${mark}${gems}
  </span>`
}
