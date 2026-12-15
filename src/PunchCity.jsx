import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ActivityPage,ResumePage} from './ActivityPage.jsx';
import {routeOf} from './activities.js';
import {DoorOpening} from './DoorOpening.jsx';
import {HeroInner} from './PortfolioStory.jsx';
import {PunchSprite} from './PunchSprite.jsx';
import {walkFrame} from './punchFrames.js';
import {BUILDINGS,SIZE,buildingAt,follow,layout,pathAt,route,stops} from './cityWorld.js';
import './portfolio-story.css';
import './punch-city.css';

// Punch's City. A side-scrolling street: the page scrolls vertically, the
// city moves sideways, and Punch walks, climbs, swings and jumps along one
// route (cityWorld.js). Everything per-frame is written straight to style
// from one rAF loop; React only renders when the building he is at changes.

const GROUND=86;// street line, in U from the top of the screen (1U = 1% of the viewport height)
const SCROLL_PER_U=11;// page pixels per U of walking
const isReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const IDLE_BITS=['look-up','yawn','wave','sit-hug','rub-eye','look-back'];

// A seeded skyline, so the far layers are the same on every visit.
function skyline(seed,count,minH,maxH){let x=0,v=seed;const r=()=>(v=(v*9301+49297)%233280)/233280;return Array.from({length:count},()=>{const w=6+r()*10,h=minH+r()*(maxH-minH),o={x,w,h,ant:r()<.2};x+=w+r()*2;return o;});}

function Building({b}){
 const top=GROUND-b.h,L=b.x,W=b.w,dw=7,dh=11,dx=b.door-dw/2;
 const win=[];for(let r=top+(b.kind==='kiosk'?12:10);r<GROUND-dh-4;r+=7)for(let c=L+4;c<L+W-5;c+=7){if(Math.abs(c+2-b.door)<dw/2+2&&r>GROUND-dh-10)continue;win.push(<rect key={`${r}-${c}`} className="cw" x={c} y={r} width="3.4" height="4"/>);}
 return <g className={`cb cb--${b.kind}`} data-building={b.id}>
  {b.kind==='hall'&&<path className="cb-roof" d={`M${L-2} ${top} L${L+W/2} ${top-9} L${L+W+2} ${top} Z`}/>}
  {b.kind==='kiosk'&&<path className="cb-awning" d={`M${L-3} ${top+9} L${L+W+3} ${top+9} L${L+W} ${top+3} L${L} ${top+3} Z`}/>}
  {b.kind==='tower'&&<><rect className="cb-mast" x={L+W/2-.5} y={top-12} width="1" height="12"/><path className="cb-flag" d={`M${L+W/2+.5} ${top-12} l7 2.4 l-7 2.4 Z`}/></>}
  <rect className="cb-body" x={L} y={top} width={W} height={b.h}/>
  {win}
  {b.kind==='clinic'&&<path className="cb-cross" d={`M${L+W-11} ${top+6} h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 v-4 h4 Z`}/>}
  {b.kind==='lab'&&<><line className="cb-line" x1={L+2} y1={top-6} x2={L+W-2} y2={top-6}/>{[0,1,2,3,4].map(i=><rect key={i} className={i===3?'cb-print cb-print--red':'cb-print'} x={L+4+i*6} y={top-5.6} width="4.2" height="5.2"/>)}<rect className="cb-mast" x={L+1.5} y={top-7} width=".8" height="7"/><rect className="cb-mast" x={L+W-2.3} y={top-7} width=".8" height="7"/></>}
  {b.kind==='workshop'&&<g className="cb-ladder">{Array.from({length:Math.floor(b.h/3.2)},(_,i)=><line key={i} x1={L+1.5} x2={L+4.5} y1={GROUND-1.6-i*3.2} y2={GROUND-1.6-i*3.2}/>)}<line x1={L+1.5} x2={L+1.5} y1={top-3} y2={GROUND}/><line x1={L+4.5} x2={L+4.5} y1={top-3} y2={GROUND}/></g>}
  {b.kind==='post'&&<g className="cb-box"><rect x={L+W-7} y={GROUND-8} width="5" height="8" rx="1"/><rect className="cb-slot" x={L+W-6.2} y={GROUND-6.6} width="3.4" height=".7"/></g>}
  <g className="cb-sign"><rect x={b.door-(b.name.length*2.6+5)/2} y={top+(b.kind==='kiosk'?4:2)} width={b.name.length*2.6+5} height="5.2"/><text x={b.door} y={top+(b.kind==='kiosk'?4:2)+4} textAnchor="middle">{b.name.toUpperCase()}</text></g>
  <rect className="cb-doorway" x={dx} y={GROUND-dh} width={dw} height={dh}/>
  <rect className="cb-door" x={dx} y={GROUND-dh} width={dw} height={dh}/>
  <circle className="cb-knob" cx={dx+dw-1.4} cy={GROUND-dh/2} r=".55"/>
 </g>;
}

