import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {CHAPTERS,startStory} from './storyline.js';
import './story.css';

gsap.registerPlugin(ScrollTrigger);

// Scenes for the storyline. Every prop is drawn with CSS in story.css, in the
// comic city's ink, cream, sun, sky and red. Props Punch can use carry
// data-punch-surface (ledge, bar, rope, sign) and a data-punch-beat id.

const beat=(id,surface,label)=>({'data-punch-beat':id,'data-punch-surface':surface,...(label?{'aria-label':label}:{})});

// A row of comic towers; `seed` varies heights so each scene's skyline differs.
export function Skyline({seed=1,count=9,tone='far'}){
 let s=seed*9301;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 return <div className={`st-skyline is-${tone}`} aria-hidden="true">{Array.from({length:count},(_,i)=><span key={i} style={{'--h':`${30+Math.round(r()*55)}%`,'--w':`${7+Math.round(r()*6)}%`}} className={`fill-${['cream','sky','sun','red','cream'][i%5]}`}/>)}</div>;
}

function Awning({id,label,color='red'}){
 return <div className={`st-awning is-${color}`} {...beat(id,'ledge',`${label} awning`)}><span>{label}</span></div>;
}
function HangingSign({id,text,small,tone='sun'}){
 return <div className={`st-hang is-${tone}`}>
  <i className="st-hang-bar" {...beat(`${id}-bar`,'bar','sign bar')}/>
  <i className="st-hang-rope l"/><i className="st-hang-rope r"/>
  <div className="st-hang-board" {...beat(id,'sign',text)}><b>{text}</b>{small&&<small>{small}</small>}</div>
 </div>;
}
function Lamp({id}){
 return <div className="st-lamp" aria-hidden="true"><i className="st-lamp-post"/><i className="st-lamp-arm" {...beat(id,'bar','lamp arm')}/><i className="st-lamp-light"/></div>;
}
function Rope({id,label='rope'}){
 return <i className="st-rope" {...beat(id,'rope',label)}/>;
}

const SCENES={
 // Chapter 2: the family salon on a city street.
 salon:()=><>
  <div className="st-store">
   <Awning id="ch2-awning" label="SUNSET NAILS"/>
   <div className="st-window"><span className="st-desk" {...beat('ch2-desk','ledge','front desk')}/><span className="st-open">OPEN</span></div>
   <div className="st-door"/>
  </div>
  <HangingSign id="ch2-sign" text="SINCE 2018" small="Mesa, AZ"/>
  <Lamp id="ch2-lamp"/>
 </>,
 // Chapter 3: a stage with curtains and a banner on ropes.
 stage:()=><>
  <div className="st-curtain l"/><div className="st-curtain r"/>
  <div className="st-banner"><Rope id="ch3-rope-l" label="banner rope"/><Rope id="ch3-rope-r" label="banner rope"/><div className="st-banner-cloth" {...beat('ch3-banner','sign','Golden Summit banner')}>CAREER DAY</div></div>
  <div className="st-stage" {...beat('ch3-stage','ledge','stage edge')}/>
  <div className="st-seats" aria-hidden="true">{Array.from({length:14},(_,i)=><i key={i}/>)}</div>
 </>,
 // Chapter 6: three shops, one for each thing I do.
 street:()=><div className="st-shops">
  {[['WEBSITES','sky'],['BRAND','sun'],['EVENTS','red']].map(([t,c],i)=><div key={t} className="st-shop"><Awning id={`ch6-awning-${i+1}`} label={t} color={c}/><div className="st-shop-window"/></div>)}
  <Lamp id="ch6-lamp"/>
 </div>,
 // Chapter 7: a rooftop at dusk with string lights and a sign.
 rooftop:()=><>
  <div className="st-lights" {...beat('ch7-lights','rope','string lights')}>{Array.from({length:12},(_,i)=><i key={i} style={{'--i':i}}/>)}</div>
  <HangingSign id="ch7-sign" text="SAY HI!" tone="red"/>
  <div className="st-roof" {...beat('ch7-roof','ledge','roof edge')}/>
  <div className="st-mailbox" aria-hidden="true"><i/></div>
 </>,
};

