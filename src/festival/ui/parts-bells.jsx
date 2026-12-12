// «Дзвони вечірнього Києва» (V10): three bells of a chord, live tuning in cents, the false
// overtone and the visitor's own peal. A bell is drawn as bronze and gold; its voice is built
// from piano samples as a bell spectrum (hum, prime, tierce, quint, nominal).
import {useEffect, useMemo, useRef, useState} from 'react';
import {tx, W, noteName} from '../lang.js';
import {ev} from '../material.js';
import {Rounds, Note, PartDone, ListenButton, playOnce, seeded, useWhen} from './kit.jsx';

/** One bell stroke: hum an octave below, the prime, the minor «tierce», the quint and the nominal. */
export function bellStroke(midi, beat = 0, {vel = 0.55, wrong = null, dur = 3.2} = {}) {
  const partials = [[-12, 0.42], [0, 1], [3, 0.3], [7, 0.34], [12, 0.5]];
  return partials.map(([step, v]) => ev(beat, dur, midi + (wrong && wrong.from === step ? wrong.to : step), vel * v));
}
/** A clean chord bell (no tierce), so three of them form a clear triad. */
const chordBell = (midi, beat, vel = 0.5, dur = 2.6) => [ev(beat, dur, midi, vel), ev(beat, dur, midi + 12, vel * 0.4), ev(beat, dur * 0.8, midi - 12, vel * 0.3)];

function BellIcon({size = 1, ring = false, tone = 'bronze'}) {
  return <svg viewBox="0 0 80 90" className={`f10-bell is-${tone}${ring ? ' is-ringing' : ''}`} style={{'--s': size}} aria-hidden="true">
    <defs>
      <linearGradient id={`bell-${tone}`} x1="0" x2="1"><stop offset="0" stopColor="#8a5a1c"/><stop offset=".35" stopColor="#f3d58a"/><stop offset=".6" stopColor="#c89234"/><stop offset="1" stopColor="#6e4413"/></linearGradient>
    </defs>
    <path d="M40 6c-3 0-5 2-5 5v3c-13 3-20 14-21 30-1 12-4 20-10 26h72c-6-6-9-14-10-26-1-16-8-27-21-30v-3c0-3-2-5-5-5z" fill={`url(#bell-${tone})`} stroke="#5a3a10" strokeWidth="1.5"/>
    <rect x="4" y="70" width="72" height="7" rx="3.5" fill="#b07f2a" stroke="#5a3a10" strokeWidth="1.2"/>
    <circle cx="40" cy="83" r="5.5" fill="#d9a948" stroke="#5a3a10" strokeWidth="1.2"/>
    <path d="M24 40c2-10 7-16 14-18" stroke="#fff3c8" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".6"/>
  </svg>;
}

function useBellStage(stage) {
  useEffect(() => () => stage.stop(), [stage]);
  return (events, keys = []) => playOnce(stage, {tempo: 60, tracks: [{id: 'bell', events}], keys: [...new Set([...keys, ...events.map(e => e.midi)])], space: 'church', tail: 2});
}

// ───────── which bell is the root, the third, the fifth ─────────

