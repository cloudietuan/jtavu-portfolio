import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DOOR_VARIANTS,chooseDoorVariant,doorGap,shouldCommit,doorGeometry,planDoor,springBack,waitingPose,sliceLag,SLICES,STRIDE,COMMIT_SHARE,FLICK_SPEED} from '../src/doorOpening.js';
import {FRAMES} from '../src/punchFrames.js';
import {punchSize} from '../src/punchSize.js';

const sizes=[[1440,900],[390,844],[1920,1080]];
const views=sizes.map(([width,height])=>{
 const size=punchSize(width),g=doorGeometry({width,height,size});
 return {width,height,size,start:g.from,ledge:{x:width*.72,y:Math.round(height*.74)}};
});

test('an entrance is never repeated twice in a row, and all of them come up',()=>{
 assert.ok(DOOR_VARIANTS.length>=2&&DOOR_VARIANTS.length<=3);
 for(const last of DOOR_VARIANTS)for(const r of [0,.4,.99])assert.notEqual(chooseDoorVariant(last,()=>r),last);
 const seen=new Set();for(const r of [0,.34,.67,.99])seen.add(chooseDoorVariant(null,()=>r));
 assert.equal(seen.size,DOOR_VARIANTS.length);
});

test('the door follows the hand at first and resists more the further it goes',()=>{
 for(const [width] of sizes){
  assert.equal(doorGap(0,width),0);assert.equal(doorGap(-40,width),0);
  assert.ok(Math.abs(doorGap(10,width)-10)<.2,'one to one at the start');
  let last=0,lastSlope=1;
  for(let dx=10;dx<=width*1.5;dx+=10){
   const gap=doorGap(dx,width),slope=(gap-last)/10;
   assert.ok(gap>last,'always opens further');assert.ok(gap<=dx,'never ahead of the hand');
   assert.ok(slope<=lastSlope+1e-9,'stiffens');last=gap;lastSlope=slope;
  }
  assert.ok(doorGap(width*COMMIT_SHARE,width)>width*.25,'still close to the hand at the point of no return');
 }
});

test('past about a third of the width, or on a fast flick, it opens; otherwise it springs back',()=>{
 const width=1440;
 assert.equal(shouldCommit({dx:width*.36,vx:0,width}),true);
 assert.equal(shouldCommit({dx:width*.2,vx:.1,width}),false);
 assert.equal(shouldCommit({dx:60,vx:FLICK_SPEED+.2,width}),true);
 assert.equal(shouldCommit({dx:6,vx:3,width}),false,'a twitch is not a flick');
 assert.equal(shouldCommit({dx:200,vx:-2,width}),false,'flicking it shut does not open it');
 // Let go early: it comes back to the jamb and stays there, without going through it.
 let s={gap:300,v:0},t=0;
 while(!s.rest&&t<3){s=springBack(s,1/60);t+=1/60;assert.ok(s.gap>=0&&s.gap<=300.001);}
 assert.ok(s.rest&&t<1.6,`settled in ${t.toFixed(2)}s`);
});

test('before the door moves he sits; as it opens he looks, then gets up',()=>{
 assert.equal(waitingPose(0,1440).pose,'sit-hug');
 const seen=[...new Set([0,40,200,400].map(g=>waitingPose(g,1440).pose))];
 assert.ok(seen.length>=3);for(const p of seen)assert.ok(FRAMES.includes(p),p);
});

