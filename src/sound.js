// Small Web Audio sound kit. No audio files: every sound is shaped noise
// (paper, felt, cloth) or a short sine knock (soft wood), never a bleep.
// Off by default; the visitor turns it on with the Sound toggle and the
// choice is kept in localStorage. Adapted from punch-build/theme/PunchSound.tsx.
//
// window.__punchSound = { play(name, opts), setEnabled(bool), isEnabled() }

export const STORAGE_KEY = 'jtavu-sound';
// Hard ceiling of the soft limiter: 0.12 is about -18.4 dBFS, even with
// overlapping voices. The master gain sits under it.
const PEAK_CEILING = 0.12;
const MASTER = 0.8;
export const SOUND_NAMES = [
 'step', 'climb', 'swing', 'leap', 'land', 'tent-open', 'wake', 'sit', 'pick-up',
 'sleep', 'hover', 'click', 'section', 'showcase-1', 'showcase-2', 'showcase-3', 'intro',
];
// Minimum seconds between two plays of the same sound.
export const MIN_GAP = { hover: .11, step: .17, climb: .2, section: .8, intro: 1.5, sleep: 2, 'showcase-1': .35, 'showcase-2': .35, 'showcase-3': .35 };
// No more than this many sounds may start in any 250 ms window.
const BURST_LIMIT = 4;

let engine = null, enabled = false, consent = false, nextFoot = false, breath = null;
const lastPlayed = new Map();
let recent = [];
const listeners = new Set();

function createEngine(ctx) {
 const voices = ctx.createGain(), limiter = ctx.createWaveShaper(), master = ctx.createGain();
 // Transparent at normal levels, soft knee above about -25 dBFS.
 const curve = new Float32Array(4097), knee = PEAK_CEILING * .45;
 for (let i = 0; i < curve.length; i++) {
  const x = (2 * i) / (curve.length - 1) - 1, excess = Math.max(0, Math.abs(x) - knee);
  curve[i] = Math.sign(x) * (Math.min(Math.abs(x), knee) + (PEAK_CEILING - knee) * Math.tanh(excess / (PEAK_CEILING - knee)));
 }
 limiter.curve = curve;
 master.gain.value = 0;
 voices.connect(limiter); limiter.connect(master); master.connect(ctx.destination);
 // Four seconds of slightly smoothed noise: the raw material for paper and felt.
 const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = noise.getChannelData(0);
 let smooth = 0;
 for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; smooth = .82 * smooth + .18 * w; d[i] = .36 * w + .64 * smooth; }
 return { ctx, voices, master, noise };
}

function updateGain() {
 if (!engine) return;
 engine.master.gain.setTargetAtTime(enabled ? MASTER : 0, engine.ctx.currentTime, .02);
}

// Must run inside a trusted gesture (browsers keep audio locked until then).
export function unlock() {
 if (!enabled || typeof window === 'undefined') return;
 try {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!engine || engine.ctx.state === 'closed') { engine = createEngine(new Ctx()); lastPlayed.clear(); updateGain(); }
  if (engine.ctx.state !== 'running') engine.ctx.resume().catch(() => {});
 } catch { /* sound is optional */ }
}

function stopBreath() {
 if (!breath || !engine) return;
 const now = engine.ctx.currentTime;
 breath.gain.gain.cancelScheduledValues(now);
 breath.gain.gain.setTargetAtTime(0, now, .05);
 breath.source.stop(now + .3);
 breath = null;
}

export function setEnabled(value) {
 const next = !!value && consent;
 if (next === enabled) return;
 enabled = next;
 if (!enabled) stopBreath();
 updateGain();
 listeners.forEach(fn => fn());
}

// The toggle: records the visitor's choice, then enables (and unlocks) audio.
export function setConsent(value) {
 consent = !!value;
 try { localStorage.setItem(STORAGE_KEY, consent ? 'on' : 'off'); } catch {}
 setEnabled(consent);
 if (consent) unlock();
}

export const isEnabled = () => enabled;
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Pure rate limiter, exported for tests. Returns true when `name` may play at time `now` (seconds). */
export function allowed(name, now, last = lastPlayed, window250 = recent) {
 if (now - (last.get(name) ?? -Infinity) < (MIN_GAP[name] ?? .09)) return false;
 const fresh = window250.filter(t => now - t < .25);
 if (fresh.length >= BURST_LIMIT) return false;
 fresh.push(now); window250.length = 0; window250.push(...fresh);
 last.set(name, now);
 return true;
}

