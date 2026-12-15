// Page transition into an activity page, after the department transition on
// the FAST site: the picture you clicked grows to fill the screen, the new
// page loads underneath, then the cover lifts like a curtain with a red hem.
// Links without a picture get a quick comic-panel wipe instead. Reduced
// motion, modifier clicks and new-tab links keep the plain jump.

const ROUTE=/^#\/a\/[a-z0-9-]+\/?$/;

export function installPageTransition(){
 if(typeof window==='undefined')return()=>{};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let busy=false;
 const click=e=>{
  if(busy||reduce.matches||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest?.('a[href]');if(!a||a.target==='_blank')return;
  const href=a.getAttribute('href');if(!ROUTE.test(href)||href===location.hash)return;
  e.preventDefault();busy=true;
  const img=a.querySelector('img')||a.closest('.ip-moment,.sc-card,.exp-item')?.querySelector('img');
  const r=img?.getBoundingClientRect();
  const cover=document.createElement('div');cover.className='fx-cover';cover.setAttribute('aria-hidden','true');
  const title=(a.querySelector('b')?.textContent||a.closest('.ip-moment')?.querySelector('figcaption')?.textContent||a.textContent||'').replace(/[→↗]/g,'').trim().slice(0,40);
  cover.innerHTML=`<div class="fx-pic"></div><p class="fx-title"></p><i class="fx-hem"></i>`;
  cover.querySelector('.fx-title').textContent=title;
  const pic=cover.querySelector('.fx-pic');
  if(img&&r&&r.width>0&&r.bottom>0&&r.top<innerHeight){pic.style.backgroundImage=`url("${img.currentSrc||img.src}")`;}
  else cover.classList.add('is-panel');
  document.body.appendChild(cover);
  const W=innerWidth,H=innerHeight;
  const from=img&&!cover.classList.contains('is-panel')
   ?`inset(${r.top}px ${W-r.right}px ${H-r.bottom}px ${r.left}px round 10px)`
   :`inset(${H}px 0px 0px 0px round 0px)`;
  const grow=cover.animate([{clipPath:from},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:560,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'});
  cover.querySelector('.fx-title').animate([{opacity:0,transform:'translateY(40px) scale(1.2)'},{opacity:1,transform:'none'}],{duration:420,delay:300,easing:'cubic-bezier(.3,1.6,.5,1)',fill:'both'});
  let done=false;
  const finish=()=>{if(done)return;done=true;cover.remove();busy=false;};
  const safety=setTimeout(finish,3000);
  grow.finished.then(()=>{
   location.hash=href;
   // Two frames for the new page to render, then the curtain lifts.
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const lift=cover.animate([{transform:'translateY(0)'},{transform:'translateY(14px)',offset:.18},{transform:'translateY(-104%)'}],{duration:760,delay:180,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'});
    lift.finished.then(()=>{clearTimeout(safety);finish();},finish);
   }));
  },finish);
 };
 document.addEventListener('click',click);
 return()=>document.removeEventListener('click',click);
}
