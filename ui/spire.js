import {AUGMENTS,grades,TRAITS} from '../game/content.js'
import {portrait,traitIcon,icon,escapeHTML} from './art.js'
import {runeGlyph} from './rune-glyphs.js'

// The handbook calls a number of trait perks by their effect's name.
// Keep these visual associations separate from rules for activating a trait.
const linked={
  学术研究:'皮城学院',战利品爆炸:'伏击专家',火箭收藏:'炮手',碎裂水晶:'海克斯机械',
  强力重击:'格斗家',禁忌魔法:'黑色玫瑰',底城争夺战:'炼金男爵',诺克萨斯断头台:'铁血征服者',
  统领全场:'统领',执法:'执法官',物竞天择:'试验品',欢迎来到游乐场:'家人',空战:'野火帮',
  '为何不上两个？':'双形战士',训练篇:'搏击手',肾上腺爆发:'迅击战士',爆蓝之城:'蓝发小队',
  极客宝藏之顶:'极客',护盾猛击:'哨兵',狙神之巢:'狙神',虚空召唤者:'先知',战斗伤疤:'监察'
}
const traitsByName=new Map(TRAITS.map(t=>[t.name,t]))
const rewardHero={扭转命运:61,光荣进化:60,真心本色:62}
const motifs=[
  [/宝袋|福袋/,'pouch'],[/生日|礼物/,'sack'],[/金蛋/,'egg'],[/门票|订阅/,'ticket'],
  [/甩卖|商店|大买/,'shop'],[/投资|基金|上进心/,'climbing'],[/午餐钱|金币|货币|金色收获/,'coin'],
  [/资产|财宝|宝库|古董|金鳞精粹/,'chest'],[/挖矿/,'pick'],[/冒险|不拘一格|前瞻|之路/,'compass'],
  [/窃贼|挖角/,'mask'],[/召唤|管道/,'portal'],[/光明|宝石|棱彩|金鳞/,'gem'],[/手套|运气|意料/,'die'],
  [/活体锻炉|休眠锻炉/,'anvil'],[/锻炉|打造|赋能/,'hammer'],[/腰带/,'belt'],[/厨房|炊具/,'pan'],
  [/银汤匙/,'spoon'],[/自助餐|剩菜/,'bowl'],[/摸鱼|打捞桶/,'fish'],[/节外生枝/,'branch'],
  [/墓|牺牲|幽魂/,'tomb'],[/虫群/,'bug'],[/魔像|假人|训练师|替罪羊/,'scarecrow'],
  [/健康|治疗|最小巨人|幸存者/,'healing'],[/法力流|吸血|霸符/,'droplet'],[/安慰剂|腐蚀/,'vial'],
  [/飓风/,'tornado'],[/反响|灵魂连接/,'echo'],[/打气|后援|进攻宣告/,'horn'],[/莲花/,'lotus'],
  [/猛|炽热|酷热|嗜火/,'fire'],[/高压电|连串打击|发条增速/,'bolt'],[/威力提升|之速|遥遥领先/,'wing'],
  [/巨星|星夜|好伙计/,'star'],[/月光|不是今天/,'moon'],[/冕|王冠/,'crown'],
  [/天梯|专家|纪元|领先|升级/,'xp'],[/导师|学习|清晰头脑/,'book'],[/延迟|发条/,'clock'],[/耐心|等待/,'hourglass'],
  [/羁绊追踪|侦察|以眼/,'eye'],[/高级|三项赛|赏金战士|冲榜/,'trophy'],[/塔防|不可撼动|护盾|厄运/,'shield'],
  [/镀板/,'shieldSpikes'],[/泰坦|终身黄铜/,'helm'],[/狂暴|野兽/,'claw'],[/队|伙伴|最大规模/,'people'],
  [/一对|邻|双排|镜廊|双重|克隆/,'pair'],[/长矛/,'spear'],[/大剑|突刺/,'sword'],[/杖|魔法投掷|织法者/,'staff'],
  [/大炮/,'cannon'],[/C位|卓尔不群/,'target'],[/奉献|承诺|摇摆/,'banner'],[/重质|代价/,'scales'],
  [/混乱|纷乱|重组/,'spiral'],[/刷新|重启|D|潘朵拉/,'roll']
]
const byCategory={经济:'coin',战力:'fight',补牌:'card',刷新:'roll',生存:'heart',经验:'xp',装备:'gear',选秀:'crown',站位:'banner',突变:'gem'}
function glyph(a){
  if(a.hero!=null)return portrait(a.hero)
  if(rewardHero[a.name]!=null)return portrait(rewardHero[a.name])
  const trait=TRAITS[a.trait]
  if(trait?.type==='组队'){
    return trait.members.map((id,i)=>{
      const half=i?'56% 0,100% 0,100% 100%,46% 100%':'0 0,54% 0,44% 100%,0 100%'
      return `<span style="position:absolute;inset:0;clip-path:polygon(${half})"><span style="position:absolute;inset:0;transform:translateX(${i?22:-22}%)">${portrait(id)}</span></span>`
    }).join('')
  }
  const name=a.name.replace(/\++$/,'')
  const emblem=trait??traitsByName.get(linked[name]??name.replace(/之[徽冕]$/,''))
  if(emblem)return traitIcon(emblem.id)
  const mark=motifs.find(([pattern])=>pattern.test(name))?.[1]??byCategory[a.category]??'star'
  return runeGlyph(mark)??icon(mark)
}

export function augmentBadge(a){
  return `<span class="augment-badge grade${a.tier}" aria-hidden="true"><i>${glyph(a)}</i></span>`
}

const rounds=['2-1','3-2','4-2']
export function spire(p,enemy=false){
  const owner=enemy?'对方':'我方'
  const sockets=rounds.map((round,i)=>{
    const a=AUGMENTS[p.augments[i]]
    const label=a?grades[a.tier]+' · '+a.name:p.noAugments?'本局已锁定':round+' 选择强化'
    return `<button data-a="${a?'augments':'timeline'}" ${a?'data-i="'+a.id+'"':''}
      aria-label="${owner}海克斯柱 · ${escapeHTML(label)}" class="socket ${a?'lit':'pending'}">
      ${a?augmentBadge(a):'<i></i>'}
      <span class="rune-tip"><b>${escapeHTML(label)}</b>${a?escapeHTML(a.desc):''}</span>
    </button>`
  })
  return `<div role="group" aria-label="${owner}海克斯柱" class="spire${enemy?' spire-foe':''}">
    <div class="spire-crown"><i></i></div><div class="spire-inlay">${sockets.join('')}</div>
    <div class="spire-plinth"></div>
  </div>`
}
