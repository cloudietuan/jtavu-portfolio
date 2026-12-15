import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILDINGS,REACH,layout,route,pathAt,stops,buildingAt,follow} from '../src/cityWorld.js';
test('nine buildings from John\'s life, laid left to right without overlap',()=>{
 const w=layout();assert.deepEqual(w.buildings.map(b=>b.id),['sunset','summit','bayu','maryvale','fast','apparel','prints','notes','contact']);
 for(let i=1;i<w.buildings.length;i++)assert.ok(w.buildings[i].x>=w.buildings[i-1].x+w.buildings[i-1].w);
 assert.ok(BUILDINGS.every(b=>b.title&&b.body&&b.href&&b.say));
});
test('the route is continuous: no teleporting between path samples',()=>{
 const r=route();let prev=pathAt(r,0);
 for(let s=.25;s<=r.length;s+=.25){const p=pathAt(r,s);const hy=q=>q.hands?q.y-REACH:q.y;assert.ok(Math.hypot(p.x-prev.x,hy(p)-hy(prev))<2.5,`jump at ${s}`);prev=p;}
});
test('he climbs Bayu, swings across and lands back on the street',()=>{
 const r=route(),modes=new Set();for(let s=0;s<=r.length;s+=1)modes.add(pathAt(r,s).mode);
 for(const m of ['walk','climb','swing','jump'])assert.ok(modes.has(m));assert.equal(pathAt(r,r.length).y,0);
});
test('every building has a stop in front of (or on) it',()=>{
 const r=route();for(const q of stops(r)){const p=pathAt(r,q.s);assert.equal(buildingAt(r.world,p.x)?.id,q.id);}
});
test('follow eases with a speed cap and arrives',()=>{
 let x=0;for(let i=0;i<60;i++)x=follow(x,100,1/60,90);assert.ok(x<=90.01);for(let i=0;i<600;i++)x=follow(x,100,1/60,90);assert.equal(x,100);
});
