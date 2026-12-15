import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MARKETING_ONLY,EMAIL} from '../src/siteConfig.js';
import {experience,experienceAll} from '../src/experience.js';
import {activityList,routeOf} from '../src/activities.js';
import {SOUND_NAMES,MIN_GAP,allowed,isEnabled,play} from '../src/sound.js';

test('marketing only hides the rest without deleting it',()=>{
 assert.equal(MARKETING_ONLY,true);
 const names=experience.flatMap(g=>g.items.map(i=>i.name));
 assert.deepEqual(names.sort(),['Bayu Consulting','Golden Summit Career Day','Sunset Nails','UX@Berkeley']);
 // Everything else is still in the data, just not shown.
 for(const hidden of ['Volleyball','Advanced Vocal Ensemble','Regeneron ISEF'])assert.ok(experienceAll.some(g=>g.items.some(i=>i.name===hidden)));
 // Activity pages route for what remains; hidden ones read as missing.
 for(const a of activityList)assert.equal(routeOf(`#/a/${a.slug}`).page,'activity');
 assert.equal(routeOf('#/a/volleyball').page,'missing');
});

test('one contact email everywhere',()=>{
 assert.equal(EMAIL,'jtavu3@gmail.com');
 for(const f of fs.readdirSync('src').filter(f=>/\.(jsx?|css)$/.test(f)))assert.ok(!fs.readFileSync(`src/${f}`,'utf8').includes('jtavu9@'),f);
});

test('the sound kit has every named sound, starts off and is rate limited',()=>{
 for(const n of ['step','climb','swing','leap','land','tent-open','wake','sit','pick-up','sleep','hover','click','section','showcase-1','showcase-2','showcase-3','intro'])assert.ok(SOUND_NAMES.includes(n),n);
 assert.equal(isEnabled(),false);play('click');// off: a silent no-op
 const last=new Map(),recent=[];
 assert.equal(allowed('hover',0,last,recent),true);
 assert.equal(allowed('hover',MIN_GAP.hover/2,last,recent),false);
 assert.equal(allowed('hover',MIN_GAP.hover+.01,last,recent),true);
 // No more than four sounds start in any quarter second.
 const l2=new Map(),r2=[];let ok=0;for(const n of ['click','step','land','leap','sit','wake'])if(allowed(n,1,l2,r2))ok++;
 assert.equal(ok,4);
 assert.equal(allowed('click',1.3,l2,r2),true);
});

test('the master level stays under about -18 dBFS',()=>{
 const src=fs.readFileSync('src/sound.js','utf8');
 const ceiling=+src.match(/PEAK_CEILING = ([\d.]+)/)[1];
 assert.ok(20*Math.log10(ceiling)<=-18,String(ceiling));
 assert.ok(!/new Audio\(|\.mp3|\.wav|\.ogg/.test(src));
});
