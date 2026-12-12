// Listening parts of the festival concerts (V10). Each part has a few rounds; one tap fixes a
// categorical answer, the music explains the right one, and a mistake only asks to listen again.
import {useEffect, useMemo, useState} from 'react';
import {tx, W} from '../lang.js';
import {piece as pieceOf, phraseNotes, windowEvents, majorVersion, isColour, toMajor, OWN_IDS, ev, QUALITY} from '../material.js';
import {dialogueRound} from '../../festivals/acts-music.js';
import {Rounds, Note, Choice, ListenButton, PartDone, Hint, Lanterns, playOnce, seeded, useSounding} from './kit.jsx';

export const phraseOf = (p, i) => p.phrases[((i % p.phrases.length) + p.phrases.length) % p.phrases.length];
const AB_GAP = 0.8; // seconds of silence between two compared fragments (app standard)
const choirIds = p => p.voices.filter(v => !['bells', 'drum'].includes(v.role)).map(v => v.id);

/** Plays fragments one after another on the stage, with the A/B pause between them. */
async function playSeries(stage, p, fragments, role, space) {
  const tempo = p.bpm * role.tempo;
  const gapBeats = AB_GAP * tempo / 60;
  let at = 0;
  const tracks = fragments.map((events, i) => {
    const track = {id: `f${i}`, events, from: at};
    at += Math.max(...events.map(e => e.beat + e.dur)) + gapBeats;
    return track;
  });
  return playOnce(stage, {tempo, tracks, space});
}
/** Which fragment sounds now (for lighting its button). */
/** `ready`: the example of this round has sounded to the end at least once and nothing plays now.
 *  Until then the answers stay locked, so nobody answers while the demonstration is still sounding. */
function useListening(roundKey = 0) {
  const [busy, setBusy] = useState(null);
  const [heard, setHeard] = useState(false);
  useEffect(() => { setHeard(false); }, [roundKey]);
  const run = async (id, fn) => {
    setBusy(id);
    try { const ok = await fn(); if (ok !== false) setHeard(true); } finally { setBusy(b => (b === id ? null : b)); }
  };
  return [busy, run, heard && busy == null];
}
const LISTEN_FIRST = {uk: 'Спершу дослухай приклад до кінця — потім відповідай.', en: 'First hear the example to the end, then answer.'};

/** A one-tap round frame: listen, answer, hear why, go on. */
function useRounds(count) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const next = () => { setPicked(null); setIndex(i => i + 1); };
  return {index, picked, setPicked, next, finished: index >= count};
}

function RoundFrame({rounds, ready = true, total, prompt, listen, options, answer, why, onNext, extra = null, hint = null}) {
  const right = rounds.picked != null && rounds.picked === answer;
  return <div className="f10-round">
    <Rounds current={rounds.index} total={total}/>
    <p className="f10-prompt">{tx(prompt)}</p>
    <div className="f10-listen-row">{listen}</div>
    {extra}
    <Choice options={options} answer={answer} picked={rounds.picked} disabled={!ready && rounds.picked == null} onPick={id => rounds.setPicked(id)}/>
    {!ready && rounds.picked == null && <p className="f10-wait">{tx(LISTEN_FIRST)}</p>}
    {rounds.picked != null && <>
      <Note tone={right ? 'good' : 'try'}>{tx(right ? {uk: 'Так!', en: 'Yes!'} : {uk: 'Послухай ще раз:', en: 'Listen again:'})} {tx(why)}</Note>
      <button type="button" className="f10-primary" onClick={onNext}>{tx(W.next)}</button>
    </>}
    {rounds.picked == null && hint && <Hint text={hint}/>}
  </div>;
}

// ───────── same or different ─────────

