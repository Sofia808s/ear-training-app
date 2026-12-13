// Playing parts of the festival concerts (V10): the visitor plays with the live ensemble on the
// wood-and-gold keys, taps the pulse, cues the choir, follows the tempo, rebuilds the mode and
// improvises. The ensemble keeps playing on one clock; mistakes are explained, never punished.
import {useEffect, useMemo, useRef, useState} from 'react';
import {tx, W, spellingFor} from '../lang.js';
import {piece as pieceOf, phraseNotes, windowEvents, tracksOf, keysFor, majorVersion, isColour, toMajor, drumFor, ev, voiceName, QUALITY, tonicEnding} from '../material.js';
import {tempoRamp} from '../stage-audio.js';
import {scoreTaps} from '../../core/tap-scoring.js';
import {Rounds, Note, Choice, ListenButton, PartDone, Hint, GoldKeys, useFlash, VoiceDesk, PulseLamps, Lanterns, useBeat, useWhen, playOnce, seeded, useSounding} from './kit.jsx';
import {phraseOf} from './parts-listen.jsx';
import {echoKeys} from './cadence-rules.js';

const choirIds = p => p.voices.filter(v => !['bells', 'drum'].includes(v.role)).map(v => v.id);
/** Voice ids named in a config that this piece really has («soprano» is the melody of a tune). */
function present(p, ids) {
  return (ids ?? []).map(id => (id === 'drum' ? 'drum' : p.voices.find(v => v.id === id || v.role === id || (id === 'soprano' && v.role === 'melody'))?.id)).filter(Boolean);
}
const drumTrack = p => ({id: 'drum', events: drumFor(p.bar, p.length), loop: p.length});
/** How many times a phrase repeats while the visitor is still choosing, before it closes on the tonic. */
const MAX_ROUNDS = 6;

// ───────── echo: the choir sings, the visitor answers ─────────

