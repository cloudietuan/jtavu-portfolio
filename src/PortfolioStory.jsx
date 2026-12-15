import {useCallback,useEffect,useRef,useState} from 'react';
import {ActivityPage,ResumePage} from './ActivityPage.jsx';
import {routeOf} from './activities.js';
import {CursorFx} from './CursorFx.jsx';
import {DoorOpening} from './DoorOpening.jsx';
import {PunchCompanion} from './PunchCompanion.jsx';
import {SoundToggle,useInterfaceSounds} from './SoundToggle.jsx';
import {BenchTools,Chair,CounterScene} from './StoreArt.jsx';
import {CHAPTERS,startStory} from './storyline.js';
import {EMAIL} from './siteConfig.js';
import './portfolio-story.css';

// Intrinsic sizes, so lazy pictures reserve their space before they load.
const SIZE={'/assets/sunset.webp':[1500,845],'/assets/golden-summit-poster.jpg':[1280,720],'/assets/fast-berkeley.jpg':[1440,813],'/assets/bayu-preview.jpg':[1200,750],'/assets/apparel-front.jpg':[721,560],'/assets/apparel-back.jpg':[392,401],'/assets/camera.webp':[480,480],'/assets/hall/most-likely-business-sm.jpg':[640,486],'/assets/hall/sunset-nails-top5-sm.jpg':[497,640]};
const dims=src=>{const d=SIZE[src];return d?{width:d[0],height:d[1]}:{};};

// One lit line through four places. The copy blocks and their order are the
// agreed ones; `kind` picks the composition, `role` is what the lit edge is
// in that place, `word` is the oversized type the picture sits inside.
const scenes=[
 {id:'story',n:2,kind:'salon',role:'Counter edge',short:'The salon',word:'Front desk',lines:['Mesa Arizona','Sunset Nails since 2018'],note:'The Sunset Nails home page. A six-person salon in Mesa, Arizona.',title:'The family salon',place:'Mesa, Arizona',image:'/assets/sunset.webp',alt:'Sunset Nails website',href:'#/a/sunset-nails',body:'Before websites and ads, there was the front desk. Helping with my family’s salon taught me how customers actually find a business and decide to come in.',punch:'This is where John learned to listen. I’ll mind the desk.'},
 {id:'chapter-3',n:3,kind:'room',role:'Aisle light',short:'The room',word:'200+',lines:['Golden Summit Career Day','Gilbert Arizona Nov 2025'],note:'Golden Summit Career Day, from the air. November 2025.',title:'A room full of possibilities',place:'Gilbert, Arizona',image:'/assets/golden-summit-poster.jpg',alt:'Golden Summit Career Day venue',href:'#/a/golden-summit-career-day',body:'My team built Golden Summit Career Day around a question: what would it be like for students to meet people doing the jobs they were curious about? More than 200 students came.',punch:'I saved you a seat. Look how many people showed up.'},
 {id:'chapter-4',n:4,kind:'runway',role:'Runway edge',short:'The runway',word:'Runway',lines:[],note:'The live FAST at Berkeley home page, as I designed and built it.',title:'A runway on the web',place:'UC Berkeley',image:'/assets/fast-berkeley.jpg',alt:'FAST at Berkeley website',href:'https://fast-berkeley.vercel.app/',body:'At UX@Berkeley, I researched, designed, and built a site that gives Fashion and Student Trends a place to show its runways, photography, and creative work.',punch:'John made them a runway. I’m practicing my walk.'},
 {id:'chapter-5',n:5,kind:'bench',role:'Edge of a sign',short:'The workshop',word:'Bayu',lines:['Consulting','Berkeley since 2026'],note:'The Bayu Consulting site. Free for the business, real work for the students.',title:'Building with other people',place:'UC Berkeley',image:'/assets/bayu-preview.jpg',alt:'Bayu Consulting website',href:'#/a/bayu-consulting',body:'I co-founded Bayu Consulting to help local businesses with marketing and websites. I lead client work and advise high school students as they take on real projects.',punch:'This is the workshop. I’m working on a sign of my own.'},
];

