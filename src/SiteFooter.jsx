import {useEffect,useState} from 'react';
import {MARKETING_ONLY} from './siteConfig.js';

const clock=()=>new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Los_Angeles'}).format(new Date());

export function SiteFooter({onTop}){
 const [time,setTime]=useState(clock);
 useEffect(()=>{const id=setInterval(()=>setTime(clock()),30000);return()=>clearInterval(id);},[]);
 return <footer className="site-footer">
  <div className="footer-row">
   <p>John Vu<span>{MARKETING_ONLY?'Marketing, UI and builds':'Brands, websites & research'}</span></p>
   <p className="footer-time">Berkeley, California<span>{time} local time</span></p>
   <a href="#top" onClick={onTop}>Back to top <span aria-hidden="true">↑</span></a>
  </div>
  <p className="footer-word" aria-hidden="true">JTAVU</p>
  <p className="footer-note">Thanks for stopping by.</p>
  <p className="footer-credit">Punch is an original illustration based on <a href="https://commons.wikimedia.org/wiki/File:Punch_the_Monkey_Ichikawa_City_Zoo_2026_2.png" target="_blank" rel="noreferrer">photographs by Daiei Onoguchi</a> (Wikimedia Commons, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer license">CC BY-SA 4.0</a>). The illustration is shared under the same licence. This site is not affiliated with Ichikawa City Zoological and Botanical Garden.</p>
 </footer>;
}
