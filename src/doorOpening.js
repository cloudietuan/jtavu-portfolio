// The opening: "The Door at Sunset". The visitor slides the Sunset Nails
// storefront door open; Punch, who was sitting outside with his plush, tucks it
// under his arm, walks in and hops up onto the counter, where the live
// companion takes over. Pure, like introSwing.js: a plan is a function of time
// that says where the door is, where Punch is, which drawing he is in, how he
// is squashed, and what (one thing) he says. DoorOpening.jsx plays it.

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,k)=>a+(b-a)*k;
const easeOut=k=>1-Math.pow(1-clamp(k,0,1),3);
const easeInOut=k=>{k=clamp(k,0,1);return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;};
const bump=k=>Math.sin(clamp(k,0,1)*Math.PI);

export const DOOR_VARIANTS=Object.freeze(['stroll','peek','dash']);
/** Any entrance except the one played last time. */
export function chooseDoorVariant(last,random=Math.random){
 const pool=DOOR_VARIANTS.filter(v=>v!==last);
 return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
}

// The drag. The door follows the hand almost one to one at first and resists
// more the further it is pulled: the blind's 140*(1-exp(-d/140)), on x, scaled
// to the screen so a phone and a desktop feel the same.
export const COMMIT_SHARE=.35;   // pointer travel, as a share of the width, that opens the door
export const FLICK_SPEED=.7;     // px per ms: a fast flick opens it from any distance past FLICK_MIN
export const FLICK_MIN=24;
export const resistRange=width=>width*.9;
export function doorGap(dx,width){
 if(!(dx>0))return 0;
 const r=resistRange(width);
 return r*(1-Math.exp(-dx/r));
}
export function shouldCommit({dx=0,vx=0,width}){
 return dx>=width*COMMIT_SHARE||(vx>=FLICK_SPEED&&dx>=FLICK_MIN);
}

/** Where the storefront's fixed parts are. Shared by the plan and the CSS. */
export function doorGeometry({width,height,size,start,ledge}){
 const jamb=Math.round(clamp(width*.08,26,120));           // the wall the door closes against
 const sill=Math.round(clamp(height*.09,44,96));           // the pavement strip under the door
 const sliver=Math.round(clamp(width*.045,18,64));         // how much of the open door stays in view
 const ground=height-sill;
 const from=start&&Number.isFinite(start.x)&&Number.isFinite(start.y)?{x:start.x,y:start.y}:{x:width*.36,y:ground};
 const fallback={x:width*.72,y:height*.74};
 const to=ledge&&Number.isFinite(ledge.x)&&Number.isFinite(ledge.y)?{x:clamp(ledge.x,size*.6,width-size*.6),y:clamp(ledge.y,size*1.05,ground-size*.25)}:fallback;
 return {width,height,size,jamb,sill,sliver,ground,from,to,travel:width-jamb-sliver};
}

/** Before the door is let go: he sits, notices the light, and gets up as it widens. */
export function waitingPose(gap,width){
 const k=gap/width;
 if(k<.012)return {pose:'sit-hug',facing:1};
 if(k<.1)return {pose:'look-back',facing:1};
 if(k<.22)return {pose:'rise',facing:-1};
 return {pose:'look-up',facing:-1};
}

// The carry drawings hold the plush under one arm, so they stand in for
// "walking with the plush tucked". One drawing per fifth of a body width.
const CARRY=['carry-1','carry-2'],WALK=['walk-1','walk-2','walk-3','walk-4'],CRAWL=['crawl-1','crawl-2'];
export const STRIDE={carry:.2,walk:.19,crawl:.22};
const stepOf=(list,share,g,dist)=>list[Math.floor(Math.abs(dist)/(g.size*share))%list.length];
const bob=(share,g,dist)=>g.size*.03*Math.abs(Math.sin(Math.abs(dist)/(g.size*share)*Math.PI));

