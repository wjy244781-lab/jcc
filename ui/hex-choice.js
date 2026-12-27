import { AUGMENTS, HEROES, TRAITS, grades } from '../game/content.js'
import { augmentBadge } from './spire.js'
import { escapeHTML as esc } from './art.js'

// Five tones per alloy, from the lit bevel to the underside of the casting.
const alloys = [
  null,
  ['#ffffff', '#e5fbff', '#9fbfd7', '#566581', '#2c2a4b'],
  ['#fffbd2', '#ffe997', '#d7a048', '#94522a', '#431e20'],
  ['#ffffff', '#adffff', '#d695ff', '#824ccc', '#362262']
]
function ramp(name, colors, direction = 'x2="0" y2="1"') {
  return `<linearGradient id="hx-${name}" ${direction}>${colors.map((c,i)=>
    `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
}

// One casting shared by the three buttons. The two filigree wings are mirrored
// around x=180. The same viewBox doubles as a horizontal frame on narrow phones.
function casting(tier) {
  const [light, glint, metal, shade, dark] = alloys[tier]
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
  ${ramp('alloy',[light,glint,metal,shade,dark,shade,metal,glint,shade],'x2="0.42" y2="1"')}
  ${ramp('wing',[light,glint,metal,glint,'#86e4e8','#bc84db','#633580'],'x1=".85" y1=".1" x2=".18" y2=".9"')}
  ${ramp('edge',[shade,glint,light,metal,shade,dark],'x2="1" y2=".32"')}
  ${ramp('shadow',[shade,dark,'#130b19',dark,'#130c16'])}
  ${ramp('gem',['#daffff','#47eaff','#2459f0','#8e4be6','#5ff6ff'],'x2=".65" y2="1"')}
  ${ramp('fire',['#0a0a47','#18128c','#0035e5','#1450fc','#20eeff','#af68ff'])}
  ${ramp('aura',['#292661','#0b0b37','#203096','#262052','#0e103c'])}
  ${ramp('base',tier===1?['#25354f','#132238','#0d1326']:tier===2?['#481e1a','#2d1515','#190e19']:['#321956','#22143b','#110d27'])}
  ${ramp('ink',tier===1?['#fff','#bef0ff','#779abb']:tier===2?['#fff298','#ffce29','#e28d00']:['#fff','#a1ffff','#ee92ff'])}
  <g id="hx-side" stroke-linejoin="round">
    <g fill="#8be3ff">
      <circle cx="9" cy="222" r="1.5"/><circle cx="2" cy="244" r=".85"/>
      <circle cx="11" cy="260" r="1"/><circle cx="4" cy="285" r="1.5"/>
      <path d="M7 203 8 207 10 208 8 209 7 212 6 209 4 208 6 207Z"/>
    </g>
    <!-- Recessed leaves and polished rim -->
    <path d="M180 498 149 475H78L43 466 48 442V156Q19 42 180 8" fill="url(#hx-shadow)" stroke="#0d0913" stroke-width="3"/>
    <path d="M180 488 155 466H80Q48 464 52 432V135Q44 43 180 16" fill="url(#hx-base)" stroke="${metal}" stroke-opacity=".4" stroke-width="2"/>
    <path d="M180 470Q166 462 159 454C97 468 60 417 58 329Q64 423 64 439L78 451 65 431Q107 464 146 451Q164 447 180 423" fill="#000" opacity=".18"/>
    <path d="M178 425C153 462 93 439 76 400Q130 457 166 426L160 427 178 417" fill="#ffd3ed" opacity=".045"/>
    <path d="M55 289Q55 218 140 229L111 215Q49 195 55 289M180 219C110 192 73 163 92 106Q89 128 111 136Q101 99 129 73L123 87Q134 62 180 37" fill="none" stroke="#110923" stroke-width="4" opacity=".48"/>
    <path d="M180 212Q142 200 126 186Q92 165 92 112L109 138Q104 98 124 80L121 89Q137 59 180 39" fill="#ffffff" opacity=".025" stroke="#ffbbef" stroke-width="3"/>
    <path d="M144 233Q140 213 100 210L108 207Q63 208 55 173L66 177Q47 147 74 89C51 184 131 192 144 233" fill="url(#hx-aura)" stroke="#6357aa" stroke-opacity=".42"/>
    <path d="M67 109Q61 161 106 187Q67 174 64 128M137 264Q120 272 85 272L111 268 107 266" fill="#706ee0" opacity=".26"/>
    <!-- Curled foot -->
    <path d="M180 496 151 471H90Q31 478 47 420Q44 459 94 454L92 449Q111 462 91 466H154L180 484" fill="url(#hx-shadow)" stroke="#190f19" stroke-width="2"/>
    <path d="M48 423Q31 462 87 463L76 466Q101 464 92 450Q93 461 62 450Q45 443 48 423M98 465H154L180 487 152 470H93" fill="url(#hx-alloy)" opacity=".65"/>
    <!-- Blue enamel, with an inset tongue of flame -->
    <path d="M48 380 19 356Q-3 327 26 307L12 219 32 163 65 184Q49 241 56 280L53 354Z" fill="url(#hx-aura)" stroke="#130a18" stroke-width="3"/>
    <path d="M16 176Q71 203 43 309L32 340Q3 305 30 293L22 265 41 279Q48 220 16 176" fill="url(#hx-fire)"/>
    <path d="M39 330Q11 303 34 286L29 265Q35 271 37 284L43 268Q51 297 40 306Q31 313 30 303Q34 308 36 302Q34 295 28 301Q23 310 39 315Z" fill="#17deff" opacity=".83"/>
    <path d="M42 327Q21 315 30 305Q36 311 38 304Q37 312 32 309L42 316M29 294 36 280 33 290" fill="#b4ffff"/>
    <path d="M47 303Q54 236 29 193L46 201 42 192 61 213Q53 225 56 252L51 244Z" fill="url(#hx-alloy)" stroke="${dark}" stroke-width="2"/>
    <path d="M47 266Q49 219 34 201L45 210 46 205 52 214 47 228" fill="url(#hx-edge)"/>
    <!-- Faceted jewel and prongs -->
    <path d="M39 380Q47 358 22 354L18 338Q4 330 8 302Q17 330 40 312L48 321 57 332 50 337Q57 366 39 380" fill="url(#hx-alloy)" stroke="#160d23" stroke-width="3"/>
    <path d="M14 330Q32 301 20 281Q8 268 7 244L28 288 23 307 41 323 31 324 17 340Z" fill="url(#hx-shadow)"/>
    <path d="M12 282Q7 305 38 319L50 332 34 327 26 332Q7 315 12 282" fill="url(#hx-alloy)" stroke="${dark}" stroke-width="2"/>
    <path d="M20 306 38 319 51 332 33 322 26 325" fill="url(#hx-edge)"/>
    <path d="M34 326 46 335 45 350 34 358 21 349 21 335Z" fill="url(#hx-shadow)" stroke="${shade}" stroke-width="2"/>
    <path d="M34 330 42 337 41 348 34 353 26 347 26 337Z" fill="url(#hx-gem)"/>
    <path d="M34 330 42 337 34 342 26 337Z" fill="#fff" opacity=".55"/>
    <!-- Raised shoulder -->
    <path d="M8 141Q29 117 17 88L42 96Q30 168 69 171Q80 197 63 221C50 175 10 201 8 141" fill="url(#hx-shadow)" stroke="#200e18" stroke-width="3"/>
    <path d="M12 160Q25 181 35 163Q24 169 22 113L13 127 23 156M4 131 21 137Q19 163 70 171Q65 191 64 216C56 165 15 189 4 131" fill="url(#hx-alloy)"/>
    <path d="M5 131 20 136 15 143M18 149Q39 171 70 170L60 180Q30 174 18 149" fill="url(#hx-edge)"/>
    <path d="M53 170H70L60 177Z" fill="#92fafa"/>
    <path d="M15 142Q21 175 45 180L24 175 28 185Q10 179 15 142" fill="url(#hx-alloy)"/>
    <!-- Horn and scroll of chased, iridescent metal -->
    <path d="M67 84Q36 36 67 10Q69 28 97 50Z" fill="url(#hx-alloy)" stroke="${dark}" stroke-width="3"/>
    <path d="M58 61Q54 34 67 11Q61 42 81 50L71 48Z" fill="url(#hx-edge)"/>
    <path d="M13 97Q14 64 44 55L57 60 89 28 93 24 125 10Q170 29 139 51L122 50 132 38 122 38Q89 97 44 132Q14 127 13 97" fill="url(#hx-shadow)" stroke="#231322" stroke-width="3"/>
    <path d="M14 95Q11 117 43 123Q83 102 118 45Q69 105 41 111Z" fill="url(#hx-alloy)"/>
    <path d="M15 95Q18 63 43 55L55 63Q76 48 92 24L128 10Q164 25 141 47L128 49Q156 27 120 36Q85 91 44 111Q20 109 15 95" fill="url(#hx-wing)" stroke="${shade}" stroke-width="1.6"/>
    <path d="M41 108Q80 91 118 33Q144 25 137 40Q149 25 117 27Q71 88 41 98" fill="url(#hx-edge)" opacity=".76"/>
    <path d="M21 91Q29 66 45 65Q36 65 38 80L46 85 58 78Q92 57 108 26L126 15 96 27Q69 61 54 65L32 61Z" fill="url(#hx-alloy)"/>
    <path d="M56 64Q78 53 95 27L118 17 104 29Q89 54 61 71M111 26 132 12 151 28Q130 19 111 26" fill="${light}" opacity=".88"/>
    <path d="M53 66Q37 76 46 83Q37 83 34 74Q33 65 43 63Q18 72 27 101Q14 95 16 83Q29 48 46 56L57 62Q61 84 45 88Q34 88 32 80Q31 95 53 99L44 106Q20 112 25 80L33 67" fill="url(#hx-wing)" stroke="#522745" stroke-opacity=".6" stroke-width="1.7"/>
    <path d="M28 65 44 54 57 62 54 65 43 58M40 89 48 94 66 84 51 99" fill="#bcfcff" opacity=".63"/>
    <path d="M105 115 108 123 116 126 108 129 105 137 102 129 94 126 102 123Z" fill="url(#hx-ink)" opacity=".8"/>
    <circle cx="114" cy="111" r="2" fill="${glint}"/>
  </g>
  <g id="hx-frame">
    <path d="M180 1 205 15 204 41 180 54 156 41 155 15Z" fill="url(#hx-alloy)" stroke="${dark}" stroke-width="1.5"/>
    <path d="M155 17 180 1 205 16 180 5Z" fill="${light}"/>
    <path d="M180 8 199 18 198 38 180 48 162 38 161 18Z" fill="url(#hx-shadow)"/>
    <path d="M180 13 194 22 192 35 180 42 168 35 166 22Z" fill="url(#hx-alloy)"/>
    <ellipse cx="180" cy="28" rx="12" ry="8" transform="rotate(-40 180 28)" fill="url(#hx-gem)" stroke="#221427" stroke-width="3"/>
    <ellipse cx="182" cy="24" rx="4.5" ry="2" transform="rotate(-35 182 24)" fill="#edffff"/>
    <path d="M180 472 190 481 180 490 170 481Z" fill="url(#hx-shadow)"/>
    <path d="M180 477 185 481 180 485 175 481Z" fill="url(#hx-gem)"/>
  </g>
  </defs></svg>`
}

export function hexChoice(ch,limit=1) {
  const cards = ch.options.map((id,i)=>{
    const opt = AUGMENTS[id], used = ch.rerolled[i]
    const left=used?0:Math.max(0,limit-(ch.used?.[i]||0))
    const team = TRAITS[opt.trait]?.members.map(n=>HEROES[n].name).join(' ＋ ')
    const desc = (opt.note??opt.desc).replace(/初始赠卡星级见文末。|，见文末。/g,'')
    const label = `${grades[ch.tier]}强化 · ${opt.name} · ${used?'已重掷':'重掷，剩余 '+left+' 次'}`
    return `<div class="hx-slot">
      <button class="selection hx-card" data-a="choose" data-i="${i}">
        <span class="hx-art"><svg class="hx-casting" viewBox="0 0 360 500" preserveAspectRatio="none" aria-hidden="true"><use href="#hx-side"/><use href="#hx-side" transform="translate(360 0) scale(-1 1)"/><use href="#hx-frame"/></svg></span>
        <span class="hx-seal">${augmentBadge(opt)}</span>
        <span class="hx-copy"><strong>${esc(opt.name)}</strong>${team?`<b>${esc(team)}</b>`:''}<span>${esc(desc)}</span></span>
      </button>
      <button class="hx-roll" data-a="rerollChoice" data-i="${i}" aria-label="${esc(label)}" title="${esc(label)}" ${used?'disabled':''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 1v10H12l4-4a7 7 0 1 0 2 9l3 2a11 11 0 1 1-2-14Z"/></svg>${left}
      </button>
    </div>`
  }).join('')
  return ['请选择一个强化符文',`<div class="perk-choice hx-choice grade${ch.tier}">${casting(ch.tier)}${cards}</div>`]
}
