import {useEffect,useState} from 'react';
import {isEnabled,play,setConsent,subscribe} from './sound.js';

// Sound on/off, in the header beside Jump and Punch. Off until the visitor
// turns it on; the choice is remembered (localStorage).
export function SoundToggle(){
 const [on,setOn]=useState(isEnabled);
 useEffect(()=>subscribe(()=>setOn(isEnabled())),[]);
 return <button type="button" className="sound-toggle" aria-pressed={on} title={on?'Turn sound off':'Turn sound on'} onClick={()=>{const next=!isEnabled();setConsent(next);if(next)setTimeout(()=>play('click'),30);}}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>{on?<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>:<path d="M16.5 9.5l5 5m0-5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>}</svg>
  <span>Sound {on?'on':'off'}</span>
 </button>;
}

const TARGET='a[href],button,summary,[role="button"],[role="tab"]';

// Site-wide interface sounds: a paper tick when the mouse reaches a new link
// or button, and a soft press on click. Punch's own sounds come from his code.
export function useInterfaceSounds(){
 useEffect(()=>{
  let last=null;
  const over=e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest?.(TARGET);if(t===last)return;last=t;if(t&&!t.disabled)play('hover');};
  const click=e=>{const t=e.target.closest?.(TARGET);if(t&&!t.closest('.sound-toggle'))play('click');};
  document.addEventListener('pointerover',over,{passive:true});
  document.addEventListener('click',click,true);
  return()=>{document.removeEventListener('pointerover',over);document.removeEventListener('click',click,true);};
 },[]);
}