export function EchoPart({stage, piece: p, cfg, role, onDone}) {
  const rounds = useMemo(() => (cfg.phrases ?? [0, 1]).map((pi, k) => {
    const w = phraseOf(p, pi);
    const notes = phraseNotes(p, w);
    const length = cfg.lengths?.[role.id]?.[k] ?? (role.id === 'guest' ? 5 : 8);
    const target = notes.slice(0, Math.max(2, Math.min(length, notes.length)));
    const end = target.at(-1).beat + target.at(-1).dur;
    const ids = present(p, cfg.voices ?? ['melody']);
    const choir = windowEvents(p, [w[0], w[0] + end], ids);
    return {w, target, choir, end};
  }), [p, cfg, role]);
  const keys = useMemo(() => {
    const all = new Set([...keysFor(p), ...rounds.flatMap(r => r.target.map(n => n.midi))]);
    return echoKeys([...all], rounds.flatMap(r => r.target.map(n => n.midi)));
  }, [p, rounds]);
  const spelling = useMemo(() => spellingFor(p.tonic, p.mode), [p]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [played, setPlayed] = useState([]);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState(null);
  const [lit, flash] = useFlash();
  const [singing, setSinging] = useState(-1);
  const tempo = p.bpm * role.tempo;
  useEffect(() => () => stage.stop(), [stage]);
  useSounding(stage, e => { if (e.track === 'choir' && e.midi) setSinging(e.midi); });
  if (index >= rounds.length) return <PartDone text={{uk: 'Перегук відбувся: на кожну фразу хору прозвучала відповідь нота в ноту.', en: 'The call and answer is done: every phrase of the choir got an answer, note for note.'}} onNext={() => onDone()}/>;
  const r = rounds[index];
  const accompaniment = cfg.inTime ? tracksOf(p, {ids: present(p, ['bass', 'inner', 'second', 'alto', 'tenor']).filter(id => id !== 'melody')}) : [];
  async function listen() {
    setMessage(null); setPlayed([]); setMisses(0); setSinging(-1);
    setPhase('listening');
    const heard = await playOnce(stage, {tempo, tracks: [{id: 'choir', events: r.choir}], keys});
    setSinging(-1);
    if (!heard) return;
    // A breath after the choir, then the visitor's turn.
    await new Promise(resolve => setTimeout(resolve, 450));
    // The answer: keys sound on the same stage; in tempo, the accompaniment goes on under them.
    await stage.start({tempo, keys, tracks: accompaniment.map(t => ({...t, gain: 0.7, until: p.length * 2}))});
    setPhase('answer');
  }
  function press(m) {
    if (phase !== 'answer') return;
    stage.play(m, {dur: 0.9});
    flash(m);
    const i = played.length, want = r.target[i].midi;
    if (m === want) {
      const next = [...played, m];
      setPlayed(next); setMessage(null);
      if (next.length === r.target.length) {
        setPhase('sung');
        setTimeout(async () => {
          await playOnce(stage, {tempo, tracks: [{id: 'choir', events: r.choir}], keys});
          setPhase('done');
        }, 500);
      }
    } else {
      setMisses(x => x + 1);
      setMessage({tone: 'try', text: m < want ? {uk: 'Потрібний звук вищий. Попередні ноти лишаються — продовжуй з цього місця.', en: 'The note you need is higher. The notes before stay; go on from here.'} : {uk: 'Потрібний звук нижчий. Попередні ноти лишаються — продовжуй з цього місця.', en: 'The note you need is lower. The notes before stay; go on from here.'}});
    }
  }
  const nextNote = r.target[played.length]?.midi;
  const hint = phase === 'answer' && !cfg.hidden && (role.hintFirst ? (played.length === 0 || misses >= 2) : misses >= 2) ? nextNote : null;
  return <div className="f10-round">
    <Rounds current={index} total={rounds.length}/>
    <p className="f10-prompt">{tx(phase === 'answer' ? {uk: `Твоя відповідь: ${played.length} із ${r.target.length} нот`, en: `Your answer: ${played.length} of ${r.target.length} notes`} : {uk: `Фраза з ${r.target.length} нот. Послухай хор.`, en: `A phrase of ${r.target.length} notes. Listen to the choir.`})}</p>
    <div className="f10-echo-steps" aria-hidden="true">{r.target.map((n, i) => <i key={i} className={i < played.length ? 'is-sung' : ''}/>)}</div>
    {(phase === 'ready' || phase === 'answer') && <div className="f10-listen-row"><ListenButton label={phase === 'ready' ? {uk: 'Слухати хор', en: 'Hear the choir'} : W.listenAgain} onClick={listen}/></div>}
    {phase === 'listening' && <Note>{tx({uk: 'Хор співає…', en: 'The choir is singing…'})}</Note>}
    <GoldKeys keys={keys} onPlay={press} disabled={phase !== 'answer'} lit={phase === 'listening' && !cfg.hidden ? singing : lit} hint={hint} flats={spelling}/>
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {phase === 'sung' && <Note tone="good">{tx({uk: 'Так! Хор співає разом із тобою.', en: 'Yes! The choir sings along with you.'})}</Note>}
    {phase === 'done' && <button type="button" className="f10-primary" onClick={() => { setIndex(i => i + 1); setPhase('ready'); setPlayed([]); }}>{tx(W.next)}</button>}
    {phase === 'answer' && <Hint text={{uk: 'Почни з першого звука й слухай кожен крок: вгору чи вниз, близько чи далеко.', en: 'Start from the first note and listen to each move: up or down, near or far.'}}/>}
  </div>;
}

// ───────── pulse: tap the strong beats with the drum ─────────

/** Why the pulse earned no star: the hits, then what was extra or missing, in plain words. */
export function pulseCountText(result, total) {
  const hits = result?.matched?.length ?? 0, extras = result?.extras ?? 0, missed = result?.missed ?? Math.max(0, total - hits);
  const extraUk = n => (n === 1 ? 'був зайвий удар' : `було ${n} зайвих ударів`);
  const extraEn = n => (n === 1 ? 'there was an extra tap' : `there were ${n} extra taps`);
  const missUk = n => (n === 1 ? 'один такт без удару' : `${n} тактів без удару`);
  const missEn = n => (n === 1 ? 'one bar had no tap' : `${n} bars had no tap`);
  if (extras && !missed) return {uk: `Влучних ударів: ${hits} із ${total}, але ${extraUk(extras)} — зірку не зараховано. Бий лише на «раз» кожного такту.`, en: `Hits: ${hits} of ${total}, but ${extraEn(extras)}, so no star this time. Tap only on the “one” of each bar.`};
  if (missed && !extras) return {uk: `Влучних ударів: ${hits} із ${total}: ${missUk(missed)} — зірку не зараховано. Лічи «раз» на кожен такт.`, en: `Hits: ${hits} of ${total}: ${missEn(missed)}, so no star this time. Count “one” in every bar.`};
  return {uk: `Влучних ударів: ${hits} із ${total}; ${missUk(missed)} і ${extraUk(extras)} — зірку не зараховано. Лічи «раз» на кожен такт.`, en: `Hits: ${hits} of ${total}; ${missEn(missed)} and ${extraEn(extras)}, so no star this time. Count “one” in every bar.`};
}

export function PulsePart({stage, piece: p, cfg, role, onDone}) {
  const bars = cfg.bars ?? 8, bar = p.bar;
  const tempo = p.bpm * role.tempo;
  const targets = useMemo(() => Array.from({length: bars}, (_, i) => (i + 1) * bar), [bars, bar]);
  const end = (bars + 1) * bar;
  const [phase, setPhase] = useState('ready');
  const [result, setResult] = useState(null);
  const [hits, setHits] = useState(0);
  const [flashStar, setFlashStar] = useState(0);
  const [tries, setTries] = useState(0);
  const taps = useRef([]);
  const beat = useBeat(stage, phase === 'playing');
  useEffect(() => () => stage.stop(), [stage]);
  useWhen(stage, phase === 'playing' ? end + 0.3 : null, () => {
    // The ensemble closes on the tonic instead of breaking off.
    stage.finish(tonicEnding(p), {bar, bars: 0});
    const score = scoreTaps(taps.current, targets, bar);
    setResult(score); setPhase('result'); setTries(t => t + 1);
  });
  async function start() {
    taps.current = []; setHits(0); setResult(null);
    await stage.start({tempo, keys: [], tracks: [...tracksOf(p, {ids: choirIds(p), gains: {melody: 0.9}}).map(t => ({...t, from: bar})), {...drumTrack(p), from: 0}]});
    setPhase('playing');
  }
  function tap() {
    if (phase !== 'playing') return;
    const b = stage.beatNow();
    taps.current.push(b);
    const nearest = Math.round(b / bar) * bar;
    if (nearest >= bar && Math.abs(b - nearest) <= 0.2 * bar) { setHits(h => h + 1); setFlashStar(x => x + 1); }
  }
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); tap(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const pass = result && (result.verdict === 'pass' || result.verdict === 'pass-unsteady');
  const VERDICT = {
    none: {uk: 'Ударів не було. Торкайся великої кнопки на кожну першу долю.', en: 'There were no taps. Tap the big button on every first beat.'},
    count: pulseCountText(result, targets.length),
    slow: {uk: 'Удари відставали: тримайся бубона, він веде.', en: 'The taps dragged behind: hold on to the drum, it leads.'},
    fast: {uk: 'Удари поспішали: дочекайся важкої долі.', en: 'The taps rushed ahead: wait for the heavy beat.'},
    uneven: {uk: 'Проміжки між ударами різні: рахуй долі подумки.', en: 'The gaps between the taps were uneven: count the beats in your head.'}
  };
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: `Відбивай першу долю ${bars} тактів. Один такт бубон грає сам — це вступ.`, en: `Tap the first beat of ${bars} bars. The drum plays one bar alone first: that is the count-in.`})}</p>
    <PulseLamps beat={beat} bar={bar}/>
    <button type="button" className={`f10-pad${phase === 'playing' ? ' is-live' : ''}`} onPointerDown={e => { e.preventDefault(); tap(); }} disabled={phase !== 'playing'}
      aria-label={tx({uk: 'Удар на першу долю', en: 'Tap on the first beat'})}>
      <span className="f10-pad-star" key={flashStar} aria-hidden="true">✦</span>
      <span>{tx(phase === 'playing' ? {uk: `Удар · влучань ${hits}`, en: `Tap · hits ${hits}`} : {uk: 'Бубон', en: 'Drum'})}</span>
    </button>
    {phase !== 'playing' && <button type="button" className="f10-primary" onClick={start}>{tx(phase === 'ready' ? W.start : W.again)}</button>}
    {result && <Note tone={pass ? 'good' : 'try'}>{tx(pass ? {uk: `Рівно й точно: ${result.matched.length} із ${targets.length}. Зірка горить!`, en: `Even and exact: ${result.matched.length} of ${targets.length}. The star is shining!`} : VERDICT[result.verdict] ?? VERDICT.count)}</Note>}
    {result && (pass || tries >= 2) && <button type="button" className="f10-primary" onClick={() => onDone()}>{tx(W.next)}</button>}
  </div>;
}

