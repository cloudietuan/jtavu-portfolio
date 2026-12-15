import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ActivityPage,ResumePage} from './ActivityPage.jsx';
import {routeOf} from './activities.js';
import {DoorOpening} from './DoorOpening.jsx';
import {HeroInner} from './PortfolioStory.jsx';
import {PunchFigure} from './PunchRig.jsx';
import {SoundToggle} from './SoundToggle.jsx';
import {play,setAmbience} from './sound.js';
import {DOOR_TOTAL,doorOpenAt,doorStage,easeInOut} from './punchCityRig.js';
import {BUILDINGS,DOOR,HANG_SHARE,PHONE_SIZE,SIZE,buildingAt,follow,knobAt,layout,pathAt,route,stops} from './cityWorld.js';
import './portfolio-story.css';
import './punch-city.css';

// Punch's City. A side-scrolling street: the page scrolls vertically, the
// city moves sideways, and Punch walks, climbs, swings and jumps along one
// route (cityWorld.js). Everything per-frame is written straight to style
// from one rAF loop; React only renders when the building he is at changes.
// Punch himself is the layered rig (PunchRig.jsx), fed through the `live` ref.

const GROUND=86;// street line, in U from the top of the street art (1U = 1% of the viewport height on desktop)
const SCROLL_PER_U=11;// page pixels per U of walking
const isReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const IDLE_BITS=['look-up','yawn','wave','sit-hug','rub-eye','look-back'];
const ENTRY_SPEED=26;// U per second when he walks in from the door

/**
 * How the street fits the screen. Desktop: 1U is 1% of the height and the street
 * sits at 86%. Phones: a smaller U so more of the city fits across, a smaller
 * Punch relative to the buildings, and the street raised clear of the story card.
 */
export function cityScale(w,h){
 const phone=w<760;
 const u=phone?Math.min(h/100,w/85):h/100;
 const ground=phone?h*.64:GROUND*u;
 return {phone,u,size:phone?PHONE_SIZE:SIZE,ground,offY:ground-GROUND*u};
}

// A seeded skyline, so the far layers are the same on every visit.
function skyline(seed,count,minH,maxH){let x=0,v=seed;const r=()=>(v=(v*9301+49297)%233280)/233280;return Array.from({length:count},()=>{const w=6+r()*10,h=minH+r()*(maxH-minH),o={x,w,h,ant:r()<.2};x+=w+r()*2;return o;});}

