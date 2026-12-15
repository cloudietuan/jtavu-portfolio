// Monkey locomotion: leaping, hanging, swinging hand over hand (brachiation)
// and climbing. Pure physics and planning; the companion feeds in page
// geometry and draws the result. Distances are in CSS pixels, time in
// seconds unless named ms. Everything scales with his box `size` so a phone
// Punch moves like the same animal as a desktop Punch.

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
/** Gravity: about 20 body sizes per second squared (a ~50cm monkey under 1 g). */
export const gravityFor=size=>20*size;

// ---------------------------------------------------------------- leaping
/**
 * A real ballistic leap between two points. Flight time grows with distance;
 * the take-off velocity is solved so he lands exactly on `to`. Anticipation
 * (crouch) is longer for bigger leaps; the landing settle is longer the
 * harder he comes down.
 */
export function planLeap(from,to,size,{skill=.5}={}){
 const g=gravityFor(size),dx=to.x-from.x,dy=to.y-from.y,dist=Math.hypot(dx,dy);
 // A leap always rises at least a little above the higher end.
 let T=clamp(.34+dist/(size*10),.34,.95);
 const minApex=size*(.22+.18*clamp(dist/(size*4),0,1));
 for(let i=0;i<20;i++){
  const vy=(dy-g*T*T/2)/T,apexY=vy<0?from.y-vy*vy/(2*g):from.y;
  if(Math.min(from.y,to.y)-apexY>=minApex)break;
  T+=.03;
 }
 const vx=dx/T,vy=(dy-g*T*T/2)/T,landVy=vy+g*T;
 const hard=clamp(landVy/(size*14),0,1);
 return {from:{...from},to:{...to},g,T,vx,vy,
  crouchMs:Math.round(170+110*clamp(dist/(size*4),0,1)-40*skill),
  landMs:Math.round(130+230*hard),hard,facing:dx<0?-1:1};
}
export function leapPoint(plan,t){
 const s=clamp(t,0,plan.T);
 if(s>=plan.T)return {...plan.to};
 return {x:plan.from.x+plan.vx*s,y:plan.from.y+plan.vy*s+plan.g*s*s/2};
}
/** Which drawing a leap shows, by phase and vertical speed. */
export function leapFrame(phase,{vy=0,size=100,t=0}={}){
 if(phase==='crouch')return 'leap-crouch';
 if(phase==='land')return 'land';
 // Rising and falling both use the stretched flight drawing; just before
 // touch-down he tucks for the landing.
 return vy>size*9&&t>.6?'leap-crouch':'leap-air';
}

// ---------------------------------------------------------------- swinging
/**
 * One step of a damped pendulum. theta is the angle from straight down
 * (positive = body ahead of the hands in +x), omega its rate. `pump` is the
 * monkey's own effort: torque in the direction he is already swinging.
 */
export function pendulumStep(s,dt,{g,L,damping=.35,pump=0}){
 let {theta,omega}=s;
 const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;
 for(let i=0;i<n;i++){
  const drive=pump*(omega===0?0:Math.sign(omega))*Math.cos(theta);
  omega+=(-(g/L)*Math.sin(theta)-damping*omega+drive)*h;
  theta+=omega*h;
 }
 return {...s,theta,omega};
}
/** Arm length he swings on: hands to his centre of mass, a little over half his height. */
export const armLength=size=>size*.62;

/**
 * Brachiation along an edge, hand over hand. State: pivot x (the hand on the
 * edge), the pendulum, direction of travel, swings done, and how far he may go.
 * Skill (0..1, grows with practice) gives longer, smoother swings and more of
 * them in a row; a novice's first swings are short and a little hesitant.
 */
