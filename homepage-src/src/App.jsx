import { useEffect, useRef, useState } from 'react';
import { usePunchMotion } from './usePunchMotion';
import { PunchSprite } from './PunchSprite';
import { DoghouseLetter } from './DoghouseLetter';
import { wakeDuration, wakeFrameAt, STAND } from './punchWake';
import { PEEK_DURATION, peekFrameAt, WAKE_SKIP, peekDirection } from './punchPeek';
import design from './designSettings.json';

const A='/assets/';
export function App(){
 const [phase,setPhase]=useState('sleep'); const [wakeFrame,setWakeFrame]=useState(0);const [sound,setSound]=useState(false);const [reduced,setReduced]=useState(false); const audio=useRef(null);const startTouch=useRef(0);const peeked=useRef(false);const [peekDir,setPeekDir]=useState(1);
 useEffect(()=>{if(phase==='reveal'){window.parent.postMessage({type:'jtavu-reveal'},location.origin);const t=setTimeout(()=>window.parent.postMessage({type:'jtavu-enter'},location.origin),1200);return()=>clearTimeout(t)}},[phase]);
 const isOpen=phase==='open'; const awake=!['sleep','hint'].includes(phase);
 const {character,motion,atHome,goHome,visitProject}=usePunchMotion(phase,reduced);
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');setReduced(q.matches);const change=()=>setReduced(q.matches);q.addEventListener('change',change);return()=>q.removeEventListener('change',change)},[]);
 useEffect(()=>{document.body.style.overflow=isOpen?'':'hidden';return()=>{document.body.style.overflow=''}},[isOpen]);
 useEffect(()=>{const delay={peek:PEEK_DURATION,waking:wakeDuration-(peeked.current?WAKE_SKIP:0)+150,emerging:1000,reveal:1200}[phase];const next={peek:'waking',waking:'emerging',emerging:'ready',reveal:undefined}[phase];if(!next)return;const t=setTimeout(()=>setPhase(next),reduced?200:delay);return()=>clearTimeout(t)},[phase,reduced]);
 useEffect(()=>{if(phase!=='waking')return;const skip=peeked.current?WAKE_SKIP:0;setWakeFrame(reduced?STAND:wakeFrameAt(skip));if(reduced)return;let id;const start=performance.now()-skip;const tick=now=>{const elapsed=now-start;setWakeFrame(wakeFrameAt(elapsed));if(elapsed<wakeDuration)id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id)},[phase,reduced]);
 useEffect(()=>{if(phase!=='peek')return;setWakeFrame(peekFrameAt(0));let id;const start=performance.now();const tick=now=>{const elapsed=now-start;setWakeFrame(peekFrameAt(elapsed));if(elapsed<PEEK_DURATION)id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id)},[phase]);
 function chirp(){if(!sound)return;try{audio.current ||=new (window.AudioContext||window.webkitAudioContext)();audio.current.resume();const o=audio.current.createOscillator(),g=audio.current.createGain();o.type='sine';o.frequency.setValueAtTime(640,audio.current.currentTime);o.frequency.exponentialRampToValueAtTime(420,audio.current.currentTime+.12);g.gain.setValueAtTime(.035,audio.current.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.current.currentTime+.15);o.connect(g);g.connect(audio.current.destination);o.start();o.stop(audio.current.currentTime+.16)}catch{}}
 function nudge(){if(phase==='sleep')setPhase('hint');if(phase==='ready'){chirp();setPhase('reveal')}}
 function wake(e){if(phase!=='sleep'&&phase!=='hint')return;chirp();if(reduced){peeked.current=false;setPhase('waking');return}const r=character.current?.getBoundingClientRect();setPeekDir(peekDirection(e?.clientX,r?r.left+r.width/2:NaN));peeked.current=true;setPhase('peek')}
 useEffect(()=>{function wheel(e){if(isOpen||e.target.closest?.('.design-editor'))return;e.preventDefault();if(e.deltaY>5)nudge()};function key(e){if(e.key==='ArrowDown'&&phase==='ready')return;if(e.target instanceof HTMLElement && ['BUTTON','A','INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(['ArrowDown','PageDown',' '].includes(e.key)&&!isOpen){e.preventDefault();nudge()}};function touch(e){if(e.target.closest?.('.design-editor'))return;if(!isOpen&&startTouch.current-e.touches[0].clientY>25){e.preventDefault();nudge()}};window.addEventListener('wheel',wheel,{passive:false});window.addEventListener('keydown',key);window.addEventListener('touchmove',touch,{passive:false});return()=>{window.removeEventListener('wheel',wheel);window.removeEventListener('keydown',key);window.removeEventListener('touchmove',touch)}},[phase,isOpen]);
 function reset(){window.scrollTo(0,0);peeked.current=false;setPhase('sleep')}
 return <div className="site-shell" style={{'--ink':design.ink,'--paper':design.paper,'--house':design.house,'--word-font':design.font,'--house-width':`${design.houseWidth}em`,'--house-height':`${design.houseHeight}em`,'--house-gap':`${design.houseGap}em`,'--punch-start':`${design.punchX}%`,'--word-size':`${design.size}vw`}}>
 {!isOpen&&<section className={`intro ${phase} ${reduced?'reduced':''}`} aria-label="JTAVU introduction" onTouchStart={e=>startTouch.current=e.touches[0].clientY}>
  <div className="word-scene">
   <div className="wordmark" aria-label="JTAVU"><button className="wordmark-copy" aria-label="Explore JTAVU" onClick={nudge}>{design.left}</button><button className="house-button" aria-label={!awake?"Wake Punch":atHome?"Bring Punch out of his little house":"Punch’s little house"} onClick={e=>awake?goHome():wake(e)} disabled={phase==='peek'||phase==='waking'||phase==='emerging'}><DoghouseLetter/></button><button className="wordmark-copy" aria-label="Explore John’s world" onClick={nudge}>{design.right}</button></div>
   <button ref={character} className={`punch ${awake&&!atHome?'awake':'sleeping'} ${phase==='peek'?'is-peeking':''} ${phase==='waking'?'is-waking':''} ${phase==='waking'&&wakeFrame===6?'is-stretching':''} ${phase==='waking'&&wakeFrame===STAND?'is-shaking':''}`} style={{'--peek-dir':peekDir}} aria-label={awake?'Punch is awake':'Wake Punch'} onClick={wake} disabled={awake}>
    <PunchSprite frame={motion.walking?motion.frame:!awake||atHome||wakeFrame===STAND?0:wakeFrame} walking={motion.walking} standing={!motion.walking&&awake&&!atHome&&(wakeFrame===STAND||(motion.standing&&phase!=='waking'))} facing={motion.facing} withPlush/><span className="sleep-z" aria-hidden="true"><span>Z</span><span>Z</span><span>Z</span></span>
   </button>
  </div>
  <div className="dialogue-space" aria-live="polite" aria-atomic="true">
   {(!awake||(phase==='peek'&&wakeFrame!==5))&&<button className={`hint doorway-hint ${phase==='peek'?'is-leaving':''}`} onClick={wake} disabled={phase==='peek'}>Psst… wake Punch.</button>}
   {((phase==='peek'&&wakeFrame===5)||phase==='waking'||phase==='emerging')&&<p className={`wake-note peek-hello ${phase==='emerging'?'is-leaving':''}`}>Oh, hey.</p>}
   {phase==='ready'&&<div className="speech"><p>Take a look around.<br/><small>Click a blank spot. I’ll follow.</small></p><button onClick={()=>setPhase('reveal')}>Explore the page <span aria-hidden="true">↓</span></button></div>}
  </div>
  <div className="intro-controls"><button onClick={()=>setSound(!sound)} aria-pressed={sound}>Sound {sound?'on':'off'}</button>{awake&&phase!=='peek'&&phase!=='waking'&&<span className="movement-hint">Click a blank spot to let Punch wander.</span>}</div>
 </section>}
 </div>
}