// A chapter opener: full-bleed scene, a title card that slams in, one line
// of narration in caption boxes, and a transition from the chapter before
// (panel split, iris wipe or page turn).
export function ChapterOpener({n,children}){
 const c=CHAPTERS[n],root=useRef(null);
 useLayoutEffect(()=>{
  const el=root.current;
  const ctx=gsap.context(()=>{
   const mm=gsap.matchMedia();
   mm.add('(prefers-reduced-motion: no-preference)',()=>{
    const scene=el.querySelector('.co-scene'),range={trigger:el,start:'top 92%',end:'top 18%',scrub:.6};
    if(c.transition==='split')gsap.fromTo(el.querySelectorAll('.co-split i'),{xPercent:0},{xPercent:k=>k?102:-102,ease:'power2.inOut',scrollTrigger:range});
    if(c.transition==='iris')gsap.fromTo(scene,{clipPath:'circle(6% at 50% 62%)'},{clipPath:'circle(75% at 50% 50%)',ease:'power2.in',scrollTrigger:range});
    if(c.transition==='turn')gsap.fromTo(scene,{rotateY:-80,transformOrigin:'0% 50%'},{rotateY:0,ease:'power2.out',scrollTrigger:range});
    el.querySelectorAll('[data-depth]').forEach(l=>{const d=+l.dataset.depth;gsap.fromTo(l,{y:-160*d},{y:160*d,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:true}});});
    const card=el.querySelector('.co-card'),caps=el.querySelectorAll('.co-caption');
    gsap.timeline({scrollTrigger:{trigger:el,start:'top 45%',toggleActions:'play none none reverse'}})
     .fromTo(card,{scale:2.6,rotate:-14,opacity:0},{scale:1,rotate:-2,opacity:1,duration:.55,ease:'back.out(2.2)'})
     .fromTo(caps,{y:30,rotate:k=>k%2?5:-5,opacity:0},{y:0,rotate:k=>k%2?1.5:-1.5,opacity:1,stagger:.18,duration:.45,ease:'back.out(2)'},'-=.1');
   });
  },root);
  return()=>ctx.revert();
 },[n]);
 const Scene=SCENES[c.scene]||(()=>null);
 return <section ref={root} id={c.anchor} className={`chapter-opener scene-${c.scene} tr-${c.transition}`} data-story-chapter={n} data-chapter-start={n} aria-labelledby={`chapter-${n}-title`}>
  <div className="co-scene">
   <div className="co-sky" aria-hidden="true"/>
   <div className="co-layer far" data-depth=".15"><Skyline seed={n*3} tone="far"/></div>
   <div className="co-layer near" data-depth=".35"><Skyline seed={n*7+1} count={7} tone="near"/></div>
   <div className="co-layer props" data-depth=".6"><Scene/></div>
  </div>
  {c.transition==='split'&&<div className="co-split" aria-hidden="true"><i/><i/></div>}
  <div className="co-text">
   <div className="co-card" {...beat(`ch${n}-title`,'ledge',`Chapter ${n} title card`)}>
    <span className="co-num">Chapter {n}</span>
    <h2 id={`chapter-${n}-title`}>{c.title}</h2>
   </div>
   <div className="co-narration">{c.narration.map((l,i)=><p key={i} className="co-caption">{l}</p>)}</div>
   {children}
  </div>
 </section>;
}

// The hero is chapter 1: a small title card and caption in the city's sky.
export function HeroChapterTag(){
 const c=CHAPTERS[1];
 return <div className="hero-chapter" data-story-chapter="1">
  <div className="co-card is-small" {...beat('ch1-title','ledge','Chapter 1 title card')}><span className="co-num">Chapter 1</span><b>{c.title}</b></div>
  <p className="co-caption">{c.narration[0]}</p>
 </div>;
}

// The comic-strip progress rail: one panel per chapter, tap to jump there.
export function StoryRail(){
 const [state,setState]=useState({chapter:1,chapterProgress:0});
 useEffect(()=>startStory(api=>setState(s=>s.chapter===api.chapter&&Math.abs(s.chapterProgress-api.chapterProgress)<.01?s:{chapter:api.chapter,chapterProgress:api.chapterProgress})),[]);
 return <nav className="story-rail" aria-label="Story chapters">
  <ol>{CHAPTERS.map(c=><li key={c.id} className={c.n===state.chapter?'is-current':c.n<state.chapter?'is-past':''}>
   <button type="button" onClick={()=>window.__punchStory?.goTo(c.n)} aria-current={c.n===state.chapter?'step':undefined} aria-label={`Chapter ${c.n}: ${c.title}`}>
    <span className={`sr-thumb ${c.thumb?'has-img':`glyph-${c.glyph}`}`} style={c.thumb?{backgroundImage:`url("${c.thumb}")`}:undefined} aria-hidden="true"/>
    <span className="sr-num" aria-hidden="true">{c.n}</span>
    {c.n===state.chapter&&<span className="sr-fill" aria-hidden="true" style={{transform:`scaleX(${state.chapterProgress.toFixed(3)})`}}/>}
    <span className="sr-label" aria-hidden="true">{c.short}</span>
   </button>
  </li>)}</ol>
 </nav>;
}