export function startBrachiation({pivotX,edgeY,dir,endX,size,skill=0}){
 const L=armLength(size);
 return {pivotX,edgeY,dir:dir<0?-1:1,endX,size,L,g:gravityFor(size),skill:clamp(skill,0,1),
  theta:-dir*(.28+.12*skill),omega:0,swings:0,regripAt:-1,maxSwings:1+Math.round(1+skill*4),time:0,phase:'windup',windup:0};
}
export function brachiationMetrics(st){
 const {pivotX,edgeY,theta,L}=st;
 return {hand:{x:pivotX,y:edgeY},body:{x:pivotX+L*Math.sin(theta),y:edgeY+L*Math.cos(theta)},
  velocity:{x:st.omega*L*Math.cos(theta),y:-st.omega*L*Math.sin(theta)}};
}
/**
 * Advance the brachiation. Returns the new state plus `event`: 'regrip' when a
 * new hand takes the edge, 'release' when he lets go into a leap, or null.
 */
export function brachiationStep(st,dt){
 let s={...st,time:st.time+dt};
 // Wind-up: he draws back once before the first swing (anticipation).
 if(s.phase==='windup'){
  s.windup+=dt;const k=clamp(s.windup/.32,0,1);
  s.theta=-s.dir*(.28+.12*s.skill)*(1+.5*Math.sin(k*Math.PI/2));
  if(k>=1){s.phase='swing';s.omega=0;}
  return {state:s,event:null};
 }
 const pump=(1.6+2.4*s.skill)*(s.size>0?1:0);
 const prevOmega=s.omega;
 s=pendulumStep(s,dt,{g:s.g,L:s.L,damping:.28,pump:s.dir*s.omega>0?pump:0});
 const forward=s.dir*s.theta>0,turned=s.dir*prevOmega>0&&s.dir*s.omega<=0;
 // Release: on his last forward swing, past the bottom and still rising fast.
 const nextHand=s.pivotX+2*s.L*Math.sin(s.theta);
 const lastSwing=s.swings>=s.maxSwings||s.dir*(nextHand-s.endX)>0;
 if(lastSwing&&forward&&s.dir*s.omega>0&&s.dir*s.theta>=.42)return {state:{...s,phase:'release'},event:'release'};
 if(turned&&forward){
  if(lastSwing){
   // Ran out of edge before the release angle: one more swing back and forth.
   return {state:{...s,maxSwings:s.swings},event:null};
  }
  // Peak of the forward swing: the free hand takes the edge ahead. The body
  // is now behind the new hand by the same angle and swings on.
  const peak=clamp(s.dir*s.theta,.3,.55+.4*s.skill);
  const reach=2*s.L*Math.sin(peak);
  return {state:{...s,pivotX:s.pivotX+s.dir*reach,theta:-s.dir*peak*(.92+.06*s.skill),omega:0,swings:s.swings+1,regripAt:s.time},event:'regrip'};
 }
 return {state:s,event:null};
}
/** Drawing and tilt for a swing: back, under, forward; both hands just after a regrip. */
export function swingFrame(st){
 const a=st.dir*st.theta;
 if(st.phase==='windup')return 'swing-back';
 if(st.regripAt>=0&&st.time-st.regripAt<.11)return 'hang-two';
 if(a<-.22)return 'swing-back';
 if(a>.22)return 'swing-fwd';
 return 'hang-one';
}
/** The drawings already lean; the sprite only rotates the rest of the angle. */
export function swingTilt(st){
 const deg=st.theta*180/Math.PI,frame=swingFrame(st);
 const drawn=frame==='swing-fwd'?18:frame==='swing-back'?-14:0;
 return clamp(deg-st.dir*drawn,-40,40);
}

// ---------------------------------------------------------------- hanging still
/** A small damped sway after he grabs an edge, so the hang has weight. */
export function hangSway(ms,{impact=1}={}){
 const t=ms/1000;
 return 9*impact*Math.exp(-t*2.2)*Math.sin(t*2*Math.PI*1.15);
}