// The work as prints laid out on black. All black and white except one.
const prints=[
 {id:'sunset',title:'Sunset Nails',note:'Brand and website for the family salon. Mesa, Arizona, since 2018.',image:'/assets/sunset.webp',alt:'Sunset Nails home page',href:'#/a/sunset-nails'},
 {id:'summit',title:'Golden Summit Career Day',note:'200+ students and 15+ professionals in one day. November 2025.',image:'/assets/golden-summit-poster.jpg',alt:'Golden Summit Career Day from the air',href:'#/a/golden-summit-career-day'},
 {id:'apparel',title:'JTAVU Apparel',note:'Graphics and team identities, made to be worn.',image:'/assets/apparel-front.jpg',alt:'Black Gibson Gladiators hoodie design',href:'https://jtavu.lovable.app/'},
 {id:'fast',title:'FAST at Berkeley',note:'Designed and built at UX@Berkeley. It is live.',image:'/assets/fast-berkeley.jpg',alt:'FAST at Berkeley home page',href:'https://fast-berkeley.vercel.app/'},
 {id:'spartans',title:'Spartans hoodie',note:'The back print. The only one I left in colour.',image:'/assets/apparel-back.jpg',alt:'Spartans team hoodie design',href:'https://jtavu.lovable.app/'},
 {id:'bayu',title:'Bayu Consulting',note:'Co-founder. Website and brand for a club that works with local businesses.',image:'/assets/bayu-preview.jpg',alt:'Bayu Consulting home page',href:'#/a/bayu-consulting'},
];
// A contact sheet: twelve close crops of the same real pictures. [src, focus, zoom, alt]
const sheet=[
 ['/assets/sunset.webp','3% 18%',5.5,'Sunset Nails site, a hand close up'],
 ['/assets/hall/sunset-nails-top5-sm.jpg','50% 28%',1.5,'BusinessRate Top 5 2026 award for Sunset Nails'],
 ['/assets/sunset.webp','50% 42%',2.6,'Sunset Nails wordmark'],
 ['/assets/golden-summit-poster.jpg','48% 44%',2.6,'Career Day field from the air'],
 ['/assets/golden-summit-poster.jpg','92% 34%',2.8,'Career Day stands and car park'],
 ['/assets/fast-berkeley.jpg','36% 38%',2.3,'FAST wordmark, the F and A'],
 ['/assets/fast-berkeley.jpg','66% 58%',2.6,'FAST wordmark, at Berkeley'],
 ['/assets/bayu-preview.jpg','18% 34%',2,'Bayu Consulting wordmark'],
 ['/assets/bayu-preview.jpg','20% 92%',3,'Bayu Consulting site buttons'],
 ['/assets/apparel-front.jpg','50% 46%',1.5,'Gibson Gladiators hoodie, front'],
 ['/assets/apparel-back.jpg','42% 52%',1.3,'Spartans hoodie, back print'],
 ['/assets/hall/most-likely-business-sm.jpg','62% 40%',1.4,'Class of 2026 superlative: most likely to own their own business'],
];
// Every stop on the rail, in page order.
const stops=[...scenes.map(s=>({id:s.id,label:s.short})),{id:'prints',label:'Prints'},{id:'notes',label:'Notes'},{id:'contact',label:'Contact'}];
const two=n=>String(n).padStart(2,'0');


const SIGN_KEY='jtavu-sign-up';
const openPunch=()=>window.dispatchEvent(new CustomEvent('jtavu:punch-command',{detail:{command:'menu'}}));
const anchors={
 'project-sunset':'story',
 'project-bayu':'chapter-5',
 'project-apparel':'chapter-5',
 'showcase':'prints',
 'experience':'prints',
 'about':'top',
 'offer':'contact',
};
const sectionFor=id=>document.getElementById(anchors[id]||id);
const isReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollToId=id=>sectionFor(id)?.scrollIntoView({behavior:isReduced()?'instant':'smooth'});

