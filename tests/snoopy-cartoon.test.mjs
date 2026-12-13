import test from 'node:test';
import assert from 'node:assert/strict';
import {STRETCH,ease,SPRINGS,dampingRatio,springStep,atRest,volumeScale,stretchFromVelocity,landingImpulse,leanFromVelocity,anticipation,createCartoon,cartoonStep,cartoonTransform,quantize,planIdleBeat,idleBeatOffsets,IDLE_GAP,IDLE_BEATS} from '../src/snoopyCartoon.js';

const run=(fps,seconds,target=1,spring=SPRINGS.squash,start={x:0,v:0})=>{let s=start;for(let i=0;i<Math.round(fps*seconds);i++)s=springStep(s,target,1/fps,spring);return s;};

test('springs are frame-rate independent: 30, 60 and 144 fps follow the same curve',()=>{
 for(const spring of Object.values(SPRINGS))for(const t of [1/6,1/3,.5,1]){ // whole frames at 30, 60 and 144 fps
  const a=run(60,t,1,spring),b=run(144,t,1,spring),c=run(30,t,1,spring);
  assert.ok(Math.abs(a.x-b.x)<.02,`${t}s 60 vs 144: ${a.x} ${b.x}`);
  assert.ok(Math.abs(a.x-c.x)<.03,`${t}s 60 vs 30: ${a.x} ${c.x}`);
 }
});

test('springs overshoot and then settle on the target (follow-through)',()=>{
 for(const [name,spring] of Object.entries(SPRINGS)){
  assert.ok(dampingRatio(spring)<1&&dampingRatio(spring)>.2,name);
  let s={x:0,v:0},peak=0;
  for(let i=0;i<120;i++){s=springStep(s,1,1/60,spring);peak=Math.max(peak,s.x);}
  assert.ok(peak>1.01,`${name} overshoots (${peak})`);
  assert.ok(atRest(s,1),`${name} settles within two seconds`);
 }
});

test('spring step is deterministic and tolerates bad input and long pauses',()=>{
 assert.deepEqual(springStep({x:.3,v:2},0,1/60,SPRINGS.lean),springStep({x:.3,v:2},0,1/60,SPRINGS.lean));
 assert.deepEqual(springStep({x:.3,v:2},0,0,SPRINGS.lean),{x:.3,v:2});
 const bad=springStep({x:NaN,v:Infinity},NaN,NaN,SPRINGS.lean);assert.ok(Number.isFinite(bad.x)&&Number.isFinite(bad.v));
 const suspended=springStep({x:1,v:0},0,30,SPRINGS.squash);
 assert.ok(Number.isFinite(suspended.x)&&Math.abs(suspended.x)<=1.5,'a 30 s frame is capped, never explodes');
});

test('squash and stretch always preserves volume',()=>{
 for(let q=-.6;q<=.6;q+=.05){const [sx,sy]=volumeScale(q);assert.ok(Math.abs(sx*sy-1)<1e-12,`q=${q}`);}
 assert.deepEqual(volumeScale(0),[1,1]);
 const [wide,short]=volumeScale(-.1);assert.ok(wide>1&&short<1,'negative q squashes');
});

test('stretch follows speed and is bounded; vertical speed stretches tall',()=>{
 assert.equal(stretchFromVelocity(0,0),0);
 assert.ok(stretchFromVelocity(0,800)>0);
 assert.equal(stretchFromVelocity(0,800),stretchFromVelocity(0,-800),'rising and falling both stretch');
 assert.ok(stretchFromVelocity(0,500)>stretchFromVelocity(0,200),"faster stretches more below the cap");
 assert.equal(stretchFromVelocity(0,1e6),STRETCH.max);assert.ok(STRETCH.max<=.12,'tasteful cap');assert.ok(stretchFromVelocity(1e6,0)>=-STRETCH.max/2);
 assert.ok(stretchFromVelocity(900,0)<0,'fast sideways travel reads long and low');
});

