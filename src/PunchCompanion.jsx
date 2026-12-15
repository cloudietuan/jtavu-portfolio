import {punchSize} from './punchSize.js';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import './punchControls.css';
import {worldLandmarks,findWorldTarget,clearTravel} from './punchWorld';
import {planCharacterMove,sampleCharacterMove} from './punchMoves';
import {skillBeat} from './punchSkills';
import {portalTransition} from './punchPortal';
import {projectList} from './projects';
import {PunchTools} from './PunchTools';
import {PunchSprite} from './PunchSprite';
import {plushMarkup,detectFluff} from './punchRig.js';
import {plushSize,besidePlush,setDownX,pickPlushHabit,plushLanding,shouldRetrieve,tapAction,queuedFlip,retrievePlan,RETRIEVE_TIMING} from './punchPlush.js';
import {jumpPoint as arcPoint} from './punchTerrain.js';
const PLUSH_HTML={__html:plushMarkup('page',{fluff:detectFluff()})};
import {choosePlaygroundMoment,swingPoint,swingRotation} from './punchBrain';
import {companionDock,resolvePresence,scrollDisposition} from './punchPresence';
import {advanceMovement} from './punchMovement';
import {safePoint as findSafePoint,clampPoint,isClear,findClimbCorridor,findReturnStation} from './punchSafety';
import {imageSurface,textSurfaceTop,tiltedSurface,buildPlatforms,choosePlatform,jumpPoint,jumpDuration,flingStep,findDropTarget} from './punchTerrain';
import {tailWag} from './punchArticulation';
import {createAgent,decide,tickDrives,settle,rememberVisit} from './punchAgent';
import {planRoutine,sampleRoutine,jumpPhase,JUMP_LAND} from './punchRoutines';
import {createMonkeyRunner} from './punchMonkeyRun.js';
import {chooseMonkeyMove,hangableEdges,climbableSides} from './punchMonkey.js';
import {walkFrame} from './punchFrames.js';
import {loadMemory,saveMemory,forgetMemory,startVisit,practise as practiseSkill,skillLevel,knows,unlockLabel,noteProject,notePlace,addBuild,removeBuild,nextBuild,favouriteProject,noteText} from './punchMemory.js';
import {PunchPlayground} from './PunchPlayground.jsx';
import {clearSpotNear,anchorOf,fixtureSize} from './punchPlayground.js';
const sound=name=>{try{window.__punchSound?.play(name);}catch{}};
// Undersides he can hang from and swing along, and sides he can climb.
const HANG_EDGES='.site-header,.story-image,.index-preview,.scroll-portfolio h2,.offer-card,.highlight-card,.hall-frame>button,.exp-door,.punch-fixture-shelf,[data-punch-surface=bar],[data-punch-surface=sign],[data-punch-surface=ledge]';
const CLIMB_SIDES='.story-image,.index-preview,.offer-card,.highlight-card,.hall-frame>button,.exp-door,.canvas .object:not(.ball),[data-punch-surface=ledge],[data-punch-surface=sign],[data-punch-surface=rope]';
const PAGE_BLOCKERS='h1,h2,h3,h4,p,a,button,li,img,video,input,select,textarea,label,figure,blockquote,summary';
// What he does when a story chapter arrives (window.__punchStory / punch:chapter).
const CHAPTER_ACTS={0:{routine:'yawn',say:'Morning. Welcome to my tent.'},1:{monkey:'sign',routine:'lookUp',say:'I’m Punch. I’ll show you where John got his start.'},2:{routine:'readPlush',say:'I’m on front-desk duty at Sunset Nails.'},3:{carry:true,routine:'frontHello',say:'I saved you a seat. Let me straighten it.'},4:{walk:true,routine:'showPlush',say:'A runway! Oh. I’m in the way.'},5:{routine:'bananaReach',say:'Bayu builds for local shops. I’ll put the sign up.'},6:{routine:'showPlush',say:'The prints are drying. Don’t touch, they’re still wet.'},7:{routine:'readPlush',say:'John’s notes. I’m in the picture, look.'},8:{routine:'pointAt',say:'Have something in mind? John’s listening.'}};
// Real page surfaces Punch may stand on. His feet rest on their top edge.
const TERRAIN='.canvas .object:not(.ball),.scroll-portfolio h2,.story-image,.story-statement,.index-preview,.index-project h3,.index-project>p,.highlight-card,.offer-card,.exp-group>h3,.about-section>p,.contact-section>a:first-of-type,.footer-word,.hero-city .tower,.hall-frame>button,.john-bubble,.exp-door,.punch-fixture-shelf,.punch-fixture-lookout,[data-punch-surface=ledge],[data-punch-surface=sign]';
// The volleyball is not a resting surface: nobody his size can balance on a ball.
// Measured once per image: how much of it is transparent padding on each side.
const imageInsetCache=new Map();
function imageInsets(img){
 if(!img?.complete||!img.naturalWidth)return null;
 if(imageInsetCache.has(img.currentSrc||img.src))return imageInsetCache.get(img.currentSrc||img.src);
 let insets=null;
 try{
  const w=64,h=Math.max(1,Math.round(64*img.naturalHeight/img.naturalWidth)),c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);const d=ctx.getImageData(0,0,w,h).data;
  let t=h,b=-1,l=w,r=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>60){if(y<t)t=y;if(y>b)b=y;if(x<l)l=x;if(x>r)r=x;}
  if(b>=0)insets={top:t/h,bottom:(h-1-b)/h,left:l/w,right:(w-1-r)/w};
 }catch{}
 imageInsetCache.set(img.currentSrc||img.src,insets);return insets;
}
// Capital-letter height for a font, measured once per font.
const capCache=new Map();
function fontMetrics(font){
 if(capCache.has(font))return capCache.get(font);
 let m=null;try{const ctx=document.createElement('canvas').getContext('2d');ctx.font=font;const t=ctx.measureText('HE');m={fontAscent:t.fontBoundingBoxAscent,fontDescent:t.fontBoundingBoxDescent,capAscent:t.actualBoundingBoxAscent};}catch{}
 capCache.set(font,m);return m;
}
// How wide a surface must be, in body widths, before he will lie down on it.
const ROOMY=1.4;
const TEXT_SURFACE='H1,H2,H3,P,A';
function rotationOf(element){
 const cs=getComputedStyle(element);let a=0;
 if(cs.transform&&cs.transform!=='none'){try{const m=new DOMMatrixReadOnly(cs.transform);a+=Math.atan2(m.b,m.a);}catch{}}
 const r=parseFloat(cs.rotate);if(Number.isFinite(r))a+=r*Math.PI/180;
 return a;
}
function surfaceRect(element){
 const b=element.getBoundingClientRect(),box={left:b.left,right:b.right,top:b.top,bottom:b.bottom};
 const img=element.matches('.canvas .object')?element.querySelector('img'):null;
 // Tilted cards and props: follow the slanted top edge, not the bounding box.
 const angle=rotationOf(element);
 if(Math.abs(angle)>.004&&element.offsetWidth){
  const t=tiltedSurface({cx:(b.left+b.right)/2,cy:(b.top+b.bottom)/2,width:element.offsetWidth,height:element.offsetHeight,angle,insets:img?imageInsets(img):null});
  return sized({left:t.left,right:t.right,top:t.top,bottom:b.bottom,cx:t.cx,slope:t.slope});
 }
 if(img){const ib=img.getBoundingClientRect();return sized(imageSurface({left:ib.left,right:ib.right,top:ib.top,bottom:ib.bottom},imageInsets(img)));}
 if(TEXT_SURFACE.includes(element.tagName)){
  const cs=getComputedStyle(element),m=fontMetrics(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`);
  const lh=parseFloat(cs.lineHeight);
  if(m&&Number.isFinite(lh))box.top=textSurfaceTop({top:b.top,paddingTop:parseFloat(cs.paddingTop)||0,borderTop:parseFloat(cs.borderTopWidth)||0,lineHeight:lh,...m});
 }
 return sized(box);
}
const sized=r=>({...r,width:r.right-r.left,height:r.bottom-r.top});
const DOCK_REST=10000;
const terrainIds=new WeakMap();let terrainCount=0;
const terrainId=element=>{if(!terrainIds.has(element))terrainIds.set(element,`surface-${++terrainCount}`);return terrainIds.get(element);};
const chapters={work:'Things John’s built.', 'project-sunset':'This one started with the family salon.', 'project-apparel':'These ideas made it onto actual clothes.', highlights:'Start here. These are the big ones.',offer:'Need something built? This part’s for you.',experience:'Everything else John’s been up to.',about:'You’ve met the work. Here’s John.',contact:'Have an idea? Say hi.'};
export function PunchCompanion({active,building,navigate,onBuild,paused=false,onPausedChange,arrival,playground=true}){
 const docked=useRef(false),panel=useRef(null),opener=useRef(null),body=useRef(null),shadowRef=useRef(null),dustLayer=useRef(null),pos=useRef({x:130,y:250}),target=useRef({x:130,y:250}),velocity=useRef({x:0,y:0}),distance=useRef(0),drag=useRef(null),tour=useRef(0),greeted=useRef(false),petTimer=useRef(null),obstacleCache=useRef({at:0,rects:[],all:[],sy:0,key:NaN,w:0,h:0}),menuOpen=useRef(false),initialized=useRef(false),toolAction=useRef(null),scrollPosition=useRef(0),lastSkill=useRef(null),scrollReturn=useRef(null),speechCheck=useRef(0),worldIntent=useRef(null),lastScrollAt=useRef(0),reactionTimer=useRef(null);
 // Resident mode: his own mind (agent) and where he is standing (resident).
 const actedChapters=useRef(new Set());
 const agent=useRef(createAgent()),resident=useRef({perch:null,jump:null,walkTo:null,walkSpeed:120,routine:null,fling:null,next:null,emoteIndex:-1,scrollV:0,scrollDir:0,scrollDist:0,scrollHopAt:0,riding:false,offSince:0,dockSince:0,platforms:[],covers:[],controls:[],headerBottom:0,scannedAt:0,prefer:null,lastStartle:0,scrollAt:0}),cursor=useRef({x:0,y:0,at:-1e9}),hover=useRef({host:null,at:0}),userAt=useRef(0),autoNap=useRef(false);
 const facingRef=useRef(1);
 // Frame-by-frame overrides from the monkey runner (no React re-render per frame).
 const live=useRef(null),perfEl=useRef(null),playReg=useRef(null),lastMonkey=useRef(''),lastTap=useRef(0),peel=useRef(null),peelEl=useRef(null);
 const bananaSense=useRef({x:-1,y:-1,movedAt:0,noticeAt:-1e9,followAt:-1e9,leapAt:-1e9,grabAt:-1e9,reachAt:-1e9});
 const social=useRef({petAt:-1e9,hoverStill:0,cx:-1,cy:-1,boredAt:-1e9,noticeAt:-1e9,buildAt:-1e9,chapter:null,greeted:false});
 const memory=useRef(null);if(!memory.current)memory.current=loadMemory();
 const [builds,setBuilds]=useState(()=>memory.current.builds||[]),[ghost,setGhost]=useState(null);
 function remember(update){memory.current=saveMemory(update(memory.current));return memory.current;}
 function practise(skill){const m=remember(mm=>practiseSkill(mm,skill));if(m.learned?.length){const name=m.learned[0];showEmote('!');speak(`Learned ${unlockLabel(name)}!`);}}
 function skill(name){const m=memory.current;return Math.min(1,skillLevel(m,name)+(name==='brachiate'&&knows(m,'chainSwing')?.15:0)+(name==='climb'&&knows(m,'fastClimb')?.15:0));}
 const fns=useRef({});
 const monkey=useRef(null);
 if(!monkey.current)monkey.current=createMonkeyRunner({
  size:()=>fns.current.size,pos,live,perf:()=>perfEl.current,
  surfaceRect:el=>surfaceRect(el),headerBottom:()=>resident.current.headerBottom||0,
  facing:()=>facingRef.current||1,
  launch:(vx,vy)=>fns.current.launch(vx,vy),leavePerch:()=>fns.current.leaveForMove(),
  perchOn:(el,x,o)=>fns.current.perchOn(el,x,o),landed:f=>fns.current.landed(f),
  dust:(x,y,k)=>fns.current.kickDust(x,y,k),practise:k=>fns.current.practise(k),skill:k=>fns.current.skill(k),
  hopNear:()=>fns.current.hopNear(),
 });
 // His orangutan plush. mode: 'with' (he has it), 'rest' (on a page surface), 'held' (the visitor is dragging it), 'falling'.
 const plush=useRef({mode:'with',element:null,id:null,fx:0,x:-999,y:-999,vy:0,tilt:0,landing:null,grab:null,fetchAt:0,unseenSince:0,pt:null}),plushEl=useRef(null),clicks=useRef(0);
 const [plushWith,setPlushWith]=useState(true),[dragSwing,setDragSwing]=useState(0);
 function setPlushMode(mode,extra={}){Object.assign(plush.current,{mode,...extra});setPlushWith(mode==='with');}
 const [emote,setEmote]=useState(null),emoteTimer=useRef(null);
 function showEmote(symbol){if(!symbol)return;if(!playfulRef.current&&!['?','!','hi!','♥','z'].includes(symbol))return;clearTimeout(emoteTimer.current);setEmote({symbol,key:performance.now()});emoteTimer.current=setTimeout(()=>setEmote(null),1500);}
 // Calm host by default; the playful resident is one tap away.
 const [playful,setPlayful]=useState(()=>{try{return sessionStorage.getItem('jtavu-punch-playful')!=='false'}catch{return false}});const playfulRef=useRef(playful);playfulRef.current=playful;
 useEffect(()=>{try{sessionStorage.setItem('jtavu-punch-playful',String(playful))}catch{}},[playful]);
 const [freeRoam,setFreeRoam]=useState(()=>{try{return sessionStorage.getItem('jtavu-punch-free-roam')!=='false'}catch{return true}});
 const [reaction,setReaction]=useState(''),[feedback,setFeedback]=useState('');
 const [dragging,setDragging]=useState(false),[pose,setPose]=useState({walking:false,frame:2,facing:1}),[menu,setMenu]=useState(false),[sleep,setSleep]=useState(false),[speech,setSpeech]=useState(''),[petting,setPetting]=useState(false),[systemReduced,setSystemReduced]=useState(false),[quietMotion,setQuietMotion]=useState(()=>{try{return sessionStorage.getItem('jtavu-punch-less-motion')==='true'}catch{return false}}),[size,setSize]=useState(96),[placement,setPlacement]=useState({side:'left',below:true}),[toolView,setToolView]=useState({tool:null,anchor:{x:0,y:0},progress:0});
 const roam=!paused;const reduced=systemReduced||quietMotion;
 // Living on the page is the default. Pause, reduced motion and the roaming
 // preference each return him to the predictable corner dock.
 const living=freeRoam&&roam&&!reduced;const livingRef=useRef(false);livingRef.current=living;
 useEffect(()=>{try{sessionStorage.setItem('jtavu-punch-free-roam',String(freeRoam))}catch{}},[freeRoam]);
 useEffect(()=>{try{sessionStorage.setItem('jtavu-punch-less-motion',String(quietMotion))}catch{}},[quietMotion]);
 function setRoam(update){const next=typeof update==='function'?update(roam):update;onPausedChange?.(!next);}
 const interactive=active;
 const chapterLine=useRef(false);
 function speak(text){chapterLine.current=false;setSpeech(text);}
 // Page text and controls he must not cover. Measuring ~300 elements is costly on phones,
 // so rects are kept in page coordinates and only shifted by the scroll between measurements.
 function obstacles(force=false){const now=performance.now(),c=obstacleCache.current,sy=window.scrollY;
  if(force||now-c.at>600||c.w!==innerWidth||c.h!==innerHeight){c.at=now;c.w=innerWidth;c.h=innerHeight;c.sy=sy;c.all=[...document.querySelectorAll('a,button,input,textarea,select,summary,dialog,h1,h2,h3,p')].filter(e=>!e.closest('.punch-companion,.punch-control-panel,.punch-plush')).map(e=>e.getBoundingClientRect()).filter(b=>b.width&&b.height&&b.top<innerHeight*3&&b.bottom>-innerHeight*2);c.key=NaN;}
  if(c.key===sy)return c.rects;
  const d=c.sy-sy;c.key=sy;c.rects=(d?c.all.map(b=>({left:b.left,right:b.right,width:b.width,height:b.height,top:b.top+d,bottom:b.bottom+d,x:b.x,y:b.y+d})):c.all).filter(b=>b.top<innerHeight&&b.bottom>0);
  return c.rects;}
 function safePoint(x,y){return findSafePoint({x,y},innerWidth,innerHeight,punchSize(innerWidth),obstacles());}
 function cancelTool(reason='interrupted'){if(body.current&&toolAction.current)body.current.dataset.lastInterruption=reason;if(body.current)body.current.style.opacity='1';toolAction.current?.subject?.element?.classList.remove('punch-playing-ball');toolAction.current=null;body.current?.style.setProperty('--punch-swing-angle','0deg');setToolView(old=>old.tool?{tool:null,anchor:old.anchor,progress:0}:old);}
 function react(kind,duration=900){clearTimeout(reactionTimer.current);setReaction(kind);reactionTimer.current=setTimeout(()=>setReaction(''),duration);}
 function stopAction(preservePosition=true){clearTimeout(reactionTimer.current);clearTimeout(petTimer.current);setPetting(false);setReaction('');worldIntent.current=null;scrollReturn.current=null;cancelTool();setPose(old=>old.walking?{...old,walking:false,frame:2}:old);velocity.current={x:0,y:0};if(!preservePosition)pos.current=safePoint(pos.current.x,pos.current.y);target.current={...pos.current};}
 // Pose objects carry which sheet to draw from plus a small procedural transform.
 const facingNow=()=>facingRef.current||1;
 const poseKey=o=>`${o.art||''}|${o.walking}|${o.kind}|${o.frame}|${o.action}|${o.facing}|${o.transform}|${o.head||0}|${o.tail||0}|${o.move||''}|${o.progress||0}`;
 function showPose(next){setPose(old=>poseKey(old)===poseKey(next)?old:next);}
 function plainPose(){setPose(old=>old.walking||old.kind||old.art||old.transform||old.head||old.tail?{walking:false,frame:2,facing:old.facing}:old);}
 // Little pixel dust puffs where his feet hit the surface.
 function kickDust(x,y,strength=.5){
  if(reduced||!dustLayer.current)return;
  const n=3+Math.round(5*strength);
  for(let i=0;i<n;i++){
   const d=document.createElement('i'),dir=i%2?1:-1,spread=(10+Math.random()*26)*(.6+strength),sz=Math.round(3+Math.random()*3*(.5+strength));
   d.className='punch-dust';d.style.cssText=`left:${x+dir*size*.12}px;top:${y-2}px;width:${sz}px;height:${sz}px`;
   dustLayer.current.appendChild(d);
   d.animate([{transform:'translate(-50%,-50%)',opacity:.9},{transform:`translate(calc(-50% + ${(dir*spread).toFixed(1)}px),calc(-50% - ${(6+Math.random()*12*strength).toFixed(1)}px)) scale(.5)`,opacity:0}],{duration:420+Math.random()*220,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>d.remove();
  }
 }
 // Where the ground is under him right now: his surface, the surface a jump
 // is heading for, or the nearest surface below him while he falls.
 function groundBelow(){
  const r=resident.current,x=pos.current.x,y=pos.current.y;
  if(docked.current||r.perch)return y;
  if(r.jump&&r.jump.element?.isConnected){const b=surfaceRect(r.jump.element);return b.slope?b.top+b.slope*(x-b.cx):b.top;}
  let best=innerHeight;
  for(const p of r.platforms||[])if(x>=p.left&&x<=p.right&&p.y>=y-2&&p.y<best)best=p.y;
  return best;
 }
 function motionTransform(lean=0,lift=0,squash=[1,1],facing=1){
  if(!lean&&!lift&&squash[0]===1&&squash[1]===1)return undefined;
  return `translateY(${-lift.toFixed(1)}px) rotate(${(lean*facing).toFixed(1)}deg) scale(${squash[0].toFixed(3)},${squash[1].toFixed(3)})`;
 }
 function startRoutine(name,now,facing){
  const plan=planRoutine(name);
  if(!plan)return;
  resident.current.routine={plan,started:now,facing:facing||facingNow()};
  resident.current.walkTo=null;
 }
 function endRoutine(now){
  const r=resident.current;if(!r.routine)return;
  r.routine=null;agent.current=settle(agent.current,now,700+Math.random()*1500);
  plainPose();
 }
 // ---- His plush ----
 // Where the plush's feet are in the viewport, from the surface it sits on.
 function plushPoint(){
  const q=plush.current;if(q.mode!=='rest'||!q.element?.isConnected)return null;
  const box=q.element.getBoundingClientRect();
  if(box.bottom<-innerHeight||box.top>innerHeight*2)return {x:box.left+q.fx,y:box.top,far:true};
  const b=surfaceRect(q.element);if(!b.width)return null;
  const x=Math.max(b.left+8,Math.min(b.right-8,b.left+q.fx));
  return {x,y:b.slope?b.top+b.slope*(x-b.cx):b.top};
 }
 function plushVisible(pt){return !!pt&&!pt.far&&pt.y>resident.current.headerBottom+size*.35&&pt.y<innerHeight-4&&pt.x>0&&pt.x<innerWidth;}
 function spanOf(b){const edge=size/2+12;return {minX:Math.max(b.left+size*.3,edge),maxX:Math.min(b.right-size*.3,innerWidth-edge)};}
 // He sets it down just in front of him, on the surface he is standing on.
 function putPlushDown(){
  // Every drawn frame has the plush in his arms, so it never goes down on the page
  // (that would draw a second plush).
  return false;
  const r=resident.current;if(plush.current.mode!=='with'||!r.perch?.element?.isConnected)return false;
  const b=surfaceRect(r.perch.element);if(!b.width)return false;
  const x=setDownX(pos.current.x,facingNow(),{minX:b.left+10,maxX:b.right-10},size);
  setPlushMode('rest',{element:r.perch.element,id:r.perch.id,fx:x-b.left,unseenSince:0});return true;
 }
 // Start one of his habits with it from where he stands now.
 function plushHabit(habit,now){
  const r=resident.current,q=plush.current,p=r.perch;if(!p?.element?.isConnected)return false;
  const b=surfaceRect(p.element),span=spanOf(b);
  if(habit==='putDown'){if(!putPlushDown())return false;startRoutine('glance',now,-facingNow());return true;}
  if(habit==='hug'&&q.mode==='with'){startRoutine('hug',now);return true;}
  const pt=q.pt||plushPoint();if(q.mode!=='rest'||!pt||pt.far)return false;
  if(habit==='visit'||q.element!==p.element){
   const target=scanTerrain(true).find(t=>t.element===q.element);if(!target)return false;
   jumpTo(target,besidePlush(pt.x,pos.current.x,{minX:target.minX,maxX:target.maxX},size),now);
   r.next={type:'plush',habit:habit==='visit'?'hug':habit};agent.current=settle(agent.current,now,15000);return true;
  }
  r.routine=null;r.walkTo=besidePlush(pt.x,pos.current.x,span,size)-b.left;r.walkSpeed=habit==='tote'?110:85;
  r.next={type:'plush',habit};agent.current=settle(agent.current,now,15000);return true;
 }
 // He has arrived beside it (walking or after a hop).
 function plushArrive(habit,now){
  const r=resident.current,q=plush.current;r.next=null;
  if(habit==='carried'){if(Math.random()<.5)startRoutine('hug',now);else if(putPlushDown())startRoutine('glance',now,-facingNow());else startRoutine('sit',now);return;}
  const pt=q.pt||plushPoint();
  if(q.mode!=='rest'||!pt||q.element!==r.perch?.element){agent.current=settle(agent.current,now,1200);return;}
  const facing=pt.x>=pos.current.x?1:-1;
  if(Math.abs(pt.x-pos.current.x)>size*1.1){
   // Not quite there yet (the surface moved): one more try, then let it be.
   if(!r.plushRetry){r.plushRetry=true;plushHabit(habit,now);}else{r.plushRetry=false;agent.current=settle(agent.current,now,1200);}return;
  }
  r.plushRetry=false;
  if(habit==='glance'){startRoutine('glance',now,-facing);return;}
  setPlushMode('with');showEmote('♥');
  if(habit==='tote'){
   const b=surfaceRect(r.perch.element),span=spanOf(b),x=span.minX+(span.maxX-span.minX)*Math.random();
   if(Math.abs(x-pos.current.x)>size*.6){r.walkTo=x-b.left;r.walkSpeed=80;r.next={type:'plush',habit:'carried'};return;}
  }
  startRoutine('hug',now,facing);
 }
 // When he is free to choose: sometimes the plush wins.
 function tryPlushHabit(now){
  return false;
  const r=resident.current,q=plush.current,pt=q.pt;
  const habit=pickPlushHabit({mode:q.mode,sameSurface:!!pt&&q.element===r.perch?.element,visible:plushVisible(pt),otherSurface:!!pt&&q.element!==r.perch?.element&&r.platforms.some(t=>t.element===q.element),calm:!playfulRef.current});
  return habit?plushHabit(habit,now):false;
 }
 function backflip(){
  const r=resident.current;if(!livingRef.current||!r.perch||r.jump||r.fling||sleep)return false;
  r.walkTo=null;r.next=null;startRoutine('backflip',performance.now());agent.current={...agent.current,until:Infinity};return true;
 }
 // The visitor dropped it, or he let go of it: it falls onto the surface below.
 function plushStep(now,dt){
  const q=plush.current,el=plushEl.current;if(!el)return;
  const ps=plushSize(size);
  const place=(x,y,tilt=0)=>{
   const hidden=y-ps*.9<resident.current.headerBottom-ps*.5||y>innerHeight+ps;
   el.style.visibility=hidden?'hidden':'';
   el.style.transform=`translate(${(x-ps/2).toFixed(1)}px,${(y-ps*.92).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
  };
  if(body.current&&body.current.dataset.plush!==q.mode)body.current.dataset.plush=q.mode;
  if(q.mode==='with'){q.pt=null;return;}
  if(q.mode==='held'){place(q.x,q.y,q.tilt||0);return;}
  if(q.mode==='falling'){
   if(!q.landing){
    const res=plushLanding(scanTerrain(true,true),q.x,q.y);
    // Nowhere to land at all: he catches it.
    if(!res){setPlushMode('with');showEmote('!');return;}
    q.landing=res;q.vy=q.vy||0;
   }
   const t=q.landing.platform.element;
   if(!t?.isConnected){q.landing=null;return;}
   const b=surfaceRect(t),tx=Math.max(b.left+10,Math.min(b.right-10,q.landing.x)),ty=b.slope?b.top+b.slope*(tx-b.cx):b.top;
   q.vy+=2200*dt;q.y+=q.vy*dt;q.x+=(tx-q.x)*Math.min(1,dt*7);q.tilt=(q.tilt||0)*.9;
   if(q.y>=ty){
    setPlushMode('rest',{element:t,id:q.landing.platform.id,fx:tx-b.left,landing:null,vy:0,tilt:0,unseenSince:0,fetchAt:livingRef.current?now+650:0});
    el.animate?.([{scale:'1.12 .84'},{scale:'1 1'}],{duration:260,easing:'ease-out'});
    place(tx,ty);return;
   }
   place(q.x,q.y,q.tilt);return;
  }
  const pt=plushPoint();q.pt=pt;
  if(!pt){setPlushMode('with');return;}
  if(!pt.far)place(pt.x,pt.y);else el.style.visibility='hidden';
 }
 // The errand to fetch a plush that is out of sight: a hop off the screen edge toward
 // it, a moment away, then a hop back onto a visible surface carrying it.
 function startErrand(plan,now){
  const r=resident.current;r.perch=null;r.walkTo=null;r.routine=null;r.next=null;r.jump=null;r.fling=null;docked.current=false;
  r.errand={stage:'leave',plan,from:{...pos.current},started:now};
 }
 function errandStep(now){
  const r=resident.current,e=r.errand,{exit,side}=e.plan;
  if(e.stage==='leave'){
   const t=Math.min(1,(now-e.started)/RETRIEVE_TIMING.leave),facing=side;
   pos.current=arcPoint(e.from,exit,t);target.current={...pos.current};velocity.current={x:0,y:0};
   if(t<.15)showPose({walking:false,kind:'action',action:'portal',frame:2,facing,transform:motionTransform(0,0,[1.06,.9],facing)});
   else showPose({walking:false,kind:'action',action:e.plan.dir==='up'?'ladder':'swing',frame:2,facing,transform:motionTransform(e.plan.dir==='up'?-6:8,0,[.96,1.06],facing)});
   if(t>=1){e.stage='away';e.started=now;setPlushMode('with');}
   return;
  }
  // Away, out of sight, picking it up. Then back onto something the visitor can see.
  if(now-e.started<RETRIEVE_TIMING.away)return;
  r.errand=null;
  if(relocate(now,{nearby:true})){r.next={type:'plush',habit:'carried'};showEmote('♥');}
 }
 function callPunch(){const q=plush.current;if(q.mode!=='rest')return;q.fetchAt=performance.now();userAt.current=performance.now();}
 function leavePerch(){const r=resident.current;r.errand=null;r.perch=null;r.jump=null;r.walkTo=null;r.routine=null;r.fling=null;r.next=null;r.offSince=0;plainPose();}
 // Thrown, dropped, or stepping off a ledge: real gravity until something catches him.
 function launch(vx,vy,{slide=false}={}){
  const r=resident.current,now=performance.now(),fromEl=slide?r.perch?.element||null:null;r.perch=null;r.jump=null;r.walkTo=null;r.routine=null;r.next=null;docked.current=false;
  // A slide starts with a quick plop onto his seat before he lets go.
  // Already sliding a moment ago (caught mid-scroll), he keeps his seat and goes on.
  const chained=slide&&now-(r.slideEnded||0)<450;
  r.fling={x:pos.current.x,y:pos.current.y,vx,vy,bounces:0,spin:0,started:now,scrollY:window.scrollY,slide,fromEl,sitUntil:slide&&!chained?now+170:0};
  if(slide&&!chained)showEmote(['whee','wheee!','♪'][Math.floor(Math.random()*3)]);
 }
 function scanTerrain(force=false,light=false){
  const r=resident.current,now=performance.now();
  if(!force&&now-r.scannedAt<250)return r.platforms;
  if(light){
   // In flight only surface positions matter, and they move every frame while scrolling.
   const header=document.querySelector('.site-header')?.getBoundingClientRect();r.headerBottom=header?Math.max(0,header.bottom):0;
   // Re-measuring every surface each frame made scrolling stutter on phones. Measure at most
   // every 300ms and shift the saved page positions by how far the page has scrolled since.
   const t=r.terrainCache;
   if(!t||now-t.at>300||t.w!==innerWidth){r.terrainCache={at:now,w:innerWidth,sy:window.scrollY,nodes:[...document.querySelectorAll(TERRAIN)].map(element=>({element,id:terrainId(element),rect:surfaceRect(element)}))};}
   const c=r.terrainCache,d=c.sy-window.scrollY;
   const nodes=d?c.nodes.map(n=>({...n,rect:{...n.rect,top:n.rect.top+d,bottom:n.rect.bottom+d,...(n.rect.cy!=null?{cy:n.rect.cy+d}:{})}})):c.nodes;
   return r.platforms=buildPlatforms(nodes,{width:innerWidth,height:innerHeight,size,top:r.headerBottom});
  }
  r.scannedAt=now;
  const header=document.querySelector('.site-header')?.getBoundingClientRect();
  r.headerBottom=header?Math.max(0,header.bottom):0;
  const nodes=[...document.querySelectorAll(TERRAIN)].map(element=>({element,id:terrainId(element),rect:surfaceRect(element)}));
  r.terrainCache={at:now,w:innerWidth,sy:window.scrollY,nodes};
  r.controls=[...document.querySelectorAll('a,button,summary,input,select,textarea')].filter(e=>!e.closest('.punch-companion,.punch-control-panel,.punch-plush,.canvas .object')).map(e=>e.getBoundingClientRect()).filter(b=>b.width&&b.height&&b.bottom>0&&b.top<innerHeight&&b.width*b.height<60000);
  r.covers=obstacles(true).filter(b=>b.width*b.height<60000||b.height<120);
  r.platforms=buildPlatforms(nodes,{width:innerWidth,height:innerHeight,size,top:r.headerBottom});
  return r.platforms;
 }
 function jumpTo(platform,x,now){
  if(monkey.current.leapTo({element:platform.element,left:platform.left??platform.element.getBoundingClientRect().left},x,now)){const r=resident.current;r.offSince=0;docked.current=false;return;}
  const r=resident.current,startY=Math.max(-size,Math.min(innerHeight+size*2,pos.current.y));
  // The take-off point is stored in page coordinates so a jump survives scrolling.
  const air=['swing','swing','ladder','walk'][Math.floor(Math.random()*4)];
  r.jump={element:platform.element,id:platform.id,fx:x-platform.left,from:{x:pos.current.x,y:startY+window.scrollY},started:now,duration:jumpDuration({x:pos.current.x,y:startY},{x,y:platform.y}),air};
  r.perch=null;r.walkTo=null;r.routine=null;r.next=null;r.fling=null;r.offSince=0;docked.current=false;
 }
 // Find the next surface. With nowhere safe to stand he waits in the visible
 // dock and tries again shortly, so he can never go missing.
 function relocate(now,{to=null,nearby=false,mustLeave=false,where=null}={}){
  const r=resident.current,current=r.perch?.element;
  const options=scanTerrain(true).filter(p=>p.element!==current&&(!to||p.id===to)&&(!where||where(p)));
  const wanted=r.prefer?.isConnected?options.filter(p=>r.prefer.contains(p.element)).map(p=>p.id):[];
  let choice=choosePlatform(options,{from:pos.current,size,covers:r.covers,controls:r.controls,avoid:nearby?[]:agent.current.visited,prefer:wanted,jitter:nearby?()=>0:Math.random});
  // A small screen (a phone) has only a few surfaces: once he has visited them
  // all he goes back to old favourites instead of standing still.
  if((!choice||choice.blocked)&&!nearby&&agent.current.visited?.length)choice=choosePlatform(options,{from:pos.current,size,covers:r.covers,controls:r.controls,avoid:[],prefer:wanted,jitter:Math.random});
  if(!choice||choice.blocked){
   if(to||(r.perch&&!mustLeave))return false;
   leavePerch();docked.current=true;r.dockSince=now-DOCK_REST+1500;return false;
  }
  if(wanted.includes(choice.platform.id))r.prefer=null;
  const below=choice.platform.y-pos.current.y,across=choice.x-pos.current.x;
  if(r.perch&&below>90&&Math.abs(across)<320){
   // Going down the page he slides; going up he still jumps.
   launch(across*2.1,80,{slide:true});agent.current=rememberVisit(agent.current,choice.platform.id);return true;
  }
  jumpTo(choice.platform,choice.x,now);agent.current=rememberVisit(agent.current,choice.platform.id);return true;
 }
 function residentStep(now,dt,frozen){
  const r=resident.current,edge=size/2+12;
  scanTerrain();
  if(r.errand){errandStep(now);return;}
  if(monkey.current.step(now,dt))return;
  if(r.fling?.slide&&now<r.fling.sitUntil){
   // Sitting down at the top of the slide; the page may still carry him.
   const shift=window.scrollY-(r.fling.scrollY??window.scrollY);r.fling.scrollY=window.scrollY;r.fling.y-=shift;
   pos.current={x:r.fling.x,y:r.fling.y};target.current={...pos.current};velocity.current={x:0,y:0};
   const k=1-(r.fling.sitUntil-now)/170,facing=Math.abs(r.fling.vx)>20?Math.sign(r.fling.vx):facingNow();
   showPose({walking:false,kind:'wake',frame:k<.5?9:12,facing,transform:motionTransform(0,0,[1+.06*Math.sin(k*Math.PI),1-.1*Math.sin(k*Math.PI)],facing)});
   return;
  }
  if(r.fling){
   const shift=window.scrollY-(r.fling.scrollY??window.scrollY);r.fling.scrollY=window.scrollY;
   if(shift)scanTerrain(true,true);
   // A slide never lands back on the surface it started from.
   const fromEl=r.fling.fromEl,platforms=fromEl?r.platforms.filter(q=>q.element!==fromEl):r.platforms;
   const f=flingStep(r.fling,dt,{width:innerWidth,height:innerHeight,size,top:r.headerBottom,platforms,shift});
   pos.current={x:f.x,y:f.y};target.current={...pos.current};velocity.current={x:0,y:0};
   const speed=Math.hypot(f.vx,f.vy),facing=Math.abs(f.vx)>30?Math.sign(f.vx):facingNow();
   // Fast throws tumble; slow falls stay upright with arms up.
   if(r.fling.slide){
    // On his seat, leaning back into the slide, with a little rattle at speed.
    const k=Math.min(1,speed/700),rattle=Math.sin(now/38)*1.6*k;
    showPose({walking:false,kind:'wake',frame:12,facing,transform:motionTransform(-(8+10*k)+rattle,0,[1+.03*k,1-.04*k],facing)});
   }else{
    const tumble=speed>900?f.spin:Math.max(-12,Math.min(12,f.vx*.02));
    showPose({walking:false,kind:'action',action:'swing',frame:2,facing,transform:motionTransform(tumble,0,[1-.04*Math.min(1,speed/1500),1+.06*Math.min(1,speed/1500)],1)});
   }
   if(!f.landed&&f.atFloor&&r.fling.slide&&now-lastScrollAt.current>350){
    // The page stopped with him waiting at the bottom: he hops back up onto something.
    r.fling=null;r.slideEnded=now;plainPose();relocate(now,{nearby:true});return;
   }
   if(!f.landed){r.fling={...r.fling,...f};return;}
   const impact=Math.abs(r.fling.vy),slid=r.fling.slide;r.fling=null;if(slid)r.slideEnded=now;
   if(f.landed==='floor'){
    showEmote(impact>900?'oof':'!');plainPose();
    // Still scrolling: rest in the corner and come back once the page is quiet.
    if(now-lastScrollAt.current<300){leavePerch();docked.current=true;r.dockSince=now-DOCK_REST+400;return;}
    relocate(now,{nearby:true});return;
   }
   const pl=f.landed;r.perch={element:pl.element,id:pl.id,fx:f.x-pl.left};kickDust(f.x,pl.y,Math.min(1,impact/1400));
   r.routine=slid
    // A slide ends sitting, with a bump, before he stands back up.
    ?{plan:{name:'land',duration:520,steps:[{start:0,ms:200,pose:{kind:'wake',frame:12},art:'sit-hug',squash:[1.04,.95]},{start:200,ms:200,pose:{kind:'wake',frame:15},art:'sit-hug'},{start:400,ms:120,pose:{kind:'wake',frame:9},art:'rise'}]},started:now,facing}
    :{plan:{name:'land',duration:JUMP_LAND+160,steps:[{start:0,ms:JUMP_LAND,pose:{kind:'action',action:'portal'},art:'land',squash:[1.06,.92]},{start:JUMP_LAND,ms:160,pose:{kind:'action',action:'portal'},art:'rise'}]},started:now,facing};
   sound('land');
   if(impact>1100&&!slid)showEmote('oof');
   agent.current=rememberVisit(agent.current,pl.id);
   return;
  }
  if(r.jump){
   const j=r.jump,b=j.element.isConnected?surfaceRect(j.element):null;
   if(!b||!b.width){r.jump=null;return;}
   const endX=Math.max(edge,Math.min(innerWidth-edge,b.left+j.fx));
   const end={x:endX,y:b.slope?b.top+b.slope*(endX-b.cx):b.top},start={x:j.from.x,y:j.from.y-window.scrollY};
   const phase=jumpPhase(now-j.started,j.duration),turn=Math.abs(end.x-start.x)>4?Math.sign(end.x-start.x):0,facing=turn||facingNow();
   if(phase.phase==='crouch'){
    // Anticipation: he gathers himself before leaving the ground.
    pos.current={...start};target.current={...start};velocity.current={x:0,y:0};
    const k=Math.sin(phase.progress*Math.PI/2);
    showPose({walking:false,kind:'action',action:'portal',frame:2,facing,transform:motionTransform(0,0,[1+.08*k,1-.12*k],facing)});
    return;
   }
   if(phase.phase==='air'){
    const t=phase.progress;
    pos.current=jumpPoint(start,end,t);target.current={...pos.current};velocity.current={x:0,y:0};
    const stretch=[1-.05*Math.sin(t*Math.PI),1+.07*Math.sin(t*Math.PI)];
    if(j.air==='walk')showPose({walking:true,kind:'walk',frame:t<.5?3:5,facing,transform:motionTransform(t<.5?-8:6,0,stretch,facing)});
    else showPose({walking:false,kind:'action',action:j.air,frame:2,facing,transform:motionTransform(t<.5?-6:8,0,stretch,facing)});
    return;
   }
   // Landing: he is on the surface now, absorbing the impact in a crouch.
   pos.current={...end};target.current={...end};velocity.current={x:0,y:0};
   r.perch={element:j.element,id:j.id,fx:j.fx};r.jump=null;
   // The higher he dropped from, the deeper he squashes and the more dust he kicks up.
   const drop=Math.max(0,end.y-Math.min(start.y,end.y-size*.6)),hard=Math.min(1,drop/(size*3));
   r.routine={plan:{name:'land',duration:JUMP_LAND+Math.round(90*hard),steps:[{start:0,ms:JUMP_LAND*.6,pose:{kind:'action',action:'portal'},squash:[1.1+.08*hard,.86-.08*hard]},{start:JUMP_LAND*.6,ms:JUMP_LAND*.4+Math.round(90*hard),pose:{kind:'action',action:'portal'},squash:[.97,1.04]}]},started:now,facing};
   kickDust(end.x,end.y,.4+.6*hard);
   return;
  }
  if(r.perch){
   const p=r.perch,b=p.element.isConnected?surfaceRect(p.element):null;
   if(!b||!b.width)r.perch=null;
   else{
    const minX=Math.max(b.left+size*.3,edge),maxX=Math.min(b.right-size*.3,innerWidth-edge),standable=maxX>=minX;
    const x=standable?Math.max(minX,Math.min(maxX,b.left+p.fx)):b.left+p.fx;
    // He rides his surface, so ordinary scrolling carries him with the page.
    pos.current={x,y:b.slope?b.top+b.slope*(x-b.cx):b.top};target.current={...pos.current};velocity.current={x:0,y:0};
    const off=!standable||b.top-size<r.headerBottom||b.top>innerHeight-4;
    if(off){if(!r.offSince)r.offSince=now;}else r.offSince=0;
    if(frozen){
     if(autoNap.current)agent.current=tickDrives(agent.current,dt,{napping:true});
     if(off&&now-r.offSince>400){leavePerch();docked.current=true;r.dockSince=0;}
     return;
    }
    const scrolling=now-lastScrollAt.current<180;
    if(scrolling&&!off){
     const top=r.headerBottom,leavingTop=r.scrollDir>0&&b.top-size<top+size*1.6,leavingBottom=r.scrollDir<0&&b.top>innerHeight-size*.5;
     if(leavingTop&&now-r.scrollHopAt>300){
      // Scrolling down: he steps off as his surface rises and falls down the
      // screen until the page carries the next surface up to catch him.
      r.scrollHopAt=now;
      launch(facingNow()*(40+Math.random()*60),220,{slide:true});return;
     }
     if(leavingBottom&&now-r.scrollHopAt>450){
      // Scrolling up: hop to a surface further up the screen.
      r.scrollHopAt=now;
      if(relocate(now,{mustLeave:true,where:q=>q.y>top+size*.9&&q.y<innerHeight-size*1.2}))return;
     }
     if(!r.routine&&r.walkTo==null){
      // Riding the page: crouch, arms out, leaning into the motion.
      const v=Math.max(-1,Math.min(1,r.scrollV/2.5)),k=Math.min(1,Math.abs(r.scrollV)/1.2);
      r.riding=true;
      if(k>.25)showPose({walking:false,kind:'action',action:'portal',frame:2,facing:facingNow(),transform:motionTransform(-v*10+Math.sin(now/90)*2*k,0,[1+.05*k,1-.08*k],facingNow())});
      else showPose({walking:false,frame:2,facing:facingNow(),head:Math.round(-v*8),tail:Math.round(tailWag(now,{speed:1.2,amplitude:10}))});
      return;
     }
    }
    if(!scrolling&&(r.riding||r.scrollDist)){
     // The page stopped. After a long ride he gets his bearings.
     if(r.riding)plainPose();
     r.riding=false;
     if(r.scrollDist>1100&&!r.routine&&!off){startRoutine(Math.random()<.5?'lookAround':'curious',now);showEmote(r.scrollDist>3000?'whoa':'!');agent.current={...agent.current,until:Infinity};}
     r.scrollDist=0;
    }
    if(off){
     // Once his surface scrolls away he hops to one the visitor can see.
     if(now-lastScrollAt.current>160)relocate(now,{mustLeave:true});
     else if(r.scrollDir>0){
      // A fast wheel can carry his surface past the top in one jump: he is
      // scooped off the top edge and slides down the screen instead.
      r.scrollHopAt=now;pos.current={x,y:Math.max(r.headerBottom+size,Math.min(b.top,innerHeight-size))};
      launch(facingNow()*(40+Math.random()*60),260,{slide:true});
     }
     else if(now-r.offSince>300){leavePerch();docked.current=true;r.dockSince=now-DOCK_REST+300;}
     return;
    }
    if(r.walkTo!=null){
     const goal=Math.max(minX,Math.min(maxX,b.left+r.walkTo)),dx=goal-x,step=Math.sign(dx)*Math.min(Math.abs(dx),r.walkSpeed*dt),arrived=Math.abs(dx)<=Math.abs(step)+.5;
     p.fx=x+step-b.left;pos.current.x=x+step;target.current.x=pos.current.x;distance.current+=Math.abs(step);
     const frame=Math.floor(distance.current/14)%8,facing=Math.sign(dx)||1;
     const stride=r.walkSpeed<70?(Math.floor(distance.current/(size*.22))%2?'crawl-2':'crawl-1'):r.carry?(Math.floor(distance.current/(size*.2))%2?'carry-2':'carry-1'):walkFrame(distance.current,size);
     if(stride!==r.lastStride){r.lastStride=stride;if(stride==='walk-1'||stride==='walk-3'||stride==='carry-1'||stride==='crawl-1')sound('step');}
     // A banana peel on the path: he slips on it.
     if(peel.current&&peel.current.element===p.element&&Math.abs(b.left+peel.current.fx-(x+step))<size*.18){slipOnPeel(now,facing);return;}
     const bob=r.walkSpeed>150?Math.abs(Math.sin(distance.current/14*Math.PI))*4:0,sniffing=r.walkSpeed<70?7:0;
     if(arrived){
      r.walkTo=null;r.carry=false;
      showPose({walking:false,frame:2,facing});
      if(r.next?.type==='build'){const plan=r.next.plan;r.next=null;startBuild(plan,now);return;}
      if(r.next?.type==='peek'){startRoutine('peek',now,r.next.side);r.next={type:'drop',side:r.next.side};}
      else if(r.next?.type==='plush')plushArrive(r.next.habit,now);
      else if(r.next?.type==='retrieve'){const plan=r.next.plan;r.next=null;startErrand(plan,now);}
     }
     else showPose({walking:true,kind:'walk',frame,art:stride,facing,transform:motionTransform(r.walkSpeed<70?0:sniffing*.4,bob*.5,[1,1],facing)});
     agent.current=tickDrives(agent.current,dt,{moving:true});
     return;
    }
    p.fx=x-b.left;
    agent.current=tickDrives(agent.current,dt);
    if(r.routine){
     const R=r.routine,sample=sampleRoutine(R.plan,now-R.started);
     const facing=R.facing*(sample.flips%2?-1:1),pz=sample.pose;
     showPose({walking:false,kind:pz.kind,frame:pz.frame??2,action:pz.action,move:pz.move,art:sample.art||undefined,progress:Math.round(sample.moveProgress*50)/50,facing,transform:motionTransform(sample.lean*.4,sample.lift,sample.squash,facing),head:Math.round(sample.head),tail:Math.round(sample.tail)});
     if(sample.index!==r.soundIndex){r.soundIndex=sample.index;if(sample.sound)sound(sample.sound);}
     if(body.current)body.current.dataset.routine=R.plan.name;
     if(sample.index!==r.emoteIndex){r.emoteIndex=sample.index;if(sample.emote)showEmote(sample.emote);}
     if(sample.done){
      r.emoteIndex=-1;r.soundIndex=-1;endRoutine(now);
      if(R.plan.name==='bananaGrab')dropPeel();
      if(r.after){const a=r.after;r.after=null;startRoutine(a,now,r.afterFacing);agent.current={...agent.current,until:Infinity};return;}if(R.plan.name==='land')react('land',650);
      // After a cuddle he usually sets the plush down in front of him.
      if(R.plan.name==='hug'&&plush.current.mode==='with'&&Math.random()<.65)putPlushDown();
      if(R.plan.name==='land'&&r.next?.type==='plush'){plushArrive(r.next.habit,now);return;}
      // After peeking over a ledge he hops off it.
      if(r.next?.type==='drop'){const side=r.next.side;r.next=null;if(Math.random()<.5)launch(side*190,60,{slide:true});else{showEmote('!');launch(side*190,-420);}}
     }
    }else{
     const c=cursor.current,fresh=now-c.at<4000&&Math.abs(c.x-x)<420&&Math.sign(c.x-x||1)===facingNow();
     const look=fresh?Math.max(-10,Math.min(10,(c.y-(b.top-size*.75))/14)):0;
     const wag=agent.current.energy>.55?tailWag(now,{speed:.7,amplitude:6}):0;
     const above=fresh&&c.y<b.top-size*1.25&&Math.abs(c.x-x)<size*2.2;
     showPose({walking:false,frame:2,art:above?'look-up':undefined,facing:facingNow(),head:Math.round(look),tail:Math.round(wag)});
     if(interactStep(now,{x,y:b.top,b,p,minX,maxX}))return;
    }
    // Guiding: he stays put beside the project he is explaining.
    if(r.guiding)return;
    {
     const q=plush.current;
     // The visitor moved his plush (or tapped it): he goes to find it.
     if(q.fetchAt&&now>=q.fetchAt){q.fetchAt=0;if(q.mode==='rest'&&plushVisible(q.pt)){r.routine=null;r.next=null;showEmote('!');if(plushHabit(q.element===p.element?'hug':'visit',now))return;}}
     // Left out of sight for a long while: he goes and gets it.
     if(q.mode==='rest'){const vis=plushVisible(q.pt);if(vis)q.unseenSince=0;else if(!q.unseenSince)q.unseenSince=now;
      if(!r.routine&&q.pt&&shouldRetrieve({mode:q.mode,visible:vis,unseenMs:now-q.unseenSince,idle:now>=agent.current.until})){
       // He goes and gets it: walks to the end of his surface on its side, then hops off toward it.
       const plan=retrievePlan({plushX:q.pt.x,plushY:q.pt.y,punchX:x,span:{minX,maxX},viewW:innerWidth,viewH:innerHeight,size});
       q.unseenSince=0;showEmote('!');agent.current=settle(agent.current,now,20000);
       if(Math.abs(plan.edgeX-x)>2){r.walkTo=plan.edgeX-b.left;r.walkSpeed=125;r.next={type:'retrieve',plan};}else startErrand(plan,now);
       return;
      }}
     // A backflip asked for mid-hop runs as soon as he has landed.
     if(r.flipQueuedAt&&!r.routine){const state=queuedFlip(r.flipQueuedAt,now);r.flipQueuedAt=0;if(state==='run'){startRoutine('backflip',now);agent.current={...agent.current,until:Infinity};return;}}
    }
    if(chapterStep(now))return;
    {const hv=hover.current;if(hv.host&&!hv.noted&&now-hv.at>1500){hv.noted=true;const id=hv.host.dataset?.projectId||hv.host.closest?.('[data-project-id]')?.dataset.projectId;if(id)remember(m=>noteProject(m,id));}}
    const host=hover.current.host,hovered=host?.isConnected?r.platforms.find(q=>host.contains(q.element)):null,c=cursor.current;
    const result=decide(agent.current,{now,platformId:p.id,otherPlatforms:r.platforms.filter(q=>q.element!==p.element).length,cursor:{x:c.x,y:c.y,ageMs:now-c.at},punch:pos.current,span:{minX,maxX},userIdleMs:now-userAt.current,hover:hovered?{id:hovered.id,ms:now-hover.current.at}:null,size,calm:!playfulRef.current,roomy:b.right-b.left>=ROOMY*size,monkey:true});
    agent.current=result.agent;const intent=result.intent;
    if(!intent)return;
    if(r.routine){if(intent.type!=='travel')return;r.routine=null;}
    if(body.current)body.current.dataset.mind=intent.reason?`${intent.type}:${intent.reason}`:intent.type;
    if(intent.type==='walk'){
     r.walkTo=intent.x-b.left;r.walkSpeed=intent.speed||110;
     // Sometimes a stroll heads for a ledge with something below it.
     if(playfulRef.current&&Math.random()<.5){
      const here=r.platforms.find(q=>q.element===p.element),drop=findDropTarget(r.platforms,here,{size,width:innerWidth});
      if(drop){r.walkTo=drop.edgeX-b.left;r.next={type:'peek',side:drop.side};}
     }
    }
    else if(intent.type==='routine'){if(intent.name==='wave'||!tryPlushHabit(now))startRoutine(intent.name,now,intent.facing);}
    else if(intent.type==='watch')setPose(old=>old.facing===intent.facing?old:{...old,facing:intent.facing});
    else if(intent.type==='hop')jumpTo({element:p.element,id:p.id,left:b.left,y:b.top},x,now);
    else if(intent.type==='monkey'){if(!doMonkey(now))startRoutine(pickIdle(),now);}
    else if(intent.type==='travel'){if(intent.roomy){if(relocate(now,{where:q=>q.right-q.left>=ROOMY*size,mustLeave:true}))showEmote('z');}else if(relocate(now,{to:intent.to})&&intent.reason==='hover')speak(chapters[host?.id]||'Ooh, this one. Good pick.');}
    else if(intent.type==='nap'){const q=plush.current;if(q.mode==='rest'&&q.element===p.element&&q.pt&&Math.abs(q.pt.x-x)<size*2.5)setPlushMode('with');autoNap.current=true;setSleep(true);speak('Resting my eyes for a second.');}
    return;
   }
  }
  // In the air with nowhere to stand (page load, after a drag or a trick): land nearby.
  if(!frozen)relocate(now,{nearby:true});
 }
 // ---- Monkey moves, building, and the little interactions ----
 function leaveForMove(){const r=resident.current;r.perch=null;r.jump=null;r.walkTo=null;r.routine=null;r.fling=null;r.offSince=0;docked.current=false;plainPose();}
 function perchOn(el,x,{after=null,facing=null}={}){
  const r=resident.current,b=el.getBoundingClientRect();
  r.perch={element:el,id:terrainId(el),fx:x-b.left};r.fling=null;r.jump=null;docked.current=false;
  if(after){r.after=after;r.afterFacing=facing||facingNow();}
  agent.current=rememberVisit(agent.current,terrainId(el));
  remember(m=>notePlace(m,el.closest('[id]')?.id||''));
 }
 function landed(facing){
  const r=resident.current,now=performance.now();
  if(facing)setPose(old=>({...old,facing}));
  if(r.after){const a=r.after;r.after=null;startRoutine(a,now,r.afterFacing||facing);agent.current={...agent.current,until:Infinity};return;}
  agent.current=settle(agent.current,now,500+Math.random()*900);
 }
 function hopNear(){const now=performance.now();const options=scanTerrain(true);const c=choosePlatform(options,{from:pos.current,size,covers:resident.current.covers,controls:resident.current.controls});if(c&&!c.blocked){jumpTo(c.platform,c.x,now);return true;}return false;}
 const IDLE=['lookAround','scratch','yawn','rubEyes','lookUp','lookBack','ledgeSit','sitHug','readPlush','showPlush','plushPeek','crouchLook','frontHello'];
 function pickIdle(){const recent=agent.current.recent||[];const pool=IDLE.filter(n=>!recent.slice(-2).includes(n));const name=pool[Math.floor(Math.random()*pool.length)]||'lookAround';agent.current={...agent.current,recent:[...recent,name].slice(-4),until:Infinity};return name;}
 // Choose a monkey move from what is around him: a rope or the tyre in the
 // margin, an edge above to hang from or swing along, a side to climb, a
 // surface to leap to, or something to build. Never the same move twice running.
 function doMonkey(now){
  const r=resident.current,from={...pos.current},s=size,reg=playReg.current;
  if(!r.perch)return false;
  const view=(rc)=>rc.bottom>r.headerBottom+4&&rc.top<innerHeight-8;
  // Something to build, now and then.
  if(now-social.current.buildAt>60000&&Math.random()<.25){social.current.buildAt=now;if(planBuild(now))return true;}
  const fixtures=[...(reg?.layer?.querySelectorAll('.punch-fixture-rope,.punch-fixture-tyre')||[])].map(el=>({el,kind:el.classList.contains('punch-fixture-tyre')?'tyre':'rope',r:el.getBoundingClientRect()}))
   .filter(f=>view(f.r)&&f.r.top>r.headerBottom&&f.r.bottom<innerHeight-10&&Math.abs((f.r.left+f.r.right)/2-from.x)<s*4.5&&f.r.bottom>from.y-s*2.6&&f.r.bottom<from.y+s*1.5);
  const fx=fixtures.find(f=>f.kind!==lastMonkey.current);
  if(fx&&Math.random()<.7){lastMonkey.current=fx.kind;return fx.kind==='tyre'?monkey.current.tyre(fx.el,now):monkey.current.rope(fx.el,now);}
  const own=r.perch?.element;
  const nodes=sel=>[...document.querySelectorAll(sel)].filter(e=>!e.closest('.punch-companion,.punch-control-panel')).map(element=>({element,id:terrainId(element),rect:element.getBoundingClientRect()})).filter(n=>view(n.rect));
  const edges=hangableEdges(nodes(HANG_EDGES),{width:innerWidth,height:innerHeight,size:s,top:r.headerBottom-1,controls:r.controls||[]});
  const sides=climbableSides(nodes(CLIMB_SIDES).filter(n=>n.element!==own),{width:innerWidth,height:innerHeight,size:s,top:r.headerBottom});
  const platforms=(r.platforms||[]).filter(q=>q.element!==own);
  const choice=chooseMonkeyMove({from,size:s,edges,sides,platforms,last:lastMonkey.current,skills:{brachiate:skill('brachiate'),climb:skill('climb'),leap:skill('leap')}});
  if(!choice)return false;
  lastMonkey.current=choice.type;
  if(choice.type==='leap'){jumpTo(choice.platform,choice.x,now);return true;}
  if(choice.type==='climb'){return monkey.current.climb(choice.side,now);}
  const e=choice.edge,x=choice.grabX;
  if(choice.type==='brachiate'){
   const dir=e.right-x>x-e.left?1:-1,reach=s*(2.2+skill('brachiate')*4);
   const endX=dir>0?Math.min(e.right,x+reach):Math.max(e.left,x-reach);
   if(Math.abs(endX-x)>s*.9)return monkey.current.grab(e,{x,then:'brachiate',endX},now);
  }
  return monkey.current.grab(e,{x,then:'hang'},now);
 }
 // ---- Building: a sign, a shelf, a note or a lookout, kept between visits ----
 function pageObstacles(){return [...document.querySelectorAll(PAGE_BLOCKERS)].filter(e=>!e.closest('.punch-companion,.punch-control-panel,.punch-playground')).map(e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top+scrollY,bottom:b.bottom+scrollY};}).filter(b=>b.right>b.left&&b.bottom>scrollY-innerHeight&&b.top<scrollY+innerHeight*2);}
 function planBuild(now){
  const m=memory.current,fav=favouriteProject(m),favEl=fav&&document.getElementById(`project-${fav}`);
  const favVisible=favEl&&(b=>b.top<innerHeight*.8&&b.bottom>innerHeight*.2)(favEl.getBoundingClientRect());
  const pick=nextBuild(m,{favouriteProject:favVisible?fav:null,wantedSpot:true,hasRoomForNote:true});
  if(!pick)return false;
  const kind=pick.kind,{w,h}=fixtureSize(kind,size),width=document.documentElement.clientWidth;
  const f=facingNow(),near={x:pos.current.x+f*size*1.2,y:pos.current.y+scrollY};
  const box=clearSpotNear({...near,w,h,obstacles:pageObstacles(),width,minTop:scrollY+resident.current.headerBottom+12,radius:size*3});
  if(!box||box.bottom>scrollY+innerHeight-10)return false;
  const anchors=[...document.querySelectorAll('section[id],main[id],div[id],footer[id],article[id]')].map(e=>{const b=e.getBoundingClientRect();return {id:e.id,top:b.top+scrollY,bottom:b.bottom+scrollY};}).filter(a=>a.bottom-a.top>60);
  const a=anchorOf(box,anchors,width);if(!a)return false;
  const proj=projectList.find(q=>q.id===pick.target);
  const plan={kind,...a,w,h,target:pick.target?`project-${pick.target}`:undefined,label:proj?`${proj.title}`:undefined,text:kind==='note'?noteText(m):undefined,box};
  const cx=(box.left+box.right)/2;
  if(Math.abs(cx-pos.current.x)>size*2.2){
   const r=resident.current,b=r.perch?.element?.getBoundingClientRect();if(!b)return false;
   const span=spanOf(b),goal=Math.max(span.minX,Math.min(span.maxX,cx-Math.sign(cx-pos.current.x)*size));
   if(Math.abs(goal-cx)>size*2.6)return false;
   r.walkTo=goal-b.left;r.walkSpeed=110;r.next={type:'build',plan};return true;
  }
  return startBuild(plan,now);
 }
 function startBuild(plan,now){
  const cx=(plan.box.left+plan.box.right)/2,facing=cx>=pos.current.x?1:-1;
  if(Math.abs(cx-pos.current.x)>size*2.8)return false;
  setPose(old=>({...old,facing}));
  setGhost({...plan,id:'building',left:plan.box.left,top:plan.box.top,progress:0});
  showEmote('!');speak(plan.kind==='sign'?'You keep coming back to this one. Let me make a sign.':plan.kind==='shelf'?'I need a shelf here.':plan.kind==='lookout'?'A lookout. For looking out.':'Leaving you a note.');
  monkey.current.build({ms:2600,facing,onProgress:k=>{const el=playReg.current?.layer?.querySelector('[data-fixture=building]');if(el)el.style.setProperty('--build',k.toFixed(3));},onDone:()=>{
   const {box,...keep}=plan;void box;const mm=remember(m=>addBuild(m,keep));setBuilds(mm.builds);setGhost(null);practise('build');
   showEmote('♥');resident.current.after='pointAt';agent.current=settle(agent.current,performance.now(),1500);
   // Climb onto a new shelf or lookout once it is up.
   if(plan.kind==='shelf'||plan.kind==='lookout')setTimeout(()=>{const el=playReg.current?.layer?.querySelector(`.punch-fixture-${plan.kind}:last-of-type`);const t=el&&scanTerrain(true).find(q=>q.element===el);if(t&&!monkey.current.active())jumpTo(t,(t.minX+t.maxX)/2,performance.now());},900);
  }},now);
  return true;
 }
 function removeBuildById(id){const mm=remember(m=>removeBuild(m,id));setBuilds(mm.builds);}
 function forgetEverything(){memory.current=saveMemory(startVisit(forgetMemory()));setBuilds([]);setGhost(null);speak('Fresh start. I’ll learn it all again.');}
 // ---- The banana, petting, boredom, a peel gag ----
 function dropPeel(){const r=resident.current;if(!r.perch?.element)return;const b=r.perch.element.getBoundingClientRect();peel.current={element:r.perch.element,fx:pos.current.x-b.left-facingNow()*size*.55,at:performance.now()};showEmote('nom!');}
 function slipOnPeel(now,facing){
  const r=resident.current;peel.current=null;r.walkTo=null;r.next=null;showEmote('whoa');
  launch(facing*160,-size*7);r.after='pout';
 }
 function interactStep(now,{x,y,b,p,minX,maxX}){
  const r=resident.current,c=cursor.current,soc=social.current,s=size;
  if(r.guiding||!livingRef.current)return false;
  // Petting: the pointer rests on him for a moment.
  if(now-c.at<200||Math.abs(c.x-soc.cx)>3||Math.abs(c.y-soc.cy)>3){soc.cx=c.x;soc.cy=c.y;soc.hoverStill=now;}
  const onHim=Math.abs(c.x-x)<s*.4&&c.y<y-s*.1&&c.y>y-s*.95&&now-c.at<30000;
  if(onHim&&now-soc.hoverStill>750&&now-soc.petAt>9000){soc.petAt=now;setPetting(true);clearTimeout(petTimer.current);petTimer.current=setTimeout(()=>setPetting(false),1400);showEmote('♥');startRoutine(Math.random()<.5?'sitHug':'showPlush',now);agent.current={...agent.current,until:Infinity};return true;}
  // Bored when nobody has done anything for a while: calls for attention, once.
  const idle=now-userAt.current;
  if(idle>22000&&idle<42000&&now-soc.boredAt>60000){soc.boredAt=now;startRoutine('frontHello',now);speak(['Psst. Over here.','Hellooo?','Anyone want to see a trick?'][Math.floor(Math.random()*3)]);r.after='yawn';agent.current={...agent.current,until:Infinity};return true;}
  // The banana cursor.
  const bn=window.__banana,bs=bananaSense.current;
  if(!bn||!bn.on||bn.x<0)return false;
  if(Math.abs(bn.x-bs.x)>3||Math.abs(bn.y-bs.y)>3){bs.x=bn.x;bs.y=bn.y;bs.movedAt=now;}
  const dx=bn.x-x,dy=bn.y-(y-s*.6),d=Math.hypot(dx,dy),still=now-bs.movedAt;
  const facing=dx<0?-1:1;
  const nearHands=Math.abs(dx)<s*.75&&bn.y<y-s*.2&&bn.y>y-s*1.55;
  if(nearHands&&still>1100&&now-bs.grabAt>25000){bs.grabAt=now;startRoutine('bananaGrab',now,facing);speak('Banana!');agent.current={...agent.current,until:Infinity};return true;}
  if(d<s*1.4&&dy<0&&now-bs.reachAt>7000&&still<4000){bs.reachAt=now;startRoutine('bananaReach',now,facing);agent.current={...agent.current,until:Infinity};return true;}
  if(d<s*3.2&&now-bs.noticeAt>12000&&still<1500){bs.noticeAt=now;startRoutine(dy<-s*.6?'lookUp':'pointAt',now,facing);agent.current={...agent.current,until:Infinity};return true;}
  // Follows it along his surface when he is curious, now and then.
  if(Math.abs(dy)<s*1.8&&Math.abs(dx)>s*1.1&&bn.x>minX-s&&bn.x<maxX+s&&now-bs.followAt>16000&&agent.current.curiosity>.35&&still<2500){bs.followAt=now;const goal=Math.max(minX,Math.min(maxX,bn.x-Math.sign(dx)*s*.6));r.walkTo=goal-b.left;r.walkSpeed=135;return true;}
  // Sometimes he leaps for it when it is over another surface.
  if(playfulRef.current&&now-bs.leapAt>40000&&still>600&&d>s*1.6&&d<s*5){
   const under=(r.platforms||[]).filter(q=>q.element!==p.element&&bn.x>q.minX-s*.3&&bn.x<q.maxX+s*.3&&q.y>bn.y&&q.y-bn.y<s*1.6).sort((a,b2)=>a.y-b2.y)[0];
   if(under){bs.leapAt=now;showEmote('!');jumpTo(under,Math.max(under.minX,Math.min(under.maxX,bn.x)),now);r.after='bananaReach';return true;}
  }
  return false;
 }
 // Tapping him gets a reaction that suits his mood; a quick second tap opens his menu.
 function tapReact(){
  const r=resident.current,now=performance.now(),e=agent.current.energy;
  if(!livingRef.current||!r.perch||monkey.current.active()){toggleMenu();return;}
  const name=e<.35?(Math.random()<.5?'rubEyes':'yawn'):!playfulRef.current?(['frontHello','showPlush','plushPeek'][Math.floor(Math.random()*3)]):(['backflip','plushDance','cheer','showPlush'][Math.floor(Math.random()*4)]);
  r.walkTo=null;r.next=null;startRoutine(name,now);agent.current={...agent.current,until:Infinity};
  if(e<.35)speak('Five more minutes…');
 }
 // Story chapters (window.__punchStory, punch:chapter): travel in and do that chapter's thing.
 function chapterStep(now){
  const soc=social.current,r=resident.current,ch=soc.chapter;
  if(!ch||now-ch.at<700||now-lastScrollAt.current<600||!r.perch||r.routine||monkey.current.active()||r.walkTo!=null)return false;
  soc.chapter=null;
  // A stale chapter (the visitor has already scrolled on) is dropped, never said late.
  const cur=window.__punchStory?.chapter;if(cur!=null&&Number(cur)!==ch.n)return false;
  // Each place's action plays once per visit; coming back to a place is quiet.
  if(actedChapters.current.has(ch.n))return false;
  const act=CHAPTER_ACTS[ch.n];if(!act)return false;
  actedChapters.current.add(ch.n);
  window.dispatchEvent(new CustomEvent('punch:act',{detail:{chapter:ch.n}}));// the page's props answer him (PortfolioStory)
  const seen=(memory.current.places?.[`chapter-${ch.n}`]||0)>1;
  speak(seen?['Back here again!','You remember this part.','This bit again? Good choice.'][ch.n%3]:act.say);chapterLine.current=true;
  if(act.monkey==='sign'){const sign=[...document.querySelectorAll('[data-punch-surface=sign],[data-punch-surface=bar]')].find(el=>{const b=el.getBoundingClientRect();return b.bottom>r.headerBottom&&b.top<innerHeight;});if(sign){lastMonkey.current='';const e=hangableEdges([{element:sign,id:terrainId(sign),rect:sign.getBoundingClientRect()}],{width:innerWidth,height:innerHeight,size,top:r.headerBottom});if(e[0]){const x=Math.max(e[0].left,Math.min(e[0].right,pos.current.x));if(monkey.current.grab(e[0],{x,then:e[0].right-e[0].left>size*1.6?'brachiate':'hang',endX:e[0].right},now))return true;}}}
  if(act.carry||act.walk){const b=r.perch.element.getBoundingClientRect(),span=spanOf(b);r.carry=!!act.carry;r.walkTo=(span.minX+(span.maxX-span.minX)*Math.random())-b.left;r.walkSpeed=95;r.next=null;r.after=act.routine;return true;}
  if(act.build&&monkey.current.build({ms:1800,facing:facingNow(),onDone:()=>{showEmote('♥');}},now)){r.after=act.routine;return true;}
  startRoutine(act.routine,now);agent.current={...agent.current,until:Infinity};return true;
 }
 fns.current={size,launch,leaveForMove,perchOn,landed,kickDust,practise,skill,hopNear};
 // Arrow keys steer him the way he actually moves: along a surface, or to another one.
 function steer([dx,dy]){
  const r=resident.current,now=performance.now();userAt.current=now;
  if(r.jump)return;
  if(dx&&r.perch){r.routine=null;r.walkSpeed=150;r.walkTo=pos.current.x+dx-r.perch.element.getBoundingClientRect().left;agent.current=settle(agent.current,now,2500);return;}
  const options=scanTerrain(true).filter(p=>p.element!==r.perch?.element&&(dy<0?p.y<pos.current.y-8:dy>0?p.y>pos.current.y+8:true));
  const choice=choosePlatform(options,{from:pos.current,size,covers:r.covers,controls:r.controls});
  if(choice&&!choice.blocked){jumpTo(choice.platform,choice.x,now);agent.current=settle(rememberVisit(agent.current,choice.platform.id),now,2500);}
 }
 function park(){monkey.current?.cancel();live.current=null;leavePerch();resident.current.dockSince=performance.now();stopAction();docked.current=true;pos.current=companionDock(innerWidth,innerHeight,size);target.current={...pos.current};setPose(old=>({...old,walking:false,frame:2}));}
 function move(x,y){stopAction();docked.current=false;target.current=safePoint(x,y);if(reduced)pos.current={...target.current};setSleep(false);}

 function startTool(kind){
  stopAction();setFeedback('');
  if(!active||!roam||sleep||reduced||drag.current)return;
  docked.current=false;setMenu(false);menuOpen.current=false;velocity.current={x:0,y:0};
  const s=punchSize(innerWidth);
  let base=safePoint(pos.current.x,pos.current.y),end={...base},straight=false;
  if(kind==='ladder'||kind==='swing'){
   const project=[...document.querySelectorAll('.story-image,.index-project')].find(el=>{const b=el.getBoundingClientRect();return b.top<innerHeight*.7&&b.bottom>innerHeight*.2;});
   const b=project?.getBoundingClientRect();
   const side=b?(b.left>innerWidth/2?b.left-s/2-12:b.right+s/2+12):base.x;
   const terrain=obstacles(true);const corridor=[120,88,56].map(rise=>findClimbCorridor(base,innerWidth,innerHeight,s,terrain,side,rise)).find(Boolean);
   if(!corridor){setFeedback('A little tight for this trick. Try beside a project, or drag me into some clear space.');setMenu(true);menuOpen.current=true;return false;}
   base=kind==='swing'?corridor.end:corridor.base;end=kind==='swing'?corridor.base:corridor.end;
   if(kind==='swing'){
    const clearArc=Array.from({length:25},(_,i)=>swingPoint({base,end},i/24)).every(point=>point.x>=s/2+12&&point.x<=innerWidth-s/2-12&&isClear(point,obstacles(),s));
    if(!clearArc){
     const candidates=[innerWidth/2,s/2+70,innerWidth-s/2-70].map(x=>findClimbCorridor({x,y:base.y+120},innerWidth,innerHeight,s,obstacles(),x)).filter(Boolean);
     const alternative=candidates.find(c=>Array.from({length:25},(_,i)=>swingPoint({base:c.end,end:c.base},i/24)).every(point=>point.x>=s/2+12&&point.x<=innerWidth-s/2-12&&isClear(point,obstacles(),s)));
     if(alternative){base=alternative.end;end=alternative.base;}else straight=true;
    }
   }
  }
  const start={...pos.current};
  toolAction.current={kind,straight,stage:'approach',start,base,end,started:performance.now()};
  if(!clearTravel(start,base,obstacles(),s)){toolAction.current.stage='arrive';if(body.current)body.current.style.opacity='0';}
  target.current={...base};
  lastSkill.current=kind;speak(kind==='swing'?'Here comes the shortcut.':kind==='ladder'?'Taking the scenic route.':'A little work in progress.');return true;
 }
 function landmarks(){
  const nodes=[...document.querySelectorAll('.story-image,.index-project,.canvas .object')].map((element,index)=>{
   const b=element.getBoundingClientRect();const rect={left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height};
   return {id:element.closest('[id]')?.id||`prop-${index}`,kind:element.classList.contains('ball')?'ball':element.classList.contains('object')?'prop':'project',label:element.querySelector('img')?.alt||element.getAttribute('aria-label')||element.querySelector('h3')?.textContent||'This project',rect,element};
  });
  return worldLandmarks(nodes,innerWidth,innerHeight);
 }
 function worldAction(verb='inspect'){
  if(!active||!roam||sleep||reduced||drag.current)return false;
  stopAction();docked.current=false;setMenu(false);menuOpen.current=false;
  const world=landmarks();const photoProjects=world.filter(n=>n.kind==='project');const candidates=verb==='camera'&&photoProjects.length?photoProjects:world;const result=findWorldTarget(candidates,{verb,width:innerWidth,height:innerHeight,size,obstacles:obstacles(true),position:pos.current,index:tour.current++});
  if(!result){speak(verb==='ball'?'My ball is on the opening canvas. Let’s head back.':'No clear perch here. A little more room and I’m in.');if(verb==='ball'&&!world.some(n=>n.kind==='ball')){navigate('top');worldIntent.current={verb,started:performance.now()};}return false;}
  const {point,subject}=result;
  toolAction.current={kind:verb==='inspect'?'camera':verb,stage:'approach',base:point,end:point,start:{...pos.current},subject,started:performance.now()};
  if(!clearTravel(pos.current,point,obstacles(),size)){toolAction.current.stage='arrive';if(body.current)body.current.style.opacity='0';setSpeech('');}
  target.current={...point};velocity.current={x:0,y:0};lastSkill.current=verb==='inspect'?'camera':verb;
  speak(verb==='ball'?'A quick rally.':verb==='camera'?'Finding a good angle.':'Let’s take a closer look.');return true;
 }
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');setSystemReduced(q.matches);const change=()=>setSystemReduced(q.matches);q.addEventListener('change',change);return()=>q.removeEventListener('change',change)},[]);
 useEffect(()=>{if(!active||!roam||sleep||menu||reduced){stopAction();}},[active,roam,sleep,menu,reduced]);
 useEffect(()=>{if(active&&(paused||reduced))park();},[active,paused,reduced]);
 useEffect(()=>{if(active&&!living&&plush.current.mode!=='with'){plush.current.grab=null;setPlushMode('with');}},[active,living]);
 useEffect(()=>()=>{clearTimeout(petTimer.current);clearTimeout(reactionTimer.current);},[]);
 useEffect(()=>{if(!speech)return;const timer=setTimeout(()=>setSpeech(''),6500);return()=>clearTimeout(timer)},[speech,active]);
 useEffect(()=>{menuOpen.current=menu;if(menu){target.current={...pos.current};velocity.current={x:0,y:0};setPose(old=>({...old,walking:false,frame:2}));const focusTarget=panel.current?.querySelector('.punch-resume')||panel.current?.querySelector('button');focusTarget?.focus();}},[menu,paused,sleep]);
 useEffect(()=>{if(!menu)return;const escape=e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();closeMenu();}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[menu,roam,sleep,reduced]);
 useEffect(()=>{if(!active){leavePerch();stopAction();setMenu(false);setSpeech('');clearTimeout(petTimer.current);setPetting(false);drag.current=null;velocity.current={x:0,y:0};return;}const resize=()=>{stopAction();obstacles(true);setSize(punchSize(innerWidth));target.current=safePoint(target.current.x,target.current.y);pos.current=safePoint(pos.current.x,pos.current.y)};resize();const hero=document.querySelector('.canvas');if(!initialized.current&&hero?.getBoundingClientRect().bottom>100){const letter=document.querySelector('.canvas h1');const b=letter?.getBoundingClientRect();const p=safePoint(innerWidth*.37,b?b.top+80:innerHeight*.5);pos.current={...p};target.current={...p};}initialized.current=true;userAt.current=performance.now();agent.current=createAgent(performance.now());
 // Arriving from the intro mid-air: carry on from exactly where the swing let go.
 const landing=arrival?.current;if(landing){arrival.current=null;if(living){pos.current={x:landing.x,y:landing.y};target.current={...pos.current};docked.current=false;launch(landing.vx,landing.vy);}}if(!greeted.current&&roam&&!reduced){greeted.current=true;const m=remember(mm=>startVisit(mm));if(m.visits>1)speak(m.visits>4?`You again! Visit ${m.visits}. I’ve been practising.`:`You’re back! I remember you.`);else if(playfulRef.current)speak('Hi, I’m Punch. Come in, I’ll show you round.');}window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[active]);
 // Story chapters from the storyline (defensive: works without it).
 useEffect(()=>{if(!active)return;
  let last=null;
  const arrive=n=>{if(n==null||n===last)return;last=n;remember(m=>notePlace(m,`chapter-${n}`));social.current.chapter={n:Number(n),at:performance.now()};if(chapterLine.current){chapterLine.current=false;setSpeech('');}
   const st=window.__punchStory,beat=st?.beats?.find?.(b=>b.kind==='title'&&b.el?.isConnected);
   if(beat&&livingRef.current){const r=resident.current;r.prefer=beat.el.closest('section')||beat.el;}};
  const on=e=>arrive(e.detail?.chapter??window.__punchStory?.chapter);
  window.addEventListener('punch:chapter',on);
  const poll=setInterval(()=>{const c=window.__punchStory?.chapter;if(c!=null)arrive(c);},1500);
  return()=>{window.removeEventListener('punch:chapter',on);clearInterval(poll);};
 },[active]);
 // What he can sense: the pointer, a hovered project, and whether anyone is there.
 useEffect(()=>{if(!active)return;
  const touch=()=>{userAt.current=performance.now();if(autoNap.current){autoNap.current=false;agent.current={...agent.current,napping:false,until:performance.now()+900};setSleep(false);speak('Oh, you’re back.');}};
  const moved=e=>{if(e.pointerType==='mouse')cursor.current={x:e.clientX,y:e.clientY,at:performance.now()};touch();};
  const over=e=>{if(e.pointerType&&e.pointerType!=='mouse')return;const host=e.target.closest?.('[data-project-id]')||null;if(host!==hover.current.host)hover.current={host,at:performance.now()};};
  window.addEventListener('pointermove',moved,{passive:true});window.addEventListener('pointerdown',touch,{passive:true});window.addEventListener('keydown',touch);window.addEventListener('scroll',touch,{passive:true});document.addEventListener('pointerover',over,{passive:true});
  return()=>{window.removeEventListener('pointermove',moved);window.removeEventListener('pointerdown',touch);window.removeEventListener('keydown',touch);window.removeEventListener('scroll',touch);document.removeEventListener('pointerover',over);};
 },[active]);
 useEffect(()=>{facingRef.current=pose.facing||1;},[pose.facing]);
 useEffect(()=>{if(!sleep)autoNap.current=false;},[sleep]);
 const slept=useRef(false);useEffect(()=>{if(sleep){slept.current=true;sound('sleep');}else if(slept.current){slept.current=false;sound('wake');}},[sleep]);
 useEffect(()=>{if(!active)return;let id,last=performance.now();const tick=now=>{
  const dt=Math.min((now-last)/1000,.04);last=now;const action=toolAction.current;if(body.current)body.current.dataset.activity=action?`${action.kind}:${action.stage}`:scrollReturn.current?`portal:${scrollReturn.current.stage}`:'rest';let swinging=false;
  if(worldIntent.current&&!sleep&&!menu&&!drag.current&&!reduced){if(now-worldIntent.current.started>6000)worldIntent.current=null;else if(now-lastScrollAt.current>500){const verb=worldIntent.current.verb;if(verb==='build'&&document.querySelector('.canvas')?.getBoundingClientRect().top>=40){worldIntent.current=null;onBuild?.();}else if(verb==='ball'&&landmarks().some(n=>n.kind==='ball')){worldIntent.current=null;worldAction(verb);}}}
  let returning=scrollReturn.current;
  const nextReturn=portalTransition(returning,{type:'tick'},now);
  if(nextReturn?.stage==='pop'&&returning?.stage!=='pop'){
   obstacles(true);const station=findReturnStation(innerWidth,innerHeight,size,obstacles(),pos.current)||{point:companionDock(innerWidth,innerHeight,size),fromBottom:false,dock:true};
   if(!station){scrollReturn.current={stage:'passing',deadline:now+500};returning=scrollReturn.current;}
   else{scrollReturn.current={...nextReturn,end:station.point,fromBottom:station.fromBottom,dock:!!station.dock};returning=scrollReturn.current;setSpeech('');setPose(old=>({...old,walking:false,frame:2}));}
  }
  if(returning){
   swinging=true;
   if(returning.stage==='pop'){
    if(!returning.dock&&!(returning.fromBottom?Array.from({length:24},(_,i)=>({x:returning.end.x,y:innerHeight+size+(returning.end.y-innerHeight-size)*i/23})).every(point=>isClear(point,obstacles(true),size)):isClear(returning.end,obstacles(true),size))){scrollReturn.current={stage:'passing',deadline:now+500};cancelTool();id=requestAnimationFrame(tick);return;}
    const progress=Math.min(1,(now-returning.started)/1000);
    const eased=1-Math.pow(1-progress,3);
    pos.current={x:returning.end.x,y:returning.fromBottom?innerHeight+size+(returning.end.y-innerHeight-size)*eased:returning.end.y};
    const portalScale=returning.fromBottom?undefined:`scale(${1+.04*Math.sin(progress*Math.PI)},${eased+.08*Math.sin(progress*Math.PI)})`;
    target.current={...pos.current};setToolView({tool:'portal',anchor:returning.end,progress,performance:portalScale});
    if(progress===1){scrollReturn.current=null;docked.current=!!returning.dock;cancelTool();speak('Found a shortcut.');react('land',650);}
   }
  }
  if(action&&!sleep&&!menu&&!drag.current&&!reduced){
   if(action.stage==='arrive'){pos.current={...action.base};target.current={...action.base};const progress=Math.min(1,(now-action.started)/400);swinging=true;setToolView({tool:'portal',anchor:action.base,progress});if(body.current)body.current.style.opacity=String(progress);if(progress===1){action.stage='use';action.started=now;if(body.current)body.current.style.opacity='1';}}
   if(action.stage==='approach'&&now-action.started>8000){cancelTool();target.current={...pos.current};}
   else if(action.stage==='approach'&&Math.hypot(pos.current.x-action.base.x,pos.current.y-action.base.y)<4){action.stage='use';action.started=now;}
   if(toolAction.current&&action.stage==='use'){
    const beat=skillBeat(action.kind,now-action.started);const progress=beat.progress;
    const performanceView={phase:beat.phase,performance:beat.transform,opacity:beat.opacity};
    if(action.movePlan){
     const sample=sampleCharacterMove(action.movePlan,beat,now-action.started,action.facing);
     pos.current=sample.point;target.current={...sample.point};velocity.current={x:0,y:0};swinging=true;
     setPose(old=>old.walking===sample.walking&&old.frame===sample.frame&&old.facing===sample.facing?old:{walking:sample.walking,frame:sample.frame,facing:sample.facing});
     setToolView({...performanceView,tool:action.kind,anchor:action.kind==='dash'?sample.point:action.movePlan.start,progress,performance:sample.transform,spriteAction:sample.spriteAction,spriteFrame:sample.frame,phase:beat.phase});
    }else if(action.kind==='swing'){
     const point=action.straight?{x:action.base.x,y:action.base.y+(action.end.y-action.base.y)*(progress*progress*(3-2*progress))}:swingPoint(action,progress);
     if(!isClear(point,obstacles(),size)){cancelTool();target.current=safePoint(pos.current.x,pos.current.y);}
     else{pos.current=point;target.current={...point};velocity.current={x:0,y:0};swinging=true;setPose(old=>({...old,walking:false,frame:2}));body.current?.style.setProperty('--punch-swing-angle',`${swingRotation(progress)}deg`);setToolView({...performanceView,tool:'swing',anchor:{x:action.base.x,y:Math.max(12,action.base.y-size)},tip:{x:point.x+10,y:point.y-size*.55},progress,rotation:swingRotation(progress)});}
    }else if(action.kind==='ladder'){
     const eased=progress*progress*(3-2*progress);const point={x:action.base.x,y:action.base.y+(action.end.y-action.base.y)*eased};
     if(!isClear(point,obstacles(),size)){cancelTool('ladder blocked');target.current={...pos.current};}
     else{pos.current=point;target.current={...point};velocity.current={x:0,y:0};swinging=true;setPose(old=>old.walking||old.facing!==1?{...old,walking:false,frame:2,facing:1}:old);setToolView({...performanceView,tool:'ladder',anchor:action.base,rise:action.base.y-action.end.y,progress});}
    }
    else if(action.kind==='camera'||action.kind==='ball'){
     const subject=action.subject,rect=subject.element.getBoundingClientRect();
     if(!subject.element.isConnected||rect.bottom<0||rect.top>innerHeight||!isClear(pos.current,obstacles(),size)){cancelTool();target.current=safePoint(pos.current.x,pos.current.y);}
     else{velocity.current={x:0,y:0};target.current={...pos.current};swinging=true;setPose(old=>({...old,walking:false,frame:2,facing:rect.left+rect.width/2>pos.current.x?1:-1}));if(action.kind==='ball'&&beat.phase==='act')subject.element.classList.add('punch-playing-ball');setToolView({...performanceView,tool:action.kind,anchor:{...pos.current},progress,subjectRect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height},subjectLabel:subject.label});}
    }else{swinging=true;setToolView({...performanceView,tool:action.kind,anchor:{...pos.current},progress});}
    if(toolAction.current&&beat.done){if(action.kind==='camera')speak('Good angle. Keeping this one in mind.');if(action.kind==='ball')speak('Your serve.');if(action.movePlan)docked.current=action.startedDocked;cancelTool('completed');setPose(old=>({...old,walking:false,frame:2}));target.current=action.kind==='hammer'?{...pos.current}:{...action.end};velocity.current={x:0,y:0};}
   }
  }
  let residentActive=false;const r=resident.current;
  {const d=drag.current;if(d?.moved&&living){const still=now-(d.movedAt||now);
   if(still>2000){live.current={art:Math.floor(now/110)%2?'hang-one':'hang-two',facing:Math.floor(now/330)%2?1:-1,tilt:Math.sin(now/70)*7};}
   if(still>3600){drag.current=null;setDragging(false);setDragSwing(0);live.current=null;showEmote('hmph');launch(0,40);r.after='pout';}
  }else if(!d&&live.current&&!monkey.current.active())live.current=null;}
  if(living&&action&&!action.movePlan)leavePerch();
  if(living&&!action&&!returning&&!drag.current){
   // A docked resident is only resting: once the page is quiet he hops back on.
   if(docked.current&&!sleep&&!menu){
    if(!r.dockSince)r.dockSince=now;
    if(now-lastScrollAt.current<220){
     // Scrolling while he rests in the corner: he trots in place, keeping pace with the reader.
     distance.current+=Math.min(30,(Math.abs(r.scrollV)*350+70)*dt);
     const frame=Math.floor(distance.current/14)%8,facing=pos.current.x>innerWidth/2?-1:1;
     showPose({walking:true,kind:'walk',frame,facing,transform:motionTransform(-4,Math.abs(Math.sin(distance.current/14*Math.PI))*3,[1,1],facing)});r.dockTrot=true;
    }else if(r.dockTrot){r.dockTrot=false;plainPose();}
    if(now-r.dockSince>DOCK_REST&&now-lastScrollAt.current>200){r.dockSince=0;r.dockTrot=false;docked.current=false;relocate(now,{nearby:true});}
   }
   if(!docked.current){r.dockSince=0;swinging=true;residentStep(now,dt,sleep||menu);residentActive=!docked.current;}
  }
  if(roam&&!reduced&&!sleep&&!menu&&!drag.current&&!swinging&&!docked.current){
   const result=reduced?{position:{...target.current},velocity:{x:0,y:0},travelled:0,moving:false}:advanceMovement(pos.current,target.current,velocity.current,dt);
   if(result.moving&&!isClear(result.position,obstacles(),size)){
    const horizontal={x:result.position.x,y:pos.current.y},vertical={x:pos.current.x,y:result.position.y};
    const step=[horizontal,vertical].find(p=>isClear(p,obstacles(),size)&&Math.hypot(p.x-pos.current.x,p.y-pos.current.y)>.01);
    if(step)result.position=step;else{const p=safePoint(pos.current.x,pos.current.y);result.position=p;result.velocity={x:0,y:0};result.moving=false;target.current={...p};}
   }
   pos.current=result.position;velocity.current=result.velocity;distance.current+=result.travelled;const facing=Math.abs(result.velocity.x)>5?Math.sign(result.velocity.x):null;const frame=Math.floor(distance.current/14)%8;setPose(old=>{const next={walking:result.moving,frame:result.moving?frame:2,facing:facing||old.facing};return old.walking===next.walking&&old.frame===next.frame&&old.facing===next.facing?old:next});
  }
  const side=pos.current.x>innerWidth-180?'right':pos.current.x<140?'left':'center';const panelHeight=body.current?.querySelector('.companion-menu')?.offsetHeight||300;const aboveRoom=pos.current.y-size-12,belowRoom=innerHeight-pos.current.y-12;const below=aboveRoom<panelHeight&&belowRoom>aboveRoom;if(body.current)body.current.style.setProperty('--punch-panel-max-height',`${Math.max(80,below?belowRoom:aboveRoom)}px`);setPlacement(old=>old.side===side&&old.below===below?old:{side,below});const presence=resolvePresence({point:pos.current,width:innerWidth,height:innerHeight,size,obstacles:obstacles(),docked:docked.current,passing:returning?.stage==='passing',dragging:!!drag.current,performing:!!toolAction.current&&toolAction.current.stage!=='approach'||scrollReturn.current?.stage==='pop'||residentActive||living&&!!(action||toolAction.current)});if(presence.docked){pos.current=presence.point;target.current={...pos.current};velocity.current={x:0,y:0};}docked.current=presence.docked;if(body.current){body.current.dataset.surface=r.fling?.slide?'slide':r.fling?'fling':r.jump?'jump':r.perch?'perch':presence.docked?'dock':'air';body.current.dataset.docked=String(presence.docked);body.current.style.transform=`translate(${pos.current.x-size/2}px,${pos.current.y-size}px)`;if(shadowRef.current){const g=groundBelow(),h=Math.max(0,g-pos.current.y),k=Math.max(.25,1-h/(size*3.2));shadowRef.current.style.transform=`translate(${pos.current.x-size*.3}px,${g-size*.045}px) scale(${k.toFixed(3)})`;shadowRef.current.style.opacity=presence.visible&&!presence.docked?(.32*k).toFixed(3):'0';}body.current.style.visibility=presence.visible?'visible':'hidden';}
  plushStep(now,dt);
  {const pl=peel.current,el=peelEl.current;if(pl&&(!pl.element.isConnected||now-pl.at>45000))peel.current=null;
   if(el){if(peel.current){const b=surfaceRect(pl.element);el.hidden=false;el.style.transform=`translate(${(b.left+pl.fx-size*.11).toFixed(1)}px,${(b.top-size*.09).toFixed(1)}px)`;el.style.width=`${Math.round(size*.22)}px`;el.style.height=`${Math.round(size*.1)}px`;}else if(!el.hidden)el.hidden=true;}}
  if(now-speechCheck.current>150){speechCheck.current=now;const bubble=body.current?.querySelector('.companion-speech');if(bubble){const b=bubble.getBoundingClientRect();bubble.style.visibility=obstacles().some(o=>b.left<o.right+4&&b.right>o.left-4&&b.top<o.bottom+4&&b.bottom>o.top-4)?'hidden':'visible';}}
  id=requestAnimationFrame(tick);
 };
 // Paused while the tab is hidden; picks up where he was, without a catch-up jump.
 const vis=()=>{cancelAnimationFrame(id);id=0;if(!document.hidden){last=performance.now();id=requestAnimationFrame(tick);}};
 document.addEventListener('visibilitychange',vis);
 if(!document.hidden)id=requestAnimationFrame(tick);
 return()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',vis);}},[active,roam,sleep,menu,size,reduced,living]);
 useEffect(()=>{if(!interactive)return;const pointer=e=>{
  if(e.target.closest('.punch-control-panel,.punch-companion,.punch-plush,[data-punch-opener]'))return;
  if(menuOpen.current){setMenu(false);menuOpen.current=false;}
  if(e.target.closest('a,button,input,textarea,select,summary,dialog'))stopAction();
 };document.addEventListener('pointerdown',pointer);return()=>document.removeEventListener('pointerdown',pointer)},[interactive]);
 // During scrolling, keep one document-relative position. Never run avoidance
 // or chase a moving heading; the return is a single deliberate performance.
 useEffect(()=>{
  if(!active||!roam||sleep||menu||building||reduced)return;
  scrollPosition.current=window.scrollY;
  const scroll=()=>{
   const now=performance.now();lastScrollAt.current=now;
   const delta=window.scrollY-scrollPosition.current;scrollPosition.current=window.scrollY;
   if(Math.abs(delta)<=1||drag.current)return;
   if(living){
    const r=resident.current,elapsed=Math.max(8,now-r.scrollAt);r.scrollAt=now;
    r.scrollV=r.scrollV*.6+(delta/Math.min(elapsed,120))*.4;r.scrollDir=Math.sign(delta);r.scrollDist+=Math.abs(delta);
    if(toolAction.current)cancelTool();
    if(playfulRef.current&&!docked.current&&Math.abs(delta)/elapsed>3.2&&now-r.lastStartle>5000){r.lastStartle=now;react('hello',700);speak('Whoa, slow down!');}
    return;
   }
   cancelTool();clearTimeout(reactionTimer.current);clearTimeout(petTimer.current);setPetting(false);setReaction('');setSpeech('');
   if(scrollDisposition(delta)==='dock'){scrollReturn.current=null;
    // Downward reading keeps Punch visibly beside the visitor. One fixed dock
    // replaces repeated obstacle avoidance and offscreen catch-up performances.
    docked.current=true;pos.current=companionDock(innerWidth,innerHeight,size);
   }else{
    docked.current=false;scrollReturn.current=portalTransition(scrollReturn.current,{type:'scroll',delta},now);
    pos.current={...pos.current,y:Math.max(-size*2,Math.min(innerHeight+size*2,pos.current.y-delta))};
   }
   target.current={...pos.current};velocity.current={x:0,y:0};
   setPose(old=>old.walking?{...old,walking:false,frame:2}:old);
  };
  window.addEventListener('scroll',scroll,{passive:true});
  return()=>window.removeEventListener('scroll',scroll);
 },[active,roam,sleep,menu,building,reduced,size,living]);
 useEffect(()=>{if(!active)return;const invalidate=()=>{obstacleCache.current.at=0;if(!scrollReturn.current)stopAction();};const root=document.querySelector('.scroll-portfolio');const observer=new MutationObserver(invalidate);if(root)observer.observe(root,{childList:true,subtree:true});const imageLoad=e=>{if(e.target instanceof HTMLImageElement&&e.target.closest('.scroll-portfolio,.canvas'))invalidate();};document.addEventListener('load',imageLoad,true);return()=>{observer.disconnect();document.removeEventListener('load',imageLoad,true)}},[active]);
 useEffect(()=>{if(!active||!building||!roam||sleep||menu||reduced)return;startTool('hammer');},[active,building]);
 // A small command surface lets the authored canvas offer the same actions as
 // Punch's own menu. Commands never bypass pause, sleep or reduced motion.
 useEffect(()=>{
  const command=e=>{if(!active)return;const name=e.detail?.command;if(name==='guide'){const pid=String(e.detail.target||'').replace(/^project-/,'');if(pid&&pid!=='work')remember(m=>noteProject(m,pid));const r=resident.current,el=document.getElementById(e.detail.target);r.guiding=true;showEmote('!');if(livingRef.current&&el&&!sleep){const here=r.perch?.element;if(!(here&&el.contains(here))){r.prefer=el;r.routine=null;r.walkTo=null;if(docked.current){docked.current=false;}relocate(performance.now(),{nearby:false});}}return;}if(name==='farewell'){const r=resident.current,el=document.getElementById('contact');if(livingRef.current&&el&&!sleep&&!r.guiding){r.prefer=el;r.routine=null;r.walkTo=null;docked.current=false;relocate(performance.now(),{});agent.current=settle(agent.current,performance.now(),6000);setTimeout(()=>{if(!resident.current.guiding&&resident.current.perch){startRoutine('wave',performance.now());speak('That’s the tour. Say hello to John.');}},1300);}return;}if(name==='guide-end'){const r=resident.current;if(r.guiding){r.guiding=false;agent.current=settle(agent.current,performance.now(),1200);}return;}if(name==='routine'){if(sleep||reduced)return;const r=resident.current;r.routine=null;r.walkTo=null;startRoutine(e.detail.routine,performance.now());if(e.detail.say)speak(e.detail.say);return;}if(name==='menu'){opener.current=document.activeElement;stopAction();setMenu(true);menuOpen.current=true;return;}if(name==='camera'||name==='ball'||name==='explore')worldAction(name==='explore'?'inspect':name);};
  window.addEventListener('jtavu:punch-command',command);
  return()=>window.removeEventListener('jtavu:punch-command',command);
 },[active,roam,sleep,reduced,size]);
 function closeMenu(){setFeedback('');setMenu(false);menuOpen.current=false;if(!living&&!docked.current&&roam&&!sleep&&!reduced&&(pos.current.y<size+50||pos.current.y>innerHeight||!isClear(pos.current,obstacles(true),size)))scrollReturn.current={stage:'passing',deadline:performance.now()};requestAnimationFrame(()=>{if(opener.current?.isConnected&&opener.current.matches('button,a,[tabindex]'))opener.current.focus();else document.querySelector('[data-punch-opener]')?.focus();});}
 function toggleMenu(){opener.current=document.activeElement;stopAction();menuOpen.current=!menu;target.current={...pos.current};velocity.current={x:0,y:0};setMenu(m=>!m)}
 function requestBuild(){stopAction();setMenu(false);menuOpen.current=false;navigate('top');worldIntent.current={verb:'build',started:performance.now()};}
 function startMove(kind,withPets=false){
  if(!active||!roam||sleep||reduced||drag.current)return false;
  const wasDocked=docked.current;stopAction();setFeedback('');setMenu(false);menuOpen.current=false;docked.current=false;
  const plan=planCharacterMove(kind,pos.current,innerWidth,innerHeight,size,living&&kind==='hop'?[]:obstacles(true));
  toolAction.current={kind,stage:'use',started:performance.now(),start:{...pos.current},base:{...pos.current},end:{...pos.current},movePlan:plan,startedDocked:wasDocked,facing:pose.facing};
  lastSkill.current=kind;
  speak(kind==='hop'?(plan.height?'A little spring in my step.':'Low ceiling. Tiny hop.'):kind==='dash'?(plan.end.x!==plan.start.x?'Back in a flash.':'Tiny track. Big energy.'):'For my next trick… absolutely nothing. Thank you.');
  if(withPets){setPetting(true);petTimer.current=setTimeout(()=>setPetting(false),1500);speak('That’s the spot.');}
  return true;
 }
 function improvise(){const world=landmarks();const choice=choosePlaygroundMoment({canAct:active&&roam&&!sleep,reduced,hasBall:world.some(n=>n.kind==='ball'),hasProject:world.some(n=>n.kind==='project'),lastAction:lastSkill.current});if(choice==='dance')startMove(lastSkill.current==='hop'?'dash':'hop');else if(choice)worldAction(choice);}
 function dance(){stopAction();setMenu(false);menuOpen.current=false;setSleep(false);lastSkill.current='dance';const r=resident.current;if(livingRef.current&&r.perch){r.walkTo=null;r.next=null;startRoutine('dance',performance.now());agent.current={...agent.current,until:Infinity};}else react('dance',2200);speak('A little victory dance.');}
 function pet(){if(roam&&!sleep&&!reduced&&startMove('bow',true))return;stopAction();setMenu(false);setSleep(false);setPetting(true);speak('That’s the spot.');clearTimeout(petTimer.current);petTimer.current=setTimeout(()=>setPetting(false),700)}
 function showProject(){setMenu(false);setSleep(false);const ids=projectList.map(p=>`project-${p.id}`);const id=ids[tour.current++%ids.length];navigate(id);if(living){resident.current.prefer=document.getElementById(id);agent.current=settle(agent.current,performance.now(),3000);}else move(innerWidth-65,innerHeight-90);speak(chapters[id]||'Let’s take a look at this one.');}
 if(!active)return null;
 return <><PunchTools tool={toolView.tool} anchor={toolView.anchor} progress={toolView.progress} tip={toolView.tip} rotation={toolView.rotation} subjectRect={toolView.subjectRect} subjectLabel={toolView.subjectLabel} rise={toolView.rise} actorSize={size} opacity={toolView.opacity} phase={toolView.phase} reduced={reduced}/><button ref={plushEl} type="button" className="punch-plush" hidden={plushWith} style={{width:plushSize(size),height:plushSize(size)}} aria-label="Punch’s orangutan plush. Press to call Punch over, or drag it somewhere and he will go and find it." title="Drag the plush somewhere. Punch will go and find it." onDragStart={e=>e.preventDefault()} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}const b=e.currentTarget.getBoundingClientRect();plush.current.grab={sx:e.clientX,sy:e.clientY,ox:e.clientX-(b.left+b.width/2),oy:e.clientY-(b.top+b.height*.92),lx:e.clientX,moved:false};}} onPointerMove={e=>{const q=plush.current,g=q.grab;if(!g)return;if(!g.moved&&Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>5){g.moved=true;setPlushMode('held',{fetchAt:0});const r=resident.current;if(r.next?.type==='plush')r.next=null;if(r.routine?.plan.name==='glance')r.routine=null;showEmote('!');userAt.current=performance.now();}if(g.moved){q.x=e.clientX-g.ox;q.y=e.clientY-g.oy;q.tilt=Math.max(-16,Math.min(16,(e.clientX-g.lx)*1.4));g.lx=e.clientX;}}} onPointerUp={e=>{const q=plush.current,g=q.grab;q.grab=null;try{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}catch{}if(g?.moved)setPlushMode('falling',{vy:0,landing:null});else if(g)callPunch();}} onPointerCancel={()=>{const q=plush.current;if(q.grab?.moved)setPlushMode('falling',{vy:0,landing:null});q.grab=null;}} onClick={e=>{if(e.detail===0)callPunch();}} dangerouslySetInnerHTML={PLUSH_HTML}/><PunchPlayground size={size} active={active&&!reduced&&playground} hidden={paused&&false} builds={builds} building={ghost} registry={playReg} onRemove={removeBuildById}/><span ref={peelEl} className="punch-peel" aria-hidden="true" hidden/><div ref={shadowRef} className="punch-ground-shadow" aria-hidden="true" style={{width:size*.6,height:size*.09}}/><div ref={dustLayer} className="punch-dust-layer" aria-hidden="true"/><div ref={body} className={`punch-companion ${placement.side} ${reduced?'is-reduced':''} ${reaction?'reaction-'+reaction:''} ${!paused&&!sleep&&!menu&&!dragging&&!pose.walking&&!pose.transform&&!pose.kind&&!reaction&&!toolView.tool?'is-idle':''} ${dragging?'is-dragging':''} ${petting?'getting-pets':''} ${sleep?'is-sleeping':''} ${building?'is-building':''} ${placement.below?'popup-below':''}`} style={{width:size,height:size}}>
 {petting&&<span className="punch-affection" aria-hidden="true"><i>♥</i><i>♥</i><i>♥</i></span>}
 <span className="punch-dock-label" aria-hidden="true">Punch · drag me</span>
 {sleep&&<span className="companion-sleep-mark" aria-hidden="true">Z z</span>}
 <span className="punch-slide-trail" aria-hidden="true"/>{emote&&<span key={emote.key} className="punch-emote" aria-hidden="true">{emote.symbol}</span>}{speech&&!menu&&!scrollReturn.current&&toolView.tool!=='swing'&&<p className="companion-speech" aria-live="polite">{speech}</p>}
 <button className="companion-character" aria-label={sleep?'Wake Punch companion':'Interact with Punch'} aria-expanded={menu} aria-controls="punch-menu" title="Drag Punch to move him. Click for his controls." onDragStart={e=>e.preventDefault()} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();const busy=monkey.current.active();monkey.current.cancel();live.current=null;const heldPerch=busy?null:resident.current.perch,wasFree=!busy&&!resident.current.jump&&!resident.current.fling;leavePerch();stopAction(true);docked.current=false;target.current={...pos.current};velocity.current={x:0,y:0};e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,ox:pos.current.x,oy:pos.current.y,moved:false,perch:wasFree?heldPerch:null,air:!wasFree};}} onPointerMove={e=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>5)d.moved=true;d.samples=[...(d.samples||[]),{x:e.clientX,y:e.clientY,t:performance.now()}].slice(-6);if(d.moved){if(!d.lifted){d.lifted=true;sound('pick-up');}d.movedAt=performance.now();const s0=d.samples[d.samples.length-2],s1=d.samples[d.samples.length-1];if(s0&&s1&&s1.t>s0.t)setDragSwing(Math.max(-22,Math.min(22,-(s1.x-s0.x)/(s1.t-s0.t)*20)));body.current?.style.setProperty('--pickup-lean',`${Math.max(-14,Math.min(14,dx*.12))}deg`);setDragging(true);setMenu(false);menuOpen.current=false;setSleep(false);setSpeech('');pos.current=clampPoint({x:d.ox+dx,y:d.oy+dy},innerWidth,innerHeight,size);target.current={...pos.current};velocity.current={x:0,y:0};setPose({walking:false,frame:2,facing:dx<0?-1:1});}}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);const d=drag.current;drag.current=null;setDragging(false);setDragSwing(0);if(d?.moved){if(!living){react('land',650);pos.current=safePoint(pos.current.x,pos.current.y);}target.current={...pos.current};velocity.current={x:0,y:0};
 if(living){
  // Release speed comes from the last ~100 ms of the drag, so a flick throws him.
  const now=performance.now(),recent=(d.samples||[]).filter(q=>now-q.t<110),a=recent[0],z=recent[recent.length-1];
  const span=a&&z&&z.t>a.t?(z.t-a.t)/1000:0,vx=span?(z.x-a.x)/span:0,vy=span?(z.y-a.y)/span:0,cap=2400;
  const fx=Math.max(-cap,Math.min(cap,vx)),fy=Math.max(-cap,Math.min(cap,vy));
  launch(fx,fy);userAt.current=now;
  if(Math.hypot(fx,fy)>900){showEmote('!');speak(['Wheee!','Whoa!','Again!'][Math.floor(Math.random()*3)]);}
 }}if(d&&!d.moved){if(sleep){setSleep(false);speak('Okay, I’m up.')}else{const now=performance.now();if(menuOpen.current||now-lastTap.current<1400){lastTap.current=0;toggleMenu();}else{lastTap.current=now;if(d.air&&livingRef.current){resident.current.flipQueuedAt=now;showEmote('!');}else{if(d.perch?.element?.isConnected)resident.current.perch=d.perch;tapReact();}}}}}} onPointerCancel={()=>{drag.current=null;setDragging(false);pos.current=safePoint(pos.current.x,pos.current.y);velocity.current={x:0,y:0};target.current={...pos.current}}} onClick={e=>{if(e.detail===0){if(sleep){setSleep(false);speak('Okay, I’m up.')}else toggleMenu()}}} onKeyDown={e=>{const v={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.key];if(v){e.preventDefault();setMenu(false);if(living)steer(v);else move(target.current.x+v[0],target.current.y+v[1]);}if(e.key==='Escape')setMenu(false)}}><span ref={perfEl} className="punch-performance" data-skill={toolView.tool||undefined} data-phase={toolView.phase||undefined} style={{transform:toolView.performance||(toolView.tool?undefined:pose.transform)||undefined}}><PunchSprite live={live} art={toolView.tool||sleep||dragging?undefined:pose.art} still={paused||reduced} action={toolView.tool?(toolView.tool==='hop'?toolView.spriteAction:toolView.tool==='dash'?undefined:toolView.tool):pose.kind==='action'?pose.action:undefined} standingFrame={toolView.spriteFrame??2} actionProgress={toolView.progress} frame={sleep?0:pose.frame} walking={!sleep&&pose.walking} standing={!sleep&&!pose.walking&&pose.kind!=='wake'} head={toolView.tool?0:pose.head||0} tail={toolView.tool?0:pose.tail||0} facing={pose.facing} move={!toolView.tool&&pose.kind==='punch'?pose.move:undefined} moveProgress={pose.progress||0} dragging={dragging} swing={dragSwing} sleeping={sleep} calm={paused||reduced} withPlush={plushWith}/></span></button>
 </div>
 {menu&&createPortal(<section ref={panel} id="punch-menu" className="punch-control-panel" role="dialog" aria-modal="false" aria-labelledby="punch-panel-title" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();closeMenu();}}}>
 <div className="punch-panel-heading"><div><span className="punch-panel-eyebrow">{playful?'YOUR LITTLE COMPANION':'YOUR HOST'}</span><h2 id="punch-panel-title">Punch</h2></div><button className="punch-panel-close" aria-label="Close Punch controls" onClick={closeMenu}>Close</button></div>
 <p className="punch-panel-note" role={feedback?'status':undefined}>{feedback|| (sleep?'A little nap. Wake him whenever you’re ready.':paused?'Taking a breather. Resume Punch to try a trick.':reduced?'Keeping things still. Punch can still show you the work.':living?(playful?'He lives on this page. Pick him up and toss him, or give him something to do.':'Tap any project and he’ll tell you about it. He keeps to himself otherwise.'):'A guide, a little mischief, and room to explore.')}</p>
 {(paused||sleep)&&<button className="punch-resume" onClick={()=>{setSleep(false);setRoam(true);}}>{sleep?'Wake Punch':'Resume Punch'}</button>}
 <button className="punch-mode" aria-pressed={playful} onClick={()=>{setPlayful(v=>!v);setFeedback(playful?'Back to a quiet host.':'Playful it is. He’ll roam, hop and show off.');}}><strong>{playful?'Playful Punch is on':'Let Punch play'}</strong><span>{playful?'Tap to make him a quiet host again':'He’ll roam, do tricks and show off'}</span></button>
 <div className={`punch-main-actions ${playful?'':'is-calm'}`}>
 <button onClick={()=>{setMenu(false);menuOpen.current=false;park();setSleep(false);speak('Right here.');}}><strong>Bring Punch here</strong><span>Back beside you, wherever you are</span></button>
 <button onClick={()=>{
  const story=window.__punchStory;
  if(!story)return;
  closeMenu();
  if(story.chapter>=story.chapters.length-1)story.goTo(1);
  else story.goTo(Math.max(2,story.chapter+1));
 }}><strong>Follow Punch</strong><span>Go to the next part of the story</span></button>
 <button onClick={()=>{
  const now=performance.now();
  closeMenu();
  if(living&&resident.current.perch&&!resident.current.jump&&!monkey.current.active()){
   startRoutine('bananaGrab',now);
   agent.current={...agent.current,until:Infinity};
  }else showEmote('♥');
  speak('A banana for me? Thanks!');
 }}><strong>Give Punch a banana</strong><span>See how he reacts</span></button>
 <button aria-label="Show me a project" onClick={showProject}><strong>Show me a project</strong><span>A little tour of John’s work</span></button>
 <button aria-label="Play ball" disabled={!roam||reduced||sleep} onClick={()=>worldAction('ball')}><strong>Play ball</strong><span>Back to the canvas for a quick rally</span></button>
 <button aria-label="Take a photo" disabled={!roam||reduced||sleep} onClick={()=>worldAction('camera')}><strong>Take a photo</strong><span>A camera moment with what’s nearby</span></button>
 </div>
 <div className="punch-quick-tricks" hidden={!playful} aria-label="Punch’s little tricks"><span>TRY A LITTLE MISCHIEF</span><div><button disabled={!roam||reduced||sleep} onClick={()=>startMove('hop')}>Hop</button><button disabled={!roam||reduced||sleep} onClick={()=>startMove('dash')}>Zoomies</button><button disabled={!roam||reduced||sleep} onClick={()=>startMove('bow')}>Take a bow</button><button disabled={!roam||reduced||sleep||!living} onClick={()=>{setMenu(false);menuOpen.current=false;if(!backflip())speak('Let me find a good spot first.');}}>Backflip</button></div></div>
 <details className="punch-extra-tools" hidden={!playful}><summary>More things to try<span aria-hidden="true">+</span></summary><div>
 <button disabled={!roam||reduced||sleep} onClick={improvise}>Surprise me</button>
 <button disabled={!roam||reduced||sleep} onClick={dance}>Happy dance</button>
 <button disabled={!roam||reduced||sleep} onClick={()=>startTool('swing')}>Swing down</button>
 <button disabled={!roam||reduced||sleep} onClick={()=>startTool('ladder')}>Use the ladder</button>
 <button disabled={!roam||reduced||sleep} onClick={requestBuild}>Help build</button>
 <button disabled={!roam||reduced||sleep} onClick={()=>worldAction('inspect')}>Explore nearby</button>
 <button onClick={pet}>Give Punch a pat</button>
 <button onClick={()=>{forgetEverything();}}>Forget what Punch learned</button>
 <button onClick={()=>{stopAction();closeMenu();setSleep(true);speak('Just a little nap.')}}>Take a nap</button>
 </div></details>
 <button className="punch-motion-preference" aria-pressed={freeRoam} disabled={reduced||paused} onClick={()=>{const next=!freeRoam;stopAction();setFeedback('');if(next){leavePerch();resident.current.dockSince=performance.now()-DOCK_REST+600;}else park();setFreeRoam(next);}}>{reduced||paused?'Roaming resumes when Punch is moving again':freeRoam?'Keep Punch in his corner':'Let Punch roam the page'}</button>
 <button className="punch-motion-preference" aria-pressed={reduced} disabled={systemReduced} onClick={()=>{stopAction();setFeedback('');setQuietMotion(v=>!v);}}>{systemReduced?'Reduced motion follows your device':quietMotion?'Restore Punch’s animations':'Use less animation'}</button>
 <p className="punch-panel-note punch-learned">{(()=>{const m=memory.current,u=(m.unlocked||[]).map(unlockLabel);return `Visit ${m.visits||1}. ${u.length?`He has learned ${u.slice(-3).join(', ')}.`:'Still learning his moves.'} ${builds.length?`${builds.length} thing${builds.length>1?'s':''} built.`:''}`;})()}</p>
 <div className="punch-panel-footer">{!paused?<button onClick={()=>{stopAction();setRoam(false);}}>Pause Punch</button>:<span>Resting for a moment.</span>}<span>Drag him gently to move him.</span></div>
 </section>,document.body)}
 </>
}
