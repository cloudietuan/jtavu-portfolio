import {useEffect,useState} from 'react';
import {offers,experience} from './experience';
import {projectList,KINDS} from './projects';
import {activityHref,slugOf} from './activities.js';
import {HallOfFame} from './HallOfFame.jsx';
import {InPersonStory} from './InPerson.jsx';
import {MessageFromJohn,ExperienceDoors} from './StorySections.jsx';
import {MARKETING_ONLY,EMAIL,STORYLINE} from './siteConfig.js';
import {ChapterOpener} from './StoryScenes.jsx';
import {Showcase} from './Showcase.jsx';
import {play} from './sound.js';
export function ScrollPortfolio({filter,setFilter,openProject,brief}){
 const visible=projectList.filter(p=>filter==='All'||p.tags.includes(filter));
 const featured=visible.filter(p=>p.featured),others=visible.filter(p=>!p.featured);
 useEffect(()=>{
  const el=document.getElementById('contact');if(!el||!('IntersectionObserver' in window))return;
  const seen=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){seen.disconnect();window.dispatchEvent(new CustomEvent('jtavu:punch-command',{detail:{command:'farewell'}}));}},{threshold:.5});
  seen.observe(el);return()=>seen.disconnect();
 },[]);
 // Sections ease in as they arrive. Content stays visible without JavaScript,
 // and reduced motion turns the movement off in CSS.
 useEffect(()=>{
  const items=[...document.querySelectorAll('.scroll-portfolio .work-intro,.scroll-portfolio .project-story,.scroll-portfolio .index-project,.scroll-portfolio h2,.scroll-portfolio .highlight-card,.scroll-portfolio .offer-card,.scroll-portfolio .exp-group,.scroll-portfolio .about-section,.scroll-portfolio .contact-section')];
  if(!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-revealed');observer.unobserve(e.target);}},{rootMargin:'0px 0px -8% 0px',threshold:.08});
  for(const el of items){if(el.classList.contains('is-revealed'))continue;const b=el.getBoundingClientRect();if(b.top<innerHeight&&b.bottom>0){el.classList.add('is-revealed');continue;}el.classList.add('reveal');observer.observe(el);}
  return()=>observer.disconnect();
 },[filter]);
 // Header reading progress and the current section in the navigation.
 useEffect(()=>{
  const links=[...document.querySelectorAll('.site-header nav a')],ids=STORYLINE?['top','story','chapter-3','showcase','work','chapter-6','offer','experience','hall','chapter-7','about','contact']:['top','showcase','story','work','offer','experience','hall','about','contact'];let was=null;
  const ink=document.querySelector('.site-header .nav-ink');
  let queued=false;
  const update=()=>{
   queued=false;
   const max=document.documentElement.scrollHeight-innerHeight;
   // Set on the header only: a custom property on :root restyles the whole page every scroll frame.
   document.querySelector('.site-header')?.style.setProperty('--scroll-progress',max>0?Math.min(1,scrollY/max).toFixed(4):'0');
   let current='top';
   for(const id of ids){const el=document.getElementById(id);if(el&&el.getBoundingClientRect().top<innerHeight*.45)current=id;}
   // A soft page-turn when a new section takes over (sound is off unless the visitor turned it on).
   if(was!==null&&current!==was)play('section');was=current;
   for(const a of links){const on=a.getAttribute('href')===`#${current}`;a.classList.toggle('is-current',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');}
   // Slide the ink pill under the current link (hidden when no link matches, such as Experience or Contact).
   const on=links.find(a=>a.classList.contains('is-current'));
   if(ink){if(on){ink.style.width=`${on.offsetWidth}px`;ink.style.transform=`translateX(${on.offsetLeft}px)`;ink.style.opacity='1';}else ink.style.opacity='0';}
  };
  const onScroll=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
  update();window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll);
  return()=>{window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onScroll);};
 },[]);

 const [phone]=useState(()=>typeof matchMedia!=='undefined'&&matchMedia('(max-width: 700px)').matches);
 const work=<>
 <div className="hype-band is-sun" aria-hidden="true"><div className="hype-track">{Array.from({length:4},(_,k)=><span key={k}>{MARKETING_ONLY?'MARKETING ✦ UI AND UX ✦ BUILDS ✦ WEBSITES ✦ ':'BRANDS ✦ WEBSITES ✦ CONTENT ✦ OUTREACH ✦ '}</span>)}</div></div>
 <section id="work" className="work-intro"><p className="section-kicker">WORK</p><div className="work-heading"><h2>Things I’ve built.<span className="pow pow-head" aria-hidden="true">POW!</span></h2><p>{MARKETING_ONLY?'Websites and brands. All real, all live.':'Websites, brands and research.'}<br/>Tap one and Punch gives you the short version.</p></div><div className="work-filter-row"><div className="work-filters" aria-label="Filter selected work">{['All','Websites','Design'].map(f=><button key={f} data-guide-trigger aria-pressed={filter===f} onClick={e=>{setFilter(f);brief('topic',f,e);}}>{f}</button>)}</div></div><ol className="project-directory" aria-label="Project directory. Choose one for Punch’s quick take.">{visible.map(p=><li key={p.id}><button data-guide-trigger data-preview={p.image} onClick={e=>brief('project',p.id,e)}>{p.image&&<img className="pd-thumb" src={p.image} alt="" loading="lazy" decoding="async"/>}<b>{p.title}</b><span>{p.tags.join(' / ')}</span><em>{p.status}</em></button></li>)}</ol></section>
 <div className="featured-stories">{featured.map((p,i)=><section key={p.id} data-project-id={p.id} data-punch-actions="inspect climb" id={`project-${p.id}`} className={`project-story kind-${p.kind} ${p.id==='apparel'?'apparel-story':''}`} aria-labelledby={`title-${p.id}`}><div className="story-heading"><p className="section-kicker">{p.tags.join(' / ').toUpperCase()}</p><h2 id={`title-${p.id}`}>{p.title}</h2><p className="story-role">{p.role} <span className="project-status">{p.status}</span></p></div><button className="story-image" data-guide-trigger onClick={e=>brief('project',p.id,e)} aria-label={`Punch’s quick take on ${p.title}`}><img src={p.image} alt={`${p.title} website and design preview`} loading="lazy"/><span className="slit" aria-hidden="true">{Array.from({length:8},(_,k)=><i key={k} style={{'--k':k}}/>)}</span></button><div className="story-copy"><p className="story-statement">{p.description}</p><div><p>{p.detail}</p><button className="text-action" onClick={()=>openProject(p.id)}>Full story</button>{p.url&&<a className="text-action" href={p.url} target="_blank" rel="noreferrer">Visit</a>}</div></div></section>)}</div>
 {others.length>0&&<section className="project-index" aria-label="More projects"><div className="index-intro"><p className="section-kicker">MORE PROJECTS</p><p>Research, school work and side projects.</p></div>{others.map(p=><article key={p.id} data-project-id={p.id} data-punch-actions="inspect climb" id={`project-${p.id}`} className={`index-project kind-${p.kind}`}><span className="kind-stamp" aria-hidden="true">{KINDS[p.kind].stamp}</span><div className="index-identity"><p className="section-kicker">{p.tags.join(' / ').toUpperCase()}</p><h3><button className="project-title-button" data-guide-trigger onClick={e=>brief('project',p.id,e)}>{p.title}</button></h3><p className="index-role">{p.role}</p><p className="project-status">{p.status}</p></div><button className="index-preview" data-guide-trigger onClick={e=>brief('project',p.id,e)} aria-label={`Punch’s quick take on ${p.title}`}><img src={p.image} alt={`${p.title} project preview`} loading="lazy"/></button><p>{p.description}</p><button className="text-action" onClick={()=>openProject(p.id)}>Full story</button></article>)}</section>}
 </>;
 const offer=<>
 <section id="offer" className="offer-section" aria-labelledby="offer-title"><p className="section-kicker">WHAT I CAN DO FOR YOU</p><h2 id="offer-title">Need something built?<span className="pow pow-head" aria-hidden="true">ZAP!</span></h2><div className="offer-grid swipe-row">{offers.map((o,i)=><article key={o.title} className="offer-card" style={{'--i':i}}><h3>{o.title}</h3><p>{o.line}</p><ul aria-label="Proof">{o.proof.map(x=><li key={x}>{x}</li>)}</ul></article>)}</div><a className="offer-cta" href={`mailto:${EMAIL}`}>Tell me what you need <span aria-hidden="true">→</span></a></section>
 </>;
 const later=<>
 <div className="hype-band is-red" aria-hidden="true"><div className="hype-track">{Array.from({length:4},(_,k)=><span key={k}>{MARKETING_ONLY?'SUNSET NAILS ✦ BAYU CONSULTING ✦ GOLDEN SUMMIT ✦ FAST@BERKELEY ✦ JTAVU APPAREL ✦ ':'SUNSET NAILS ✦ BAYU CONSULTING ✦ PALETTÉ ✦ SCRL ✦ '}</span>)}</div></div>
 <section id="experience" className="experience-section" aria-labelledby="experience-title"><p className="section-kicker">EXPERIENCE</p><h2 id="experience-title">Where I’ve been.<span className="pow pow-head" aria-hidden="true">BAM!</span></h2><ExperienceDoors phone={phone}/><a className="text-action exp-more" href="https://www.linkedin.com/in/jtavu" target="_blank" rel="noreferrer">More on LinkedIn</a></section>
 {!MARKETING_ONLY&&<HallOfFame/>}
 </>;
 const about=<>
 <section id="about" className="about-section"><p className="section-kicker">ABOUT</p><h2>Hey, I’m John.</h2><MessageFromJohn/><p className="bio-label">UC Berkeley ’30 · Economics &amp; Data Science</p><div id="contact" className="contact-section"><p className="section-kicker">SAY HI</p><a href={`mailto:${EMAIL}`}>Let’s build something.</a><p><a className="text-action" href={`mailto:${EMAIL}`}>{EMAIL}</a><a className="text-action" href="#/resume">Résumé</a><a className="text-action" href="https://www.linkedin.com/in/jtavu" target="_blank" rel="noreferrer">LinkedIn</a></p>{!MARKETING_ONLY&&<p className="contact-partner">Paletté partnerships: <a href="mailto:john.vu@team.paletteboutiques.com">john.vu@team.paletteboutiques.com</a></p>}<a className="back-top" href="#top">Back to the top</a></div></section>
 </>;
 if(!STORYLINE)return <div className="scroll-portfolio"><InPersonStory/>{work}{offer}{later}{about}</div>;
 // The storyline: chapter 1 is the hero (App.jsx); 2 to 7 follow, each opened by a scene.
 return <>
  <ChapterOpener n={2}/>
  <div className="scroll-portfolio" data-story-chapter="2"><InPersonStory parts={['message','manifesto']} messageId={null}/></div>
  <ChapterOpener n={3}/>
  <Showcase/>
  <div className="scroll-portfolio" data-story-chapter="5">{work}</div>
  <ChapterOpener n={6}/>
  <div className="scroll-portfolio" data-story-chapter="6">{offer}<InPersonStory parts={['numbers']} messageId={null}/>{later}</div>
  <ChapterOpener n={7}/>
  <div className="scroll-portfolio" data-story-chapter="7">{about}</div>
 </>;
}
