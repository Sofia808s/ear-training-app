// «Святкова скринька дня» (V10): a five-minute daily performance in three acts on the piece of
// the day (a fund carol where the build has it, otherwise a winter tune written for the app).
//   I   «Звукова листівка дня»: the arrangement plays while the visitor moves it between three
//       acoustic spaces live and ends on the tonic; then two fragments sound in hidden spaces and
//       the visitor names the space by ear.
//   II  «Складання святкового полотна»: a four-bar loop plays without stopping and the canvas is
//       built in three steps: first the bass, then the bells, then the melody. Each step shows the
//       three variants of one layer only; a tap puts a variant into the live mix, one button weaves it.
//   III «Фінальний акорд побажання»: the visitor plays the closing notes of the piece on the keys
//       over the ensemble and lights the spark of the day (1 of 7 in the week's constellation).
//       Guest: a calmer tempo, three notes, the first key glows gold. Soloist: five notes, by ear.
// After every act a short success line and one large button lead to the next unfinished act.
import {useEffect, useMemo, useState} from 'react';
import {tx, fill, W, spellingFor} from '../lang.js';
import {phraseNotes, windowEvents, drumFor, bellsFrom, bassFrom, ev, voiceName, tonicEnding} from '../material.js';
import {SPACES} from '../stage-audio.js';
import {cadenceKeys, cadenceCount} from './cadence-rules.js';
import {Note, Rounds, ListenButton, GoldKeys, useFlash, VoiceDesk, useStage, playOnce, seeded, Hint} from './kit.jsx';

export {pieceOfDay, daySeed} from '../box-day.js';
import {pieceOfDay, daySeed} from '../box-day.js';

/** The calendar date of a festival day, for the header: «12 грудня» / «12 December». */
export function dateOfDay(day) {
  const date = new Date(Date.UTC(2026, 11, 11 + day));
  return tx({
    uk: `${date.getUTCDate()} ${date.getUTCMonth() === 11 ? 'грудня' : 'січня'}`,
    en: `${date.getUTCDate()} ${date.getUTCMonth() === 11 ? 'December' : 'January'}`
  });
}

export const ACTS = Object.freeze([
  {id: 'space', title: {uk: 'Акт I · Звукова листівка дня', en: 'Act I · The sound postcard of the day'}},
  {id: 'console', title: {uk: 'Акт II · Складання святкового полотна', en: 'Act II · Weaving the festive canvas'}},
  {id: 'cadence', title: {uk: 'Акт III · Фінальний акорд побажання', en: 'Act III · The final chord of a wish'}}
]);
const NEXT_LABEL = [null,
  {uk: 'Далі до Акту II · Складання святкового полотна', en: 'On to Act II · Weaving the festive canvas'},
  {uk: 'Далі до Акту III · Фінальний акорд побажання', en: 'On to Act III · The final chord of a wish'},
  {uk: 'Запалити іскру дня', en: 'Light the spark of the day'}];
const DONE_LINE = [
  {uk: '✓ Акт I завершено: листівку дня почуто.', en: '✓ Act I complete: the postcard of the day is heard.'},
  {uk: '✓ Акт II завершено: святкове полотно складено.', en: '✓ Act II complete: the festive canvas is woven.'},
  {uk: '✓ Акт III завершено.', en: '✓ Act III complete.'}];
const SPACE_INFO = [
  {id: 'square', icon: '❄', title: {uk: 'Снігова площа', en: 'Snowy square'}, text: {uk: 'Сухо й близько: звук тоне в снігу.', en: 'Dry and close: the sound sinks into the snow.'}},
  {id: 'church', icon: '🕯', title: {uk: 'Дерев’яна церква зі свічками', en: 'Wooden church with candles'}, text: {uk: 'Тепле дерево, звук тягнеться під склепінням.', en: 'Warm wood; the sound lingers under the vault.'}},
  {id: 'hall', icon: '🏛', title: {uk: 'Концертний зал', en: 'Concert hall'}, text: {uk: 'Простір і глибина: довгий світлий відгук.', en: 'Space and depth: a long, bright resonance.'}}
];

// ───────── Act I ─────────