// ───────── cue: bring in the parts on phrase starts ─────────

export function CuePart({stage, piece: p, cfg, role, onDone}) {
  const order = useMemo(() => {
    const list = present(p, cfg.order).filter(id => id !== p.voices.find(v => v.role === 'melody').id);
    return list.length ? list : present(p, ['bass', 'bells']);
  }, [p, cfg]);
  const melodyId = p.voices.find(v => v.role === 'melody').id;
  const span = p.bar * 2;
  const tempo = p.bpm * role.tempo;
  const [phase, setPhase] = useState('ready');
  const [entered, setEntered] = useState([]);
  const [message, setMessage] = useState(null);
  const [finale, setFinale] = useState(null);
  const beat = useBeat(stage, phase !== 'ready');
  useEffect(() => () => stage.stop(), [stage]);
  async function start() {
    setEntered([]); setMessage(null); setFinale(null);
    const tracks = [...tracksOf(p, {ids: [melodyId, ...order.filter(id => id !== 'drum')], gains: Object.fromEntries(order.map(id => [id, 0]))})];
    if (order.includes('drum')) tracks.push({...drumTrack(p), gain: 0});
    await stage.start({tempo, keys: [], tracks});
    setPhase('playing');
  }
  function cue(id) {
    // Once every voice is in (or the closing bars run), another tap on a lane changes nothing.
    if (phase !== 'playing' || finale || entered.includes(id) || entered.length >= order.length || !order.includes(id)) return;
    const next = order[entered.length];
    if (id !== next) { setMessage({tone: 'try', text: {uk: `Зачекай: спершу вступає «${voiceName(next)}».`, en: `Wait: “${voiceName(next)}” comes in first.`}}); return; }
    const b = stage.beatNow();
    const point = Math.round(b / span) * span;
    const off = b - point;
    if (point < span || Math.abs(off) > 0.4) {
      setMessage({tone: 'try', text: off < 0 && point >= span ? {uk: 'Трішки зарано — дочекайся великого ліхтаря на початку фрази.', en: 'A little early: wait for the big lantern at the start of the phrase.'} : {uk: 'Не в той момент — вступ дають на початку фрази, коли спалахує великий ліхтар.', en: 'Not the right moment: give the entry at the start of the phrase, when the big lantern flashes.'}});
      return;
    }
    const delay = Math.max(0, -off) * stage.secondsPerBeat() * 1000;
    setTimeout(() => stage.setGain(id, 1, 0.08), delay);
    const now = [...entered, id];
    setEntered(now);
    setMessage({tone: 'good', text: {uk: `Вступ! «${voiceName(id)}» у грі.`, en: `Entry! “${voiceName(id)}” is in.`}});
    if (now.length === order.length) {
      // Every voice is in: the entry countdown stops at once, the whole group plays two bars and
      // closes on the tonic, then the music stops.
      setFinale(true);
      stage.finish(tonicEnding(p), {bar: span, bars: 1}).then(ok => { if (ok) setPhase('done'); });
    }
  }
  const toEntry = phase === 'playing' && finale == null && beat >= 0 ? span - (beat % span) : null;
  const lanes = [{id: melodyId, state: 'on', status: {uk: 'співає', en: 'singing'}},
    ...order.map(id => ({id, state: entered.includes(id) ? 'on' : order[entered.length] === id ? 'next' : 'wait',
      status: entered.includes(id) ? {uk: 'у грі', en: 'in'} : order[entered.length] === id ? {uk: 'чекає знаку', en: 'waits for your sign'} : {uk: 'тиша', en: 'silent'},
      disabled: phase !== 'playing' || finale != null || entered.includes(id)}))];
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Давай вступ на початку фрази — тоді, коли спалахує великий ліхтар.', en: 'Give the entry at the start of a phrase, when the big lantern flashes.'})}</p>
    <PulseLamps beat={beat >= 0 && finale == null ? beat % span : -1} bar={span}/>
    {toEntry != null && <p className="f10-tocue" aria-hidden="true">{tx({uk: 'До початку фрази', en: 'To the next phrase'})}: {Math.ceil(toEntry - 0.01)}</p>}
    <VoiceDesk stage={stage} lanes={lanes} onLane={cue}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx(W.start)}</button>}
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {finale != null && phase !== 'done' && <Note tone="good">{tx({uk: 'Звучить увесь гурт — послухай, як музика завершується на тоніці.', en: 'The whole group sounds: hear the music come to rest on the tonic.'})}</Note>}
    {phase === 'done' && <button type="button" className="f10-primary" onClick={() => { stage.stop(); onDone(); }}>{tx(W.next)}</button>}
  </div>;
}

// ───────── entry: a new voice joins ─────────

