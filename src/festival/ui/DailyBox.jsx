// «Святкова скринька дня» (V10): a five-minute daily performance in three acts on the piece of
// the day (a fund carol where the build has it, otherwise a winter tune written for the app).
//   I   «Звукова листівка дня»: the arrangement plays while the visitor moves it between three
//       acoustic spaces live, then recognises the melody among three.
//   II  «Складання святкового полотна»: a four-bar loop plays without stopping; the bass, the bells
//       and the melody are missing or wrong; the visitor auditions variants in the live mix on the
//       director's desk and weaves in the right ones until the full ensemble sounds.
//   III «Фінальний акорд побажання»: the visitor plays the closing notes of the piece on the keys
//       over the ensemble and lights the spark of the day (1 of 7 in the week's constellation).
import {useEffect, useMemo, useState} from 'react';
import {tx, W} from '../lang.js';
import {piece as pieceOf, phraseNotes, windowEvents, keysFor, drumFor, bellsFrom, bassFrom, ev, voiceName, OWN_IDS} from '../material.js';
import {SPACES} from '../stage-audio.js';
import {Note, PartDone, ListenButton, GoldKeys, useFlash, VoiceDesk, useStage, playOnce, seeded, Hint} from './kit.jsx';

const POOL = ['UA08', 'own-sleigh', 'UA07', 'own-lullaby', 'UA01', 'own-snowfall', 'own-carol'];
/** The piece of the day: the pool in a fixed order, fund carols only where the build has them. */
export function pieceOfDay(day, timelines = {}) {
  const ids = POOL.filter(id => OWN_IDS.includes(id) || timelines[id]);
  return pieceOf(ids[((day % ids.length) + ids.length) % ids.length], timelines);
}

export const ACTS = Object.freeze([
  {id: 'space', title: {uk: 'Акт I · Звукова листівка дня', en: 'Act I · The sound postcard of the day'}},
  {id: 'console', title: {uk: 'Акт II · Складання святкового полотна', en: 'Act II · Weaving the festive canvas'}},
  {id: 'cadence', title: {uk: 'Акт III · Фінальний акорд побажання', en: 'Act III · The final chord of a wish'}}
]);
const SPACE_INFO = [
  {id: 'square', icon: '❄', title: {uk: 'Снігова площа', en: 'Snowy square'}, text: {uk: 'Сухо й близько: звук тоне в снігу.', en: 'Dry and close: the sound sinks into the snow.'}},
  {id: 'church', icon: '🕯', title: {uk: 'Дерев’яна церква зі свічками', en: 'Wooden church with candles'}, text: {uk: 'Тепле дерево, звук тягнеться під склепінням.', en: 'Warm wood; the sound lingers under the vault.'}},
  {id: 'hall', icon: '🏛', title: {uk: 'Концертний зал', en: 'Concert hall'}, text: {uk: 'Простір і глибина: довгий світлий відгук.', en: 'Space and depth: a long, bright resonance.'}}
];

// ───────── Act I ─────────

