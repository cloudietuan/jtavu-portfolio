import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PALETTE,GEO,HAND,HANG_TILT,HANG_REACH,DOOR_TOTAL,actionFromArt,createRig,stepRig,targets,poseAttrs,tailPath,doorStage,doorOpenAt,reachFor,limbEnd} from '../src/punchCityRig.js';
import {HANG_SHARE,BUILDINGS,DOOR,DOOR_STAND,PHONE_SIZE,SIZE,knobAt,layout,route,pathAt,stops} from '../src/cityWorld.js';
import {projects} from '../src/projects.js';

const run=(rig,input,secs,dt=1/60)=>{let p;for(let t=0;t<secs;t+=dt)p=stepRig(rig,input,dt);return p;};

test('the rig keeps the sprite palette and big-head proportions',()=>{
 // Sampled from public/assets/punch/frames/stand.webp.
 assert.equal(PALETTE.fur,'#c98760');assert.equal(PALETTE.face,'#f7d6b4');assert.equal(PALETTE.plush,'#fc9851');
 const headTop=GEO.headY-GEO.headRy;assert.ok(-headTop>85&&-headTop<=95,'about 94% of the box tall');
 const headShare=(2*GEO.headRy)/-headTop;assert.ok(headShare>.45&&headShare<.6,`head ${headShare}`);
});

test('the rig is drawn as separate parts: body, head, ears, tail, arms and legs',()=>{
 const src=fs.readFileSync('src/PunchRig.jsx','utf8');
 for(const part of ['tail','legB','legF','armB','armF','head','earB','earF','eyes','face','plush','mouth'])assert.ok(src.includes(`r('${part}')`),part);
});

test('walk cycle: legs alternate, the front arm swings against the front leg, body bobs at passing',()=>{
 const rig=createRig(3);
 const a=targets(rig,{action:'walk',phase:.25,speed:1}),b=targets(rig,{action:'walk',phase:.75,speed:1}),pass=targets(rig,{action:'walk',phase:0,speed:1});
 assert.ok(a.legF>20&&a.legB<-20&&b.legF<-20&&b.legB>20);
 assert.ok(Math.sign(a.armF-12)===-Math.sign(a.legF),'arm opposes leg');
 assert.ok(pass.rootY<a.rootY,'up at the passing position, down at contact');
 assert.ok(a.sy<1&&pass.sy>1,'restrained squash at contact, stretch at passing');
});

test('the walk moves both arms and both legs over a stride',()=>{
 const rig=createRig(4),seen={armF:[],armB:[],legF:[],legB:[]};
 for(let i=0;i<120;i++){const p=stepRig(rig,{action:'walk',phase:i/60,speed:1},1/60);for(const k in seen)seen[k].push(p[k]);}
 for(const k in seen){const v=seen[k].slice(30);assert.ok(Math.max(...v)-Math.min(...v)>8,`${k} moves`);}
});

test('the tail follows through: it lags the body and overshoots when he stops',()=>{
 const rig=createRig(5);run(rig,{action:'walk',speed:1.4},1.5);
 const moving=rig.cur.tail0;
 const after=[];for(let i=0;i<90;i++){stepRig(rig,{action:'stand'},1/60);after.push(rig.cur.tail3);}
 assert.ok(moving<-5,'tail streams back while walking');
 assert.ok(Math.max(...after)>Math.min(...after)+3,'tail tip keeps moving after the stop');
 assert.notEqual(Math.sign(rig.cur.tail0-moving),0);
});

test('he blinks and flicks an ear every few seconds, but not under reduced motion',()=>{
 const rig=createRig(6);let blinks=0,ear=0;
 for(let i=0;i<60*12;i++){const p=stepRig(rig,{action:'stand'},1/60);if(p.eyes<.5)blinks++;ear=Math.max(ear,Math.abs(p.earF),Math.abs(p.earB));}
 assert.ok(blinks>0);assert.ok(ear>5,'an ear flicks');
 const calm=createRig(6);let b2=0,e2=0;
 for(let i=0;i<60*12;i++){const p=stepRig(calm,{action:'stand',reduced:true},1/60);if(p.eyes<.5)b2++;e2=Math.max(e2,Math.abs(p.earF));}
 assert.equal(b2,0);assert.equal(e2,0);
});

test('anticipation before a leap, restrained squash and stretch, slow in and out',()=>{
 const rig=createRig(7);
 const crouch=run(rig,{action:'leap-crouch'},.3);assert.ok(crouch.sy<.95&&crouch.armF<0,'crouches with arms back');
 const up=run(rig,{action:'leap-air',vy:5},.15);assert.ok(up.sy>1,'stretches on the way up');
 const land=run(rig,{action:'land'},.08);assert.ok(land.sy<1,'squashes on landing');
 for(const p of [crouch,up,land]){assert.ok(p.sy>=.86&&p.sy<=1.12&&p.sx>=.93&&p.sx<=1.08);}
 // Slow in: the first frame of a new pose moves only a little of the way.
 const r2=createRig(8);run(r2,{action:'stand'},1);const before=r2.cur.armF;const one=stepRig(r2,{action:'wave'},1/60).armF;
 assert.ok(Math.abs(one-before)<Math.abs(160-before)*.2);
});