export function EntryPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const base = useMemo(() => present(p, cfg.base ?? ['melody']), [p, cfg]);
  const enters = useMemo(() => {
    const list = present(p, cfg.enter ?? ['second']).filter(id => !base.includes(id));
    return (list.length ? list : choirIds(p).filter(id => !base.includes(id))).slice(0, 3);
  }, [p, cfg, base]);
  const tempo = p.bpm * role.tempo;
  const span = p.bar * 2;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [at, setAt] = useState(null);
  const [message, setMessage] = useState(null);
  const [picked, setPicked] = useState(null);
  useEffect(() => () => stage.stop(), [stage]);
  useWhen(stage, phase === 'waiting' && at != null ? at : null, () => stage.setGain(enters[index], 1, 0.05));
  useWhen(stage, phase === 'waiting' && at != null ? at + span * 2 : null, () => setMessage({tone: 'info', text: {uk: 'Новий голос уже звучить — прислухайся й торкнися кнопки.', en: 'The new voice is already sounding: listen and tap the button.'}}));
  if (index >= enters.length) return <PartDone text={{uk: 'Ти чуєш, коли до хору додається новий голос і де він звучить.', en: 'You hear when a new voice joins the choir and where it sounds.'}} onNext={() => onDone()}/>;
  const id = enters[index];
  const mean = list => list.reduce((s, e) => s + e.midi, 0) / Math.max(1, list.length);
  const melodyMean = mean(p.voices.find(v => v.role === 'melody').events);
  const voiceMean = mean(p.voices.find(v => v.id === id)?.events ?? []);
  const answer = voiceMean > melodyMean ? 'above' : 'below';
  async function start() {
    setMessage(null); setPicked(null);
    const entry = span * (1 + Math.floor(r.next() * 3));
    await stage.start({tempo, keys: [], tracks: tracksOf(p, {ids: [...base, id], gains: {[id]: 0}})});
    setAt(entry); setPhase('waiting');
  }
  function heard() {
    const b = stage.beatNow();
    if (b < at - 0.1) { setMessage({tone: 'try', text: {uk: 'Ще ні — поки співають ті самі голоси. Слухай далі.', en: 'Not yet: the same voices are still singing. Keep listening.'}}); return; }
    setPhase('ask'); setMessage({tone: 'good', text: {uk: 'Так, новий голос вступив!', en: 'Yes, a new voice came in!'}});
  }
  return <div className="f10-round">
    <Rounds current={index} total={enters.length}/>
    <p className="f10-prompt">{tx(phase === 'ask' ? {uk: 'Де звучить новий голос?', en: 'Where does the new voice sound?'} : {uk: 'Торкнися кнопки, щойно почуєш новий голос.', en: 'Tap the button as soon as you hear a new voice.'})}</p>
    <VoiceDesk stage={stage} lanes={[...base.map(b => ({id: b, state: 'on'})), {id: phase === 'ask' || picked ? id : 'hidden', title: phase === 'ask' || picked ? undefined : {uk: 'Новий голос?', en: 'A new voice?'}, state: phase === 'ask' ? 'on' : 'wait'}]}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx(W.start)}</button>}
    {phase === 'waiting' && <button type="button" className="f10-pad is-live" onClick={heard}>{tx({uk: 'Чую новий голос', en: 'I hear a new voice'})}</button>}
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {phase === 'ask' && <Choice options={[{id: 'above', label: {uk: 'Вище за мелодію', en: 'Above the melody'}}, {id: 'below', label: {uk: 'Нижче за мелодію', en: 'Below the melody'}}]}
      answer={answer} picked={picked} onPick={id => { setPicked(id); stage.finish(tonicEnding(p), {bar: span}); }}/>}
    {picked && <>
      <Note tone={picked === answer ? 'good' : 'try'}>{tx(answer === 'above' ? {uk: `«${voiceName(id)}» звучить над мелодією.`, en: `“${voiceName(id)}” sounds above the melody.`} : {uk: `«${voiceName(id)}» звучить під мелодією й підтримує її.`, en: `“${voiceName(id)}” sounds below the melody and supports it.`})}</Note>
      <button type="button" className="f10-primary" onClick={() => { stage.stop(); setIndex(i => i + 1); setPhase('ready'); setAt(null); }}>{tx(W.next)}</button>
    </>}
  </div>;
}

// ───────── silent: which voice fell silent ─────────

export function SilentPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const ids = useMemo(() => choirIds(p).slice(0, 4), [p]);
  const tempo = p.bpm * role.tempo;
  const wait = (cfg.fast ? 1 : 2) * p.bar;
  const total = 3;
  const [phase, setPhase] = useState('ready');
  const [round, setRound] = useState(0);
  const [silent, setSilent] = useState(null);
  const [at, setAt] = useState(null);
  const [message, setMessage] = useState(null);
  const last = useRef(null);
  useEffect(() => () => stage.stop(), [stage]);
  useWhen(stage, at, () => {
    const choices = ids.filter(id => id !== last.current);
    const id = r.pick(choices);
    last.current = id;
    stage.setGain(id, 0, 0.12);
    setSilent(id);
  });
  async function start() {
    setMessage(null); setRound(0);
    await stage.start({tempo, keys: [], tracks: tracksOf(p, {ids})});
    setPhase('playing');
    setAt(Math.ceil((stage.beatNow() + wait + p.bar) / p.bar) * p.bar);
  }
  function lane(id) {
    if (phase !== 'playing') return;
    if (!silent) { setMessage({tone: 'try', text: {uk: 'Поки звучать усі голоси.', en: 'All the voices are still sounding.'}}); return; }
    if (id !== silent) { setMessage({tone: 'try', text: {uk: `«${voiceName(id)}» ще звучить. Послухай, чия лінія зникла.`, en: `“${voiceName(id)}” is still sounding. Listen for the line that disappeared.`}}); return; }
    stage.setGain(id, 1, 0.2);
    setSilent(null);
    setMessage({tone: 'good', text: {uk: `Так, замовк «${voiceName(id)}». Свічка знову горить.`, en: `Yes, “${voiceName(id)}” fell silent. The candle burns again.`}});
    const n = round + 1;
    setRound(n);
    if (n >= total) { setPhase('done'); setAt(null); stage.finish(tonicEnding(p), {bar: p.bar * 2}); }
    else setAt(Math.ceil((stage.beatNow() + wait + p.bar) / p.bar) * p.bar);
  }
  const lanes = ids.map(id => ({id, state: 'on', status: {uk: 'звучить', en: 'sounding'}, disabled: phase !== 'playing'}));
  return <div className="f10-round">
    <Rounds current={round} total={total}/>
    <p className="f10-prompt">{tx({uk: 'Щойно один голос замовкне, торкнися його доріжки.', en: 'As soon as a voice falls silent, tap its track.'})}</p>
    <VoiceDesk stage={stage} lanes={lanes} onLane={lane}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx(W.start)}</button>}
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {phase === 'done' && <button type="button" className="f10-primary" onClick={() => { stage.stop(); onDone(); }}>{tx(W.next)}</button>}
  </div>;
}