const still=(g,x,y,pose,o={})=>({x,y,rot:0,pose,facing:1,squash:[1,1],say:null,dust:0,...o});

// How each entrance is cut. Times in ms. Every one ends the same way: crouch,
// an arc up onto the counter, a soft landing, one line, and a held pose.
const CUTS={
 // Unhurried: looks, gets up, tucks the plush, walks over.
 stroll:{notice:380,tuck:340,travel:1250,crouch:210,leap:520,land:260,greet:740,gait:'carry',peak:.8,line:'Come in.',last:'plush-show'},
 // Careful: creeps toward the light on all fours, peeks, then commits.
 peek:{notice:260,creep:720,look:420,tuck:240,travel:900,crouch:210,leap:520,land:260,greet:660,gait:'carry',peak:.72,line:'It’s open!',last:'point'},
 // Startled into a run and a long flat jump with a little skid.
 dash:{notice:200,hop:300,tuck:160,travel:820,crouch:170,leap:600,land:300,greet:760,gait:'walk',peak:1,line:'Made it.',last:'plush-wave',skid:.22},
};

function build(name,g){
 const c=CUTS[name],dir=Math.sign(g.to.x-g.from.x)||1;
 // He leaves the ground a little short of the counter spot so the jump has an arc.
 const run=Math.min(g.size*1.1,Math.abs(g.to.x-g.from.x)*.45);
 const takeoff={x:g.to.x-dir*run,y:g.ground};
 const creepTo=name==='peek'?lerp(g.from.x,takeoff.x,.28):g.from.x;
 const marks=[];let at=0;
 for(const k of ['notice','hop','creep','look','tuck','travel','crouch','leap','land','greet'])if(c[k]){marks.push([k,at,c[k]]);at+=c[k];}
 const hold=140;// the last drawing is held still before the live Punch takes over
 const duration=at+hold;
 const list=c.gait==='walk'?WALK:CARRY,share=STRIDE[c.gait];
 const skid=(c.skid||0)*g.size;

 function punch(t){
  let seg=marks[marks.length-1];
  for(const m of marks)if(t<m[1]+m[2]){seg=m;break;}
  const [kind,start,len]=seg,k=clamp((t-start)/len,0,1);
  const F=g.from,T=g.to;
  switch(kind){
   // Anticipation: he leans away from the light before he moves toward it.
   case 'notice':return still(g,F.x,F.y,k<.45?'look-back':'look-up',{facing:dir,rot:-dir*5*bump(k),squash:[1+.03*bump(k),1-.04*bump(k)]});
   case 'hop':{const h=g.size*.16*4*k*(1-k);return still(g,F.x,F.y-h,'leap-air',{facing:dir,squash:[1-.05*bump(k),1+.07*bump(k)],rot:-dir*6*(1-k)});}
   case 'creep':{const x=lerp(F.x,creepTo,easeInOut(k)),d=x-F.x;return still(g,x,F.y,stepOf(CRAWL,STRIDE.crawl,g,d),{facing:dir});}
   case 'look':return still(g,creepTo,F.y,k<.75?'crouch-peek':'rise',{facing:dir,rot:dir*3*bump(k)});
   // Tucking the plush: a small squash down and back up, on the spot.
   case 'tuck':return still(g,creepTo,F.y,k<.5?'rise':'carry-1',{facing:dir,squash:[1+.07*bump(k),1-.09*bump(k)]});
   // Slow in, slow out; the drawing changes with distance so his feet keep pace.
   case 'travel':{const x=lerp(creepTo,takeoff.x,easeInOut(k)),d=x-creepTo;return still(g,x,F.y-bob(share,g,d),stepOf(list,share,g,d),{facing:dir,rot:dir*(c.gait==='walk'?7:3)*bump(k)});}
   case 'crouch':{const s=Math.sin(k*Math.PI/2);return still(g,takeoff.x,takeoff.y,'leap-crouch',{facing:dir,squash:[1+.11*s,1-.15*s]});}
   // One arc up onto the counter: stretched on the way up, level at the top.
   case 'leap':{
    const x=lerp(takeoff.x,T.x-dir*skid,k),rise=Math.max(0,takeoff.y-T.y),peak=g.size*c.peak;
    const y=lerp(takeoff.y,T.y,k)-(peak+rise*.12)*4*k*(1-k);
    const s=bump(k);
    return still(g,x,y,'leap-air',{facing:dir,rot:dir*lerp(-12,10,k),squash:[1-.06*s,1+.08*s]});
   }
   case 'land':{
    // Follow-through: the body keeps going a moment after the feet stop.
    const x=T.x-dir*skid*(1-easeOut(k)),s=Math.exp(-k*3.4)*Math.cos(k*Math.PI*1.5);
    return still(g,x,T.y,k<.55?'land':'rise',{facing:dir,squash:[1+.13*s,1-.16*s],rot:dir*4*s,dust:k<.3?2:0});
   }
   default:{
    const settle=Math.exp(-k*5)*Math.sin(k*Math.PI*3);
    return still(g,T.x,T.y,k<.16?'stand':c.last,{facing:dir,rot:dir*3*settle,squash:[1-.02*settle,1+.03*settle],say:k>.12&&k<.9?c.line:null});
   }
  }
 }
 const leap=marks.find(m=>m[0]==='leap'),walk=marks.find(m=>m[0]==='travel');
 return {duration,punch,dir,takeoff,landAt:leap[1]+leap[2],walkAt:walk[1],leapAt:leap[1]};
}