// The lit edge: one fixed 2px line for the whole site. It sits on whichever
// place's anchor is nearest the middle of the screen and follows it exactly as
// the page scrolls; when the place changes it glides across to its new job.
// Nothing is pinned and the scroll is never touched.
function LitEdge(){
 const line=useRef(null),tag=useRef(null);
 useEffect(()=>{
  let raf=0,current=null,cur=null,from=null,blendAt=0;
  const reduced=isReduced();
  const pick=()=>{
   const mid=innerHeight*.56;let best=null,score=Infinity;
   for(const el of document.querySelectorAll('[data-lit-anchor]')){
    const b=el.getBoundingClientRect();if(!b.width)continue;
    const d=Math.abs(b.top-mid);if(d<score){score=d;best={el,x:b.left,y:b.top,w:b.width};}
   }
   return best;
  };
  const write=r=>{
   if(line.current)line.current.style.transform=`translate3d(${r.x.toFixed(1)}px,${(r.y-1).toFixed(1)}px,0) scaleX(${Math.max(1,r.w).toFixed(1)})`;
   if(tag.current)tag.current.style.transform=`translate3d(${Math.max(12,r.x+12).toFixed(1)}px,${(r.y+8).toFixed(1)}px,0)`;
  };
  const frame=now=>{
   raf=0;
   const t=pick();
   if(!t){if(line.current)line.current.style.opacity='0';if(tag.current)tag.current.style.opacity='0';return;}
   if(line.current)line.current.style.opacity='';if(tag.current)tag.current.style.opacity='';
   if(t.el!==current){
    current=t.el;from=cur&&!reduced?{...cur}:null;blendAt=now;
    if(tag.current)tag.current.textContent=t.el.dataset.litRole||'';
    // On the white spread the line is a plain red rule: no glow to stain the paper.
    if(line.current)line.current.dataset.on=t.el.dataset.litOn||'';
   }
   const k=from?Math.min(1,(now-blendAt)/520):1,e=1-Math.pow(1-k,3);
   cur=from&&k<1?{x:from.x+(t.x-from.x)*e,y:from.y+(t.y-from.y)*e,w:from.w+(t.w-from.w)*e}:{x:t.x,y:t.y,w:t.w};
   if(k>=1)from=null;
   write(cur);
   if(from)raf=requestAnimationFrame(frame);
  };
  const ask=()=>{if(!raf)raf=requestAnimationFrame(frame);};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);addEventListener('load',ask);
  const slow=setInterval(()=>{if(!document.hidden)ask();},700);// pictures arriving move the anchors
  ask();
  return()=>{cancelAnimationFrame(raf);clearInterval(slow);removeEventListener('scroll',ask);removeEventListener('resize',ask);removeEventListener('load',ask);};
 },[]);
 return <><i ref={line} className="lit-edge" data-lit-edge aria-hidden="true"/><span ref={tag} className="lit-edge-tag" aria-hidden="true"/></>;
}

// The first screen. Drawn twice at the same place: on the page, and (as
// `decor`, with nothing focusable or measurable in it) behind the door, so
// what the door reveals is exactly where the visitor ends up.
export function HeroInner({decor=false}){
 const Name=decor?'p':'h1';
 return <>
  <div className="lit-hero-wide" aria-hidden="true"><img src="/assets/hero-wide.jpg" alt="" width="1280" height="720" fetchPriority={decor?undefined:'high'} decoding="async"/></div>
  <CounterScene ledge={!decor} lit={decor}/>
  <div className="lit-hero-copy">
   <p className="lit-meta"><b>00</b><span>UC Berkeley · Economics and Data Science</span><i>Mesa, AZ to Berkeley, CA</i></p>
   <Name className="lit-name"><span>John</span> <span>Vu</span></Name>
   <p className="lit-lede">It started at the <em>front desk.</em></p>
   <p className="lit-intro">I’m John Vu. I got my start at my family’s nail salon. Now I build websites and marketing for people with something worth finding.</p>
   <a className="lit-button" href="#story" tabIndex={decor?-1:undefined}>Start at the salon <span aria-hidden="true">↘</span></a>
   <figure className="lit-portrait">
    <img src="/assets/hall/john.jpg" alt={decor?'':'John Vu'} width="1024" height="1024" fetchPriority={decor?undefined:'high'}/>
    <figcaption>John Vu. Berkeley, California.</figcaption>
   </figure>
  </div>
 </>;
}

