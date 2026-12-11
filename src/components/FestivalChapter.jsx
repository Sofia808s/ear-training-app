// One evening of «Різдвяна мандрівка» (V5 app/04 F04–F06, §2): its own frame and short intro,
// a guided mini example, then its own action, then a one-sentence ending.
// Compared fragments always have separate buttons; nothing plays by itself.
// Listening evenings: examples → one tap answer (final) → explanation → «Далі» (always).
// Evening 3 is tapped along with the step; evening 7 is a small composer with a saved draft.
import {useEffect, useMemo, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {chapterTasks, SHCHEDRYK_MOTIF, giftScore, GIFT_KEYS, GIFT_LENGTH, ENDINGS, VERTEP, vertepPlan, vertepScore, vertepTargets, demoFor, realCarolOf} from '../festivals/activities.js';
import {preloadCarols} from '../festivals/carols.js';
import {eveningArt} from '../festivals/evening-art.js';
import {engrave} from '../lesson-art/engraver.js';
import {usePlayer} from '../explore/use-player.js';
import {scoreTaps} from '../core/tap-scoring.js';
import {tapVerdictText} from '../pilots-v4/copy.js';
import {eventTime} from '../core/rhythm.js';

// Evenings whose intro already tells the same fact as the route card: no repetition in the header.
const STORY_COVERS_CULTURE = new Set(['vertep', 'gift']);
const KEY_NAMES = ['До', 'Ре', 'Мі', 'Фа', 'Соль', 'Ля', 'Сі', 'До'];

function motifNotation(motif, {width = 420} = {}) {
  let at = 0;
  const events = motif.map(([midi, value]) => { const e = {at, duration: value, value, notes: [midi]}; at += value; return e; });
  const out = engrave({events, meter: [3, 4], fifths: 0, clef: 'treble', x: 16, y: 40, width: width - 32, space: 13, finalBar: false, prefer: 'flat'});
  return {svg: `<svg class="lesson-svg festival-motif" viewBox="0 0 ${width} 150" role="img" aria-label="Мотив із чотирьох звуків на нотному стані">${out.svg}</svg>`, positions: out.positions, width};
}

/** Separate listening buttons; only the active one is highlighted. */
function Listen({examples, player, heard, onHeard}) {
  const [active, setActive] = useState(null);
  async function go(example) {
    if (active === example.id && player.playing) { player.stop(); setActive(null); return; }
    setActive(example.id);
    const finished = await player.play(example.score);
    if (finished) { setActive(null); onHeard(example.id); }
  }
  return <div className="festival-listen" role="group" aria-label="Прослухати">
    {examples.map(e => <button key={e.id} type="button" className={`listen-button${active === e.id && player.playing ? ' is-playing' : ''}`}
      aria-pressed={active === e.id && player.playing} onClick={() => go(e)}>
      <span aria-hidden="true">{active === e.id && player.playing ? '◼' : '▶'}</span> {e.label}{heard.includes(e.id) && <small> · прослухано</small>}
    </button>)}
  </div>;
}

export default function FestivalChapter({festival, chapter, number, store, audio, onClose, onChanged, onNext}) {
  const [attempt, setAttempt] = useState(() => store.attempt(festival.id, chapter.id));
  const [carolsReady, setCarolsReady] = useState(false);
  useEffect(() => { let live = true; preloadCarols().then(() => { if (live) setCarolsReady(true); }); return () => { live = false; }; }, []);
  const tasks = useMemo(() => chapterTasks(chapter.id, attempt.seed), [chapter.id, attempt.seed, carolsReady]);
  const player = usePlayer(audio);
  const [heard, setHeard] = useState([]);
  const [demoDone, setDemoDone] = useState(() => attempt.index > 0 || attempt.answers.length > 0 || Boolean(attempt.finished));
  const demo = useMemo(() => demoFor(chapter.id), [chapter.id, carolsReady]);
  const carolName = carolsReady ? realCarolOf(chapter.id) : null;
  const close = () => { player.stop(); onClose(); };
  const markHeard = id => setHeard(h => h.includes(id) ? h : [...h, id]);

  const answered = attempt.answers.length;
  const art = eveningArt(chapter.id, {
    stars: chapter.id === 'star' ? tasks.slice(0, answered).map(task => task.pair) : [],
    done: answered, steps: attempt.answers[0]?.matched ?? 0, filled: (store.record(festival.id).giftDraft || store.record(festival.id).gift || []).length
  });
  const header = <>
    <button className="quiet festival-back" onClick={close}>← {t('festival.backToJourney')}</button>
    <div className="festival-evening-frame" dangerouslySetInnerHTML={{__html: art}}/>
    <header className="explore-head compact festival-evening-head">
      <span className="eyebrow">{t('festival.evening', {n: number})}</span>
      <h1>{chapter.title}</h1>
      <p className="festival-story">{chapter.story}</p>
      <p className="section-note">{STORY_COVERS_CULTURE.has(chapter.id) ? null : chapter.culture}{chapter.source ? <> <span className="festival-source">Джерело: {chapter.source}</span></> : null}</p>
      {carolName ? <p className="festival-label">Справжня пісня: «{carolName}». Ноти з фонду застосунку; редакційна звірка ще триває.</p>
        : chapter.id === 'koliadka' && <p className="festival-label">Навчальний приклад: фрази створено для застосунку, це не запис колядки.</p>}
    </header>
  </>;
  const shell = body => <section className="explore festival festival-chapter">{header}{body}</section>;

  if (!carolsReady) return shell(<p className="section-note" role="status">Готуємо пісню…</p>);
  if (!demoDone && demo) return shell(<section className="piece-section festival-task festival-demo">
    <p className="festival-progress">Приклад</p>
    <h2>{demo.text}</h2>
    {demo.examples.length > 0 && <Listen examples={demo.examples} player={player} heard={heard} onHeard={markHeard}/>}
    <div className="festival-actions"><button className="primary" onClick={() => { player.stop(); setHeard([]); setDemoDone(true); }}>Почати</button></div>
  </section>);

  if (chapter.skill === 'creative') return shell(<GiftComposer festival={festival} chapter={chapter} store={store} player={player} onChanged={onChanged} onClose={close}/>);
  if (chapter.id === 'vertep') return shell(<TapWalk festival={festival} chapter={chapter} store={store} attempt={attempt} setAttempt={setAttempt} audio={audio} player={player} onChanged={onChanged} onClose={close} onNext={onNext}/>);

  const finished = attempt.finished || attempt.index >= tasks.length;
  if (finished) return shell(<Ending chapter={chapter} store={store} festival={festival} onClose={close} onNext={onNext}
    again={() => { setAttempt(store.attempt(festival.id, chapter.id, {fresh: true})); setHeard([]); onChanged(); }}/>);

  const task = tasks[attempt.index], given = attempt.answers[attempt.index];
  const ready = task.examples.every(e => heard.includes(e.id));
  const choose = id => {
    if (given) return;
    player.stop();
    setAttempt(store.answer(festival.id, chapter.id, {id, correct: id === task.answer}));
  };
  const next = () => { player.stop(); setHeard([]); setAttempt(store.next(festival.id, chapter.id, tasks.length)); onChanged(); };

  return shell(<section className="piece-section festival-task" aria-live="polite">
    <p className="festival-progress">{t('festival.task', {n: attempt.index + 1, total: tasks.length})}</p>
    <h2>{task.prompt}</h2>
    {attempt.index === 0 && task.examples.length > 1 && <p className="section-note">Приклади звучать лише за твоїм натисканням, у будь-якому порядку й скільки потрібно.</p>}
    <Listen examples={task.examples} player={player} heard={heard} onHeard={markHeard}/>
    {task.kind === 'note'
      ? <NoteChoice task={task} given={given} disabled={!ready && !given} onChoose={choose}/>
      : <div className="question-options festival-options" role="group" aria-label={task.prompt}>
        {task.options.map(o => {
          const state = !given ? '' : o.id === task.answer ? 'is-right' : o.id === given.id ? 'is-wrong' : '';
          return <button key={o.id} className={'question-option ' + state} disabled={Boolean(given) || !ready} aria-pressed={given?.id === o.id} onClick={() => choose(o.id)}>
            {given && o.id === task.answer ? '✓ ' : given && o.id === given.id ? '✗ ' : ''}{o.label}
          </button>;
        })}
      </div>}
    {!ready && !given && <p className="section-note">{task.examples.length > 1 ? 'Спершу послухай обидва приклади.' : t('festival.listenFirst')}</p>}
    {given && <div className="festival-feedback" role="status">
      <p><strong>{given.correct ? t('festival.right') : t('festival.notQuite')}</strong> {task.why}</p>
      <button className="primary" onClick={next}>{attempt.index + 1 < tasks.length ? t('festival.next') : t('festival.finish')}</button>
    </div>}
  </section>);
}

/** F06: one sentence for the evening, progress, the way back and on. */
function Ending({chapter, store, festival, onClose, onNext, again}) {
  const record = store.record(festival.id);
  const done = festival.chapters.filter(c => record.chapters[c.id]?.completed).length;
  return <section className="piece-section festival-done" role="status">
    <h2>✓ {ENDINGS[chapter.id] || t('festival.chapterDone')}</h2>
    <p>{t('festival.progress', {done, total: festival.chapters.length})}. Курсового XP свято не дає.</p>
    <div className="festival-actions">
      <button className="primary" onClick={onClose}>{t('festival.backToJourney')}</button>
      {onNext && <button className="secondary" onClick={onNext}>Наступний вечір</button>}
      <button className="quiet" onClick={again}>{t('festival.again')}</button>
    </div>
  </section>;
}

/** Evening 3: count-in 4, four steps with the sound, four alone; the tap field never moves. */
function TapWalk({festival, chapter, store, attempt, setAttempt, audio, player, onChanged, onClose, onNext}) {
  const run = useRef(null);
  const [state, setState] = useState('ready');
  const [result, setResult] = useState(attempt.answers[0]?.result || null);
  const plan = useMemo(() => vertepPlan(), []);
  const T = 60 / plan.bpm;
  async function start() {
    setResult(null);
    setState('count');
    run.current = {start: null, taps: []};
    const score = vertepScore(plan);
    const ok = await player.play(score, f => {
      if (f.elapsed >= plan.countIn * T && state !== 'go') setState('go');
    }, s => { if (run.current) run.current.start = s.startPerformanceTime; });
    if (!ok || !run.current) return;
    const r = scoreTaps(run.current.taps, vertepTargets(plan), T);
    run.current = null;
    setState('done');
    setResult(r);
    if (!attempt.answers.length) {
      setAttempt(store.answer(festival.id, chapter.id, {id: 'tap', correct: r.good, matched: r.matched.length, result: {verdict: r.verdict, missed: r.missed, extras: r.extras, taps: r.taps, expected: r.expected, matched: r.matched}}));
    }
  }
  function tap(e) {
    const r = run.current;
    if (!r || r.start === null) return;
    r.taps.push((eventTime(e.timeStamp, performance.now()) - r.start) / 1000);
  }
  const finish = () => { player.stop(); setAttempt(store.next(festival.id, chapter.id, 1)); onChanged(); };
  if (attempt.finished) return <Ending chapter={chapter} store={store} festival={festival} onClose={onClose} onNext={onNext}
    again={() => { setAttempt(store.attempt(festival.id, chapter.id, {fresh: true})); setResult(null); setState('ready'); onChanged(); }}/>;
  const label = state === 'count' ? 'Відлік: 1 · 2 · 3 · 4' : state === 'go' ? 'Крокуй: торкайся на кожну долю' : 'Поле для кроків';
  return <section className="piece-section festival-task festival-tap">
    <h2>{chapter.mission}</h2>
    <button type="button" className={`festival-tap-pad is-${state}`} onPointerDown={tap} onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(e); } }}
      aria-label="Поле для натискань: одне натискання на кожен крок">{label}</button>
    <div className="festival-actions">
      <button className="primary" disabled={state === 'count' || state === 'go'} onClick={start}>{result ? 'Спробувати ще раз' : 'Почати ходу'}</button>
      {result && <button className="secondary" onClick={finish}>{t('festival.next')}</button>}
    </div>
    {result && <p className="festival-feedback" role="status">{tapVerdictText(result)}</p>}
  </section>;
}

