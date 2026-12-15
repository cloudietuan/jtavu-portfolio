// Punch's long-term memory, kept in this browser's localStorage. Authored
// local behaviour, not an LLM and nothing leaves the device: it counts what he
// has practised and what the visitor has looked at, and turns that into skill
// levels, unlocked tricks and the small things he has built on the page.
// Pure functions take and return plain objects; load/save touch storage.

const KEY='jtavu-punch-memory-v1';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export const SKILLS=Object.freeze(['leap','hang','brachiate','climb','rope','tyre','build']);
// Unlocks: name -> what it needs. Checked after every practice or visit.
export const UNLOCKS=Object.freeze({
 chainSwing:{label:'chain swings',needs:m=>(m.practice.brachiate||0)>=3},
 bigLeap:{label:'big leaps',needs:m=>(m.practice.leap||0)>=5},
 fastClimb:{label:'quick climbing',needs:m=>(m.practice.climb||0)>=3},
 ropeSwing:{label:'rope swinging',needs:m=>(m.practice.climb||0)+(m.practice.rope||0)>=2},
 swingLeap:{label:'swing and leap',needs:m=>(m.practice.brachiate||0)>=5&&(m.practice.leap||0)>=3},
 buildSign:{label:'sign making',needs:m=>Object.values(m.projects).some(n=>n>=2)},
 buildShelf:{label:'shelf building',needs:m=>(m.practice.leap||0)+(m.practice.climb||0)>=6},
 buildNote:{label:'note writing',needs:m=>m.visits>=2||(m.practice.build||0)>=1},
 buildLookout:{label:'lookout building',needs:m=>(m.practice.build||0)>=2},
});

export function freshMemory(now=Date.now()){
 return {v:1,visits:0,firstSeen:now,lastSeen:now,places:{},projects:{},practice:{},unlocked:[],energy:1,mood:'calm',builds:[],seconds:0};
}
export function loadMemory(storage=globalThis.localStorage){
 try{const m=JSON.parse(storage?.getItem(KEY)||'null');if(m&&m.v===1)return {...freshMemory(),...m};}catch{}
 return freshMemory();
}
export function saveMemory(m,storage=globalThis.localStorage){try{storage?.setItem(KEY,JSON.stringify(m));}catch{}return m;}
export function forgetMemory(storage=globalThis.localStorage){try{storage?.removeItem(KEY);}catch{}return freshMemory();}

/** A new visit: count it, and let a long absence rest him (energy back up). */
export function startVisit(m,now=Date.now()){
 const away=(now-(m.lastSeen||now))/3600000;
 return {...m,visits:(m.visits||0)+1,lastSeen:now,energy:clamp((m.energy??1)+away*.2,.3,1)};
}
/** Practice makes perfect: 0 for a first try, about .5 after 6, about .9 after 20. */
export function skillLevel(m,skill){return 1-Math.exp(-(m.practice?.[skill]||0)/9);}
export function practise(m,skill){
 const practice={...m.practice,[skill]:(m.practice?.[skill]||0)+1};
 return checkUnlocks({...m,practice});
}
export function notePlace(m,id){if(!id)return m;const places={...m.places,[id]:(m.places?.[id]||0)+1};return {...m,places};}
export function noteProject(m,id){if(!id)return m;return checkUnlocks({...m,projects:{...m.projects,[id]:(m.projects?.[id]||0)+1}});}
/** Returns the memory with any newly earned unlocks, and `learned` listing them. */
export function checkUnlocks(m){
 const have=new Set(m.unlocked||[]),learned=[];
 for(const [name,u] of Object.entries(UNLOCKS))if(!have.has(name)&&u.needs(m)){have.add(name);learned.push(name);}
 return {...m,unlocked:[...have],learned};
}
export const knows=(m,name)=>(m.unlocked||[]).includes(name);
export const unlockLabel=name=>UNLOCKS[name]?.label||name;

// ---- Things he builds ----
// kinds: sign (points at a project the visitor keeps returning to), shelf (a
// new platform where he wanted to go), note (a sticky note), lookout (a small
// stack of crates to stand on). Each is pinned to a page element by id plus an
// offset in that element's box, so it stays put when the layout changes.
export const BUILD_KINDS=Object.freeze(['sign','shelf','note','lookout']);
export const MAX_BUILDS=6;
export function addBuild(m,build){
 const id=`b${Date.now().toString(36)}${Math.floor(Math.random()*1e4)}`;
 const builds=[...(m.builds||[]).filter(b=>!(b.kind===build.kind&&b.anchor===build.anchor)),{...build,id,at:Date.now()}].slice(-MAX_BUILDS);
 return {...m,builds,practice:{...m.practice,build:(m.practice?.build||0)+1}};
}
export function removeBuild(m,id){return {...m,builds:(m.builds||[]).filter(b=>b.id!==id)};}
/** What he would like to build next, if anything (never two of a kind running). */
export function nextBuild(m,{favouriteProject=null,wantedSpot=null,hasRoomForNote=false,random=Math.random}={}){
 const have=k=>(m.builds||[]).filter(b=>b.kind===k).length;
 const options=[];
 if(knows(m,'buildSign')&&favouriteProject&&!(m.builds||[]).some(b=>b.kind==='sign'&&b.target===favouriteProject))options.push({kind:'sign',target:favouriteProject,w:3});
 if(knows(m,'buildShelf')&&wantedSpot&&have('shelf')<2)options.push({kind:'shelf',spot:wantedSpot,w:2});
 if(knows(m,'buildNote')&&hasRoomForNote&&have('note')<2)options.push({kind:'note',w:1});
 if(knows(m,'buildLookout')&&wantedSpot&&have('lookout')<1)options.push({kind:'lookout',spot:wantedSpot,w:1.5});
 if(!options.length)return null;
 const total=options.reduce((s,o)=>s+o.w,0);let roll=random()*total;
 for(const o of options){roll-=o.w;if(roll<0)return o;}
 return options[options.length-1];
}
/** The project the visitor keeps coming back to (looked at twice or more). */
export function favouriteProject(m){
 let best=null;for(const [id,n] of Object.entries(m.projects||{}))if(n>=2&&(!best||n>best[1]))best=[id,n];
 return best?best[0]:null;
}
const NOTES=['Back soon. Gone swinging.','Good view from up here.','Ask John about this one.','I practised my swings today.','Hi again!'];
export function noteText(m,random=Math.random){
 if(m.visits>=3)return `Visit ${m.visits}! Nice to see you.`;
 return NOTES[Math.floor(random()*NOTES.length)];
}