export function SameDiffPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => (cfg.pairs ?? [[0, 1], [1, 1]]).map(([a, b], k) => {
    const A = phraseOf(p, a), B = phraseOf(p, b);
    let second = windowEvents(p, B, choirIds(p));
    const sig = w => phraseNotes(p, w).map(e => `${e.beat}:${e.midi}`).join('|');
    let same = sig(A) === sig(B);
    if (cfg.altered && same && r.next() < 0.55) {
      // A wrong note in the second phrase (rehearsal): one melody note moved by a semitone or a tone.
      const mel = phraseNotes(p, B);
      const k2 = 1 + Math.floor(r.next() * (mel.length - 1));
      const target = mel[k2];
      second = second.map(e => (Math.abs(e.beat - target.beat) < 1e-6 && e.midi === target.midi ? {...e, midi: e.midi + (r.next() < 0.5 ? -1 : 1) * (1 + (k % 2))} : e));
      same = false;
    }
    return {first: windowEvents(p, A, choirIds(p)), second, answer: same ? 'same' : 'different'};
  }), [p, cfg, r]);
  const rounds = useRounds(items.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  if (rounds.finished) return <PartDone text={{uk: 'Ти чуєш, де пісня повторюється, а де несе нову думку.', en: 'You hear where the song repeats and where it brings a new thought.'}} onNext={() => onDone()}/>;
  const it = items[rounds.index];
  return <RoundFrame rounds={rounds} ready={ready} total={items.length} prompt={{uk: 'Друга фраза — та сама чи інша?', en: 'Is the second phrase the same or different?'}}
    listen={<>
      <ListenButton busy={busy === 'both'} label={{uk: 'Обидві фрази', en: 'Both phrases'}} onClick={() => run('both', () => playSeries(stage, p, [it.first, it.second], role))}/>
      <ListenButton busy={busy === 'a'} label={{uk: 'Перша', en: 'First'}} onClick={() => run('a', () => playSeries(stage, p, [it.first], role))}/>
      <ListenButton busy={busy === 'b'} label={{uk: 'Друга', en: 'Second'}} onClick={() => run('b', () => playSeries(stage, p, [it.second], role))}/>
    </>}
    options={[{id: 'same', label: {uk: 'Та сама', en: 'The same'}}, {id: 'different', label: {uk: 'Інша', en: 'Different'}}]}
    answer={it.answer}
    why={it.answer === 'same' ? {uk: 'ті самі звуки в тому самому ритмі — пісня повертається до знайомої думки.', en: 'the same notes in the same rhythm: the song returns to a familiar thought.'} : {uk: 'змінилися звуки або ритм — це нова фраза.', en: 'the notes or the rhythm changed: this is a new phrase.'}}
    hint={{uk: 'Порівнюй мелодію вгорі: заспівай першу фразу подумки, поки звучить друга.', en: 'Compare the top melody: sing the first phrase in your head while the second plays.'}}
    onNext={rounds.next}/>;
}

// ───────── the ending of a verse ─────────

const chord = (root, q, beat, dur, vel = 0.34) => QUALITY[q].map(i => ev(beat, dur, root + i, vel));
/** Three endings of the last phrase: home (tonic), open (dominant, the melody on the 2nd degree), leading tone. */
function endings(p, phraseIndex) {
  const w = phraseOf(p, phraseIndex);
  const all = windowEvents(p, w, choirIds(p));
  const mel = phraseNotes(p, w);
  const last = mel.at(-1);
  const before = all.filter(e => e.beat < last.beat - 1e-6);
  const near = target => { let m = target; while (m < last.midi - 6) m += 12; while (m > last.midi + 6) m -= 12; return m; };
  const tonicPc = p.tonic % 12;
  const bassRoot = pc => 36 + ((pc - 36 % 12 + 12) % 12);
  const len = Math.max(1.5, last.dur);
  const home = [...before, ev(last.beat, len, last.midi, 0.66), ev(last.beat, len, bassRoot(tonicPc), 0.46), ...chord(bassRoot(tonicPc) + 12, p.mode === 'major' ? 'M' : 'm', last.beat, len)];
  const dom = bassRoot((tonicPc + 7) % 12);
  const open = [...before, ev(last.beat, len, near(p.tonic + 2), 0.66), ev(last.beat, len, dom, 0.46), ...chord(dom + 12, 'M', last.beat, len)];
  const lead = [...before, ev(last.beat, len, near(p.tonic - 1), 0.66), ev(last.beat, len, dom, 0.46), ...chord(dom + 12, '7', last.beat, len)];
  return {home, open, lead};
}

export function CadencePart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => {
    const variants = [p, p.mode === 'minor' ? majorVersion(p) : p, p];
    return variants.map(v => {
      const e = endings(v, cfg.phrase ?? v.phrases.length - 1);
      return {order: r.shuffle(['home', 'open', 'lead']), e, piece: v};
    });
  }, [p, cfg, r]);
  const rounds = useRounds(items.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  if (rounds.finished) return <PartDone text={{uk: 'Ти чуєш, коли музика приходить додому — на тоніку.', en: 'You hear when the music comes home, to the tonic.'}} onNext={() => onDone()}/>;
  const it = items[rounds.index];
  const names = it.order.map((id, k) => ({id, label: {uk: `Закінчення ${k + 1}`, en: `Ending ${k + 1}`}}));
  const WHY = {
    home: {uk: 'мелодія й бас прийшли на тоніку — строфа завершена.', en: 'the melody and the bass reached the tonic: the verse is complete.'},
    open: {uk: 'фраза зупинилася на домінанті — ніби запитання без відповіді.', en: 'the phrase stopped on the dominant, like a question without an answer.'},
    lead: {uk: 'останній звук — вступний тон, він тягнеться вгору й не дає спокою.', en: 'the last note is the leading tone; it pulls upwards and gives no rest.'}
  };
  return <RoundFrame rounds={rounds} ready={ready} total={items.length}
    prompt={{uk: 'Після якого закінчення строфа справді завершена?', en: 'After which ending is the verse truly complete?'}}
    listen={names.map(n => <ListenButton key={n.id} busy={busy === n.id} label={n.label} onClick={() => run(n.id, () => playSeries(stage, it.piece, [it.e[n.id]], role))}/>)}
    options={names} answer="home" why={WHY.home}
    hint={{uk: 'Слухай останній звук і бас під ним: удома обидва стають на опору, і нікуди далі не хочеться.', en: 'Listen to the last note and the bass under it: at home both settle on the support and want to go nowhere else.'}}
    extra={rounds.picked != null && rounds.picked !== 'home' ? <Note tone="info">{tx(WHY[rounds.picked])}</Note> : null}
    onNext={rounds.next}/>;
}

