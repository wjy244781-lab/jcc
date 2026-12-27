import {itemIcon,escapeHTML} from './art.js'
import {ITEMS,HEROES,starHp} from '../game/content.js'
import {anatomy} from './anatomy.js'

export function headHeight(id){
  const {pelvis,torso}=anatomy(id)
  const high=[15,19,54,56,58,60,61].includes(id)
  const small=[0,7,11,22,26,34,41,45].includes(id)
  return pelvis+.84*torso+(high?.51:small?.61:.32)
}

export function overheadItems(items=[]){
  return items.map(id=>`<span class="worn" data-item="${id}" role="img" aria-label="${escapeHTML(ITEMS[id].name)}">${itemIcon(id)}</span>`).join('')
}

// The whole plate is anchored at the actor's head. Items occupy a second
// line under the green strip, starting at its left edge after the rank pip.
export function division(hp){
  return (100/Math.max(2,Math.min(12,hp/300)))+'%'
}
export function gauge(star,hp,mana=0){
  return `<div class="yh-gauge" data-star="${star}" aria-label="${star}星" style="--division:${division(hp)}">
    <b class="rank-pip"></b>
    <span><i class="yh-trail"></i><i class="yh-life"></i><i class="yh-protect" style="transform:scaleX(0)"></i></span>
    <span><i class="yh-power" style="transform:scaleX(${mana})"></i></span>
  </div>`
}
export function rosterPlate(u,pos){
  const h=HEROES[u.id],form=pos>=14&&pos<28&&h.back?h.back:h
  let hp=form.hp*starHp(u.star),mana=form.startMana||0
  for(const id of u.items){
    hp+=ITEMS[id].stats?.hp||0
    mana+=ITEMS[id].stats?.start||0
  }
  return `<div class="nameplate">${gauge(u.star,hp,form.mana?Math.min(mana/form.mana,1):0)}<div class="piece-items">${overheadItems(u.items)}</div></div>`
}