for(const name of DOOR_VARIANTS)for(const view of views)for(const gap0 of [0,view.width*.3]){
 test(`${name} at ${view.width}px from a ${Math.round(gap0)}px gap: door opens, Punch walks in and lands on the counter`,()=>{
  const plan=planDoor(name,view,gap0),g=plan.geometry;
  assert.equal(plan.name,name);
  assert.ok(plan.duration>=3200&&plan.duration<=4600,`about four seconds, got ${plan.duration}`);
  const first=plan.sample(0);
  // It picks up exactly where the drag left things.
  assert.ok(Math.abs(first.gap-Math.min(gap0,g.travel))<.01);
  assert.ok(Math.abs(first.x-view.start.x)<.01&&Math.abs(first.y-view.start.y)<.01);
  assert.equal(first.front,1);
  const says=new Set();let dustRuns=0,dusting=false,lastGap=first.gap,lastX=first.x,prev=first,flips=0,walked=0,peak=first.y,maxStep=0;
  for(let t=0;t<=plan.duration;t+=8){
   const p=plan.sample(t);
   for(const v of [p.gap,p.front,p.x,p.y,p.rot,p.squash[0],p.squash[1]])assert.ok(Number.isFinite(v));
   assert.ok(FRAMES.includes(p.pose),`${p.pose} is a real drawing`);
   assert.ok(p.facing===1||p.facing===-1);
   assert.ok(p.gap>=lastGap-8,'the door never comes back, bar the small settle');
   assert.ok(p.gap<=g.travel+8);
   assert.ok(p.front>=0&&p.front<=1);
   // He stays on screen, on or above the pavement.
   assert.ok(p.x>view.size*.4&&p.x<view.width-view.size*.4,`x ${p.x}`);
   assert.ok(p.y<=g.ground+.5&&p.y-view.size>0,`y ${p.y}`);
   // Squash and stretch with restraint, and roughly volume-preserving.
   assert.ok(p.squash[0]>.85&&p.squash[0]<1.16&&p.squash[1]>.82&&p.squash[1]<1.12);
   assert.ok(Math.abs(p.squash[0]*p.squash[1]-1)<.08);
   assert.ok(Math.abs(p.rot)<=13);
   maxStep=Math.max(maxStep,Math.hypot(p.x-prev.x,p.y-prev.y));
   if(p.say)says.add(p.say);
   if(p.dust&&!dusting)dustRuns++;dusting=!!p.dust;
   // Stride matched to ground speed: drawings change with distance, not time.
   if(/^(carry|walk)-/.test(p.pose)&&/^(carry|walk)-/.test(prev.pose)){walked+=Math.abs(p.x-lastX);if(p.pose!==prev.pose)flips++;}
   peak=Math.min(peak,p.y);lastGap=Math.max(lastGap,p.gap);lastX=p.x;prev=p;
  }
  assert.ok(maxStep<view.size*.3,`no teleporting (largest 8ms step ${maxStep.toFixed(1)}px)`);
  assert.equal(says.size,1,'one speech bubble at most');
  assert.equal(dustRuns,1,'one dust puff, on landing');
  assert.ok(walked>view.size*.5,'he really walks');
  const share=name==='dash'?STRIDE.walk:STRIDE.carry,expected=walked/(view.size*share);
  assert.ok(Math.abs(flips-expected)<=2,`${flips} drawings over ${walked.toFixed(0)}px, expected about ${expected.toFixed(1)}`);
  assert.ok(peak<view.ledge.y-view.size*.15,'the jump arcs above the counter');
  // By the jump the storefront has gone and the door is at its stop.
  assert.ok(plan.sample(plan.landAt).front<.01);
  assert.ok(Math.abs(plan.sample(plan.doorSettledAt+50).gap-g.travel)<1.5);
  assert.ok(plan.doorSettledAt<plan.landAt);
  // He ends standing still on the counter, which is where the live Punch starts.
  const end=plan.sample(plan.duration),before=plan.sample(plan.duration-100);
  assert.ok(end.done&&!before.done);
  assert.ok(Math.abs(end.x-view.ledge.x)<.01&&Math.abs(end.y-view.ledge.y)<.01);
  assert.ok(Math.abs(before.x-end.x)<.01&&Math.abs(before.y-end.y)<.01&&end.pose===before.pose,'held still before the handoff');
  assert.deepEqual(plan.handoff,{x:view.ledge.x,y:view.ledge.y,vx:0,vy:0});
 });
}

test('the entrances really differ',()=>{
 const view=views[0],plans=DOOR_VARIANTS.map(n=>planDoor(n,view,0));
 assert.equal(new Set(plans.map(p=>p.duration)).size,DOOR_VARIANTS.length);
 const poses=p=>{const s=new Set();for(let t=0;t<p.duration;t+=10)s.add(p.sample(t).pose);return s;};
 const lines=p=>{for(let t=0;t<p.duration;t+=10){const s=p.sample(t).say;if(s)return s;}};
 assert.equal(new Set(plans.map(lines)).size,DOOR_VARIANTS.length);
 assert.ok(poses(plans[DOOR_VARIANTS.indexOf('peek')]).has('crouch-peek'));
 assert.ok(poses(plans[DOOR_VARIANTS.indexOf('dash')]).has('walk-2'));
 assert.ok(poses(plans[DOOR_VARIANTS.indexOf('stroll')]).has('carry-2'));
 assert.equal(planDoor('nonsense',view,0).name,'stroll');
});

test('the room is drawn in 4 to 6 slices that trail by a few pixels at most',()=>{
 assert.ok(SLICES>=4&&SLICES<=6);
 for(let i=0;i<SLICES;i++){
  assert.equal(Math.abs(sliceLag(i,0)),0);
  assert.ok(sliceLag(i,1)<0&&sliceLag(i,1)>=-9,'trails behind an opening door');
  assert.ok(Math.abs(sliceLag(i,50))<=9);
  if(i)assert.ok(Math.abs(sliceLag(i,.5))>Math.abs(sliceLag(i-1,.5)));
 }
});

