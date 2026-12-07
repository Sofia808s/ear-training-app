// One chapter of «Різдвяна мандрівка»: its piece of the story, then its own activity.
// Listening tasks: «Послухати» → one tap answer (final) → explanation → «Далі».
// The detective chapter is answered by tapping the changed note in real notation.
// The gift chapter is a small composer on the 8 keys До4–До5 with save.
import {useMemo, useState} from 'react';
import {t} from '../i18n/index.js';
import {chapterTasks, giftScore, GIFT_KEYS, GIFT_LENGTH} from '../festivals/activities.js';
import {engrave} from '../lesson-art/engraver.js';
import {usePlayer} from '../explore/use-player.js';

const KEY_NAMES = ['До', 'Ре', 'Мі', 'Фа', 'Соль', 'Ля', 'Сі', 'До'];

function motifNotation(motif, {width = 420} = {}) {
  let at = 0;
  const events = motif.map(([midi, value]) => { const e = {at, duration: value, value, notes: [midi]}; at += value; return e; });
  const out = engrave({events, meter: [3, 4], fifths: 0, clef: 'treble', x: 16, y: 40, width: width - 32, space: 13, finalBar: false, prefer: 'flat'});
  return {svg: `<svg class="lesson-svg festival-motif" viewBox="0 0 ${width} 150" role="img" aria-label="Мотив із чотирьох звуків на нотному стані">${out.svg}</svg>`, positions: out.positions, width};
}

export default function FestivalChapter({festival, chapter, number, store, audio, onClose, onChanged}) {
  const [attempt, setAttempt] = useState(() => store.attempt(festival.id, chapter.id));
  const tasks = useMemo(() => chapterTasks(chapter.id, attempt.seed), [chapter.id, attempt.seed]);
  const {play, stop, playing} = usePlayer(audio);
  const [heard, setHeard] = useState(false);

  const back = <button className="quiet festival-back" onClick={() => { stop(); onClose(); }}>← {t('festival.backToJourney')}</button>;
  const header = <header className="explore-head compact">
    <span className="eyebrow">{t('festival.evening', {n: number})}</span>
    <h1>{chapter.title}</h1>
    <p className="festival-story">{chapter.story}</p>
    <p className="section-note">{chapter.culture}</p>
  </header>;

  if (chapter.skill === 'creative') return <section className="explore festival festival-chapter">{back}{header}<GiftComposer festival={festival} chapter={chapter} store={store} play={play} playing={playing} onChanged={onChanged}/></section>;

  const finished = attempt.finished || attempt.index >= tasks.length;
  if (finished) {
    const correct = attempt.answers.filter(a => a.correct).length;
    return <section className="explore festival festival-chapter">{back}{header}
      <section className="piece-section festival-done" role="status">
        <h2>{t('festival.chapterDone')}</h2>
        <p>{t('festival.chapterScore', {correct, total: tasks.length})}</p>
        <div className="festival-actions">
          <button className="primary" onClick={() => { stop(); onClose(); }}>{t('festival.backToJourney')}</button>
          <button className="secondary" onClick={() => { setAttempt(store.attempt(festival.id, chapter.id, {fresh: true})); setHeard(false); onChanged(); }}>{t('festival.again')}</button>
        </div>
      </section>
    </section>;
  }

  const task = tasks[attempt.index], given = attempt.answers[attempt.index];
  const listen = async () => { if (playing) { stop(); return; } await play(task.score); setHeard(true); };
  const choose = id => {
    if (given) return;
    stop();
    setAttempt(store.answer(festival.id, chapter.id, {id, correct: id === task.answer}));
  };
  const next = () => { stop(); setHeard(false); setAttempt(store.next(festival.id, chapter.id, tasks.length)); onChanged(); };

  return <section className="explore festival festival-chapter">{back}{header}
    <section className="piece-section festival-task" aria-live="polite">
      <p className="festival-progress">{t('festival.task', {n: attempt.index + 1, total: tasks.length})}</p>
      <h2>{task.prompt}</h2>
      <button className="primary" onClick={listen}>{playing ? t('festival.stop') : '▶ ' + (heard ? t('festival.listenAgain') : t('festival.listen'))}</button>
      {task.kind === 'note'
        ? <NoteChoice task={task} given={given} disabled={!heard && !given} onChoose={choose}/>
        : <div className="question-options festival-options" role="group" aria-label={task.prompt}>
          {task.options.map(o => {
            const state = !given ? '' : o.id === task.answer ? 'is-right' : o.id === given.id ? 'is-wrong' : '';
            return <button key={o.id} className={'question-option ' + state} disabled={Boolean(given) || !heard} aria-pressed={given?.id === o.id} onClick={() => choose(o.id)}>
              {given && o.id === task.answer ? '✓ ' : given && o.id === given.id ? '✗ ' : ''}{o.label}
            </button>;
          })}
        </div>}
      {!heard && !given && <p className="section-note">{t('festival.listenFirst')}</p>}
      {given && <div className="festival-feedback" role="status">
        <p><strong>{given.correct ? t('festival.right') : t('festival.notQuite')}</strong> {task.why}</p>
        <button className="primary" onClick={next}>{attempt.index + 1 < tasks.length ? t('festival.next') : t('festival.finish')}</button>
      </div>}
    </section>
  </section>;
}

