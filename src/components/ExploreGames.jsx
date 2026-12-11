// Explore → Games: Звуковий маршрут, Не загуби пульс, Звукове меморі, Музичний детектив.
// Flow of every game: card → rules of the chosen level and a short demo on demand → rounds →
// result with a concrete description, a record (only if real) and a next step → «Зіграти ще» / «До ігор».
// Resume keeps the seed and the answers; no lives, no timer, no course XP.

import {useCallback, useEffect, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {newSeed} from '../explore/random.js';
import {
  GAME_SCHEMA, LEVELS, TRAIL, PULSE, MEMORY, DETECTIVE,
  trailRounds, scoreTrail, melodyScore, pulseRound, scorePulseRound, scorePulse,
  memoryDeck, sameSound, motifScore, detectiveRounds, detectiveScores, detectiveDifference, detectiveExplanation
} from '../explore/games.js';
import {usePlayer} from '../explore/use-player.js';
import {gameScene, gameDemo} from '../explore/game-art.js';
import {artImage, GAME_ART} from '../design/art-v7.js';
import {trailRoute, pulseLanes, melodyStaff} from '../explore/game-views.js';

export const GAMES = ['trail', 'pulse', 'memory', 'detective'];
// The painted cover of each game (public/art/v7): the trail is the «route».
const GAME_KEY = {trail: 'route', pulse: 'pulse', memory: 'memory', detective: 'detective'};
// Three or four words per card; the longer rules live inside each game.
const GAME_TAGLINES = {trail: 'Піднімайся звуковими кроками', pulse: 'Лови рівний пульс', memory: 'Знайди пару звуків', detective: 'Знайди змінену ноту'};
export const recordKey = level => `${level}@${GAME_SCHEMA}`;

/** How two results compare, and how a record is shown on the card. */
export const RECORD = {
  trail: {better: (a, b) => a.routes > b.routes || (a.routes === b.routes && a.transitions > b.transitions), show: r => t('explore.games.trail.recordValue', r)},
  pulse: {better: (a, b) => (a.points ?? 0) > (b.points ?? 0), show: r => t('explore.games.pulse.recordValue', {points: r.points ?? r.hits ?? 0, of: r.of ?? 8})},
  memory: {better: (a, b) => a.moves < b.moves, show: r => t('explore.games.memory.recordValue', r)},
  detective: {better: (a, b) => a.found > b.found, show: r => t('explore.games.detective.recordValue', {found: r.found, rounds: r.rounds ?? 5})}
};

export default function ExploreGames({game, explore, changed, services, go}) {
  if (!game || !GAMES.includes(game)) return <GameList explore={explore} go={go}/>;
  return <GameRunner key={game} game={game} explore={explore} changed={changed} services={services} go={go}/>;
}

function GameList({explore, go}) {
  const games = explore.read().games;
  return <>
    <header className="explore-head compact">
      <h1>{t('explore.entries.games.title')}</h1>
      <p>{t('explore.games.intro')}</p>
    </header>
    <div className="game-cards">
      {GAMES.map(id => {
        const records = games[id]?.records || {};
        const best = LEVELS.map(l => records[recordKey(l.id)] && `${l.label}: ${RECORD[id].show(records[recordKey(l.id)])}`).filter(Boolean);
        const legacy = !best.length && LEVELS.some(l => records[l.id]);
        const live = games[id]?.session?.schema === GAME_SCHEMA && !games[id].session.done;
        return <article key={id} className={`game-card game-${id}`}>
          <div className="game-card-art is-painted" aria-hidden="true"><img {...artImage(GAME_ART[GAME_KEY[id]], '(max-width: 700px) 100vw, 420px')} alt="" loading="lazy" decoding="async"/></div>
          <h2>{t(`explore.games.${id}.title`)}</h2>
          <p className="game-tagline">{GAME_TAGLINES[id]}</p>
          <small>{best.length ? best.join(' · ') : legacy ? t('explore.games.legacyRecord') : t('explore.games.noRecord')}</small>
          <button className="primary" onClick={() => go(`game:${id}`)}>{live ? t('explore.games.resume') : t('explore.games.open')}</button>
        </article>;
      })}
    </div>
  </>;
}

/** Rules of the selected level, so the preview always shows what this level asks. */
function levelRules(game, level) {
  if (game === 'trail') return t('explore.games.trail.rules', {rounds: TRAIL.rounds, n: TRAIL.transitions[level]});
  if (game === 'pulse') {
    const [a, , c] = PULSE.tempi[level];
    return t('explore.games.pulse.rules', {rounds: PULSE.rounds, from: a, to: c, support: t(`explore.games.pulse.support.${PULSE.support[level]}`)});
  }
  if (game === 'memory') return t('explore.games.memory.rules', {pairs: MEMORY.pairs[level]});
  const [s1, s2] = DETECTIVE.shift[level];
  return t('explore.games.detective.rules', {rounds: DETECTIVE.rounds, n: DETECTIVE.length[level], from: s1, to: s2});
}

function GameRunner({game, explore, changed, services, go}) {
  const stored = explore.read().games[game]?.session;
  // Sessions from the earlier rules would rebuild different material: close them, keep records.
  const saved = stored?.schema === GAME_SCHEMA && !stored.done ? stored : null;
  useEffect(() => { if (stored && !saved) { explore.clearSession(game); changed(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [session, setSession] = useState(null);
  const [level, setLevel] = useState(saved?.level || 'easy');
  const update = next => { setSession(next); if (next && !next.done) explore.saveSession(game, next); else explore.clearSession(game); changed(); };
  const fresh = lvl => ({schema: GAME_SCHEMA, seed: newSeed(), level: lvl, round: 0, answers: [], done: false});
  const finish = (next, result) => {
    const {isNew, first} = explore.recordBest(game, recordKey(next.level), result, RECORD[game].better);
    update({...next, done: true, result, isNew, first});
  };

  let body;
  if (!session) body = <div className="game-start">
    <GameDemo game={game} services={services}/>
    <fieldset className="level-picker"><legend>{t('explore.games.level')}</legend>
      {LEVELS.map(l => <label key={l.id}><input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)}/>{l.label}</label>)}
    </fieldset>
    <p className="game-rules" aria-live="polite">{levelRules(game, level)}</p>
    <div className="trainer-actions">
      {saved && saved.level === level
        ? <><button className="primary" onClick={() => setSession(saved)}>{t('explore.games.resume')}</button>
          <button className="secondary" onClick={() => update(fresh(level))}>{t('explore.games.newGame')}</button></>
        : <button className="primary" onClick={() => update(fresh(level))}>{t('explore.games.start')}</button>}
    </div>
  </div>;
  else if (session.done) body = <GameResult game={game} session={session} again={() => update(fresh(session.level))} toGames={() => go('games')}/>;
  else if (game === 'trail') body = <Trail session={session} update={update} finish={finish} services={services}/>;
  else if (game === 'pulse') body = <Pulse session={session} update={update} finish={finish} services={services}/>;
  else if (game === 'memory') body = <Memory session={session} update={update} finish={finish} services={services}/>;
  else body = <Detective session={session} update={update} finish={finish} services={services}/>;

  return <article className={`game-runner game-${game}`}>
    <figure className="game-stage-art" aria-hidden="true"><img {...artImage(GAME_ART[GAME_KEY[game]], '(max-width: 700px) 100vw, 780px')} alt="" decoding="async"/></figure>
    <header className="explore-head compact">
      <h1>{t(`explore.games.${game}.title`)}</h1>
      <p>{t(`explore.games.${game}.text`)}</p>
    </header>
    {body}
  </article>;
}

/**
 * «Як грати»: the game's scene with a short example on the audio clock. It starts only on
 * «Показати приклад»; the scene step comes from the sounding event, never ahead of the sound.
 */
function GameDemo({game, services}) {
  const demo = gameDemo(game);
  const {play, stop, playing} = usePlayer(services.audio);
  const [step, setStep] = useState(-1);
  if (!demo) return null;
  const run = async () => {
    if (playing) { stop(); setStep(-1); return; }
    setStep(-1);
    await play(demo.score, frame => {
      if (frame.done) return;
      if (demo.beat) { if (frame.elapsed >= 0) setStep(Math.min(11, Math.floor(frame.elapsed / demo.beat))); return; }
      const index = frame.active?.[0];
      if (index !== undefined) setStep(demo.steps[index]);
    });
    setStep(demo.last);
  };
  return <section className="game-demo">
    <div className="game-demo-art" dangerouslySetInnerHTML={{__html: gameScene(game, step)}}/>
    <div className="game-demo-text">
      <h2>{t('explore.games.howTo')}</h2>
      <p>{t(`explore.games.${game}.how`)}</p>
      <button className="secondary" onClick={run}>{playing ? t('explore.games.stopDemo') : '▶ ' + t('explore.games.playDemo')}</button>
    </div>
  </section>;
}

/** A concrete description of this result and one next step; never the same praise for every result. */
function describe(game, r) {
  if (game === 'trail') {
    const lines = [t('explore.games.trail.summary', r)];
    const worst = Object.entries(r.wrong || {}).sort((a, b) => b[1] - a[1])[0];
    lines.push(worst && worst[1] > 0 ? t(`explore.games.trail.advice.${worst[0]}`) : t('explore.games.trail.advice.clean'));
    return lines;
  }
  if (game === 'pulse') {
    const lines = [t('explore.games.pulse.summary', r), t('explore.games.pulse.detail', r)];
    lines.push(r.extra > 2 ? t('explore.games.pulse.advice.extra')
      : r.missed > 2 ? t('explore.games.pulse.advice.missed')
        : r.slow ? t('explore.games.pulse.advice.slow')
          : r.fast ? t('explore.games.pulse.advice.fast')
            : r.early > r.late + 2 ? t('explore.games.pulse.advice.early')
              : r.late > r.early + 2 ? t('explore.games.pulse.advice.late')
                : t('explore.games.pulse.advice.steady'));
    lines.push(t('explore.games.pulse.device'));
    return lines;
  }
  if (game === 'memory') {
    const spare = r.moves - r.pairs;
    return [t('explore.games.memory.summary', r), spare <= Math.ceil(r.pairs / 2) ? t('explore.games.memory.advice.sharp') : t('explore.games.memory.advice.more')];
  }
  return [t('explore.games.detective.summary', r), r.found === r.rounds ? t('explore.games.detective.advice.all')
    : r.found >= r.rounds - 2 ? t('explore.games.detective.advice.most') : t('explore.games.detective.advice.few')];
}

function GameResult({game, session, again, toGames}) {
  const r = session.result;
  return <section className="game-result game-result-festive" aria-labelledby="game-result-title">
    <div className="game-confetti" aria-hidden="true">{Array.from({length: 18}, (_, i) => <i key={i} style={{left: `${(i * 29) % 100}%`, animationDelay: `${(i % 6) * .15}s`, background: ['#8950db', '#e5b85c', '#b08af7', '#f3d27a'][i % 4]}}/>)}</div>
    <span className="game-medal" aria-hidden="true">★</span>
    <h2 id="game-result-title">{t('explore.games.result')} · {LEVELS.find(l => l.id === session.level)?.label}</h2>
    {describe(game, r).map((line, i) => <p key={i} className={i === 0 ? 'game-result-main' : ''}>{line}</p>)}
    {session.isNew && <p className="game-record" role="status">{session.first ? t('explore.games.firstRecord') : t('explore.games.newRecord')}</p>}
    <div className="trainer-actions">
      <button className="primary" onClick={again}>{t('explore.games.again')}</button>
      <button className="secondary" onClick={toGames}>{t('explore.games.toGames')}</button>
    </div>
  </section>;
}

const Progress = ({session, total}) =>
  <p className="game-round">{t('explore.games.round', {n: session.round + 1, total})}</p>;

// ------------------------------------------------------------------ Звуковий маршрут

const ARROW = {1: '↑', '-1': '↓', 0: '='};

function Trail({session, update, finish, services}) {
  const rounds = trailRounds(session.seed, session.level);
  const round = rounds[session.round];
  const checked = session.answers.length > session.round;
  const [draft, setDraft] = useState(() => session.answers[session.round] || []);
  const [cursor, setCursor] = useState(null);
  const [heard, setHeard] = useState(checked);
  const {play, playing} = usePlayer(services.audio);
  const listen = async () => { await play(melodyScore(round.notes)); setHeard(true); };
  const put = dir => {
    if (checked) return;
    setDraft(previous => {
      const next = [...previous];
      if (cursor !== null) next[cursor] = dir;
      else if (next.length < round.answer.length) next.push(dir);
      return next;
    });
    if (cursor !== null) setCursor(null);
  };
  // The first completed route is the answer of this round; it never changes afterwards.
  const check = () => update({...session, answers: [...session.answers, draft]});
  const next = () => {
    setDraft([]); setCursor(null); setHeard(false);
    if (session.round + 1 >= rounds.length) finish(session, scoreTrail(rounds, session.answers));
    else update({...session, round: session.round + 1});
  };
  const given = checked ? session.answers[session.round] : draft;
  const wrong = checked ? round.answer.map((a, i) => (given[i] === a ? -1 : i)).filter(i => i >= 0) : [];
  return <div className="game-play">
    <Progress session={session} total={rounds.length}/>
    <button className="primary" onClick={listen} disabled={playing}>{heard ? t('explore.games.listenAgain') : t('explore.games.listen')}</button>
    <ol className="trail-slots trail-stones" aria-label={t('explore.games.trail.slots')}>
      {round.answer.map((a, i) => {
        const value = given[i], state = checked ? (value === a ? 'is-right' : 'is-wrong') : cursor === i ? 'is-editing' : '';
        return <li key={i} className={state} data-dir={value === undefined ? '' : value}>
          <button type="button" disabled={checked || value === undefined} onClick={() => setCursor(i)}
            aria-label={t('explore.games.trail.slot', {n: i + 1, value: value === undefined ? t('explore.games.trail.empty') : t(`explore.games.trail.dir.${value}`)})}>
            <span aria-hidden="true">{value === undefined ? '·' : ARROW[value]}</span>
          </button>
        </li>;
      })}
    </ol>
    {!checked && <>
      <div className="trail-buttons">
        <button onClick={() => put(1)} disabled={!heard}>↑ {t('explore.games.trail.up')}</button>
        <button onClick={() => put(0)} disabled={!heard}>= {t('explore.games.trail.same')}</button>
        <button onClick={() => put(-1)} disabled={!heard}>↓ {t('explore.games.trail.down')}</button>
      </div>
      <div className="trainer-actions">
        <button className="secondary" onClick={() => { setDraft(draft.slice(0, -1)); setCursor(null); }} disabled={!draft.length}>{t('explore.games.trail.clear')}</button>
        <button className="primary" onClick={check} disabled={draft.length < round.answer.length || draft.includes(undefined)}>{t('explore.games.trail.checkRoute')}</button>
      </div>
    </>}
    {checked && <>
      <div className="game-view-wrap" dangerouslySetInnerHTML={{__html: trailRoute(round, given, t('explore.games.trail.routeLabel'))}}/>
      <p role="status">{wrong.length ? t('explore.games.trail.wrongSteps', {steps: wrong.map(i => i + 1).join(', ')}) : t('explore.games.trail.allRight')}</p>
      {wrong.length > 0 && <div className="trail-steps">
        {wrong.map(i => <button key={i} className="secondary" disabled={playing}
          onClick={() => play(melodyScore([round.notes[i], round.notes[i + 1]], {bpm: 80}))}>
          ▶ {t('explore.games.trail.hearStep', {n: i + 1})}</button>)}
      </div>}
      <button className="primary" onClick={next}>{t('explore.games.next')}</button>
    </>}
  </div>;
}

// ------------------------------------------------------------------ Не загуби пульс

/**
 * Taps are measured on the audio clock: playScore reports when its first event sounds
 * (performance time derived from the AudioContext output clock), and every tap is the
 * event's own timeStamp against that moment. There is no second timer.
 */
function Pulse({session, update, finish, services}) {
  const round = pulseRound(session.seed, session.level, session.round);
  const {play, stop, playing} = usePlayer(services.audio);
  const startAt = useRef(null), taps = useRef([]), lastTap = useRef(-1);
  const [phase, setPhase] = useState('idle');
  const [count, setCount] = useState(0);
  const [result, setResult] = useState(null);

  const tap = useCallback(stamp => {
    if (startAt.current === null) return;
    const time = (stamp - startAt.current) / 1000;
    // One physical press is one tap: pointer and key paths never both fire, and two events
    // closer than 60 ms (a bounce) count once.
    if (time < round.tapFrom || time - lastTap.current < .06) return;
    lastTap.current = time;
    taps.current.push(time);
    setCount(c => c + 1);
  }, [round.tapFrom]);

  const run = async () => {
    taps.current = []; lastTap.current = -1; startAt.current = null; setCount(0); setResult(null);
    setPhase('count');
    const done = await play(round.score, frame => {
      if (frame.done || frame.elapsed < 0) return;
      const beat = frame.elapsed / round.T;
      setPhase(beat < PULSE.countIn ? 'count' : beat < PULSE.countIn + PULSE.guided ? 'along' : 'alone');
    }, s => { startAt.current = s.startPerformanceTime; });
    startAt.current = null;
    if (!done) { setPhase('idle'); return; }
    setResult(scorePulseRound(taps.current, round));
    setPhase('done');
  };
  const next = () => {
    const answers = [...session.answers, result];
    setPhase('idle'); setResult(null);
    if (session.round + 1 >= PULSE.rounds) finish({...session, answers}, scorePulse(answers));
    else update({...session, round: session.round + 1, answers});
  };

  useEffect(() => {
    const key = e => {
      if (e.code !== 'Space' || !playing || e.repeat) return;
      e.preventDefault();
      tap(e.timeStamp);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [playing, tap]);

  const beatsShown = PULSE.countIn + PULSE.guided + PULSE.alone;
  return <div className="game-play pulse-game">
    <Progress session={session} total={PULSE.rounds}/>
    <p className="game-tempo">{t('explore.games.pulse.tempo', {bpm: round.bpm})}</p>
    <p className="game-phase" role="status">{t(`explore.games.pulse.phase.${phase}`)}</p>
    <div className={`pulse-orb phase-${phase}`} style={{'--beat': `${60 / round.bpm}s`}} aria-hidden="true"><span/><span/><i>{count > 0 && phase !== 'idle' ? count : '♪'}</i></div>
    <ol className={`pulse-beats phase-${phase}`} aria-hidden="true">
      {Array.from({length: beatsShown}, (_, i) => <li key={i} className={i < PULSE.countIn ? 'count' : i < PULSE.countIn + PULSE.guided ? 'along' : 'alone'}/>)}
    </ol>
    {phase === 'idle' && <button className="primary" onClick={run}>{session.round || session.answers.length ? t('explore.games.pulse.startRound') : t('explore.games.start')}</button>}
    {(phase === 'count' || phase === 'along' || phase === 'alone') && <>
      <button className="pulse-tap" onPointerDown={e => { if (e.button === 0) { e.preventDefault(); tap(e.timeStamp); } }}
        onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); tap(e.timeStamp); } }}>
        {t('explore.games.pulse.tap')}<small>{t('explore.games.pulse.taps', {n: count})}</small>
      </button>
      <button className="quiet" onClick={() => { stop(); setPhase('idle'); }}>{t('explore.games.pulse.restart')}</button>
    </>}
    {phase === 'done' && result && <>
      <div className="game-view-wrap" dangerouslySetInnerHTML={{__html: pulseLanes(round, taps.current, t('explore.games.pulse.lanesLabel'))}}/>
      <p>{t('explore.games.pulse.roundSummary', result)}</p>
      <p className="section-note">{t(`explore.games.pulse.verdict.${result.steady ? 'steady' : result.missed || result.extra ? 'count' : result.tempo || (result.uneven ? 'uneven' : 'count')}`)}</p>
      <button className="primary" onClick={next}>{t('explore.games.next')}</button>
    </>}
  </div>;
}

// ------------------------------------------------------------------ Звукове меморі

const MEMORY_GLYPHS = ['𝄞', '♫', '♭', '♯', '𝄢', '♩', '𝄽', '♬'];

function Memory({session, update, finish, services}) {
  const deck = memoryDeck(session.seed, session.level);
  const matched = session.answers.matched || [];
  const moves = session.answers.moves || 0;
  const [open, setOpen] = useState([]);
  const [last, setLast] = useState(null);
  const busy = useRef(false), closing = useRef(null);
  const {play} = usePlayer(services.audio);
  useEffect(() => () => clearTimeout(closing.current), []);

  const flip = async id => {
    if (busy.current || matched.includes(id)) return;
    // An open card can be heard again: that is not a new move.
    if (open.includes(id)) { busy.current = true; await play(motifScore(deck[id])); busy.current = false; return; }
    if (open.length === 2) return;
    busy.current = true;
    const nextOpen = [...open, id];
    setOpen(nextOpen);
    const finished = await play(motifScore(deck[id]));
    if (nextOpen.length < 2) { busy.current = false; return; }
    const [a, b] = nextOpen, same = sameSound(deck[a], deck[b]);
    const answers = {matched: same ? [...matched, a, b] : matched, moves: moves + 1};
    setLast(same ? 'pair' : 'miss');
    if (same) {
      setOpen([]); busy.current = false;
      if (answers.matched.length === deck.length) finish({...session, answers}, {moves: answers.moves, pairs: deck.length / 2});
      else update({...session, answers});
      return;
    }
    update({...session, answers});
    // A miss closes 650 ms after the second motif ends (immediately if playback was cut short).
    closing.current = setTimeout(() => { setOpen([]); busy.current = false; }, finished ? MEMORY.closeAfterMs : 0);
  };

  return <div className="game-play">
    <p className="game-round" role="status">{t('explore.games.memory.moves', {moves, found: matched.length / 2, pairs: deck.length / 2})}
      {last && <span className="memory-last"> · {t(`explore.games.memory.${last}`)}</span>}</p>
    <div className={`memory-grid size-${deck.length}`}>
      {deck.map(card => {
        const isMatched = matched.includes(card.id), isOpen = open.includes(card.id);
        return <button key={card.id} className={isMatched ? 'is-matched' : isOpen ? 'is-open' : ''}
          aria-pressed={isOpen || isMatched}
          aria-label={isMatched ? `${t('explore.games.memory.card', {n: card.id + 1})}: ${t('explore.games.memory.found')}`
            : isOpen ? `${t('explore.games.memory.card', {n: card.id + 1})}: ${t('explore.games.memory.openCard')}` : t('explore.games.memory.card', {n: card.id + 1})}
          disabled={isMatched} onClick={() => flip(card.id)}>
          <span className="flip-card" aria-hidden="true">
            <span className="flip-face flip-back"><b>{MEMORY_GLYPHS[card.id % MEMORY_GLYPHS.length]}</b><i>{card.id + 1}</i></span>
            <span className="flip-face flip-front">{isMatched ? '✓' : '♪'}</span>
          </span>
        </button>;
      })}
    </div>
  </div>;
}

// ------------------------------------------------------------------ Музичний детектив

function Detective({session, update, finish, services}) {
  const rounds = detectiveRounds(session.seed, session.level);
  const round = rounds[session.round];
  const given = session.answers[session.round];
  const answered = given !== undefined;
  const [heard, setHeard] = useState({a: answered, b: answered});
  const [sounding, setSounding] = useState(null);
  const {play, playing} = usePlayer(services.audio);
  const scores = detectiveScores(round);
  const listen = async which => {
    setSounding(which);
    await play(scores[which]);
    setSounding(null);
    setHeard(h => ({...h, [which]: true}));
  };
  // A position is a categorical answer: one tap fixes it (pedagogical contract), no «Перевірити».
  const choose = i => { if (!answered) update({...session, answers: [...session.answers, i]}); };
  const next = () => {
    setHeard({a: false, b: false});
    if (session.round + 1 >= rounds.length) finish(session, {found: session.answers.filter((a, i) => a === rounds[i].changed).length, rounds: rounds.length});
    else update({...session, round: session.round + 1});
  };
  const ready = heard.a && heard.b;
  const info = detectiveExplanation(round);
  return <div className="game-play detective-game">
    <Progress session={session} total={rounds.length}/>
    <div className="detective-ribbon" aria-hidden="true">
      {round.b.map((n, i) => <span key={i} className={`ribbon-note${answered && i === round.changed ? ' is-changed' : ''}${answered && i === given && given !== round.changed ? ' is-guess' : ''}`}
        style={{'--h': `${Number.isFinite(Number(n?.midi ?? n)) ? Math.max(0, Math.min(100, (Number(n?.midi ?? n) - 55) * 6)) : 40}%`}}><i/>{answered && i === round.changed && <b className="ribbon-lens">🔍</b>}</span>)}
    </div>
    <div className="detective-ab" role="group" aria-label={t('explore.games.detective.ab')}>
      {['a', 'b'].map(k => <button key={k} className={`detective-sample${sounding === k ? ' is-sounding' : ''}`} onClick={() => listen(k)} disabled={playing && sounding !== k}>
        <strong>{k.toUpperCase()}</strong><span>{heard[k] ? t('explore.games.listenAgain') : t('explore.games.listen')}</span>
      </button>)}
    </div>
    {!ready && <p className="section-note">{t('explore.games.detective.listenBoth')}</p>}
    <p className="detective-question">{t('explore.games.detective.question')}</p>
    <div className="detective-positions" role="group" aria-label={t('explore.games.detective.positions')}>
      {round.b.map((_, i) => <button key={i} disabled={i === 0 || !ready || answered}
        className={!answered ? '' : i === round.changed ? 'is-right' : i === given ? 'is-wrong' : ''}
        onClick={() => choose(i)}>{i === 0 ? t('explore.games.detective.anchor') : t('explore.games.detective.position', {n: i + 1})}</button>)}
    </div>
    {answered && <>
      <p role="status" className={given === round.changed ? 'is-right' : 'is-wrong'}>
        {given === round.changed ? t('explore.games.detective.right') : t('explore.games.detective.wrong')} {t('explore.games.detective.explain', info)}
      </p>
      <div className="detective-staves">
        <div><span>A</span><div dangerouslySetInnerHTML={{__html: melodyStaff(round.a, {mark: round.changed, label: t('explore.games.detective.staffA')})}}/></div>
        <div><span>B</span><div dangerouslySetInnerHTML={{__html: melodyStaff(round.b, {mark: round.changed, label: t('explore.games.detective.staffB')})}}/></div>
      </div>
      <div className="trainer-actions">
        <button className="secondary" disabled={playing} onClick={() => play(detectiveDifference(round))}>▶ {t('explore.games.detective.hearChange', info)}</button>
        <button className="primary" onClick={next}>{t('explore.games.next')}</button>
      </div>
    </>}
  </div>;
}