const SPACE_WHY = {
  square: {uk: 'Снігова площа: сухо й близько — кожен звук обривається одразу, луни майже немає.', en: 'The snowy square: dry and close; every note stops at once, there is almost no echo.'},
  church: {uk: 'Дерев’яна церква: тепло й м’яко — високі звуки приглушені, за акордами тягнеться середнє оксамитове відлуння.', en: 'The wooden church: warm and soft; the high notes are muted and a medium, velvet echo follows the chords.'},
  hall: {uk: 'Концертний зал: глибоко й урочисто — звук далі, а після кожного акорду тягнеться довгий світлий шлейф.', en: 'The concert hall: deep and festive; the sound is further away and a long, bright trail follows every chord.'}
};

function SpaceAct({stage, p, seed, role, onDone, onReached, nextLabel, doneLine}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const tempo = p.bpm * role.tempo;
  // The postcard: the arrangement twice (a short tune three times), then a close on the tonic.
  const passes = p.length * 60 / tempo < 14 ? 3 : 2;
  const total = p.length * passes;
  // The task after it: two short fragments, each in a hidden space, never the same one twice.
  const hidden = useMemo(() => r.shuffle(['square', 'church', 'hall']).slice(0, 2), [r]);
  const fragment = useMemo(() => windowEvents(p, p.phrases[0], null).filter(e => !e.kind), [p]);
  const [phase, setPhase] = useState('ready');
  const [space, setSpace] = useState('square');
  const [visited, setVisited] = useState({square: true});
  const [beat, setBeat] = useState(-1);
  const [round, setRound] = useState(0);
  const [heard, setHeard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    const id = setInterval(() => setBeat(stage.beatNow()), 120);
    return () => clearInterval(id);
  }, [phase, stage]);
  useEffect(() => () => stage.stop(), [stage]);
  async function start() {
    const tracks = p.voices.map(v => ({id: v.id, events: v.events, loop: p.length, until: total, gain: v.role === 'bells' ? 0.8 : 1}));
    tracks.push({id: 'drum', events: drumFor(p.bar, p.length, {vel: 0.35}), loop: p.length, until: total, from: p.length});
    tracks.push({id: 'ending', events: tonicEnding(p).events, from: total});
    await stage.start({tempo, tracks, keys: [], space});
    setPhase('playing');
    // The music ends on the tonic and rings out in the space that is on at that moment.
    const end = total + tonicEnding(p).length;
    const id = setInterval(() => {
      if (!stage.running) { clearInterval(id); return; }
      if (stage.beatNow() >= end) { clearInterval(id); setTimeout(() => { stage.stop(); setPhase('task'); }, Math.max(1400, (SPACES[stage.space]?.seconds ?? 1) * 900)); }
    }, 60);
  }
  function move(id) {
    if (phase !== 'playing') return;
    setSpace(id); setVisited(v => ({...v, [id]: true})); stage.setSpace(id);
  }
  async function listenFragment() {
    setBusy(true);
    const ok = await playOnce(stage, {tempo, tracks: [{id: 'fragment', events: fragment}], space: hidden[round], tail: 4 * tempo / 60});
    setBusy(false);
    if (ok) setHeard(true);
  }
  function answer(id) {
    if (picked || !heard || busy) return;
    setPicked(id);
    if (id === hidden[round]) setScore(s => s + 1);
    if (round === hidden.length - 1) onReached();
  }
  function nextRound() { setRound(x => x + 1); setPicked(null); setHeard(false); }
  const progress = phase === 'playing' ? Math.min(1, Math.max(0, beat) / (total + tonicEnding(p).length)) : phase === 'ready' ? 0 : 1;
  const cards = (onPick, state) => <div className="f10-spaces" role={onPick ? 'group' : 'radiogroup'} aria-label={tx({uk: 'Акустичний простір', en: 'Acoustic space'})}>
    {SPACE_INFO.map(s => <button key={s.id} type="button" {...(onPick ? {} : {role: 'radio', 'aria-checked': space === s.id})}
      className={`f10-space is-${s.id}${state(s.id)}`} onClick={() => (onPick ? onPick(s.id) : move(s.id))}
      disabled={onPick ? Boolean(picked) || !heard || busy : phase !== 'playing'}>
      <span className="f10-space-icon" aria-hidden="true">{s.icon}</span>
      <strong>{tx(s.title)}</strong><small>{tx(s.text)}</small>
      <i className="f10-space-echo" aria-hidden="true" style={{'--t': `${SPACES[s.id].seconds}s`}}/>
    </button>)}
  </div>;
  if (phase === 'ready' || phase === 'playing') return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Звучить листівка дня. Переноси музику з простору в простір і слухай, як змінюються тембр і глибина. Музика завершиться на тоніці.', en: 'The postcard of the day is playing. Move the music from space to space and hear the timbre and depth change. The music ends on the tonic.'})}</p>
    {cards(null, id => (space === id ? ' is-on' : ''))}
    <div className="f10-progress" aria-hidden="true"><i style={{width: `${(progress * 100).toFixed(1)}%`}}/></div>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx({uk: 'Відкрити листівку', en: 'Open the postcard'})}</button>}
    {phase === 'playing' && Object.keys(visited).length < 3 && <Note>{tx({uk: 'Спробуй усі три простори, поки грає музика.', en: 'Try all three spaces while the music plays.'})}</Note>}
    {phase === 'playing' && Object.keys(visited).length === 3 && <Note tone="good">{tx({uk: 'Усі три простори почуто. Дослухай фінал — далі завдання.', en: 'All three spaces heard. Listen to the end; the task comes next.'})}</Note>}
  </div>;
  if (round >= hidden.length) return null;
  const right = hidden[round];
  const last = round === hidden.length - 1;
  return <div className="f10-round">
    <Rounds current={round} total={hidden.length}/>
    <p className="f10-prompt">{tx({uk: 'Тепер на слух: у якому просторі звучить цей фрагмент?', en: 'Now by ear: in which space does this fragment sound?'})}</p>
    <div className="f10-listen-row"><ListenButton busy={busy} label={heard ? W.listenAgain : {uk: 'Послухати фрагмент', en: 'Hear the fragment'}} onClick={listenFragment}/></div>
    {cards(answer, id => (picked ? (id === right ? ' is-right' : id === picked ? ' is-wrong' : '') : ''))}
    {!heard && !picked && <p className="f10-wait">{tx({uk: 'Спершу дослухай фрагмент до кінця — разом із відлунням.', en: 'First hear the fragment to the end, echo included.'})}</p>}
    {picked && <>
      <Note tone={picked === right ? 'good' : 'try'}>{tx(picked === right ? {uk: 'Так!', en: 'Yes!'} : {uk: 'Це був інший простір.', en: 'It was another space.'})} {tx(SPACE_WHY[right])}</Note>
      {last && <p className="f10-act-done" role="status">{tx(doneLine)}</p>}
      {last
        ? <button type="button" className="f10-primary f10-next-act" onClick={() => onDone()}>{tx(nextLabel)}</button>
        : <button type="button" className="f10-primary" onClick={nextRound}>{tx(W.next)}</button>}
      {last && <p className="f10-role-line">{tx({uk: 'Простори впізнано: {n} із {t}.', en: 'Spaces recognised: {n} of {t}.'}, {n: score, t: hidden.length})}</p>}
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
    bells: [{uk: 'Ці дзвіночки звучать в іншій тональності: чуєш, як вони сперечаються з басом?', en: 'These bells ring in another key: do you hear them argue with the bass?'}, {uk: 'Ці дзвіночки міняють акорд не там, де бас: гармонія розходиться.', en: 'These bells change chord where the bass does not: the harmony splits apart.'}],
    melody: [{uk: 'Мелодія знайома, але зсунута нижче — вона не пасує до гармонії.', en: 'The melody is familiar but shifted lower: it does not fit the harmony.'}, {uk: 'Звуки схожі, але лінія рухається інакше, ніж у листівці. Пригадай її початок.', en: 'The notes are similar, but the line moves differently from the postcard. Recall how it began.'}]
  };
  return Object.fromEntries(['bass', 'bells', 'melody'].map(layer => {
    const list = r.shuffle([{id: 'right', events: right[layer], good: true}, {id: 'w0', events: wrong[layer][0], why: WHY[layer][0]}, {id: 'w1', events: wrong[layer][1], why: WHY[layer][1]}]);
    return [layer, list];
  }));
}