// Type set straight onto the picture, like a campaign page.
function Over({scene}){
 return <div className="lit-over" aria-hidden="true"><b>{scene.word}</b>{scene.lines.map(line=><span key={line}>{line}</span>)}</div>;
}

function Place({scene,straight,signUp}){
 const local=scene.href.startsWith('#');
 return <section className={`lit-place lit-place--${scene.kind}`} id={scene.id} data-chapter-start={scene.n} data-story-chapter={scene.n} aria-labelledby={`${scene.id}-title`}>
  <div className="lit-art">
   {scene.kind==='runway'&&<img className="lit-full" src={scene.image} alt={scene.alt} {...dims(scene.image)} loading="lazy" decoding="async"/>}
   {(scene.kind==='salon'||scene.kind==='room')&&<figure className="lit-shot"><img src={scene.image} alt={scene.alt} {...dims(scene.image)} loading="lazy" decoding="async"/><Over scene={scene}/></figure>}
   {scene.kind==='room'&&<div className={`lit-chairs${straight?' is-straight':''}`} aria-hidden="true"><Chair/><Chair/><Chair askew/><Chair/></div>}
   {scene.kind==='bench'&&<><Over scene={scene}/><BenchTools/>
    <figure className={`lit-sign${signUp?' is-up':''}`} data-punch-surface="sign" data-punch-beat="bayu-sign"><img src={scene.image} alt={scene.alt} {...dims(scene.image)} loading="lazy" decoding="async"/><i aria-hidden="true"/><i aria-hidden="true"/></figure></>}
   <p className="lit-note">{scene.note}</p>
  </div>
  <div className="lit-anchor" data-lit-anchor data-lit-role={scene.role} data-punch-beat={`scene-${scene.id}`} data-punch-surface="ledge"/>
  <div className="lit-copy">
   <p className="lit-meta"><b>{two(scene.n-1)}</b><span>{scene.place}</span><i>{scene.role}</i></p>
   <h2 id={`${scene.id}-title`}>{scene.title}</h2>
   <div className="lit-body">
    <p>{scene.body}</p>
    <p className="lit-links"><a href={scene.href} {...(local?{}:{target:'_blank',rel:'noreferrer'})}>Explore the project <span aria-hidden="true">↗</span></a>
     {scene.n===5&&<a href="https://jtavu.lovable.app/" target="_blank" rel="noreferrer">See the JTAVU Apparel collection <span aria-hidden="true">↗</span></a>}</p>
    <p className="lit-punch-note"><strong>Punch</strong>{scene.punch}</p>
   </div>
  </div>
 </section>;
}