export function play(name, opts = {}) {
 if (!enabled || !engine || engine.ctx.state !== 'running' || !SOUND_NAMES.includes(name)) return;
 const { ctx, voices, noise } = engine, now = ctx.currentTime;
 if (name === 'wake') stopBreath();
 if (name === 'sleep' && (opts.stop || breath)) { stopBreath(); return; }
 const level = Number.isFinite(opts.volume) ? Math.min(1, Math.max(0, opts.volume)) : 1;
 if (!level || !allowed(name, now)) return;

 const shape = (gain, start, dur, peak, attack) => {
  const g = gain.gain;
  g.setValueAtTime(0, start);
  g.linearRampToValueAtTime(peak * level, start + attack);
  g.exponentialRampToValueAtTime(.000001, start + dur - .003);
  g.linearRampToValueAtTime(0, start + dur);
  gain.connect(voices);
 };
  // Filtered noise: paper, cloth, felt.
 const rustle = (at, dur, hz, peak, attack = .012, q = .65, type = 'bandpass') => {
  const start = now + at, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise; f.type = type; f.frequency.value = hz; f.Q.value = q;
  src.connect(f); f.connect(g); shape(g, start, dur, peak, attack);
  src.onended = () => { src.disconnect(); f.disconnect(); g.disconnect(); };
  src.start(start, Math.random() * (noise.duration - dur - .01), dur);
 };
 // A soft sine knock that drops a little in pitch.
 const tone = (at, dur, hz, peak, attack = .01, endHz = hz) => {
  const start = now + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(hz, start); o.frequency.exponentialRampToValueAtTime(endHz, start + dur);
  o.connect(g); shape(g, start, dur, peak, attack);
  o.onended = () => { o.disconnect(); g.disconnect(); };
  o.start(start); o.stop(start + dur);
 };
 // Wood: fundamental plus a quiet inharmonic overtone.
 const wood = (at, dur, hz, peak, attack = .012) => { tone(at, dur, hz, peak, attack, hz * .97); tone(at, dur * .55, hz * 2.63, peak * .15, attack); };

 switch (name) {
  case 'step':
   nextFoot = !nextFoot;
   rustle(0, nextFoot ? .12 : .15, nextFoot ? 420 : 530, .034, .016);
   tone(0, .08, nextFoot ? 103 : 117, .007, .012, 84);
   break;
  case 'climb': // paws gripping bark: two short dry scuffs
   rustle(0, .09, 1500, .03, .008, 1.1);
   rustle(.07, .1, 1150, .026, .01, 1.1);
   break;
  case 'swing': // a cloth whoosh that rises and falls
   rustle(0, .42, 700, .04, .2, .5);
   rustle(.05, .3, 1300, .018, .14, .7);
   break;
  case 'leap':
   rustle(0, .2, 900, .036, .03, .6);
   tone(0, .12, 150, .012, .01, 200);
   break;
  case 'land': // felt thump
   rustle(0, .14, 380, .05, .006, .7);
   tone(0, .16, 96, .03, .006, 70);
   break;
  case 'tent-open': // canvas flap
   rustle(0, .48, 860, .062, .07);
   rustle(.14, .36, 1370, .038, .04);
   rustle(.34, .18, 480, .032, .023);
   break;
  case 'wake':
   rustle(0, .42, 610, .04, .1);
   rustle(.11, .28, 1070, .026, .09);
   break;
  case 'sit':
   rustle(0, .27, 460, .046, .036);
   tone(.03, .17, 113, .02, .02, 79);
   break;
  case 'pick-up':
   rustle(0, .16, 1020, .046, .016);
   wood(.045, .14, 305, .016);
   break;
  case 'sleep': { // one slow breathing loop until wake or sleep again
   const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
   const env = ctx.createBuffer(1, noise.length, noise.sampleRate), inp = noise.getChannelData(0), out = env.getChannelData(0);
   for (let i = 0; i < out.length; i++) { const ph = i / out.length, arc = ph < .42 ? ph / .42 : (1 - ph) / .58; out[i] = inp[i] * Math.pow(Math.sin(arc * Math.PI / 2), 2.5); }
   src.buffer = env; src.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .65; g.gain.value = 0;
   src.connect(f); f.connect(g); g.connect(voices);
   src.onended = () => { src.disconnect(); f.disconnect(); g.disconnect(); };
   src.start(); g.gain.setTargetAtTime(level * .024, now, .12);
   breath = { source: src, gain: g };
   break;
  }
  case 'hover': // a paper tick
   rustle(0, .045, 1340, .026, .005);
   break;
  case 'click': // paper press on a wooden desk
   rustle(0, .075, 1080, .044, .005);
   wood(.006, .09, 293, .016, .006);
   break;
  case 'section': // a page turning
   rustle(0, .6, 390, .04, .15);
   rustle(.12, .3, 1500, .012, .08);
   break;
  case 'showcase-1': case 'showcase-2': case 'showcase-3': {
   const hz = name === 'showcase-1' ? 196 : name === 'showcase-2' ? 246.94 : 293.66;
   rustle(0, .16, 740, .026, .027);
   wood(.018, .52, hz, .032, .04);
   break;
  }
  case 'intro':
   rustle(0, .5, 650, .04, .11);
   wood(.12, .72, 196, .027, .055);
   wood(.36, .86, 293.66, .024, .07);
   break;
 }
}

const api = { play, setEnabled, isEnabled };
if (typeof window !== 'undefined') {
 window.__punchSound = api;
 try { consent = localStorage.getItem(STORAGE_KEY) === 'on'; } catch {}
 setEnabled(consent);
 // A saved opt-in still waits for the first real gesture before audio starts.
 const gesture = e => { if (e.isTrusted && enabled && engine?.ctx.state !== 'running') unlock(); };
 window.addEventListener('pointerdown', gesture, true);
 window.addEventListener('keydown', gesture, true);
}
export default api;
