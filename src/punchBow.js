// Bow timing: a flourish of the presenting hand, a dip, a hold and a return.
// Joint motion is independent of page position: the feet never follow the head.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function bowJoints(progress){
 const t=Math.max(0,Math.min(1,progress));
 const dip=smooth((t-.16)/.30)*(1-smooth((t-.72)/.28));
 const flourish=smooth(t/.22)*(1-smooth((t-.68)/.32));
 return {waist:dip*28,head:dip*12,arm:flourish,blend:smooth(t/.12)*(1-smooth((t-.88)/.12))};
}
