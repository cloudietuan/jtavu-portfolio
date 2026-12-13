// Cartoon motion layer: squash and stretch, anticipation, follow-through and
// overshoot, lean and secondary motion, all done procedurally on top of the
// existing sprite poses. Pure: no DOM, no timers, no Math.random unless passed.
// Every step takes dt in seconds so the result does not depend on frame rate.

const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:0));
const finite=n=>Number.isFinite(n)?n:0;

/** Easing curves. None of the cartoon layer uses a linear tween. */
export const ease=Object.freeze({
 inOutCubic:t=>{t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;},
 outCubic:t=>1-Math.pow(1-clamp(t,0,1),3),
 inCubic:t=>Math.pow(clamp(t,0,1),3),
 // Overshoots slightly past 1 before settling: a cartoon "snap" into place.
 outBack:(t,s=1.70158)=>{t=clamp(t,0,1)-1;return 1+(s+1)*t*t*t+s*t*t;},
});

// Springs are tuned as (stiffness, damping) for a unit mass. Damping ratio
// below 1 gives overshoot; the squash spring wobbles a little, the lean settles.
export const SPRINGS=Object.freeze({
 squash:Object.freeze({stiffness:620,damping:17}),
 lean:Object.freeze({stiffness:210,damping:13}),
 head:Object.freeze({stiffness:170,damping:15}),
 tail:Object.freeze({stiffness:260,damping:9}),
});
export const dampingRatio=({stiffness,damping})=>damping/(2*Math.sqrt(stiffness));

// Fixed-size sub-steps (semi-implicit Euler) keep a 30fps and a 144fps frame
// loop on the same curve. Long pauses (a backgrounded tab) are capped.
export const SPRING_SUBSTEP=1/240,MAX_DT=.1;
export function springStep(state,target,dt,{stiffness,damping}){
 let x=finite(state?.x),v=finite(state?.v);
 const time=clamp(dt,0,MAX_DT),goal=finite(target);
 if(!time)return {x,v};
 const n=Math.max(1,Math.ceil(time/SPRING_SUBSTEP-1e-9)),h=time/n;
 for(let i=0;i<n;i++){v+=(-stiffness*(x-goal)-damping*v)*h;x+=v*h;}
 return {x,v};
}
export const atRest=(s,target=0,eps=.002)=>Math.abs(finite(s?.x)-target)<eps&&Math.abs(finite(s?.v))<eps*10;

/**
 * Volume-preserving squash and stretch. q is a log scale: q>0 stretches tall
 * and thin, q<0 squashes short and wide, and scaleX*scaleY is always 1.
 */
export function volumeScale(q){const k=clamp(q,-.5,.5);return [Math.exp(-k),Math.exp(k)];}

// Moving fast stretches him along the motion. The sprite is never rotated to
// align a stretch axis, so vertical speed stretches tall and fast horizontal
// travel reads as a slightly long, low body.
export const STRETCH=Object.freeze({gain:1/5200,max:.11});
export function stretchFromVelocity(vx,vy,{gain=STRETCH.gain,max=STRETCH.max}={}){
 return clamp((Math.abs(finite(vy))-Math.abs(finite(vx))*.35)*gain,-max*.5,max);
}

/** Landing speed (px/s) to an instant squash velocity on the q spring. */
export function landingImpulse(impactSpeed,{max=9}={}){
 return -clamp(Math.abs(finite(impactSpeed))/160,0,max);
}

/** Lean into the direction of travel, in screen degrees (positive leans right). */
export function leanFromVelocity(vx,{gain=1/42,max=7}={}){return clamp(finite(vx)*gain,-max,max);}

/**
 * Anticipation: before a jump or a dash he gathers himself. Returns the
 * squash (q, negative) and a lean back away from where he is going.
 */
export function anticipation(progress,{depth=.13,lean=5,direction=1}={}){
 const k=ease.outCubic(progress);
 return {q:-depth*k,lean:-Math.sign(direction||1)*lean*k};
}

/** Fresh layer state: everything at rest. */
export function createCartoon(){
 return {q:{x:0,v:0},lean:{x:0,v:0},head:{x:0,v:0},tail:{x:0,v:0}};
}

/**
 * One frame of the cartoon layer. input: {q, lean, head, tail} targets plus
 * optional impulses {kick:{q,lean,head,tail}} added to spring velocity, and
 * {snap:true} to jump straight to rest (menu, pause, sleep, reduced motion).
 */
export function cartoonStep(state,input={},dt=0){
 if(input.snap)return createCartoon();
 const s=state||createCartoon(),kick=input.kick||{},out={};
 for(const key of ['q','lean','head','tail']){
  const spring=key==='q'?SPRINGS.squash:SPRINGS[key];
  out[key]=springStep({x:s[key].x,v:s[key].v+finite(kick[key])},input[key],dt,spring);
 }
 return out;
}

/** Transform string for the cartoon wrapper, or '' at rest or reduced motion. */
export function cartoonTransform(state,{reduced=false}={}){
 if(reduced||!state)return '';
 const q=clamp(state.q.x,-.35,.35),lean=clamp(state.lean.x,-14,14);
 if(Math.abs(q)<.002&&Math.abs(lean)<.05)return '';
 const [sx,sy]=volumeScale(q);
 return `rotate(${lean.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
}

/** Joint angles snap to whole steps so the sprite pose cache stays small. */
export const quantize=(n,step=1)=>{const v=Math.round(finite(n)/step)*step;return v===0?0:v;};

// Idle variety. Little beats between the agent's routines: an ear flick (a
// quick head twitch, the ear moves with the head cut), a tail flick, a glance
// to one side, and now and then a yawn. Timing is random but bounded.
export const IDLE_GAP=Object.freeze({min:2600,max:7200});
export const IDLE_BEATS=Object.freeze({earFlick:320,tailFlick:520,glance:1300,yawn:0});
export function planIdleBeat(random=Math.random,{calm=false,energy=1}={}){
 const r=clamp(random(),0,1),gap=IDLE_GAP.min+(IDLE_GAP.max-IDLE_GAP.min)*clamp(random(),0,1);
 // Tired dogs yawn more; a quiet host flicks less and glances more.
 const yawn=energy<.4?.16:.06;
 const kind=r<yawn?'yawn':r<yawn+(calm?.22:.3)?'earFlick':r<yawn+(calm?.42:.58)?'tailFlick':'glance';
 const side=random()<.5?-1:1;
 return {kind,delay:Math.round(gap*(calm?1.35:1)),side};
}

/** Head and tail offsets (degrees) for an idle beat `elapsed` ms after it starts. */
export function idleBeatOffsets(beat,elapsed){
 const none={head:0,tail:0,done:true};
 if(!beat)return none;
 const ms=IDLE_BEATS[beat.kind],t=finite(elapsed);
 if(!ms||t>=ms||t<0)return none;
 const k=t/ms,side=beat.side||1;
 if(beat.kind==='earFlick'){
  // Two quick twitches, the second smaller.
  return {head:side*3*Math.sin(k*Math.PI*2)*(1-k*.6),tail:0,done:false};
 }
 if(beat.kind==='tailFlick'){
  return {head:0,tail:side*14*Math.sin(k*Math.PI*3)*(1-ease.outCubic(k)),done:false};
 }
 // Glance: eases out, holds, eases back.
 const out=ease.inOutCubic(k/.25),back=ease.inOutCubic((k-.75)/.25);
 return {head:side*7*(k<.75?out:1-back),tail:0,done:false};
}
