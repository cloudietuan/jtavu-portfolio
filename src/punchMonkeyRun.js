// Runs Punch's monkey moves frame by frame on the companion's single
// requestAnimationFrame clock: leaps (anticipation, ballistic flight, landing
// settle), grabbing and hanging from the underside of an edge, swinging hand
// over hand along it, climbing up the side of a picture or card, swinging on a
// rope or in the tyre, and hammering something together. The companion owns
// his position and hands this runner a small API; the runner never touches
// React state, it writes the drawing and tilt to `live` and moves `pos`.
import {planLeap,leapPoint,leapFrame,startBrachiation,brachiationStep,brachiationMetrics,swingFrame,swingTilt,hangSway,climbFrame,climbSpeed,climbPulse,pendulumStep,armLength,gravityFor} from './punchMonkey.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const easeOut=t=>1-(1-t)*(1-t);

export function createMonkeyRunner(api){
 let m=null;
 const rope={el:null,theta:0,omega:0,L:0};// a rope or tyre left swinging after he lets go
 const rect=el=>el?.isConnected?el.getBoundingClientRect():null;
 const sound=name=>{try{window.__punchSound?.play(name);}catch{}};
 const perf=transform=>{const p=api.perf();if(p)p.style.transform=transform||'';};
 const draw=(art,facing,tilt=0)=>{api.live.current={art,facing,tilt};};
 function finish(){m=null;api.live.current=null;perf('');}
 function fall(vx=0,vy=0){
  // Let go: hand him to the companion's gravity, which lands him on whatever is below.
  const s=api.size();finish();api.launch(vx,vy);
  return s;
 }
 // ---- targets: where a leap ends, recomputed every frame so scrolling carries it ----
 function targetPoint(t){
  const s=api.size(),b=t.element?api.surfaceRect(t.element):null;
  if(t.type==='platform'){if(!b||!b.width)return null;const x=clamp(b.left+t.fx,b.left+s*.25,b.right-s*.25);return {x,y:b.slope?b.top+b.slope*(x-b.cx):b.top};}
  const r=rect(t.element);if(!r)return null;
  if(t.type==='grab')return {x:r.left+t.fx,y:r.bottom+s};
  if(t.type==='wall'){const wall=t.side<0?r.left:r.right,f=-t.side;return {x:wall-.3*s*f,y:Math.max(r.top+s*.9,r.bottom-t.climbed)};}
  if(t.type==='rope'){const knot=t.element.querySelector('.punch-rope-knot')?.getBoundingClientRect()||r;return {x:(knot.left+knot.right)/2,y:knot.bottom-4+s};}
  if(t.type==='tyre'){const ring=t.element.querySelector('.punch-tyre')?.getBoundingClientRect();if(!ring)return null;return {x:(ring.left+ring.right)/2,y:ring.bottom-ring.height*.18};}
  return null;
 }
 function leap(target,now,{skill=.5,from=null}={}){
  const s=api.size(),start=from||{...api.pos.current},to=targetPoint(target);
  if(!to)return false;
  const sy=scrollY,plan=planLeap({x:start.x,y:start.y+sy},{x:to.x,y:to.y+sy},s,{skill});
  m={kind:'leap',target,plan,start:now,phase:'crouch',facing:plan.facing,toPage:{x:to.x,y:to.y+sy}};
  api.leavePerch();
  return true;
 }
 // ---- per-kind steps ----
 const steps={
  leap(now,dt){
   const s=api.size(),p=m.plan,el=now-m.start;
   if(m.phase==='crouch'){
    // Anticipation: he sinks into the crouch, eases in, holds a beat.
    const k=clamp(el/p.crouchMs,0,1),q=Math.sin(Math.min(1,k*1.4)*Math.PI/2);
    api.pos.current={x:p.from.x,y:p.from.y-scrollY};
    draw(k<.25?'crouch-look':'leap-crouch',m.facing);perf(`scale(${1+.03*q},${1-.05*q})`);
    if(k>=1){m.phase='air';m.airAt=now;perf('');sound('leap');api.dust(p.from.x,p.from.y-scrollY,.35);}
    return true;
   }
   if(m.phase==='air'){
    const t=(now-m.airAt)/1000,to=targetPoint(m.target);
    if(!to){fall(p.vx,p.vy+p.g*t);return false;}
    const toPage={x:to.x,y:to.y+scrollY},k=clamp(t/p.T,0,1),pt=leapPoint(p,t);
    const x=pt.x+(toPage.x-p.to.x)*k,y=pt.y+(toPage.y-p.to.y)*k-scrollY;
    api.pos.current={x,y};
    const vy=p.vy+p.g*t,grab=['grab','rope','wall'].includes(m.target.type);
    draw(grab&&k>.72?(m.target.type==='wall'?'climb-1':'hang-two'):leapFrame('air',{vy,size:s,t:k}),m.facing,grab?0:clamp(-vy/s*.6,-12,12)*m.facing*-1);
    if(t>=p.T){
     api.pos.current={...to};
     const tg=m.target;
     if(tg.type==='platform'){m={kind:'land',start:now,facing:m.facing,hard:p.hard,ms:p.landMs,target:tg};api.perchOn(tg.element,to.x);sound('land');api.dust(to.x,to.y,.35+.65*p.hard);api.practise('leap');return true;}
     if(tg.type==='grab'){m={kind:'hang',edge:tg.element,fx:tg.fx,start:now,facing:m.facing,impact:.6+.6*p.hard,then:tg.then,endFx:tg.endFx};sound('swing');api.practise('hang');return true;}
     if(tg.type==='wall'){m={kind:'climb',element:tg.element,side:tg.side,climbed:tg.climbed,start:now,dist:0,last:''};sound('climb');return true;}
     if(tg.type==='rope'){startRope(tg.element,now,m.facing);sound('swing');return true;}
     if(tg.type==='tyre'){startTyre(tg.element,now,m.facing);sound('sit');return true;}
    }
    return true;
   }
   return false;
  },
  // Touch-down: absorb the landing, settle, stand. Heavier landings settle longer.
  land(now){
   const k=clamp((now-m.start)/m.ms,0,1),h=m.hard;
   const pt=targetPoint(m.target);if(pt)api.pos.current=pt;
   const squash=Math.sin(Math.min(1,k*1.6)*Math.PI)*(1-k*.4);
   draw(k<.55?'land':k<.8?'rise':'stand',m.facing);
   perf(k<1?`scale(${1+(.03+.05*h)*squash},${1-(.05+.07*h)*squash})`:'');
   if(k>=1){const f=m.facing;finish();api.landed(f);return false;}
   return true;
  },
  hang(now){
   const s=api.size(),r=rect(m.edge);
   if(!r||r.bottom<api.headerBottom()-2||r.bottom>innerHeight-s*.4){fall();return false;}
   const hand={x:r.left+m.fx,y:r.bottom},el=now-m.start;
   api.pos.current={x:hand.x,y:hand.y+s};
   const sway=hangSway(el,{impact:m.impact});
   draw(el<160?'hang-two':el%2400<1300?'hang-two':'hang-one',m.facing,-sway*m.facing);
   if(m.then==='brachiate'&&el>380){
    const skill=api.skill('brachiate');
    const st=startBrachiation({pivotX:hand.x,edgeY:hand.y,dir:m.facing,endX:r.left+m.endFx,size:s,skill});
    m={kind:'brachiate',edge:m.edge,st,pivotFx:m.fx,facing:m.facing,start:now,last:now};
    return true;
   }
   if(m.then!=='brachiate'&&el>(m.hold||(m.hold=900+Math.random()*900))){
    // Done hanging: drop to whatever is below, legs first.
    draw('leap-air',m.facing);fall(m.facing*40,30);return false;
   }
   return true;
  },
  brachiate(now,dt){
   const s=api.size(),r=rect(m.edge);
   if(!r||r.bottom<api.headerBottom()-2||r.bottom>innerHeight-s*.4){const v=brachiationMetrics(m.st).velocity;fall(v.x,v.y);return false;}
   m.st={...m.st,pivotX:r.left+m.pivotFx,edgeY:r.bottom,endX:m.st.endX+(r.left+m.pivotFx-m.st.pivotX)};
   const res=brachiationStep(m.st,Math.min(dt,.033));m.st=res.state;m.pivotFx=m.st.pivotX-r.left;
   const met=brachiationMetrics(m.st);
   api.pos.current={x:met.hand.x,y:met.hand.y+s};
   draw(swingFrame(m.st),m.facing,-swingTilt(m.st)*m.facing);
   if(res.event==='regrip'){sound('swing');}
   if(res.event==='release'){
    // Let go at the top of the forward swing and fly on.
    const v=met.velocity,body=met.body;
    api.practise('brachiate');
    finish();api.pos.current={x:body.x,y:body.y+s*.42};
    api.launch(v.x*1.05,Math.min(v.y,-s*1.2));sound('leap');
    return false;
   }
   return true;
  },
  climb(now,dt){
   const s=api.size(),r=rect(m.element);
   if(!r||r.top>innerHeight||r.bottom<api.headerBottom()){fall();return false;}
   const f=-m.side,wall=m.side<0?r.left:r.right,skill=api.skill('climb');
   const v=climbSpeed(s,skill)*climbPulse(m.dist,s);
   m.dist+=v*dt;m.climbed+=v*dt;
   const feet=r.bottom-m.climbed,topReach=r.top+s*.62;
   const art=climbFrame(m.dist,s);if(art!==m.last){m.last=art;sound('climb');}
   if(feet<=topReach){
    // Hands over the top: pull up and stand on it.
    m={kind:'mantle',element:m.element,side:m.side,start:now,from:{x:wall-.3*s*f,y:topReach},facing:f};
    return true;
   }
   api.pos.current={x:wall-.3*s*f,y:feet};
   draw(art,f);
   return true;
  },
  mantle(now){
   const s=api.size(),r=api.surfaceRect(m.element);
   if(!r||!r.width){fall();return false;}
   const k=clamp((now-m.start)/420,0,1),f=m.facing,wall=m.side<0?r.left:r.right;
   const to={x:wall+f*s*.42,y:r.top},from={x:wall-.3*s*f,y:r.top+s*.62};
   const e=easeOut(k);
   // Up first, then over the lip: a little arc rather than a straight slide.
   api.pos.current={x:from.x+(to.x-from.x)*Math.min(1,e*1.3)**2,y:from.y+(to.y-from.y)*Math.min(1,e*1.25)};
   draw(k<.4?'reach':k<.8?'rise':'stand',f);
   if(k>=1){api.practise('climb');finish();api.perchOn(m.element,to.x,{after:'ledgeSit',facing:-f});return false;}
   return true;
  },
  pendulum(now,dt){
   const s=api.size(),r=rect(m.element);
   if(!r||r.top>innerHeight-s||r.bottom<api.headerBottom()){releasePendulum(true);return false;}
   const el=now-m.start,total=m.duration;
   m=pendulumStep(m,Math.min(dt,.033),{g:m.g,L:m.L,damping:.18,pump:el<total?m.pump:0});
   const hook={x:(r.left+r.right)/2,y:r.top+2};
   applyRotation(m.arm,m.theta);
   const deg=m.theta*180/Math.PI;
   if(m.tyre){
    const seat={x:hook.x+m.seat*Math.sin(m.theta),y:hook.y+m.seat*Math.cos(m.theta)};
    api.pos.current=seat;draw(el<300?'sit-hug':Math.abs(m.theta)>.35?'plush-hug':'sit-hug',m.facing,-deg*m.facing);
   }else{
    const hand={x:hook.x+m.ropeLen*Math.sin(m.theta),y:hook.y+m.ropeLen*Math.cos(m.theta)};
    const st={theta:m.theta,dir:m.dir,phase:'swing',regripAt:-1,time:0};
    api.pos.current={x:hand.x,y:hand.y+s};draw(swingFrame(st),m.facing,-swingTilt(st)*m.facing);
   }
   const sign=Math.sign(m.omega);if(sign&&sign!==m.lastSign){m.lastSign=sign;sound('swing');}
   if(el>total&&m.dir*m.theta>.38&&m.dir*m.omega>0){releasePendulum(false);return false;}
   if(el>total+4000){releasePendulum(false);return false;}
   return true;
  },
  build(now){
   // Hammering: arm up (anticipation), strike, a tap of sound, again.
   const el=now-m.start,beat=Math.floor(el/300),k=(el%300)/300;
   draw(k<.55?'reach':'crouch-look',m.facing);
   if(k>=.55&&m.lastBeat!==beat){m.lastBeat=beat;sound('click');api.dust(api.pos.current.x+m.facing*api.size()*.45,api.pos.current.y,.25);}
   m.onProgress?.(clamp(el/m.ms,0,1));
   if(el>=m.ms){const done=m.onDone;finish();done?.();return false;}
   return true;
  },
 };
 function applyRotation(el,theta){if(el)el.style.transform=`rotate(${(-theta*180/Math.PI).toFixed(2)}deg)`;}
 function startRope(el,now,facing){
  const s=api.size(),r=el.getBoundingClientRect(),ropeLen=Math.max(20,r.height-6);
  const L=ropeLen+armLength(s),skill=api.skill('rope');
  m={kind:'pendulum',element:el,arm:el,ropeLen,L,g:gravityFor(s),theta:facing*.18,omega:facing*.6,dir:facing,facing,pump:(1.4+2*skill),peak:.6,start:now,duration:1800+skill*2600,lastSign:0};
 }
 function startTyre(el,now,facing){
  const s=api.size(),r=el.getBoundingClientRect(),ring=el.querySelector('.punch-tyre')?.getBoundingClientRect();
  const seat=ring?ring.bottom-ring.height*.18-r.top-2:r.height*.9;
  m={kind:'pendulum',tyre:true,element:el,arm:el.querySelector('.punch-swing-arm'),seat,L:seat,g:gravityFor(s),theta:-facing*.12,omega:0,dir:facing,facing,pump:1.2+api.skill('tyre')*1.6,peak:.5,start:now,duration:3200+Math.random()*2400,lastSign:0};
 }
 function releasePendulum(abort){
  const s=api.size(),st=m;
  rope.el=st.arm;rope.theta=st.theta;rope.omega=st.omega;rope.L=st.L;rope.g=st.g;
  api.practise(st.tyre?'tyre':'rope');
  finish();
  const v={x:st.omega*st.L*Math.cos(st.theta),y:-st.omega*st.L*Math.sin(st.theta)};
  if(st.tyre){
   // Hops out of the tyre onto something near.
   if(!abort&&api.hopNear())return;
  }
  api.pos.current={x:api.pos.current.x,y:api.pos.current.y+(st.tyre?0:s*.1)};
  api.launch(abort?0:v.x,abort?0:Math.min(v.y,-s*1.4));
  if(!abort)sound('leap');
 }
 return {
  active:()=>!!m,
  kind:()=>m?.kind||null,
  leap,
  /** Leap up and grab an edge's underside; then hang, or swing along it. */
  grab(edge,{x,then='hang',endX=null},now){
   const r=rect(edge.element);if(!r)return false;
   const s=api.size(),fx=x-r.left,dir=endX==null?api.facing():Math.sign(endX-x)||1;
   return leap({type:'grab',element:edge.element,fx,then,endFx:(endX??x)-r.left},now,{skill:api.skill('leap')})&&(m.facing=dir,true);
  },
  /** Leap onto the side of a picture or card, then climb it. */
  climb(side,now){
   const s=api.size(),r=rect(side.element);if(!r)return false;
   const climbed=clamp(r.bottom-(api.pos.current.y-s*.35),0,r.bottom-r.top-s*.9);
   return leap({type:'wall',element:side.element,side:side.side,climbed},now,{skill:api.skill('leap')});
  },
  rope(el,now){return leap({type:'rope',element:el},now,{skill:api.skill('leap')});},
  tyre(el,now){return leap({type:'tyre',element:el},now,{skill:api.skill('leap')});},
  leapTo(platform,x,now){return leap({type:'platform',element:platform.element,fx:x-platform.left},now,{skill:api.skill('leap')});},
  build({ms=2400,facing=1,onProgress,onDone},now){m={kind:'build',start:now,ms,facing,onProgress,onDone,lastBeat:-1};return true;},
  step(now,dt){
   // A rope or tyre he let go of swings on and settles by itself.
   if(rope.el){const r=pendulumStep(rope,Math.min(dt,.033),{g:rope.g,L:rope.L,damping:1.1});rope.theta=r.theta;rope.omega=r.omega;applyRotation(rope.el,rope.theta);if(Math.abs(rope.theta)<.002&&Math.abs(rope.omega)<.01){applyRotation(rope.el,0);rope.el=null;}}
   if(!m)return false;
   const fn=steps[m.kind];
   return fn?fn(now,dt):(finish(),false);
  },
  cancel(){if(m&&(m.kind==='pendulum'))releasePendulum(true);else if(m){finish();}},
 };
}
