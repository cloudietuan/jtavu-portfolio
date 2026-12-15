// Short authored performances. Each routine is a list of timed steps; every
// step names the hand-drawn frame he shows (`art`, see punchFrames.js) and
// keeps the engine's older pose vocabulary (`pose`) as a fallback and for the
// tests. A little procedural motion (lean, lift, squash) is layered on top,
// used sparingly: squash only on contact, lift only for real hops. Holds and
// variants are chosen at random when a routine is planned, so the same routine
// never plays the same way twice. Pure: no DOM, no timers.
//
// Timing follows the cartoon rules: a short anticipation pose before each
// action, the action on drawn frames held for 2 to 4 "frames" at 12 fps
// (about 80 to 330ms), and a settle at the end.

import {tailWag} from './punchArticulation.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// Wake-sheet frame numbers kept from the old engine (tests and fallbacks).
export const POSES=Object.freeze({
 lieWink:3,lieLook:4,lieAlert:5,playBow:6,crouch:7,sitLow:8,sitUp:9,
 sit:[12,13,14],sitSmile:[11,15],
});

const stand={kind:'stand',frame:2};
const wake=frame=>({kind:'wake',frame});
const act=action=>({kind:'action',action});
const move=(name,extra={})=>({kind:'punch',move:name,...extra});
const between=(random,a,b)=>a+(b-a)*random();
const pick=(random,list)=>list[Math.min(list.length-1,Math.floor(random()*list.length))];
// One drawn frame at 12 fps.
const F=83;