function City({onDoorPoint}){
 const r=useMemo(()=>route(),[]);
 const world=r.world;
 const stopList=useMemo(()=>stops(r),[r]);
 const far=useMemo(()=>skyline(7,60,16,40),[]),mid=useMemo(()=>skyline(19,70,10,30),[]);
 const stage=useRef(null),farRef=useRef(null),midRef=useRef(null),streetRef=useRef(null),punchRef=useRef(null),ropeRef=useRef(null),bubbleRef=useRef(null),spacer=useRef(null);
 const live=useRef({art:'stand',facing:1,tilt:0});
 const [at,setAt]=useState(null);// building id Punch is stopped at
 const [peek,setPeek]=useState(null);// building id hovered or focused
 const [say,setSay]=useState('');
 const atRef=useRef(null);
 const st=useRef({s:0,target:0,dist:0,facing:1,still:0,idleArt:null,idleUntil:0,nextIdle:0,arrivedAt:0,u:8,vw:1,vh:1,cam:0});

 const scrollMax=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
 const goTo=useCallback((s,smooth=true)=>{window.scrollTo({top:Math.round(s*SCROLL_PER_U),behavior:smooth&&!isReduced()?'smooth':'instant'});},[]);
 const step=useCallback(dir=>{const s=st.current.target;const list=dir>0?stopList.filter(q=>q.s>s+1):stopList.filter(q=>q.s<s-1).reverse();goTo(list[0]?list[0].s:dir>0?r.length:0);},[stopList,goTo,r.length]);

 useEffect(()=>{
  const k=st.current;
  const size=()=>{k.vw=innerWidth;k.vh=innerHeight;k.u=innerHeight/100;
   if(spacer.current)spacer.current.style.height=`${Math.round(r.length*SCROLL_PER_U+innerHeight)}px`;
   if(streetRef.current){streetRef.current.style.width=`${world.width*k.u}px`;streetRef.current.style.setProperty('--u',`${k.u}px`);}
   if(farRef.current)farRef.current.style.width=`${(world.width*.25+innerWidth/k.u)*k.u}px`;
   if(midRef.current)midRef.current.style.width=`${(world.width*.5+innerWidth/k.u)*k.u}px`;
   if(punchRef.current){punchRef.current.style.width=punchRef.current.style.height=`${SIZE*k.u}px`;}
  };
  size();addEventListener('resize',size);
  k.target=k.s=scrollY/SCROLL_PER_U;
  let id=0,last=0;
  const tick=now=>{
   const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
   k.target=Math.min(r.length,Math.max(0,scrollY/SCROLL_PER_U));
   const prev=k.s;k.s=isReduced()?k.target:follow(k.s,k.target,dt,90);
   const p=pathAt(r,k.s),moved=k.s-prev,u=k.u;
   if(Math.abs(moved)>1e-3){k.facing=moved>0?1:-1;k.still=0;k.idleArt=null;}else k.still+=dt;
   if(p.mode==='walk'&&Math.abs(moved)>1e-3)k.dist+=Math.abs(moved);
   // Camera: keep Punch a third of the way in, ease vertically when he is up high.
   const camX=Math.max(0,Math.min(world.width*u-k.vw,p.x*u-k.vw*.36));
   k.cam=camX;
   if(streetRef.current)streetRef.current.style.transform=`translate3d(${(-camX).toFixed(1)}px,0,0)`;
   if(midRef.current)midRef.current.style.transform=`translate3d(${(-camX*.5).toFixed(1)}px,0,0)`;
   if(farRef.current)farRef.current.style.transform=`translate3d(${(-camX*.25).toFixed(1)}px,0,0)`;
   // His drawing.
   const near=k.still>.25&&p.mode==='walk'?buildingAt(world,p.x):null,b=near&&Math.abs(p.x-near.door)<near.w/2-4?near:null;
   let art;
   if(p.art)art=p.art;
   else if(Math.abs(moved)>1e-3)art=walkFrame(k.dist*u,SIZE*u);
   else if(b){const since=now-k.arrivedAt;art=since<550?'reach':'front';}
   else{
    // Idle variety: every few seconds something small, then back to standing.
    if(k.still>3&&!k.idleArt&&now>k.nextIdle){k.idleArt=IDLE_BITS[Math.floor(Math.random()*IDLE_BITS.length)];k.idleUntil=now+1500+Math.random()*900;}
    if(k.idleArt&&now>k.idleUntil){k.idleArt=null;k.nextIdle=now+3500+Math.random()*4000;}
    art=k.idleArt||'stand';
   }
   const id2=b?(p.y>0?b.id+'|roof':b.id):null;
   if(id2!==atRef.current){atRef.current=id2;if(id2)k.arrivedAt=now;setAt(id2);setSay(id2?BUILDINGS.find(q=>q.id===id2.split('|')[0]).say:'');}
   live.current={art,facing:k.facing,tilt:p.tilt||0};
   if(punchRef.current){const left=(p.x-SIZE/2)*u,top=p.hands?(GROUND-p.y)*u:(GROUND-p.y-SIZE)*u;punchRef.current.style.transform=`translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)`;}
   if(ropeRef.current){const on=p.mode==='swing';ropeRef.current.style.opacity=on?'1':'0';if(on){ropeRef.current.setAttribute('x2',p.x.toFixed(2));ropeRef.current.setAttribute('y2',(GROUND-p.y).toFixed(2));}}
   if(bubbleRef.current){const bx=p.x*u-camX,by=(GROUND-p.y-SIZE)*u-8;bubbleRef.current.style.transform=`translate3d(${Math.max(12,Math.min(k.vw-252,bx-40)).toFixed(0)}px,${by.toFixed(0)}px,0) translateY(-100%)`;}
   id=requestAnimationFrame(tick);
  };
  const vis=()=>{cancelAnimationFrame(id);id=0;if(!document.hidden){last=0;id=requestAnimationFrame(tick);}};
  document.addEventListener('visibilitychange',vis);
  if(!document.hidden)id=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',vis);removeEventListener('resize',size);};
 },[r,world]);

 // Arrow keys walk building to building; taps on the street do the same on phones.
 useEffect(()=>{
  const key=e=>{if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||/input|textarea|select/i.test(e.target.tagName))return;
   if(e.key==='ArrowRight'){e.preventDefault();step(1);}else if(e.key==='ArrowLeft'){e.preventDefault();step(-1);}};
  addEventListener('keydown',key);return()=>removeEventListener('keydown',key);
 },[step]);
 const down=useRef(null);
 const onPointerDown=e=>{down.current={x:e.clientX,y:e.clientY,t:performance.now()};};
 const onPointerUp=e=>{const d=down.current;down.current=null;if(!d||e.target.closest('a,button,.city-card'))return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>10||performance.now()-d.t>500)return;step(e.clientX>innerWidth/2?1:-1);};

 const atId=at?.split('|')[0]||null;
 const shown=BUILDINGS.find(b=>b.id===(peek||atId));
 const doorOpen=at&&!at.includes('|')?at:null;
 const index=shown?BUILDINGS.indexOf(shown):-1;
 return <>
  <div ref={spacer} className="city-spacer" aria-hidden="true"/>
  <div ref={stage} className="city" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
   <div className="city-sky" aria-hidden="true"><i className="city-moon"/></div>
   <svg ref={farRef} className="city-layer city-far" viewBox={`0 0 ${far.at(-1).x+20} 100`} preserveAspectRatio="none" aria-hidden="true">{far.map((q,i)=><rect key={i} x={q.x} y={GROUND-q.h-8} width={q.w} height={q.h+8}/>)}</svg>
   <svg ref={midRef} className="city-layer city-mid" viewBox={`0 0 ${mid.at(-1).x+20} 100`} preserveAspectRatio="none" aria-hidden="true">{mid.map((q,i)=><g key={i}><rect x={q.x} y={GROUND-q.h} width={q.w} height={q.h}/>{q.ant&&<rect x={q.x+q.w/2-.3} y={GROUND-q.h-5} width=".6" height="5"/>}</g>)}</svg>
   <div ref={streetRef} className="city-layer city-street">
    <svg className="city-street-art" viewBox={`0 0 ${world.width} 100`} preserveAspectRatio="xMinYMin meet" aria-hidden="true">
     <rect className="city-ground" x="0" y={GROUND} width={world.width} height={100-GROUND}/>
     <line className="city-curb" x1="0" x2={world.width} y1={GROUND} y2={GROUND}/>
     {Array.from({length:Math.floor(world.width/14)},(_,i)=><rect key={i} className="city-dash" x={i*14+3} y={GROUND+7} width="6" height=".8"/>)}
     {world.buildings.map(b=><g key={b.id} className={doorOpen===b.id?'is-open':''}><Building b={b}/></g>)}
     {(()=>{const sw=r.segs.find(q=>q.type==='swing');return <g className="city-pole"><rect x={sw.pivot.x-.6} y={GROUND-sw.pivot.y-1} width="1.2" height={sw.pivot.y+1}/><rect x={sw.pivot.x-5} y={GROUND-sw.pivot.y-1.4} width="10" height="1.2"/><circle className="city-lamp" cx={sw.pivot.x+4.4} cy={GROUND-sw.pivot.y+.6} r="1"/><line ref={ropeRef} className="city-rope" x1={sw.pivot.x} y1={GROUND-sw.pivot.y} x2={sw.pivot.x} y2={GROUND-sw.pivot.y+10}/></g>;})()}
    </svg>
    {world.buildings.map(b=><button key={b.id} type="button" className="city-hit" style={{left:`calc(${b.x} * var(--u))`,top:`calc(${GROUND-b.h} * var(--u))`,width:`calc(${b.w} * var(--u))`,height:`calc(${b.h} * var(--u))`}}
     aria-label={`${b.name}: ${b.title}`} onMouseEnter={()=>setPeek(b.id)} onMouseLeave={()=>setPeek(null)} onFocus={()=>setPeek(b.id)} onBlur={()=>setPeek(null)}
     onClick={()=>goTo(stopList.find(q=>q.id===b.id).s)}/>)}
    <div ref={punchRef} className="city-punch"><PunchSprite live={live} art="stand" facing={1}/></div>
   </div>
   <p ref={bubbleRef} className={`city-say${say&&!peek?' is-on':''}`} aria-hidden="true">{say}</p>
   <div className="city-hud" aria-hidden="true">
    <p className="city-title">Punch’s City</p>
    <ol className="city-map">{BUILDINGS.map(b=><li key={b.id} className={b.id===atId?'is-at':''}/>)}</ol>
    <p className="city-hint">Scroll, ← → or tap to walk</p>
   </div>
   <article className={`city-card${shown?' is-on':''}`} aria-live="polite">
    {shown&&<>
     <p className="city-card-meta"><b>{String(index+1).padStart(2,'0')}</b><span>{shown.place}</span><i>{shown.when}</i></p>
     <h2>{shown.title}</h2>
     <p className="city-card-body">{shown.body}</p>
     <a className="city-card-link" href={shown.href} {...(/^https?:/.test(shown.href)?{target:'_blank',rel:'noreferrer'}:{})}>{shown.link} <span aria-hidden="true">↗</span></a>
    </>}
   </article>
  </div>
 </>;
}

