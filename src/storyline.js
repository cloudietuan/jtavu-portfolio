// The home page as one cartoon story told through Punch's city: eight
// chapters, each with a scene, a title card and one line of narration.
// This file owns the chapter list and the story API Punch reads:
//
//   window.__punchStory = {
//     chapter,          // current chapter number, 0 to 7 (0 = the intro is showing)
//     id, title,        // of the current chapter
//     progress,         // 0..1 through the whole home page
//     chapterProgress,  // 0..1 through the current chapter
//     chapters: [{n, id, title, el}],
//     beats: [{id, el, kind, chapter, label}],  // kind: ledge | bar | rope | sign
//     goTo(n),          // scroll to a chapter (0 replays the intro)
//   }
//
// Events on window:
//   'punch:chapter'  detail {chapter, id, title, previous, beats}  when the chapter changes
//   'punch:beat'     detail {id, el, kind, chapter, label}         when a beat first comes into view
//
// Beats are elements marked data-punch-beat="<id>" and
// data-punch-surface="ledge|bar|rope|sign": title cards and awnings are
// ledges to sit on, lamp arms and crane jibs are bars to swing on, ropes are
// for climbing, signs are for hanging off.

export const CHAPTERS=[
 {n:0,id:'wake',title:'Punch wakes up',short:'Wake up',narration:['Punch wakes up at home.'],thumb:null,glyph:'house'},
 {n:1,id:'city',title:'The city',short:'City',anchor:'top',narration:['This is the city. Every shop in it wants to be found.'],thumb:null,glyph:'city'},
 {n:2,id:'front-desk',title:'The front desk',short:'Front desk',anchor:'story',scene:'salon',transition:'split',narration:['It started at my family’s salon in 2018.','I was 10, selling fidget spinners in the store.'],thumb:'/assets/sunset.webp'},
 {n:3,id:'room',title:'Getting people in the room',short:'The room',anchor:'chapter-3',scene:'stage',transition:'iris',narration:['A good business still has to get people through the door.'],thumb:'/assets/golden-summit-poster.jpg'},
 {n:4,id:'pages',title:'Pages that make sense',short:'Pages',narration:['Then the screen. A page should make sense the first time.'],thumb:'/assets/fast-berkeley.jpg',transition:'iris'},
 {n:5,id:'builds',title:'Building it for real',short:'Builds',narration:['Sketches are cheap. I ship sites you can click.'],thumb:'/assets/bayu-preview.jpg',transition:'turn'},
 // 6 and 7 are the home page's Prints and Notes (PortfolioStory); each is its own beat.
 {n:6,id:'prints',title:'The prints',short:'Prints',anchor:'prints',scene:'street',transition:'turn',narration:['The work, hung up to dry.'],thumb:null,glyph:'shops'},
 {n:7,id:'notes',title:'Notes',short:'Notes',anchor:'notes',scene:'street',transition:'turn',narration:['What I’ve done, in a few columns.'],thumb:null,glyph:'shops'},
 {n:8,id:'say-hi',title:'Come say hi',short:'Say hi',anchor:'contact',scene:'rooftop',transition:'split',narration:['Your turn.','Tell me what you need.'],thumb:'/assets/hall/john-sm.jpg'},
];
export const chapterById=id=>CHAPTERS.find(c=>c.id===id);
export const SURFACES=['ledge','bar','rope','sign'];

/** Where each chapter starts, in page pixels. Pure apart from the DOM reads in `measure`. */
export function currentChapter(starts,y){
 let n=1;for(let i=1;i<starts.length;i++)if(Number.isFinite(starts[i])&&y>=starts[i])n=i;
 return n;
}

/** Progress through chapter n, 0..1, given the starts and the page end. */
export function chapterProgress(starts,n,y,end){
 const a=starts[n];let b=end;for(let i=n+1;i<starts.length;i++)if(Number.isFinite(starts[i])){b=starts[i];break;}
 return b>a?Math.min(1,Math.max(0,(y-a)/(b-a))):0;
}

// The pinned showcase tells chapters 3 to 5; it registers its ScrollTrigger here.
let showcase=null;
export function registerShowcase(st){showcase=st;}