// The opening and the page, read as source: the guarantees that need a browser
// to see are at least pinned here.
const door=fs.readFileSync(new URL('../src/DoorOpening.jsx',import.meta.url),'utf8');
const page=fs.readFileSync(new URL('../src/PortfolioStory.jsx',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../src/portfolio-story.css',import.meta.url),'utf8');

test('exactly one Punch: the door Punch leaves in the same commit the live one arrives',()=>{
 // One sprite in the opening, gone once handed over.
 assert.equal(door.match(/<Punch(Sprite|Figure)\b/g).length,1);
 assert.match(door,/\{!handed&&<div ref=\{kid\} className="door-punch"/);
 // finish() flips `handed` and calls onHandoff together, so React batches them.
 // (the walk-in hands over in the same synchronous call, before any return).
 assert.match(door,/setHanded\(true\);\n[^\n]*\n[^\n]*\n\s*if\(exit==='walk'&&!reduced&&point\)\{[^}]*onHandoff\?\.\(\{\.\.\.point/);
 assert.match(door,/return;\}\n\s*onHandoff\?\.\(point\);/);
 // The page mounts the companion only once it is `inside`, never during the opening.
 assert.equal(page.match(/<PunchCompanion\b/g).length,1);
 assert.match(page,/\{inside&&<PunchCompanion\b[^>]*arrival=\{arrival\}/);
 assert.match(page,/const handoff=useCallback\(point=>\{arrival\.current=point;setInside\(true\);\}/);
 assert.match(page,/useState\(\(\)=>!door\);\/\/ the live Punch/);
 assert.ok(!page.includes('PunchSprite'),'the page itself draws no Punch');
});

test('the opening can always be left: skip first, keyboard and tap in one step, reduced motion a plain fade',()=>{
 const body=door.slice(door.indexOf('return <div ref={root}'));
 assert.ok(body.indexOf('door-skip')<body.indexOf('door-room')&&body.indexOf('door-skip')<body.indexOf('door-panel'),'skip link is first in the opening');
 assert.ok(page.indexOf('<DoorOpening')<page.indexOf('lit-stage'),'and the opening is first on the page');
 assert.match(door,/className="door-skip" href="#work"/);assert.match(door,/>Skip to work</);
 assert.match(door,/aria-label="Slide the door open"/);
 assert.match(door,/e\.detail===0\|\|reduced/);
 assert.match(door,/!g\.moved\|\|shouldCommit/);
 assert.match(door,/if\(reduced\)\{st\.mode='done';finish\(null\);return;\}/);
 assert.match(css,/\.door-panel \{[^}]*touch-action:none/);
 // touch-action:none is on the door and its handle only, never the page.
 for(const rule of css.match(/[^{}]+\{[^{}]*touch-action:none[^{}]*\}/g))assert.match(rule,/^\s*\.door-(panel|handle)/);
 // No canvas, WebGL or GSAP in the opening.
 for(const bad of ['gsap','<canvas','getContext','three'])assert.ok(!door.includes(bad),bad);
 // Deep links (sections, activity pages, the résumé) never see the door.
 assert.match(page,/useState\(\(\)=>!\(location\.hash&&location\.hash!=='#top'\)\)/);
 assert.match(page,/const showDoor=door&&!route/);
});

test('one lit line, one accent, four places in the agreed order',()=>{
 assert.equal(page.match(/className="lit-edge"/g).length,1);
 assert.equal(css.match(/--lit-edge:/g).length,1,'the accent is defined once');
 assert.match(css,/MOOD BOARD TOKENS/);
 const hexes=new Set((css.match(/#[0-9a-f]{6}\b/gi)||[]).map(h=>h.toLowerCase()));
 for(const old of ['#d5ed85','#102522','#ffd746'])assert.ok(!hexes.has(old),old);
 assert.ok(!/Instrument Serif|Manrope|@import/.test(css));
 assert.ok(!/Roll the film|viewfinder/i.test(page+door));
 const order=[...page.matchAll(/\{id:'([\w-]+)',n:(\d)/g)].map(m=>`${m[1]}:${m[2]}`);
 assert.deepEqual(order,['story:2','chapter-3:3','chapter-4:4','chapter-5:5']);
 for(const text of ['Before websites and ads, there was the front desk.','More than 200 students came.','a place to show its runways, photography, and creative work.','I co-founded Bayu Consulting'])assert.ok(page.includes(text),text);
 assert.ok(!/position:sticky/.test(css),'nothing is pinned');
 assert.ok(!/preventDefault\(\)[^;]*wheel|addEventListener\('wheel'/.test(page),'the scroll is never taken over');
 assert.match(page,/localStorage\.getItem\(SIGN_KEY\)==='1'/);
});

// v31: the look comes from the FAST brand kit and mood board (refs/fast-moodboard-brandkit.png).
const companion=fs.readFileSync(new URL('../src/PunchCompanion.jsx',import.meta.url),'utf8');
test('mood board look: four swatches, red as the one accent, the kit\'s four typefaces, no amber left',()=>{
 for(const token of ['--lit-black:#000000','--lit-grey:#d9d9d9','--lit-edge:#a61c12','--lit-pink:#f4b6b6'])assert.ok(css.includes(token),token);
 const hexes=new Set((css.match(/#[0-9a-f]{6}\b/gi)||[]).map(h=>h.toLowerCase()));
 for(const amber of ['#ffa53a','#f7f4ee','#0b0b0b','#6a5646'])assert.ok(!hexes.has(amber),amber);
 assert.ok(!/sunset amber|Barlow|DM Sans|Iowan/i.test(css));
 for(const face of ["'Bootzy TM'","'Prata'","'IM Fell English'","'Helvetica Neue'"])assert.ok(css.includes(face),face);
 // Bootzy is tracked at 3% wherever it is used, as in the brand kit.
 assert.match(css,/--lit-track:\.03em/);
 for(const rule of css.match(/[^{}]+\{[^{}]*font-family:var\(--lit-display\)[^{}]*\}/g))assert.match(rule,/letter-spacing:var\(--lit-track\)/);
 // Self-hosted, in the way FAST loads Bootzy: @font-face that tries the installed copy first.
 assert.equal(css.match(/@font-face \{/g).length,4);
 // Display-size words use Anton (OFL, self-hosted), sharp and condensed like the board's Helmut Lang page.
 assert.match(css,/font-family:'Anton';src:local\('Anton'\),local\('Anton-Regular'\),url\('\/assets\/fonts\/anton-regular\.woff2'\)/);
 assert.match(css,/\.lit-site \.lit-name \{font-family:var\(--lit-poster\)/);
 assert.match(css,/font-family:'Bootzy TM';src:local\('Bootzy TM'\),local\('BootzyTM'\),url\('\/assets\/fonts\/BootzyTM\.ttf'\)/);
 for(const file of ['BootzyTM.ttf','prata-regular.woff2','im-fell-english-italic.woff2','OFL-Prata.txt','OFL-IM-Fell-English.txt','anton-regular.woff2','OFL-Anton.txt'])assert.ok(fs.existsSync(new URL(`../public/assets/fonts/${file}`,import.meta.url)),file);
});

test('editorial devices from the board are on the page, with nothing pinned',()=>{
 for(const cls of ['lit-over','lit-note','lit-print','lit-sheet','lit-columns','lit-cutout'])assert.ok(page.includes(`"${cls}`)||page.includes(`${cls} `),cls);
 assert.match(css,/\.lit-columns \{[^}]*columns:3[^}]*text-align:justify/);
 assert.equal(page.match(/const sheet=\[([\s\S]*?)\n\];/)[1].match(/\n \[/g).length,12,'twelve thumbnails');
 assert.equal(page.match(/const prints=\[([\s\S]*?)\n\];/)[1].match(/\{id:/g).length,6,'six prints');
 // Still one place for each of the new sections, and they keep the storyline numbering.
 // Prints and Notes are their own beats, so Bayu's line (chapter 5) never fires on them.
 assert.match(page,/id="prints" data-chapter-start="6" data-story-chapter="6"/);assert.match(page,/id="notes" data-chapter-start="7" data-story-chapter="7"/);
 assert.match(page,/id="contact" data-chapter-start="8" data-story-chapter="8"/);
});

test('known issues stay fixed',()=>{
 // The lettering on the glass fades as the door opens, so the name is never shown twice.
 assert.match(door,/title\.current\.style\.opacity=Math\.max\(0,1-gap\//);
 assert.match(door,/<div ref=\{title\} className="door-title">/);
 // A place's action plays once per visit.
 assert.match(companion,/if\(actedChapters\.current\.has\(ch\.n\)\)return false;/);
 assert.match(companion,/actedChapters\.current\.add\(ch\.n\);/);
 // Phones get a chapter indicator instead of losing the rail.
 assert.ok(!/\.lit-rail \{display:none\}/.test(css));
 assert.match(page,/className="lit-rail-now"/);
 // Contact: the links come before the line Punch stands on, with a clear band between.
 const contact=page.slice(page.indexOf('className="lit-contact"'));
 assert.ok(contact.indexOf('lit-links')<contact.indexOf('lit-perch'));
 assert.match(css,/\.lit-perch \{padding-top:clamp\(92px/);
 // The portrait lives in the copy grid (never absolutely placed over the name) and is not a perch.
 assert.ok(!/\.lit-portrait \{[^}]*position:absolute/.test(css));
 assert.ok(!/lit-portrait"[^>]*data-punch-surface/.test(page));
 // Punch's panel and the activity pages are restyled from the same tokens.
 assert.match(css,/html\.lit-root \.punch-control-panel \{/);
 assert.match(css,/\.lit-page \{background:var\(--lit-black\)/);
});