// Each builder returns steps: {ms, pose, art?, lean?, lift?, squash?, flip?, head?, wag?, emote?, sound?}.
const BUILDERS={
 // Sits down (on the edge, legs over it), looks at the work below, gets up.
 sit(random){
  const steps=[{ms:F*2,pose:wake(POSES.crouch),art:'crouch-look'},{ms:between(random,1200,2300),pose:wake(pick(random,POSES.sit)),art:'sit-ledge',sound:'sit'}];
  if(random()<.6)steps.push({ms:between(random,700,1300),pose:wake(pick(random,POSES.sit)),art:'sit-look-down',flip:true});
  steps.push({ms:between(random,600,1000),pose:wake(pick(random,POSES.sitSmile)),art:pick(random,['sit-ledge','sit-hug'])});
  if(steps.some(s=>s.flip))steps.push({ms:F*2,pose:wake(POSES.sitUp),art:'sit-ledge',flip:true});
  steps.push({ms:F*2,pose:wake(POSES.sitUp),art:'rise'},{ms:F*2,pose:wake(POSES.crouch),art:'stand'});
  return steps;
 },
 // Curls up with his plush for a moment.
 lieDown(random){
  const steps=[{ms:F*2,pose:wake(POSES.crouch),art:'crouch-look'},{ms:F*2,pose:wake(POSES.playBow),art:'sit-hug'},{ms:between(random,1400,2600),pose:wake(POSES.lieAlert),art:'plush-hug'},{ms:between(random,700,1200),pose:wake(POSES.lieLook),art:'sit-hug'}];
  if(random()<.7)steps.push({ms:380,pose:wake(POSES.lieWink),art:'plush-hug',emote:'♥'},{ms:between(random,600,1300),pose:wake(POSES.lieLook),art:'sit-hug'});
  steps.push({ms:F*2,pose:wake(POSES.playBow),art:'rise'},{ms:F*2,pose:wake(POSES.crouch),art:'stand'});
  return steps;
 },
 // Sits, nods off over the plush, startles awake.
 catNap(random){
  return [{ms:F*2,pose:wake(POSES.crouch),art:'yawn',sound:'sit'},{ms:F*3,pose:wake(POSES.playBow),art:'sit-hug'},{ms:between(random,500,800),pose:wake(POSES.lieAlert),art:'plush-hug'},
   {ms:between(random,1600,2600),pose:wake(0),art:'plush-sleep',emote:'z'},{ms:F*3,pose:wake(1),art:'plush-hug'},{ms:F*2,pose:wake(2),art:'plush-sleep'},{ms:F*3,pose:wake(2),art:'sit-hug',emote:'!'},
   {ms:F*3,pose:wake(POSES.lieAlert),art:'rub-eye'},{ms:F*2,pose:wake(POSES.playBow),art:'rise'},{ms:F*2,pose:wake(POSES.crouch),art:'stand'}];
 },
 // Glances away, then snaps back: a cartoon double take.
 doubleTake(random){
  return [{ms:between(random,300,500),pose:stand,art:'stand',head:-6},{ms:F*2,pose:stand,art:'turn',flip:true,head:8},{ms:F*3,pose:stand,art:'look-back',flip:true,head:-10,squash:[1.03,.97],lift:4,emote:'!'},
   {ms:between(random,500,800),pose:stand,art:'front',head:-4},{ms:between(random,500,900),pose:wake(pick(random,POSES.sitSmile)),art:'stand'}];
 },
 lookAround(random){
  const steps=[{ms:between(random,250,450),pose:stand,art:'stand'}];
  const turns=1+Math.floor(random()*3);
  for(let i=0;i<turns;i++)steps.push({ms:F,pose:stand,art:'turn',flip:true},{ms:between(random,500,1000),pose:stand,art:pick(random,['stand','look-up','look-back','front']),head:pick(random,[-9,-5,6,10])});
  if(random()<.4)steps.push({ms:between(random,700,1100),pose:wake(pick(random,POSES.sit)),art:'sit-ledge'});
  return steps;
 },
 // Crouches and inspects whatever he is standing on.
 sniff(random){
  const steps=[{ms:F*2,pose:stand,art:'crouch-look'}];
  const sniffs=2+Math.floor(random()*2);
  for(let i=0;i<sniffs;i++)steps.push({ms:between(random,280,420),pose:stand,art:'crouch-look',lean:3,head:11},{ms:between(random,160,260),pose:stand,art:'crouch-peek',head:6});
  if(random()<.5)steps.push({ms:600,pose:stand,art:'crouch-look',flip:true},{ms:F,pose:stand,art:'crouch-look',flip:true});
  steps.push({ms:F*2,pose:stand,art:'rise'});
  return steps;
 },
 wave(random){
  const steps=[{ms:F*2,pose:act('portal'),art:'front',emote:'hi!'}];
  const beats=3+Math.floor(random()*2);
  for(let i=0;i<beats;i++)steps.push({ms:F*2,pose:act('ladder'),art:i%2?'plush-wave':'wave'});
  steps.push({ms:between(random,300,500),pose:wake(pick(random,POSES.sitSmile)),art:'stand'});
  return steps;
 },
 // Hops for joy: crouch, up, land, settle.
 cheer(random){
  const hops=2+Math.floor(random()*2),steps=[];
  for(let i=0;i<hops;i++)steps.push({ms:F*2,pose:act('portal'),art:'leap-crouch',squash:[1.04,.95],emote:i?undefined:'♪'},{ms:between(random,260,340),pose:act('swing'),art:'leap-air',lift:14+random()*10,sound:'leap'},{ms:F,pose:act('portal'),art:'land',squash:[1.05,.94],sound:'land'});
  steps.push({ms:F*2,pose:stand,art:'rise'},{ms:F*2,pose:stand,art:'stand'});
  return steps;
 },
 playBow(random){
  return [{ms:between(random,500,900),pose:wake(POSES.playBow),art:'crouch-peek',emote:'!'},{ms:F*2,pose:act('portal'),art:'leap-crouch',squash:[1.04,.95]},{ms:300,pose:act('swing'),art:'leap-air',lift:18,sound:'leap'},{ms:F*2,pose:act('portal'),art:'land',squash:[1.04,.95],sound:'land'},{ms:F*2,pose:stand,art:'stand'}];
 },
 curious(random){
  const first=random()<.5?1:-1;
  return [{ms:200,pose:stand,art:'stand'},{ms:between(random,550,900),pose:stand,art:'look-up',head:10*first,emote:'?'},{ms:between(random,500,850),pose:stand,art:'point',head:-9*first},{ms:between(random,300,500),pose:stand,art:'turn',head:5*first},{ms:180,pose:stand,art:'stand'}];
 },
 happyWag(random){
  return [{ms:between(random,1200,2000),pose:stand,art:'plush-dance',head:-4,wag:{speed:1.6,amplitude:15},emote:'♪'},{ms:between(random,500,800),pose:stand,art:'stand',wag:{speed:.8,amplitude:8}}];
 },
 // Looking over a ledge before stepping off it.
 peek(random){
  return [{ms:F*2,pose:stand,art:'crouch-look'},{ms:between(random,650,1000),pose:stand,art:'crouch-peek',head:11,emote:'?'},{ms:350,pose:stand,art:'crouch-peek',head:12,wag:{speed:1.2,amplitude:6}}];
 },
 nod(random){
  const steps=[{ms:200,pose:stand,art:'stand'}],nods=2+Math.floor(random()*2);
  for(let i=0;i<nods;i++)steps.push({ms:F*2,pose:stand,art:'stand-blink',head:11},{ms:F*2,pose:stand,art:'front',head:-5});
  steps.push({ms:between(random,300,500),pose:stand,art:'stand',wag:{speed:1.2,amplitude:10}});
  return steps;
 },
 headShake(random){
  const steps=[{ms:180,pose:stand,art:'front',emote:'?'}],shakes=3+Math.floor(random()*2);
  for(let i=0;i<shakes;i++)steps.push({ms:F*1.5,pose:stand,art:i%2?'turn':'front',flip:true,head:i%2?6:-6});
  if(shakes%2)steps.push({ms:F*1.5,pose:stand,art:'front',flip:true});
  steps.push({ms:between(random,300,500),pose:stand,art:'stand',head:-6});
  return steps;
 },
 // Dances with his plush.
 dance(random){
  const beats=4+Math.floor(random()*3)*2,steps=[];
  for(let i=0;i<beats;i++)steps.push({ms:F*3,pose:i%2?act('ladder'):stand,art:i%2?'plush-dance':'plush-wave',lift:i%2?6:0,head:i%2?0:-8,wag:{speed:2,amplitude:14},emote:i===0?'♪':undefined,flip:i>0&&i%4===0});
  if(steps.filter(s=>s.flip).length%2)steps.push({ms:F*2,pose:stand,art:'stand',flip:true});
  steps.push({ms:F*2,pose:act('portal'),art:'land',squash:[1.04,.95]},{ms:between(random,400,700),pose:wake(pick(random,POSES.sitSmile)),art:'stand'});
  return steps;
 },
 // A big stretch after standing still: yawn, arm up, shake it off.
 stretch(random){
  return [{ms:F*2,pose:stand,art:'stand-blink'},{ms:between(random,700,1100),pose:wake(POSES.playBow),art:'yawn'},{ms:F*3,pose:wake(POSES.crouch),art:'look-up'},{ms:between(random,500,800),pose:stand,art:'reach',head:-10},{ms:300,pose:stand,art:'stand',wag:{speed:1.5,amplitude:12}}];
 },
 // A quick turn on the spot, drawn: turn, back, front.
 spin(random){
  const turns=4+Math.floor(random()*2)*2,steps=[{ms:F*2,pose:act('portal'),art:'leap-crouch'}];
  const cycle=['turn','look-back','front','stand'];
  for(let i=0;i<turns;i++)steps.push({ms:F,pose:{kind:'walk',frame:(i*2)%8},art:cycle[i%4],flip:true,lift:6});
  steps.push({ms:F*2,pose:act('portal'),art:'land',squash:[1.04,.95],emote:'!'},{ms:300,pose:stand,art:'stand'});
  return steps;
 },
 // His comfort habit: curls round his orangutan plush.
 hug(random){
  return [{ms:F*2,pose:wake(POSES.sitUp),art:'sit-hug',sound:'sit'},{ms:between(random,5200,8200),pose:move('hug'),art:'plush-hug',emote:'♥'},{ms:F*3,pose:wake(POSES.sitUp),art:'sit-hug'},{ms:F*2,pose:stand,art:'rise'}];
 },
 // Sits and keeps looking back over his shoulder.
 glance(random){
  const steps=[{ms:200,pose:wake(POSES.sitUp),art:'sit-hug'}],looks=2+Math.floor(random()*2);
  for(let i=0;i<looks;i++)steps.push({ms:between(random,900,1500),pose:move('glance',{progress:0}),art:'sit-hug'},{ms:between(random,600,800),pose:move('glance',{progress:1}),art:'look-back',flip:true},{ms:F*2,pose:move('glance',{progress:0}),art:'turn',flip:true});
  steps.push({ms:between(random,400,700),pose:wake(pick(random,POSES.sitSmile)),art:'stand'});
  return steps;
 },
 // His trick: crouch, spring, a full backwards turn, land.
 backflip(random){
  return [{ms:950,pose:move('flip',{timed:true}),art:null,emote:'!',sound:'leap'},{ms:between(random,350,550),pose:wake(pick(random,POSES.sitSmile)),art:'land',squash:[1.04,.95],sound:'land'},{ms:F*2,pose:stand,art:'stand'}];
 },
 groom(random){
  return [{ms:F*2,pose:wake(POSES.sitUp),art:'sit-ledge'},{ms:between(random,2200,3600),pose:move('groom'),art:'sit-scratch'},{ms:between(random,400,700),pose:wake(pick(random,POSES.sit)),art:'sit-ledge'},{ms:F*2,pose:stand,art:'rise'}];
 },
 chaseTail(random){
  const spins=5+Math.floor(random()*4),steps=[];
  const cycle=['turn','look-back','crawl-1','crawl-2'];
  for(let i=0;i<spins;i++)steps.push({ms:F*1.3,pose:{kind:'walk',frame:(i*3)%8},art:cycle[i%4],flip:true,lift:i%2?4:0});
  if(spins%2)steps.push({ms:F,pose:stand,art:'turn',flip:true});
  steps.push({ms:F*2,pose:act('portal'),art:'land',squash:[1.04,.95]},{ms:between(random,500,800),pose:wake(pick(random,POSES.sit)),art:'sit-hug'},{ms:F*2,pose:stand,art:'rise'});
  return steps;
 },

 // ---- Monkey routines (frames from the approved sheets) ----
 // Sits on the edge and scratches his head.
 scratch(random){
  const n=2+Math.floor(random()*3),steps=[{ms:F*2,pose:wake(POSES.crouch),art:'crouch-look'},{ms:F*3,pose:wake(POSES.sitUp),art:'sit-ledge',sound:'sit'}];
  for(let i=0;i<n;i++)steps.push({ms:between(random,260,420),pose:wake(12),art:'sit-scratch'},{ms:F*2,pose:wake(12),art:'sit-ledge'});
  steps.push({ms:between(random,400,800),pose:wake(12),art:'sit-look-down'},{ms:F*2,pose:wake(POSES.sitUp),art:'rise'},{ms:F*2,pose:stand,art:'stand'});
  return steps;
 },
 // A big sleepy yawn and a rub of the eyes.
 yawn(random){
  return [{ms:F*2,pose:stand,art:'stand-blink'},{ms:F*2,pose:stand,art:'look-up'},{ms:between(random,900,1400),pose:stand,art:'yawn',squash:[.98,1.02]},{ms:between(random,500,900),pose:stand,art:'rub-eye'},{ms:F*2,pose:stand,art:'stand-blink'},{ms:F*3,pose:stand,art:'stand'}];
 },
 rubEyes(random){
  const n=1+Math.floor(random()*2),steps=[{ms:F*2,pose:stand,art:'stand-blink'}];
  for(let i=0;i<n;i++)steps.push({ms:between(random,450,750),pose:stand,art:'rub-eye'},{ms:F*2,pose:stand,art:'stand-blink'});
  steps.push({ms:F*3,pose:stand,art:'stand'});
  return steps;
 },
 // Looks up at the next thing to climb and points at it.
 lookUp(random){
  return [{ms:F*2,pose:stand,art:'stand'},{ms:between(random,700,1200),pose:stand,art:'look-up',emote:'?'},{ms:between(random,500,900),pose:stand,art:'point'},{ms:between(random,300,600),pose:stand,art:'look-up'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Turns to look behind him, then back.
 lookBack(random){
  return [{ms:F*2,pose:stand,art:'turn'},{ms:between(random,700,1300),pose:stand,art:'look-back'},{ms:F*2,pose:stand,art:'turn'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Sits on the edge with his legs over it and looks down at the work.
 ledgeSit(random){
  const steps=[{ms:F*2,pose:wake(POSES.crouch),art:'crouch-look'},{ms:F*3,pose:wake(POSES.sitUp),art:'sit-ledge',sound:'sit'},{ms:between(random,1400,2400),pose:wake(12),art:'sit-look-down'}];
  if(random()<.5)steps.push({ms:between(random,400,700),pose:wake(12),art:'sit-scratch'});
  steps.push({ms:between(random,800,1400),pose:wake(12),art:'sit-ledge'},{ms:between(random,900,1500),pose:wake(12),art:'sit-look-down'},{ms:F*2,pose:wake(POSES.sitUp),art:'rise'},{ms:F*2,pose:stand,art:'stand'});
  return steps;
 },
 sitHug(random){
  return [{ms:F*2,pose:wake(POSES.crouch),art:'crouch-look'},{ms:between(random,2200,3600),pose:wake(12),art:'sit-hug',sound:'sit',emote:'♥'},{ms:F*2,pose:wake(POSES.sitUp),art:'rise'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Sits down and reads a little book with his plush.
 readPlush(random){
  return [{ms:F*2,pose:wake(POSES.crouch),art:'sit-hug',sound:'sit'},{ms:between(random,3800,6200),pose:wake(12),art:'plush-read'},{ms:F*3,pose:wake(12),art:'sit-hug'},{ms:F*2,pose:wake(POSES.sitUp),art:'rise'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Holds the plush up for the visitor to see, then makes it wave.
 showPlush(random){
  return [{ms:F*2,pose:stand,art:'front'},{ms:between(random,900,1400),pose:stand,art:'plush-show',emote:'♥'},{ms:between(random,700,1100),pose:stand,art:'plush-wave'},{ms:F*3,pose:stand,art:'stand'}];
 },
 plushDance(random){
  const beats=4+Math.floor(random()*3),steps=[{ms:F*2,pose:stand,art:'front',emote:'♪'}];
  for(let i=0;i<beats;i++)steps.push({ms:F*3,pose:stand,art:i%2?'plush-dance':'plush-wave',lift:i%2?5:0});
  steps.push({ms:F*3,pose:stand,art:'stand'});
  return steps;
 },
 // Hides behind the plush and peeks out.
 plushPeek(random){
  const n=1+Math.floor(random()*2),steps=[{ms:F*2,pose:wake(POSES.crouch),art:'sit-hug'}];
  for(let i=0;i<n;i++)steps.push({ms:between(random,800,1200),pose:wake(12),art:'plush-peek'},{ms:F*3,pose:wake(12),art:'sit-hug',emote:i?undefined:'!'});
  steps.push({ms:F*2,pose:stand,art:'rise'},{ms:F*2,pose:stand,art:'stand'});
  return steps;
 },
 // A small sulk (after being dropped, or when the banana gets away).
 pout(random){
  return [{ms:F*2,pose:wake(POSES.crouch),art:'sit-hug'},{ms:between(random,1200,1900),pose:wake(12),art:'plush-pout'},{ms:F*3,pose:wake(12),art:'sit-hug'},{ms:F*2,pose:stand,art:'rise'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Points at something interesting.
 pointAt(random){
  return [{ms:F*2,pose:stand,art:'stand'},{ms:between(random,600,1000),pose:stand,art:'point',emote:'!'},{ms:between(random,400,700),pose:stand,art:'front'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Turns to the visitor and says hello.
 frontHello(random){
  return [{ms:F*2,pose:stand,art:'turn'},{ms:between(random,500,800),pose:stand,art:'front'},{ms:between(random,500,800),pose:stand,art:'wave',emote:'hi!'},{ms:F*2,pose:stand,art:'front'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Crouches low and watches something on the surface.
 crouchLook(random){
  return [{ms:F*2,pose:wake(POSES.crouch),art:'leap-crouch'},{ms:between(random,900,1500),pose:wake(POSES.crouch),art:'crouch-look'},{ms:between(random,400,700),pose:wake(POSES.crouch),art:'crouch-peek'},{ms:F*2,pose:stand,art:'rise'},{ms:F*2,pose:stand,art:'stand'}];
 },
 // Spots a banana: reaches up for it, stretching onto tiptoe.
 bananaReach(random){
  const n=2+Math.floor(random()*2),steps=[{ms:F*2,pose:stand,art:'look-up',emote:'!'}];
  for(let i=0;i<n;i++)steps.push({ms:between(random,240,360),pose:stand,art:'reach',lift:i%2?0:3},{ms:F*2,pose:stand,art:'look-up'});
  steps.push({ms:F*2,pose:stand,art:'stand'});
  return steps;
 },
 // Got it! Holds the banana up happily, then lets it go.
 bananaGrab(random){
  return [{ms:F*2,pose:act('portal'),art:'leap-crouch'},{ms:F*3,pose:stand,art:'reach',lift:8,sound:'pick-up'},{ms:between(random,700,1000),pose:stand,art:'plush-show',emote:'♥'},{ms:between(random,500,800),pose:stand,art:'plush-dance'},{ms:F*3,pose:stand,art:'wave'},{ms:F*2,pose:stand,art:'stand'}];
 },
};

export const ROUTINE_NAMES=Object.freeze(Object.keys(BUILDERS));
export const MONKEY_ROUTINES=Object.freeze(['scratch','yawn','rubEyes','lookUp','lookBack','ledgeSit','sitHug','readPlush','showPlush','plushDance','plushPeek','pout','pointAt','frontHello','crouchLook','bananaReach','bananaGrab']);

export function planRoutine(name,random=Math.random){
 const build=BUILDERS[name];
 if(!build)return null;
 let at=0;
 const steps=build(random).map(step=>{const out={...step,start:at,ms:Math.max(1,Math.round(step.ms))};at+=out.ms;return out;});
 return {name,steps,duration:at};
}

/**
 * Pose at `elapsed` ms. `flips` counts direction changes so far; `local` is
 * progress through the current step, used for arcs and squash easing.
 */
export function sampleRoutine(plan,elapsed){
 if(!plan||!plan.steps.length)return null;
 const t=clamp(Number.isFinite(elapsed)?elapsed:0,0,plan.duration);
 let index=plan.steps.findIndex(step=>t<step.start+step.ms);
 if(index<0)index=plan.steps.length-1;
 const step=plan.steps[index];
 const flips=plan.steps.slice(0,index+1).filter(s=>s.flip).length;
 const local=clamp((t-step.start)/step.ms,0,1);
 const pz=step.pose;
 const arc=Math.sin(local*Math.PI);
 const prev=index?plan.steps[index-1].head||0:0,cur=step.head||0;
 const head=prev+(cur-prev)*clamp((t-step.start)/120,0,1);
 return {
  pose:step.pose,art:step.art||null,sound:step.sound||null,flips,index,done:elapsed>=plan.duration,emote:step.emote||null,local,
  moveProgress:pz.kind==='punch'?(pz.progress??(pz.timed?local:0)):0,
  head:step.pose.kind==='stand'?head:0,
  tail:step.pose.kind==='stand'&&step.wag?tailWag(t,step.wag):0,
  lean:step.lean||0,
  lift:(step.lift||0)*arc,
  squash:step.squash?[1+(step.squash[0]-1)*arc,1+(step.squash[1]-1)*arc]:[1,1],
 };
}

/** Jumps get anticipation and a landing crouch around the flight arc. */
export const JUMP_CROUCH=200,JUMP_LAND=170;
export function jumpPhase(elapsed,flight){
 if(elapsed<JUMP_CROUCH)return {phase:'crouch',progress:elapsed/JUMP_CROUCH};
 if(elapsed<JUMP_CROUCH+flight)return {phase:'air',progress:(elapsed-JUMP_CROUCH)/flight};
 return {phase:'land',progress:1};
}
