// Punch's playground fixtures: a few clean ink-line props in the page margins
// (ropes, shelves, a tyre swing) and the small things he builds himself. Pure
// placement: callers pass rectangles in page coordinates (scrollY added) and
// get fixture boxes back. A fixture never overlaps text, images or controls.

const pad=8;
const hits=(a,b,m=pad)=>a.left<b.right+m&&a.right>b.left-m&&a.top<b.bottom+m&&a.bottom>b.top-m;
export const isClearRect=(rect,obstacles,m=pad)=>!obstacles.some(o=>hits(rect,o,m));

/** Fixture shapes, sized from his body size. */
export function fixtureSize(kind,size){
 if(kind==='rope')return {w:22,h:Math.round(size*1.75)};
 if(kind==='shelf')return {w:Math.round(size*.9),h:14};
 if(kind==='tyre')return {w:Math.round(size*.8),h:Math.round(size*2.05)};
 if(kind==='sign')return {w:Math.round(Math.max(86,size*.95)),h:Math.round(size*.62)};
 if(kind==='note')return {w:Math.round(Math.max(78,size*.8)),h:Math.round(Math.max(66,size*.66))};
 if(kind==='lookout')return {w:Math.round(size*.62),h:Math.round(size*.6)};
 return {w:40,h:40};
}

/**
 * Candidate spots down both margins of the given page ranges. Each candidate
 * is a box of the fixture's size; the first clear ones win, spread apart.
 */
export function placeFixtures({width,ranges,obstacles,size,plan=[['tyre',1],['rope',2],['shelf',2]],minGap=700}){
 const out=[];
 if(width<720)return out; // no margins on phones: nothing may cover the content
 for(const [kind,count] of plan){
  const {w,h}=fixtureSize(kind,size);
  let placed=0;
  for(const range of ranges){
   if(placed>=count)break;
   for(let y=range.top+40;y+h<range.bottom-20&&placed<count;y+=60){
    for(const side of [1,-1]){
     const x=side>0?width-w-14:14;
     const box={left:x,top:y,right:x+w,bottom:y+h};
     // His own body needs a little room beside the fixture too.
     const room={left:side>0?x-size*.25:x,right:side>0?x+w:x+w+size*.25,top:y,bottom:y+h};
     if(!isClearRect(box,obstacles)||!isClearRect(room,obstacles,2))continue;
     if(out.some(f=>Math.abs(f.top-y)<minGap&&(f.side===side||Math.abs(f.top-y)<220)))continue;
     out.push({id:`${kind}-${out.length}`,kind,side,...box,w,h});placed++;break;
    }
   }
  }
 }
 return out;
}

/** A clear spot of size w x h near a point (page coords), searching outward. */
export function clearSpotNear({x,y,w,h,obstacles,width,minTop=0,step=24,radius=600}){
 for(let r=0;r<=radius;r+=step){
  for(const [dx,dy] of [[0,0],[r,0],[-r,0],[0,-r],[0,r],[r,-r],[-r,-r],[r,r],[-r,r]]){
   const left=Math.round(x+dx-w/2),top=Math.round(y+dy-h);
   if(left<8||left+w>width-8||top<minTop)continue;
   const box={left,top,right:left+w,bottom:top+h};
   if(isClearRect(box,obstacles))return box;
  }
 }
 return null;
}

/**
 * Pin a box to the page element with an id that contains it vertically, so it
 * survives layout changes: height from that element's top, and distance from
 * the nearer side of the page.
 */
export function anchorOf(box,anchors,width){
 let best=null;
 for(const a of anchors){
  if(box.top<a.top-40||box.top>a.bottom)continue;
  const d=box.top-a.top;
  if(!best||a.bottom-a.top<best.span)best={id:a.id,span:a.bottom-a.top,dy:d};
 }
 if(!best)return null;
 const side=(box.left+box.right)/2>width/2?1:-1;
 return {anchor:best.id,dy:Math.round(best.dy),side,inset:Math.round(side>0?width-box.right:box.left)};
}
/** Where an anchored build is now, in page coordinates. */
export function resolveAnchor(build,anchorRect,width){
 if(!anchorRect)return null;
 const left=build.side>0?width-build.inset-build.w:build.inset;
 const top=anchorRect.top+build.dy;
 return {left,top,right:left+build.w,bottom:top+build.h};
}
