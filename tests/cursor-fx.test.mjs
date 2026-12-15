import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../src/CursorFx.jsx',import.meta.url),'utf8');
const mod=await import('data:text/javascript,'+encodeURIComponent(src.slice(src.indexOf('export const CURSOR_MODES'),src.indexOf('export function Banana'))));
const {cursorMode,BANANA_HOTSPOT,BANANA_PATHS}=mod;
const el=matches=>({closest:s=>matches.some(m=>s.includes(m))?{}:null});
test('the banana cursor changes state for what a click will do',()=>{
 assert.equal(cursorMode(el(['.canvas .object'])),'grab');
 assert.equal(cursorMode(el(['.punch-companion'])),'grab');
 assert.equal(cursorMode(el(['.intro-blind-pull'])),'grab');
 assert.equal(cursorMode(el(['.punch-plush'])),'grab');
 assert.equal(cursorMode(el(['button'])),'point');
 assert.equal(cursorMode(el(['[data-preview]'])),'point');
 assert.equal(cursorMode(el(['textarea'])),'text');
 // Punch standing on a link: grabbing him wins.
 assert.equal(cursorMode(el(['.punch-companion','button'])),'grab');
 assert.equal(cursorMode(el([])),'');assert.equal(cursorMode(null),'');
});
test('the banana is drawn in its 32 x 32 box with the hotspot at the stem tip',()=>{
 assert.deepEqual(BANANA_HOTSPOT,[3,3]);
 for(const d of Object.values(BANANA_PATHS)){const n=d.match(/-?\d+(\.\d+)?/g).map(Number);assert.ok(n.every(v=>v>=0&&v<=32),d);}
 // The stem path starts at the hotspot, so the tip is where clicks land.
 assert.ok(BANANA_PATHS.stem.startsWith(`M${BANANA_HOTSPOT[0]} ${BANANA_HOTSPOT[1]}`));
 // Pointer state peels it; the static reduced-motion cursor uses the same hotspot.
 const css=fs.readFileSync(new URL('../src/marketing.css',import.meta.url),'utf8');
 assert.match(css,/data-mode=point\] \.bn-peel/);
 assert.match(css,/prefers-reduced-motion:reduce\) and \(hover:hover\) and \(pointer:fine\)[\s\S]*cursor:url\([^)]*\) 3 3,auto/);
 assert.ok(src.includes('window.__banana={x,y'));
});
test('no cursor ring is left behind',()=>{
 assert.ok(!src.includes('cursor-ring'));
 const css=fs.readFileSync(new URL('../src/comic.css',import.meta.url),'utf8');
 assert.ok(!css.includes('.cursor-ring'));
});