function SpaceAct({stage, p, timelines, seed, role, onDone, onReached}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const tempo = p.bpm * role.tempo;
  const loopSeconds = p.length * 60 / tempo;
  const passes = Math.max(2, Math.ceil(34 / loopSeconds));
  const total = p.length * passes;
  const [phase, setPhase] = useState('ready');
  const [space, setSpace] = useState('square');
  const [visited, setVisited] = useState({square: true});
  const [beat, setBeat] = useState(-1);
  const [picked, setPicked] = useState(null);
  const options = useMemo(() => {
    const others = r.shuffle([...OWN_IDS, 'UA08', 'UA07', 'UA01'].filter(id => id !== p.id && (OWN_IDS.includes(id) || timelines[id]))).slice(0, 2).map(id => pieceOf(id, timelines));
    return r.shuffle([p, ...others.filter(o => o.id !== p.id)]).slice(0, 3);
  }, [p, r, timelines]);
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const id = setInterval(() => { const b = stage.beatNow(); setBeat(b); if (b >= total) { stage.stop(); setPhase('ask'); } }, 120);
    return () => clearInterval(id);
  }, [phase, stage, total]);
  async function start() {
    const tracks = p.voices.map(v => ({id: v.id, events: v.events, loop: p.length, until: total, gain: v.role === 'bells' ? 0.8 : 1}));
    tracks.push({id: 'drum', events: drumFor(p.bar, p.length, {vel: 0.35}), loop: p.length, until: total, from: p.length});
    await stage.start({tempo, tracks, keys: [], space});
    setPhase('playing');
  }
  function move(id) { setSpace(id); setVisited(v => ({...v, [id]: true})); stage.setSpace(id); }
  const incipit = q => phraseNotes(q, q.phrases[0]);
  const progress = phase === 'playing' ? Math.min(1, beat / total) : phase === 'ready' ? 0 : 1;
  return <div className="f10-round">
    {phase !== 'ask' && phase !== 'done' && <>
      <p className="f10-prompt">{tx({uk: 'Звучить листівка дня. Переноси музику з простору в простір і слухай, як змінюються тембр і глибина.', en: 'The postcard of the day is playing. Move the music from space to space and hear the timbre and depth change.'})}</p>
      <div className="f10-spaces" role="radiogroup" aria-label={tx({uk: 'Акустичний простір', en: 'Acoustic space'})}>
        {SPACE_INFO.map(s => <button key={s.id} type="button" role="radio" aria-checked={space === s.id} className={`f10-space is-${s.id}${space === s.id ? ' is-on' : ''}`} onClick={() => move(s.id)} disabled={phase !== 'playing'}>
          <span className="f10-space-icon" aria-hidden="true">{s.icon}</span>
          <strong>{tx(s.title)}</strong><small>{tx(s.text)}</small>
          <i className="f10-space-echo" aria-hidden="true" style={{'--t': `${SPACES[s.id].seconds}s`}}/>
        </button>)}
      </div>
      <div className="f10-progress" aria-hidden="true"><i style={{width: `${(progress * 100).toFixed(1)}%`}}/></div>
      {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx({uk: 'Відкрити листівку', en: 'Open the postcard'})}</button>}
      {phase === 'playing' && Object.keys(visited).length < 3 && <Note>{tx({uk: 'Спробуй усі три простори, поки грає музика.', en: 'Try all three spaces while the music plays.'})}</Note>}
    </>}
    {phase === 'ask' && <>
      <p className="f10-prompt">{tx({uk: 'Яка з трьох мелодій звучала в листівці?', en: 'Which of the three melodies was in the postcard?'})}</p>
      <div className="f10-cards">
        {options.map(o => <div key={o.id} className={`f10-card${picked ? (o.id === p.id ? ' is-right' : picked === o.id ? ' is-wrong' : '') : ''}`}>
          <strong>{tx(o.title)}</strong>
          <ListenButton label={W.listen} onClick={() => playOnce(stage, {tempo: o.bpm, tracks: [{id: 'inc', events: incipit(o)}], space})}/>
          <button type="button" className="f10-choice" disabled={Boolean(picked)} onClick={() => { setPicked(o.id); onReached(); }}>{tx({uk: 'Це вона', en: 'This is it'})}</button>
        </div>)}
      </div>
      {picked && <>
        <Note tone={picked === p.id ? 'good' : 'try'}>{tx(picked === p.id ? {uk: 'Так! Листівку прочитано.', en: 'Yes! The postcard is read.'} : {uk: 'Листівка звучала іншою мелодією — вона світиться золотом. Послухай її початок ще раз.', en: 'The postcard had another melody; it glows gold. Hear its beginning again.'})}</Note>
        <button type="button" className="f10-primary" onClick={() => onDone()}>{tx(W.next)}</button>
      </>}
    </>}
  </div>;
}

// ───────── Act II ─────────

