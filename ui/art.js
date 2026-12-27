import { ITEMS,HEROES,TRAITS } from '../game/content.js'
import { lootIcon } from './loot-icons.js'
import { specialItemIcon } from './special-items.js'
// The gallery is numbered by champion, independently of the 3D rig.
export function portrait(id, className='') {
  if(!HEROES[id])return `<span class="portrait summon-portrait">${traitIcon(id===63?7:id===64?24:6)}</span>`
  return `<span class="portrait face${id} ${className}" role="img" aria-label="${HEROES[id].name}"></span>`
}
export function fullArt(id) {
  return `<span role="img" aria-label="${HEROES[id].name}全身像" class="hero-art figure${id}"></span>`
}
export const rarity = ['#becfd4','#65e29a','#63baff','#cc8aff','#ffd16b','#ff796d']
const paths = {
  plus:'M12 5v14M5 12h14',
  minus:'M5 12h14',
  close:'M5 5l14 14M5 19 19 5',
  left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
  down:'m5 9 7 7 7-7',
  back:'M4 12h16M11 5l-7 7 7 7',
  up:'m5 15 7-7 7 7',
  roll:'M20 11a8 8 0 0 0-14-5L4 9m0-5v5h5m-5 4a8 8 0 0 0 14 5l2-3m0 5v-5h-5',
  xp:'M12 21V4m-7 7 7-7 7 7M4 17l8-8 8 8',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  open:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3',
  home:'M3 11 12 3l9 8m-2-1v10H5V10m5 10v-6h4v6',
  help:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3h.1',
  full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  sound:'M3 9v6h4l5 4V5L7 9ZM15 8q4 4 0 8m3-11q7 7 0 14',
  mute:'M3 9v6h4l5 4V5L7 9ZM16 9l6 6m0-6-6 6',
  gear:'M9 4 10 2h4l1 2 2 1 2-.2 2 3.5L20 10v4l1 1.7-2 3.5-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.5L4 14v-4L3 8.3l2-3.5L7 5ZM12 16a4 4 0 1 0 0-8 4 4 0 1 0 0 8Z',
  fight:'M4 3h3l12 13-3 3L4 6ZM13 19l6-6m-2 4 4 4M12 8l5-5h3v3l-5 5M4 14l6 6m-8 2 7-7',
  heart:'M12 21C10 19 2 14 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 6-8 11-10 13Z',
  eye:'M2 12Q12-2 22 12 12 26 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
  play:'M7 4v16l13-8Z',pause:'M8 5v14m8-14v14',
  skip:'M5 5v14l11-7Zm14 0v14',
  check:'m4 12 5 5L20 6', list:'M3 18h18M3 6h18M3 12h18',
  crown:'M3 6l5 5 4-8 4 8 5-5-2 12H5Zm3 15h12',
  card:'M3 4h14v15H3zM7 22h14V7M10 7l3 4-3 4-3-4Z',
  gem:'M3 10l4-6h10l4 6-9 11ZM3 10h18M7 4l5 17 5-17',
  chest:'M3 10V7q0-3 3-3h12q3 0 3 3v3H3V20h18V10M7 4V20M17 4V20M11 10v3h2v-3',
  star:'m12 2 3 7 7 1-5 5 1.5 7-6.5-4-6.5 4L7 15l-5-5 7-1Z',
  book:'M12 6Q7 3 2 4v14q5-1 10 2 5-3 10-2V4q-5-1-10 2Zm0 0v14',
  edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',
  rank:'M4 20v-7h3v7zm7 0V5h3v15zm7 0V9h3v11z',
  sell:'M3 7h18M6 7l1 14h10l1-14M9 6V3h6v3M10 11v6m4-6v6'
}
function svg(d, cls='ic') {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`
}
export const icon = key => svg(paths[key] || paths.star)
export const coin = '<span class="coin" aria-hidden="true"></span>'
export const crystal = '<span class="crystal" aria-hidden="true"></span>'

// Inlaid gold emblems, hand drawn in a 64-unit design space.
const emblems = {
  model: '<path d="m32 3 24 13-24 14L8 16Z M6 20l23 14v26L6 46Zm52 0L35 34v26l23-14Z"/><path d="M32 10 20 16l12 7 12-7Zm17 20-7 10 7 5 5-10Z" stroke="none" fill="#23404b"/>',
  heroes: '<path d="M31 20Q20 12 6 15v32q14-3 25 5Zm2 0q11-8 25-5v32q-14-3-25 5Z" fill="#182e32" stroke-width="2.5"/><path d="M10 9q13 1 20 8v29q-7-7-20-6Zm44 0q-13 1-20 8v29q7-7 20-6Z"/><path stroke="#775229" stroke-width="1.6" fill="none" d="M15 17l10 4m-10 2 10 4m-10 2 8 3M39 33l5-13 5 8Z"/><path d="M27 48l5-6 5 6-5 8Z"/>',
  plans: '<path d="M31 5 17 15l15 10 15-10Zm-16 15L2 30l13 10 14-10Zm34 0L35 30l14 10 13-10ZM32 35 18 45l14 10 14-10Z"/><path fill="none" stroke-width="2" d="M3 37l29 23 29-23M9 21 25 9m30 12L39 9"/><path fill="#23363a" stroke="none" d="M32 11l-6 4 6 4 6-4ZM15 26l-6 4 6 4 6-4Zm34 0-6 4 6 4 6-4ZM32 41l-6 4 6 4 6-4Z"/>',
  history: '<path d="M17 10h30q0 24-12 29v8l10 4v4H19v-4l10-4v-8Q17 34 17 10Z"/><path d="M17 15H6q1 16 18 18m23-18h11q-1 16-18 18M14 7h36M15 58h34" stroke-width="3" fill="none"/><path fill="#634a2e" d="m32 15 6 9-6 9-6-9Z"/>',
  store: '<path d="m31 3 5 5 14 12 11-2-5 8H8l-5-8 11 2L28 8Zm0 11-5 6h11ZM10 29h44v4H10zm3 7h5v16h-5zm33 0h5v16h-5zM8 55h48v3H8z" fill-rule="evenodd"/><path fill="none" stroke-width="2" d="M23 50h18V36H23ZM31 36v14M27 43h9"/>',
  quests: '<path d="M16 8h31v47H16Z" fill="#15353a" stroke-width="2.5"/><path d="M12 5h39v7H12Zm0 46h39v7H12ZM20 26l12-11 11 11-11 11Z"/><path d="M24 42h16M24 46h10" stroke-width="2"/><path fill="#183438" d="m27 25 4 3 6-6-6 10Z"/>'
}
export function emblem(key) {
  return `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true" fill="url(#navGold)" stroke="#f8d598" stroke-linejoin="round" stroke-width=".7">${emblems[key]}</svg>`
}
export const goldDef = '<svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs><linearGradient id="navGold" x2=".3" y2="1"><stop stop-color="#fffbdd"/><stop offset=".45" stop-color="#f3d298"/><stop offset="1" stop-color="#bc8546"/></linearGradient></defs></svg>'
const marks = [
  'M3 15q0-5 5-4a5 5 0 0 1 10-1q7 2 1 7H7m7-3H9m-1 6h7',
  'M5 20Q1 7 21 2 20 17 8 17m-5 5L16 8m-7 7h7',
  'M2 10q2 2 5 0t5 0 5 0 5 0M2 15q2 2 5 0t5 0 5 0 5 0M5 19h14M7 6q5-7 9 0',
  paths.crown,
  'M20 15Q8 18 11 3A9 9 0 1 0 20 15ZM18 3v6m-3-3h6',
  'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1',
  'M12 20Q1 20 3 9q6 0 9 7 3-7 9-7 2 11-9 11Zm-4-9 4-8 4 8',
  'M14 2 4 14h7l-2 8 11-13h-8Z', paths.gear,paths.star,
  'M12 2 3 6v6q1 6 9 10 8-4 9-10V6ZM8 10l4 4 4-4',
  paths.fight,'M3 21 21 3M5 6q13-3 13 13M4 4l16 16M15 3h6v6',
  'M4 21 16 9m-4-1 4-6 6 6-6 4M3 8h6M6 5v6m9 7h6m-3-3v6',
  'M7 21V6l4-3h9l-1 8-5 5-4-1M3 21h10',paths.heart,
  'M12 2 5 12l7 10 7-10ZM2 12h20M12 2v20',
  'M2 19q9-3 11-15l8 7Q14 21 2 19ZM5 21l11-11',paths.eye,paths.gem,
  paths.xp,paths.chest,paths.card,paths.rank
]
// The source sheet is kept intact. Look up by trait name, not equipment ID:
// 极客 comes before 统领 on the sheet. All 22 tiles are shared by traits and items.
const crestTiles=new Map()
for(const [y,names] of [
  [224,['铁血征服者','蓝发小队','黑色玫瑰','家人']],
  [459,['执法官','海克斯机械','试验品','野火帮']],
  [767,['炮手','迅击战士','法师','先知']],
  [1002,['哨兵','搏击手','格斗家','伏击专家']],
  [1311,['皮城学院','极客','统领','狙神','监察','炼金男爵']]
]){
  names.forEach((name,i)=>{
    const x=names.length===6?61+166*i:101+250*i
    crestTiles.set(name,`${x*100/(1080-128)}% ${y*100/(1572-128)}%`)
  })
}
function crestIcon(id,kind,className){
  const name=TRAITS[id]?.name
  const position=crestTiles.get(name)
  if(!position)return svg(marks[id%marks.length],kind+' '+className)
  return `<span class="${kind} s13-crest ${className}" data-crest="${name}" aria-hidden="true" style="background-position:${position}"></span>`
}
export const traitIcon = (id,className='') => crestIcon(id,'sigil',className)
export function itemIcon(id,className='') {
  const item=ITEMS[id]
  if (!item) return ''
  if (item.emblem!=null) return crestIcon(item.emblem,'relic',className)
  const loot = lootIcon(item,className)
  if (loot) return loot
  const source = item.base ?? item.id
  const slot = item.category==='冠冕' ? source-21 : source
  if (source>45 && item.category!=='冠冕') return specialItemIcon(item,className)
  const variant = item.base!=null ? 'forged radiant' : item.parts.length ? 'forged' : ''
  return `<span class="relic equipment-art ${variant} ${className}" style="background-position:${slot%7*100/6}% ${Math.floor(slot/7)*100/6}%"></span>`
}
export const escapeHTML = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
