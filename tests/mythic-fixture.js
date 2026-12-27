import {createMatch} from '../game/match.js'

export function encounter(id,owner=0){
  const g=createMatch(21339)
  Object.assign(g,{stage:'4-3',round:18,tier:4,turn:3,pve:false,opponent:1,
    pairs:[0,2,4,6].map(a=>({a,b:a+1})),enemy:g.players[1]})
  const unit=(id,star=1,items=[])=>({id,uid:g.uid++,star,items,mutation:null})
  for(const p of g.players){
    p.board.fill(null)
    p.bench.fill(null)
    p.season.offers=[]
    p.level=8
    p.augments=[]
    if(p.id===owner){
      p.board[3]=unit(id,3,id<60?[30,30,30]:[])
    }else{
      for(const [i,cell] of [0,3,6,15,21,24,27].entries())p.board[cell]=unit([11,8,1,22,23,14,19][i])
    }
  }
  return g
}
