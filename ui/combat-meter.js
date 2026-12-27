import { portrait, icon } from './art.js'
import { actorId } from './appearance.js'

const metrics = [
  ['damage','已造成伤害','M4 17 17 3l5-1-1 5L7 20zM2 12l10 10 1-3-8-8zm1 6-2 3 2 2 3-2z'],
  ['taken','已承受伤害','M3 3q4 3 9-2 5 5 9 2v8q0 6-9 11-9-5-9-11z'],
  ['healing','已提供治疗','M9 3h6v6h6v6h-6v6H9v-6H3V9h6z']
]

// Frame units may include zero-HP placeholders for summons from later frames.
// Only count events already reached by the replay, including on skip or rewind.
export function meterTimeline(frames) {
  const rows=new Map()
  function participant(u){
    if(!u || u.side)return
    if(!rows.has(u.key)) rows.set(u.key,{
      unit:u, damage:[0,0,0], taken:[0,0,0], healing:[0]
    })
    return rows.get(u.key)
  }
  let next=0
  return t=>{
    if(next && frames[next-1].t>t){ rows.clear(); next=0 }
    while(next<frames.length && frames[next].t<=t){
      const {units,events}=frames[next++]
      for(const u of units)if(u.hp>0)participant(u)
      // A summon can also take lethal damage in its very first frame.
      for(const e of events){
        if(e.type==='hit'){
          const part=e.magic==='true'?2:e.magic?1:0
          const source=participant(units[e.from]), target=participant(units[e.to])
          if(source)source.damage[part]+=e.amount
          if(target)target.taken[part]+=e.amount
        }else if(e.type==='heal'){
          const source=participant(units[e.from])
          if(source)source.healing[0]+=e.amount
        }
      }
    }
    return rows
  }
}

export function mountMeter(arena,battle) {
  const previous=arena.querySelector('.combat-meter')
  previous?.remove()
  const panel=document.createElement('aside')
  panel.className='combat-meter'
  panel.setAttribute('aria-label','我方战斗统计')
  panel.innerHTML=`<button class="cm-toggle" aria-label="战斗统计" aria-expanded="false">${icon('list')}</button>
    <strong class="cm-title"></strong><div class="cm-list"></div>
    <div class="cm-tabs">${metrics.map(([key,title,path])=>`<button data-metric="${key}" aria-label="${title}" title="${title}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg></button>`).join('')}</div>`
  arena.append(panel)
  const list=panel.querySelector('.cm-list'), toggle=panel.querySelector('.cm-toggle')
  const timeline=meterTimeline(battle.frames)
  let rows, metric
  const nodes=new Map()
  function paint(){
    const scores=Array.from(rows.values(),row=>({
      unit:row.unit, parts:row[metric], total:row[metric].reduce((sum,n)=>sum+n,0)
    })).sort((a,b)=>b.total-a.total)
    const max=scores[0]?.total||1
    for(const [key,node] of nodes)if(!rows.has(key)){node.remove();nodes.delete(key)}
    scores.forEach(({unit,parts,total},i)=>{
      let node=nodes.get(unit.key)
      if(!node){
        node=document.createElement('div')
        node.className='cm-row'
        node.innerHTML=`<div class="cm-face">${portrait(actorId(unit))}<small>${'★'.repeat(unit.star||1)}</small></div>
          <b></b><div class="cm-bar"><i></i><i></i><i></i></div>`
        nodes.set(unit.key,node)
      }
      if(list.children[i]!==node)list.insertBefore(node,list.children[i]||null)
      node.querySelector('b').textContent=Math.round(total)
      const labels=metric==='healing'?['治疗']:['物理','魔法','真实']
      node.title=[unit.name,...parts.map((n,j)=>labels[j]+' '+Math.round(n))].filter(Boolean).join(' · ')
      node.querySelectorAll('i').forEach((bar,j)=>bar.style.width=(parts[j]||0)*100/max+'%')
    })
  }
  function select(key){
    metric=key
    panel.dataset.metric=key
    panel.querySelector('.cm-title').textContent=metrics.find(m=>m[0]===key)[1]
    for(const button of panel.querySelectorAll('button[data-metric]'))
      button.setAttribute('aria-pressed',String(button.dataset.metric===key))
    paint()
  }
  for(const type of ['pointerdown','keydown','contextmenu'])panel.addEventListener(type,e=>e.stopPropagation())
  panel.addEventListener('click',e=>{
    e.stopPropagation()
    const button=e.target.closest('button')
    if(button===toggle){
      const open=panel.classList.toggle('cm-open')
      toggle.setAttribute('aria-expanded',String(open))
      toggle.innerHTML=icon(open?'close':'list')
    }else if(button)select(button.dataset.metric)
  })
  rows=timeline(0)
  select(previous?.dataset.metric||'damage')
  if(previous?.classList.contains('cm-open'))toggle.click()
  return t=>{rows=timeline(t);paint()}
}
