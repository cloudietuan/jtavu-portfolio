import {useEffect,useLayoutEffect,useRef} from 'react';
import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';
import Lenis from 'lenis';
import {activityHref,activityBySlug} from './activities.js';
import {MARKETING_ONLY} from './siteConfig.js';

gsap.registerPlugin(ScrollTrigger,SplitText);

// The in-person story that opens the scroll portfolio. Its moves come from
// landonorris.com: a pinned message with sliding lines and a signature, words
// that light up, a sideways field log, and hand-drawn routes behind it all.
// Punch is untouched: he keeps doing what he already did on the page.

const href=slug=>activityHref?activityHref(slug):`#/a/${slug}`;
const MOMENTS_ALL=[
 {stamp:'Mesa, AZ · since 2018',title:'THE FRONT DESK',img:'/assets/sunset.webp',alt:'The Sunset Nails website',ar:'4/5',w:25,dy:8,rot:-3,text:'I started at my family’s salon at 10, selling fidget spinners. I still help run it.',link:'sunset-nails'},
 {quote:'It started at the front desk.',dy:-18},
 {stamp:'Sunset Nails · in store',title:'THE SURVEY',empty:'Photo coming: talking with customers at the salon',ar:'1/1',w:21,dy:-6,rot:2,text:'An in-store survey and competitor benchmarking turned into my Hinksey research paper.',link:'hinksey-labs'},
 {stamp:'GCA · Nov 2025',title:'GOLDEN SUMMIT',img:'/assets/golden-summit-poster.jpg',alt:'Golden Summit Career Day',ar:'16/11',w:32,dy:10,rot:-2,text:'We brought 15+ professionals from places like Honeywell, Vanguard and ASU to 200+ students.',link:'golden-summit-career-day'},
 {stamp:'Game days',title:'THE SIDELINE',img:'/assets/hall/varsity-volleyball-2026-sm.jpg',alt:'Varsity volleyball certificate',ar:'4/5',w:20,dy:-12,rot:3,text:'I run @gcamensvolleyball: game-day graphics, recaps and spotlights, 30K peak profile views.',link:'volleyball'},
 {quote:'A good business still has to get found.',dy:16},
 {stamp:'Berkeley · Fall 2026',title:'BEHIND THE CAMERA',empty:'Photo coming: shooting with Cal Baseball or Redline',ar:'4/3',w:26,dy:-4,rot:-2,text:'Content with the Cal Baseball media team and AAA’s media committee. I shoot for Redline too.',link:'cal-baseball'},
 {stamp:'Berkeley · now',title:'BAYU CONSULTING',img:'/assets/bayu-preview.jpg',alt:'The Bayu Consulting website',ar:'16/11',w:30,dy:9,rot:2,text:'I co-founded a student club that helps local businesses get found online, free for the business.',link:'bayu-consulting'},
];
const CREW_ALL=['Sunset Nails','Paletté','Bayu Consulting','SCRL','Cal Baseball media','AAA media committee','Redline','Hinksey Labs','JTAVU Apparel'];
const NUMS_ALL=[
 {n:200,suf:'+',label:'students at Golden Summit',note:'in one room'},
 {n:15,suf:'+',label:'professionals recruited',note:'face to face'},
 {n:30,suf:'K',label:'peak profile views',note:'@gcamensvolleyball'},
 {n:2018,suf:'',label:'first day at the front desk',note:'Sunset Nails, Mesa'},
];

// Marketing only (siteConfig.js): moments whose activity page is hidden drop
// out (the survey, the sideline, behind the camera) and the UI work joins.
const FAST_MOMENT={stamp:'UX@Berkeley',title:'FAST AT BERKELEY',img:'/assets/fast-berkeley.jpg',alt:'The FAST at Berkeley website',ar:'16/10',w:30,dy:-6,rot:-2,text:'I designed and built the FAST at Berkeley website for UX@Berkeley’s client. It’s live.',link:'ux-berkeley'};
const MOMENTS=MARKETING_ONLY?(()=>{const kept=MOMENTS_ALL.filter(m=>m.quote||activityBySlug(m.link));const at=kept.findIndex(m=>m.link==='bayu-consulting');kept.splice(at,0,FAST_MOMENT);return kept;})():MOMENTS_ALL;
const CREW=MARKETING_ONLY?['Sunset Nails','Bayu Consulting','Golden Summit','UX@Berkeley','FAST@Berkeley','JTAVU Apparel']:CREW_ALL;
const NUMS=MARKETING_ONLY?[...NUMS_ALL.filter(n=>n.n!==30),{n:3,suf:'',label:'sites live right now',note:'Sunset Nails, Bayu, JTAVU'}]:NUMS_ALL;

