// Week 1 of the festival, «Колядницька площа під зорями» (FINAL V9): eight concert numbers, each
// with its own staging and musical mechanic, and the «Святкова скринька дня».
//
// Every number plays on one ensemble clock (festivals/mixer.js); graphics read the clock's beat.
// No number punishes a mistake: the music repeats and the visitor tries again. When a fund carol
// is not in this build (release gate), the number plays the app's own carol tune and says so.
import {useEffect, useMemo, useRef, useState} from 'react';
import {scoreTaps} from '../../core/tap-scoring.js';
import * as M from '../../festivals/acts-music.js';
import * as W from '../../festivals/week-one.js';
import {useEnsemble, useBeat, useAtBeat, Status, Done, WoodKeys} from './Acts.jsx';

const OWN_TUNE = 'Колядковий наспів, написаний для застосунку: у цій версії він звучить замість фондового запису.';

function OwnTune({carol}) {
  return carol.own ? <p className="fest-note">{OWN_TUNE}</p> : null;
}
/** «Етап 2 із 5» with five little stars. */
function Stages({current, total, label = 'Етап'}) {
  return <div className="w1-stages">
    <span>{label} {Math.min(current + 1, total)} із {total}</span>
    <ol aria-hidden="true">{Array.from({length: total}, (_, i) => <li key={i} className={i < current ? 'is-done' : i === current ? 'is-now' : ''}/>)}</ol>
  </div>;
}
const flash = (setLit, midi, ms = 220) => { setLit(midi); setTimeout(() => setLit(l => (l === midi ? null : l)), ms); };
const starPoints = (cx, cy, r) => Array.from({length: 16}, (_, i) => {
  const a = (Math.PI / 8) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
  return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
}).join(' ');

// ───────── 1 · «Перша зірка над містом» ─────────

const STAR_STAGE_TITLES = ['Куди летить зірка', 'Вузький крок чи широкий стрибок', 'Тонше: близькі й далекі кроки', 'Напрям і ширина разом', 'Шлях зірки з трьох звуків'];
const STAR_HINTS = {
  direction: 'Порівняй другий звук із першим: він вищий, і зірка злітає, чи нижчий, і вона опускається?',
  width: 'Вузький крок звучить як сусідні звуки пісні. Широкий стрибок перелітає через кілька сходинок, як дзвін.',
  both: 'Спершу почуй напрям, потім ширину кроку.',
  path: 'Слухай два кроки зірки по черзі: куди вона рушає й наскільки далеко.'
};
const PATH_WORDS = {un: 'угору вузько', uW: 'угору широко', dn: 'униз вузько', dW: 'униз широко'};

function CitySky({notes, active, trail}) {
  const n = notes.length;
  const pts = notes.map((m, i) => ({x: n === 1 ? 160 : 70 + i * (180 / (n - 1)), y: 150 - W.skyHeight(m) * 118}));
  const at = active >= 0 ? pts[active] : pts[0];
  const shown = trail ? pts : active >= 0 ? pts.slice(0, active + 1) : [];
  return <svg className="w1-sky" viewBox="0 0 320 190" role="img" aria-label="Нічне місто: зірка рухається за висотою звуку">
    <defs><radialGradient id="w1-star-glow"><stop offset="0" stopColor="#fff6cf"/><stop offset="1" stopColor="#f1c869" stopOpacity="0"/></radialGradient></defs>
    {[[24, 30], [290, 22], [250, 70], [40, 90], [120, 18], [200, 40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.4} className="w1-twinkle" style={{animationDelay: `${i * 0.4}s`}}/>)}
    {shown.length > 1 && <polyline points={shown.map(p => `${p.x},${p.y}`).join(' ')} className="w1-trail"/>}
    {shown.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} className="w1-trail-dot"/>)}
    <g className="w1-star" style={{transform: `translate(${at.x}px, ${at.y}px)`}}>
      <circle r={26} fill="url(#w1-star-glow)"/>
      <polygon points={starPoints(0, 0, 13)} className="w1-star-shape"/>
    </g>
    <path className="w1-roofs" d="M0 190 V160 L18 146 L36 160 V150 h14 V132 l14 -12 l14 12 V160 h10 V140 L120 118 L132 140 V160 h16 V146 l16 -12 l16 12 V160 h12 V128 l10 -20 l10 20 V160 h14 V150 L250 136 L264 150 V160 h18 V142 l12 -10 l12 10 V160 h14 V190 Z"/>
    {[[46, 152], [70, 146], [126, 150], [174, 152], [214, 146], [258, 154], [296, 152]].map(([x, y], i) => <rect key={i} x={x} y={y} width={5} height={6} className="w1-lit-window"/>)}
  </svg>;
}
function PathIcon({path}) {
  let y = 26;
  const pts = [[8, y]];
  path.forEach((step, i) => { y += (step[0] === 'u' ? -1 : 1) * (step[1] === 'W' ? 16 : 6); pts.push([32 + i * 24, y]); });
  return <svg viewBox="0 0 64 52" className="w1-path-icon" aria-hidden="true">
    <polyline points={pts.map(p => p.join(',')).join(' ')}/>
    {pts.map(([x, py], i) => <circle key={i} cx={x} cy={py} r={4}/>)}
  </svg>;
}