// ---------------------------------------------------------------- climbing
/** Climb speed in px/s, and one drawing per CLIMB_STEP of a body height. */
export const CLIMB_STEP=.24;
export function climbSpeed(size,skill=0){return size*(.85+.6*clamp(skill,0,1));}
export function climbFrame(distance,size){return Math.floor(Math.max(0,distance)/(size*CLIMB_STEP))%2?'climb-2':'climb-1';}
/** Climbing up a side, a pull of the arms then a push of the legs: speed pulses with each reach. */
export function climbPulse(distance,size){
 const k=(Math.max(0,distance)/(size*CLIMB_STEP))%1;
 return .55+.9*Math.sin(k*Math.PI)**2;
}

// ---------------------------------------------------------------- planning
/**
 * Edges he can hang from: the undersides of real elements. Each edge is
 * {element,id,left,right,y,kind}. Only edges with room beneath for his body
 * and nothing small to cover count.
 */
export function hangableEdges(nodes,{width,height,size,top=0,controls=[]}){
 const reach=size*1.05;
 return nodes.flatMap(n=>{
  const b=n.rect;
  if(!(b.right-b.left>=size*.8))return [];
  if(b.bottom<top+2||b.bottom+reach>height-8)return [];
  const left=Math.max(b.left+size*.2,size*.5),right=Math.min(b.right-size*.2,width-size*.5);
  if(right-left<size*.4)return [];
  const blocked=controls.some(c=>c.left<right&&c.right>left&&c.top<b.bottom+reach&&c.bottom>b.bottom+4&&c.width*c.height<60000);
  if(blocked)return [];
  return [{element:n.element,id:n.id,kind:n.kind||'edge',left,right,y:b.bottom}];
 });
}
/** Sides he can climb: the left and right edges of tall-enough elements, with a top to stand on. */
export function climbableSides(nodes,{width,height,size,top=0}){
 const out=[];
 for(const n of nodes){
  const b=n.rect,h=b.bottom-b.top;
  if(h<size*1.1||b.right-b.left<size*.8)continue;
  if(b.top-size<top+4)continue;
  for(const side of [-1,1]){
   const x=side<0?b.left:b.right;
   if(x<size*.6||x>width-size*.6)continue;
   out.push({element:n.element,id:n.id,side,x,top:b.top,bottom:Math.min(b.bottom,height-4)});
  }
 }
 return out;
}
/**
 * Pick a monkey move from where he stands. Options are scored by distance
 * and by what he did last (never the same move twice in a row).
 */
export function chooseMonkeyMove({from,size,edges=[],sides=[],platforms=[],last='',random=Math.random,skills={}}){
 const options=[];
 for(const e of edges){
  const rise=from.y-e.y;
  // Reachable with a jump: the edge is above his head but not too far.
  if(rise<size*1.15||rise>size*2.7)continue;
  const gx=clamp(from.x,e.left,e.right),dx=Math.abs(gx-from.x);
  if(dx>size*2.4)continue;
  const room=e.right-e.left;
  options.push({type:room>size*1.6?'brachiate':'hang',edge:e,grabX:gx,score:1+dx/size*.3-room/size*.08});
 }
 for(const s of sides){
  // The side must reach down to about his level, and its top must be above him.
  const dx=Math.abs(s.x-from.x);
  if(dx>size*3||s.bottom<from.y-size*1.1||s.bottom>from.y+size*2.5)continue;
  if(from.y-s.top<size*.9)continue;
  options.push({type:'climb',side:s,score:1.2+dx/size*.3});
 }
 for(const p of platforms){
  const tx=clamp(from.x+(p.minX>from.x?1:-1)*size*.6,p.minX,p.maxX),dx=Math.abs(tx-from.x),dy=p.y-from.y;
  if(dx<size*.8||dx>size*4.2||dy<-size*2||dy>size*3)continue;
  options.push({type:'leap',platform:p,x:tx,score:1.4+dx/size*.25});
 }
 if(!options.length)return null;
 for(const o of options){if(o.type===last)o.score+=3;o.score+=random()*.8-(skills[o.type]||0)*.3;}
 options.sort((a,b)=>a.score-b.score);
 return options[0];
}