function measure(){
 const y0=scrollY,vh=innerHeight;
 return CHAPTERS.map(c=>{
  if(c.n===0)return -Infinity;
  if(c.n===1)return 0;
  if((c.n===4||c.n===5)&&showcase&&showcase.vars?.pin){
   // Chapters 4 and 5 are thirds of the pinned stage.
   return showcase.start+(showcase.end-showcase.start)*((c.n-3)/3)-vh*.02;
  }
  const el=document.querySelector(`[data-chapter-start="${c.n}"]`);
  return el?el.getBoundingClientRect().top+y0-vh*.5:NaN;
 });
}

export function collectBeats(root=document){
 return [...root.querySelectorAll('[data-punch-beat]')].map(el=>({
  id:el.dataset.punchBeat,el,kind:el.dataset.punchSurface||'ledge',
  chapter:+(el.closest('[data-story-chapter]')?.dataset.storyChapter??-1),
  label:el.getAttribute('aria-label')||el.textContent.trim().slice(0,40),
 }));
}

/** Starts the tracker. Returns a cleanup. onChange(state) runs on every update. */
export function startStory(onChange){
 const api={chapter:-1,id:null,title:null,progress:0,chapterProgress:0,chapters:[],beats:[],goTo};
 window.__punchStory=api;
 let starts=[],queued=false,seen=new WeakSet();
 const io='IntersectionObserver' in window?new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting&&!seen.has(e.target)){seen.add(e.target);const b=api.beats.find(x=>x.el===e.target);if(b)window.dispatchEvent(new CustomEvent('punch:beat',{detail:b}));}},{threshold:.4}):null;
 const refresh=()=>{
  starts=measure();
  api.chapters=CHAPTERS.map(c=>({n:c.n,id:c.id,title:c.title,el:c.n===1?document.getElementById('top'):document.querySelector(`[data-chapter-start="${c.n}"]`)}));
  api.beats=collectBeats();
  if(io){io.disconnect();api.beats.forEach(b=>io.observe(b.el));}
  update();
 };
 const update=()=>{
  queued=false;
  const intro=document.documentElement.classList.contains('is-intro');
  const y=scrollY,end=document.documentElement.scrollHeight-innerHeight;
  const n=intro?0:currentChapter(starts,y);
  api.progress=intro?0:end>0?Math.min(1,y/end):0;
  api.chapterProgress=intro?0:chapterProgress(starts,n,y,Math.max(end,1));
  if(n!==api.chapter){
   const previous=api.chapter;api.chapter=n;api.id=CHAPTERS[n].id;api.title=CHAPTERS[n].title;
   document.documentElement.dataset.storyChapter=String(n);
   window.dispatchEvent(new CustomEvent('punch:chapter',{detail:{chapter:n,id:api.id,title:api.title,previous,beats:api.beats.filter(b=>b.chapter===n)}}));
  }
  onChange?.(api);
 };
 const onScroll=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
 const later=()=>setTimeout(refresh,60);
 refresh();
 const t1=setTimeout(refresh,600),t2=setTimeout(refresh,2000);
 addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',later);addEventListener('load',later);
 window.addEventListener('jtavu:story-refresh',later);
 const mo=new MutationObserver(()=>{const intro=document.documentElement.classList.contains('is-intro');if(intro!==(api.chapter===0))onScroll();});
 mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 function goTo(n){
  if(n===0){document.querySelector('.site-header .brand')?.click();return;}
  let top=0;
  if((n===4||n===5)&&showcase?.vars?.pin)top=showcase.start+(showcase.end-showcase.start)*((n-3)/3)+innerHeight*.25;
  else if(n>1){const el=document.querySelector(`[data-chapter-start="${n}"]`);if(!el)return;top=el.getBoundingClientRect().top+scrollY;}
  const lenis=window.__jtavuLenis,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(lenis&&!reduce)lenis.scrollTo(Math.max(0,top),{duration:1.4});else window.scrollTo({top:Math.max(0,top),behavior:reduce?'instant':'smooth'});
 }
 return()=>{clearTimeout(t1);clearTimeout(t2);io?.disconnect();mo.disconnect();removeEventListener('scroll',onScroll);removeEventListener('resize',later);removeEventListener('load',later);window.removeEventListener('jtavu:story-refresh',later);if(window.__punchStory===api)delete window.__punchStory;};
}