// ───────── a dialogue of two pianos ─────────

export function DialoguePart({stage, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => [0, 2, -3].map(key => {
    const d = dialogueRound(key);
    return {d, order: r.shuffle(d.options.map(o => o.id))};
  }), [r]);
  const rounds = useRounds(items.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  const p = {bpm: 92};
  if (rounds.finished) return <PartDone text={{uk: 'Розмову завершено: відповідь повернулася на тоніку.', en: 'The conversation is over: the answer returned to the tonic.'}} onNext={() => onDone()}/>;
  const it = items[rounds.index];
  const toEv = list => list.map(e => ({...e}));
  const names = it.order.map((id, k) => ({id, label: {uk: `Відповідь ${k + 1}`, en: `Answer ${k + 1}`}}));
  return <RoundFrame rounds={rounds} ready={ready} total={items.length}
    prompt={{uk: 'Яка відповідь завершує розмову?', en: 'Which answer ends the conversation?'}}
    listen={<>
      <ListenButton busy={busy === 'q'} label={{uk: 'Запитання', en: 'Question'}} onClick={() => run('q', () => playSeries(stage, p, [toEv(it.d.question.events)], role))}/>
      {names.map(n => <ListenButton key={n.id} busy={busy === n.id} label={n.label} onClick={() => run(n.id, () => playSeries(stage, p, [toEv(it.d.question.events), toEv(it.d.options.find(o => o.id === n.id).events)], role))}/>)}
    </>}
    options={names} answer="home"
    why={{uk: 'мелодія повернулася на опору, до тоніки: розмова завершена.', en: 'the melody returned to its support, the tonic: the conversation is over.'}}
    hint={{uk: 'Відповідь, що завершує, приходить туди, звідки почалася музика.', en: 'The answer that ends it arrives where the music began.'}}
    onNext={rounds.next}/>;
}

// ───────── metre ─────────

const TWO = ['UA08', 'own-carol', 'own-sleigh'];
const THREE = ['UA07', 'own-procession', 'own-lullaby', 'own-salon'];

export function MeterPart({stage, piece: p, role, seed, timelines, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const compound = Boolean(p.compound);
  const items = useMemo(() => {
    const pool = ids => [...new Set(ids.map(id => pieceOf(id, timelines)).map(x => x.id))].map(id => pieceOf(id, timelines));
    const twos = compound ? [p] : pool(TWO), threes = pool(THREE);
    const kinds = r.shuffle(['two', 'three', 'two', 'three']);
    return kinds.map(kind => {
      const src = r.pick(kind === 'two' ? twos : threes);
      const bars = 4, from = 0, to = Math.min(src.length, src.bar * bars);
      // A performer's light accent on the first beat of every bar (bars of compound metre: two accents).
      const strong = b => compound && kind === 'two' ? Math.abs((b % 1.5)) < 1e-6 : Math.abs(b % src.bar) < 1e-6;
      const events = windowEvents(src, [from, to], choirIds(src)).map(e => ({...e, vel: Math.min(0.85, e.vel + (strong(e.beat) ? 0.12 : 0))}));
      return {kind, events, src};
    });
  }, [p, r, timelines, compound]);
  const rounds = useRounds(items.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  if (rounds.finished) return <PartDone text={{uk: 'Ти відчуваєш, як рухається музика: на два чи на три.', en: 'You feel how the music moves: in two or in three.'}} onNext={() => onDone()}/>;
  const it = items[rounds.index];
  const options = compound
    ? [{id: 'two', label: {uk: 'Дві великі хвилі', en: 'Two big waves'}, icon: '〰'}, {id: 'three', label: {uk: 'Три кроки вальсу', en: 'Three waltz steps'}, icon: '∿'}]
    : [{id: 'two', label: {uk: 'Хода на два', en: 'A walk in two'}, icon: '♩♩'}, {id: 'three', label: {uk: 'Коливання на три', en: 'A sway in three'}, icon: '♩♩♩'}];
  return <RoundFrame rounds={rounds} ready={ready} total={items.length}
    prompt={{uk: 'Як рухається цей фрагмент?', en: 'How does this fragment move?'}}
    listen={<ListenButton busy={busy === 'x'} label={W.listen} onClick={() => run('x', () => playSeries(stage, it.src, [it.events], role))}/>}
    options={options} answer={it.kind}
    why={it.kind === 'two' ? {uk: 'важкий крок повертається через одну долю: раз-два, раз-два.', en: 'the heavy step returns every other beat: one-two, one-two.'} : {uk: 'важка доля повертається через дві легкі: раз-два-три.', en: 'the heavy beat returns after two light ones: one-two-three.'}}
    hint={{uk: 'Похитуйся під музику й лічи від найважчого звука до наступного найважчого.', en: 'Sway with the music and count from the heaviest note to the next heaviest.'}}
    onNext={rounds.next}/>;
}

// ───────── major or minor ─────────

export function ModePickPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => {
    const kinds = r.shuffle(['minor', 'major', 'minor', 'major']).slice(0, (cfg.phrases ?? [0, 1, 2, 3]).length);
    const base = p.mode === 'minor' ? p : null;
    return kinds.map((kind, k) => {
      const src = kind === 'major' ? majorVersion(base ?? p) : (base ?? p);
      const w = phraseOf(src, cfg.phrases?.[k] ?? k);
      return {kind, events: windowEvents(src, w, cfg.full ? null : ['melody', 'second', 'soprano', 'alto', 'tenor', 'bass', 'inner']), src};
    });
  }, [p, cfg, r]);
  const rounds = useRounds(items.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  if (rounds.finished) return <PartDone text={{uk: 'Світло мажору й тінь мінору — ти розрізняєш їх на слух.', en: 'The light of major and the shade of minor: you tell them apart by ear.'}} onNext={() => onDone()}/>;
  const it = items[rounds.index];
  return <RoundFrame rounds={rounds} ready={ready} total={items.length}
    prompt={{uk: 'Як звучить фраза зараз?', en: 'How does the phrase sound now?'}}
    listen={<ListenButton busy={busy === 'x'} label={W.listen} onClick={() => run('x', () => playSeries(stage, it.src, [it.events], role))}/>}
    options={[{id: 'minor', label: {uk: 'Архаїчний мінор', en: 'Ancient minor'}, icon: '☾'}, {id: 'major', label: {uk: 'Світлий мажор', en: 'Bright major'}, icon: '☀'}]}
    answer={it.kind}
    why={it.kind === 'major' ? {uk: 'терція над тонікою велика — звук світлий і відкритий.', en: 'the third above the tonic is major: the sound is bright and open.'} : {uk: 'терція над тонікою мала — звук темніший, старовинний.', en: 'the third above the tonic is minor: the sound is darker, older.'}}
    hint={{uk: 'Слухай третій ступінь — звук на терцію вище від опори. Високий — світло, низький — тінь.', en: 'Listen to the third degree, a third above the support. Raised means light, lowered means shade.'}}
    onNext={rounds.next}/>;
}

// ───────── how many voices ─────────

export function VoicesPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => {
    const ids = choirIds(p).filter(id => !['bells'].includes(id));
    const total = p.length, len = p.bar * 2;
    const byCount = new Map();
    for (let from = 0; from + len <= total; from += p.bar) {
      const n = p.voices.filter(v => ids.includes(v.id) && v.events.some(e => e.beat >= from - 1e-6 && e.beat < from + len - 1e-6)).length;
      if (!byCount.has(n)) byCount.set(n, []);
      byCount.get(n).push(from);
    }
    const counts = [...byCount.keys()].filter(n => n > 0).sort((a, b) => a - b);
    const order = r.shuffle(counts).slice(0, 4);
    while (order.length < 3 && counts.length) order.push(r.pick(counts));
    return {counts, rounds: order.map(n => {
      const list = byCount.get(n);
      const from = cfg.later ? list.at(-1) : r.pick(list);
      return {n, events: windowEvents(p, [from, from + len], ids)};
    })};
  }, [p, cfg, r]);
  const rounds = useRounds(items.rounds.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  if (rounds.finished) return <PartDone text={{uk: 'Ти чуєш фактуру: скільки голосів співає одночасно.', en: 'You hear the texture: how many voices sing at once.'}} onNext={() => onDone()}/>;
  const it = items.rounds[rounds.index];
  const WORD = {1: {uk: 'Один голос', en: 'One voice'}, 2: {uk: 'Два голоси', en: 'Two voices'}, 3: {uk: 'Три голоси', en: 'Three voices'}, 4: {uk: 'Чотири голоси', en: 'Four voices'}};
  return <RoundFrame rounds={rounds} ready={ready} total={items.rounds.length}
    prompt={{uk: 'Скільки голосів звучить?', en: 'How many voices are sounding?'}}
    listen={<ListenButton busy={busy === 'x'} label={W.listen} onClick={() => run('x', () => playSeries(stage, p, [it.events], role))}/>}
    options={items.counts.map(n => ({id: String(n), label: WORD[n] ?? {uk: String(n), en: String(n)}}))}
    answer={String(it.n)}
    why={it.n === 1 ? {uk: 'співає один голос.', en: 'a single voice sings.'} : {uk: `одночасно звучать ${it.n} голоси, кожен своєю лінією.`, en: `${it.n} voices sound at once, each with its own line.`}}
    hint={{uk: 'Слухай знизу вгору: бас, середина, мелодія. Кожна окрема лінія — голос.', en: 'Listen from the bottom up: bass, middle, melody. Each separate line is a voice.'}}
    onNext={rounds.next}/>;
}

// ───────── contour: three trails ─────────

function trailPoints(midis) {
  const lo = Math.min(...midis), hi = Math.max(...midis), span = Math.max(1, hi - lo), n = midis.length;
  return midis.map((m, i) => [12 + i * (136 / Math.max(1, n - 1)), 52 - ((m - lo) / span) * 40]);
}
function Trail({midis}) {
  const pts = trailPoints(midis);
  return <svg viewBox="0 0 160 64" className="f10-trail" aria-hidden="true">
    <polyline points={pts.map(p => p.join(',')).join(' ')}/>
    {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.4}/>)}
    <path className="f10-trail-star" d={`M${pts.at(-1)[0]} ${pts.at(-1)[1] - 7} l2 5 5 0 -4 3 2 5 -5 -3 -5 3 2 -5 -4 -3 5 0z`}/>
  </svg>;
}
export function ContourPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => (cfg.phrases ?? [0, 1, 2]).map(i => {
    const notes = phraseNotes(p, phraseOf(p, i));
    const real = notes.map(n => n.midi);
    const flip = real.map(m => 2 * real[0] - m);
    const back = [...real].reverse();
    const sig = a => a.join(',');
    const options = [real];
    for (const c of [flip, back, real.map((m, k) => (k % 2 ? m - 3 : m + 2))]) if (options.length < 3 && !options.some(o => sig(o) === sig(c))) options.push(c);
    return {notes, options: r.shuffle(options.map((midis, k) => ({id: k === 0 ? 'real' : `x${k}`, midis})))};
  }), [p, cfg, r]);
  const rounds = useRounds(items.length);
  const [busy, run, ready] = useListening(rounds.index);
  useEffect(() => () => stage.stop(), [stage]);
  if (rounds.finished) return <PartDone text={{uk: 'Ти бачиш рельєф мелодії, коли її чуєш.', en: 'You see the shape of a melody when you hear it.'}} onNext={() => onDone()}/>;
  const it = items[rounds.index];
  return <RoundFrame rounds={rounds} ready={ready} total={items.length}
    prompt={{uk: 'Який слід намалювала фраза?', en: 'Which trail did the phrase draw?'}}
    listen={<ListenButton busy={busy === 'x'} label={W.listen} onClick={() => run('x', () => playSeries(stage, p, [it.notes], role))}/>}
    options={it.options.map((o, k) => ({id: o.id, label: {uk: `Слід ${k + 1}`, en: `Trail ${k + 1}`}, icon: <Trail midis={o.midis}/>}))}
    answer="real"
    why={{uk: 'слід повторює висоту кожного звука: вгору, вниз і де найвища точка.', en: 'the trail follows the height of every note: up, down and where the highest point is.'}}
    hint={{uk: 'Стеж за першим рухом: мелодія спершу піднімається чи спускається?', en: 'Follow the first move: does the melody rise or fall first?'}}
    onNext={rounds.next}/>;
}