const STEPS = Object.freeze([
  {layer: 'bass',
    title: {uk: 'Крок 1 з 3 · Басова опора', en: 'Step 1 of 3 · The bass support'},
    tip: {uk: 'Торкнись кожного варіанта: він одразу зазвучить у міксі. Правильний бас звучить в одній гармонії з музикою і стоїть на сильних долях.', en: 'Touch each option: it sounds in the mix at once. The right bass agrees with the harmony and sits on the strong beats.'}},
  {layer: 'bells',
    title: {uk: 'Крок 2 з 3 · Передзвін дзвіночків', en: 'Step 2 of 3 · The chiming bells'},
    tip: {uk: 'Бас уже на місці. Обери дзвіночки, які звучать в одній гармонії з басом.', en: 'The bass is in place. Choose the bells that ring in one harmony with the bass.'}},
  {layer: 'melody',
    title: {uk: 'Крок 3 з 3 · Головна мелодія', en: 'Step 3 of 3 · The main melody'},
    tip: {uk: 'Залишилася мелодія. Правильна — та сама, що звучала в листівці дня.', en: 'Only the melody is left. The right one is the tune from the postcard of the day.'}}
]);
const LANE_STATUS = {
  woven: {uk: 'вплетено', en: 'woven'},
  choose: {uk: 'обери варіант', en: 'choose an option'},
  mix: {uk: 'варіант {n} у міксі', en: 'option {n} in the mix'},
  wait: {uk: 'чекає на крок {n}', en: 'waits for step {n}'}
};