export function StarAct({audio, role, seed, onDone}) {
  const mixer = useEnsemble(audio);
  const stages = useMemo(() => W.starStages(seed), [seed]);
  const [pos, setPos] = useState({stage: 0, item: 0});
  const [phase, setPhase] = useState('ready');
  const [message, setMessage] = useState(null);
  const [endAt, setEndAt] = useState(null);
  const [firstTry, setFirstTry] = useState(0);
  const missed = useRef(false);
  const step = 1.1, bpm = 60 * role.tempo;
  const stage = stages[pos.stage], item = stage?.items[pos.item];
  const beat = useBeat(mixer, phase === 'playing');
  useAtBeat(mixer, endAt, () => setPhase(p => (p === 'playing' ? 'answer' : p)));
  const total = stages.reduce((n, s) => n + s.items.length, 0);
  if (phase === 'done') return <Done text={`Зірка пройшла всі п'ять етапів над містом. З першої спроби: ${firstTry} із ${total}.`} onNext={() => onDone({})}/>;
  async function listen() {
    setMessage(null);
    setPhase('playing');
    await mixer.start({bpm, tracks: [{id: 'star', events: item.notes.map((m, k) => ({beat: k * step, dur: step * 0.95, midi: m, vel: 0.62}))},
      {id: 'shimmer', events: [{beat: 0, dur: step * item.notes.length, midi: item.notes[0] + 24, vel: 0.12}]}]});
    setEndAt({beat: item.notes.length * step - 0.3});
  }
  function answer(id) {
    if (phase !== 'answer') return;
    if (id !== item.answer) {
      missed.current = true;
      setMessage({tone: 'try', text: STAR_HINTS[stage.kind]});
      return;
    }
    if (!missed.current) setFirstTry(n => n + 1);
    missed.current = false;
    const lastItem = pos.item + 1 >= stage.items.length;
    if (lastItem && pos.stage + 1 >= stages.length) { mixer.stop(); setPhase('done'); return; }
    setMessage({tone: 'good', text: lastItem ? `Етап «${STAR_STAGE_TITLES[pos.stage]}» пройдено! Зірка піднімається вище.` : 'Так! Зірка летить далі.'});
    setPos(lastItem ? {stage: pos.stage + 1, item: 0} : {stage: pos.stage, item: pos.item + 1});
    setPhase(lastItem ? 'stage' : 'ready');
  }
  const active = phase === 'playing' && beat >= 0 ? Math.min(item.notes.length - 1, Math.floor(beat / step)) : -1;
  return <div className="fest-act-body w1-number w1-star-number">
    <Stages current={pos.stage} total={stages.length}/>
    <p className="fest-round">{STAR_STAGE_TITLES[pos.stage]} · питання {pos.item + 1} із {stage.items.length}</p>
    <CitySky notes={item.notes} active={active} trail={phase === 'answer' && stage.kind === 'direction' && role.hintFirst}/>
    {(phase === 'ready' || phase === 'stage') && <button type="button" className="primary fest-big" onClick={listen}>{phase === 'stage' ? `▶ Етап ${pos.stage + 1}` : '▶ Зірка рушає'}</button>}
    {phase === 'playing' && <Status>Слухай, куди рушає зірка…</Status>}
    {phase === 'answer' && <>
      <div className={`fest-choices${item.options.length > 2 ? ' is-many' : ''}`}>
        {item.options.map(o => <button key={o.id} type="button" className="fest-choice" onClick={() => answer(o.id)}
          aria-label={o.path ? o.path.map(p => PATH_WORDS[p]).join(', потім ') : undefined}>
          {o.path ? <PathIcon path={o.path}/> : o.label}
        </button>)}
      </div>
      <button type="button" className="quiet" onClick={listen}>↺ Ще раз</button>
    </>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 2 · «Колядники під вікном» ─────────

/** A caroler in a sheepskin hat and a coat with a scarf, standing on the snow at (x, y). */
function Caroler({x, y, i = 0, lantern = false}) {
  return <g className="w1-caroler" style={{'--d': `${i * 0.18}s`}}>
    <ellipse cx={x} cy={y} rx={15} ry={4} className="w1-shadow"/>
    <path d={`M${x - 15} ${y} L${x - 13} ${y - 30} Q${x - 12} ${y - 40} ${x - 4} ${y - 40} H${x + 4} Q${x + 12} ${y - 40} ${x + 13} ${y - 30} L${x + 15} ${y} Z`} className={`w1-coat${i % 2 ? ' is-red' : ''}`}/>
    <path d={`M${x - 8} ${y - 39} Q${x} ${y - 34} ${x + 8} ${y - 39} L${x + 6} ${y - 22} L${x + 2} ${y - 23} L${x + 3} ${y - 35} Q${x} ${y - 34} ${x - 8} ${y - 37} Z`} className="w1-scarf"/>
    <circle cx={x} cy={y - 48} r={8.5} className="w1-face"/>
    <rect x={x - 9} y={y - 62} width={18} height={9} rx={4} className="w1-hat"/>
    {lantern && <g className="w1-hand-lantern"><line x1={x + 13} y1={y - 28} x2={x + 20} y2={y - 22}/><rect x={x + 16} y={y - 22} width={9} height={12} rx={3}/></g>}
  </g>;
}

function CarolWindow({singing, answering}) {
  return <svg className={`w1-window${singing ? ' is-singing' : ''}${answering ? ' is-answering' : ''}`} viewBox="0 0 320 170" role="img" aria-label="Освітлене вікно хати й колядники зі зіркою">
    <defs><radialGradient id="w1-warm" cx="50%" cy="60%" r="70%"><stop offset="0" stopColor="#fff1c9"/><stop offset=".6" stopColor="#f6c66a"/><stop offset="1" stopColor="#c27a2a"/></radialGradient></defs>
    <rect x="0" y="0" width="320" height="170" className="w1-wall"/>
    {[18, 40, 62, 84, 106, 128].map(y => <path key={y} d={`M160 ${y} H320`} className="w1-log"/>)}
    <path d="M150 0 V140" className="w1-corner"/>
    <rect x="186" y="24" width="96" height="86" rx="6" fill="url(#w1-warm)" className="w1-window-glow"/>
    <path d="M186 67 H282 M234 24 V110" className="w1-window-frame"/>
    <rect x="182" y="108" width="104" height="8" rx="3" className="w1-sill"/>
    <path d="M0 150 Q160 132 320 150 V170 H0 Z" className="w1-snow"/>
    {[40, 80, 120].map((x, i) => <Caroler key={x} x={x} y={150} i={i}/>)}
    <line x1="140" y1="150" x2="150" y2="62" className="w1-pole"/>
    <g className="w1-pole-star" transform="translate(151 56)"><polygon points={starPoints(0, 0, 15)}/></g>
  </svg>;
}

export function WindowEchoAct({audio, timelines, role, seed, onDone}) {
  const carol = W.carolFor(timelines, 'UA08');
  const tl = carol.timeline;
  const mixer = useEnsemble(audio);
  const keys = useMemo(() => W.melodyKeys(tl), [tl]);
  const lengths = W.ECHO_LENGTHS[role.id] ?? W.ECHO_LENGTHS.soloist;
  const rounds = useMemo(() => {
    const used = new Set();
    return lengths.map((n, i) => {
      const options = M.echoPhrases(tl, n, seed + i * 7, 6);
      const pick = options.find(p => !used.has(p.midis.join(','))) ?? options[0];
      used.add(pick.midis.join(','));
      return pick;
    });
  }, [tl, lengths, seed]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [played, setPlayed] = useState([]);
  const [lit, setLit] = useState(null);
  const [message, setMessage] = useState(null);
  const [answerAt, setAnswerAt] = useState(null);
  const [nextAt, setNextAt] = useState(null);
  const bpm = 96 * role.tempo;
  const p = rounds[round];
  useAtBeat(mixer, answerAt, () => setPhase('answer'));
  useAtBeat(mixer, nextAt, () => {
    mixer.stop();
    if (round + 1 < rounds.length) { setRound(round + 1); setPhase('ready'); setMessage(null); } else setPhase('done');
  });
  if (phase === 'done') return <Done text="П'ять перегуків, і кожна фраза довша за попередню. Колядники прийняли тебе до гурту." onNext={() => onDone({})}/>;
  async function call() {
    setPlayed([]); setNextAt(null); setMessage(null); setPhase('call');
    await mixer.start({bpm, keys, tracks: [{id: 'call', events: p.events}, {id: 'bells', events: M.bells(2, {soft: true}), loop: 2}]});
    setAnswerAt({beat: p.length});
  }
  function play(midi) {
    if (phase !== 'answer') return;
    mixer.play(midi, {dur: 0.9});
    flash(setLit, midi);
    const next = [...played, midi];
    const verdict = M.echoCheck(next, p.midis);
    setPlayed(next);
    if (verdict === 'wrong') {
      setPhase('again');
      setMessage({tone: 'try', text: 'Майже! Колядники заспівають фразу ще раз: послухай і відповідай.'});
      setTimeout(call, 1500);
    } else if (verdict === 'done') {
      setPhase('continue');
      setMessage({tone: 'good', text: round + 1 < rounds.length ? 'Чудова відповідь! Колядники співають далі, а наступна фраза буде довшою.' : 'Остання, найдовша фраза! Колядники співають далі.'});
      const at = Math.ceil(mixer.beatNow() / 2) * 2 + 2;
      const strophe = M.carolStrophe(tl).events.filter(e => e.beat >= p.from && e.beat < p.from + p.length + 4).map(e => ({...e, beat: e.beat - p.from}));
      mixer.add({id: 'cont', events: strophe, from: at});
      mixer.add({id: 'drone', events: M.drone(), loop: 2, from: at, until: at + p.length + 4});
      mixer.end('bells', at + p.length + 4);
      setNextAt({beat: at + p.length + 4.5});
    }
  }
  return <div className="fest-act-body w1-number">
    <Stages current={round} total={rounds.length} label="Перегук"/>
    <CarolWindow singing={phase === 'call' || phase === 'continue'} answering={phase === 'answer'}/>
    <OwnTune carol={carol}/>
    <p className="fest-round">Фраза з {p.midis.length} звуків</p>
    <div className="fest-echo-dots" aria-hidden="true">{p.midis.map((_, i) => <i key={i} className={i < played.length ? 'is-on' : ''}/>)}</div>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={call}>▶ Колядники співають</button>}
    {phase === 'call' && <Status>Слухай фразу колядників…</Status>}
    {phase === 'answer' && <Status tone="info">Твоя черга: заграй ту саму фразу на клавішах.</Status>}
    <WoodKeys keys={keys} onPlay={play} disabled={phase !== 'answer'} highlight={role.hintFirst && phase === 'answer' && !played.length ? p.midis[0] : null} lit={lit}/>
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 3 · «Хода з вертепом» ─────────

const VERTEP_ROUNDS = [
  {id: 'entry', title: 'Диригентський вступ', text: 'Дзвони відбивають такт. Махни паличкою точно на сильну долю, і весь вертеп вступить із наступного такту.'},
  {id: 'lit', title: 'Бубон разом з ліхтарями', text: 'Вертеп іде площею. Відбивай кожну долю на бубні: ліхтарі підказують крок.'},
  {id: 'dark', title: 'Бубон без підказок', text: 'Ліхтарі згасли. Тримай рівний крок на слух, разом із музикою.'},
  {id: 'alone', title: 'Хода в тиші', text: 'На середині фрази музика затихне. Продовжуй рівний крок, ніби хода йде далі.'}
];

function Procession({beat, bar, lamps, moving}) {
  const x = beat >= 0 ? (beat * 9) % 360 : 0;
  const on = beat >= 0 ? Math.floor(beat) % bar : -1;
  return <svg className="w1-procession" viewBox="0 0 320 150" role="img" aria-label="Вертеп іде засніженою площею з ліхтарями">
    <path d="M0 122 Q160 106 320 122 V150 H0 Z" className="w1-snow"/>
    <g style={{transform: `translateX(${moving ? x - 60 : 100}px)`}} className="w1-vertep">
      <rect x="0" y="62" width="58" height="44" rx="4" className="w1-vertep-box"/>
      <path d="M-6 64 L29 36 L64 64 Z" className="w1-vertep-roof"/>
      <polygon points={starPoints(29, 28, 8)} className="w1-pole-star"/>
      <rect x="12" y="76" width="34" height="22" rx="3" className="w1-window-glow"/>
      <line x1="29" y1="106" x2="29" y2="124" className="w1-pole"/>
      <Caroler x={-30} y={124} i={1} lantern/>
      <Caroler x={-66} y={124} i={2}/>
    </g>
    {Array.from({length: bar}, (_, i) => <g key={i} transform={`translate(${210 + i * 34} 24)`} className={`w1-lantern${lamps && on === i ? ' is-on' : ''}${i === 0 ? ' is-strong' : ''}`}>
      <line x1="0" y1="0" x2="0" y2="14"/><rect x="-9" y="14" width="18" height="24" rx="5"/>
    </g>)}
  </svg>;
}

export function VertepAct({audio, timelines, role, onDone}) {
  const carol = W.carolFor(timelines, 'UA07');
  const {timeline: tl, bar} = carol;
  const mixer = useEnsemble(audio);
  const span = bar * 6;
  const mix = useMemo(() => W.processionMix(tl, {beats: span}), [tl, span]);
  const bpm = (carol.own ? 84 : W.PROCESSION_BPM) * role.tempo;
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [message, setMessage] = useState(null);
  const [hits, setHits] = useState(0);
  const plan = useRef(null);
  const taps = useRef([]);
  const beat = useBeat(mixer, phase === 'play' || phase === 'wait');
  const r = VERTEP_ROUNDS[round];
  const bells = Array.from({length: bar}, (_, i) => ({beat: i, dur: 0.9, midi: i ? 81 : 74, vel: i ? 0.22 : 0.42}));
  const drone = [{beat: 0, dur: bar - 0.1, midi: tl === W.APP_CAROL ? 50 : 54, vel: 0.3}];

  useEffect(() => {
    const pl = plan.current;
    if (!pl || phase !== 'play') return;
    if (pl.muteAt != null && !pl.muted && beat >= pl.muteAt) { pl.muted = true; mixer.setGain('mix', 0, 0.5); }
    if (beat >= pl.end) {
      mixer.stop();
      if (r.id === 'entry') { finishRound(); return; }
      const result = scoreTaps(taps.current.filter(b => b > pl.from - 0.5 && b < pl.end), W.pulseTargets(pl.from, pl.count), 1);
      if (result.good) finishRound();
      else {
        setPhase('ready');
        const why = result.missed ? `пропущено ударів: ${result.missed}` : result.extras ? `зайвих ударів: ${result.extras}` : result.tempo === 'fast' ? 'крок поспішав' : result.tempo === 'slow' ? 'крок сповільнювався' : 'крок був нерівний';
        setMessage({tone: 'try', text: `Хода збилася: ${why}. Один удар на кожну долю, рівно, як кроки. Спробуймо ще раз.`});
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, phase]);

  function finishRound() {
    if (round + 1 >= VERTEP_ROUNDS.length) { setPhase('done'); return; }
    setMessage({tone: 'good', text: round === 0 ? 'Влучно! Вертеп вступив разом із тобою.' : 'Рівний крок! Вертеп іде далі.'});
    setRound(round + 1); setPhase('ready');
  }
  async function start() {
    setMessage(null); taps.current = []; setHits(0);
    if (r.id === 'entry') {
      plan.current = null;
      await mixer.start({bpm, keys: mix.map(e => e.midi), tracks: [{id: 'bells', events: bells, loop: bar}, {id: 'drone', events: drone, loop: bar}]});
      setPhase('wait');
      return;
    }
    const from = bar * 2, count = span;
    plan.current = {from, count, end: from + span + 0.6, muteAt: r.id === 'alone' ? from + span / 2 : null, muted: false};
    const tracks = [{id: 'count', events: Array.from({length: bar * 2}, (_, b) => ({beat: b, dur: 0.4, midi: b % bar ? 81 : 86, vel: 0.36}))},
      {id: 'mix', events: mix, from}];
    if (r.id === 'lit') tracks.push({id: 'pulse', events: W.pulseTargets(from, count).map(b => ({beat: b, dur: 0.5, midi: 42, vel: (b - from) % bar ? 0.18 : 0.3}))});
    await mixer.start({bpm, keys: [78, ...mix.map(e => e.midi)], tracks});
    setPhase('play');
  }
  function baton() {
    if (phase !== 'wait') return;
    const t = M.strongBeatTap(mixer.beatNow(), bar);
    if (!t.good) { setMessage({tone: 'try', text: t.early ? 'Трішки зарано. Найбільший ліхтар — сильна доля: махни разом із ним.' : 'Трішки запізно. Дочекайся наступного великого ліхтаря.'}); return; }
    const from = t.nearest + bar;
    mixer.add({id: 'mix', events: mix, from});
    mixer.end('bells', from);
    plan.current = {from, count: 0, end: from + span + 0.4, muteAt: null, muted: false};
    setMessage({tone: 'good', text: 'Сильна доля! Вертеп вступає з наступного такту.'});
    setPhase('play');
  }
  function tap() {
    if (phase !== 'play' || r.id === 'entry') return;
    taps.current.push(mixer.beatNow());
    mixer.play(78, {dur: 0.4, vel: 0.5});
    setHits(h => h + 1);
  }
  if (phase === 'done') return <Done text="Вертеп пройшов усю площу: вступ на сильну долю і рівний крок навіть у тиші." onNext={() => onDone({})}/>;
  const lamps = r.id === 'entry' || r.id === 'lit' || (phase === 'play' && plan.current && beat < plan.current.from);
  return <div className="fest-act-body w1-number">
    <Stages current={round} total={VERTEP_ROUNDS.length}/>
    <Procession beat={beat} bar={bar} lamps={lamps} moving={phase === 'play'}/>
    <OwnTune carol={carol}/>
    <p className="fest-round"><strong>{r.title}.</strong> {r.text}</p>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={start}>{round === 0 ? '▶ Дзвони відбивають такт' : `▶ ${r.title}`}</button>}
    {phase === 'wait' && <button type="button" className="fest-join w1-baton" onPointerDown={e => { e.preventDefault(); baton(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); baton(); } }}>Вступ!</button>}
    {phase === 'play' && r.id !== 'entry' && <button type="button" className="fest-tambourine" onPointerDown={e => { e.preventDefault(); tap(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } }} aria-label="Святковий бубон: удар">
      <span aria-hidden="true">{hits}</span>
    </button>}
    {phase === 'play' && r.id !== 'entry' && plan.current && beat < plan.current.from && <Status>Рахунок: вступай з першою долею музики.</Status>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 4 · «Передзвін трьох дзвонів» ─────────

function Belfry({swing, labels}) {
  return <svg className="w1-belfry" viewBox="0 0 320 170" role="img" aria-label="Дзвіниця з трьома дзвонами">
    <path d="M30 168 V60 L160 12 L290 60 V168" className="w1-belfry-wall"/>
    <path d="M44 64 H276" className="w1-beam"/>
    {[90, 160, 230].map((x, i) => <g key={x} className={`w1-bell${swing[i] ? ' is-ringing' : ''}`} style={{transformOrigin: `${x}px 64px`}}>
      <line x1={x} y1={64} x2={x} y2={76} className="w1-pole"/>
      <path d={`M${x - 26 + i * 3} 128 Q${x - 22} 80 ${x} 76 Q${x + 22} 80 ${x + 26 - i * 3} 128 Z`} className="w1-bell-body"/>
      <circle cx={x} cy={134} r={6} className="w1-bell-tongue"/>
      {labels?.[i] && <text x={x} y={158} className="w1-bell-label">{labels[i]}</text>}
    </g>)}
  </svg>;
}

export function BellsAct({audio, role, seed, onDone}) {
  const mixer = useEnsemble(audio);
  const riddles = useMemo(() => W.bellRiddles(seed, 4), [seed]);
  const builds = useMemo(() => W.bellBuilds(seed), [seed]);
  const [part, setPart] = useState('riddle');
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [message, setMessage] = useState(null);
  const [placed, setPlaced] = useState({});
  const [swing, setSwing] = useState([false, false, false]);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const bpm = 72 * role.tempo, spb = 60 / bpm;
  const ring = events => {
    timers.current.forEach(clearTimeout);
    timers.current = [0, 0.75, 1.5].map((b, i) => setTimeout(() => { setSwing(s => s.map((v, k) => k === i || v)); }, b * spb * 1000));
    timers.current.push(setTimeout(() => setSwing([true, true, true]), 2.5 * spb * 1000), setTimeout(() => setSwing([false, false, false]), 4.6 * spb * 1000));
    return mixer.start({bpm, tracks: [{id: 'bells', events}]});
  };
  const riddle = riddles[index];
  const build = builds[index];
  async function listenRiddle() { setMessage(null); await ring(riddle.events); setPhase('answer'); }
  function answerRiddle(mode) {
    if (mode !== riddle.mode) { setMessage({tone: 'try', text: 'Прислухайся до середнього дзвона: у світлому мажорі він вищий, у таємничому мінорі — на пів тону нижчий.'}); return; }
    mixer.stop();
    if (index + 1 < riddles.length) { setIndex(index + 1); setPhase('ready'); setMessage({tone: 'good', text: mode === 'major' ? 'Так, світлий мажор.' : 'Так, таємничий мінор.'}); return; }
    setPart('build'); setIndex(0); setPhase('ready');
    setMessage({tone: 'good', text: 'Чотири передзвони вгадано! Тепер збудуй власний.'});
  }
  const triadOf = (b, p) => [b.root, p.middle ?? null, p.top ?? null].filter(Boolean);
  function preview(midi, slot) {
    const notes = slot === 'middle' ? [build.root, midi] : [build.root, placed.middle, midi];
    ring(W.chime(notes.length === 3 ? notes : [notes[0], notes[1], notes[1]]).filter((e, i) => notes.length === 3 || i !== 2));
  }
  function place(midi, slot) {
    const right = build[slot].answer;
    if (midi !== right) {
      setMessage({tone: 'try', text: slot === 'middle'
        ? `Цей дзвін не дає ${build.mode === 'major' ? 'світлого мажору' : 'таємничого мінору'}. Послухай варіанти разом із нижнім дзвоном.`
        : 'Верхній дзвін звучить напружено. Шукай той, що зливається з нижнім у спокійну квінту.'});
      return;
    }
    const next = {...placed, [slot]: midi};
    setPlaced(next);
    if (slot === 'middle') { setMessage({tone: 'good', text: 'Середній дзвін на місці. Тепер верхній.'}); return; }
    ring(W.chime(triadOf(build, next)));
    if (index + 1 < builds.length) {
      setMessage({tone: 'good', text: `Твій ${build.mode === 'major' ? 'мажорний' : 'мінорний'} передзвін звучить над площею!`});
      setTimeout(() => { setIndex(index + 1); setPlaced({}); }, 1800);
    } else setTimeout(() => setPhase('done'), 2200);
  }
  if (phase === 'done') return <Done text="Ти розрізняєш світлий мажор і таємничий мінор і сам будуєш святковий тризвук із трьох дзвонів." onNext={() => onDone({})}/>;
  return <div className="fest-act-body w1-number">
    <Stages current={part === 'riddle' ? index : riddles.length + index} total={riddles.length + builds.length}/>
    <Belfry swing={swing} labels={part === 'build' ? [M.noteName(build.root), placed.middle ? M.noteName(placed.middle) : '?', placed.top ? M.noteName(placed.top) : '?'] : null}/>
    {part === 'riddle' && <>
      <p className="fest-round">Передзвін {index + 1} із {riddles.length}: світлий мажор чи таємничий мінор?</p>
      {phase === 'ready' && <button type="button" className="primary fest-big" onClick={listenRiddle}>▶ Дзвони дзвонять</button>}
      {phase === 'answer' && <>
        <div className="fest-choices">
          <button type="button" className="fest-choice" onClick={() => answerRiddle('major')}>Світлий · мажор</button>
          <button type="button" className="fest-choice" onClick={() => answerRiddle('minor')}>Таємничий · мінор</button>
        </div>
        <button type="button" className="quiet" onClick={listenRiddle}>↺ Ще раз</button>
      </>}
    </>}
    {part === 'build' && <>
      <p className="fest-round">Збудуй {build.mode === 'major' ? 'світлий мажорний' : 'таємничий мінорний'} передзвін від дзвона {M.noteName(build.root)}.</p>
      {['middle', 'top'].filter(slot => slot === 'middle' || placed.middle).filter(slot => !placed[slot]).slice(0, 1).map(slot => <div key={slot} className="fest-options">
        {build[slot].options.map((m, i) => <article key={m} className="fest-option">
          <button type="button" className="quiet" onClick={() => preview(m, slot)}>▶ {slot === 'middle' ? 'Середній' : 'Верхній'} дзвін {i + 1}</button>
          <button type="button" className="secondary" onClick={() => place(m, slot)}>Повісити дзвін {i + 1}</button>
        </article>)}
      </div>)}
    </>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 5 · «Луна в зимовому лісі» ─────────

function WinterForest({motif, shown, played, active}) {
  const n = motif.length;
  const pts = motif.map((m, i) => ({x: 40 + i * (240 / Math.max(1, n - 1)), y: 112 - (m - 60) * 6}));
  return <svg className="w1-forest" viewBox="0 0 320 180" role="img" aria-label="Зимовий ліс: слід луни на небі показує висоту звуків">
    {pts.map((p, i) => {
      const on = i === active || i < played;
      return <g key={i} className={`w1-echo-point${on ? ' is-on' : ''}${shown ? ' is-shown' : ''}`}>
        {i > 0 && <line x1={pts[i - 1].x} y1={pts[i - 1].y} x2={p.x} y2={p.y}/>}
        <circle cx={p.x} cy={p.y} r={on ? 7 : 5}/>
      </g>;
    })}
    {[20, 70, 120, 180, 230, 285].map((x, i) => <path key={x} d={`M${x} ${178} L${x + 16} ${130 - (i % 3) * 8} L${x + 32} 178 Z`} className="w1-fir"/>)}
    <path d="M0 172 Q160 160 320 172 V180 H0 Z" className="w1-snow"/>
  </svg>;
}

export function ForestAct({audio, role, seed, onDone}) {
  const mixer = useEnsemble(audio);
  const motifs = useMemo(() => W.forestMotifs(seed, W.FOREST_LENGTHS[role.id] ?? W.FOREST_LENGTHS.soloist), [seed, role]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('ready');
  const [played, setPlayed] = useState([]);
  const [lit, setLit] = useState(null);
  const [message, setMessage] = useState(null);
  const [endAt, setEndAt] = useState(null);
  const bpm = 80 * role.tempo;
  const m = motifs[round];
  const beat = useBeat(mixer, phase === 'listen');
  useAtBeat(mixer, endAt, () => setPhase(p => (p === 'listen' ? 'answer' : p)));
  async function listen() {
    setPlayed([]); setMessage(null); setPhase('listen');
    await mixer.start({bpm, keys: W.FOREST_KEYS, tracks: [{id: 'motif', events: m.events}]});
    setEndAt({beat: m.midis.length * 0.75 + 0.4});
  }
  function play(midi) {
    if (phase !== 'answer') return;
    mixer.play(midi, {dur: 0.8});
    mixer.play(midi + 12, {dur: 0.8, vel: 0.3});
    flash(setLit, midi);
    const next = [...played, midi];
    const verdict = M.echoCheck(next, m.midis);
    setPlayed(next);
    if (verdict === 'wrong') { setPhase('again'); setMessage({tone: 'try', text: 'Луна заблукала між ялинами. Послухай мотив ще раз.'}); setTimeout(listen, 1400); }
    else if (verdict === 'done') {
      if (round + 1 >= motifs.length) { setTimeout(() => setPhase('done'), 700); return; }
      setMessage({tone: 'good', text: `Ліс відповів луною! Наступний мотив: ${motifs[round + 1].midis.length} звуків.`});
      setTimeout(() => { setRound(round + 1); setPlayed([]); setPhase('ready'); }, 900);
    }
  }
  if (phase === 'done') return <Done text="П'ять мотивів дзвонів, від чотирьох до шести звуків, і луна повернула кожен." onNext={() => onDone({})}/>;
  const active = phase === 'listen' && beat >= 0 ? Math.floor(beat / 0.75) : -1;
  return <div className="fest-act-body w1-number">
    <Stages current={round} total={motifs.length} label="Мотив"/>
    <WinterForest motif={m.midis} shown={role.hintFirst || phase === 'listen'} played={played.length} active={active}/>
    <p className="fest-round">Мотив дзвонів із {m.midis.length} звуків</p>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={listen}>▶ Дзвони в лісі</button>}
    {phase === 'listen' && <Status>Слухай і запам'ятовуй слід луни…</Status>}
    {phase === 'answer' && <Status tone="info">Поверни луну: заграй мотив на клавішах.</Status>}
    <WoodKeys keys={W.FOREST_KEYS} onPlay={play} disabled={phase !== 'answer'} lit={lit}/>
    {phase === 'answer' && <button type="button" className="quiet" onClick={listen}>↺ Послухати мотив ще раз</button>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 6 · «Двоголосий спів громади» ─────────

function ChoirRows({state, cue}) {
  return <svg className={`w1-choir${cue ? ' is-cue' : ''}`} viewBox="0 0 320 190" role="img" aria-label="Громада співає двома голосами: верхній ряд і нижній ряд">
    {[['upper', 30, 'Верхній голос · мелодія'], ['lower', 114, 'Нижній голос · опора']].map(([id, y, label]) => <g key={id} className={`w1-row${state?.[id] ? ' is-on' : ''}`}>
      {Array.from({length: 6}, (_, i) => <g key={i} transform={`translate(${40 + i * 44} ${y})`}>
        <circle r={10} cy={0}/><path d="M-14 36 Q0 6 14 36 Z"/>
      </g>)}
      <text x={160} y={y + 54} className="w1-row-label">{label}</text>
    </g>)}
  </svg>;
}

export function ChoirAct({audio, timelines, role, seed, onDone}) {
  const carol = W.carolFor(timelines, 'UA08');
  const mixer = useEnsemble(audio);
  const voices = useMemo(() => W.twoVoices(carol.timeline), [carol.timeline]);
  const [attempt, setAttempt] = useState(0);
  const changes = useMemo(() => W.choirChanges(seed + attempt * 11, {count: 6, start: 4, every: 4}), [seed, attempt]);
  const [phase, setPhase] = useState('ready');
  const [current, setCurrent] = useState(-1);
  const [answers, setAnswers] = useState({});
  const [state, setState] = useState({upper: true, lower: true});
  const [message, setMessage] = useState(null);
  const applied = useRef(-1);
  const bpm = 96 * role.tempo * 0.9;
  const end = changes.at(-1).beat + 4;
  const beat = useBeat(mixer, phase === 'play');
  useEffect(() => {
    if (phase !== 'play') return;
    const next = applied.current + 1;
    if (next < changes.length && beat >= changes[next].beat - 0.02) {
      const c = changes[next];
      mixer.setGain(c.voice, c.on ? 1 : 0, 0.06);
      applied.current = next;
      setCurrent(next);
      setMessage(null);
    }
    if (beat >= end) {
      mixer.stop();
      const right = changes.filter((c, i) => answers[i] === c.voice).length;
      setState({upper: true, lower: true});
      setPhase(right >= changes.length - 1 ? 'done' : 'retry');
      if (right < changes.length - 1) setMessage({tone: 'try', text: `Почуто ${right} із ${changes.length} змін. Мелодія — вгорі, ясна й рухлива; опора — нижче, спокійніша. Спробуймо ще раз.`});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, phase]);
  async function start() {
    applied.current = -1; setCurrent(-1); setAnswers({}); setMessage(null); setState({upper: true, lower: true});
    const loop = voices.length;
    await mixer.start({bpm, tracks: [{id: 'upper', events: voices.upper, loop}, {id: 'lower', events: voices.lower, loop},
      {id: 'drone', events: [{beat: 0, dur: 1.9, midi: 50, vel: 0.2}], loop: 2}]});
    setPhase('play');
  }
  function answer(voice) {
    if (phase !== 'play' || current < 0 || answers[current] != null) return;
    const c = changes[current];
    setAnswers(a => ({...a, [current]: voice}));
    setState(s => ({...s, [c.voice]: c.on}));
    setMessage(voice === c.voice
      ? {tone: 'good', text: `Так: ${c.voice === 'upper' ? 'верхній голос' : 'нижній голос'} ${c.on ? 'вступив знову' : 'замовк'}.`}
      : {tone: 'try', text: `Цього разу ${c.on ? 'вступив' : 'замовк'} ${c.voice === 'upper' ? 'верхній голос, мелодія' : 'нижній голос, опора'}.`});
  }
  if (phase === 'done') return <Done text="Ти стежиш за обома голосами громади одночасно й чуєш, хто вступає, а хто замовкає." onNext={() => onDone({})}/>;
  const waiting = phase === 'play' && current >= 0 && answers[current] == null;
  return <div className="fest-act-body w1-number">
    <Stages current={Math.max(0, Object.keys(answers).length)} total={changes.length} label="Зміна"/>
    <ChoirRows state={phase === 'play' ? state : {upper: true, lower: true}} cue={waiting}/>
    <OwnTune carol={carol}/>
    {(phase === 'ready' || phase === 'retry') && <button type="button" className="primary fest-big" onClick={() => { if (phase === 'retry') setAttempt(a => a + 1); start(); }}>{phase === 'retry' ? 'Заспівати ще раз' : '▶ Громада співає'}</button>}
    {phase === 'play' && <>
      <Status tone={waiting ? 'info' : undefined}>{waiting ? 'Щось змінилося! Який голос?' : 'Слухай обидва голоси й чекай на зміну…'}</Status>
      <div className="fest-choices">
        <button type="button" className="fest-choice" disabled={!waiting} onClick={() => answer('upper')}>Верхній голос</button>
        <button type="button" className="fest-choice" disabled={!waiting} onClick={() => answer('lower')}>Нижній голос</button>
      </div>
    </>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 7 · «Репетиція святкового ансамблю» ─────────

export function EnsembleFixAct({audio, timelines, role, seed, onDone}) {
  const carol = W.carolFor(timelines, 'UA08');
  const tl = carol.timeline;
  const mixer = useEnsemble(audio);
  const rounds = 3;
  const [round, setRound] = useState(0);
  const data = useMemo(() => M.rehearsalRound(tl, {notes: role.hintFirst ? 8 : 12, seed: seed + round * 17, options: role.options}), [tl, role, seed, round]);
  const [step, setStep] = useState('find');
  const [message, setMessage] = useState(null);
  const [playing, setPlaying] = useState(false);
  const beat = useBeat(mixer, playing);
  const bpm = 96 * role.tempo * 0.85;
  useEffect(() => { if (playing && beat > data.length + 0.5) { setPlaying(false); mixer.stop(); } }, [beat, playing, data, mixer]);
  const support = useMemo(() => tl.events.filter(e => e.layer === '2' && e.startBeat < data.length).map(e => ({beat: e.startBeat, dur: e.endBeat - e.startBeat, midi: e.midi, vel: 0.36})), [tl, data]);
  async function play(events) { await mixer.start({bpm, tracks: [{id: 'p', events}, {id: 'support', events: support}]}); setPlaying(true); }
  const fixWith = m => data.phrase.map((e, i) => (i === data.index ? {...e, midi: m} : e));
  function tapBead(i) {
    if (step !== 'find') return;
    if (i !== data.index) { setMessage({tone: 'try', text: 'Цей звук співає правильно. Послухай партію ще раз і стеж за стрічкою.'}); return; }
    setStep('fix'); setMessage({tone: 'good', text: 'Знайдено! Тепер постав правильну ноту.'});
  }
  function choose(m) {
    if (m !== data.right) { setMessage({tone: 'try', text: 'Ще не та нота: послухай варіанти разом із фразою.'}); return; }
    play(data.phrase);
    if (round + 1 >= rounds) { setStep('done'); return; }
    setMessage({tone: 'good', text: 'Виправлено! Ансамбль звучить чисто. Наступна фраза…'});
    setTimeout(() => { setRound(round + 1); setStep('find'); setMessage(null); }, 2200);
  }
  if (step === 'done') return <Done text="Три фрази виправлено: ансамбль готовий до вечірнього концерту." onNext={() => onDone({})}/>;
  const lo = Math.min(...data.phrase.map(e => e.midi)) - 2, hi = Math.max(...data.phrase.map(e => e.midi)) + 2;
  const shown = playing && beat >= 0 ? data.phrase.findIndex(e => beat >= e.beat && beat < e.beat + e.dur) : -1;
  return <div className="fest-act-body w1-number">
    <Stages current={round} total={rounds} label="Фраза"/>
    <OwnTune carol={carol}/>
    <div className="fest-ribbon w1-strip" role="group" aria-label="Стрічка мелодії: торкнися звука, що сфальшивив">
      {data.phrase.map((e, i) => {
        const midi = step === 'find' ? data.withWrong[i].midi : e.midi;
        return <button key={i} type="button" className={`fest-bead${shown === i ? ' is-on' : ''}${step === 'fix' && i === data.index ? ' is-picked' : ''}`} disabled={step !== 'find'} onClick={() => tapBead(i)}
          aria-label={`Звук ${i + 1}`} style={{'--w': e.dur, '--h': ((midi - lo) / (hi - lo)).toFixed(2)}}><i aria-hidden="true"/></button>;
      })}
    </div>
    {step === 'find' && <button type="button" className="primary fest-big" onClick={() => play(data.withWrong)}>▶ Ансамбль репетирує</button>}
    {step === 'fix' && <div className="fest-options">
      {data.candidates.map((m, i) => <article key={m} className="fest-option">
        <button type="button" className="quiet" onClick={() => play(fixWith(m))}>▶ Варіант {i + 1}</button>
        <button type="button" className="secondary" onClick={() => choose(m)}>Поставити варіант {i + 1}</button>
      </article>)}
    </div>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </div>;
}

// ───────── 8 · «Великий вечірній БІС площі!» ─────────

export function SquareEncoreAct({audio, timelines, role, onDone}) {
  const carol = W.carolFor(timelines, 'UA08');
  const mixer = useEnsemble(audio);
  const loop = useMemo(() => W.squareEncoreLoop(carol.timeline), [carol.timeline]);
  const [phase, setPhase] = useState('ready');
  const [lit, setLit] = useState(null);
  const [saved, setSaved] = useState(null);
  const notes = useRef([]);
  const beat = useBeat(mixer, phase === 'play' || phase === 'replay');
  const bpm = 96 * role.tempo * 0.9;
  const cycles = 3;
  useEffect(() => {
    if (phase === 'play' && beat >= cycles * loop.length) {
      mixer.stop();
      const solo = {bpm, notes: notes.current.slice(0, 200), loop: {length: loop.length, events: loop.events}, at: new Date().toISOString(), scene: 'square'};
      setSaved(solo); setPhase('done');
      onDone({solo}, true);
    }
    if (phase === 'replay' && saved && beat >= Math.max(loop.length, Math.ceil((saved.notes.at(-1)?.beat ?? 0) + 2))) { mixer.stop(); setPhase('done'); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, phase]);
  async function start() {
    notes.current = [];
    await mixer.start({bpm, keys: W.SQUARE_ENCORE_KEYS, tracks: [{id: 'acc', events: loop.events, loop: loop.length}]});
    setPhase('play');
  }
  async function replay() {
    const mine = saved.notes.map(n => ({beat: n.beat, dur: 0.9, midi: n.midi, vel: 0.72}));
    await mixer.start({bpm, tracks: [{id: 'acc', events: loop.events, loop: loop.length}, {id: 'mine', events: mine}]});
    setPhase('replay');
  }
  function play(m) {
    if (phase !== 'play') return;
    const b = mixer.play(m, {grid: 0.25, dur: 0.9, vel: 0.72});
    if (b != null) notes.current.push({beat: Math.round(b * 4) / 4, midi: m});
    flash(setLit, m, 200);
  }
  const left = phase === 'play' ? Math.max(0, cycles - Math.floor(Math.max(0, beat) / loop.length)) : null;
  return <div className="fest-act-body w1-number">
    <div className="fest-sparkles w1-fireworks" aria-hidden="true">{(phase === 'play' || phase === 'replay') && Array.from({length: 10}, (_, i) => <i key={i} style={{'--i': i}}/>)}</div>
    <OwnTune carol={carol}/>
    <p className="fest-note">Клавіші налаштовані на лад колядки (ре мінорна пентатоніка): кожен звук пасує до супроводу, тож помилитися неможливо.</p>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={start}>▶ Площа просить БІС!</button>}
    {phase === 'play' && <Status>Імпровізуй! Ще {left} {left === 1 ? 'коло' : 'кола'} супроводу.</Status>}
    {phase === 'replay' && <Status>Звучить твоя мелодія разом із площею…</Status>}
    <WoodKeys keys={W.SQUARE_ENCORE_KEYS} onPlay={play} disabled={phase !== 'play'} lit={lit}/>
    {phase === 'done' && <div className="fest-done" role="status">
      <span className="fest-done-star" aria-hidden="true">✦</span>
      <p>{saved?.notes.length ? `Оплески площі! Твою мелодію з ${saved.notes.length} звуків збережено.` : 'Оплески площі! Наступного разу спробуй зіграти кілька звуків.'}</p>
      <div className="fest-actions">
        {saved?.notes.length > 0 && <button type="button" className="secondary" onClick={replay}>▶ Послухати свою мелодію</button>}
        <button type="button" className="secondary" onClick={start}>Зіграти ще раз</button>
      </div>
    </div>}
  </div>;
}

// ───────── «Святкова скринька дня» ─────────

function GuessCarol({challenge, timelines, audio, onWin}) {
  const mixer = useEnsemble(audio);
  const [message, setMessage] = useState(null);
  const [won, setWon] = useState(false);
  const tl = timelines[challenge.carol];
  const opening = useMemo(() => tl && W.carolOpening(tl, challenge.notes), [tl, challenge]);
  const options = challenge.options.filter(o => timelines[o.id]);
  const bpm = {UA01: 108, UA07: 65, UA08: 96}[challenge.carol] ?? 90;
  if (!opening) return null;
  const listen = () => mixer.start({bpm, tracks: [{id: 'tune', events: opening}]});
  function choose(id) {
    if (won) return;
    if (id !== challenge.carol) { setMessage({tone: 'try', text: 'Не ця. Послухай ще раз, як рухається мелодія на початку.'}); return; }
    setWon(true);
    mixer.start({bpm, tracks: [{id: 'tune', events: W.carolOpening(tl, challenge.notes + 6)}]});
    setMessage({tone: 'good', text: `Так, це ${options.find(o => o.id === id).label}!`});
    onWin();
  }
  return <>
    <button type="button" className="primary fest-big" onClick={listen}>▶ Перші {challenge.notes} нот</button>
    <div className="fest-choices is-many">{options.map(o => <button key={o.id} type="button" className="fest-choice" onClick={() => choose(o.id)}>{o.label}</button>)}</div>
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </>;
}

function CatchTempo({challenge, audio, onWin}) {
  const mixer = useEnsemble(audio);
  const [phase, setPhase] = useState('ready');
  const [message, setMessage] = useState(null);
  const taps = useRef([]);
  const beat = useBeat(mixer, phase === 'tap' || phase === 'bells');
  const lead = 4, count = 6;
  useEffect(() => {
    if (phase === 'bells' && beat >= lead - 0.5) setPhase('tap');
    if (phase === 'tap' && beat >= lead + count + 0.3) {
      mixer.stop();
      const r = scoreTaps(taps.current.filter(b => b > lead - 0.5), W.pulseTargets(lead, count), 1);
      if (r.good) { setPhase('won'); setMessage({tone: 'good', text: 'Точно в темпі дзвіночків!'}); onWin(); }
      else {
        setPhase('ready');
        setMessage({tone: 'try', text: r.missed ? `Пропущено дотиків: ${r.missed}. Продовжуй крок, щойно дзвіночки замовкнуть.` : r.extras ? `Зайвих дотиків: ${r.extras}. Один дотик на кожен крок.` : r.tempo === 'fast' ? 'Крок поспішав. Дзвіночки йшли спокійніше.' : r.tempo === 'slow' ? 'Крок сповільнювався. Тримай темп дзвіночків.' : 'Крок був нерівний. Спробуй ще раз.'});
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat, phase]);
  async function start() {
    taps.current = []; setMessage(null);
    await mixer.start({bpm: challenge.bpm, keys: [84, 88], tracks: [{id: 'bells', events: Array.from({length: lead}, (_, b) => ({beat: b, dur: 0.6, midi: b ? 84 : 88, vel: 0.5}))}]});
    setPhase('bells');
  }
  function tap() {
    if (phase !== 'tap' && phase !== 'bells') return;
    taps.current.push(mixer.beatNow());
    mixer.play(84, {dur: 0.3, vel: 0.35});
  }
  return <>
    {phase === 'ready' && <button type="button" className="primary fest-big" onClick={start}>▶ Дзвіночки</button>}
    {(phase === 'bells' || phase === 'tap') && <button type="button" className="fest-tambourine" onPointerDown={e => { e.preventDefault(); tap(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } }} aria-label="Дзвіночок: дотик">
      <span aria-hidden="true">🔔</span>
    </button>}
    {phase === 'bells' && <Status>Слухай темп…</Status>}
    {phase === 'tap' && <Status tone="info">Продовжуй сам: 6 дотиків.</Status>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </>;
}

function FixNote({challenge, timelines, audio, onWin}) {
  const tl = timelines[challenge.carol];
  const mixer = useEnsemble(audio);
  const data = useMemo(() => tl && M.rehearsalRound(tl, {notes: 8, seed: challenge.seed, options: 3}), [tl, challenge]);
  const [step, setStep] = useState('find');
  const [message, setMessage] = useState(null);
  const bpm = {UA01: 108, UA07: 65, UA08: 96}[challenge.carol] ?? 90;
  if (!data) return null;
  const first = data.phrase[0].beat;
  const shift = events => events.map(e => ({...e, beat: e.beat - first}));
  const play = events => mixer.start({bpm: bpm * 0.9, tracks: [{id: 'p', events: shift(events)}]});
  return <>
    <div className="fest-ribbon" role="group" aria-label="Стрічка мелодії">
      {data.phrase.map((e, i) => <button key={i} type="button" className={`fest-bead${step === 'fix' && i === data.index ? ' is-picked' : ''}`} disabled={step !== 'find'} aria-label={`Звук ${i + 1}`} style={{'--w': e.dur}}
        onClick={() => { if (i === data.index) { setStep('fix'); setMessage({tone: 'good', text: 'Знайдено! Тепер постав правильну ноту.'}); } else setMessage({tone: 'try', text: 'Цей звук правильний. Послухай ще раз.'}); }}/>)}
    </div>
    {step === 'find' && <button type="button" className="primary fest-big" onClick={() => play(data.withWrong)}>▶ Мелодія з помилкою</button>}
    {step === 'fix' && <div className="fest-options">{data.candidates.map((m, i) => <article key={m} className="fest-option">
      <button type="button" className="quiet" onClick={() => play(data.phrase.map((e, k) => (k === data.index ? {...e, midi: m} : e)))}>▶ Варіант {i + 1}</button>
      <button type="button" className="secondary" onClick={() => { if (m === data.right) { setStep('won'); play(data.phrase); setMessage({tone: 'good', text: 'Мелодія знову звучить правильно!'}); onWin(); } else setMessage({tone: 'try', text: 'Ще не та нота. Порівняй варіанти.'}); }}>Поставити {i + 1}</button>
    </article>)}</div>}
    {message && <Status tone={message.tone}>{message.text}</Status>}
  </>;
}

/** The daily box: a fresh quick challenge on every visit and after every win. */
export function FestiveBox({day, audio, timelines, onWin}) {
  const [n, setN] = useState(() => Math.floor(Math.random() * 1000));
  const [wins, setWins] = useState(0);
  const [won, setWon] = useState(false);
  const available = W.CAROLS.map(c => c.id).filter(id => timelines[id]);
  const challenge = W.boxChallenge(day, n, available);
  const Kind = {guess: GuessCarol, tempo: CatchTempo, fix: FixNote}[challenge.kind];
  const win = () => { setWon(true); setWins(w => w + 1); onWin(); };
  return <div className="w1-box">
    <div className={`w1-box-lid${won ? ' is-open' : ''}`} aria-hidden="true"><i/><b/></div>
    <span className="fest-eyebrow">Виклик {wins + 1}{wins ? ` · відкрито сьогодні: ${wins}` : ''}</span>
    <h2>{challenge.title}</h2>
    <p className="fest-act-text">{challenge.text}</p>
    <div className="fest-act-body" key={`${n}`}><Kind challenge={challenge} audio={audio} timelines={timelines} onWin={win}/></div>
    <div className="fest-actions"><button type="button" className={won ? 'primary' : 'secondary'} onClick={() => { setN(v => v + 1); setWon(false); }}>{won ? 'Відкрити наступний виклик' : 'Інший виклик'}</button></div>
  </div>;
}

export const WEEK_ONE_ACTS = {
  'square.star': StarAct, 'square.echo': WindowEchoAct, 'square.procession': VertepAct, 'square.bells': BellsAct,
  'square.forest': ForestAct, 'square.choir': ChoirAct, 'square.rehearsal': EnsembleFixAct, 'square.encore': SquareEncoreAct
};