/** Quavers sit close: keep the round targets at least 17 % apart so none overlap on a phone. */
function spreadTargets(lefts, gap = 17) {
  const out = [];
  lefts.forEach((x, i) => out.push(i ? Math.max(x, out[i - 1] + gap) : x));
  const over = out.at(-1) - 92;
  return over > 0 ? out.map(x => x - over) : out;
}

/** Evening 6: the motif in real notation; each note is a tappable target. */
function NoteChoice({task, given, disabled, onChoose}) {
  // The paper shows the original; the rewritten motif is only heard, so the notes never give the answer away.
  const view = useMemo(() => motifNotation(SHCHEDRYK_MOTIF), []);
  const lefts = spreadTargets(view.positions.map(p => p.x / view.width * 100));
  return <div className="festival-notation">
    <div className="festival-notation-paper">
      <div dangerouslySetInnerHTML={{__html: view.svg}}/>
      {view.positions.map((p, i) => {
        const id = String(i), state = !given ? '' : id === task.answer ? 'is-right' : id === given.id ? 'is-wrong' : '';
        return <button key={i} className={'note-target ' + state} style={{left: `${lefts[i]}%`}}
          disabled={Boolean(given) || disabled} aria-label={task.options[i].label} aria-pressed={given?.id === id} onClick={() => onChoose(id)}>
          <span>{given && id === task.answer ? '✓' : given && id === given.id ? '✗' : i + 1}</span>
        </button>;
      })}
    </div>
  </div>;
}