// The collage: white-bordered prints laid on black under the drying line, each
// with a small serif note, and a contact sheet of details beside them.
function Prints(){
 return <section className="lit-prints" id="prints" data-chapter-start="6" data-story-chapter="6" aria-labelledby="prints-title">
  <div className="lit-anchor" data-lit-anchor data-lit-role="Drying line" data-punch-beat="prints-line" data-punch-surface="ledge"/>
  <header className="lit-section-head">
   <p className="lit-meta"><b>05</b><span>Selected work</span><i>Drying line</i></p>
   <h2 id="prints-title">The work, <em>laid out.</em></h2>
  </header>
  <div className="lit-wall">
   {prints.map(p=>{const local=p.href.startsWith('#');return <figure key={p.id} className={`lit-print lit-print--${p.id}`}>
    <a href={p.href} {...(local?{}:{target:'_blank',rel:'noreferrer'})} aria-label={`${p.title}${local?'':' (opens in a new tab)'}`}><img src={p.image} alt={p.alt} {...dims(p.image)} loading="lazy" decoding="async"/></a>
    <figcaption><b>{p.title}</b>{p.note}</figcaption>
   </figure>;})}
   <figure className="lit-print lit-print--sheet">
    <ul className="lit-sheet">{sheet.map(([src,focus,zoom,alt],i)=><li key={i}><img src={src} alt={alt} {...dims(src)} loading="lazy" decoding="async" style={{objectPosition:focus,transformOrigin:focus,transform:`scale(${zoom})`}}/></li>)}</ul>
    <figcaption><b>Contact sheet</b>Twelve details from the same five projects.</figcaption>
   </figure>
  </div>
 </section>;
}

// One dense spread: justified columns beside a cut-out. The rule under the
// cut-out is a ledge, so the live Punch is the figure on the page when he is
// there. Every fact is from experience.js and projects.js.
function Notes(){
 return <section className="lit-notes" id="notes" data-chapter-start="7" data-story-chapter="7" aria-labelledby="notes-title">
  <p className="lit-meta"><b>06</b><span>Notes</span><i>The long version</i></p>
  <div className="lit-spread">
   <div className="lit-columns">
    <h2 id="notes-title">Notes from the <em>front desk</em></h2>
    <p>I have helped run my family’s six-person nail salon in Mesa, Arizona, since 2018. I worked on the logo, the website and the customer intake experience alongside the day-to-day operations of the business. That is where I learned how customers actually find a place and decide to come in.</p>
    <p>In November 2025 a five-student committee and I ran Golden Summit Career Day, a full-day career event for more than 200 students. We brought in 15+ professionals from places like Honeywell, Banner Health, Vanguard, AECOM and ASU, ran sessions across nine fields plus mock interviews, and collected feedback from 188 attendees.</p>
    <blockquote>“A look people remember and a reason to walk in.”</blockquote>
    <p>At Berkeley I co-founded Bayu Consulting, a student club that helps local small businesses get found online, free for the business. I lead strategy and client relations, and I designed and built the club’s website and brand system. Members work with real local businesses on websites, social media, digital ads and simple record-keeping.</p>
    <p>As a UX Engineer at UX@Berkeley I designed and built the live FAST at Berkeley site for the club’s client, FAST@Berkeley. I also still make things to wear: JTAVU Apparel is an ongoing collection of shirt graphics, class and team identities, and mockups carried through to printed pieces.</p>
    <p>I study Economics and Data Science at UC Berkeley, class of 2030. If you have something worth finding, I would like to hear about it.</p>
   </div>
   <figure className="lit-cutout">
    <img src="/assets/camera.webp" alt="A vintage black camera" width="480" height="480" loading="lazy" decoding="async"/>
    <div className="lit-anchor lit-plinth" data-lit-anchor data-lit-on="paper" data-lit-role="Page edge" data-punch-beat="notes-plinth" data-punch-surface="ledge"/>
    <figcaption>Fig. 1. The camera, and most days Punch.</figcaption>
   </figure>
  </div>
 </section>;
}

// Which stop the reader is in, for the rail. Reads seven rectangles per frame
// of scrolling; it never touches the scroll itself.
function useStop(active){
 const [at,setAt]=useState(-1);
 useEffect(()=>{
  if(!active)return;
  let raf=0;
  const read=()=>{raf=0;let n=-1;stops.forEach((s,i)=>{const el=document.getElementById(s.id);if(el&&el.getBoundingClientRect().top<=innerHeight*.5)n=i;});setAt(n);};
  const ask=()=>{if(!raf)raf=requestAnimationFrame(read);};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
  const slow=setInterval(()=>{if(!document.hidden)ask();},900);ask();
  return()=>{cancelAnimationFrame(raf);clearInterval(slow);removeEventListener('scroll',ask);removeEventListener('resize',ask);};
 },[active]);
 return at;
}

