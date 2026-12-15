import {useEffect,useRef,useState} from 'react';
import {PunchFigure} from './PunchRig.jsx';
import {punchSize} from './punchSize.js';
import {play as playSound} from './sound.js';
import {SLICES,chooseDoorVariant,doorGap,doorGeometry,planDoor,shouldCommit,sliceLag,springBack,waitingPose} from './doorOpening.js';
import {CounterScene} from './StoreArt.jsx';

// The opening. A black storefront with a hairline of red light at the
// door. The visitor slides the door open (drag, flick, tap, Enter or Space);
// Punch walks in and hops onto the counter, and the live companion takes over
// from exactly where he stands. The plan is pure (doorOpening.js); this file
// plays it with one rAF loop that writes straight to style, and React only
// re-renders when Punch's drawing changes. Reduced motion gets a plain fade.

const VARIANT_KEY='jtavu-door-variant';
const LEDGE='[data-door-ledge]';
const LAND_SHARE=.72;// where along the screen he lands on the counter

export function DoorOpening({scene,exit='fade',onHandoff,onDone,onSkip}){
 const root=useRef(null),door=useRef(null),front=useRef(null),kid=useRef(null),bubble=useRef(null),dustBox=useRef(null),bloom=useRef(null),pool=useRef(null),title=useRef(null);
 const slices=useRef([]);
 const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [view,setView]=useState(()=>({width:innerWidth,height:innerHeight,size:punchSize(innerWidth)}));
 const [pose,setPose]=useState({pose:'sit-hug',facing:1});
 const [handed,setHanded]=useState(false),[leaving,setLeaving]=useState(false),[opening,setOpening]=useState(false);
 const s=useRef({mode:'idle',gap:0,v:0,lags:Array(SLICES).fill(0),poseKey:'',noticed:false,grab:null,raf:0,last:0});
 const geo=doorGeometry(view),geoRef=useRef(geo);geoRef.current=geo;

 const show=(p)=>{const key=`${p.pose}|${p.facing}`;if(key!==s.current.poseKey){s.current.poseKey=key;setPose({pose:p.pose,facing:p.facing});}};
 const place=(x,y,rot=0,[sx,sy]=[1,1])=>{
  const k=kid.current,size=geoRef.current.size;if(!k)return;
  k.style.transform=`translate3d(${(x-size/2).toFixed(1)}px,${(y-size).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
 };
 // Everything the door position decides: the door, the lit room behind it in
 // slices that each trail a little, the bloom on the door's edge, the pool of
 // light on the pavement, and how much of the storefront is still there.
 const apply=(gap,frontK=1,vel=0)=>{
  const g=geoRef.current,st=s.current;
  if(door.current)door.current.style.transform=`translate3d(${gap.toFixed(1)}px,0,0)`;
  const left=g.jamb*frontK,right=g.jamb+gap+(g.width-g.jamb-gap)*(1-frontK),band=g.width/SLICES;
  slices.current.forEach((el,i)=>{
   if(!el)return;
   const a=Math.max(left,i*band-.5),b=Math.min(right,(i+1)*band+.5);
   st.lags[i]+=(sliceLag(i,vel)-st.lags[i])*.22;
   el.style.clipPath=b>a?`inset(0 ${(g.width-b).toFixed(1)}px 0 ${a.toFixed(1)}px)`:'inset(0 100% 0 0)';
   el.firstChild.style.transform=`translate3d(${(st.lags[i]*frontK).toFixed(2)}px,0,0)`;
  });
  const open=Math.min(1,gap/(g.width*.3));
  if(bloom.current)bloom.current.style.opacity=(.25+.75*open).toFixed(3);
  if(pool.current){pool.current.style.transform=`scaleX(${(.06+gap/g.width).toFixed(3)})`;pool.current.style.opacity=(.5+.5*open).toFixed(3);}
  // The lettering on the glass goes as the door opens, so the name is never on screen twice.
  if(title.current)title.current.style.opacity=Math.max(0,1-gap/(g.width*.14)).toFixed(3);
  if(front.current)front.current.style.opacity=frontK.toFixed(3);
 };
 const sit=()=>{const g=geoRef.current;place(g.from.x,g.from.y);};

 useEffect(()=>{
  const fit=()=>setView({width:innerWidth,height:innerHeight,size:punchSize(innerWidth)});
  addEventListener('resize',fit);return()=>removeEventListener('resize',fit);
 },[]);
 useEffect(()=>{if(s.current.mode==='idle'){apply(0);sit();}},[view]);
 // He notices the light a moment after the page appears.
 useEffect(()=>{
  if(reduced)return;
  const t=setTimeout(()=>{if(s.current.mode==='idle'&&!s.current.gap){s.current.noticed=true;show({pose:'look-back',facing:1});}},1400);
  return()=>{clearTimeout(t);cancelAnimationFrame(s.current.raf);};
 },[reduced]);

 function finish(point){
  // One React commit removes this Punch and mounts the live one.
  setHanded(true);
  // Walk-in: the city takes over from here, walks him out and slides this
  // scene away; it unmounts the door when he is on the street.
  if(exit==='walk'&&!reduced&&point){root.current?.classList.add('is-walking-out');onHandoff?.({...point,size:geoRef.current.size});return;}
  onHandoff?.(point);
  setLeaving(true);setTimeout(()=>onDone?.(),reduced?260:520);
 }

 function ledgePoint(){
  const g=geoRef.current,b=document.querySelector(LEDGE)?.getBoundingClientRect();
  if(!b||!b.width)return null;
  const x=Math.max(b.left+g.size*.7,Math.min(b.right-g.size*.7,g.width*LAND_SHARE));
  return {x,y:b.top};
 }

 function run(from){
  const st=s.current;
  if(st.mode==='plan'||st.mode==='done')return;
  cancelAnimationFrame(st.raf);
  setOpening(true);playSound('intro');
  if(reduced){st.mode='done';finish(null);return;}
  st.mode='plan';
  let last;try{last=sessionStorage.getItem(VARIANT_KEY)}catch{}
  const name=chooseDoorVariant(last);try{sessionStorage.setItem(VARIANT_KEY,name)}catch{}
  const g=geoRef.current,plan=planDoor(name,{...view,start:g.from,ledge:ledgePoint()},from);
  root.current.dataset.variant=plan.name;
  const t0=performance.now();let said=null,dusted=false,prevGap=from,prevT=t0;
  const frame=now=>{
   const t=now-t0,p=plan.sample(t),dt=Math.max(1,now-prevT);
   apply(p.gap,p.front,(p.gap-prevGap)/dt);prevGap=p.gap;prevT=now;
   show(p);place(p.x,p.y,p.rot,p.squash);
   if(p.say&&p.say!==said){said=p.say;const b=bubble.current;if(b){b.textContent=p.say;b.classList.add('is-on');}}
   if(p.dust>1&&!dusted){dusted=true;puff(p.x,p.y);playSound('land');}
   if(p.done){st.mode='done';finish(plan.handoff);return;}
   st.raf=requestAnimationFrame(frame);
  };
  st.raf=requestAnimationFrame(frame);
 }

 // A small puff where he lands. Six soft dots, gone in half a second.
 function puff(x,y){
  const box=dustBox.current;if(!box)return;
  for(let i=0;i<6;i++){
   const d=document.createElement('i'),dir=i%2?1:-1,sz=4+(i%3)*2;
   d.className='door-dust';d.style.cssText=`left:${x+dir*6}px;top:${y-2}px;width:${sz}px;height:${sz}px`;box.appendChild(d);
   d.animate([{transform:'translate(-50%,-50%)',opacity:.8},{transform:`translate(calc(-50% + ${dir*(12+i*5)}px),calc(-50% - ${5+i*2}px)) scale(.4)`,opacity:0}],{duration:420+i*30,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>d.remove();
  }
 }

 // Dragging: the gap follows the pointer through the resistance curve.
 function loop(){
  const st=s.current;cancelAnimationFrame(st.raf);
  const frame=now=>{
   const dt=Math.min(.032,(now-(st.last||now))/1000);st.last=now;
   let vel=0;
   if(st.mode==='spring'){
    const n=springBack({gap:st.gap,v:st.v},dt||.016);vel=(n.gap-st.gap)/Math.max(1,(dt||.016)*1000);st.gap=n.gap;st.v=n.v;
    if(n.rest){st.gap=0;st.v=0;st.mode='idle';apply(0,1,0);show(st.noticed?{pose:'look-back',facing:1}:{pose:'sit-hug',facing:1});return;}
   }else if(st.mode==='drag')vel=st.grab?.vx||0;
   else return;
   apply(st.gap,1,vel);show(waitingPose(st.gap,geoRef.current.width));
   if(st.grab)st.grab.vx*=.8;
   st.raf=requestAnimationFrame(frame);
  };
  st.last=0;st.raf=requestAnimationFrame(frame);
 }
 function down(e){
  const st=s.current;
  if(e.button>0||st.mode==='plan'||st.mode==='done'||reduced)return;
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
  // Keep the grab offset, including whatever is left of a spring back.
  st.grab={id:e.pointerId,x0:e.clientX,dx0:invert(st.gap),lastX:e.clientX,lastT:e.timeStamp,vx:0,flick:0,moved:false};
  st.mode='drag';st.noticed=true;root.current.classList.add('is-held');loop();
 }
 // The pointer travel that gives a certain gap (the curve, turned round).
 function invert(gap){const r=geoRef.current.width*.9;return gap<=0?0:-r*Math.log(Math.max(1e-6,1-gap/r));}
 function move(e){
  const st=s.current,g=st.grab;if(!g||g.id!==e.pointerId)return;
  const dx=Math.max(0,g.dx0+e.clientX-g.x0),dt=Math.max(1,e.timeStamp-g.lastT);
  if(Math.abs(e.clientX-g.x0)>6)g.moved=true;
  const v=(e.clientX-g.lastX)/dt;g.vx=v;g.flick=g.flick*.5+v*.5;g.lastX=e.clientX;g.lastT=e.timeStamp;g.dx=dx;
  st.gap=Math.min(doorGap(dx,geoRef.current.width),geoRef.current.travel);
 }
 function up(e){
  const st=s.current,g=st.grab;if(!g||(e&&g.id!==e.pointerId))return;
  st.grab=null;root.current?.classList.remove('is-held');
  const cancelled=e?.type==='pointercancel';
  // A tap (no real movement) opens the door in one step, like the keyboard.
  if(!cancelled&&(!g.moved||shouldCommit({dx:g.dx||0,vx:g.flick,width:geoRef.current.width}))){run(st.gap);return;}
  st.mode='spring';st.v=Math.min(0,g.flick*1000);loop();
 }

 const style={'--door-jamb':`${geo.jamb}px`,'--door-sill':`${geo.sill}px`,'--door-handle':`${Math.round(geo.width*.2-geo.jamb)}px`};
 return <div ref={root} className={`door-opening${leaving?' is-leaving':''}${opening?' is-opening':''}${reduced?' is-reduced':''}`} style={style} data-door-opening>
  <a className="door-skip" href="#work" onClick={e=>{e.preventDefault();cancelAnimationFrame(s.current.raf);s.current.mode='done';onSkip?.();}}>Skip to work</a>
  <div className="door-room" aria-hidden="true" inert>
   {Array.from({length:SLICES},(_,i)=><div key={i} className="door-slice" ref={el=>{slices.current[i]=el;}} style={{clipPath:'inset(0 100% 0 0)'}}><div className="door-slice-in">{scene||<CounterScene lit/>}</div></div>)}
  </div>
  {!handed&&<div ref={front} className="door-front">
   <div ref={pool} className="door-pool" aria-hidden="true"/>
   <div className="door-wall" aria-hidden="true"/>
   <div ref={door} className="door-panel" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <div className="door-glass" aria-hidden="true"><i className="door-glint"/><i className="door-warm"/></div>
    <div ref={bloom} className="door-bloom" aria-hidden="true"/>
    <p className="door-sign" aria-hidden="true"><span>Sunset</span><em>Nails</em><small>Mesa, Arizona · Est. 2018</small></p>
    <div ref={title} className="door-title">
     <p className="door-kicker">Marketing, design and websites</p>
     <h1><span>John</span> <span>Vu</span></h1>
    </div>
    <button type="button" className="door-handle" aria-label="Slide the door open" disabled={opening} onClick={e=>{if(e.detail===0||reduced)run(s.current.gap);}}>
     <i aria-hidden="true"/>
    </button>
    <p className="door-hint" aria-hidden="true"><b>Slide the door open</b><span>→</span></p>
    <div className="door-rail" aria-hidden="true"/>
   </div>
   <div className="door-sill" aria-hidden="true"/>
   <i className="door-hairline" aria-hidden="true"/>
  </div>}
  <div ref={dustBox} className="door-dust-layer" aria-hidden="true"/>
  {!handed&&<div ref={kid} className="door-punch" data-door-punch aria-hidden="true" style={{width:geo.size,height:geo.size}}>
   <PunchFigure art={pose.pose} facing={pose.facing} still/>
   <span ref={bubble} className="door-bubble"/>
  </div>}
 </div>;
}
