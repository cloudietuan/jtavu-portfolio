import {clampPoint,isClear} from './snoopySafety.js';
import {clearTravel} from './snoopyWorld.js';
import {volumeScale,anticipation} from './snoopyCartoon.js';

const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const ease=t=>t*t*(3-2*t);
export function planCharacterMove(kind,start,width,height,size,obstacles){
 const plan={kind,start:{...start},end:{...start},height:0};
 if(kind==='hop'){
  plan.height=[48,32,18,8].find(h=>Array.from({length:17},(_,i)=>({x:start.x,y:start.y-h*i/16})).every(p=>p.y>=size+50&&isClear(p,obstacles,size)))||0;
 }
 if(kind==='dash'){
  for(const d of [128,-128,80,-80,40,-40]){
   const end={x:start.x+d,y:start.y},bounds=clampPoint(end,width,height,size);
   if(bounds.x===end.x&&bounds.y===end.y&&clearTravel(start,end,obstacles,size)){plan.end=end;break;}
  }
 }
 return plan;
}
export function sampleCharacterMove(plan,beat,elapsed,facing=1){
 const {kind,start,end}=plan,t=beat.progress;
 let point={...start},transform=beat.transform,spriteAction,frame=2,walking=false,direction=facing;
 if(kind==='hop'){
  point.y-=Math.sin(t*Math.PI)*plan.height;
  if(beat.phase==='prepare'||beat.phase==='recover')spriteAction='portal';
  else{
   // Stretch follows vertical speed: tall at take-off and touch-down, round at the apex.
   const [sx,sy]=volumeScale(plan.height?Math.abs(Math.cos(t*Math.PI))*.07:.02);
   frame=t<.5?3:5;transform=`rotate(${(Math.sin(t*Math.PI*2)*5).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
  }
 }
 if(kind==='dash'&&beat.phase==='act'){
  const outbound=t<.5,lap=outbound?t*2:(1-t)*2;
  point=mix(start,end,ease(lap));walking=true;frame=Math.floor(elapsed/68)%8;
  direction=(end.x>=start.x?1:-1)*(outbound?1:-1);
  const lean=Math.sin(t*Math.PI)*9*direction;
  const [sx,sy]=volumeScale(-.02-.03*Math.sin(t*Math.PI));
  transform=`rotate(${lean.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
 }
 if(kind==='dash'&&beat.phase==='prepare'&&end.x!==start.x){
  // Anticipation: he rocks back away from the runway before the zoomies.
  const a=anticipation(Math.sin(beat.phaseProgress*Math.PI/2),{depth:.08,lean:6,direction:Math.sign(end.x-start.x)});
  const [sx,sy]=volumeScale(a.q);
  transform=`rotate(${a.lean.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
 }
 if(kind==='bow')transform='none';

 return {point,transform,spriteAction,frame,walking,facing:direction};
}
