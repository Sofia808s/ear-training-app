// The nine acts of «Різдвяна мандрівка Україною». Each act is a short live performance:
// the ensemble plays on one audio clock (src/festivals/mixer.js) and the visitor joins it.
// No act punishes a mistake: the music repeats gently and the visitor tries again.
import {useEffect, useMemo, useRef, useState} from 'react';
import {createMixer} from '../../festivals/mixer.js';
import {scoreRhythmTaps} from '../../core/tap-scoring.js';
import * as M from '../../festivals/acts-music.js';

// ───────── shared pieces ─────────

export function useEnsemble(audio) {
  const mixer = useMemo(() => createMixer(audio), [audio]);
  useEffect(() => () => mixer.stop(), [mixer]);
  return mixer;
}
/** Current beat of the ensemble on every animation frame (graphics follow the audio clock). */
export function useBeat(mixer, on) {
  const [beat, setBeat] = useState(-1);
  useEffect(() => {
    if (!on) return undefined;
    let raf = 0;
    const tick = () => { setBeat(mixer.beatNow()); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mixer, on]);
  return beat;
}
/** Runs `fn` once the ensemble reaches `target.beat`. A new target object re-arms it even for the same beat. */
export function useAtBeat(mixer, target, fn) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    if (!target) return undefined;
    const id = setInterval(() => { if (mixer.beatNow() >= target.beat) { clearInterval(id); latest.current(); } }, 40);
    return () => clearInterval(id);
  }, [mixer, target]);
}

export function Status({tone = 'info', children}) {
  return <p className={`fest-status is-${tone}`} role="status" aria-live="polite">{children}</p>;
}
function Missing({work}) {
  // The public build keeps works whose notation is not yet accepted out of the sound (release gate);
  // the screen speaks about the concert, not about the process.
  return <Status tone="info">{work} прозвучить у цій дії з прем'єрою повної версії концерту. А поки зіграй інші дії сцени.</Status>;
}
export function Done({text, onNext, onAgain, next = 'Далі'}) {
  return <div className="fest-done" role="status">
    <span className="fest-done-star" aria-hidden="true">✦</span>
    <p>{text}</p>
    <div className="fest-actions">
      {onAgain && <button type="button" className="secondary" onClick={onAgain}>Ще раз</button>}
      {onNext && <button type="button" className="primary" onClick={onNext}>{next}</button>}
    </div>
  </div>;
}
const frac = x => x - Math.floor(x);

/** Light wave of the pulse: lamps of one bar, the strong beat is the large one. */
function PulseLight({beat, bar = 2, hint = false}) {
  const on = beat >= 0 ? Math.floor(beat) % bar : -1;
  const glow = beat >= 0 ? 1 - frac(beat) : 0;
  return <div className="fest-pulse" aria-hidden="true">
    {Array.from({length: bar}, (_, i) => <span key={i} className={`fest-lamp${i === 0 ? ' is-strong' : ''}${on === i ? ' is-on' : ''}`} style={{'--glow': on === i ? glow.toFixed(2) : 0}}>
      {hint && i === 0 && <small>сильна</small>}
    </span>)}
    <i className="fest-wave" style={{'--x': beat >= 0 ? (frac(beat / bar) * 100).toFixed(1) + '%' : '0%'}}/>
  </div>;
}

/** Wood-and-gold keys with note names. Keyboard: digits 1–8. */
export function WoodKeys({keys, onPlay, disabled = false, highlight = null, lit = null}) {
  useEffect(() => {
    if (disabled) return undefined;
    const down = e => { const i = Number(e.key) - 1; if (!e.repeat && i >= 0 && i < keys.length && !e.target.closest?.('input,textarea')) onPlay(keys[i]); };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [keys, onPlay, disabled]);
  return <div className="fest-keys" role="group" aria-label="Клавіші">
    {keys.map((m, i) => <button key={m} type="button" disabled={disabled} className={`fest-key${highlight === m ? ' is-hint' : ''}${lit === m ? ' is-lit' : ''}${[1, 3, 6, 8, 10].includes(m % 12) ? ' is-dark' : ''}`}
      onPointerDown={e => { e.preventDefault(); if (!disabled) onPlay(m); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlay(m); } }}
      aria-label={`${M.noteName(m)} (${i + 1})`}>
      <span>{M.noteName(m)}</span>
    </button>)}
  </div>;
}