export function PortfolioStory(){
 useInterfaceSounds();
 const [hash,setHash]=useState(location.hash);
 const [,setChapter]=useState(1);
 const [paused,setPaused]=useState(false);
 const route=routeOf(hash);
 // Any hash (a section, an activity page, the résumé) goes straight in.
 const [door,setDoor]=useState(()=>!(location.hash&&location.hash!=='#top'));
 const [inside,setInside]=useState(()=>!door);// the live Punch is on the page
 const arrival=useRef(null);
 const [straight,setStraight]=useState(false);
 const [signUp,setSignUp]=useState(()=>{try{return localStorage.getItem(SIGN_KEY)==='1'}catch{return false}});
 const showDoor=door&&!route;
 const at=useStop(!route);

 useEffect(()=>{
  document.documentElement.classList.add('lit-root');
  return()=>document.documentElement.classList.remove('lit-root');
 },[]);
 useEffect(()=>{
  const change=()=>setHash(location.hash);
  window.addEventListener('hashchange',change);
  return()=>window.removeEventListener('hashchange',change);
 },[]);
 // While the door is up the page waits underneath it, at the top and still.
 useEffect(()=>{
  const root=document.documentElement;
  root.classList.toggle('is-intro',showDoor);
  if(showDoor){const was=history.scrollRestoration;try{history.scrollRestoration='manual'}catch{}window.scrollTo(0,0);return()=>{try{history.scrollRestoration=was}catch{}root.classList.remove('is-intro');};}
  return()=>root.classList.remove('is-intro');
 },[showDoor]);
 // A link to a page opened while the door is up skips the opening.
 useEffect(()=>{if(route&&door){setDoor(false);setInside(true);}},[route,door]);
 useEffect(()=>{
  if(route){window.scrollTo({top:0,behavior:'instant'});return;}
  const id=hash.slice(1);
  let frame=0;
  if(!showDoor)frame=requestAnimationFrame(()=>{
   if(id)sectionFor(id)?.scrollIntoView({behavior:'instant'});
   else window.scrollTo({top:0,behavior:'instant'});
  });
  const stop=startStory(api=>setChapter(api.chapter));
  return()=>{cancelAnimationFrame(frame);stop();};
 },[hash,showDoor,!!route]);
 // The set answers Punch: the crooked chair is straightened a moment after he
 // arrives at Golden Summit, and Bayu's sign goes up (and stays up next visit).
 useEffect(()=>{
  let t=0,wait=0;
  const up=()=>{setSignUp(true);try{localStorage.setItem(SIGN_KEY,'1')}catch{}};
  // Punch has started that place's action: answer it on his beat.
  const act=e=>{
   const n=e.detail?.chapter;clearTimeout(wait);clearTimeout(t);
   if(n===3)t=setTimeout(()=>setStraight(true),isReduced()?0:1500);
   if(n===5)t=setTimeout(up,isReduced()?0:650);
  };
  // If he is paused, asleep or elsewhere, the set still ends up right.
  const arrive=e=>{
   const n=e.detail?.chapter;clearTimeout(wait);
   if(n===3)wait=setTimeout(()=>setStraight(true),isReduced()?0:6000);
   if(n===5)wait=setTimeout(up,isReduced()?0:6000);
  };
  window.addEventListener('punch:act',act);window.addEventListener('punch:chapter',arrive);
  return()=>{clearTimeout(t);clearTimeout(wait);window.removeEventListener('punch:act',act);window.removeEventListener('punch:chapter',arrive);};
 },[]);

 const handoff=useCallback(point=>{arrival.current=point;setInside(true);},[]);
 const doorDone=useCallback(()=>setDoor(false),[]);
 const skip=useCallback(()=>{
  // The hash does the scrolling (the effect above), so it cannot be undone by it.
  arrival.current=null;setDoor(false);setInside(true);
  if(location.hash!=='#work')location.hash='#work';
  setTimeout(()=>document.getElementById('work')?.focus({preventScroll:true}),120);
 },[]);

 return <div className="lit-site">
  {showDoor&&<DoorOpening scene={<HeroInner decor/>} onHandoff={handoff} onDone={doorDone} onSkip={skip}/>}
  <div className="lit-stage" inert={showDoor&&!inside?true:undefined}>
   <a className="lit-skip" href="#work">Skip to work</a>
   <header className="lit-header">
    <a className="lit-brand" href="#top">John Vu</a>
    <nav aria-label="Main navigation"><a href="#story">Story</a><a href="#work">Work</a><a href="#contact">Contact</a></nav>
    <div className="lit-controls"><SoundToggle/>{!route&&<button type="button" data-punch-opener onClick={openPunch}>Punch</button>}</div>
   </header>
   {route?<div className="lit-page">{route.page==='resume'?<ResumePage/>:<ActivityPage slug={route.slug}/>}</div>:<>
    <LitEdge/>
    <nav className="lit-rail" aria-label="Story chapters">
     <p className="lit-rail-now" aria-hidden="true"><b>{two(at+1)}</b><i>/ {two(stops.length)}</i><span>{at<0?'Front desk':stops[at].label}</span></p>
     {stops.map((s,i)=><a key={s.id} href={`#${s.id}`} aria-label={`${two(i+1)} ${s.label}`} aria-current={i===at?'step':undefined}><b>{two(i+1)}</b><span>{s.label}</span></a>)}
    </nav>
    <main>
     <section className="lit-hero" id="top" data-chapter-start="1" data-story-chapter="1">
      <HeroInner/>
     </section>
     <div id="work" className="lit-work" tabIndex={-1}>
      {scenes.map(scene=><Place key={scene.id} scene={scene} straight={straight} signUp={signUp}/>)}
     </div>
     <Prints/>
     <Notes/>
     <section className="lit-contact" id="contact" data-chapter-start="8" data-story-chapter="8">
      <p className="lit-meta"><b>07</b><span>The next chapter</span><i>An open line</i></p>
      <h2>What are you <em>building?</em></h2>
      <p className="lit-links"><a className="lit-button" href={`mailto:${EMAIL}`}>Tell me about it <span aria-hidden="true">↗</span></a><a href="#/resume">Résumé</a><a href="https://www.linkedin.com/in/jtavu" target="_blank" rel="noreferrer">LinkedIn</a></p>
      {/* The line sits under the links with an empty band above it, so Punch
          stands in clear space and never on a link. */}
      <div className="lit-perch"><div className="lit-anchor" data-lit-anchor data-lit-role="An open line" data-punch-beat="contact-line" data-punch-surface="ledge"/></div>
     </section>
    </main>
    <footer className="lit-footer">
     <a href="#top">John Vu ↑</a>
     <p>Punch is an original illustration based on <a href="https://commons.wikimedia.org/wiki/File:Punch_the_Monkey_Ichikawa_City_Zoo_2026_2.png" target="_blank" rel="noreferrer">photographs by Daiei Onoguchi</a> (Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer license">CC BY-SA 4.0</a>), shared under the same licence. Not affiliated with Ichikawa City Zoological and Botanical Garden.</p>
    </footer>
   </>}
  </div>
  <CursorFx/>
  {inside&&<PunchCompanion active={!route} playground={false} arrival={arrival} paused={paused} onPausedChange={setPaused} navigate={scrollToId} onBuild={()=>window.__punchStory?.goTo(CHAPTERS.find(c=>c.id==='builds').n)}/>}
 </div>;
}
