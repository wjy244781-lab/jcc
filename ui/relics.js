import { group, ball, box, rod } from './mini.js'

// 锻炉的铜质基座、悬浮晶核和环架独立建模，随棋盘视角投影。
export function forge(r,p) {
  const brass='#f7be64', bronze='#9e553c', dark='#1d364c', arc='#48fffd'
  const spindle=(y,h,a,b,c)=>rod(r.body,c,[0,y,0],[0,y+h,0],a,b,8)
  spindle(-.89,.2,.54,.43,dark)
  spindle(-.7,.07,.46,.46,brass)
  spindle(-.64,.31,.4,.24,bronze)
  spindle(-.36,.09,.32,.32,brass)
  spindle(-.27,.22,.3,.52,dark)
  spindle(-.06,.09,.525,.525,brass)
  spindle(.035,.05,.44,.36,arc)
  for (let i=0;i<6;i++){
    const wing=group(r.body)
    wing.rotation.y=Math.PI*i/3
    box(wing,brass,0,-.54,.36,.055,.53,.065)
    box(wing,arc,0,-.56,.395,.03,.12,.025)
    rod(wing,bronze,[0,-.08,.43],[0,.24,.55],.1,.072)
    rod(wing,brass,[0,.24,.55],[0,.53,.46],.075,.024)
    ball(wing,arc,0,.235,.56,.056)
  }
  rod(r.head,arc,[0,-.68,0],[0,-.31,0],.02,.24,6)
  rod(r.head,'#b9ffff',[0,-.31,0],[0,.035,0],.24,.02,6)
  p.gem=arc
}