// ───────── tempo: hear the acceleration or the final slowing ─────────

export function TempoPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const shape = cfg.shape ?? 'accel';
  const items = useMemo(() => r.shuffle([shape, shape, 'steady']).map(kind => {
    const bpm = p.bpm * role.tempo, bar = p.bar;
    if (kind === 'accel') {
      const start = bar * (3 + Math.floor(r.next() * 2));
      return {kind, change: start, length: start + bar * 5, map: [{beat: 0, bpm}, ...tempoRamp(bpm, bpm * 1.38, start, bar * 2)]};
    }
    if (kind === 'rit') {
      const length = bar * (6 + Math.floor(r.next() * 2)), start = length - bar * 2;
      return {kind, change: start, length, map: [{beat: 0, bpm}, ...tempoRamp(bpm, bpm * 0.58, start, bar * 2)]};
    }
    return {kind, change: null, length: bar * 7, map: [{beat: 0, bpm}]};
  }), [p, role, shape, r]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [answer, setAnswer] = useState(null);
  const [early, setEarly] = useState(null);
  const beat = useBeat(stage, phase === 'playing');
  useEffect(() => () => stage.stop(), [stage]);
  const it = items[index];
  useWhen(stage, phase === 'playing' && it ? it.length + tonicEnding(p).length + p.bar * 0.5 : null, () => {
    stage.stop();
    setPhase('ended');
    setAnswer(a => a ?? {id: 'none', good: it.kind === 'steady'});
  });
  if (index >= items.length) return <PartDone text={shape === 'accel' ? {uk: 'Ти чуєш, коли хода розганяється.', en: 'You hear when the procession speeds up.'} : {uk: 'Ти чуєш широке уповільнення перед зупинкою.', en: 'You hear the broad slowing before the stop.'}} onNext={() => onDone()}/>;
  async function start() {
    setAnswer(null);
    const tracks = tracksOf(p, {ids: choirIds(p)}).map(t => ({...t, loop: p.length}));
    tracks.push(drumTrack(p));
    await stage.start({tempo: it.map, keys: [], tracks: [...tracks.map(t => ({...t, until: it.length})), {id: 'ending', events: tonicEnding(p).events, from: it.length}]});
    setPhase('playing');
  }
  function press(id) {
    if (phase !== 'playing' || answer) return;
    const b = stage.beatNow();
    if (it.kind === 'steady') { setAnswer({id, good: false, early: false}); return; }
    if (b < it.change - 0.2) { setAnswer(null); setPhaseNote({uk: 'Ще рано — темп поки рівний. Слухай далі.', en: 'Too early: the tempo is still even. Keep listening.'}); return; }
    setAnswer({id, good: id === it.kind});
  }
  function setPhaseNote(text) { setEarly(text); setTimeout(() => setEarly(null), 2200); }
  const explain = it.kind === 'accel' ? {uk: 'Хода прискорилася: долі пішли частіше.', en: 'The procession sped up: the beats came closer together.'}
    : it.kind === 'rit' ? {uk: 'Музика широко сповільнилася перед зупинкою.', en: 'The music broadened and slowed before it stopped.'}
      : {uk: 'Темп увесь час був рівним.', en: 'The tempo was even all the way.'};
  return <div className="f10-round">
    <Rounds current={index} total={items.length}/>
    <p className="f10-prompt">{tx({uk: 'Слухай хід. Торкнися кнопки, щойно темп зміниться. Якщо він лишиться рівним — нічого не натискай.', en: 'Listen to the walk. Tap a button as soon as the tempo changes. If it stays even, press nothing.'})}</p>
    <PulseLamps beat={beat} bar={p.bar}/>
    <div className="f10-choices">
      <button type="button" className="f10-choice" disabled={phase !== 'playing' || Boolean(answer)} onClick={() => press('accel')}>{tx({uk: 'Прискорюється', en: 'Speeding up'})}</button>
      <button type="button" className="f10-choice" disabled={phase !== 'playing' || Boolean(answer)} onClick={() => press('rit')}>{tx({uk: 'Сповільнюється', en: 'Slowing down'})}</button>
    </div>
    {early && <Note tone="try">{tx(early)}</Note>}
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx(W.start)}</button>}
    {answer && phase !== 'playing' && <>
      <Note tone={answer.good ? 'good' : 'try'}>{tx(answer.good ? {uk: 'Точно!', en: 'Exactly!'} : {uk: 'Не зовсім.', en: 'Not quite.'})} {tx(explain)}</Note>
      <button type="button" className="f10-primary" onClick={() => { setIndex(i => i + 1); setPhase('ready'); setAnswer(null); }}>{tx(W.next)}</button>
    </>}
    {answer && phase === 'playing' && <Note tone="info">{tx({uk: 'Відповідь прийнято. Дослухай до кінця.', en: 'Answer taken. Listen to the end.'})}</Note>}
  </div>;
}

// ───────── modes for the solo and the mode search ─────────

/** Scale of a solo mode on a tonic: Ukrainian (Dorian ♯4) or harmonic minor. */
export function modeScale(mode, tonic) {
  const steps = mode === 'ukrainian' ? [0, 2, 3, 6, 7, 9, 10, 12] : [0, 2, 3, 5, 7, 8, 11, 12];
  return steps.map(s => tonic + s);
}
const NATURAL = [0, 2, 3, 5, 7, 8, 10, 12];
/** A loop that fits the mode: Ukrainian i – II7 – i, or harmonic i – iv – V7 – i. */
function modeLoop(mode, tonic, bar) {
  const t = tonic % 12, bass = 36 + ((t - 0 + 12) % 12) + (t < 4 ? 12 : 0);
  const prog = mode === 'ukrainian' ? [[0, 'm'], [0, 'm'], [2, '7'], [0, 'm']] : [[0, 'm'], [5, 'm'], [7, '7'], [0, 'm']];
  const out = [];
  prog.forEach(([deg, q], i) => {
    const b = i * bar * 2, root = bass + deg;
    out.push(ev(b, bar * 2 * 0.95, root, 0.46));
    QUALITY[q].forEach(x => out.push(ev(b + bar * 0.5, bar * 1.4, root + 12 + x, 0.28)));
    QUALITY[q].slice(0, 3).forEach((x, k) => out.push(ev(b + k * (bar * 2 / 3), bar * 0.9, root + 36 + x, 0.22)));
  });
  return {events: out, length: bar * 8};
}