// ───────── Scene 1 ─────────

export function EnterAct({audio, timelines, role, onDone}) {
  const tl = timelines.UA08;
  const mixer = useEnsemble(audio);
  const [phase, setPhase] = useState('ready');
  const [message, setMessage] = useState(null);
  const [end, setEnd] = useState(null);
  const beat = useBeat(mixer, phase === 'waiting' || phase === 'joined');
  const strophe = useMemo(() => tl && M.carolStrophe(tl), [tl]);
  const bpm = M.ENTER.bpm * role.tempo;
  useAtBeat(mixer, end, () => { mixer.stop(); setPhase('done'); });
  if (!tl) return <Missing work="«Добрий вечір тобі»"/>;
  async function start() {
    setMessage(null); setEnd(null);
    await mixer.start({bpm, keys: strophe.events.map(e => e.midi), tracks: [
      {id: 'bells', events: M.bells(), loop: 2}, {id: 'drone', events: M.drone(), loop: 2}]});
    setPhase('waiting');
  }
  function enter() {
    const r = M.strongBeatTap(mixer.beatNow());
    if (!r.good) { setMessage({tone: 'try', text: r.early ? 'Трішки зарано. Дочекайся, коли засвітиться великий ліхтар, і вступай разом із ним.' : 'Трішки запізно. Сильна доля — найяскравіший спалах: спробуй на наступній.'}); return; }
    const from = r.nearest + 2;
    mixer.add({id: 'carol', events: strophe.events, from});
    setEnd({beat: from + strophe.length + 1});
    setPhase('joined');
    setMessage({tone: 'good', text: 'Влучно, на сильну долю! З наступного такту колядники співають «Добрий вечір тобі» разом із тобою.'});
  }
  if (phase === 'done') return <Done text="Вступ точно на сильну долю — і ансамбль доспівав строфу до кінця разом із тобою." onNext={() => onDone({})} onAgain={start}/>;
  return <div className="fest-act-body">
    <PulseLight beat={beat} bar={2} hint={role.hintFirst}/>
    {phase === 'ready'
      ? <button type="button" className="primary fest-big" onClick={start}>▶ Почати: дзвони й супровід</button>
      : <button type="button" className="fest-join" onPointerDown={e => { e.preventDefault(); if (phase === 'waiting') enter(); }} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && phase === 'waiting') { e.preventDefault(); enter(); } }} disabled={phase !== 'waiting'}>Вступити в ансамбль!</button>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

