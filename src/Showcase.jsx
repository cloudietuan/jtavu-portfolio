import {useLayoutEffect,useRef} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {play} from './sound.js';
import './showcase.css';
import {STORYLINE} from './siteConfig.js';
import {CHAPTERS as STORY,registerShowcase} from './storyline.js';

gsap.registerPlugin(ScrollTrigger);

// The showcase right after the hero, built like the FAST site: one pinned
// stage, three chapters scrubbed by scroll. Each chapter has one huge word,
// one plain line and real project pictures that wipe in behind a mask with a
// little parallax. A 01/03 counter and a thin progress line keep your place.
// Phones (under 901px) and reduced motion get three stacked blocks instead.

export const CHAPTERS=[
 {id:'marketing',word:'MARKETING',line:'I get small businesses seen, and I get people in the room.',
  stat:{n:200,suf:'+',label:'students at Golden Summit'},
  cards:[
   {img:'/assets/golden-summit-poster.jpg',alt:'Golden Summit Career Day from the air',title:'Golden Summit Career Day',note:'15+ pros, 200+ students, one day',href:'#/a/golden-summit-career-day',ar:'16/9',size:'xl'},
   {img:'/assets/bayu-preview.jpg',alt:'The Bayu Consulting website',title:'Bayu Consulting',note:'Co-founder. Strategy and clients.',href:'#/a/bayu-consulting',ar:'8/5',size:'md'},
   {img:'/assets/apparel-front.jpg',alt:'Gibson Gladiators hoodie I designed',title:'JTAVU Apparel',note:'Brand design you can wear',href:'#project-apparel',ar:'4/3',size:'sm'},
  ]},
 {id:'ui',word:'UI AND UX',line:'I design pages that make sense the first time.',
  stat:{n:8,suf:' yrs',label:'on the salon’s brand'},
  cards:[
   {img:'/assets/sunset.webp',alt:'The Sunset Nails website',title:'Sunset Nails',note:'Brand, website and intake',href:'#project-sunset',ar:'16/9',size:'xl'},
   {img:'/assets/fast-berkeley.jpg',alt:'The FAST at Berkeley website homepage',title:'FAST at Berkeley',note:'Site I designed and built. UX@Berkeley client.',href:'https://fast-berkeley.vercel.app/',ar:'16/9',size:'md'},
  ]},
 {id:'builds',word:'BUILDS',line:'I build them too. Three sites, all live. Go click one.',
  stat:{n:3,suf:'',label:'sites live right now'},
  cards:[
   {img:'/assets/sunset.webp',alt:'sunsetnails.shop',title:'sunsetnails.shop',note:'Visit',href:'https://sunsetnails.shop/',ar:'16/9',size:'lg'},
   {img:'/assets/bayu-preview.jpg',alt:'bayuconsulting.lovable.app',title:'bayuconsulting.lovable.app',note:'Visit',href:'https://bayuconsulting.lovable.app/',ar:'16/10',size:'lg'},
   {img:'/assets/apparel.webp',alt:'jtavu.lovable.app',title:'jtavu.lovable.app',note:'Visit',href:'https://jtavu.lovable.app/',ar:'16/9',size:'lg'},
  ]},
];
const pad=n=>String(n).padStart(2,'0');
const ext=href=>href.startsWith('http')?{target:'_blank',rel:'noreferrer'}:{};

// Story props in the pinned stage, for Punch to use: bunting over the room,
// a hanging UX sign and a browser frame for the pages, a crane for the builds.
const pb=(id,surface,label)=>({'data-punch-beat':id,'data-punch-surface':surface,'aria-label':label});
function SceneProps({id}){
 if(id==='marketing')return <div className="sc-scene" data-depth="1"><div className="sc-bunting" {...pb('ch3-bunting','rope','bunting')}>{Array.from({length:11},(_,k)=><i key={k}/>)}</div></div>;
 if(id==='ui')return <div className="sc-scene" data-depth="1"><div className="sc-browser" {...pb('ch4-browser','ledge','browser window')}><i/><i/><i/></div><div className="sc-neon"><i className="sc-neon-bar" {...pb('ch4-sign-bar','bar','sign bar')}/><b {...pb('ch4-sign','sign','UX sign')}>UX</b></div></div>;
 if(id==='builds')return <div className="sc-scene" data-depth="1"><div className="sc-crane"><i className="sc-crane-mast"/><i className="sc-crane-jib" {...pb('ch5-jib','bar','crane arm')}/><i className="sc-crane-rope" {...pb('ch5-rope','rope','crane rope')}/><i className="sc-crane-hook"/></div><div className="sc-scaffold" {...pb('ch5-scaffold','ledge','scaffold plank')}/></div>;
 return null;
}