/** Three variants per layer: the right one and two that do not fit the live mix. */
/** The four bars where the most voices sound (the Shchedryk basses enter late). */
export function fullWindow(p, bars = 4) {
  const length = Math.min(p.length, p.bar * bars);
  let best = 0, most = -1;
  for (let from = 0; from + length <= p.length + 1e-6; from += p.bar) {
    const n = p.voices.filter(v => v.events.some(e => e.beat >= from - 1e-6 && e.beat < from + length - 1e-6)).length;
    if (n > most) { most = n; best = from; }
  }
  return [best, best + length];
}
export function layerVariants(p, [from, to], r) {
  const length = to - from;
  const win = id => windowEvents(p, [from, to], [id]);
  const melodyId = p.voices.find(v => v.role === 'melody').id;
  const chords = p.chords?.filter(([b]) => b >= from - 1e-6 && b < to - 1e-6).map(([b, ...rest]) => [b - from, ...rest]) ?? null;
  const right = {
    bass: chords ? bassFrom(chords) : (p.voices.find(v => v.role === 'bass') ? win(p.voices.find(v => v.role === 'bass').id) : []),
    bells: chords ? bellsFrom(chords, {step: p.bar === 2 ? 1 : 1.5}) : bellsFrom([[0, length, p.tonic - 24 + 12, p.mode === 'major' ? 'M' : 'm']], {step: p.bar}),
    melody: win(melodyId)
  };
  const shift = (list, d) => list.map(e => ({...e, midi: e.midi + d}));
  const late = list => list.map(e => ({...e, beat: (e.beat + 1) % length}));
  const reverseBars = list => {
    const bars = Math.round(length / p.bar);
    return list.map(e => { const bar = Math.floor(e.beat / p.bar); return {...e, beat: (bars - 1 - bar) * p.bar + (e.beat - bar * p.bar)}; });
  };
  const retro = list => { const midis = list.map(e => e.midi).reverse(); return list.map((e, i) => ({...e, midi: midis[i]})); };
  const wrong = {
    bass: [shift(right.bass, 1), late(right.bass)],
    bells: [shift(right.bells, 6), reverseBars(right.bells)],
    melody: [shift(right.melody, -2), retro(right.melody)]
  };
  const WHY = {
    bass: [{uk: 'Цей бас іде на півтон вище — чуєш, як він треться з гармонією?', en: 'This bass runs a semitone higher: do you hear it rub against the harmony?'}, {uk: 'Цей бас запізнюється на долю — опора зсунулася.', en: 'This bass is a beat late: the support has slipped.'}],
    bells: [{uk: 'Ці дзвіночки звучать в іншій тональності.', en: 'These bells ring in another key.'}, {uk: 'Ці дзвіночки грають акорди не в тому порядку.', en: 'These bells play the chords in the wrong order.'}],
    melody: [{uk: 'Мелодія знайома, але зсунута нижче — вона не пасує до гармонії.', en: 'The melody is familiar but shifted lower: it does not fit the harmony.'}, {uk: 'Ці звуки з мелодії, але в зворотному порядку — це не наш твір.', en: 'These are the melody’s notes in reverse order: this is not our piece.'}]
  };
  return Object.fromEntries(['bass', 'bells', 'melody'].map(layer => {
    const list = r.shuffle([{id: 'right', events: right[layer], good: true}, {id: 'w0', events: wrong[layer][0], why: WHY[layer][0]}, {id: 'w1', events: wrong[layer][1], why: WHY[layer][1]}]);
    return [layer, list];
  }));
}