function Building({b}){
 const top=GROUND-b.h,L=b.x,W=b.w,dw=DOOR.w,dh=DOOR.h,dx=b.door-dw/2;
 const shopFront=b.kind==='salon'||b.kind==='shop';
 const win=[];if(!shopFront)for(let r=top+(b.kind==='kiosk'?12:10);r<GROUND-dh-4;r+=7)for(let c=L+4;c<L+W-5;c+=7){if(Math.abs(c+2-b.door)<dw/2+2&&r>GROUND-dh-10)continue;win.push(<rect key={`${r}-${c}`} className="cw" x={c} y={r} width="3.4" height="4"/>);}
 const label=(b.sign||b.name).toUpperCase(),signTop=top+(b.kind==='kiosk'?4:2),signW=label.length*2.6+5;
 return <g className={`cb cb--${b.kind}`} data-building={b.id}>
  {b.kind==='hall'&&<path className="cb-roof" d={`M${L-2} ${top} L${L+W/2} ${top-9} L${L+W+2} ${top} Z`}/>}
  {b.kind==='kiosk'&&<path className="cb-awning" d={`M${L-3} ${top+9} L${L+W+3} ${top+9} L${L+W} ${top+3} L${L} ${top+3} Z`}/>}
  {b.kind==='tower'&&<><rect className="cb-mast" x={L+W/2-.5} y={top-12} width="1" height="12"/><path className="cb-flag" d={`M${L+W/2+.5} ${top-12} l7 2.4 l-7 2.4 Z`}/></>}
  <rect className="cb-body" x={L} y={top} width={W} height={b.h}/>
  {win}
  {b.kind==='salon'&&<g className="cb-salon">
   {Array.from({length:6},(_,i)=><path key={i} className={i%2?'cb-stripe cb-stripe--pink':'cb-stripe'} d={`M${L-2+i*(W+4)/6} ${top+8} h${(W+4)/6} l-.6 4 h${-(W+4)/6} Z`}/>)}
   <rect className="cb-window" x={L+2.5} y={top+13.5} width={dx-L-4} height={GROUND-top-16}/>
   <text className="cb-neon" x={L+2.5+(dx-L-4)/2} y={GROUND-7.3} textAnchor="middle">NAILS</text>
   <rect className="cb-bottle" x={L+4.6} y={GROUND-5.2} width="1.8" height="2.4" rx=".4"/><rect className="cb-bottle-cap" x={L+5} y={GROUND-6.1} width="1" height="1"/>
   <rect className="cb-bottle cb-bottle--pink" x={L+7.6} y={GROUND-5} width="1.7" height="2.2" rx=".4"/><rect className="cb-bottle-cap" x={L+8} y={GROUND-5.9} width=".9" height="1"/>
   <text className="cb-est" x={dx+dw+(L+W-dx-dw)/2} y={top+16.6} textAnchor="middle">EST.</text><text className="cb-est" x={dx+dw+(L+W-dx-dw)/2} y={top+19.6} textAnchor="middle">2018</text>
  </g>}
  {b.kind==='shop'&&(()=>{
   // Two shop windows either side of the door, one shirt on a rail in each.
   const tee=(cx,y,cls)=><path className={`cb-tee ${cls}`} d={`M${cx-1.4} ${y} l-2.6 1.6 l1 1.8 l1.2 -.6 v5.4 h5.6 v-5.4 l1.2 .6 l1 -1.8 l-2.6 -1.6 q-1.4 1.2 -2.8 0 Z`}/>;
   const lw=dx-L-4,rx=dx+dw+1.5,rw=L+W-rx-2.5,wy=top+9,wh=GROUND-top-12;
   return <g className="cb-shop">
    <rect className="cb-window" x={L+2.5} y={wy} width={lw} height={wh}/><line className="cb-rail" x1={L+3.5} x2={L+1.5+lw} y1={wy+2.5} y2={wy+2.5}/>{tee(L+2.5+lw/2,wy+3,'cb-tee--red')}
    <rect className="cb-window" x={rx} y={wy} width={rw} height={wh}/><line className="cb-rail" x1={rx+1} x2={rx+rw-1} y1={wy+2.5} y2={wy+2.5}/>{tee(rx+rw/2,wy+3,'cb-tee--pink')}
   </g>;
  })()}
  {b.kind==='clinic'&&<path className="cb-cross" d={`M${L+W-11} ${top+6} h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 v-4 h4 Z`}/>}
  {b.kind==='lab'&&<><line className="cb-line" x1={L+2} y1={top-6} x2={L+W-2} y2={top-6}/>{[0,1,2,3,4].map(i=><rect key={i} className={i===3?'cb-print cb-print--red':'cb-print'} x={L+4+i*6} y={top-5.6} width="4.2" height="5.2"/>)}<rect className="cb-mast" x={L+1.5} y={top-7} width=".8" height="7"/><rect className="cb-mast" x={L+W-2.3} y={top-7} width=".8" height="7"/></>}
  {b.kind==='workshop'&&<g className="cb-ladder">{Array.from({length:Math.floor(b.h/3.2)},(_,i)=><line key={i} x1={L+1.5} x2={L+4.5} y1={GROUND-1.6-i*3.2} y2={GROUND-1.6-i*3.2}/>)}<line x1={L+1.5} x2={L+1.5} y1={top-3} y2={GROUND}/><line x1={L+4.5} x2={L+4.5} y1={top-3} y2={GROUND}/></g>}
  {b.kind==='post'&&<g className="cb-box"><rect x={L+W-7} y={GROUND-8} width="5" height="8" rx="1"/><rect className="cb-slot" x={L+W-6.2} y={GROUND-6.6} width="3.4" height=".7"/></g>}
  <g className="cb-sign"><rect x={b.door-signW/2} y={signTop} width={signW} height="5.2"/><text x={b.door} y={signTop+4} textAnchor="middle">{label}</text></g>
  <rect className="cb-doorway" x={dx} y={GROUND-dh} width={dw} height={dh}/>
  <g className="cb-door-g" data-door={b.id}>
   <rect className="cb-door" x={dx} y={GROUND-dh} width={dw} height={dh}/>
   <circle className="cb-knob" cx={dx+DOOR.knobIn} cy={GROUND-DOOR.knobY} r=".55"/>
  </g>
 </g>;
}