export function BellRolePart({stage, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const rounds = useMemo(() => r.shuffle(['root', 'third', 'fifth']).map((ask, k) => {
    const root = [62, 65, 60][k], third = root + (k === 1 ? 4 : 3), fifth = root + 7;
    const bells = r.shuffle([{id: 'root', midi: root}, {id: 'third', midi: third}, {id: 'fifth', midi: fifth}]);
    return {ask, bells};
  }), [r]);
  const strike = useBellStage(stage);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [ringing, setRinging] = useState(null);
  const [struck, setStruck] = useState({});
  if (index >= rounds.length) return <PartDone text={{uk: 'Основний тон, терція й квінта — ти чуєш місце кожного дзвону в співзвуччі.', en: 'Root, third and fifth: you hear the place of each bell in the chord.'}} onNext={() => onDone()}/>;
  const it = rounds[index];
  const ASK = {root: {uk: 'Який дзвін — основний тон, опора співзвуччя?', en: 'Which bell is the root, the foundation of the chord?'},
    third: {uk: 'Який дзвін — терція, середина співзвуччя?', en: 'Which bell is the third, the middle of the chord?'},
    fifth: {uk: 'Який дзвін — квінта, верх співзвуччя?', en: 'Which bell is the fifth, the top of the chord?'}};
  const ring = async (i) => { setRinging(i); const ok = await strike(chordBell(it.bells[i].midi, 0, 0.6)); if (ok) setStruck(h => ({...h, [i]: true})); setRinging(x => (x === i ? null : x)); };
  const together = async () => { setRinging('all'); const ok = await strike(it.bells.flatMap(b => chordBell(b.midi, 0, 0.45))); if (ok) setStruck(h => ({...h, all: true})); setRinging(null); };
  // The answer opens once the chord (or every bell) has rung out, not while a bell still sounds.
  const ready = ringing == null && (struck.all || [0, 1, 2].every(i => struck[i]));
  return <div className="f10-round">
    <Rounds current={index} total={rounds.length}/>
    <p className="f10-prompt">{tx(ASK[it.ask])}</p>
    <div className="f10-belfry">
      {it.bells.map((b, i) => <div key={i} className="f10-bell-card">
        <button type="button" className="f10-bell-strike" onClick={() => ring(i)} aria-label={tx({uk: `Ударити дзвін ${i + 1}`, en: `Strike bell ${i + 1}`})}>
          <BellIcon ring={ringing === i || ringing === 'all'}/><span>{tx({uk: `Дзвін ${i + 1}`, en: `Bell ${i + 1}`})}</span>
        </button>
        <button type="button" className={`f10-choice${picked == null ? '' : b.id === it.ask ? ' is-right' : picked === i ? ' is-wrong' : ''}`} disabled={picked != null || !ready} onClick={() => setPicked(i)}>{tx({uk: 'Це він', en: 'This one'})}</button>
      </div>)}
    </div>
    <div className="f10-listen-row"><ListenButton label={{uk: 'Усі разом', en: 'All together'}} busy={ringing === 'all'} onClick={together}/></div>
    {picked == null && !ready && <p className="f10-wait">{tx({uk: 'Спершу послухай дзвони до кінця: усі разом або кожен по черзі.', en: 'First hear the bells to the end: all together or each in turn.'})}</p>}
    {picked != null && <>
      <Note tone={it.bells[picked].id === it.ask ? 'good' : 'try'}>{tx(it.bells[picked].id === it.ask ? {uk: 'Так!', en: 'Yes!'} : {uk: 'Золотом світиться потрібний дзвін. Удар його разом з іншими й послухай, де він у співзвуччі.', en: 'The right bell glows gold. Strike it with the others and hear its place in the chord.'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { setPicked(null); setStruck({}); setIndex(i => i + 1); }}>{tx(W.next)}</button>
    </>}
  </div>;
}

// ───────── tuning: find the detuned bell and pull its rope ─────────

export function BellTunePart({stage, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const rounds = useMemo(() => [62, 65, 60].map((root, k) => ({
    notes: [root, root + (k === 1 ? 3 : 4), root + 7],
    wrong: 1 + Math.floor(r.next() * 2),
    cents: (r.next() < 0.5 ? -1 : 1) * (30 + Math.floor(r.next() * 25))
  })), [r]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [found, setFound] = useState(null);
  const [pull, setPull] = useState(0);
  const [tuned, setTuned] = useState(false);
  useEffect(() => () => stage.stop(), [stage]);
  const it = rounds[index];
  const off = it ? it.cents + pull : 0;
  useEffect(() => {
    if (phase !== 'tuning' && phase !== 'finding') return;
    stage.setDetune(`b${it.wrong}`, it.cents + pull);
    if (phase === 'tuning' && Math.abs(it.cents + pull) <= 6 && !tuned) {
      setTuned(true);
      // The beating is gone: the loop stops and one last pure stroke of all the bells rings out.
      stage.finish({events: it.notes.flatMap((m, i) => chordBell(m, i * 0.08, 0.5, 4)), length: 4}, {bar: 4});
    }
  }, [pull, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  if (index >= rounds.length) return <PartDone text={{uk: 'Дзвони налаштовано: співзвуччя чисте, биття зникло.', en: 'The bells are tuned: the chord is pure and the beating is gone.'}} onNext={() => onDone()}/>;
  async function start() {
    setPull(0); setFound(null); setTuned(false);
    const tracks = it.notes.map((m, i) => ({id: `b${i}`, events: chordBell(m, i * 0.12, 0.46, 3.8), loop: 4, detune: i === it.wrong ? it.cents : 0}));
    await stage.start({tempo: 60, tracks, keys: it.notes, space: 'church'});
    setPhase('finding');
  }
  function solo(i) {
    // The struck bell rings out above the others for a moment.
    stage.add({id: `hit${i}`, from: Math.ceil(stage.beatNow() * 4) / 4, events: chordBell(it.notes[i], 0, 0.62, 2.4), detune: i === it.wrong ? it.cents + pull : 0});
  }
  function choose(i) {
    if (phase !== 'finding') return;
    setFound(i);
    if (i === it.wrong) setPhase('tuning');
  }
  // Beating: the wave pulses faster the further the bell is from pure.
  const beatRate = Math.min(6, Math.abs(off) / 8);
  return <div className="f10-round">
    <Rounds current={index} total={rounds.length}/>
    <p className="f10-prompt">{tx(phase === 'tuning' ? {uk: 'Тягни мотузку, доки биття не зникне й співзвуччя не стане чистим.', en: 'Pull the rope until the beating stops and the chord becomes pure.'} : {uk: 'Один дзвін розстроєний. Ударяй дзвони по черзі й знайди його.', en: 'One bell is out of tune. Strike the bells in turn and find it.'})}</p>
    <div className="f10-belfry">
      {it.notes.map((m, i) => <div key={i} className={`f10-bell-card${phase === 'tuning' && i === it.wrong ? ' is-tuning' : ''}`}>
        <button type="button" className="f10-bell-strike" disabled={phase === 'ready'} onClick={() => solo(i)} aria-label={tx({uk: `Ударити дзвін ${i + 1}`, en: `Strike bell ${i + 1}`})}>
          <BellIcon size={1 - i * 0.12} ring={phase !== 'ready'}/><span>{tx({uk: `Дзвін ${i + 1}`, en: `Bell ${i + 1}`})}</span>
        </button>
        {phase === 'finding' && i > 0 && <button type="button" className={`f10-choice${found === i ? (i === it.wrong ? ' is-right' : ' is-wrong') : ''}`} onClick={() => choose(i)}>{tx({uk: 'Розстроєний', en: 'Out of tune'})}</button>}
        {i === 0 && <small className="f10-bell-note">{tx({uk: 'основний тон, налаштований', en: 'root, in tune'})}</small>}
      </div>)}
    </div>
    {found != null && found !== it.wrong && phase === 'finding' && <Note tone="try">{tx({uk: 'Цей дзвін звучить чисто. Послухай, у якому співзвуччі хвилі «б’ються».', en: 'This bell is in tune. Listen for the chord in which the waves “beat”.'})}</Note>}
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx(W.start)}</button>}
    {phase === 'tuning' && <div className="f10-rope">
      <svg viewBox="0 0 300 50" className="f10-beats" aria-hidden="true" style={{'--rate': `${beatRate ? (1 / beatRate).toFixed(2) : 0}s`}}>
        <path className={beatRate ? 'is-beating' : 'is-pure'} d={Array.from({length: 61}, (_, k) => `${k ? 'L' : 'M'}${k * 5} ${25 + Math.sin(k * 0.9) * (6 + Math.min(14, Math.abs(off) / 3))}`).join(' ')}/>
      </svg>
      <label className="f10-rope-label">
        <span>{tx({uk: 'Мотузка дзвону', en: 'The bell rope'})}</span>
        <input type="range" min={-70} max={70} step={1} value={pull} onChange={e => setPull(Number(e.target.value))} disabled={tuned}
          aria-valuetext={tx(Math.abs(off) <= 6 ? {uk: 'чисто', en: 'pure'} : off > 0 ? {uk: 'зависоко', en: 'too high'} : {uk: 'занизько', en: 'too low'})}/>
      </label>
      <p className="f10-tune-state">{tx(Math.abs(off) <= 6 ? {uk: 'Чисто!', en: 'Pure!'} : Math.abs(off) <= 15 ? {uk: 'Майже — биття ледь чутне', en: 'Almost: the beating is faint'} : {uk: 'Співзвуччя б’ється', en: 'The chord is beating'})}</p>
    </div>}
    {tuned && <>
      <Note tone="good">{tx({uk: 'Співзвуччя чисте: хвилі злилися в одну.', en: 'The chord is pure: the waves have merged into one.'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { stage.stop(); setPhase('ready'); setIndex(i => i + 1); }}>{tx(W.next)}</button>
    </>}
  </div>;
}

// ───────── the false overtone ─────────

export function BellFalsePart({stage, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const rounds = useMemo(() => [50, 53, 48].map(root => {
    const bad = Math.floor(r.next() * 3);
    const wrong = r.pick([{from: 7, to: 6}, {from: 12, to: 11}, {from: 12, to: 13}]);
    return {root, bad, wrong};
  }), [r]);
  const strike = useBellStage(stage);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [ringing, setRinging] = useState(null);
  const [struck, setStruck] = useState({});
  if (index >= rounds.length) return <PartDone text={{uk: 'Ти чуєш навіть фальшивий обертон у голосі дзвону.', en: 'You hear even a false overtone in the voice of a bell.'}} onNext={() => onDone()}/>;
  const it = rounds[index];
  const stroke = i => bellStroke(it.root + 12, 0, {wrong: i === it.bad ? it.wrong : null});
  const ring = async i => { setRinging(i); const ok = await strike(stroke(i)); if (ok) setStruck(h => ({...h, [i]: true})); setRinging(x => (x === i ? null : x)); };
  const ready = ringing == null && [0, 1, 2].every(i => struck[i]);
  return <div className="f10-round">
    <Rounds current={index} total={rounds.length}/>
    <p className="f10-prompt">{tx({uk: 'Три дзвони однієї висоти. В голосі одного з них фальшивий обертон. Котрий?', en: 'Three bells of the same pitch. One of them has a false overtone in its voice. Which?'})}</p>
    <div className="f10-belfry">
      {[0, 1, 2].map(i => <div key={i} className="f10-bell-card">
        <button type="button" className="f10-bell-strike" onClick={() => ring(i)} aria-label={tx({uk: `Ударити дзвін ${i + 1}`, en: `Strike bell ${i + 1}`})}>
          <BellIcon ring={ringing === i}/><span>{tx({uk: `Дзвін ${i + 1}`, en: `Bell ${i + 1}`})}</span>
        </button>
        <button type="button" className={`f10-choice${picked == null ? '' : i === it.bad ? ' is-right' : picked === i ? ' is-wrong' : ''}`} disabled={picked != null || !ready} onClick={() => setPicked(i)}>{tx({uk: 'Фальшивий', en: 'False'})}</button>
      </div>)}
    </div>
    {picked == null && !ready && <p className="f10-wait">{tx({uk: 'Удар кожен із трьох дзвонів і дослухай, як він згасає, — тоді обирай.', en: 'Strike each of the three bells and hear it fade, then choose.'})}</p>}
    {picked != null && <>
      <Note tone={picked === it.bad ? 'good' : 'try'}>{tx(picked === it.bad ? {uk: 'Так! Один обертон зсунувся на півтон — і дзвін звучить кисло.', en: 'Yes! One overtone moved by a semitone and the bell sounds sour.'} : {uk: 'Золотом світиться фальшивий дзвін: послухай, як «кисло» звучить його верх.', en: 'The false bell glows gold: hear how sour its top sounds.'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { setPicked(null); setStruck({}); setIndex(i => i + 1); }}>{tx(W.next)}</button>
    </>}
  </div>;
}

// ───────── compose your own peal ─────────

const PEAL = [74, 69, 65, 62]; // D5, A4, F4, D4: the bells of the peal from high to low
const STEPS = 8;
export function BellComposePart({stage, role, onDone}) {
  const [grid, setGrid] = useState(() => [[0, 0], [2, 1], [4, 2], [6, 3]].reduce((g, [s, b]) => ({...g, [`${s}:${b}`]: true}), {}));
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [step, setStep] = useState(-1);
  const raf = useRef(0);
  useEffect(() => () => { stage.stop(); cancelAnimationFrame(raf.current); }, [stage]);
  const cells = Object.keys(grid).filter(k => grid[k]).map(k => k.split(':').map(Number));
  const events = cells.flatMap(([s, b]) => chordBell(PEAL[b], s * 0.5, 0.5, 2.2)).concat([ev(0, 3.8, 38, 0.3)]);
  const cycle = STEPS * 0.5, passes = 4, end = cycle * passes;
  // The peal rings four times (changes are heard from the next stroke), then the low D and the
  // high D close it on the tonic and the bells fall silent.
  const close = [ev(0, 4, 38, 0.42), ...chordBell(62, 0, 0.5, 4), ...chordBell(74, 0.06, 0.42, 4)];
  useEffect(() => { if (playing) stage.add({id: 'peal', events, loop: cycle, until: end}); }, [grid]); // eslint-disable-line react-hooks/exhaustive-deps
  useWhen(stage, playing ? end + 4 : null, () => { setTimeout(() => { stage.stop(); setPlaying(false); cancelAnimationFrame(raf.current); setStep(-1); }, 2400); });
  async function play() {
    if (playing) { stage.stop(); setPlaying(false); cancelAnimationFrame(raf.current); setStep(-1); return; }
    await stage.start({tempo: 96, tracks: [{id: 'peal', events, loop: cycle, until: end}, {id: 'close', events: close, from: end}], keys: [...PEAL, ...PEAL.map(m => m + 12), ...PEAL.map(m => m - 12), 38], space: 'church'});
    setPlaying(true); setHeard(true);
    const tick = () => { const b = stage.beatNow(); setStep(b >= 0 && b < end ? Math.floor((b % cycle) / 0.5) : -1); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
  }
  const toggle = (s, b) => setGrid(g => ({...g, [`${s}:${b}`]: !g[`${s}:${b}`]}));
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Торкайся клітинок: кожен рядок — дзвін, кожен стовпчик — удар. Грай і змінюй передзвін наживо.', en: 'Tap the cells: each row is a bell, each column a stroke. Play and change the peal live.'})}</p>
    <div className="f10-peal" role="grid" aria-label={tx({uk: 'Передзвін', en: 'The peal'})}>
      {PEAL.map((m, b) => <div key={m} className="f10-peal-row" role="row">
        <span className="f10-peal-name">{noteName(m)}</span>
        {Array.from({length: STEPS}, (_, s) => <button key={s} type="button" role="gridcell" aria-pressed={Boolean(grid[`${s}:${b}`])}
          className={`f10-peal-cell${grid[`${s}:${b}`] ? ' is-on' : ''}${step === s ? ' is-now' : ''}`} onClick={() => toggle(s, b)}
          aria-label={tx({uk: `${noteName(m)}, удар ${s + 1}`, en: `${noteName(m)}, stroke ${s + 1}`})}/>)}
      </div>)}
    </div>
    <div className="f10-actions">
      <button type="button" className="f10-primary" onClick={play}>{tx(playing ? W.stop : {uk: 'Дзвонити', en: 'Ring'})}</button>
      {heard && cells.length >= 4 && <button type="button" className="f10-secondary" onClick={() => { stage.stop(); onDone({chime: cells}); }}>{tx({uk: 'Зберегти передзвін', en: 'Save the peal'})}</button>}
    </div>
    {cells.length < 4 && <Note tone="try">{tx({uk: 'Познач хоча б чотири удари.', en: 'Mark at least four strokes.'})}</Note>}
  </div>;
}