function ConsoleAct({stage, p, seed, role, onDone, onReached}) {
  const r = useMemo(() => seeded(seed + 5), [seed]);
  const span = useMemo(() => fullWindow(p), [p]);
  const length = span[1] - span[0];
  const variants = useMemo(() => layerVariants(p, span, r), [p, span, r]);
  const second = useMemo(() => p.voices.filter(v => ['second', 'inner', 'alto', 'tenor', 'motion'].includes(v.role)).map(v => ({id: v.id, events: windowEvents(p, span, [v.id])})), [p, span]);
  const [phase, setPhase] = useState('ready');
  const [active, setActive] = useState({bass: null, bells: null, melody: null});
  const [woven, setWoven] = useState({});
  const [message, setMessage] = useState(null);
  const tempo = p.bpm * role.tempo;
  const all = ['bass', 'bells', 'melody'].every(l => woven[l]);
  async function start() {
    // The loop starts with a soft inner voice and the drum; every layer starts wrong or silent.
    const first = Object.fromEntries(['bass', 'bells', 'melody'].map((l, i) => [l, i === 1 ? null : variants[l].findIndex(v => !v.good)]));
    setActive(first);
    const tracks = [{id: 'drum', events: drumFor(p.bar, length, {vel: 0.32}), loop: length},
      ...second.map(s => ({id: s.id, events: s.events, loop: length, gain: 0.7}))];
    ['bass', 'bells', 'melody'].forEach(l => { if (first[l] != null) tracks.push({id: l, events: variants[l][first[l]].events, loop: length}); });
    await stage.start({tempo, tracks, keys: [], space: 'church'});
    setPhase('playing');
  }
  function audition(layer, k) {
    if (phase !== 'playing' || woven[layer]) return;
    setActive(a => ({...a, [layer]: k}));
    setMessage(null);
    stage.add({id: layer, events: variants[layer][k].events, loop: length});
  }
  function weave(layer) {
    const k = active[layer];
    if (k == null) { setMessage({tone: 'try', text: {uk: 'Спершу обери варіант і послухай його в міксі.', en: 'First choose a variant and hear it in the mix.'}}); return; }
    const v = variants[layer][k];
    if (v.good) {
      setWoven(w => ({...w, [layer]: true}));
      setMessage({tone: 'good', text: {uk: `«${voiceName(layer)}» вплетено в полотно!`, en: `“${voiceName(layer)}” is woven into the canvas!`}});
    } else setMessage({tone: 'try', text: v.why});
  }
  useEffect(() => {
    if (!all || phase !== 'playing') return;
    // The full orchestra: the bells brighter, the drum fuller.
    stage.add({id: 'drum', events: drumFor(p.bar, length, {vel: 0.5}), loop: length});
    setPhase('full');
    onReached();
  }, [all]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stage.stop(), [stage]);
  const lanes = ['bass', 'bells', 'melody'].map(l => ({id: l, state: active[l] == null && !woven[l] ? 'wait' : 'on',
    status: woven[l] ? {uk: 'вплетено', en: 'woven'} : active[l] == null ? {uk: 'мовчить', en: 'silent'} : {uk: `варіант ${active[l] + 1}`, en: `option ${active[l] + 1}`}, mark: woven[l] ? 'woven' : ''}));
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Мелодія дня грає по колу, але полотно розплутане. На пульті перемикай варіанти кожного шару — вони звучать у живому міксі — і вплітай правильні.', en: 'The tune of the day loops, but the canvas is tangled. On the desk switch the variants of each layer, which sound in the live mix, and weave in the right ones.'})}</p>
    <VoiceDesk stage={stage} lanes={lanes} label={{uk: 'Режисерський пульт', en: 'Director’s desk'}}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx({uk: 'Увімкнути пульт', en: 'Switch on the desk'})}</button>}
    {phase !== 'ready' && <div className="f10-console">
      {['bass', 'bells', 'melody'].map(l => <div key={l} className={`f10-console-row${woven[l] ? ' is-woven' : ''}`}>
        <strong>{voiceName(l)}</strong>
        <div className="f10-console-vars" role="radiogroup" aria-label={voiceName(l)}>
          {variants[l].map((v, k) => <button key={v.id} type="button" role="radio" aria-checked={active[l] === k} className={`f10-var${active[l] === k ? ' is-on' : ''}`} disabled={Boolean(woven[l])} onClick={() => audition(l, k)}>
            {tx({uk: `Варіант ${k + 1}`, en: `Option ${k + 1}`})}
          </button>)}
        </div>
        <button type="button" className="f10-weave" disabled={Boolean(woven[l]) || phase !== 'playing'} onClick={() => weave(l)}>{tx(woven[l] ? {uk: '✓ Вплетено', en: '✓ Woven'} : {uk: 'Вплести', en: 'Weave in'})}</button>
      </div>)}
    </div>}
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {phase === 'full' && <>
      <Note tone="good">{tx({uk: 'Полотно складено — звучить повний ансамбль!', en: 'The canvas is complete: the full ensemble sounds!'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { stage.stop(); onDone(); }}>{tx(W.next)}</button>
    </>}
    {phase === 'playing' && <Hint text={{uk: 'Слухай, чи шар зливається з іншими: правильний бас тримає гармонію, правильна мелодія — та, що звучала в листівці.', en: 'Listen whether the layer blends with the others: the right bass holds the harmony, the right melody is the one from the postcard.'}}/>}
  </div>;
}

// ───────── Act III ─────────

function CadenceAct({stage, p, role, onDone, onReached}) {
  const w = p.phrases[p.phrases.length - 1];
  const notes = useMemo(() => phraseNotes(p, w), [p, w]);
  const count = Math.min(notes.length - 1, role.id === 'guest' ? 2 : 4);
  const target = notes.slice(-count);
  const cut = target[0].beat;
  const keys = useMemo(() => keysFor(p, {extra: 2}).slice(0, 11), [p]);
  const tempo = p.bpm * role.tempo;
  const melodyId = p.voices.find(v => v.role === 'melody').id;
  const others = p.voices.filter(v => v.id !== melodyId).map(v => v.id);
  const [phase, setPhase] = useState('ready');
  const [played, setPlayed] = useState([]);
  const [message, setMessage] = useState(null);
  const [misses, setMisses] = useState(0);
  const [lit, flash] = useFlash();
  useEffect(() => () => stage.stop(), [stage]);
  async function listen() {
    setPlayed([]); setMessage(null); setPhase('listening');
    const lead = windowEvents(p, [w[0], w[0] + cut], null);
    await playOnce(stage, {tempo, tracks: [{id: 'lead', events: lead}], keys, tail: 0.1});
    // The ensemble holds the harmony of the closing bar while the visitor plays.
    const hold = windowEvents(p, [w[0] + cut, w[1]], others).filter(e => !e.kind).map(e => ({...e, dur: Math.max(e.dur, 1.5), vel: e.vel * 0.7}));
    await stage.start({tempo, keys, tracks: [{id: 'hold', events: hold.length ? hold : [ev(0, 4, p.tonic - 12, 0.3)], loop: Math.max(2, w[1] - w[0] - cut)}]});
    setPhase('answer');
  }
  function press(m) {
    if (phase !== 'answer') return;
    stage.play(m, {dur: 1}); flash(m);
    const want = target[played.length].midi;
    if (m !== want) {
      setMisses(x => x + 1);
      setMessage({tone: 'try', text: m < want ? {uk: 'Потрібний звук вищий.', en: 'The note you need is higher.'} : {uk: 'Потрібний звук нижчий.', en: 'The note you need is lower.'}});
      return;
    }
    const next = [...played, m];
    setPlayed(next); setMessage(null);
    if (next.length === target.length) {
      setPhase('resolved');
      setTimeout(async () => {
        const final = windowEvents(p, [w[0] + cut - 0.001, w[1]], null);
        await playOnce(stage, {tempo, tracks: [{id: 'final', events: final.map(e => ({...e, vel: Math.min(0.85, e.vel * 1.1)}))}], keys, space: 'hall', tail: 1.6});
        onReached();
        onDone();
      }, 350);
    }
  }
  const hint = phase === 'answer' && misses >= 2 ? target[played.length]?.midi : null;
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: `Ансамбль заграє останню фразу й зупиниться перед розв’язанням. Догравай ${count} останні ноти — і музика прийде додому.`, en: `The ensemble plays the last phrase and stops before the resolution. Play the last ${count} notes and the music comes home.`})}</p>
    <div className="f10-echo-steps" aria-hidden="true">{target.map((n, i) => <i key={i} className={i < played.length ? 'is-sung' : ''}/>)}</div>
    {(phase === 'ready' || phase === 'answer') && <div className="f10-listen-row"><ListenButton label={phase === 'ready' ? {uk: 'Слухати ансамбль', en: 'Hear the ensemble'} : W.listenAgain} onClick={listen}/></div>}
    <GoldKeys keys={keys} onPlay={press} disabled={phase !== 'answer'} lit={lit} hint={hint}/>
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {phase === 'resolved' && <Note tone="good">{tx({uk: 'Розв’язання! Ансамбль підхоплює фінальний акорд.', en: 'Resolution! The ensemble takes up the final chord.'})}</Note>}
    {phase === 'answer' && <Hint text={{uk: 'Остання нота — опора твору, тоніка: на ній музика заспокоюється.', en: 'The last note is the support of the piece, the tonic: the music comes to rest on it.'}}/>}
  </div>;
}