export function ModeFindPart({stage, piece: p, cfg, role, onDone}) {
  const mode = cfg.mode ?? 'ukrainian';
  const tonic = mode === 'ukrainian' ? 62 : 60 + ((p.tonic % 12) + 12) % 12;
  const scale = modeScale(mode, tonic);
  const natural = NATURAL.map(s => tonic + s);
  const special = scale.filter(m => !natural.includes(m));
  const keys = [...new Set([...scale, ...natural])].sort((a, b) => a - b);
  const steps = [...special.map(m => ({kind: 'find', midi: m})), {kind: 'play'}];
  const [index, setIndex] = useState(0);
  const [played, setPlayed] = useState([]);
  const [message, setMessage] = useState(null);
  const [lit, flash] = useFlash();
  const [ready, setReady] = useState(false);
  const tempo = 100;
  useEffect(() => () => stage.stop(), [stage]);
  if (index >= steps.length) return <PartDone text={mode === 'ukrainian' ? {uk: 'Український лад звучить: піднятий четвертий ступінь дає йому особливу барву.', en: 'The Ukrainian mode sounds: the raised fourth degree gives it its special colour.'} : {uk: 'Гармонічний мінор: піднятий сьомий ступінь тягне до тоніки.', en: 'Harmonic minor: the raised seventh degree pulls towards the tonic.'}} onNext={() => onDone()}/>;
  const step = steps[index];
  const scaleEvents = list => list.map((m, i) => ev(i * 0.6, 0.55, m, 0.6));
  async function listen(list) {
    await playOnce(stage, {tempo, tracks: [{id: 'scale', events: scaleEvents(list)}], keys});
    await stage.start({tempo, keys, tracks: []});
    setReady(true);
  }
  function press(m) {
    if (!ready) return;
    stage.play(m, {dur: 0.8}); flash(m);
    if (step.kind === 'find') {
      if (m === step.midi) { setMessage({tone: 'good', text: {uk: 'Так! Ця нота й дає ладу особливу барву.', en: 'Yes! This note gives the mode its special colour.'}}); setTimeout(() => { setIndex(i => i + 1); setMessage(null); }, 1100); }
      else setMessage({tone: 'try', text: natural.includes(m) && scale.includes(m) ? {uk: 'Ця нота однакова в обох ладах. Шукай ту, що звучить лише в особливому.', en: 'This note is the same in both modes. Look for the one heard only in the special one.'} : {uk: 'Ця нота — зі звичайного мінору. Послухай обидва звукоряди ще раз.', en: 'This note belongs to the ordinary minor. Hear both scales again.'}});
      return;
    }
    const want = scale[played.length];
    if (m === want) {
      const next = [...played, m];
      setPlayed(next);
      if (next.length === scale.length) { setMessage({tone: 'good', text: {uk: 'Увесь лад зіграно!', en: 'The whole mode is played!'}}); setTimeout(() => { setIndex(i => i + 1); setMessage(null); setPlayed([]); }, 1100); }
    } else setMessage({tone: 'try', text: {uk: 'Не та сходинка. Лад іде від опори вгору без пропусків.', en: 'Not that step. The mode climbs from the support without gaps.'}});
  }
  return <div className="f10-round">
    <Rounds current={index} total={steps.length}/>
    <p className="f10-prompt">{tx(step.kind === 'find'
      ? (index === 0 ? {uk: 'Послухай звичайний мінор і особливий лад. Знайди на клавішах ноту, якою вони відрізняються.', en: 'Hear the ordinary minor and the special mode. Find on the keys the note that sets them apart.'} : {uk: 'Є ще одна нота, якою лади відрізняються. Знайди її.', en: 'There is one more note that sets the modes apart. Find it.'})
      : {uk: `Заграй увесь лад від опори вгору: ${played.length} із ${scale.length}.`, en: `Play the whole mode up from the support: ${played.length} of ${scale.length}.`})}</p>
    <div className="f10-listen-row">
      <ListenButton label={{uk: 'Звичайний мінор', en: 'Ordinary minor'}} onClick={() => listen(natural)}/>
      <ListenButton label={mode === 'ukrainian' ? {uk: 'Український лад', en: 'Ukrainian mode'} : {uk: 'Гармонічний мінор', en: 'Harmonic minor'}} onClick={() => listen(scale)}/>
    </div>
    <GoldKeys keys={keys} onPlay={press} disabled={!ready} lit={lit} marks={Object.fromEntries(played.map(m => [m, 'sung']))} flats={spellingFor(tonic)}/>
    {!ready && <Note>{tx({uk: 'Спершу послухай звукоряди — тоді клавіші оживуть.', en: 'Hear the scales first, then the keys come alive.'})}</Note>}
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
  </div>;
}

// ───────── solo: improvise in the mode with the ensemble ─────────