function Card({c,i}){
 const body=<div className="sc-mask" style={{'--ar':c.ar}}><img src={c.img} alt={c.alt} loading="lazy" decoding="async"/></div>;
 return <a className={`sc-card size-${c.size}`} style={{'--i':i}} href={c.href} {...ext(c.href)}>
  {body}
  <span className="sc-cap"><b>{c.title}</b><span>{c.note}{c.href.startsWith('http')&&<i aria-hidden="true"> ↗</i>}</span></span>
 </a>;
}

export function Showcase(){
 const root=useRef(null);
 useLayoutEffect(()=>{
  const el=root.current;
  // Edge to edge, like the in-person story.
  const ctx=gsap.context(()=>{
   const mm=gsap.matchMedia();
   mm.add('(prefers-reduced-motion: no-preference) and (min-width: 901px) and (min-height: 560px)',()=>{
    el.classList.add('is-pinned');
    const chapters=gsap.utils.toArray('.sc-chapter',el),count=el.querySelector('.sc-count b'),label=el.querySelector('.sc-label'),bar=el.querySelector('.sc-bar i');
    let current=-1;
    const setChapter=i=>{if(i===current)return;const first=current===-1;current=i;count.textContent=pad(STORYLINE?i+3:i+1);label.textContent=CHAPTERS[i].word;el.dataset.chapter=String(i+1);
     el.querySelectorAll('.sc-dots button').forEach((b,k)=>b.setAttribute('aria-current',k===i?'true':'false'));
     if(!first)play(`showcase-${i+1}`);
     // The viewfinder corners snap onto each new chapter.
     const vf=el.querySelector('.sc-viewfinder');if(vf){vf.classList.remove('is-snap');void vf.offsetWidth;vf.classList.add('is-snap');}
     const stat=chapters[i].querySelector('.sc-stat b');if(stat&&!stat.dataset.done){stat.dataset.done='1';const o={v:0},end=+stat.dataset.count,suf=stat.dataset.suffix;gsap.to(o,{v:end,duration:1.1,ease:'power2.out',onUpdate:()=>{stat.textContent=Math.round(o.v)+suf;}});}
    };
    gsap.set(chapters.slice(1),{autoAlpha:0});
    // Chapter one arrives while the stage scrolls up into place.
    const intro=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:el,start:'top 85%',end:'top 5%',scrub:.8}});
    const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:el,start:'top top',end:()=>'+='+innerHeight*(STORYLINE?4:3.2),pin:'.sc-stage',scrub:.8,invalidateOnRefresh:true,anticipatePin:1,
     onUpdate:s=>{bar.style.transform=`scaleX(${s.progress.toFixed(4)})`;setChapter(Math.min(2,Math.floor(s.progress*3*.999)));},
     onEnter:()=>setChapter(0)}});
    if(STORYLINE){registerShowcase(tl.scrollTrigger);window.dispatchEvent(new CustomEvent('jtavu:story-refresh'));}
    chapters.forEach((ch,i)=>{
     const at=i*10,letters=ch.querySelectorAll('.sc-word span'),cards=ch.querySelectorAll('.sc-card'),masks=ch.querySelectorAll('.sc-mask'),imgs=ch.querySelectorAll('.sc-mask img'),line=ch.querySelector('.sc-line'),stat=ch.querySelector('.sc-stat');
     // In: the word slides and scales in letter by letter, then the line, then the pictures wipe open.
     // Story chapters 4 and 5 open with a transition and a title card first.
     const story=STORYLINE&&i>0,t=i===0?intro:tl,a=i===0?0:at+(story?2.6:0);
     if(i>0)tl.set(ch,{autoAlpha:1},at);
     if(story){
      if(i===1)tl.fromTo(ch,{clipPath:'circle(0% at 72% 55%)'},{clipPath:'circle(150% at 72% 55%)',duration:1.5,ease:'power2.in'},at);
      else tl.fromTo(ch,{rotateY:-92,transformOrigin:'0% 50%'},{rotateY:0,duration:1.6,ease:'power2.out'},at);
      tl.set(chapters[i-1],{autoAlpha:0},at+1.7);
      const cc=ch.querySelector('.sc-chapcard'),caps=ch.querySelectorAll('.sc-chapcard .co-caption');
      tl.fromTo(cc,{scale:2.4,rotate:-14,opacity:0},{scale:1,rotate:-2,opacity:1,duration:.9,ease:'back.out(2)'},at+.7)
       .fromTo(caps,{y:30,opacity:0},{y:0,opacity:1,stagger:.2,duration:.5,ease:'back.out(2)'},at+1.3)
       .to(cc,{y:-60,scale:.7,opacity:0,duration:.8,ease:'power2.in'},at+3.4);
     }
     ch.querySelectorAll('[data-depth]').forEach(l=>tl.fromTo(l,{y:-50*+l.dataset.depth},{y:70*+l.dataset.depth,duration:10},at));
     t.fromTo(letters,{xPercent:i%2?-120:120,yPercent:30,scale:1.8,rotate:i%2?-8:8,opacity:0},{xPercent:0,yPercent:0,scale:1,rotate:0,opacity:1,stagger:.18,duration:2.4,ease:'power3.out'},a)
      .fromTo(line,{y:40,opacity:0},{y:0,opacity:1,duration:1.4,ease:'power2.out'},a+1.6)
      .fromTo(stat,{scale:.2,rotate:-30,opacity:0},{scale:1,rotate:-6,opacity:1,duration:1.2,ease:'back.out(2)'},a+2.2)
      .fromTo(masks,{clipPath:'inset(100% 0% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',stagger:.5,duration:2,ease:'power3.inOut'},a+1);
     if(CHAPTERS[i].id!=='builds')t.fromTo(cards,{y:120,rotate:(k)=>k%2?6:-6},{y:0,rotate:(k)=>[-2,2.5,-1.5][k%3],stagger:.5,duration:2.4,ease:'power3.out'},a+1);
     // BUILDS deals its three sites off one stack, like the deck on the FAST site.
     if(CHAPTERS[i].id==='builds'){const box=ch.querySelector('.sc-cards');
      tl.fromTo(cards,{x:k=>{const c=cards[k];return box.clientWidth/2-(c.offsetLeft+c.offsetWidth/2);},y:k=>box.clientHeight*.55-(cards[k].offsetTop+cards[k].offsetHeight/2)+k*-6,rotate:k=>[-14,8,-4][k]},{x:0,y:0,rotate:k=>[-2,2.5,-1.5][k],stagger:.9,duration:2.6,ease:'power3.inOut'},a+1.6);}
     tl.fromTo(imgs,{yPercent:-9,scale:1.18},{yPercent:9,scale:1.04,duration:9},at)
      .fromTo(cards,{'--lift':'0px'},{'--lift':'-30px',duration:6,stagger:.6},at+3);
     // Out: the word flies off, the pictures wipe shut upward.
     if(i<chapters.length-1)tl.to(letters,{xPercent:i%2?120:-120,opacity:0,scale:.7,stagger:.08,duration:1.6,ease:'power2.in'},at+7.6)
      .to(masks,{clipPath:'inset(0% 0% 100% 0%)',stagger:.2,duration:1.4,ease:'power2.in'},at+7.8)
      .to([line,stat],{opacity:0,y:-30,duration:1},at+7.8);
    });
    tl.to({},{duration:1},30);
    // The dots jump to a chapter.
    const dots=[...el.querySelectorAll('.sc-dots button')];
    const jump=e=>{const k=+e.currentTarget.dataset.k,st=tl.scrollTrigger,y=st.start+(st.end-st.start)*((k*10+4.5)/31);const lenis=window.__jtavuLenis;if(lenis)lenis.scrollTo(y);else window.scrollTo({top:y,behavior:'smooth'});};
    dots.forEach(b=>b.addEventListener('click',jump));
    return()=>{if(STORYLINE)registerShowcase(null);el.classList.remove('is-pinned');dots.forEach(b=>b.removeEventListener('click',jump));};
   });
   // Stacked blocks on phones: a light reveal per block (still none under reduced motion).
   mm.add('(prefers-reduced-motion: no-preference) and (max-width: 900px), (prefers-reduced-motion: no-preference) and (max-height: 559px)',()=>{
    gsap.utils.toArray('.sc-chapter',el).forEach((ch,i)=>{
     const st={trigger:ch,start:'top 78%'};
     gsap.from(ch.querySelectorAll('.sc-word span'),{yPercent:110,opacity:0,stagger:.05,duration:.7,ease:'back.out(1.6)',scrollTrigger:st});
     gsap.from(ch.querySelectorAll('.sc-mask'),{clipPath:'inset(100% 0% 0% 0%)',stagger:.12,duration:.9,ease:'power3.out',scrollTrigger:{trigger:ch,start:'top 65%'}});
     ScrollTrigger.create({trigger:ch,start:'top 55%',once:true,onEnter:()=>{play(`showcase-${i+1}`);const b=ch.querySelector('.sc-stat b');if(b){const o={v:0},end=+b.dataset.count,suf=b.dataset.suffix;gsap.to(o,{v:end,duration:1.1,ease:'power2.out',onUpdate:()=>{b.textContent=Math.round(o.v)+suf;}});}}});
    });
   });
  },root);
  const refresh=()=>ScrollTrigger.refresh();
  addEventListener('load',refresh);
  return()=>{removeEventListener('load',refresh);ctx.revert();};
 },[]);

 return <section id="showcase" className="showcase" ref={root} data-chapter="1" aria-labelledby="showcase-title">
  <h2 id="showcase-title" className="sr-only">Marketing, UI and UX, and builds</h2>
  <div className="sc-stage">
   <div className="sc-meta" aria-hidden="true">
    <span className="sc-count"><b>{STORYLINE?'03':'01'}</b> / {STORYLINE?'07':pad(CHAPTERS.length)}</span>
    <span className="sc-label">{CHAPTERS[0].word}</span>
    <span className="sc-bar"><i/></span>
    <span className="sc-dots">{CHAPTERS.map((c,k)=><button key={c.id} type="button" tabIndex={-1} data-k={k} aria-current={k===0?'true':'false'} aria-label={c.word}/>)}</span>
   </div>
   <div className="sc-viewfinder" aria-hidden="true"><i/><i/><i/><i/><span className="sc-rec">REC</span></div>
   {CHAPTERS.map((c,i)=>{const sc=STORY[i+3];return <article key={c.id} className={`sc-chapter sc-${c.id}`} data-story-chapter={STORYLINE?i+3:undefined} data-chapter-start={STORYLINE&&i>0?i+3:undefined} aria-label={STORYLINE?`Chapter ${i+3}: ${sc.title}`:`${pad(i+1)} of ${pad(CHAPTERS.length)}: ${c.word}`}>
    {STORYLINE&&<SceneProps id={c.id}/>}
    {STORYLINE&&i>0&&<div className="sc-chapcard"><div className="co-card" data-punch-beat={`ch${i+3}-title`} data-punch-surface="ledge" aria-label={`Chapter ${i+3} title card`}><span className="co-num">Chapter {i+3}</span><h3>{sc.title}</h3></div><div className="co-narration">{sc.narration.map((l,k)=><p key={k} className="co-caption">{l}</p>)}</div></div>}
    <p className="sc-num" aria-hidden="true">{STORYLINE?`Chapter ${i+3}`:`${pad(i+1)} / ${pad(CHAPTERS.length)}`}</p>
    <h3 className="sc-word" aria-label={c.word} style={{'--len':c.word.length}}>{[...c.word].map((ch,k)=><span key={k} aria-hidden="true">{ch===' '?' ':ch}</span>)}</h3>
    <p className="sc-line">{c.line}</p>
    <p className="sc-stat"><b data-count={c.stat.n} data-suffix={c.stat.suf}>{c.stat.n}{c.stat.suf}</b><span>{c.stat.label}</span></p>
    <div className="sc-cards">{c.cards.map((card,k)=><Card key={card.title+k} c={card} i={k}/>)}</div>
   </article>;})}
  </div>
 </section>;
}