/** The week's constellation: seven sparks, one per day of the box. */
export function Constellation({sparks}) {
  const pts = [[18, 60], [44, 34], [72, 46], [100, 20], [128, 40], [154, 28], [180, 56]];
  return <svg viewBox="0 0 200 80" className="f10-constellation" role="img" aria-label={tx({uk: `Сузір’я тижня: ${sparks.lit} із 7 іскор`, en: `The week’s constellation: ${sparks.lit} of 7 sparks`})}>
    <polyline points={pts.map(p => p.join(',')).join(' ')} className="f10-const-line"/>
    {sparks.days.map((d, i) => <g key={d.date} className={d.lit ? 'is-lit' : ''}><circle cx={pts[i][0]} cy={pts[i][1]} r={d.lit ? 5 : 3}/>{d.lit && <circle cx={pts[i][0]} cy={pts[i][1]} r={10} className="f10-const-glow"/>}</g>)}
  </svg>;
}

export default function DailyBox({audio, timelines, day, role, seed, today, onAct, onBack, sparks}) {
  const stage = useStage(audio);
  const p = useMemo(() => pieceOfDay(day, timelines), [day, timelines]);
  const firstOpen = ACTS.findIndex(a => !today.acts?.[a.id]);
  const [act, setAct] = useState(firstOpen < 0 ? 0 : firstOpen);
  const done = id => Boolean(today.acts?.[id]);
  // An act is recorded the moment its music is complete; «Далі» only moves on.
  const reached = () => onAct(ACTS[act].id, p.id);
  const finish = () => { reached(); setAct(act < ACTS.length - 1 ? act + 1 : ACTS.length); };
  const props = {stage, p, timelines, seed: seed + act * 11, role, onReached: reached};
  const missing = ACTS.filter(a => !today.acts?.[a.id]);
  return <section className="f10-concert f10-box" aria-labelledby="f10-box-title" data-no-translate>
    <header className="f10-concert-head">
      <button type="button" className="f10-back" onClick={onBack}>{tx(W.back)}</button>
      <span className="f10-eyebrow">{tx({uk: 'Щоденна святкова вистава · ~5 хвилин', en: 'Daily festive performance · ~5 minutes'})}</span>
      <h1 id="f10-box-title">{tx({uk: 'Святкова скринька дня', en: 'The festive box of the day'})}</h1>
      <p className="f10-lead">{tx({uk: 'Сьогодні звучить', en: 'Today’s music'})}: <strong>{tx(p.title)}</strong></p>
      {p.own && <p className="f10-own">{tx(W.ownTune)}</p>}
      {!p.own && p.arranged && <p className="f10-own">{tx(W.arrangement)}</p>}
    </header>
    <ol className="f10-programme" aria-label={tx({uk: 'Програма вистави', en: 'The programme'})}>
      {ACTS.map((a, i) => <li key={a.id}><button type="button" aria-current={i === act ? 'step' : undefined} className={done(a.id) ? 'is-done' : ''} onClick={() => setAct(i)}>
        <span aria-hidden="true">{done(a.id) ? '✓' : ['I', 'II', 'III'][i]}</span>{tx(a.title)}
      </button></li>)}
    </ol>
    <article className="f10-part" key={act}>
      {act === 0 && <SpaceAct {...props} onDone={finish}/>}
      {act === 1 && <ConsoleAct {...props} onDone={finish}/>}
      {act === 2 && <CadenceAct {...props} onDone={finish}/>}
      {act >= ACTS.length && <div className="f10-finale" role="status">
        {today.spark && <span className="f10-spark" aria-hidden="true">✦</span>}
        <h2>{tx(today.spark ? {uk: 'Іскру дня запалено!', en: 'The spark of the day is lit!'} : {uk: 'Іскра дня ще чекає', en: 'The spark of the day is still waiting'})}</h2>
        <Constellation sparks={sparks}/>
        <p>{today.spark
          ? tx({uk: 'Вона горить у сузір’ї тижня: {n} із 7.', en: 'It shines in the week’s constellation: {n} of 7.'}, {n: sparks.lit})
          : tx({uk: 'Щоб запалити іскру, зіграй ще: {list}.', en: 'To light the spark, also play: {list}.'}, {list: missing.map(a => tx(a.title)).join('; ')})}</p>
        <div className="f10-actions">
          {!today.spark && missing.length > 0 && <button type="button" className="f10-primary" onClick={() => setAct(ACTS.indexOf(missing[0]))}>{tx(missing[0].title)}</button>}
          <button type="button" className={today.spark ? 'f10-primary' : 'f10-secondary'} onClick={onBack}>{tx(W.back)}</button>
        </div>
      </div>}
    </article>
  </section>;
}
