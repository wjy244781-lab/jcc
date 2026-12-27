// Project logical hexes into the island's trapezoid. Each odd row starts half
// a tile further right. CSS and all canvas passes use this same projection.
export const rowScale=row=>.812+row*.02685
export function boardPoint(index,width=1,height=1){
  const row=Math.floor(index/7)
  const col=index%7+.5+.5*(row%2)
  return {x:(.5+(col/7.5-.5)*rowScale(row))*width,y:(row+.5)*height/8}
}