/**
 * The whole release, about four seconds.
 * view: {width,height,size,start:{x,y} feet now,ledge:{x,y} feet on the counter}
 * gap0: how far the door is open when it is let go.
 */
export function planDoor(name,view,gap0=0){
 const g=doorGeometry(view),n=CUTS[name]?name:'stroll',b=build(n,g);
 const from=clamp(gap0,0,g.travel);
 // The door runs to its stop, overshoots a few pixels and settles.
 const slide=clamp(520+(g.travel-from)/g.travel*260,520,780),settle=320;
 const door=t=>{
  if(t<slide)return lerp(from,g.travel,easeOut(t/slide));
  const k=clamp((t-slide)/settle,0,1);
  return g.travel-7*Math.exp(-k*4)*Math.sin(k*Math.PI*2);
 };
 // The storefront (wall, sill, the parked door) fades while he walks in, so
 // by the jump the room is all there is.
 const fadeFrom=Math.max(slide,b.walkAt),fadeTo=b.leapAt;
 const sample=time=>{
  const t=clamp(time,0,b.duration),p=b.punch(t);
  return {...p,gap:door(t),front:1-easeInOut((t-fadeFrom)/Math.max(1,fadeTo-fadeFrom)),done:time>=b.duration};
 };
 // He is standing still on the counter at the end, so the live companion
 // starts from rest exactly where he is.
 return {name:n,duration:b.duration,doorSettledAt:slide+settle,landAt:b.landAt,sample,geometry:g,handoff:{x:g.to.x,y:g.to.y,vx:0,vy:0}};
}

/** Letting go early: a damped spring back to the jamb. Returns the next {gap,v}. */
export function springBack({gap,v},dt){
 const k=150,c=19,a=-k*gap-c*v;
 let nv=v+a*dt,ng=gap+nv*dt;
 // It meets the jamb and stops with a very small rebound.
 if(ng<0){ng=0;nv=Math.abs(nv)>120?-nv*.18:0;}
 return {gap:ng,v:nv,rest:ng<.4&&Math.abs(nv)<6};
}

/** The 4 to 6 slices the room is drawn in; each trails the door by a few pixels. */
export const SLICES=5;
export function sliceLag(i,velocity){
 // velocity in px per ms. Slices further from the jamb trail more; never more than 9px.
 return clamp(-velocity*(3+i*2.2),-9,9);
}
