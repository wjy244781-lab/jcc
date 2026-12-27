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

// Local fragment names keep the two SVG paint servers independent in PvP.
function pedestal(id){
  return `<svg class="hex-pedestal" viewBox="0 0 52 112" aria-hidden="true">
    <defs>
      <linearGradient id="${id}metal">
        <stop stop-color="#7c3216"/><stop offset=".18" stop-color="#ffad31"/><stop offset=".35" stop-color="#fff5a6"/>
        <stop offset=".52" stop-color="#e8a239"/><stop offset=".8" stop-color="#974414"/><stop offset="1" stop-color="#ffb04a"/>
      </linearGradient>
      <linearGradient id="${id}glass" x2=".1" y2="1">
        <stop stop-color="#211641"/><stop offset=".43" stop-color="#7148a2"/><stop offset=".78" stop-color="#4685df"/>
        <stop offset="1" stop-color="#b1ffff"/>
      </linearGradient>
    </defs>
    <ellipse cx="27" cy="104" rx="22" ry="6" fill="#371326" opacity=".47"/>
    <path d="M6 93 15 82H37L46 93V99L36 108H16L6 99Z" fill="url(#${id}metal)" stroke="#642e21" stroke-width="2"/>
    <path d="M6 94 16 102H36L46 94V98L36 106H16L6 98" fill="#7e341a"/>
    <path d="M6 92 15 81H37L46 92 36 101H16Z" fill="#f4ac3b" stroke="#ffc871"/>
    <path d="m11 92 7-8h16l7 8-7 6H18Z" fill="#5b2856" stroke="#8d4216"/>
    <path d="m14 91 8-8h9l7 8-5 5H19Z" fill="#9473e5"/>
    <path d="m14 91 8-8 4 9 7 4H19Z" fill="#e8d5ff"/><path d="m22 83 5 8 8-5" fill="#69ecff"/>
    <path d="M21 32 13 72 26 89 39 72 31 32Z" fill="url(#${id}glass)" stroke="#ffeaa0" stroke-width="1.6"/>
    <path d="M21 34 14 72 22 69 26 85Z" fill="#cefaff" opacity=".77"/>
    <path d="M29 35 26 86 37 72Z" fill="#221760" opacity=".59"/>
    <path d="m15 72 11 16 12-16-9 6-3-19-5 17Z" fill="#97f8ff" opacity=".85"/>
    <path d="M19 31 26 17 33 31 30 47 26 52 21 47Z" fill="url(#${id}metal)" stroke="#763314"/>
    <path d="M26 17 8 23 1 32 3 39 15 37 26 30 37 37 49 39 51 32 44 23Z" fill="url(#${id}metal)" stroke="#7f3812" stroke-width="1.5"/>
    <path d="M3 31 8 23 25 18 15 27Z" fill="#fff2a3"/><path d="M3 38 16 30 23 30 14 38Z M32 30 47 36 42 27Z" fill="#9b4316"/>
    <path d="m26 19 9 10-9 12-9-12Z" fill="#ffe796" stroke="#903918"/>
    <path d="m26 23 5 6-5 7-5-7Z" fill="#6734a6"/><path d="m26 23 1 7-6-1Z" fill="#cbfaff"/>
    <path d="M26 1 34 14 26 23 18 14Z" fill="#451663" stroke="#df8128" stroke-width="2"/>
    <path d="M26 1 25 14 18 14Z" fill="#fff4a1"/><path d="M26 1 34 14 25 14Z" fill="#ffad26"/>
  </svg>`
}

function coffer(id){
  return `<svg viewBox="0 0 86 96" aria-hidden="true">
    <defs>
      <linearGradient id="${id}lid" x1=".22" y1=".75" x2=".81" y2=".18">
        <stop stop-color="#fff6b3"/><stop offset=".22" stop-color="#fabc55"/><stop offset=".37" stop-color="#ffe492"/>
        <stop offset=".65" stop-color="#b5632b"/><stop offset="1" stop-color="#e9ae5e"/>
      </linearGradient>
      <linearGradient id="${id}side" x2="1" y2=".1">
        <stop stop-color="#69331b"/><stop offset=".17" stop-color="#c27c37"/><stop offset=".45" stop-color="#edac55"/>
        <stop offset=".63" stop-color="#8b461f"/><stop offset="1" stop-color="#542414"/>
      </linearGradient>
    </defs>
    <path d="M4 33 43 3 78 24 81 66 43 92 4 77Z" stroke="#6c331d" stroke-width="3" fill="url(#${id}side)"/>
    <path d="M4 33 43 3 78 24 43 48Z" fill="url(#${id}lid)" stroke="#ffda87" stroke-width="2"/>
    <path d="m5 35 37 14v7L5 41Z" fill="#9b4c23"/>
    <path d="M5 57 42 71 76 45V72L42 92 5 77Z" fill="#73351c"/>
    <path d="M6 60 40 73 10 76Z" fill="url(#${id}side)"/>
    <path d="M7 56 37 68M6 60 36 72" stroke="#461b0e" stroke-width="2"/>
    <path d="M7 76 30 67M9 57V34L43 7" stroke="#ffcf76" stroke-width="2" fill="none"/>
    <path d="M36 45 60 27 82 39V70L60 86 36 76Z" stroke="#532817" stroke-width="3" fill="url(#${id}lid)"/>
    <path d="M38 47 46 51V78L38 75Z" fill="#bc742e"/><path d="M46 51 65 36 81 42" fill="none" stroke="#fff0a3" stroke-width="2"/>
    <path d="M46 52 64 38 81 46V69L62 84 46 77Z" fill="#6d3417"/>
    <path d="M49 53 64 41 79 48V68L62 81 49 75Z" fill="var(--facet)" stroke="#fee592" stroke-width="1.6"/>
    <path d="M50 54 64 42 65 60Z" fill="#eeffff"/><path d="M64 42 78 49 65 60Z" fill="var(--ice)"/>
    <path d="M78 49 78 67 65 60Z" fill="var(--shade)"/><path d="M65 60 78 67 62 79Z" fill="var(--ice)"/>
    <path d="M50 74 62 79 65 60Z" fill="var(--shade)"/><path d="M50 54 50 74 65 60Z" fill="var(--facet)"/>
    <path d="M53 53 64 45 64 56Z" fill="#fff"/>
  </svg>`
}

export function spire(p,enemy=false){
  const owner=enemy?'对方':'我方',id=enemy?'foe-hex-':'ally-hex-'
  const sockets=p.augments.map(i=>{
    const a=AUGMENTS[i],label=escapeHTML(grades[a.tier]+' · '+a.name)
    return `<button data-a="augments" data-i="${i}" aria-label="${owner}海克斯柱 · ${label}" class="socket lit">
      ${augmentBadge(a)}
      <span class="rune-tip"><b>${label}</b>${escapeHTML(a.desc)}</span>
    </button>`
  }).join('')
  const action=enemy?`data-a="scout" data-i="${p.id}" aria-label="侦察对方海克斯强化"`:
    'data-a="rail" data-i="2" aria-label="查看海克斯强化"'
  return `<div role="group" aria-label="${owner}海克斯柱" class="spire hex-spire${enemy?' spire-foe':''}">
    <button class="hex-coffer" ${action}>${coffer(id)}</button>
    ${sockets?`<div class="hex-sockets">${sockets}</div>`:''}
    ${pedestal(id)}
  </div>`
}