function ConsoleAct({stage, p, seed, role, onDone, onReached, nextLabel, doneLine}) {
  const r = useMemo(() => seeded(seed + 5), [seed]);
  const span = useMemo(() => fullWindow(p), [p]);
  const length = span[1] - span[0];
  const variants = useMemo(() => layerVariants(p, span, r), [p, span, r]);
  const second = useMemo(() => p.voices.filter(v => ['second', 'inner', 'alto', 'tenor', 'motion'].includes(v.role)).map(v => ({id: v.id, events: windowEvents(p, span, [v.id])})), [p, span]);
  const [phase, setPhase] = useState('ready');
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(null);
  const [heard, setHeard] = useState({});
  const [message, setMessage] = useState(null);
  const tempo = p.bpm * role.tempo;
  const current = STEPS[step];
  async function start() {
    // The loop starts with a soft inner voice (or a held tonic) and the drum; the layers come step by step.
    const tracks = [{id: 'drum', events: drumFor(p.bar, length, {vel: 0.32}), loop: length},
      ...second.map(v => ({id: v.id, events: v.events, loop: length, gain: 0.7}))];
    if (!second.length) tracks.push({id: 'pad', events: [ev(0, length, p.tonic - 12, 0.22)], loop: length});
    await stage.start({tempo, tracks, keys: [], space: 'church'});
    setPhase('playing');
  }
  function audition(k) {
    if (phase !== 'playing') return;
    setActive(k);
    setHeard(h => ({...h, [k]: true}));
    setMessage(null);
    stage.add({id: current.layer, events: variants[current.layer][k].events, loop: length});
  }
  function weave() {
    if (active == null) return;
    const v = variants[current.layer][active];
    if (!v.good) { setMessage({tone: 'try', text: v.why}); return; }
    if (step < STEPS.length - 1) {
      setMessage({tone: 'good', text: fill({uk: '«{v}» вплетено! Слухай, як полотно стає повнішим.', en: '“{v}” is woven in! Hear the canvas grow fuller.'}, {v: voiceName(current.layer)})});
      setStep(step + 1); setActive(null); setHeard({});
      return;
    }
    // The full ensemble for two bars with a fuller drum, then a close on the tonic: the loop stops.
    stage.add({id: 'drum', events: drumFor(p.bar, length, {vel: 0.5}), loop: length});
    stage.finish(tonicEnding(p), {bar: p.bar * 2, bars: 1});
    setMessage(null);
    setPhase('full');
    onReached();
  }
  useEffect(() => () => stage.stop(), [stage]);
  const lanes = STEPS.map((st, i) => {
    const woven = i < step || phase === 'full';
    const now = i === step && phase === 'playing';
    const status = woven ? LANE_STATUS.woven : !now ? fill(LANE_STATUS.wait, {n: i + 1}) : active == null ? LANE_STATUS.choose : fill(LANE_STATUS.mix, {n: active + 1});
    return {id: st.layer, state: woven || (now && active != null) ? 'on' : 'wait', mark: woven ? 'woven' : '', status};
  });
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Мелодія дня грає по колу. Склади святкове полотно за три кроки: бас, дзвіночки, мелодія.', en: 'The tune of the day loops. Build the festive canvas in three steps: bass, bells, melody.'})}</p>
    <VoiceDesk stage={stage} lanes={lanes} label={{uk: 'Режисерський пульт', en: 'Director’s desk'}}/>
    {phase === 'ready' && <button type="button" className="f10-primary" onClick={start}>{tx({uk: 'Увімкнути пульт', en: 'Switch on the desk'})}</button>}
    {phase === 'playing' && <div className="f10-console-step" key={current.layer}>
      <ol className="f10-console-steps" aria-hidden="true">{STEPS.map((st, i) => <li key={st.layer} className={i < step ? 'is-done' : i === step ? 'is-now' : ''}>{i < step ? '✓' : i + 1}</li>)}</ol>
      <h3>{tx(current.title)}</h3>
      <p className="f10-console-tip">{tx(current.tip)}</p>
      <div className="f10-console-vars" role="radiogroup" aria-label={voiceName(current.layer)}>
        {variants[current.layer].map((v, k) => <button key={v.id} type="button" role="radio" aria-checked={active === k} className={`f10-var${active === k ? ' is-on' : ''}${heard[k] ? ' is-heard' : ''}`} onClick={() => audition(k)}>
          <span className="f10-var-wave" aria-hidden="true"><i/><i/><i/><i/></span>
          <strong>{tx({uk: 'Варіант {n}', en: 'Option {n}'}, {n: k + 1})}</strong>
          <small>{tx(active === k ? {uk: 'звучить у міксі', en: 'in the mix now'} : heard[k] ? {uk: 'послухати ще', en: 'hear again'} : {uk: 'послухати в міксі', en: 'hear in the mix'})}</small>
        </button>)}
      </div>
      <button type="button" className="f10-primary f10-weave-main" disabled={active == null} onClick={weave}>
        {active == null ? tx({uk: 'Спершу послухай варіант', en: 'First hear an option'}) : tx({uk: 'Вплести варіант {n}', en: 'Weave in option {n}'}, {n: active + 1})}
      </button>
    </div>}
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {phase === 'full' && <>
      <Note tone="good">{tx({uk: 'Полотно складено — звучить повний ансамбль!', en: 'The canvas is complete: the full ensemble sounds!'})}</Note>
      <p className="f10-act-done" role="status">{tx(doneLine)}</p>
      <button type="button" className="f10-primary f10-next-act" onClick={() => { stage.stop(); onDone(); }}>{tx(nextLabel)}</button>
    </>}
  </div>;
}

