import test from 'node:test';
import assert from 'node:assert/strict';
import {besidePlush,setDownX,pickPlushHabit,plushLanding,isBackflipTap,shouldRetrieve,plushSize,PLUSH_FORGOTTEN_MS} from '../src/punchPlush.js';
import {planRoutine,sampleRoutine,ROUTINE_NAMES} from '../src/punchRoutines.js';
import {MOODS} from '../src/punchAgent.js';

const span={minX:100,maxX:700};

test('he stands beside the plush on the side he is already on, never off the surface',()=>{
 assert.ok(besidePlush(400,200,span,100)<400);
 assert.ok(besidePlush(400,600,span,100)>400);
 // Too close to the edge on his side: he goes round to the other side.
 assert.ok(besidePlush(110,50,span,100)>110);
 for(const x of [0,100,400,700,900])for(const from of [0,400,900]){const at=besidePlush(x,from,span,100);assert.ok(at>=span.minX&&at<=span.maxX);}
 assert.ok(setDownX(400,1,span,100)>400&&setDownX(400,-1,span,100)<400);
 assert.equal(setDownX(695,1,span,100),700);
 assert.equal(plushSize(120),60);
});

test('plush habits: hug, glance, carry, visit, put down, or nothing',()=>{
 const seq=n=>Array.from({length:n},(_,i)=>(i+.5)/n);
 const near=new Set(seq(50).map(r=>pickPlushHabit({mode:'rest',sameSurface:true,visible:true},()=>r)));
 for(const h of ['hug','glance','tote',null])assert.ok(near.has(h),String(h));
 const carrying=new Set(seq(50).map(r=>pickPlushHabit({mode:'with'},()=>r)));
 assert.ok(carrying.has('putDown')&&carrying.has('hug')&&carrying.has(null));
 assert.equal(pickPlushHabit({mode:'rest',sameSurface:true,visible:false},()=>0),null,'out of sight, out of mind (for now)');
 assert.equal(pickPlushHabit({mode:'held',sameSurface:true,visible:true},()=>0),null,'not while the visitor holds it');
 assert.equal(pickPlushHabit({mode:'rest',otherSurface:true,visible:true},()=>.05),'visit');
 assert.equal(pickPlushHabit({mode:'rest',otherSurface:true,visible:true},()=>.9),null);
});

test('a dropped plush lands on the surface right below it, or the nearest one below',()=>{
 const p=(id,left,right,y)=>({id,left,right,y});
 const shelves=[p('top',0,400,200),p('mid',0,400,500),p('side',600,900,450)];
 assert.equal(plushLanding(shelves,200,100).platform.id,'top');
 assert.equal(plushLanding(shelves,200,300).platform.id,'mid');
 // Nothing directly below: it rolls onto the nearest surface below the drop point.
 const r=plushLanding(shelves,520,300);
 assert.ok(['mid','side'].includes(r.platform.id));
 assert.ok(r.x>=r.platform.left+10&&r.x<=r.platform.right-10);
 // Nothing below at all: the nearest surface anywhere.
 assert.equal(plushLanding(shelves,800,800).platform.id,'side');
 assert.equal(plushLanding([],100,100),null);
});

test('every third tap is a backflip, only when he is free to do one',()=>{
 assert.deepEqual([1,2,3,4,5,6].map(n=>isBackflipTap(n)),[false,false,true,false,false,true]);
 assert.equal(isBackflipTap(3,{canPerform:false}),false);
 assert.equal(isBackflipTap(0),false);
});

test('a plush left out of sight for a long while is fetched',()=>{
 assert.equal(shouldRetrieve({mode:'rest',visible:false,unseenMs:PLUSH_FORGOTTEN_MS,idle:true}),true);
 assert.equal(shouldRetrieve({mode:'rest',visible:true,unseenMs:1e9,idle:true}),false);
 assert.equal(shouldRetrieve({mode:'rest',visible:false,unseenMs:1000,idle:true}),false);
 assert.equal(shouldRetrieve({mode:'rest',visible:false,unseenMs:1e9,idle:false}),false);
 assert.equal(shouldRetrieve({mode:'with',visible:false,unseenMs:1e9,idle:true}),false);
});

test('his own routines: a long hug, glancing back, and the backflip',()=>{
 for(const name of ['hug','glance','backflip','groom'])assert.ok(ROUTINE_NAMES.includes(name),name);
 const hug=planRoutine('hug',()=>.5);
 assert.ok(hug.steps.some(s=>s.pose.kind==='punch'&&s.pose.move==='hug'&&s.ms>=5000),'a proper cuddle, not a blink');
 // Glancing back turns him round and always leaves him facing the way he started.
 for(const r of [0,.5,.99]){const g=planRoutine('glance',()=>r);assert.equal(sampleRoutine(g,g.duration).flips%2,0);assert.ok(g.steps.some(s=>s.pose.move==='glance'&&s.pose.progress===1));}
 // The backflip follows the step's progress from start to finish.
 const flip=planRoutine('backflip',()=>.5);
 assert.equal(sampleRoutine(flip,0).moveProgress,0);
 assert.ok(Math.abs(sampleRoutine(flip,475).moveProgress-.5)<.01);
 assert.equal(sampleRoutine(flip,949).pose.move,'flip');
 // Only the playful mood throws in backflips on its own.
 assert.ok(MOODS.playful.backflip>0&&!MOODS.host.backflip&&!MOODS.tired.backflip);
});

import {tapAction,queuedFlip,FLIP_QUEUE_MS,retrievePlan,RETRIEVE_TIMING} from '../src/punchPlush.js';

test('a third tap mid-hop queues the backflip for his landing; other taps keep the menu',()=>{
 assert.equal(tapAction(3,{living:true,perched:true}),'flip');
 assert.equal(tapAction(3,{living:true,airborne:true}),'queue');
 assert.equal(tapAction(3,{living:true}),'menu','docked in his corner: the menu, as before');
 assert.equal(tapAction(3,{living:false,airborne:true}),'menu','paused or reduced motion: the menu');
 for(const n of [1,2,4,5])assert.equal(tapAction(n,{living:true,airborne:true}),'menu');
 assert.equal(queuedFlip(0,100),'none');
 assert.equal(queuedFlip(1000,1000+FLIP_QUEUE_MS),'run');
 assert.equal(queuedFlip(1000,1001+FLIP_QUEUE_MS),'expired','a stale request is dropped');
});

test('fetching a plush out of sight: walk to the near end of the surface, then hop off toward it',()=>{
 const base={punchX:400,span:{minX:150,maxX:650},viewW:1200,viewH:800,size:100};
 const up=retrievePlan({...base,plushX:900,plushY:-1500});
 assert.equal(up.dir,'up');assert.equal(up.side,1);assert.equal(up.edgeX,650);
 assert.ok(up.exit.y<-100,'leaves past the top edge');assert.ok(up.exit.x>650&&up.exit.x<=1150);
 const down=retrievePlan({...base,plushX:100,plushY:2600});
 assert.equal(down.dir,'down');assert.equal(down.edgeX,150);
 assert.ok(down.exit.y>900,'leaves past the bottom edge');assert.ok(down.exit.x>=50&&down.exit.x<150);
 // Hidden under the header counts as above.
 assert.equal(retrievePlan({...base,plushX:400,plushY:40}).dir,'up');
 assert.ok(RETRIEVE_TIMING.leave>0&&RETRIEVE_TIMING.away>0&&RETRIEVE_TIMING.away<2000,'only a brief moment out of view');
});