export function EchoAct({audio, timelines, role, seed, onDone}) {
  const tl = timelines.UA08;
  const mixer = useEnsemble(audio);
  const rounds = useMemo(() => tl ? (role.phrase === 3 ? [3, 3, 3] : [4, 5, 5]).map((n, i) => M.echoPhrases(tl, n, seed + i, 3)[i % 3]) : [], [tl, role, seed]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [played, setPlayed] = useState([]);
  const [lit, setLit] = useState(null);
  const [message, setMessage] = useState(null);
  const [answerAt, setAnswerAt] = useState(null);
  const [nextAt, setNextAt] = useState(null);
  const bpm = M.ENTER.bpm * role.tempo;
  const p = rounds[round];
  useAtBeat(mixer, answerAt, () => setPhase('answer'));
  useAtBeat(mixer, nextAt, () => { mixer.stop(); if (round + 1 < rounds.length) { setRound(round + 1); setPhase('ready'); setMessage(null); } else setPhase('done'); });
  if (!tl) return <Missing work="«Добрий вечір тобі»"/>;
  async function call() {
    setPlayed([]); setNextAt(null); setPhase('call');
    await mixer.start({bpm, keys: M.ENTER.keys, tracks: [{id: 'call', events: p.events}, {id: 'bells', events: M.bells(2, {soft: true}), loop: 2}]});
    setAnswerAt({beat: p.length});
  }
  function play(midi) {
    if (phase !== 'answer') return;
    mixer.play(midi, {dur: 0.9});
    setLit(midi); setTimeout(() => setLit(l => l === midi ? null : l), 220);
    const next = [...played, midi];
    const verdict = M.echoCheck(next, p.midis);
    setPlayed(next);
    if (verdict === 'wrong') {
      setPhase('again');
      setMessage({tone: 'try', text: 'Майже! Колядники заспівають фразу ще раз, послухай і відповідай.'});
      setTimeout(() => { setMessage(null); call(); }, 1400);
    } else if (verdict === 'done') {
      setPhase('continue');
      setMessage({tone: 'good', text: 'Чудова відповідь! Колядники співають далі.'});
      const at = Math.ceil(mixer.beatNow() / 2) * 2 + 2;
      mixer.add({id: 'cont', events: M.carolStrophe(tl).events.filter(e => e.beat >= p.from && e.beat < p.from + p.length + 4).map(e => ({...e, beat: e.beat - p.from})), from: at});
      mixer.add({id: 'drone', events: M.drone(), loop: 2, from: at, until: at + p.length + 4});
      mixer.end('bells', at + p.length + 4);
      setNextAt({beat: at + p.length + 4.5});
    }
  }
  if (phase === 'done') return <Done text="Три перегуки — і колядники прийняли тебе до гурту." onNext={() => onDone({})}/>;
  return <div className="fest-act-body">
    <p className="fest-round">Перегук {round + 1} із {rounds.length} · фраза з {p.midis.length} звуків</p>
    <div className="fest-echo-dots" aria-hidden="true">{p.midis.map((_, i) => <i key={i} className={i < played.length ? 'is-on' : ''}/>)}</div>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={call}>▶ Колядники співають</button>}
    {phase === 'call' && <Status>Слухай фразу колядників…</Status>}
    {phase === 'answer' && <Status tone="info">Твоя черга: заграй ту саму фразу.</Status>}
    <WoodKeys keys={M.ENTER.keys} onPlay={play} disabled={phase !== 'answer'} highlight={role.hintFirst && phase === 'answer' && !played.length ? p.midis[0] : null} lit={lit}/>
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

export function ProcessionAct({audio, timelines, role, onDone}) {
  const tl = timelines.UA07;
  const mixer = useEnsemble(audio);
  const rhythm = useMemo(() => tl && M.processionRhythm(tl, role.hintFirst ? 1 : 2), [tl, role]);
  const [phase, setPhase] = useState('ready');
  const [result, setResult] = useState(null);
  const [hits, setHits] = useState(0);
  const taps = useRef([]);
  const plan = useRef(null);
  const beat = useBeat(mixer, phase === 'together' || phase === 'alone');
  const bpm = M.PROCESSION.bpm * role.tempo;
  useEffect(() => {
    if (!plan.current || (phase !== 'together' && phase !== 'alone')) return;
    if (phase === 'together' && beat >= plan.current.aloneFrom - 2) setPhase('alone');
    if (phase === 'alone' && beat >= plan.current.end) {
      mixer.stop();
      const targets = rhythm.onsets.map(b => b + plan.current.aloneFrom);
      const mine = taps.current.filter(b => b >= plan.current.aloneFrom - 0.5);
      const r = scoreRhythmTaps(mine, targets, 1);
      setResult(r); setPhase(r.good ? 'done' : 'retry');
    }
  }, [beat, phase, mixer, rhythm]);
  if (!tl) return <Missing work="«Нова радість стала»"/>;
  async function start() {
    taps.current = []; setResult(null); setHits(0);
    const L = rhythm.length, togetherFrom = 2, aloneFrom = togetherFrom + L + 2;
    plan.current = {togetherFrom, aloneFrom, end: aloneFrom + L + 1};
    const pulse = Array.from({length: aloneFrom + L}, (_, b) => ({beat: b, dur: 0.9, midi: 42, vel: b % 2 ? 0.25 : 0.38}));
    await mixer.start({bpm, keys: [42, 78, 85, ...rhythm.notes.map(n => n.midi)], tracks: [
      {id: 'count', events: [0, 1].map(b => ({beat: b, dur: 0.4, midi: 85, vel: 0.4}))},
      {id: 'bells', events: rhythm.notes.map(n => ({beat: n.beat + togetherFrom, dur: n.dur, midi: n.midi + 12, vel: 0.42}))},
      {id: 'tune', events: rhythm.notes.map(n => ({beat: n.beat + togetherFrom, dur: n.dur, midi: n.midi, vel: 0.5}))},
      {id: 'pulse', events: pulse},
      {id: 'count2', events: [aloneFrom - 2, aloneFrom - 1].map(b => ({beat: b, dur: 0.4, midi: 85, vel: 0.4}))}]});
    setPhase('together');
  }
  function tap() {
    if (phase !== 'together' && phase !== 'alone') return;
    const b = mixer.beatNow();
    taps.current.push(b);
    mixer.play(78, {dur: 0.5, vel: 0.5});
    setHits(h => h + 1);
  }
  const p = plan.current;
  const local = p && beat >= 0 ? (phase === 'alone' ? beat - p.aloneFrom : beat - p.togetherFrom) : -1;
  if (phase === 'done') return <Done text="Зірка пройшла площею під твій ритм: усі удари на місці, без зайвих." onNext={() => onDone({})} onAgain={start}/>;
  return <div className="fest-act-body">
    <div className="fest-rhythm" aria-hidden="true">
      {rhythm.onsets.map((b, i) => <i key={i} style={{left: `${(b / rhythm.length) * 100}%`}} className={`${phase === 'alone' && !role.hintFirst ? 'is-hidden' : ''}${local >= b && local < b + 0.4 ? ' is-on' : ''}`}/>)}
      {local >= 0 && local <= rhythm.length && <b style={{left: `${(local / rhythm.length) * 100}%`}}/>}
    </div>
    <p className="fest-round">{phase === 'together' ? 'Разом із дзвониками' : phase === 'alone' ? 'Тепер самостійно: лише бубон і тихий крок баса' : 'Ритм першої фрази «Нова радість стала»'}</p>
    {phase === 'ready' || phase === 'retry'
      ? <button type="button" className="primary fest-big" onClick={start}>{phase === 'retry' ? 'Пройти ще раз' : '▶ Рушаємо з зіркою'}</button>
      : <button type="button" className="fest-tambourine" onPointerDown={e => { e.preventDefault(); tap(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } }} aria-label="Золотий бубон: удар">
        <span aria-hidden="true">{hits}</span>
      </button>}
    {result && !result.good && <Status tone="try">{result.missed ? `Пропущено ударів: ${result.missed}. ` : ''}{result.extras ? `Зайвих ударів: ${result.extras}. ` : ''}Кожному звуку мелодії — один удар. Послухай із дзвониками ще раз.</Status>}
  </div>;
}

// ───────── Scene 2 ─────────

export function ModeAct({audio, role, seed, onDone}) {
  const mixer = useEnsemble(audio);
  const [phase, setPhase] = useState('ready');
  const [mode, setMode] = useState('major');
  const [toggles, setToggles] = useState(0);
  const quiz = useMemo(() => M.rng(seed).shuffle(['major', 'minor', 'major', 'minor']), [seed]);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState(null);
  const bpm = M.SALON.bpm * role.tempo;
  const tracks = gains => [{id: 'tune', events: M.SALON_TUNE, loop: 12},
    {id: 'major', events: M.salonAccompaniment('major'), loop: 12, gain: gains.major}, {id: 'minor', events: M.salonAccompaniment('minor'), loop: 12, gain: gains.minor}];
  async function explore() {
    setMode('major');
    await mixer.start({bpm, tracks: tracks({major: 1, minor: 0})});
    setPhase('explore');
  }
  function toggle() {
    const next = mode === 'major' ? 'minor' : 'major';
    mixer.setGain(next, 1, 0.25); mixer.setGain(mode, 0, 0.25);
    setMode(next); setToggles(n => n + 1);
  }
  async function riddle(i = round) {
    setMessage(null);
    await mixer.start({bpm, tracks: tracks({major: quiz[i] === 'major' ? 1 : 0, minor: quiz[i] === 'minor' ? 1 : 0})});
    setPhase('quiz');
  }
  function answer(choice) {
    if (choice !== quiz[round]) { setMessage({tone: 'try', text: 'Прислухайся до середнього звука акорду в супроводі: у мажорі він світлий і вищий, у мінорі — на півтону нижчий, затінений.'}); return; }
    mixer.stop();
    if (round + 1 >= quiz.length) { setPhase('done'); return; }
    setMessage({tone: 'good', text: choice === 'major' ? 'Так, світло — мажор.' : 'Так, таємниця — мінор.'});
    setRound(round + 1); setPhase('between');
  }
  if (phase === 'done') return <Done text="Свічки розгоряються й пригасають разом із ладом — ти чуєш це на слух." onNext={() => onDone({})}/>;
  return <div className="fest-act-body">
    <div className={`fest-candlelight is-${phase === 'explore' ? mode : 'neutral'}`} aria-hidden="true"><i/><i/><i/></div>
    <p className="fest-note">Наспів у дусі салонного вальсу, написаний для застосунку: мелодія та сама, змінюється лише супровід.</p>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={explore}>▶ Піаніст починає</button>}
    {phase === 'explore' && <>
      <button type="button" className={`fest-mode-switch is-${mode}`} role="switch" aria-checked={mode === 'minor'} onClick={toggle}>
        <span className="is-light">Світло · мажор</span><span className="is-dark">Таємниця · мінор</span>
      </button>
      {toggles >= 2 && <button type="button" className="secondary" onClick={() => { mixer.stop(); setPhase('between'); }}>До загадок господині</button>}
    </>}
    {phase === 'between' && <button type="button" className="primary fest-big" onClick={() => riddle()}>▶ Загадка {round + 1} із {quiz.length}</button>}
    {phase === 'quiz' && <>
      <Status>Який настрій у супроводі зараз?</Status>
      <div className="fest-choices">
        <button type="button" className="fest-choice" onClick={() => answer('major')}>Світло · мажор</button>
        <button type="button" className="fest-choice" onClick={() => answer('minor')}>Таємниця · мінор</button>
      </div>
    </>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

export function DialogueAct({audio, role, seed, onDone}) {
  const mixer = useEnsemble(audio);
  const keys = [0, 5, -3];
  const [round, setRound] = useState(0);
  const data = useMemo(() => {
    const r = M.rng(seed + round), d = M.dialogueRound(keys[round]);
    const wrong = r.shuffle(d.options.filter(o => !o.good)).slice(0, role.options - 1);
    return {...d, options: r.shuffle([d.options[0], ...wrong])};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, round, role]);
  const [message, setMessage] = useState(null);
  const [done, setDone] = useState(false);
  const bpm = M.SALON.bpm * role.tempo;
  const play = async option => {
    const events = option ? [...data.question.events, ...option.events.map(e => ({...e, beat: e.beat + data.question.length}))] : data.question.events;
    await mixer.start({bpm, tracks: [{id: 'phrase', events}]});
  };
  function choose(o) {
    if (!o.good) { setMessage({tone: 'try', text: `${o.why} Послухай інші завершення.`}); return; }
    play(o);
    setMessage({tone: 'good', text: o.why});
    if (round + 1 >= keys.length) setDone(true); else setTimeout(() => { setRound(round + 1); setMessage(null); }, 600);
  }
  if (done) return <Done text="Три фортепіанні розмови — і щоразу завершення поверталося додому, до тоніки." onNext={() => onDone({})}/>;
  return <div className="fest-act-body">
    <p className="fest-round">Діалог {round + 1} із {keys.length}</p>
    <p className="fest-note">Ліричні фрази, написані для застосунку в дусі салонної музики.</p>
    <button type="button" className="secondary fest-big" onClick={() => play(null)}>▶ Запитання піаніста</button>
    <div className="fest-options">
      {data.options.map((o, i) => <article key={o.id} className="fest-option">
        <button type="button" className="quiet" onClick={() => play(o)}>▶ Запитання + завершення {i + 1}</button>
        <button type="button" className="secondary" onClick={() => choose(o)}>Обрати завершення {i + 1}</button>
      </article>)}
    </div>
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

export function CandlesAct({audio, timelines, role, seed, onDone}) {
  const tl = timelines.UA05;
  const mixer = useEnsemble(audio);
  const voices = useMemo(() => {
    if (!tl) return [];
    const c = M.candleVoices(tl);
    if (role.options === 2) {
      const melody = c.voices.find(v => v.id === 'melody');
      const rest = c.voices.filter(v => v.id !== 'melody').flatMap(v => v.events);
      return {length: c.length, list: [melody, {id: 'accompaniment', title: 'Супровід і бас', events: rest}]};
    }
    return {length: c.length, list: c.voices};
  }, [tl, role]);
  const order = useMemo(() => voices.list ? M.rng(seed).shuffle(voices.list.map(v => v.id)).concat(M.rng(seed + 9).shuffle(voices.list.map(v => v.id))).slice(0, 3) : [], [voices, seed]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [message, setMessage] = useState(null);
  const [silentAt, setSilentAt] = useState(null);
  const [nextAt, setNextAt] = useState(null);
  const [flicker, setFlicker] = useState(null);
  const bpm = 72 * role.tempo;
  useAtBeat(mixer, silentAt, () => { mixer.setGain(order[round], 0, 0.6); setPhase('listen'); });
  useAtBeat(mixer, nextAt, () => { mixer.stop(); if (round + 1 < order.length) { setRound(round + 1); setPhase('ready'); setMessage(null); } else setPhase('done'); });
  if (!tl) return <Missing work="Баркарола Лисенка"/>;
  async function start() {
    setMessage(null); setNextAt(null);
    await mixer.start({bpm, tracks: voices.list.map(v => ({id: v.id, events: v.events, loop: voices.length}))});
    setPhase('full'); setSilentAt({beat: voices.length});
  }
  function pick(id) {
    if (phase !== 'listen') return;
    if (id !== order[round]) { setFlicker(id); setTimeout(() => setFlicker(null), 700); setMessage({tone: 'try', text: 'Цей голос і так звучить. Прислухайся, чого бракує.'}); return; }
    mixer.setGain(id, 1, 0.5);
    setPhase('back');
    setMessage({tone: 'good', text: 'Свічка знову горить: голос повернувся в ансамбль.'});
    const b = mixer.beatNow(), edge = Math.ceil(b / voices.length) * voices.length;
    setNextAt({beat: edge - b < 4 ? edge + voices.length : edge});
  }
  if (phase === 'done') return <Done text="Усі свічки горять: ти розрізняєш мелодію, супровід і бас Баркароли." onNext={() => onDone({})}/>;
  return <div className="fest-act-body">
    <p className="fest-note">Микола Лисенко, Баркарола op.15.</p>
    <p className="fest-round">Свічка {round + 1} із {order.length}</p>
    <div className="fest-candles">
      {voices.list.map(v => <button key={v.id} type="button" className={`fest-candle${flicker === v.id ? ' is-flicker' : ''}${phase === 'back' && v.id === order[round] ? ' is-relit' : ''}`} disabled={phase !== 'listen'} onClick={() => pick(v.id)}>
        <i aria-hidden="true"/><span>{v.title}</span>
      </button>)}
    </div>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={start}>▶ Ансамбль грає</button>}
    {phase === 'full' && <Status>Спершу звучать усі голоси. Запам'ятай, як це звучить…</Status>}
    {phase === 'listen' && <Status tone="info">Один голос замовк. Торкнися його свічки, щоб повернути.</Status>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── Scene 3 ─────────

export function VoicesAct({audio, timelines, role, onDone}) {
  const tl = timelines.UA01;
  const mixer = useEnsemble(audio);
  const ex = useMemo(() => tl && M.voicesExcerpt(tl), [tl]);
  const [phase, setPhase] = useState('ready');
  const [caught, setCaught] = useState([]);
  const [message, setMessage] = useState(null);
  const beat = useBeat(mixer, phase === 'play');
  const bpm = M.SHCHEDRYK.bpm * role.tempo;
  useEffect(() => { if (phase === 'play' && beat >= ex.length + 1) { mixer.stop(); setPhase(caught.length >= 2 ? 'done' : 'retry'); } }, [beat, phase, ex, caught, mixer]);
  if (!tl) return <Missing work="«Щедрик»"/>;
  async function start() {
    setCaught([]); setMessage(null);
    await mixer.start({bpm, tracks: [{id: 'choir', events: ex.events}]});
    setPhase('play');
  }
  function press() {
    const i = M.catchEntry(mixer.beatNow(), ex.entries, caught);
    if (i < 0) { setMessage({tone: 'try', text: 'Поки що співають ті самі голоси. Чекай на новий тембр.'}); return; }
    setCaught(c => [...c, i]);
    setMessage({tone: 'good', text: ['', 'Вступили альти!', 'Вступили тенори!', 'Вступили баси — повний хор!'][i] ?? 'Новий голос!'});
  }
  const names = ['Сопрано', 'Альти', 'Тенори', 'Баси'];
  if (phase === 'done') return <Done text={`Спіймано вступів: ${caught.length} із ${ex.entries.length - 1}. З одного мотиву народилася поліфонія Леонтовича — і кожен вступ було почуто.`} onNext={() => onDone({})} onAgain={start}/>;
  return <div className="fest-act-body">
    <div className="fest-stage-rays" aria-hidden="true">
      {ex.entries.map((e, i) => <i key={e.layer} className={i === 0 ? (phase === 'play' ? 'is-on' : '') : caught.includes(i) ? 'is-on' : ''}/>)}
    </div>
    <ul className="fest-voice-list">{ex.entries.map((e, i) => <li key={e.layer} className={(i === 0 && phase === 'play') || caught.includes(i) ? 'is-on' : ''}>{names[i] ?? `Голос ${i + 1}`}</li>)}</ul>
    {phase === 'ready' || phase === 'retry'
      ? <button type="button" className="primary fest-big" onClick={start}>{phase === 'retry' ? 'Послухати ще раз' : '▶ Хор Кошиця починає'}</button>
      : <button type="button" className="fest-join" onPointerDown={e => { e.preventDefault(); press(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } }}>Новий голос!</button>}
    {phase === 'retry' && <Status tone="try">Спіймано {caught.length} із {ex.entries.length - 1}. Новий голос вступає, коли звучання стає густішим, — спробуймо ще раз.</Status>}
    {message && phase === 'play' && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

export function RehearsalAct({audio, timelines, role, seed, onDone}) {
  const tl = timelines.UA01;
  const mixer = useEnsemble(audio);
  const data = useMemo(() => tl && M.rehearsalRound(tl, {notes: role.hintFirst ? 8 : 16, seed, options: role.options}), [tl, role, seed]);
  const [step, setStep] = useState('find');
  const [message, setMessage] = useState(null);
  const [playing, setPlaying] = useState(false);
  const beat = useBeat(mixer, playing);
  const bpm = M.SHCHEDRYK.bpm * role.tempo;
  useEffect(() => { if (playing && data && beat > data.length + 0.5) { setPlaying(false); mixer.stop(); } }, [beat, playing, data, mixer]);
  if (!tl) return <Missing work="«Щедрик»"/>;
  async function play(events, extra = []) { await mixer.start({bpm, tracks: [{id: 'p', events}, ...extra]}); setPlaying(true); }
  const tapBead = i => {
    if (step !== 'find') return;
    if (i !== data.index) { setMessage({tone: 'try', text: 'Цей звук співає правильно. Послухай партію ще раз.'}); return; }
    setStep('fix'); setMessage({tone: 'good', text: 'Знайдено! Тепер поверни ноту Леонтовича.'});
  };
  const fixWith = m => data.phrase.map((e, i) => i === data.index ? {...e, midi: m} : e);
  function choose(m) {
    if (m !== data.right) { setMessage({tone: 'try', text: 'Ще не та нота: мотив «Щедрика» звучить інакше. Послухай варіанти.'}); return; }
    setStep('done');
    play(data.phrase, [{id: 'choir', events: tl.events.filter(e => e.layer !== '1' && e.startBeat < data.length).map(e => ({beat: e.startBeat, dur: e.endBeat - e.startBeat, midi: e.midi, vel: e.velocity * 0.8}))}]);
  }
  const shown = playing && beat >= 0 ? data.phrase.findIndex(e => beat >= e.beat && beat < e.beat + e.dur) : -1;
  if (step === 'done') return <Done text="Партія виправлена: хор знову співає так, як записав Леонтович. Прем'єра готова!" onNext={() => onDone({})}/>;
  return <div className="fest-act-body">
    <div className="fest-ribbon" role="group" aria-label="Стрічка партії: торкнися неправильного звука">
      {data.phrase.map((e, i) => <button key={i} type="button" className={`fest-bead${shown === i ? ' is-on' : ''}${step === 'fix' && i === data.index ? ' is-picked' : ''}`} disabled={step !== 'find'} onClick={() => tapBead(i)} aria-label={`Звук ${i + 1}`} style={{'--w': e.dur}}/>)}
    </div>
    {step === 'find' && <button type="button" className="primary fest-big" onClick={() => play(data.withWrong)}>▶ Репетиція хору</button>}
    {step === 'fix' && <div className="fest-options">
      {data.candidates.map((m, i) => <article key={m} className="fest-option">
        <button type="button" className="quiet" onClick={() => play(fixWith(m))}>▶ Варіант {i + 1}</button>
        <button type="button" className="secondary" onClick={() => choose(m)}>Поставити варіант {i + 1}</button>
      </article>)}
    </div>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

export function EncoreAct({audio, timelines, role, onDone, jam = false}) {
  const tl = timelines.UA01;
  const mixer = useEnsemble(audio);
  const loop = useMemo(() => tl && M.encoreLoop(tl), [tl]);
  const [phase, setPhase] = useState('ready');
  const [lit, setLit] = useState(null);
  const notes = useRef([]);
  const beat = useBeat(mixer, phase === 'play');
  const bpm = M.SHCHEDRYK.bpm * role.tempo;
  const cycles = 4;
  useEffect(() => {
    if (!jam && phase === 'play' && beat >= cycles * loop.length) {
      mixer.stop(); setPhase('done');
      onDone({solo: {bpm, notes: notes.current.slice(0, 200), loop: {length: loop.length, events: loop.events}, at: new Date().toISOString()}}, true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, phase]);
  if (!tl) return <Missing work="«Щедрик»"/>;
  async function start() {
    notes.current = [];
    await mixer.start({bpm, keys: M.ENCORE_KEYS, tracks: [{id: 'acc', events: loop.events, loop: loop.length}]});
    setPhase('play');
  }
  function play(m) {
    if (phase !== 'play') return;
    const b = mixer.play(m, {grid: 0.25, dur: 0.9, vel: 0.72});
    if (b != null) notes.current.push({beat: Math.round(b * 4) / 4, midi: m});
    setLit(m); setTimeout(() => setLit(l => l === m ? null : l), 200);
  }
  const left = phase === 'play' && !jam ? Math.max(0, cycles - Math.floor(beat / loop.length)) : null;
  return <div className="fest-act-body">
    <div className="fest-sparkles" aria-hidden="true">{phase === 'play' && Array.from({length: 8}, (_, i) => <i key={i} style={{'--i': i}}/>)}</div>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={start}>{jam ? '▶ Почати Святковий Джем' : '▶ Хор грає БІС'}</button>}
    {phase === 'play' && <Status>{jam ? 'Святковий Джем: грай скільки хочеш.' : `Імпровізуй! Ще ${left} ${left === 1 ? 'коло' : 'кола'} супроводу.`}</Status>}
    <WoodKeys keys={M.ENCORE_KEYS} onPlay={play} disabled={phase !== 'play'} lit={lit}/>
    {jam && phase === 'play' && <button type="button" className="secondary" onClick={() => { mixer.stop(); setPhase('ready'); onDone?.({solo: {bpm, notes: notes.current.slice(0, 200), loop: {length: loop.length, events: loop.events}, at: new Date().toISOString()}}, false); }}>Завершити джем</button>}
    {phase === 'done' && <Status tone="good">Оплески! Твоє соло прозвучало разом із хором.</Status>}
  </div>;
}

export const ACTS = {
  'square.enter': EnterAct, 'square.echo': EchoAct, 'square.procession': ProcessionAct,
  'salon.mode': ModeAct, 'salon.dialogue': DialogueAct, 'salon.candles': CandlesAct,
  'carnegie.voices': VoicesAct, 'carnegie.rehearsal': RehearsalAct, 'carnegie.encore': EncoreAct
};