// Hand-drawn routes behind a section, drawn further as you scroll through it.
function Routes({color='#141414',seed=7}){
 const ref=useRef(null);
 useEffect(()=>{
  const cv=ref.current,cx=cv.getContext('2d'),host=cv.parentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W=0,H=0,routes=[],raf=0,on=false,progress=0;
  const build=()=>{const dpr=Math.min(1.5,devicePixelRatio||1);W=host.clientWidth;H=Math.min(host.clientHeight,innerHeight*1.2);cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';cx.setTransform(dpr,0,0,dpr,0,0);
   let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;routes=[];const n=W<700?5:8;
   for(let k=0;k<n;k++){const pts=[],a=[rnd()*6,rnd()*6,rnd()*6],f=[1.2+rnd()*1.6,2.4+rnd()*2.4,4+rnd()*3],y0=H*(k+.5)/n;
    for(let i=0;i<=120;i++){const t=i/120;pts.push([t*W*1.1-W*.05,y0+Math.sin(t*f[0]*Math.PI+a[0])*H*.09+Math.sin(t*f[1]*Math.PI+a[1])*H*.04+Math.sin(t*f[2]*Math.PI+a[2])*H*.015])}
    let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    routes.push({pts,len,ph:rnd()*6.28,main:k===Math.floor(n/2)})}};
  const draw=now=>{raf=on?requestAnimationFrame(draw):0;const t=reduce?0:now/1000;cx.clearRect(0,0,W,H);
   for(const r of routes){const wob=(x,y)=>y+Math.sin(t*.35+r.ph+x*.004)*6;cx.beginPath();r.pts.forEach(([x,y],i)=>i?cx.lineTo(x,wob(x,y)):cx.moveTo(x,wob(x,y)));
    const shown=r.main?progress:Math.min(1,.35+progress*1.2);cx.strokeStyle=color;cx.globalAlpha=r.main?.5:.14;cx.lineWidth=r.main?3:1.4;cx.lineCap='round';cx.setLineDash([r.len*shown,r.len]);cx.stroke();
    if(r.main&&shown>.01){const [x,y]=r.pts[Math.round(shown*(r.pts.length-1))];cx.setLineDash([]);cx.globalAlpha=1;cx.beginPath();cx.arc(x,wob(x,y),8,0,7);cx.fillStyle='#d7301f';cx.fill();cx.lineWidth=2.5;cx.stroke()}}
   cx.globalAlpha=1};
  build();
  const st=ScrollTrigger.create({trigger:host,start:'top bottom',end:'bottom top',onUpdate:s=>{progress=s.progress;if(reduce)draw(0)}});
  const io=new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on&&!raf)raf=requestAnimationFrame(draw)});io.observe(host);
  const ro=new ResizeObserver(build);ro.observe(host);
  return()=>{st.kill();io.disconnect();ro.disconnect();cancelAnimationFrame(raf)};
 },[color,seed]);
 return <canvas ref={ref} className="ip-routes" aria-hidden="true"/>;
}

