// Punch is drawn from hand-drawn frames (public/assets/punch/frames), one
// drawing at a time like a 2D cartoon. This module is pure: it knows the frame
// list, the measured metrics (scripts/punch-frames.py), where each frame is
// pinned inside his box, and which drawing the engine's pose vocabulary asks
// for. PunchSprite.jsx does the drawing.
import {FRAME_METRICS} from './punchFrameMetrics.js';

export const FRAME_BASE='/assets/punch/frames/';
export const frameUrl=name=>`${FRAME_BASE}${name}.webp`;

// His drawn height (stand.png, head tuft to feet) as a share of the box.
export const BODY_SHARE=.94;
const STAND=FRAME_METRICS.stand||{top:26,foot:310};
export const SOURCE_HEIGHT=STAND.foot-STAND.top;
/** Box widths per source pixel. */
export const SCALE=BODY_SHARE/SOURCE_HEIGHT;

// Every drawing the engine may ask for. Monkey frames (sheet C) fall back to
// the nearest approved drawing until their files exist.
export const FRAMES=Object.freeze(['stand','stand-blink','walk-1','walk-2','walk-3','walk-4','wave','point','crouch-peek','crawl-1','crawl-2','rise','yawn','rub-eye','look-up','look-back','front','sit-ledge','sit-look-down','sit-scratch','turn','reach','crouch-look','carry-1','carry-2','sit-hug','hang-two','hang-one','swing-fwd','swing-back','climb-1','climb-2','leap-crouch','leap-air','land','plush-hug','plush-drag','plush-sleep','plush-show','plush-dance','plush-peek','plush-pout','plush-wave','plush-read']);
export const FALLBACK=Object.freeze({
 'hang-two':'reach','hang-one':'reach','swing-fwd':'reach','swing-back':'reach',
 'climb-1':'reach','climb-2':'rise','leap-crouch':'crouch-look','leap-air':'rise','land':'crouch-look',
 'stand-blink':'stand','sit-look-down':'sit-ledge','sit-scratch':'sit-ledge','plush-hug':'sit-hug','plush-sleep':'sit-hug',
 'plush-read':'sit-hug','plush-peek':'sit-hug','plush-pout':'sit-hug','plush-wave':'wave','plush-show':'point','plush-dance':'wave','plush-drag':'carry-1',
});
export function resolveFrame(name,has=n=>!!FRAME_METRICS[n]){
 let n=name;
 for(let i=0;i<4&&n;i++){if(has(n))return n;n=FALLBACK[n];}
 return 'stand';
}

// How each kind of frame is pinned to his box (fractions of the box size).
// Feet frames: feet at the bottom centre (the engine's foot anchor).
// Hanging frames: hands at the top centre, so the box top is the edge he holds.
// Climbing frames: the wall he climbs at the box's leading side.
export const HANG_FRAMES=Object.freeze(['hang-two','hang-one','swing-fwd','swing-back']);
export const CLIMB_FRAMES=Object.freeze(['climb-1','climb-2']);
export const LEDGE_FRAMES=Object.freeze(['sit-ledge','sit-look-down','sit-scratch']);
export const CLIMB_WALL=.8;
export function pinOf(name){
 if(HANG_FRAMES.includes(name))return 'hands';
 if(CLIMB_FRAMES.includes(name))return 'wall';
 return 'feet';
}
/**
 * Where a frame image sits in the box, as percentages of the box size, so the
 * same point of his body stays put whatever drawing is showing.
 */
export function frameLayout(name){
 const m=FRAME_METRICS[name];if(!m)return null;
 const pin=pinOf(name);
 const ax=pin==='hands'?(m.gripX??m.ax):pin==='wall'?(m.wallX??m.ax):m.ax;
 const ay=pin==='hands'?(m.gripY??m.top):m.ledgeY??m.ay??m.foot;
 const px=pin==='wall'?CLIMB_WALL:.5,py=pin==='hands'?0:1;
 const pct=v=>+(v*100).toFixed(3);
 return {pin,width:pct(m.w*SCALE),left:pct(px-ax*SCALE),top:pct(py-ay*SCALE),originX:pct(px),originY:pct(py)};
}
/** Hanging: distance from his hands to his feet, in box sizes. */
export const HANG_REACH=(()=>{const m=FRAME_METRICS['hang-two'];return m?(m.foot-m.gripY)*SCALE:1;})();

// The walk: four drawings per full stride (two steps). One drawing per
// STRIDE_SHARE of a body width travelled, so his feet never slide.
export const WALK=Object.freeze(['walk-1','walk-2','walk-3','walk-4']);
export const STRIDE_SHARE=.19;
export function walkFrame(distance,size){return WALK[Math.floor(Math.max(0,distance)/(size*STRIDE_SHARE))%4];}

/** Old engine pose vocabulary (walk frame, wake-sheet frame, action) -> drawing. */
export function frameForPose(p={}){
 if(p.art)return p.art;
 if(p.dragging)return Math.abs(p.swing||0)>8?'hang-one':'hang-two';
 if(p.calm)return 'sit-hug';
 if(p.sleeping)return 'plush-sleep';
 if(p.move==='hug')return 'plush-hug';
 if(p.move==='glance')return (p.moveProgress||0)>.5?'look-back':'sit-hug';
 if(p.move==='groom')return 'rub-eye';
 if(p.move==='flip'){const t=p.moveProgress||0;return t<.2?'leap-crouch':t<.85?'leap-air':'land';}
 if(p.move==='wave')return 'wave';
 if(p.action==='swing')return 'leap-air';
 if(p.action==='ladder')return (p.actionProgress||0)*8%2<1?'climb-1':'climb-2';
 if(p.action==='camera')return 'point';
 if(p.action==='portal')return 'leap-crouch';
 if(p.action==='bow')return 'front';
 if(p.action==='hammer')return 'crouch-look';
 if(p.walking)return p.walkArt||WALK[Math.floor((p.frame||0)/2)%4];
 if(p.standing)return 'stand';
 const f=p.frame??0;
 if(f<=2)return 'plush-sleep';
 if(f<=5)return 'crouch-look';
 if(f===6)return 'crouch-look';
 if(f===7)return 'leap-crouch';
 return 'sit-hug';
}
/** Pairs that read as one continuous movement get a short dissolve; everything else cuts. */
export function blendMs(from,to){
 if(!from||from===to)return 0;
 const quiet=['stand','stand-blink','sit-hug','plush-hug','plush-read','plush-sleep','plush-peek','plush-pout','sit-ledge','sit-look-down','sit-scratch','look-up','look-back','front','turn','yawn','rub-eye'];
 return quiet.includes(from)&&quiet.includes(to)&&!(from.startsWith('stand')&&to.startsWith('stand'))?90:0;
}
