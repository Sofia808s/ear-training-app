// «Експрес-діагностика слуху» (FINAL V9): the first-run check for learners with musical
// experience. Four short audio tasks on a lavender-and-gold stage: a live sound wave and a
// keyboard that lights exactly the keys that sound (driven by the audio clock frames).
//   1. interval by ear (melodic, named), 2. triad quality, 3. major or minor phrase,
//   4. melodic memory: play a four-note motif back on the keys.
// One tap answers; the first answer stays. No XP, nothing is marked as passed.
import {useEffect, useMemo, useRef, useState} from 'react';
import {expressTasks, expressScore} from '../personal/express.js';
import {startAmbient} from '../audio/ambient.js';
import '../theme/express-check.css';

const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const BLACK = [61, 63, 66, 68, 70];
const NAMES = {60: 'До', 62: 'Ре', 64: 'Мі', 65: 'Фа', 67: 'Соль', 69: 'Ля', 71: 'Сі', 72: 'До'};

function Wave({active}) {
  const paths = useMemo(() => [0, 1, 2].map(k => {
    let d = 'M0 40';
    for (let x = 0; x <= 600; x += 10) d += ` L${x} ${(40 + Math.sin(x / (38 + k * 9) + k) * (14 - k * 3)).toFixed(1)}`;
    return d;
  }), []);
  return <svg className={`express-wave${active ? ' is-live' : ''}`} viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="express-wave-g" x1="0" x2="1"><stop offset="0" stopColor="#b08af7"/><stop offset=".55" stopColor="#f3c969"/><stop offset="1" stopColor="#8950db"/></linearGradient></defs>
    {paths.map((d, k) => <path key={k} d={d} className={`w${k}`} stroke="url(#express-wave-g)" fill="none"/>)}
  </svg>;
}

function Keyboard({lit, onPress, disabled, played}) {
  return <div className="express-keys" role="group" aria-label="Клавіші До4–До5">
    {KEYS.map((m, i) => <button key={m} type="button" className={`express-key${lit.includes(m) ? ' is-lit' : ''}${played.includes(m) ? ' is-played' : ''}`} disabled={disabled}
      aria-label={`${NAMES[m]}${m === 72 ? 5 : 4}`} onClick={() => onPress(m)}><span>{NAMES[m]}</span></button>)}
    {BLACK.map(m => <span key={m} aria-hidden="true" className={`express-black b${m}${lit.includes(m) ? ' is-lit' : ''}`}/>)}
  </div>;
}

export default function ExpressCheck({audio, onDone, onSkip}) {
  const seed = useMemo(() => (Date.now() % 100000) + 7, []);
  const tasks = useMemo(() => expressTasks(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [lit, setLit] = useState([]);
  const [played, setPlayed] = useState([]);
  const [shown, setShown] = useState(null); // feedback after a one-tap answer
  const ticket = useRef(0);
  const task = tasks[index];
  useEffect(() => () => { ticket.current++; audio?.stop?.(); startAmbient(audio); }, [audio]);

  async function listen() {
    const mine = ++ticket.current;
    audio?.stop?.();
    setPlaying(true); setLit([]);
    try {
      await audio?.prepare?.().catch(() => {});
      if (mine !== ticket.current) return;
      await audio?.playScore(task.score, frame => {
        if (mine !== ticket.current) return;
        setLit(frame.active.flatMap(i => task.score.events[i]?.notes ?? []));
      });
    } catch { /* the button stays usable; the audio layer reports a failed sound */ }
    if (mine !== ticket.current) return;
    setPlaying(false); setLit([]); setHeard(true);
  }
  function commit(value) {
    if (shown) return;
    ticket.current++; audio?.stop?.(); setPlaying(false); setLit([]);
    const next = [...answers]; next[index] = value; setAnswers(next);
    setShown({value, right: value === task.answer});
  }
  function nextTask() {
    setShown(null); setHeard(false); setPlayed([]);
    if (index + 1 < tasks.length) setIndex(index + 1);
    else onDone(expressScore(tasks, answers));
  }
  function press(m) {
    if (shown || !heard) return;
    audio?.noteOn?.(m, 'express-' + m, {duration: .5}).catch?.(() => {});
    const next = [...played, m];
    setPlayed(next);
    if (next.length === task.keys.length) commit(next.join(','));
  }
  const rightLabel = task.options?.find(o => o.id === task.answer)?.label;
  return <div className="express-check">
    <div className="express-stage">
      <ol className="express-steps" aria-label="Чотири завдання">
        {tasks.map((t, i) => <li key={t.id} className={i < index ? 'is-done' : i === index ? 'is-now' : ''} aria-current={i === index ? 'step' : undefined}><span>{i + 1}</span>{t.title}</li>)}
      </ol>
      <Wave active={playing}/>
      <h2 className="express-prompt">{task.prompt}</h2>
      <button type="button" className={`express-listen${playing ? ' is-playing' : ''}`} aria-pressed={playing} onClick={listen}>
        <span aria-hidden="true">{playing ? '◼' : '▶'}</span> {heard ? 'Послухати ще раз' : 'Послухати'}
      </button>
      <Keyboard lit={lit} played={played} disabled={!task.play || !heard || Boolean(shown)} onPress={press}/>
    </div>
    {!task.play && <div className="express-answers" role="group" aria-label="Відповідь">
      {task.options.map(o => <button key={o.id} type="button" className={`express-option${shown && o.id === task.answer ? ' is-right' : ''}${shown && o.id === shown.value && !shown.right ? ' is-wrong' : ''}`}
        disabled={!heard || Boolean(shown)} onClick={() => commit(o.id)}>{shown && o.id === task.answer ? '✓ ' : shown && o.id === shown.value ? '✗ ' : ''}{o.label}</button>)}
    </div>}
    {task.play && !shown && <p className="express-hint" aria-live="polite">{heard ? `Зіграй ${task.keys.length} звуки по черзі: ${played.length} із ${task.keys.length}.` : 'Спершу послухай мотив.'}</p>}
    {!heard && !task.play && <p className="express-hint" aria-live="polite">Спершу послухай приклад.</p>}
    {shown && <div className="express-feedback" role="status">
      <p>{shown.right ? 'Так, точно.' : task.play ? `Мотив був таким: ${task.keys.map(k => NAMES[k]).join(' – ')}.` : `Правильна відповідь: ${rightLabel}.`}</p>
      <button type="button" className="primary" onClick={nextTask}>{index + 1 < tasks.length ? 'Далі' : 'Побачити результат'}</button>
    </div>}
    <div className="express-foot">
      {!shown && <button type="button" className="quiet" onClick={() => commit('unknown')}>Не знаю</button>}
      <button type="button" className="quiet" onClick={onSkip}>Почати з першого уроку</button>
    </div>
  </div>;
}
