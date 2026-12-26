import {itemIcon,escapeHTML} from './art.js'
import {ITEMS} from '../game/content.js'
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
