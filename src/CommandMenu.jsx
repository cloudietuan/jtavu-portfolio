import {useEffect,useMemo,useRef,useState} from 'react';
import {projectList} from './projects';
import {activityList,activityHref} from './activities.js';
import {MARKETING_ONLY,EMAIL} from './siteConfig.js';

// A comic-style jump menu. K (or Cmd/Ctrl+K, or the header button) opens it;
// type to filter, arrows to move, Enter to go, Escape to close.

const punch=(routine,say)=>()=>window.dispatchEvent(new CustomEvent('jtavu:punch-command',{detail:{command:'routine',routine,say}}));
const jump=id=>()=>{const el=document.getElementById(id);if(!el){location.hash=`#${id}`;return;}el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});};
const open=url=>()=>{const a=document.createElement('a');a.href=url;if(url.startsWith('http')){a.target='_blank';a.rel='noreferrer';}a.click();};

// Calls back once the page has held still for a moment (or after 2 seconds).
export function whenScrollSettles(done){
 let last=scrollY,still=0,tries=0;
 const id=setInterval(()=>{tries++;still=Math.abs(scrollY-last)<1?still+1:0;last=scrollY;if(still>=3||tries>20){clearInterval(id);done();}},100);
}

export function buildCommands(projects=projectList){
 return [
  ...projects.map(p=>({id:`project-${p.id}`,group:'Projects',title:`Show me ${p.title}`,hint:p.tags.join(' / '),keys:`${p.title} ${p.tags.join(' ')} project`,run:()=>{
   const el=document.getElementById(`project-${p.id}`);if(!el){location.hash=`#project-${p.id}`;return;}
   const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
   // Lazy images above the project load during the scroll and push it down,
   // so re-aim until it is really on screen (up to three times).
   const aim=n=>{el.scrollIntoView({behavior,block:'center'});whenScrollSettles(()=>{const r=el.getBoundingClientRect();
    if(n<3&&(r.top>innerHeight*.7||r.bottom<innerHeight*.2))return aim(n+1);
    // A pointer-style click (detail 1), so the quick-take card does not take
    // keyboard focus and scroll the page away from the project.
    el.querySelector('[data-guide-trigger]')?.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));});};
   aim(0);
  }})),
  ...activityList.map(a=>({id:`activity-${a.slug}`,group:'Activities',title:a.name,hint:a.role,keys:`${a.name} ${a.role} ${a.group} activity story`,run:()=>{location.hash=activityHref(a.slug);}})),
  {id:'go-showcase',group:'Go to',title:'Showcase',hint:'marketing, UI and UX, builds',keys:'showcase marketing ui ux design builds websites',run:jump('showcase')},
  {id:'go-story',group:'Go to',title:'The story',hint:'how I help a business get found',keys:'marketing story brand content outreach research highlights',run:jump('story')},
  {id:'go-work',group:'Go to',title:'Work',hint:'things I’ve built',keys:'projects portfolio',run:jump('work')},
  {id:'go-offer',group:'Go to',title:'What I can do for you',hint:'services',keys:'hire offer help build',run:jump('offer')},
  {id:'go-experience',group:'Go to',title:'Experience',hint:'where I’ve been',keys:'linkedin jobs roles resume',run:jump('experience')},
  !MARKETING_ONLY&&{id:'go-hall',group:'Go to',title:'Hall of Fame',hint:'posters and awards',keys:'proof certificates posters awards papers',run:jump('hall')},
  !MARKETING_ONLY&&{id:'go-off',group:'Go to',title:'Off the clock',hint:'volleyball, singing, photos',keys:'fun hobbies volleyball choir',run:()=>{window.dispatchEvent(new CustomEvent('jtavu:experience-door',{detail:{door:'off'}}));jump('experience')();}},
  {id:'go-about',group:'Go to',title:'About',hint:'hey, I’m John',keys:'bio who',run:jump('about')},
  {id:'go-top',group:'Go to',title:'Back to the top',hint:MARKETING_ONLY?'MARKETING':'CREATOR',keys:'home canvas top start',run:jump('top')},
  {id:'email',group:'Say hi',title:'Email John',hint:EMAIL,keys:'contact hire mail hello',run:open(`mailto:${EMAIL}`)},
  {id:'linkedin',group:'Say hi',title:'Open LinkedIn',hint:'linkedin.com/in/jtavu',keys:'experience profile',run:open('https://www.linkedin.com/in/jtavu')},
  {id:'resume',group:'Say hi',title:'Open résumé',hint:'every role on one page',keys:'resume cv',run:()=>{location.hash='#/resume';}},
  {id:'dance',group:'Punch',title:'Make Punch dance',hint:'♪',keys:'party fun music',run:punch('dance','♪ ♪ ♪')},
  {id:'spin',group:'Punch',title:'Punch, spin!',hint:'whee',keys:'turn trick',run:punch('spin','wheee')},
  {id:'wave',group:'Punch',title:'Wave hello',hint:'hi!',keys:'greet hi',run:punch('wave','hi!')},
  {id:'cheer',group:'Punch',title:'Cheer',hint:'yay',keys:'happy celebrate',run:punch('cheer','yay!')},
  {id:'backflip',group:'Punch',title:'Do a backflip',hint:'his trick',keys:'flip trick jump',run:punch('backflip')},
  {id:'nap',group:'Punch',title:'Take a little nap',hint:'z',keys:'sleep rest',run:punch('catNap')},
  {id:'double',group:'Punch',title:'Double take',hint:'!',keys:'look surprise',run:punch('doubleTake')},
  {id:'punch-menu',group:'Punch',title:'Open Punch’s menu',hint:'more tricks',keys:'tricks settings pause',run:()=>window.dispatchEvent(new CustomEvent('jtavu:punch-command',{detail:{command:'menu'}}))},
  {id:'intro',group:'Punch',title:'Replay the opening',hint:'from the start',keys:'intro doghouse landing replay',run:()=>document.querySelector('.site-header .brand')?.click()},
 ].filter(Boolean);
}

