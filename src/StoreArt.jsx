// Drawn set pieces for the story, as inline SVG and CSS so they take the
// site's tokens: dark flat fills, a warm brown outline like Punch's own line,
// and the accent only where the lit edge would catch them.

// The Sunset Nails front desk: the counter, and on it the appointment book,
// the phone and a row of polish bottles. Used twice at the same place on
// screen: behind the door in the opening, and as the first screen of the site.
export function CounterScene({lit=false,ledge=false}){
 const top=ledge?{'data-door-ledge':'','data-lit-anchor':'','data-punch-surface':'ledge','data-punch-beat':'counter','aria-label':'The front desk counter'}:{};
 return <div className={`store-room${lit?' is-lit':''}`} aria-hidden={ledge?undefined:'true'}>
  <div className="store-glow"/>
  <div className="store-counter">
   <svg className="store-things" viewBox="0 0 560 160" role="img" aria-label="An appointment book, a desk phone and nail polish bottles on the counter">
    {/* appointment book, open */}
    <g className="art-book">
     <path className="art-fill" d="M6 152 L28 112 H98 L92 152 Z"/>
     <path className="art-fill" d="M92 152 L98 112 H170 L188 152 Z"/>
     <path className="art-paper" d="M14 147 L32 117 H95 L90 147 Z"/>
     <path className="art-paper" d="M96 147 L101 117 H166 L180 147 Z"/>
     <path className="art-rule" d="M36 124 H90 M32 131 H89 M28 138 H88 M106 124 H160 M106 131 H164 M106 138 H170"/>
     <path className="art-lit" d="M48 131 H70 M112 138 H140"/>
     <path className="art-line" d="M95 112 L91 152"/>
     <path className="art-lit" d="M150 108 L196 136" strokeWidth="4" strokeLinecap="round"/>
    </g>
    {/* desk phone */}
    <g className="art-phone">
     <path className="art-fill" d="M226 152 L236 106 H318 L330 152 Z"/>
     <path className="art-fill" d="M222 104 q0 -20 18 -20 h76 q18 0 18 20 v6 h-26 v-8 h-60 v8 h-26 Z"/>
     <path className="art-lit" d="M240 86 h76" strokeLinecap="round"/>
     <g className="art-keys"><circle cx="262" cy="122" r="3.4"/><circle cx="277" cy="122" r="3.4"/><circle cx="292" cy="122" r="3.4"/><circle cx="260" cy="134" r="3.4"/><circle cx="277" cy="134" r="3.4"/><circle cx="294" cy="134" r="3.4"/></g>
     <path className="art-line" d="M224 110 q-18 6 -10 18 t-6 20" fill="none"/>
    </g>
    {/* polish bottles */}
    <g className="art-bottles">
     {[[372,'a'],[412,'b'],[452,'lit'],[492,'c'],[530,'a']].map(([x,k],i)=><g key={i} className={`art-bottle art-bottle-${k}`}>
      <rect className="art-cap" x={x-6} y={i%2?70:62} width="12" height={i%2?40:48} rx="3"/>
      <path className="art-body" d={`M${x-15} 152 v-30 q0 -12 15 -12 t15 12 v30 Z`}/>
      <path className="art-shine" d={`M${x-9} 146 v-20`}/>
     </g>)}
    </g>
   </svg>
   <div className="store-top" {...top}/>
   <div className="store-face"><span>Sunset Nails</span><small>Front desk · since 2018</small></div>
  </div>
 </div>;
}

// A folding chair, side on. Golden Summit's room is rows of these.
export function Chair({askew=false}){
 return <svg className={`art-chair${askew?' is-askew':''}`} viewBox="0 0 60 90" aria-hidden="true">
  <path className="art-line" d="M14 6 L20 88 M44 44 L50 88 M16 44 L8 88 M46 44 L36 88" fill="none"/>
  <path className="art-fill" d="M10 4 h10 l3 30 h-10 Z"/>
  <path className="art-fill" d="M12 40 h36 q4 0 4 4 t-4 4 h-36 Z"/>
  <path className="art-lit" d="M13 40 h34" strokeLinecap="round"/>
 </svg>;
}

// Workbench bits for Bayu: a pencil, a tape measure and a square.
export function BenchTools(){
 return <svg className="art-tools" viewBox="0 0 220 60" aria-hidden="true">
  <path className="art-fill" d="M4 58 v-34 h8 v26 h30 v8 Z"/>
  <path className="art-lit" d="M4 24 h8" strokeLinecap="round"/>
  <rect className="art-fill" x="70" y="26" width="38" height="32" rx="8"/>
  <path className="art-lit" d="M108 52 h26 v6" fill="none"/>
  <circle className="art-line" cx="89" cy="42" r="7" fill="none"/>
  <path className="art-fill" d="M150 58 l44 -30 l6 8 l-44 30 Z"/>
  <path className="art-lit" d="M194 28 l10 -4 l-4 12 Z"/>
 </svg>;
}