/** Detective: the motif in real notation; each note is a tappable target. */
function NoteChoice({task, given, disabled, onChoose}) {
  const view = useMemo(() => motifNotation(task.motif), [task.motif]);
  return <div className="festival-notation">
    <div className="festival-notation-paper">
      <div dangerouslySetInnerHTML={{__html: view.svg}}/>
      {view.positions.map((p, i) => {
        const id = String(i), state = !given ? '' : id === task.answer ? 'is-right' : id === given.id ? 'is-wrong' : '';
        return <button key={i} className={'note-target ' + state} style={{left: `${p.x / view.width * 100}%`}}
          disabled={Boolean(given) || disabled} aria-label={task.options[i].label} aria-pressed={given?.id === id} onClick={() => onChoose(id)}>
          <span>{given && id === task.answer ? '✓' : given && id === given.id ? '✗' : i + 1}</span>
        </button>;
      })}
    </div>
  </div>;
}

/** Gift: compose a six-note wish on the eight white keys До4–До5, listen, save. */
function GiftComposer({festival, chapter, store, play, playing, onChanged}) {
  const saved = store.record(festival.id).gift;
  const [notes, setNotes] = useState(() => saved ? [...saved] : []);
  const [message, setMessage] = useState(saved ? t('festival.giftSaved') : '');
  const add = midi => { if (notes.length >= GIFT_LENGTH) return; setMessage(''); setNotes([...notes, midi]); play({events: [{at: 0, duration: .5, notes: [midi], velocity: .6}], duration: .7}); };
  const full = notes.length === GIFT_LENGTH;
  return <section className="piece-section festival-gift">
    <h2>{chapter.mission}</h2>
    <ol className="gift-slots" aria-label={t('festival.giftSlots', {n: notes.length, total: GIFT_LENGTH})}>
      {Array.from({length: GIFT_LENGTH}, (_, i) => <li key={i} className={notes[i] ? 'is-filled' : ''}>{notes[i] ? KEY_NAMES[GIFT_KEYS.indexOf(notes[i])] : '·'}</li>)}
    </ol>
    <div className="gift-keys" role="group" aria-label={t('festival.giftKeys')}>
      {GIFT_KEYS.map((midi, i) => <button key={midi} className="gift-key" disabled={full} onClick={() => add(midi)} aria-label={KEY_NAMES[i] + (i === 7 ? '5' : '4')}><span>{KEY_NAMES[i]}</span><small>{i === 7 ? '5' : '4'}</small></button>)}
    </div>
    <div className="festival-actions">
      <button className="secondary" disabled={!notes.length || playing} onClick={() => play(giftScore(notes))}>▶ {t('festival.giftPlay')}</button>
      <button className="quiet" disabled={!notes.length} onClick={() => { setNotes(notes.slice(0, -1)); setMessage(''); }}>{t('festival.giftUndo')}</button>
      <button className="primary" disabled={!full} onClick={() => { store.saveGift(festival.id, chapter.id, notes); setMessage(t('festival.giftSaved')); onChanged(); }}>{t('festival.giftSave')}</button>
    </div>
    {message && <p className="festival-feedback" role="status">{message}</p>}
  </section>;
}
