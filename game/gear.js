import { ITEMS, HEROES } from './content.js'
import { useSnack } from './mutations.js'

const ids=new Map(ITEMS.map(i=>[i.name,i.id]))
const formulas=ITEMS.map(()=>[])
for(const i of ITEMS)if(i.parts.length===2){
  const [a,b]=i.parts
  formulas[a][b]=formulas[b][a]=i.id
}
const itemId=name=>ids.get(name)
export const goldenRemover=itemId('金制装备拆卸器')
export const isRemover=id=>id===goldenRemover||id===itemId('装备拆卸器')
// Old saves did not receive a permanent remover at the start of the match.
export function ensureRemover(p){
  if(!p.items.includes(goldenRemover))p.items.push(goldenRemover)
  syncInventory(p)
}
export function syncInventory(p){
  if(p.augments?.includes(289)){
    const rage=itemId('鬼索的狂暴之刃')
    const convert=arr=>{
      for(let i=0;i<arr.length;i++)if(ITEMS[arr[i]].category==='普通成装')arr[i]=rage
    }
    convert(p.items)
    for (const u of [...p.board,...(p.bench||[])])if(u)convert(u.items)
  }
  if(p.items.includes(goldenRemover)){
    const plain=itemId('装备拆卸器'),changed=itemId('装备重铸器')
    p.items=p.items.map(i=>i===plain?changed:i)
  }
}
export const isComponent=id=>Number.isInteger(id)&&ITEMS[id]?.category==='基础装备'
export const gearCapacity=p=>[...(p.items||[]), ...[...p.board,...(p.bench||[])].flatMap(u=>u?.items||[])]
  .filter(i=>ITEMS[i]?.category==='冠冕').length

// Both the bag and auto-fusion on a champion must use the exact same table.
export function fuse(a,b){
  if (!isComponent(a)||!isComponent(b)) return -1
  return formulas[a][b]??-1
}

export function canWear(u,id){
  const item=ITEMS[id]
  if(!u||!Number.isInteger(id)||!item||item.consumable||item.category==='历史道具')return false
  if(item.unique&&u.items.includes(id))return false
  return u.items.reduce((n,i)=>n+(ITEMS[i]?.slots||1),item.slots||1)<=3
}

function reforge(p,u,pick,recycle){
  const loot=u.items.map(i=>{
    const item=ITEMS[i]
    if (i===44||i===45) return i===44?45:44
    const category=recycle&&item.category==='普通成装'?'神器':item.category
    const candidates=ITEMS.filter(j=>j.category===category&&j.id!==i&&(category!=='基础装备'||j.id<8)&&
      (!item.blackMarket || item.tier===j.tier))
    return candidates.length ? pick(candidates).id : i
  })
  p.items.push(...loot)
  u.items.length=0
}

// A preview must never spend an item, reserve a copy or advance the match RNG.
// The copy hook checks space again when it actually recruits the new unit.
export function canUseConsumable(p,u,id,canCopy){
  const item=ITEMS[id]
  if(!item?.consumable||!u||!HEROES[u.id])return false
  const {cost,traits}=HEROES[u.id]
  switch(item.name){
    case '金制装备拆卸器':
    case '装备拆卸器':
    case '装备重铸器':
    case '装备重铸器（变废为宝）':return u.items.length>0
    case '杰作升级':return u.items.some(i=>ITEMS[i].radiant!=null)
    case '完美微光':return traits.includes(6)&&p.hp<(p.maxHp??100)
    case '彩色点心':return u.mutation===57&&p.hp>3
    case '次级微光复制器':
    case '微光复制器':
    case '次级英雄复制器':
    case '微型英雄复制器':
    case '英雄复制器':
      if(item.name.includes('微光')&&!traits.includes(6))return false
      if(item.name.startsWith('次级')&&cost>3)return false
      if(item.name.startsWith('微型')&&cost>1)return false
      return !canCopy||canCopy(p,u.id)
    case '灌铅骰子':return !p.closed
    case '训练假人':return true
    default:return false
  }
}

// The selected bag item is consumed here only after the action succeeds.
export function useConsumable(g,p,u,bagIndex,hooks){
  const id=p.items[bagIndex]
  if(!canUseConsumable(p,u,id,hooks?.canCopy))return false
  const item=ITEMS[id]
  let retain=false
  switch(item.name){
    case '金制装备拆卸器':
    case '装备拆卸器':
      p.items.push(...u.items.splice(0))
      retain=item.name==='金制装备拆卸器'
      break
    case '装备重铸器':
    case '装备重铸器（变废为宝）':
      retain=item.name!=='装备重铸器'&&u.items.some(i=>ITEMS[i].category==='普通成装')
      reforge(p,u,hooks.pick,retain)
      break
    case '杰作升级': {
      const eligible=u.items.filter(i=>ITEMS[i].radiant!=null)
      if(eligible.length===1) {
        u.items.splice(u.items.indexOf(eligible[0]),1)
        p.items.push(ITEMS[eligible[0]].radiant)
      } else {
        p.season.offers.push({title:'杰作升级',kind:'masterwork',uid:u.uid,options:eligible.map(id=>{
          const src=ITEMS[id], dst=ITEMS[src.radiant]
          return {id,cost:0,name:src.name+' → '+dst.name,desc:dst.desc}
        })})
      }
      break
    }
    case '完美微光':
      p.hp=Math.min(p.maxHp??100,p.hp+6)
      break
    case '彩色点心':
      u.snacks=(u.snacks||0)+1
      useSnack(p,u)
      break
    case '次级微光复制器':
    case '微光复制器':
    case '次级英雄复制器':
    case '微型英雄复制器':
    case '英雄复制器':
      if(!hooks.copy(u.id))return false
      break
    case '灌铅骰子':
      if(hooks.dice(u.id)===false)return false
      break
    case '训练假人':
      if(hooks.dummy([])===false)return false
      break
    default:return false
  }
  if(!retain)p.items.splice(bagIndex,1)
  syncInventory(p)
  return true
}