// ───────── steps and leaps ─────────

const moveKind = (a, b) => (a === b ? 'repeat' : Math.abs(b - a) <= 2 ? 'step' : 'leap');
export function StepsPart({stage, piece: p, cfg, role, onDone}) {
  const phrases = useMemo(() => (cfg.phrases ?? [0]).map(i => phraseNotes(p, phraseOf(p, i)).slice(0, 7)), [p, cfg]);
  const [k, setK] = useState({phrase: 0, move: 0});
  const [result, setResult] = useState(null);
  const [active, setActive] = useState(-1);
  const [busy, run, ready] = useListening(`${k.phrase}-${k.move}`);
  useEffect(() => () => stage.stop(), [stage]);
  useSounding(stage, e => { if (e.track === 'f0') setActive(a => a + 1); });
  if (k.phrase >= phrases.length) return <PartDone text={{uk: 'Кроки, стрибки й повтори — ти чуєш кожен рух мелодії.', en: 'Steps, leaps and repeats: you hear every move of the melody.'}} onNext={() => onDone()}/>;
  const notes = phrases[k.phrase];
  const moves = notes.slice(1).map((n, i) => moveKind(notes[i].midi, n.midi));
  const answer = moves[k.move];
  const revealed = notes.map((n, i) => (i <= k.move ? n : {...n, midi: notes[0].midi}));
  const pick = id => {
    if (result) return;
    setResult({id, good: id === answer});
  };
  const go = () => {
    setResult(null);
    if (k.move + 1 >= moves.length) setK({phrase: k.phrase + 1, move: 0}); else setK({...k, move: k.move + 1});
  };
  const playMove = () => run('m', () => playSeries(stage, p, [[{...notes[k.move], beat: 0, dur: 0.9}, {...notes[k.move + 1], beat: 1, dur: 1.2}]], role));
  return <div className="f10-round">
    <Rounds current={k.phrase} total={phrases.length}/>
    <p className="f10-prompt">{tx({uk: `Рух ${k.move + 1} із ${moves.length}: крок, стрибок чи повтор?`, en: `Move ${k.move + 1} of ${moves.length}: a step, a leap or a repeat?`})}</p>
    <Lanterns notes={revealed} heights marks={{[k.move]: 'from', [k.move + 1]: 'to'}} active={busy === 'p' ? active : -1}/>
    <div className="f10-listen-row">
      <ListenButton busy={busy === 'm'} label={{uk: 'Цей рух', en: 'This move'}} onClick={playMove}/>
      <ListenButton busy={busy === 'p'} label={{uk: 'Уся фраза', en: 'Whole phrase'}} onClick={() => { setActive(-1); run('p', () => playSeries(stage, p, [notes], role)); }}/>
    </div>
    <Choice options={[{id: 'step', label: {uk: 'Крок', en: 'Step'}}, {id: 'leap', label: {uk: 'Стрибок', en: 'Leap'}}, {id: 'repeat', label: {uk: 'Повтор', en: 'Repeat'}}]}
      answer={answer} picked={result?.id ?? null} disabled={!ready && !result} onPick={pick}/>
    {!ready && !result && <p className="f10-wait">{tx(LISTEN_FIRST)}</p>}
    {result && <>
      <Note tone={result.good ? 'good' : 'try'}>{tx(answer === 'step' ? {uk: 'Крок: сусідній звук, зірка ступає поруч.', en: 'A step: the next note, the star moves close.'} : answer === 'leap' ? {uk: 'Стрибок: зірка перелітає через кілька сходинок.', en: 'A leap: the star jumps over several rungs.'} : {uk: 'Повтор: зірка стоїть на місці.', en: 'A repeat: the star stays where it is.'})}</Note>
      <button type="button" className="f10-primary" onClick={go}>{tx(W.next)}</button>
    </>}
  </div>;
}