export function InPersonStory({parts=['message','manifesto','log','crew','numbers'],messageId='story'}){
 const has=k=>parts.includes(k);
 const root=useRef(null);

 // Smooth scrolling for the whole home page, like landonorris.com. Touch keeps its native scroll.
 useEffect(()=>{
  // One Lenis for the whole home page, even when the story is split into chapters.
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||window.__jtavuLenis)return;
  const lenis=new Lenis({lerp:.1,anchors:false,allowNestedScroll:true});
  lenis.on('scroll',ScrollTrigger.update);
  const tick=t=>lenis.raf(t*1000);gsap.ticker.add(tick);gsap.ticker.lagSmoothing(0);
  window.__jtavuLenis=lenis;
  return()=>{gsap.ticker.remove(tick);lenis.destroy();delete window.__jtavuLenis};
 },[]);

 // Run edge to edge even though the portfolio column has side gutters.
 useLayoutEffect(()=>{
  const el=root.current;const fit=()=>{el.style.setProperty('--ip-shift','0px');const left=el.getBoundingClientRect().left;el.style.setProperty('--ip-shift',(-left)+'px')};
  fit();addEventListener('resize',fit);return()=>removeEventListener('resize',fit);
 },[]);

 useLayoutEffect(()=>{
  const ctx=gsap.context(()=>{
   const mm=gsap.matchMedia();
   mm.add({motion:'(prefers-reduced-motion: no-preference)',wide:'(min-width:901px)'},c=>{
    const {motion,wide}=c.conditions;if(!motion)return;
    const rowA=root.current.querySelector('.ip-row.a'),rowB=root.current.querySelector('.ip-row.b'),sig=root.current.querySelector('.ip-sig text');
    if(rowA)gsap.timeline({scrollTrigger:{trigger:'.ip-message',start:'top top',end:wide?'+=200%':'+=120%',pin:true,scrub:1,invalidateOnRefresh:true}})
     .fromTo(rowA,{x:()=>innerWidth*.1},{x:()=>-(rowA.scrollWidth-innerWidth*.6),ease:'none'},0)
     .fromTo(rowB,{x:()=>-(rowB.scrollWidth-innerWidth*.9)},{x:0,ease:'none'},0)
     .fromTo('.ip-polaroid',{rotate:-12,scale:.8,filter:'grayscale(1)'},{rotate:3,scale:1.05,filter:'grayscale(0)',ease:'none'},0)
     .fromTo(sig,{strokeDashoffset:1600},{strokeDashoffset:0,ease:'none',duration:.55},.3)
     .to(sig,{fillOpacity:1,duration:.15},.85);

    const wordsEl=root.current.querySelector('.ip-words');
    if(wordsEl){const words=new SplitText(wordsEl,{type:'words'});
    gsap.fromTo(words.words,{opacity:.12},{opacity:1,stagger:.1,ease:'none',scrollTrigger:wide?{trigger:'.ip-manifesto',start:'top top',end:'+=140%',pin:true,scrub:true}:{trigger:'.ip-words',start:'top 80%',end:'bottom 45%',scrub:true}});}

    root.current.querySelectorAll('.ip-split').forEach(h=>{const sp=new SplitText(h,{type:'lines',mask:'lines'});gsap.from(sp.lines,{yPercent:110,duration:.8,stagger:.08,ease:'power4.out',scrollTrigger:{trigger:h,start:'top 85%'}})});

    const items=gsap.utils.toArray('.ip-moment,.ip-quote');
    if(wide&&root.current.querySelector('.ip-track')){const track=root.current.querySelector('.ip-track');
     const reel=gsap.to(track,{x:()=>-(track.scrollWidth-innerWidth),ease:'none',scrollTrigger:{trigger:'.ip-log',start:'top top',end:()=>'+='+(track.scrollWidth-innerWidth),pin:true,scrub:1,invalidateOnRefresh:true}});
     gsap.to('.ip-log-head',{x:-240,opacity:.2,ease:'none',scrollTrigger:{trigger:'.ip-log',start:'top top',end:()=>'+='+innerWidth*.6,scrub:true}});
     items.forEach(m=>{const img=m.querySelector('.ip-ph img');
      if(img)gsap.fromTo(img,{xPercent:-12},{xPercent:0,ease:'none',scrollTrigger:{trigger:m,containerAnimation:reel,start:'left right',end:'right left',scrub:true}});
      gsap.from(m.querySelector('figure')||m,{rotate:14,y:80,opacity:0,duration:.8,ease:'back.out(1.6)',scrollTrigger:{trigger:m,containerAnimation:reel,start:'left 92%'}})})}
    else if(items.length)items.forEach(m=>gsap.from(m,{y:60,opacity:0,rotate:6,duration:.8,ease:'back.out(1.6)',scrollTrigger:{trigger:m,start:'top 90%'}}));

    if(root.current.querySelector('.ip-numbers'))gsap.utils.toArray('.ip-num').forEach((n,i)=>{const b=n.querySelector('b'),end=+b.dataset.count,suf=b.dataset.suffix,o={v:end>1000?end-8:0};
     gsap.timeline({scrollTrigger:{trigger:'.ip-numbers',start:'top 75%'}})
      .from(n,{y:80,rotate:i%2?4:-4,opacity:0,duration:.7,delay:i*.08,ease:'back.out(1.7)'},0)
      .to(o,{v:end,duration:1.4,ease:'power2.out',onUpdate:()=>{b.textContent=Math.round(o.v)+suf}},.1)});
   });
  },root);
  const refresh=()=>ScrollTrigger.refresh();
  window.addEventListener('load',refresh);document.fonts?.ready.then(refresh);
  return()=>{window.removeEventListener('load',refresh);ctx.revert()};
 },[]);

 return <div className="in-person" ref={root}>
  {has('message')&&<section id={messageId||undefined} className="ip-message" aria-label="A message from John">
   <div className="ip-rows" aria-hidden="true">
    <div className="ip-row a">FROM THE FRONT DESK ✦ TO THE FRONT ROW ✦ FROM THE FRONT DESK ✦</div>
    <div className="ip-row b">I’M THERE IN PERSON ✦ I’M THERE IN PERSON ✦ I’M THERE ✦</div>
   </div>
   <figure className="ip-polaroid"><span className="ip-tape"/><img src="/assets/hall/john-sm.jpg" alt="John Vu"/><figcaption>UC Berkeley ’30</figcaption></figure>
   <svg className="ip-sig" viewBox="0 0 640 220" aria-label="John Vu"><text x="20" y="160">John Vu</text></svg>
  </section>}

  {has('manifesto')&&<section className="ip-manifesto" aria-label="How I work">
   <Routes seed={11}/>
   {MARKETING_ONLY
    ?<p className="ip-words">Good marketing doesn’t start in a DM. It starts at the <em>front desk</em>, at the <em>career fair</em>, on the <em>homepage</em>. I talk to real people, then I design and build what they need.</p>
    :<p className="ip-words">Good marketing doesn’t start in a DM. It starts at the <em>front desk</em>, on the <em>sideline</em>, at the <em>career fair</em>. I’m there talking to real people, then I turn it into content.</p>}
  </section>}

  {has('log')&&<section className="ip-log" aria-labelledby="ip-log-title">
   <Routes color="#fffcf3" seed={23}/>
   <div className="ip-log-head"><span className="ip-stamp">Field log</span><h2 id="ip-log-title" className="ip-split">WHERE I<br/>SHOWED UP</h2><p>{MARKETING_ONLY?'Real places, real people. Striped frames are waiting on real pictures.':'Real places, real people. Striped frames are waiting on real photos.'}</p></div>
   <div className="ip-track">{MOMENTS.map((m,i)=>m.quote
    ?<p key={i} className="ip-quote" style={{'--dy':m.dy+'vh'}}>{m.quote}<small>John</small></p>
    :<article key={i} className="ip-moment" data-punch-actions="inspect" style={{'--w':m.w+'vw','--dy':m.dy+'vh','--rot':m.rot+'deg'}}>
      <span className="ip-stamp">{m.stamp}</span>
      <figure><div className={`ip-ph${m.empty?' is-empty':''}`} style={{'--ar':m.ar}}>{m.img?<img src={m.img} alt={m.alt} loading="lazy"/>:<span>{m.empty}<i>PHOTO COMING SOON</i></span>}</div><figcaption>{m.title}</figcaption></figure>
      <p>{m.text}</p>
      <a className="ip-more" href={href(m.link)}>Read the story →</a>
     </article>)}</div>
  </section>}

  {has('crew')&&<section className="ip-crew" aria-labelledby="ip-crew-title">
   <h2 id="ip-crew-title" className="ip-split">WHERE YOU’LL <em>find me</em></h2>
   <div className="ip-strip">{[...CREW,...CREW].map((c,i)=><span key={i} aria-hidden={i>=CREW.length?'true':undefined}>{c}</span>)}</div>
  </section>}

  {has('numbers')&&<section className="ip-numbers" aria-label="By the numbers">
   <div className="ip-nums">{NUMS.map(n=><div key={n.label} className="ip-num"><b data-count={n.n} data-suffix={n.suf}>{n.n}{n.suf}</b><span>{n.label}</span><em>{n.note}</em></div>)}</div>
  </section>}
 </div>;
}