/** Evening 7: compose a six-note wish on До4–До5; a draft is kept, saving needs all six notes. */
function GiftComposer({festival, chapter, store, player, onChanged, onClose}) {
  const record = store.record(festival.id);
  const [notes, setNotes] = useState(() => [...(record.giftDraft || record.gift || [])]);
  const [message, setMessage] = useState(record.gift ? t('festival.giftSaved') : '');
  const update = change => {
    setNotes(prev => { const next = change(prev); store.saveGiftDraft(festival.id, next); return next; });
    setMessage('');
    onChanged();
  };
  const add = midi => {
    if (notes.length >= GIFT_LENGTH) return;
    update(prev => prev.length >= GIFT_LENGTH ? prev : [...prev, midi]);
    player.play({events: [{at: 0, duration: .5, notes: [midi], velocity: .6}], duration: .7});
  };
  const full = notes.length === GIFT_LENGTH;
  const saved = Boolean(record.gift) && JSON.stringify(record.gift) === JSON.stringify(notes);
  return <section className="piece-section festival-gift">
    <h2>{chapter.mission}</h2>
    <ol className="gift-slots" aria-label={t('festival.giftSlots', {n: notes.length, total: GIFT_LENGTH})}>
      {Array.from({length: GIFT_LENGTH}, (_, i) => <li key={i} className={notes[i] ? 'is-filled' : ''}>{notes[i] ? KEY_NAMES[GIFT_KEYS.indexOf(notes[i])] : '·'}</li>)}
    </ol>
    <div className="gift-keys" role="group" aria-label={t('festival.giftKeys')}>
      {GIFT_KEYS.map((midi, i) => <button key={midi} className="gift-key" disabled={full} onClick={() => add(midi)} aria-label={KEY_NAMES[i] + (i === 7 ? '5' : '4')}><span>{KEY_NAMES[i]}</span><small>{i === 7 ? '5' : '4'}</small></button>)}
    </div>
    <div className="festival-actions">
      <button className="secondary" disabled={!notes.length} onClick={() => player.playing ? player.stop() : player.play(giftScore(notes))}>{player.playing ? '◼ ' + t('festival.stop') : '▶ ' + t('festival.giftPlay')}</button>
      <button className="quiet" disabled={!notes.length} onClick={() => update(prev => prev.slice(0, -1))}>{t('festival.giftUndo')}</button>
      <button className="primary" disabled={!full || saved} onClick={() => { player.stop(); store.saveGift(festival.id, chapter.id, notes); setMessage(ENDINGS.gift); onChanged(); }}>{t('festival.giftSave')}</button>
    </div>
    {!full && <p className="section-note">Зберегти можна, коли заповнено всі шість місць. Незавершений мотив лишається чернеткою.</p>}
    {message && <div className="festival-feedback" role="status"><p>{message}</p>{record.gift && <button className="primary" onClick={onClose}>{t('festival.backToJourney')}</button>}</div>}
  </section>;
}
