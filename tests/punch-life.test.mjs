import test from 'node:test';
import assert from 'node:assert/strict';
import {createLife,stepLife} from '../src/punchLife.js';
const run=(st,frame,secs,extra={},fps=60)=>{let o;for(let i=0;i<secs*fps;i++)o=stepLife(st,{frame,dt:1/fps,...extra});return o;};
test('a landing squashes, overshoots into a stretch, then settles (restrained)',()=>{
 const st=createLife(()=>.5);run(st,'leap-air',.5);let min=9,max=0,after=null;
 for(let i=0;i<60;i++){const o=stepLife(st,{frame:'land',dt:1/60});min=Math.min(min,o.sy);if(o.sy<1)after=true;if(after&&o.sy>max)max=o.sy;}
 assert.ok(min<.97&&min>=.91,`squash ${min}`);assert.ok(max>1,'overshoots');
 const end=run(st,'land',2);assert.ok(Math.abs(end.sy-1)<.005);
});
test('he breathes when holding a pose and keeps his volume',()=>{
 const st=createLife(()=>.5);const ys=[];for(let i=0;i<240;i++)ys.push(stepLife(st,{frame:'stand',dt:1/60}).sy);
 assert.ok(Math.max(...ys)-Math.min(...ys)>.01);const o=stepLife(st,{frame:'stand',dt:1/60});assert.ok(Math.abs(o.sx*o.sx*o.sy-1)<.002);
});
test('he leans toward a near cursor and lags behind a scroll, with no snap',()=>{
 const st=createLife(()=>.5);st.shiftAt=1e9;const a=run(st,'stand',2,{cursor:{dx:200,dy:-40}});assert.ok(a.rot>.8&&a.rot<6);
 const s2=createLife(()=>.5);s2.shiftAt=1e9;const first=stepLife(s2,{frame:'walk-1',dt:1/60,scrollV:1800});assert.ok(Math.abs(first.rot)<.5);
 assert.ok(run(s2,'walk-1',1,{scrollV:1800}).rot>2);
});
test('frame-rate independent and fully still for reduced motion',()=>{
 const a=createLife(()=>.5),b=createLife(()=>.5);const x=run(a,'land',.5,{},60),y=run(b,'land',.5,{},144);assert.ok(Math.abs(x.sy-y.sy)<.01);
 assert.deepEqual(stepLife(createLife(),{frame:'land',dt:1/60,still:true}),{sx:1,sy:1,rot:0});
});
