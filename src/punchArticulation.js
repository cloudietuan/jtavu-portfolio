// Head tilt and tail swing that routines and the resident ask for. The engine keeps
// these small (head about 12, tail about 18); punchPoses.js scales them onto
// Punch's jointed head and his short tail.
export const LIMITS=Object.freeze({head:12,tail:18});

const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:0));
export const clampJoints=({head=0,tail=0}={})=>({head:clamp(head,-LIMITS.head,LIMITS.head),tail:clamp(tail,-LIMITS.tail,LIMITS.tail)});

/** A swing that eases in and out of each side. */
export function tailWag(ms,{speed=1,amplitude=10}={}){
 return clamp(Math.sin(ms/1000*Math.PI*2*2.2*speed)*amplitude,-LIMITS.tail,LIMITS.tail);
}