// ───────── the climax ─────────

export function ClimaxPart({stage, piece: p, cfg, role, onDone}) {
  const items = useMemo(() => (cfg.phrases ?? [0, 1, 2]).map(i => phraseNotes(p, phraseOf(p, i))).filter(n => n.length > 2), [p, cfg]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [active, setActive] = useState(-1);
  const [busy, run, ready] = useListening(index);
  useEffect(() => () => stage.stop(), [stage]);
  useSounding(stage, e => { if (e.track === 'f0') setActive(a => a + 1); });
  if (index >= items.length) return <PartDone text={{uk: 'Ти знаходиш кульмінацію — найвищу точку фрази.', en: 'You find the climax, the highest point of a phrase.'}} onNext={() => onDone()}/>;
  const notes = items[index];
  const top = Math.max(...notes.map(n => n.midi));
  const good = picked != null && notes[picked].midi === top;
  const marks = picked == null ? {} : Object.fromEntries(notes.map((n, i) => [i, n.midi === top ? 'right' : i === picked ? 'wrong' : '']));
  return <div className="f10-round">
    <Rounds current={index} total={items.length}/>
    <p className="f10-prompt">{tx({uk: 'Торкнися ліхтарика найвищого звука.', en: 'Tap the lantern of the highest note.'})}</p>
    <div className="f10-listen-row"><ListenButton busy={busy === 'p'} label={W.listen} onClick={() => { setActive(-1); run('p', () => playSeries(stage, p, [notes], role)); }}/></div>
    <Lanterns notes={notes} heights={picked != null} active={busy === 'p' ? active : -1} marks={marks} onPick={picked == null && ready ? setPicked : null}/>
    {picked == null && !ready && <p className="f10-wait">{tx(LISTEN_FIRST)}</p>}
    {picked != null && <>
      <Note tone={good ? 'good' : 'try'}>{tx(good ? {uk: 'Так, тут зірка злітає найвище.', en: 'Yes, here the star rises highest.'} : {uk: 'Найвищий звук світиться золотом: послухай, як фраза піднімається до нього.', en: 'The highest note glows gold: hear how the phrase climbs to it.'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { setPicked(null); setIndex(i => i + 1); }}>{tx(W.next)}</button>
    </>}
  </div>;
}

// ───────── colour notes ─────────

export function ColourPart({stage, piece: p, cfg, role, onDone}) {
  const base = p.mode === 'minor' ? p : p;
  const items = useMemo(() => (cfg.phrases ?? [0]).map(i => {
    const w = phraseOf(base, i);
    if (cfg.chords && base.chords) {
      const list = base.chords.filter(([b]) => b >= w[0] - 1e-6 && b < w[1] - 1e-6);
      const units = list.map(([b, d, root, q]) => ({beat: b - w[0], dur: d, notes: QUALITY[q].map(x => root + 12 + x)}));
      const changed = units.map(u => u.notes.some(m => isColour(m, base.tonic)));
      const ev2 = (major) => units.flatMap(u => u.notes.map(m => ev(u.beat, u.dur * 0.95, major ? toMajor(m, base.tonic) : m, 0.4)))
        .concat(phraseNotes(base, w));
      return {units: units.map(u => ({midi: u.notes[0]})), changed, minor: ev2(false), major: ev2(true).map(e => ({...e, midi: toMajor(e.midi, base.tonic)}))};
    }
    const notes = phraseNotes(base, w);
    return {units: notes, changed: notes.map(n => isColour(n.midi, base.tonic)), minor: windowEvents(base, w, ['melody']), major: windowEvents(majorVersion(base), w, ['melody'])};
  }), [base, cfg]);
  const [index, setIndex] = useState(0);
  const [marked, setMarked] = useState({});
  const [checked, setChecked] = useState(null);
  const [busy, run, ready] = useListening(index);
  useEffect(() => () => stage.stop(), [stage]);
  if (index >= items.length) return <PartDone text={{uk: 'Фарбові ноти знайдено: саме вони змінюють світло ладу.', en: 'The colour notes are found: they are what changes the light of the mode.'}} onNext={() => onDone()}/>;
  const it = items[index];
  const toggle = i => { if (!checked?.good) { setChecked(null); setMarked(m => ({...m, [i]: !m[i]})); } };
  const check = () => setChecked({good: it.changed.every((c, i) => Boolean(marked[i]) === c)});
  const marks = Object.fromEntries(it.units.map((_, i) => [i, checked ? (it.changed[i] ? 'right' : marked[i] ? 'wrong' : '') : marked[i] ? 'marked' : '']));
  return <div className="f10-round">
    <Rounds current={index} total={items.length}/>
    <p className="f10-prompt">{tx(cfg.chords ? {uk: 'Познач акорди, що змінили барву.', en: 'Mark the chords that changed colour.'} : {uk: 'Познач ноти, що змінили барву.', en: 'Mark the notes that changed colour.'})}</p>
    <div className="f10-listen-row">
      <ListenButton busy={busy === 'ab'} label={{uk: 'Мінор, потім мажор', en: 'Minor, then major'}} onClick={() => run('ab', () => playSeries(stage, base, [it.minor, it.major], role))}/>
      <ListenButton busy={busy === 'a'} label={{uk: 'Мінор', en: 'Minor'}} onClick={() => run('a', () => playSeries(stage, base, [it.minor], role))}/>
      <ListenButton busy={busy === 'b'} label={{uk: 'Мажор', en: 'Major'}} onClick={() => run('b', () => playSeries(stage, base, [it.major], role))}/>
    </div>
    <Lanterns notes={it.units} marks={marks} onPick={ready ? toggle : null}/>
    {!ready && !checked && <p className="f10-wait">{tx(LISTEN_FIRST)}</p>}
    <button type="button" className="f10-primary" onClick={check} disabled={checked?.good || !ready}>{tx({uk: 'Перевірити', en: 'Check'})}</button>
    {checked && <Note tone={checked.good ? 'good' : 'try'}>{tx(checked.good ? {uk: 'Так! Ці звуки піднялися на півтон — і лад посвітлішав.', en: 'Yes! These notes rose by a semitone and the mode brightened.'} : {uk: 'Золотом світяться ноти, що змінилися. Послухай обидві версії ще раз і познач їх.', en: 'The notes that changed glow gold. Hear both versions again and mark them.'})}</Note>}
    {checked?.good && <button type="button" className="f10-primary" onClick={() => { setChecked(null); setMarked({}); setIndex(i => i + 1); }}>{tx(W.next)}</button>}
    {!checked && <Hint text={{uk: 'Фарбові ноти — третій, шостий і сьомий ступені від опори. Решта звуків не змінюється.', en: 'Colour notes are the third, sixth and seventh degrees above the support. The other notes stay the same.'}}/>}
  </div>;
}

// ───────── a wrong note in the rehearsal ─────────

export function FixPart({stage, piece: p, cfg, role, seed, onDone}) {
  const r = useMemo(() => seeded(seed), [seed]);
  const items = useMemo(() => (cfg.phrases ?? [0, 1]).map(i => {
    const notes = phraseNotes(p, phraseOf(p, i)).slice(0, 8);
    const k = 1 + Math.floor(r.next() * (notes.length - 1));
    const right = notes[k].midi;
    const shifts = r.shuffle([-2, -1, 1, 2]).filter(s => right + s !== notes[k - 1]?.midi && right + s !== notes[k + 1]?.midi);
    const wrong = right + shifts[0];
    const candidates = r.shuffle([right, wrong, right + (shifts[1] ?? -shifts[0])]);
    return {notes, k, right, wrong, candidates};
  }), [p, cfg, r]);
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState(null);
  const [fixed, setFixed] = useState(false);
  const [tries, setTries] = useState([]);
  const [busy, run, ready] = useListening(index);
  useEffect(() => () => stage.stop(), [stage]);
  if (index >= items.length) return <PartDone text={{uk: 'Партія чиста: фальшиву ноту знайдено й замінено нотою партитури.', en: 'The part is clean: the false note was found and replaced with the note of the score.'}} onNext={() => onDone()}/>;
  const it = items[index];
  const withNote = m => it.notes.map((n, i) => (i === it.k ? {...n, midi: m} : n));
  const marks = found === it.k ? {[it.k]: fixed ? 'right' : 'marked'} : found != null ? {[found]: 'wrong'} : {};
  const tryNote = m => {
    setTries(t => [...t, m]);
    run('try', () => playSeries(stage, p, [withNote(m)], role));
    if (m === it.right) setFixed(true);
  };
  return <div className="f10-round">
    <Rounds current={index} total={items.length}/>
    <p className="f10-prompt">{tx(found !== it.k ? {uk: 'Яка нота сфальшивила? Торкнися її ліхтарика.', en: 'Which note went wrong? Tap its lantern.'} : {uk: 'Тепер постав правильну ноту: спробуй варіанти.', en: 'Now put the right note in: try the options.'})}</p>
    <div className="f10-listen-row"><ListenButton busy={busy === 'p'} label={{uk: 'Репетиція', en: 'Rehearsal'}} onClick={() => run('p', () => playSeries(stage, p, [withNote(fixed ? it.right : it.wrong)], role))}/></div>
    <Lanterns notes={it.notes} marks={marks} onPick={found === it.k || (!ready && found == null) ? null : i => setFound(i)}/>
    {!ready && found == null && <p className="f10-wait">{tx(LISTEN_FIRST)}</p>}
    {found != null && found !== it.k && <Note tone="try">{tx({uk: 'Ця нота звучить як у партитурі. Послухай ще раз, де мелодія «спотикається».', en: 'This note is as in the score. Listen again for where the melody stumbles.'})}</Note>}
    {found === it.k && <div className="f10-choices">
      {it.candidates.map((m, c) => <button key={m} type="button" className={`f10-choice${tries.includes(m) ? (m === it.right ? ' is-right' : ' is-wrong') : ''}`} disabled={fixed} onClick={() => tryNote(m)}>
        {tx({uk: `Варіант ${c + 1}`, en: `Option ${c + 1}`})}
      </button>)}
    </div>}
    {fixed && <>
      <Note tone="good">{tx({uk: 'Чисто! Мелодія знову звучить, як у партитурі.', en: 'Clean! The melody sounds as in the score again.'})}</Note>
      <button type="button" className="f10-primary" onClick={() => { setIndex(i => i + 1); setFound(null); setFixed(false); setTries([]); }}>{tx(W.next)}</button>
    </>}
  </div>;
}

export const OWN_PIECES = OWN_IDS;