export function PunchCity(){
 const [hash,setHash]=useState(location.hash);
 const route=routeOf(hash);
 const [door,setDoor]=useState(()=>!location.hash);
 const [inside,setInside]=useState(()=>!door);
 useEffect(()=>{document.documentElement.classList.add('lit-root','city-root');return()=>document.documentElement.classList.remove('lit-root','city-root');},[]);
 useEffect(()=>{const c=()=>setHash(location.hash);addEventListener('hashchange',c);return()=>removeEventListener('hashchange',c);},[]);
 const showDoor=door&&!route;
 useEffect(()=>{const root=document.documentElement;root.classList.toggle('is-intro',showDoor);if(showDoor)scrollTo(0,0);return()=>root.classList.remove('is-intro');},[showDoor]);
 useEffect(()=>{if(route)scrollTo({top:0,behavior:'instant'});},[!!route]);
 // Exactly one Punch: the door's Punch walks in; the city's appears as the door leaves.
 const done=useCallback(()=>{setDoor(false);setInside(true);},[]);
 const handoff=useCallback(()=>{},[]);
 const skip=useCallback(()=>{setDoor(false);setInside(true);},[]);
 return <div className="lit-site city-site">
  {showDoor&&<DoorOpening scene={<HeroInner decor/>} onHandoff={handoff} onDone={done} onSkip={skip}/>}
  <header className="lit-header city-header">
   <a className="lit-brand" href="#" onClick={e=>{if(route)return;e.preventDefault();scrollTo({top:0,behavior:isReduced()?'instant':'smooth'});}}>John Vu</a>
   <nav aria-label="Main navigation">{route?<a href="#">The city</a>:null}<a href="#/resume">Résumé</a><a href="mailto:jtavu3@gmail.com">Contact</a></nav>
  </header>
  {route?<div className="lit-page">{route.page==='resume'?<ResumePage/>:<ActivityPage slug={route.slug}/>}</div>
   :inside&&<main className="city-main"><h1 className="city-sr">John Vu. Punch’s City: a walk through the places John has built things.</h1><City/></main>}
 </div>;
}
