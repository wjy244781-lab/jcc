// Row-major order of the 10 × 7 atlas produced by scripts/import-relics.mjs.
export const lootIds = [
  ...Array.from({length:36},(_,i)=>70+i),
  107,109,110,111,112,114,115,118,121,123,124,125,127,128,129,130,132,133,134,137,139,
  155,188,189,190,
  191,192,193,194,195,196
]
const slots = new Map(lootIds.map((id,n)=>[id,n]))

export function lootIcon(item,className) {
  const slot=slots.get(item.id)
  if(slot==null)return ''
  const position=`${slot%10*100/9}% ${Math.floor(slot/10)*100/6}%`
  return `<span title="${item.name}" class="relic loot-art ${item.base!=null?'radiant':''} ${className}" style="background-position:${position}"></span>`
}