test('landings squash harder from higher speed, within a cap',()=>{
 assert.equal(landingImpulse(0),-0);
 assert.ok(landingImpulse(1200)<landingImpulse(400));
 assert.equal(landingImpulse(1e7),-9);
 // A hard landing squashes visibly, overshoots tall, then settles back to rest.
 let s=createCartoon(),min=0,max=0;s=cartoonStep(s,{kick:{q:landingImpulse(1400)}},1/60);
 for(let i=0;i<90;i++){s=cartoonStep(s,{},1/60);min=Math.min(min,s.q.x);max=Math.max(max,s.q.x);}
 assert.ok(min<-.08&&min>-.35,`squash depth ${min}`);
 assert.ok(max>.005,'recovers past neutral (overshoot)');
 assert.ok(atRest(s.q));
});

test('lean goes into the direction of travel and is bounded',()=>{
 assert.ok(leanFromVelocity(120)>0&&leanFromVelocity(-120)<0);
 assert.equal(leanFromVelocity(1e5),7);assert.equal(leanFromVelocity(NaN),0);
});

test('anticipation gathers down and leans away from the move, easing in',()=>{
 assert.deepEqual(anticipation(0,{direction:1}),{q:-0,lean:-0});
 const half=anticipation(.5,{direction:1}),full=anticipation(1,{direction:1});
 assert.ok(full.q<half.q&&half.q<0,'squashes deeper as he gathers');
 assert.ok(half.q<-.13*.5,'ease-out: most of the gather happens early');
 assert.ok(full.lean<0&&anticipation(1,{direction:-1}).lean>0,'leans back, away from travel');
});

test('easing curves are monotonic where expected and hit their endpoints',()=>{
 for(const name of ['inOutCubic','outCubic','inCubic']){
  assert.equal(ease[name](0),0);assert.equal(ease[name](1),1);
  let last=-1;for(let t=0;t<=1;t+=.01){const v=ease[name](t);assert.ok(v>=last);last=v;}
 }
 assert.ok(Math.abs(ease.outBack(1)-1)<1e-12);assert.ok(Math.max(...Array.from({length:100},(_,i)=>ease.outBack(i/100)))>1,'outBack overshoots');
});

test('cartoon layer snaps to rest for menus, pause and sleep, and renders nothing at rest or reduced motion',()=>{
 let s=cartoonStep(createCartoon(),{q:.1,lean:5},.2);
 assert.notEqual(cartoonTransform(s),'');
 assert.equal(cartoonTransform(s,{reduced:true}),'');
 s=cartoonStep(s,{snap:true},1/60);
 assert.deepEqual(s,createCartoon());assert.equal(cartoonTransform(s),'');
 const t=cartoonTransform(cartoonStep(createCartoon(),{q:-.1,lean:-4},.3));
 assert.match(t,/^rotate\(-?\d+\.\d\ddeg\) scale\(\d\.\d{4},\d\.\d{4}\)$/);
 assert.doesNotMatch(t,/NaN|Infinity/);
});

test('quantized joints keep the sprite cache small and never produce -0',()=>{
 assert.equal(quantize(2.4),2);assert.equal(Object.is(quantize(-.2),0),true);assert.equal(quantize(5,2),6);
});

test('idle beats have bounded, randomized timing and settle back to neutral',()=>{
 const seq=[.0,.1,.2,.3,.4,.5,.6,.7,.8,.9,.99];let i=0;const random=()=>seq[i++%seq.length];
 const kinds=new Set();
 for(let n=0;n<200;n++){
  const beat=planIdleBeat(random,{energy:n%2?.2:.9,calm:n%3===0});
  kinds.add(beat.kind);
  assert.ok(beat.delay>=IDLE_GAP.min&&beat.delay<=IDLE_GAP.max*1.35+1,`delay ${beat.delay}`);
  assert.ok([1,-1].includes(beat.side));
 }
 assert.deepEqual([...kinds].sort(),['earFlick','glance','tailFlick','yawn']);
 for(const kind of ['earFlick','tailFlick','glance']){
  const beat={kind,side:1},ms=IDLE_BEATS[kind];
  assert.deepEqual(idleBeatOffsets(beat,ms),{head:0,tail:0,done:true});
  for(let t=0;t<ms;t+=8){const o=idleBeatOffsets(beat,t);assert.ok(Math.abs(o.head)<=12&&Math.abs(o.tail)<=18);assert.equal(o.done,false);}
  assert.ok(Math.abs(idleBeatOffsets(beat,ms-4).head)<1&&Math.abs(idleBeatOffsets(beat,ms-4).tail)<1.5,`${kind} eases back`);
 }
 assert.equal(idleBeatOffsets(null,0).done,true);
});
