import test from 'node:test';
import assert from 'node:assert/strict';
import {rigMarkup,plushMarkup,poseTransforms,PARTS,VIEW,HELD} from '../src/punchRig.js';
import {spritePose,smoothPose,flipPose,walkPose,hugPose,sitPose,MOVES} from '../src/punchPoses.js';

test('the puppet has every named part, and ids are unique per drawing',()=>{
 const a=rigMarkup('a'),b=rigMarkup('b');
 for(const part of PARTS)assert.ok(a.includes(`data-part="${part}"`),part);
 assert.ok(a.includes('id="punch-fluff-a"')&&b.includes('id="punch-fluff-b"'));
 assert.ok(!b.includes('punch-fluff-a'),'a second drawing never points at the first one\'s filter');
 // Feet stand on y = 0, the bottom centre of the box: the engine's foot anchor.
 assert.equal(VIEW.x+VIEW.w/2,0);assert.equal(VIEW.y+VIEW.h,0);
 assert.ok(plushMarkup('p').includes('plush-fluff-p'));
});

test('pose transforms are plain CSS, and the plush only shows when he has it',()=>{
 const t=poseTransforms({facing:-1,lean:10,armFront:-62,eyesOpen:0,smile:true});
 assert.equal(t.flip,'scaleX(-1)');
 assert.match(t.whole,/rotate\(10\.00deg\)/);
 assert.equal(t.armFront,'rotate(-62.00deg)');
 assert.equal(t.eyes,'scaleY(0.08)','closed eyes never collapse to nothing');
 assert.equal(t.plush,null);
 assert.match(poseTransforms({plush:'hug'}).plush,new RegExp(`translate\\(${HELD.hug.x}px`));
 for(const v of Object.values(poseTransforms({lean:NaN,bob:undefined})))if(v)assert.ok(!String(v).includes('NaN'));
});

test('every old sprite request becomes a Punch pose',()=>{
 // Walk frames swing the legs through a full stride.
 const legs=[0,2,4,6].map(frame=>spritePose({walking:true,frame}).legFront);
 assert.ok(Math.max(...legs)>20&&Math.min(...legs)<-20);
 // Asleep (wake-sheet frames 0 to 2): eyes closed; sitting frames sit.
 assert.equal(spritePose({frame:0}).eyesOpen,0);
 assert.equal(spritePose({frame:12}).legFront,sitPose().legFront);
 // Actions: hanging or falling has both arms up; the camera is held to the face.
 assert.ok(spritePose({action:'swing'}).armFront<-120);
 assert.ok(spritePose({action:'camera'}).armFront<-80);
 assert.ok(spritePose({action:'portal'}).squash>0,'take-off and landing crouch');
 assert.ok(spritePose({action:'bow',actionProgress:.6}).lean>20);
 // Standing passes the engine's head tilt through.
 assert.ok(spritePose({standing:true,head:10}).head>10);
 // Every Punch move has a pose.
 for(const move of MOVES)assert.ok(spritePose({move,moveProgress:.5}),move);
});

test('picked up he dangles; calm (pause, reduced motion) he hugs his plush and holds still',()=>{
 const held=spritePose({dragging:true,swing:15,walking:true,frame:3});
 assert.ok(held.armFront<-150&&held.armBack<-150,'arms up, held under the arms');
 const a=spritePose({calm:true},1),b=spritePose({calm:true},7.3);
 assert.equal(a.plush,'hug');
 assert.equal(a.lean,b.lean,'no rocking when calm');
 assert.ok(a.eyesOpen<1,'soft eyes');
});

test('with his plush he hugs it at rest and tucks it under an arm on the move',()=>{
 assert.equal(spritePose({frame:12,withPlush:true}).plush,'hug');
 assert.equal(spritePose({frame:0,withPlush:true}).plush,'hug');
 assert.equal(spritePose({frame:0,withPlush:true}).eyesOpen,0,'still asleep while hugging');
 const walking=spritePose({walking:true,frame:2,withPlush:true});
 assert.equal(walking.plush,'tote');
 assert.ok(walking.armFront<=-18&&walking.armFront>=-40,'one arm stays round the plush');
 assert.equal(spritePose({walking:true,frame:2}).plush,undefined);
 assert.equal(spritePose({move:'hug'}).plush,'hug');
});

test('the backflip is one clean backwards turn, and he does not spin back after it',()=>{
 assert.ok(Object.is(flipPose(0).lean+0,0));
 assert.ok(flipPose(.5).bob<-30,'he leaves the ground');
 assert.equal(flipPose(1).lean,-360);
 let pose=null;
 for(let k=0;k<=1;k+=.05)pose=smoothPose(pose,flipPose(k),1/60);
 assert.equal(pose.lean,-360);
 const after=smoothPose(pose,{lean:0},1/60);
 assert.ok(Math.abs(after.lean)<1,`carries on upright (${after.lean})`);
});

test('smoothing eases joints but closes eyes at once',()=>{
 const next=smoothPose({legFront:0,eyesOpen:1},{legFront:40,eyesOpen:.1},1/60);
 assert.ok(next.legFront>0&&next.legFront<40);
 assert.equal(next.eyesOpen,.1);
 const walk=walkPose(Math.PI/2);assert.ok(walk.legFront>25);
 assert.ok(hugPose(0,{still:true}).armFront<-50,'arms wrap round the plush');
});

import {shouldUseFluff,stripFluff} from '../src/punchRig.js';

test('the fur filter is skipped on data-saving, slower or reduced-motion devices',()=>{
 assert.equal(shouldUseFluff({cores:8,memory:8}),true);
 assert.equal(shouldUseFluff({}),true,'unknown cores and memory do not count against him');
 assert.equal(shouldUseFluff({cores:4,memory:8}),false);
 assert.equal(shouldUseFluff({cores:8,memory:4}),false);
 assert.equal(shouldUseFluff({cores:8,memory:2}),false);
 assert.equal(shouldUseFluff({cores:12,memory:undefined}),true);
 assert.equal(shouldUseFluff({cores:12,memory:8,reducedData:true}),false);
 assert.equal(shouldUseFluff({cores:12,memory:8,reducedMotion:true}),false);
 const plain=rigMarkup('z',{fluff:false});
 assert.ok(!plain.includes('filter'),'plain shapes, no filter left');
 for(const part of PARTS)assert.ok(plain.includes(`data-part="${part}"`),part);
 assert.equal(stripFluff(rigMarkup('z')),plain);
 assert.ok(!plushMarkup('w',{fluff:false}).includes('filter'));
});