export function SoloPart({stage, piece: p, cfg, role, onDone}) {
  const mode = cfg.mode ?? 'ukrainian';
  const tonic = mode === 'ukrainian' ? 62 : 60 + ((p.tonic % 12) + 12) % 12;
  const keys = useMemo(() => { const s = modeScale(mode, tonic); return [...s, s[1] + 12, s[2] + 12]; }, [mode, tonic]);
  const bar = p.bar === 3 ? 3 : 2;
  const loop = useMemo(() => modeLoop(mode, tonic, bar), [mode, tonic, bar]);
  const cycles = 3, end = loop.length * cycles;
  const tempo = (p.bar === 3 ? 96 : 104) * role.tempo;
  const [phase, setPhase] = useState('ready');
  const [notes, setNotes] = useState([]);
  const [lit, flash] = useFlash();
  const beat = useBeat(stage, phase === 'playing');
  useEffect(() => () => stage.stop(), [stage]);
  useWhen(stage, phase === 'playing' ? end : null, async () => {
    // The final chord on the tonic closes the solo.
    const t = tonic;
    stage.add({id: 'final', from: end, events: [ev(0, 3, t - 24, 0.5), ...QUALITY.m.map(x => ev(0, 3, t - 12 + x, 0.36)), ev(0, 3, t + 12, 0.4)]});
    setTimeout(() => { stage.stop(); setPhase('done'); }, 2600);
  });
  async function start() {
    setNotes([]);
    await stage.start({tempo, keys, tracks: [{id: 'band', events: loop.events, loop: loop.length, until: end}, {id: 'drum', events: drumFor(bar, loop.length, {vel: 0.45}), loop: loop.length, until: end}]});
    setPhase('playing');
  }
  function press(m) {
    if (phase !== 'playing') return;
    const b = stage.play(m, {grid: 0.5, dur: 0.9});
    flash(m);
    if (b != null) setNotes(list => [...list, {beat: b, midi: m}]);
  }
  const progress = phase === 'playing' && beat >= 0 ? Math.min(1, beat / end) : phase === 'done' ? 1 : 0;
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Ансамбль грає три кола. Клавіші налаштовані на лад — грай що завгодно, фальші не буде.', en: 'The ensemble plays three rounds. The keys are tuned to the mode: play anything, nothing will be false.'})}</p>
    <div className="f10-progress" aria-hidden="true"><i style={{width: `${(progress * 100).toFixed(1)}%`}}/></div>
    <PulseLamps beat={beat} bar={bar}/>
    <GoldKeys keys={keys} onPlay={press} disabled={phase !== 'playing'} lit={lit} flats={spellingFor(tonic)}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx({uk: 'Вийти на соло', en: 'Step out for the solo'})}</button>}
    {phase === 'playing' && <Note>{tx({uk: `Твоїх нот: ${notes.length}`, en: `Your notes: ${notes.length}`})}</Note>}
    {phase === 'done' && <>
      <Note tone="good">{tx(notes.length ? {uk: `Соло з ${notes.length} нот прозвучало. Площа аплодує!`, en: `A solo of ${notes.length} notes rang out. The square applauds!`} : {uk: 'Ансамбль дограв. Спробуй ще раз і заграй своє соло.', en: 'The ensemble finished. Try again and play your solo.'})}</Note>
      {notes.length >= 4 ? <button type="button" className="f10-primary" onClick={() => onDone({solo: {at: new Date().toISOString(), bpm: tempo, notes, loop: {length: loop.length, events: loop.events}}})}>{tx(W.next)}</button>
        : <button type="button" className="f10-primary" onClick={start}>{tx(W.again)}</button>}
    </>}
  </div>;
}

// ───────── rebuild the mode: raise the colour notes until the melody fits ─────────