// ───────── Act III ─────────

function CadenceAct({stage, p, role, onDone, onReached, nextLabel}) {
  const w = p.phrases[p.phrases.length - 1];
  const notes = useMemo(() => phraseNotes(p, w), [p, w]);
  const soloist = role.id === 'soloist';
  const count = cadenceCount(notes.length, role.id);
  const target = useMemo(() => notes.slice(-count), [notes, count]);
  const cut = target[0].beat;
  const keys = useMemo(() => cadenceKeys(p, target), [p, target]);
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
    const heard = await playOnce(stage, {tempo, tracks: [{id: 'lead', events: lead}], keys, tail: 0.1});
    if (!heard) return;
    // The ensemble holds the harmony of the closing bar while the visitor plays (a few times, not
    // forever: then it falls silent and waits).
    const hold = windowEvents(p, [w[0] + cut, w[1]], others).filter(e => !e.kind).map(e => ({...e, dur: Math.max(e.dur, 1.5), vel: e.vel * 0.7}));
    const span = Math.max(2, w[1] - w[0] - cut);
    await stage.start({tempo, keys, tracks: [{id: 'hold', events: hold.length ? hold : [ev(0, 4, p.tonic - 12, 0.3)], loop: span, until: span * 4}]});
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
    setPlayed(next); setMessage(null); setMisses(0);
    if (next.length === target.length) {
      setPhase('resolved');
      setTimeout(async () => {
        const final = windowEvents(p, [w[0] + cut - 0.001, w[1]], null);
        await playOnce(stage, {tempo, tracks: [{id: 'final', events: final.map(e => ({...e, vel: Math.min(0.85, e.vel * 1.1)}))}], keys, space: 'hall', tail: 1.6});
        stage.stop();
        onReached();
        setPhase('done');
      }, 350);
    }
  }
  // Guest: the first note of the answer glows gold from the start, a later one after two misses.
  // Soloist: no glowing key at all; the task is by ear.
  const hint = phase !== 'answer' || soloist ? null : played.length === 0 ? target[0].midi : misses >= 2 ? target[played.length]?.midi : null;
  return <div className="f10-round">
    <p className="f10-prompt">{tx({uk: 'Ансамбль заграє останню фразу й зупиниться перед розв’язанням. Дограй останні ноти ({n}) — і музика прийде додому.', en: 'The ensemble plays the last phrase and stops before the resolution. Play the last {n} notes and the music comes home.'}, {n: count})}</p>
    <p className="f10-role-line">{tx(soloist ? {uk: 'Роль «Соліст»: довша фраза, жодних підсвічених клавіш — лише слух.', en: 'Role “Soloist”: a longer phrase, no glowing keys, only your ear.'} : {uk: 'Роль «Гість свята»: спокійніший темп, коротка фраза, перша клавіша світиться золотом.', en: 'Role “Festival guest”: a calmer tempo, a short phrase, the first key glows gold.'})}</p>
    <div className="f10-echo-steps" aria-hidden="true">{target.map((n, i) => <i key={i} className={i < played.length ? 'is-sung' : ''}/>)}</div>
    {(phase === 'ready' || phase === 'answer') && <div className="f10-listen-row"><ListenButton label={phase === 'ready' ? {uk: 'Слухати ансамбль', en: 'Hear the ensemble'} : W.listenAgain} onClick={listen}/></div>}
    <GoldKeys keys={keys} onPlay={press} disabled={phase !== 'answer'} lit={lit} hint={hint} flats={spellingFor(p.tonic, p.mode)}/>
    {message && <Note tone={message.tone}>{tx(message.text)}</Note>}
    {(phase === 'resolved' || phase === 'done') && <Note tone="good">{tx({uk: 'Розв’язання! Ансамбль підхоплює фінальний акорд.', en: 'Resolution! The ensemble takes up the final chord.'})}</Note>}
    {phase === 'done' && <button type="button" className="f10-primary f10-next-act" onClick={onDone}>{tx(nextLabel)}</button>}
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
  // The show runs in order: Act I → Act II → Act III → the spark of the day. Nothing in between
  // leaves the box; the finale with the spark comes only after Act III.
  const target = act + 1;
  const nextLabel = NEXT_LABEL[Math.min(target, ACTS.length)];
  const doneLine = DONE_LINE[Math.min(act, ACTS.length - 1)];
  const finish = () => { reached(); setAct(Math.min(target, ACTS.length)); globalThis.scrollTo?.({top: 0, behavior: 'smooth'}); };
  const props = {stage, p, timelines, seed: daySeed(day, seed) + act * 11, role, onReached: reached, nextLabel, doneLine};
  const missing = ACTS.filter(a => !today.acts?.[a.id]);
  return <section className="f10-concert f10-box" aria-labelledby="f10-box-title" data-no-translate>
    <header className="f10-concert-head f10-box-head">
      <button type="button" className="f10-back" onClick={onBack}>{tx(W.back)}</button>
      <span className="f10-eyebrow">{tx({uk: 'Щоденна святкова вистава · ~5 хвилин', en: 'Daily festive performance · ~5 minutes'})}</span>
      <h1 id="f10-box-title">{tx({uk: 'Святкова скринька дня', en: 'The festive box of the day'})}</h1>
      <p className="f10-lead">{dateOfDay(day)} · {tx({uk: 'сьогодні звучить', en: 'today’s music'})}: <strong>{tx(p.title)}</strong></p>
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
          {today.spark && <a className="f10-secondary" href="#home">{tx({uk: 'До застосунку', en: 'Back to the app'})}</a>}
        </div>
      </div>}
    </article>
  </section>;
}