test('the door-open action: settle, reach, grip, push, release; the door opens only while he pushes',()=>{
 assert.equal(doorStage(0).name,'settle');assert.equal(doorStage(DOOR_TOTAL+10).name,'done');
 let prev=0;for(let t=0;t<=DOOR_TOTAL;t+=20){const o=doorOpenAt(t);assert.ok(o>=prev);prev=o;}
 assert.equal(doorOpenAt(100),0);assert.equal(doorOpenAt(DOOR_TOTAL),1);
 // His hand ends up on the knob.
 // Desktop and phone knob heights (a high knob puts him on his toes).
 for(const knob of [{x:15,y:-39},{x:19,y:-49}]){
  const rig=createRig(9);let p;for(let i=0;i<60;i++)p=stepRig(rig,{action:'door',since:600+i*1.5,knob},1/60);
  const hand=limbEnd(GEO.shF+p.rootX,GEO.shoulderY+p.rootY,p.armF,GEO.armLen,p.armFs);
  assert.ok(Math.hypot(hand.x-knob.x,hand.y-knob.y)<4,`hand ${hand.x},${hand.y} knob ${knob.x},${knob.y}`);
 }
});

test('the city stops him left of each street door, within reach of the knob',()=>{
 const r=route(layout(),{reach:SIZE*HANG_SHARE});
 for(const q of stops(r)){const p=pathAt(r,q.s),b=r.world.buildings.find(x=>x.id===q.id);if(p.y>0)continue;
  const k=knobAt(b,0),dx=k.x-p.x;assert.ok(dx>0&&dx<3.5,`${q.id} knob ${dx}U ahead`);}
 const b=r.world.buildings[0];assert.ok(knobAt(b,1).x>knobAt(b,0).x,'pushed door: knob moves away from him');
 assert.ok(DOOR_STAND<0&&DOOR.knobIn>0);
});

test('on the rope he hangs under his hand, faces the way he swings, and the rope reach matches the rig',()=>{
 assert.ok(Math.abs(HANG_REACH-HANG_SHARE)<.03,`${HANG_REACH}`);
 const rig=createRig(10);const t=targets(rig,{action:'swing',rope:0,facing:1});assert.equal(rig.pin,'hand');
 assert.ok(Math.abs(t.rot-HANG_TILT)<1e-9);
 const r=route(layout(),{reach:SIZE*HANG_SHARE});let last=null,dirs=new Set();
 for(let s=0;s<=r.length;s+=.25){const p=pathAt(r,s);if(p.mode==='swing'){if(last)dirs.add(Math.sign(p.x-last.x));last=p;}}
 dirs.delete(0);assert.deepEqual([...dirs],[1],'scrolling forward he only ever travels right on the rope, so facing stays right');
 const a=poseAttrs(run(createRig(11),{action:'swing',rope:20,facing:-1},.5));assert.match(a.mirror,/^scale\(-1 /);
});

test('art names from the old sprite map onto rig actions, and the tail path is well formed',()=>{
 assert.equal(actionFromArt('walk-3'),'walk');assert.equal(actionFromArt('carry-1'),'walk');assert.equal(actionFromArt('swing-back'),'swing');assert.equal(actionFromArt('plush-show'),'point');
 assert.match(tailPath({}),/^M-11 -20( Q[-\d. ]+)+ L[-\d. ]+$/);
 const a=poseAttrs(stepRig(createRig(12),{action:'stand'},1/60));for(const v of Object.values(a))assert.doesNotMatch(String(v),/NaN|undefined/);
});

test('reachFor points a limb at a target',()=>{const r=reachFor(0,0,10,0,10);assert.ok(Math.abs(r.fwd-90)<1e-9&&Math.abs(r.stretch-1)<1e-9);});

test('phones: a smaller Punch relative to the buildings, more city across the screen',async()=>{
 assert.ok(PHONE_SIZE<SIZE);
 const src=fs.readFileSync('src/PunchCity.jsx','utf8');
 const body=src.slice(src.indexOf('export function cityScale'),src.indexOf('// A seeded skyline'));
 const cityScale=new Function('GROUND','PHONE_SIZE','SIZE',body.replace('export function cityScale','return function'))(86,PHONE_SIZE,SIZE);
 const desk=cityScale(1440,900),phone=cityScale(390,844);
 assert.ok(390/phone.u>80,'at least 80U of street across a phone');
 assert.ok(phone.size<desk.size);assert.ok(phone.ground+phone.size*phone.u<844*.75,'street clear of the story card');
});

test('Sunset Nails and JTAVU Apparel have buildings, told from existing content',()=>{
 const sunset=BUILDINGS.find(b=>b.id==='sunset'),apparel=BUILDINGS.find(b=>b.id==='apparel');
 assert.ok(sunset&&apparel);assert.equal(BUILDINGS[0].id,'sunset','the origin comes first');
 assert.ok(sunset.w<BUILDINGS.find(b=>b.id==='summit').w,'a small storefront');
 const P=projects;
 assert.ok(apparel.body.includes(P.apparel.detail.replace('An ongoing collection of ','').slice(0,40)));
 assert.equal(apparel.href,P.apparel.url);
 assert.match(sunset.body,/six-person/);assert.match(sunset.body,/2018/);
});

test('the rig falls back to the hand-drawn sprite, pauses in hidden tabs and the door hands off to a walk-in',()=>{
 const rig=fs.readFileSync('src/PunchRig.jsx','utf8');
 assert.match(rig,/PunchSprite/);assert.match(rig,/getDerivedStateFromError/);assert.match(rig,/visibilitychange/);assert.match(rig,/document\.hidden/);
 const city=fs.readFileSync('src/PunchCity.jsx','utf8'),door=fs.readFileSync('src/DoorOpening.jsx','utf8');
 assert.match(door,/exit==='walk'/);assert.match(city,/exit=\{reduced\?'fade':'walk'\}/);assert.match(city,/entryTick/);
 assert.equal((city.match(/<PunchFigure/g)||[]).length,1,'one Punch in the city');
});