function City({entry,onEntered}){
 const [scale,setScale]=useState(()=>cityScale(innerWidth,innerHeight));
 const r=useMemo(()=>route(layout(),{reach:scale.size*HANG_SHARE}),[scale.size]);
 const world=r.world;
 const stopList=useMemo(()=>stops(r),[r]);
 const far=useMemo(()=>skyline(7,60,16,40),[]),mid=useMemo(()=>skyline(19,70,10,30),[]);
 const stage=useRef(null),skyRef=useRef(null),farRef=useRef(null),midRef=useRef(null),streetRef=useRef(null),punchRef=useRef(null),ropeRef=useRef(null),bubbleRef=useRef(null),spacer=useRef(null);
 const live=useRef({action:'stand',facing:1,fallbackArt:'stand'});
 const [at,setAt]=useState(null);// building id Punch is stopped at
 const [peek,setPeek]=useState(null);// building id hovered or focused
 const [say,setSay]=useState('');
 const [entering,setEntering]=useState(()=>!!entry&&!isReduced());
 const atRef=useRef(null);
 const entryRef=useRef(entry);
 const st=useRef({s:0,target:0,phase:0,facing:1,still:0,idleArt:null,idleUntil:0,nextIdle:0,arrivedAt:0,u:8,vw:1,vh:1,cam:0,offY:0,size:SIZE,prevY:0,prevAng:0,prevArt:'',doors:{},doorSounded:null,shown:false});

 const goTo=useCallback((s,smooth=true)=>{window.scrollTo({top:Math.round(s*SCROLL_PER_U),behavior:smooth&&!isReduced()?'smooth':'instant'});},[]);
 const step=useCallback(dir=>{const s=st.current.target;const list=dir>0?stopList.filter(q=>q.s>s+1):stopList.filter(q=>q.s<s-1).reverse();goTo(list[0]?list[0].s:dir>0?r.length:0);},[stopList,goTo,r.length]);

 // The night ambience plays while the city is on screen (only if sound is on).
 useEffect(()=>{setAmbience(true);return()=>setAmbience(false);},[]);

 useEffect(()=>{
  const k=st.current;
  const doorEls={};
  streetRef.current?.querySelectorAll('[data-door]').forEach(el=>{doorEls[el.dataset.door]={g:el,door:el.firstChild,knob:el.lastChild};});
  const size=()=>{
   const sc=cityScale(innerWidth,innerHeight);
   if(sc.size!==scale.size||sc.phone!==scale.phone){setScale(sc);}
   k.vw=innerWidth;k.vh=innerHeight;k.u=sc.u;k.offY=sc.offY;k.size=sc.size;k.ground=sc.ground;
   if(spacer.current)spacer.current.style.height=`${Math.round(r.length*SCROLL_PER_U+innerHeight)}px`;
   if(streetRef.current){streetRef.current.style.width=`${world.width*k.u}px`;streetRef.current.style.setProperty('--u',`${k.u}px`);}
   if(farRef.current)farRef.current.style.width=`${(world.width*.25*k.u+innerWidth)}px`;
   if(midRef.current)midRef.current.style.width=`${(world.width*.5*k.u+innerWidth)}px`;
   if(punchRef.current){punchRef.current.style.width=punchRef.current.style.height=`${k.size*k.u}px`;}
  };
  size();addEventListener('resize',size);
  k.target=k.s=scrollY/SCROLL_PER_U;
  // The walk-in from the door: Punch hops off the counter and walks into the
  // street while the camera pans; the door scene slides away to the left as
  // if it were the stretch of street just behind him.
  const e0=entryRef.current;
  if(e0&&!isReduced()){
   const u=k.u,x0=(e0.x-k.vw)/u,h0=Math.max(0,(k.ground-e0.y)/u);
   k.entry={t0:performance.now(),x0,h0,hop:h0>.6,startX:pathAt(r,0).x,m0:Math.max(.5,Math.min(2,(e0.size||k.size*u)/(k.size*u))),dist:0,last:0};
  }
  let id=0,last=0;
  const doorFx=(id,open)=>{const d=doorEls[id];if(!d)return;const v=Math.round(open*1000)/1000;if(d.v===v)return;d.v=v;const sc=1-.82*v;d.door.style.transform=`scaleX(${sc})`;d.knob.style.transform=`translateX(${(DOOR.w*(1-sc)-DOOR.knobIn*(1-sc)).toFixed(3)}px)`;};
  const place=(xU,yU,hands,m=1)=>{
   const u=k.u,sz=k.size;
   if(punchRef.current){const left=(xU-sz/2)*u,top=(hands?(GROUND-yU):(GROUND-yU-sz))*u;punchRef.current.style.transform=`translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)${m!==1?` scale(${m.toFixed(3)})`:''}`;if(!k.shown){k.shown=true;punchRef.current.style.visibility='visible';}}
  };
  const camTo=camX=>{
   k.cam=camX;
   if(streetRef.current)streetRef.current.style.transform=`translate3d(${(-camX).toFixed(1)}px,${k.offY.toFixed(1)}px,0)`;
   if(midRef.current)midRef.current.style.transform=`translate3d(${(-Math.max(0,camX)*.5).toFixed(1)}px,0,0)`;
   if(farRef.current)farRef.current.style.transform=`translate3d(${(-Math.max(0,camX)*.25).toFixed(1)}px,0,0)`;
  };
  const sound=(name,cond=true)=>{if(cond)play(name);};
  const entryTick=(now,dt)=>{
   const e=k.entry,T=now-e.t0,u=k.u;
   let x,y=0,action='walk',vy=0,m=1;
   const hopEnd=e.hop?780:0;
   if(e.hop&&T<180){x=e.x0;y=e.h0;action='leap-crouch';}
   else if(e.hop&&T<620){const q=(T-180)/440;x=e.x0+5*easeInOut(q);y=Math.max(0,e.h0*(1-q)+4*4*q*(1-q));action='leap-air';vy=q<.45?1:-1;if(k.prevArt!=='leap-air')sound('leap');}
   else if(e.hop&&T<hopEnd){x=e.x0+5;action='land';if(k.prevArt!=='land')sound('land');}
   else{
    // Ease into the walk, then a steady brisk pace.
    const tt=(T-hopEnd)/1000,d=ENTRY_SPEED*Math.max(0,tt-.18*(1-Math.exp(-tt/.18)));
    x=Math.min(e.startX,e.x0+(e.hop?5:0)+d);
    const moved=d-e.dist;e.dist=d;k.phase+=Math.min(moved/(k.size*.38),2.6*dt);
    if(Math.floor(k.phase*2)!==Math.floor((k.phase-moved/(k.size*.38))*2))sound('step');
    action='walk';
   }
   if(e.hop)m=e.m0+(1-e.m0)*easeInOut(T/620);else m=e.m0+(1-e.m0)*easeInOut(T/400);
   k.prevArt=action;
   const startW=e.x0+(e.hop?5:0),prog=Math.max(0,Math.min(1,(x-startW)/Math.max(1,e.startX-startW)));
   const cam=-k.vw*(1-easeInOut(prog));
   camTo(cam);
   const door=document.querySelector('[data-door-opening]');if(door)door.style.transform=`translate3d(${(-(cam+k.vw)).toFixed(1)}px,0,0)`;
   const clip=`inset(0 0 0 ${Math.max(0,-cam).toFixed(1)}px)`;
   [skyRef.current,farRef.current,midRef.current].forEach(el=>{if(el)el.style.clipPath=clip;});
   live.current={action,phase:k.phase,speed:1.15,facing:1,vy,fallbackArt:action==='walk'?['walk-1','walk-2','walk-3','walk-4'][Math.floor(k.phase*4)%4]:action};
   place(x,y,false,m);
   if(x>=e.startX&&T>hopEnd){
    k.entry=null;[skyRef.current,farRef.current,midRef.current].forEach(el=>{if(el)el.style.clipPath='';});
    k.s=k.target=0;setEntering(false);onEntered?.();
   }
  };
  const tick=now=>{
   const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
   if(k.entry){entryTick(now,dt||1/60);id=requestAnimationFrame(tick);return;}
   const reduced=isReduced();
   k.target=Math.min(r.length,Math.max(0,scrollY/SCROLL_PER_U));
   const prev=k.s;k.s=reduced?k.target:follow(k.s,k.target,dt,90);
   const p=pathAt(r,k.s),moved=k.s-prev,u=k.u,sz=k.size,moving=Math.abs(moved)>1e-3;
   const speedU=dt?Math.abs(moved)/dt:0;
   if(moving){k.facing=moved>0?1:-1;k.still=0;k.idleArt=null;}else k.still+=dt;
   // Camera: keep Punch a third of the way in.
   camTo(Math.max(0,Math.min(world.width*u-k.vw,p.x*u-k.vw*.36)));
   const near=k.still>.25&&p.mode==='walk'?buildingAt(world,p.x):null,b=near&&Math.abs(p.x-near.door)<near.w/2-3?near:null;
   const id2=b?(p.y>0?b.id+'|roof':b.id):null;
   if(id2!==atRef.current){atRef.current=id2;if(id2)k.arrivedAt=now;k.doorSounded=null;setAt(id2);setSay(id2?BUILDINGS.find(q=>q.id===id2.split('|')[0]).say:'');}
   // What he is doing, for the rig.
   const L={facing:k.facing,action:'stand',fallbackArt:'stand'};
   if(p.mode==='walk'&&moving){
    const cyc=Math.min(speedU/(sz*.38),2.6);k.phase+=cyc*dt;
    if(Math.floor(k.phase*2)!==Math.floor((k.phase-cyc*dt)*2))sound('step');
    Object.assign(L,{action:'walk',phase:k.phase,speed:Math.max(.6,Math.min(1.5,speedU/16)),fallbackArt:['walk-1','walk-2','walk-3','walk-4'][Math.floor(Math.abs(k.phase)*4)%4]});
   }else if(p.mode==='climb'){
    const ph=p.y/4.4;if(Math.floor(ph*2)!==Math.floor(k.prevY/4.4*2))sound('climb');
    Object.assign(L,{action:'climb',phase:ph,facing:1,fallbackArt:p.art});
   }else if(p.mode==='swing'){
    const rv=dt?(p.ang-k.prevAng)/dt:0;k.prevAng=p.ang;if(k.prevArt!=='swing')sound('swing');
    Object.assign(L,{action:'swing',rope:p.ang,ropeVel:Math.max(-400,Math.min(400,rv)),fallbackArt:p.art});
   }else if(p.mode==='jump'){
    const vy=dt?(p.y-k.prevY)/dt:0;
    if(p.art==='leap-air'&&k.prevArt!=='leap-air')sound('leap');if(p.art==='land'&&k.prevArt!=='land')sound('land');
    Object.assign(L,{action:p.art,vy,fallbackArt:p.art});
   }else if(b&&p.y===0){
    // At a door: reach for the knob, turn it, push the door open, step in, turn round.
    const since=now-k.arrivedAt,open=reduced?1:doorOpenAt(since),knob=knobAt(b,open);
    if(doorStage(since).name==='push'&&k.doorSounded!==b.id){k.doorSounded=b.id;sound('door');}
    Object.assign(L,{action:reduced?'front':'door',since,facing:1,knob:{x:(knob.x-p.x)/sz*100,y:-knob.y/sz*100},fallbackArt:since<DOOR_TOTAL*.6?'reach':'front'});
   }else if(b){Object.assign(L,{action:'front',fallbackArt:'front'});}
   else{
    // Idle variety: every few seconds something small, then back to standing.
    if(k.still>3&&!k.idleArt&&now>k.nextIdle){k.idleArt=IDLE_BITS[Math.floor(Math.random()*IDLE_BITS.length)];k.idleUntil=now+1500+Math.random()*900;}
    if(k.idleArt&&now>k.idleUntil){k.idleArt=null;k.nextIdle=now+3500+Math.random()*4000;}
    if(k.idleArt)Object.assign(L,{action:k.idleArt,fallbackArt:k.idleArt});
   }
   k.prevArt=L.action;k.prevY=p.y;
   live.current=L;
   // Doors: the one he is at opens in time with his push; the others swing shut.
   for(const q of world.buildings){
    const want=b&&q.id===b.id&&p.y===0?(reduced?1:doorOpenAt(now-k.arrivedAt)):0;
    const cur=k.doors[q.id]||0,next=want>cur?want:reduced?0:Math.max(0,cur-dt*2.4);
    k.doors[q.id]=next;doorFx(q.id,next);
   }
   place(p.x,p.y,!!p.hands);
   if(ropeRef.current){const on=p.mode==='swing';ropeRef.current.style.opacity=on?'1':'0';if(on){ropeRef.current.setAttribute('x2',p.x.toFixed(2));ropeRef.current.setAttribute('y2',(GROUND-p.y).toFixed(2));}}
   if(bubbleRef.current){const bx=p.x*u-k.cam,by=(GROUND-p.y-sz)*u+k.offY-8;bubbleRef.current.style.transform=`translate3d(${Math.max(12,Math.min(k.vw-252,bx-40)).toFixed(0)}px,${by.toFixed(0)}px,0) translateY(-100%)`;}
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
 const onPointerUp=e=>{const d=down.current;down.current=null;if(!d||st.current.entry||e.target.closest('a,button,.city-card'))return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>10||performance.now()-d.t>500)return;step(e.clientX>innerWidth/2?1:-1);};

 const atId=at?.split('|')[0]||null;
 const shown=entering?null:BUILDINGS.find(b=>b.id===(peek||atId));
 const doorOpen=at&&!at.includes('|')?at:null;
 const index=shown?BUILDINGS.indexOf(shown):-1;
 const sw=r.segs.find(q=>q.type==='swing');
 return <>
  <div ref={spacer} className="city-spacer" aria-hidden="true"/>
  <div ref={stage} className={`city${entering?' is-entering':''}${scale.phone?' is-phone':''}`} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
   <div ref={skyRef} className="city-sky" aria-hidden="true"><i className="city-moon"/></div>
   <svg ref={farRef} className="city-layer city-far" viewBox={`0 0 ${far.at(-1).x+20} 100`} preserveAspectRatio="none" aria-hidden="true">{far.map((q,i)=><rect key={i} x={q.x} y={GROUND-q.h-8} width={q.w} height={q.h+8}/>)}</svg>
   <svg ref={midRef} className="city-layer city-mid" viewBox={`0 0 ${mid.at(-1).x+20} 100`} preserveAspectRatio="none" aria-hidden="true">{mid.map((q,i)=><g key={i}><rect x={q.x} y={GROUND-q.h} width={q.w} height={q.h}/>{q.ant&&<rect x={q.x+q.w/2-.3} y={GROUND-q.h-5} width=".6" height="5"/>}</g>)}</svg>
   <div ref={streetRef} className="city-layer city-street">
    <svg className="city-street-art" viewBox={`0 0 ${world.width} 100`} preserveAspectRatio="xMinYMin meet" aria-hidden="true">
     <rect className="city-ground" x="0" y={GROUND} width={world.width} height={200}/>
     <line className="city-curb" x1="0" x2={world.width} y1={GROUND} y2={GROUND}/>
     {Array.from({length:Math.floor(world.width/14)},(_,i)=><rect key={i} className="city-dash" x={i*14+3} y={GROUND+7} width="6" height=".8"/>)}
     {world.buildings.map(b=><g key={b.id} className={doorOpen===b.id?'is-open':''}><Building b={b}/></g>)}
     <g className="city-pole"><rect x={sw.pivot.x-.6} y={GROUND-sw.pivot.y-1} width="1.2" height={sw.pivot.y+1}/><rect x={sw.pivot.x-5} y={GROUND-sw.pivot.y-1.4} width="10" height="1.2"/><circle className="city-lamp" cx={sw.pivot.x+4.4} cy={GROUND-sw.pivot.y+.6} r="1"/><line ref={ropeRef} className="city-rope" x1={sw.pivot.x} y1={GROUND-sw.pivot.y} x2={sw.pivot.x} y2={GROUND-sw.pivot.y+10}/></g>
    </svg>
    {world.buildings.map(b=><button key={b.id} type="button" className="city-hit" style={{left:`calc(${b.x} * var(--u))`,top:`calc(${GROUND-b.h} * var(--u))`,width:`calc(${b.w} * var(--u))`,height:`calc(${b.h} * var(--u))`}}
     aria-label={`${b.name}: ${b.title}`} onMouseEnter={()=>setPeek(b.id)} onMouseLeave={()=>setPeek(null)} onFocus={()=>setPeek(b.id)} onBlur={()=>setPeek(null)}
     onClick={()=>goTo(stopList.find(q=>q.id===b.id).s)}/>)}
    <div ref={punchRef} className="city-punch" data-city-punch style={{visibility:'hidden'}}><PunchFigure live={live} art="stand" facing={1}/></div>
   </div>
   <p ref={bubbleRef} className={`city-say${say&&!peek&&!entering?' is-on':''}`} aria-hidden="true">{say}</p>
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
 const [entry,setEntry]=useState(null);
 const [reduced]=useState(isReduced);
 useEffect(()=>{document.documentElement.classList.add('lit-root','city-root');return()=>document.documentElement.classList.remove('lit-root','city-root');},[]);
 useEffect(()=>{const c=()=>setHash(location.hash);addEventListener('hashchange',c);return()=>removeEventListener('hashchange',c);},[]);
 const showDoor=door&&!route;
 useEffect(()=>{const root=document.documentElement;root.classList.toggle('is-intro',showDoor);if(showDoor)scrollTo(0,0);return()=>root.classList.remove('is-intro');},[showDoor]);
 useEffect(()=>{if(route)scrollTo({top:0,behavior:'instant'});},[!!route]);
 // Exactly one Punch: the door's Punch is removed in the same commit that
 // mounts the city's, which carries on from the same spot and walks in.
 const handoff=useCallback(pt=>{if(reduced||!pt)return;setEntry(pt);setInside(true);},[reduced]);
 const done=useCallback(()=>{setDoor(false);setInside(true);},[]);
 const entered=useCallback(()=>{setDoor(false);},[]);
 const skip=useCallback(()=>{setDoor(false);setInside(true);},[]);
 return <div className="lit-site city-site">
  {showDoor&&<DoorOpening scene={<HeroInner decor/>} exit={reduced?'fade':'walk'} onHandoff={handoff} onDone={done} onSkip={skip}/>}
  <header className="lit-header city-header">
   <a className="lit-brand" href="#" onClick={e=>{if(route)return;e.preventDefault();scrollTo({top:0,behavior:isReduced()?'instant':'smooth'});}}>John Vu</a>
   <nav aria-label="Main navigation">{route?<a href="#">The city</a>:null}<a href="#/resume">Résumé</a><a href="mailto:jtavu3@gmail.com">Contact</a></nav>
   <div className="lit-controls city-controls"><SoundToggle/></div>
  </header>
  {route?<div className="lit-page">{route.page==='resume'?<ResumePage/>:<ActivityPage slug={route.slug}/>}</div>
   :inside&&<main className="city-main"><h1 className="city-sr">John Vu. Punch’s City: a walk through the places John has built things.</h1><City entry={entry} onEntered={entered}/></main>}
 </div>;
}