export function filterCommands(commands,query){
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 if(!words.length)return commands;
 return commands.filter(c=>{const hay=`${c.title} ${c.hint} ${c.keys} ${c.group}`.toLowerCase();return words.every(w=>hay.includes(w));});
}

export function CommandMenu(){
 const [isOpen,setOpen]=useState(false),[query,setQuery]=useState(''),[sel,setSel]=useState(0);
 const input=useRef(null),opener=useRef(null),list=useRef(null);
 const commands=useMemo(()=>buildCommands(),[]);
 const shown=filterCommands(commands,query);
 const show=()=>{opener.current=document.activeElement;setQuery('');setSel(0);setOpen(true);};
 const close=(restore=true)=>{setOpen(false);if(restore)requestAnimationFrame(()=>opener.current?.focus?.({preventScroll:true}));};
 const run=c=>{if(!c)return;close(false);setTimeout(c.run,60);};
 useEffect(()=>{
  const key=e=>{
   if(e.defaultPrevented)return;
   const typing=e.target.closest?.('input,textarea,select,[contenteditable="true"]');
   if((e.key==='k'||e.key==='K')&&(e.metaKey||e.ctrlKey||(!typing&&!e.altKey&&!document.querySelector('dialog[open]')))){e.preventDefault();setOpen(o=>{if(o)return false;opener.current=document.activeElement;setQuery('');setSel(0);return true;});}
  };
  const external=()=>show();
  window.addEventListener('keydown',key);window.addEventListener('jtavu:command-menu',external);
  return()=>{window.removeEventListener('keydown',key);window.removeEventListener('jtavu:command-menu',external);};
 },[]);
 useEffect(()=>{if(isOpen)requestAnimationFrame(()=>input.current?.focus());},[isOpen]);
 useEffect(()=>{list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest'});},[sel,isOpen]);
 if(!isOpen)return null;
 let lastGroup='';
 return <div className="cmd-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)close();}}>
  <div className="cmd-menu" role="dialog" aria-modal="true" aria-label="Jump menu" onKeyDown={e=>{
   if(e.key==='Escape'){e.preventDefault();close();}
   else if(e.key==='ArrowDown'){e.preventDefault();setSel(n=>Math.min(shown.length-1,n+1));}
   else if(e.key==='ArrowUp'){e.preventDefault();setSel(n=>Math.max(0,n-1));}
   else if(e.key==='Enter'){e.preventDefault();run(shown[sel]);}
   else if(e.key==='Tab'){e.preventDefault();}
  }}>
   <input ref={input} value={query} onChange={e=>{setQuery(e.target.value);setSel(0);}} placeholder={MARKETING_ONLY?'Where to? Try “bayu” or “dance”':'Where to? Try “oncosync” or “dance”'} aria-label="Search the site" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={shown[sel]?`cmd-${shown[sel].id}`:undefined} autoComplete="off" spellCheck="false"/>
   <ul id="cmd-list" ref={list} role="listbox" aria-label="Results">
    {shown.length?shown.map((c,i)=>{const head=c.group!==lastGroup;lastGroup=c.group;return <li key={c.id} id={`cmd-${c.id}`} role="option" aria-selected={i===sel} data-group={head?c.group:undefined} className={i===sel?'is-sel':''} onMouseMove={()=>setSel(i)} onClick={()=>run(c)}><span>{c.title}</span><small>{c.hint}</small></li>;})
     :<li className="cmd-empty" role="presentation">Punch can’t find that one.</li>}
   </ul>
   <p className="cmd-foot" aria-hidden="true"><span className="kbd">↑</span><span className="kbd">↓</span> move · <span className="kbd">Enter</span> go · <span className="kbd">Esc</span> close</p>
  </div>
 </div>;
}