export function RebuildPart({stage, piece: p, cfg, role, onDone}) {
  const w = phraseOf(p, cfg.phrase ?? 0);
  const notes = useMemo(() => phraseNotes(p, w), [p, w]);
  const major = useMemo(() => majorVersion(p), [p]);
  const accomp = useMemo(() => windowEvents(major, w, choirIds(p).filter(id => id !== p.voices.find(v => v.role === 'melody').id)), [major, p, w]);
  const colour = notes.map(n => isColour(n.midi, p.tonic));
  const [raised, setRaised] = useState({});
  const [message, setMessage] = useState(null);
  const [phase, setPhase] = useState('ready');
  const tempo = p.bpm * role.tempo * 0.9;
  const length = w[1] - w[0];
  const melody = notes.map((n, i) => ({...n, midi: raised[i] ? toMajor(n.midi, p.tonic) : n.midi}));
  const done = colour.every((c, i) => !c || raised[i]);
  useEffect(() => () => stage.stop(), [stage]);
  useEffect(() => { if (phase === 'playing') stage.add({id: 'melody', events: melody, loop: length}); }, [raised]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once every colour note is raised, the major version plays on to the phrase end and closes on the tonic.
  useEffect(() => { if (done && phase === 'playing') { stage.finish(tonicEnding({...p, mode: 'major'}), {bar: length, bars: 0}); setPhase('closing'); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  // Not for ever: after six rounds the ensemble rests on the tonic and waits for «listen again».
  useWhen(stage, phase === 'playing' && !done ? length * MAX_ROUNDS : null, () => {
    setPhase('resting');
    stage.finish(tonicEnding({...p, mode: 'major'}), {bar: length, bars: 0});
  });
  async function start() {
    await stage.start({tempo, keys: [...notes.map(n => n.midi), ...notes.map(n => toMajor(n.midi, p.tonic))], tracks: [{id: 'accomp', events: accomp, loop: length, gain: 0.8}, {id: 'melody', events: melody, loop: length}]});
    setPhase('playing');
  }
  function pick(i) {
    if (phase !== 'playing' || raised[i]) return;
    if (!colour[i]) { setMessage({tone: 'try', text: {uk: 'Ця нота спільна для обох ладів — її не треба змінювати.', en: 'This note is shared by both modes: it needs no change.'}}); return; }
    setRaised(r => ({...r, [i]: true}));
    setMessage({tone: 'good', text: {uk: 'Нота піднялася на півтон — послухай, як вона злилася з супроводом.', en: 'The note rose by a semitone: hear how it blends with the accompaniment.'}});
  }
  const marks = Object.fromEntries(notes.map((_, i) => [i, raised[i] ? 'right' : '']));
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Супровід грає мажор. Торкайся ліхтариків нот, що звучать фальшиво, і піднімай їх.', en: 'The accompaniment plays in major. Tap the lanterns of the notes that clash and raise them.'})}</p>
    <Lanterns notes={melody} heights marks={marks} onPick={phase === 'playing' && !done ? pick : null}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx(W.start)}</button>}
    {phase === 'resting' && <>
      <Note>{tx({uk: 'Ансамбль зупинився на тоніці. Послухай ще раз і підніми ноти, що лишилися.', en: 'The ensemble came to rest on the tonic. Listen again and raise the notes that are left.'})}</Note>
      <ListenButton label={W.listenAgain} onClick={start}/>
    </>}
    {message && !done && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {done && <>
      <Note tone="good">{tx({uk: 'Лад перебудовано: мелодія й супровід звучать в одному світлому мажорі.', en: 'The mode is rebuilt: melody and accompaniment sound in one bright major.'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { stage.stop(); onDone(); }}>{tx(W.next)}</button>
    </>}
    {phase === 'playing' && !done && <Hint text={{uk: 'Фальшиво звучать третій, шостий і сьомий ступені від опори.', en: 'The third, sixth and seventh degrees above the support are the ones that clash.'}}/>}
  </div>;
}

// ───────── accompaniment: switch on the one that fits ─────────

export function AccompPart({stage, piece: base, cfg, role, seed, timelines, onDone}) {
  const p = useMemo(() => (cfg.usePiece ? pieceOf(cfg.usePiece, timelines) : base), [base, cfg, timelines]);
  const r = useMemo(() => seeded(seed), [seed]);
  const minor = p.mode === 'minor' ? p : p;
  const major = useMemo(() => majorVersion(minor), [minor]);
  const melodyId = p.voices.find(v => v.role === 'melody').id;
  const others = choirIds(p).filter(id => id !== melodyId);
  const items = useMemo(() => (cfg.phrases ?? [0, 1, 0]).map(i => ({w: phraseOf(minor, i), kind: r.pick(['minor', 'major'])})), [minor, cfg, r]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [heardOnce, setHeardOnce] = useState(false);
  const tempo = p.bpm * role.tempo;
  useEffect(() => () => stage.stop(), [stage]);
  // Listening only: the answer opens once the phrase has sounded through one time.
  const firstLen = items[index] ? items[index].w[1] - items[index].w[0] : 0;
  useWhen(stage, cfg.listenOnly && playing && !heardOnce ? firstLen : null, () => setHeardOnce(true));
  // Choosing live: the melody waits six rounds at most, then closes on its tonic and stops.
  useWhen(stage, !cfg.listenOnly && playing && !picked ? firstLen * MAX_ROUNDS : null, () => {
    const kind = items[index].kind;
    stage.finish(tonicEnding({...p, mode: kind}), {bar: firstLen, bars: 0}).then(ok => { if (ok) setPlaying(false); });
  });
  if (index >= items.length) return <PartDone text={{uk: 'Мелодія й супровід звучать в одному ладі — ти чуєш, коли вони пасують.', en: 'Melody and accompaniment sound in one mode: you hear when they fit.'}} onNext={() => onDone()}/>;
  const it = items[index];
  const len = it.w[1] - it.w[0];
  const melodyOf = kind => windowEvents(kind === 'major' ? major : minor, it.w, [melodyId]);
  const accOf = kind => windowEvents(kind === 'major' ? major : minor, it.w, others.length ? others : null).filter(e => !e.kind);
  async function start() {
    setPicked(null); setHeardOnce(false);
    const tracks = [{id: 'melody', events: melodyOf(it.kind), loop: len}];
    if (cfg.listenOnly) {
      // Listening only: the phrase sounds three times and closes on the tonic of its mode.
      tracks[0].until = len * 3;
      tracks.push({id: 'acc', events: accOf(it.kind), loop: len, until: len * 3});
      tracks.push({id: 'ending', events: tonicEnding({...p, mode: it.kind}).events, from: len * 3});
    }
    await stage.start({tempo, keys: [], tracks});
    setPlaying(true);
  }
  function choose(kind) {
    if (picked) return;
    setPicked(kind);
    if (!cfg.listenOnly) stage.add({id: 'acc', events: accOf(kind), loop: len, gain: 0.85});
    // Right: the phrase closes on its tonic. Wrong: the rub is heard for one more phrase, then it
    // closes too; «the right accompaniment» plays the phrase again as it should sound.
    if (!cfg.listenOnly) stage.finish(tonicEnding({...p, mode: it.kind}), {bar: len, bars: kind === it.kind ? 0 : 1});
  }
  /** The phrase twice with the accompaniment that fits, then the close on its tonic. */
  function playRight() {
    stage.start({tempo, keys: [], tracks: [{id: 'melody', events: melodyOf(it.kind), loop: len, until: len * 2},
      {id: 'acc', events: accOf(it.kind), loop: len, until: len * 2, gain: 0.85},
      {id: 'ending', events: tonicEnding({...p, mode: it.kind}).events, from: len * 2}]});
  }
  const good = picked === it.kind;
  return <div className="f10-round">
    <Rounds current={index} total={items.length}/>
    <p className="f10-prompt">{tx(cfg.listenOnly ? {uk: 'У якому ладі грає піаніст?', en: 'In which mode does the pianist play?'} : {uk: 'Мелодія співає. Увімкни супровід, що їй пасує.', en: 'The melody sings. Switch on the accompaniment that fits it.'})}</p>
    {!playing && <button type="button" className="f10-primary" onClick={start}>{tx(W.listen)}</button>}
    {playing && <Choice options={[{id: 'minor', label: cfg.listenOnly ? {uk: 'Мінор', en: 'Minor'} : {uk: 'Мінорний супровід', en: 'Minor accompaniment'}, icon: '☾'}, {id: 'major', label: cfg.listenOnly ? {uk: 'Мажор', en: 'Major'} : {uk: 'Мажорний супровід', en: 'Major accompaniment'}, icon: '☀'}]}
      answer={it.kind} picked={picked} onPick={choose} disabled={cfg.listenOnly && !heardOnce && !picked}/>}
    {playing && cfg.listenOnly && !heardOnce && !picked && <p className="f10-wait">{tx({uk: 'Дослухай фразу до кінця — потім обирай.', en: 'Hear the phrase to its end, then choose.'})}</p>}
    {picked && <>
      <Note tone={good ? 'good' : 'try'}>{tx(good ? {uk: 'Пасує! Мелодія й гармонія в одному ладі.', en: 'It fits! Melody and harmony share one mode.'} : {uk: 'Чуєш тертя? Мелодія в іншому ладі. Послухай, як звучав би правильний супровід.', en: 'Do you hear the rub? The melody is in the other mode. Hear how the right accompaniment would sound.'})}</Note>
      {!good && !cfg.listenOnly && <ListenButton label={{uk: 'Правильний супровід', en: 'The right accompaniment'}} onClick={playRight}/>}
      <button type="button" className="f10-primary" onClick={() => { stage.stop(); setPlaying(false); setHeardOnce(false); setIndex(i => i + 1); setPicked(null); }}>{tx(W.next)}</button>
    </>}
  </div>;
}
