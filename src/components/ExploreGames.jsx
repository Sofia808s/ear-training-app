// Explore → Games: Звуковий маршрут, Не загуби пульс, Звукове меморі, Музичний детектив.
// Each game: card → short demo text → session → result → «Ще раз» / «До ігор».
// Resume keeps the seed and the answers (explore store); no lives, no course XP.

import {useEffect, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {newSeed} from '../explore/random.js';
import {LEVELS, trailRounds, scoreTrail, melodyScore, pulseRound, scorePulse, memoryDeck, motifScore, detectiveRounds, detectiveScore} from '../explore/games.js';
import {usePlayer} from '../explore/use-player.js';
import {gameScene, gameDemo} from '../explore/game-art.js';

const GAMES = ['trail', 'pulse', 'memory', 'detective'];

const RECORD = {
  trail: {better: (a, b) => a.routes > b.routes || (a.routes === b.routes && a.transitions > b.transitions), show: r => t('explore.games.trail.recordValue', r)},
  pulse: {better: (a, b) => a.hits > b.hits || (a.hits === b.hits && a.extra < b.extra), show: r => t('explore.games.pulse.recordValue', r)},
  memory: {better: (a, b) => a.moves < b.moves, show: r => t('explore.games.memory.recordValue', r)},
  detective: {better: (a, b) => a.found > b.found, show: r => t('explore.games.detective.recordValue', r)}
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
        const records = games[id]?.records || {}, best = LEVELS.map(l => records[l.id] && `${l.label}: ${RECORD[id].show(records[l.id])}`).filter(Boolean);
        return <article key={id} className={`game-card game-${id}`}>
          <div className="game-card-art" aria-hidden="true" dangerouslySetInnerHTML={{__html: gameScene(id)}}/>
          <h2>{t(`explore.games.${id}.title`)}</h2>
          <p>{t(`explore.games.${id}.text`)}</p>
          <small>{best.length ? best.join(' · ') : t('explore.games.noRecord')}</small>
          <button className="primary" onClick={() => go(`game:${id}`)}>{games[id]?.session ? t('explore.games.resume') : t('explore.games.start')}</button>
        </article>;
      })}
    </div>
  </>;
}

function GameRunner({game, explore, changed, services, go}) {
  const saved = explore.read().games[game]?.session;
  const [session, setSession] = useState(saved || null);
  const [level, setLevel] = useState(saved?.level || 'easy');
  const update = next => { setSession(next); if (next && !next.done) explore.saveSession(game, next); else explore.clearSession(game); changed(); };
  const start = () => update({seed: newSeed(), level, round: 0, answers: [], done: false});
  const finish = (next, result) => { explore.record(game, next.level, result, RECORD[game].better); update({...next, done: true, result}); };

  return <article className="game-runner">
    <header className="explore-head compact">
      <h1>{t(`explore.games.${game}.title`)}</h1>
      <p>{t(`explore.games.${game}.text`)}</p>
    </header>
    {!session ? <div className="game-start">
      <GameDemo game={game} services={services}/>
      {game === 'trail' && <p className="section-note">{t('explore.games.trail.demo')}</p>}
      <fieldset className="level-picker"><legend>{t('explore.games.level')}</legend>
        {LEVELS.map(l => <label key={l.id}><input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)}/>{l.label}</label>)}
      </fieldset>
      <button className="primary" onClick={start}>{t('explore.games.start')}</button>
    </div> : session.done ? <div className="game-result">
      <h2>{t('explore.games.result')}</h2>
      <p>{summary(game, session.result)}</p>
      <div className="trainer-actions">
        <button className="primary" onClick={() => update({seed: newSeed(), level: session.level, round: 0, answers: [], done: false})}>{t('explore.games.again')}</button>
        <button className="secondary" onClick={() => go('games')}>{t('explore.games.toGames')}</button>
      </div>
    </div> : game === 'trail' ? <Trail session={session} update={update} finish={finish} services={services}/>
      : game === 'pulse' ? <Pulse session={session} finish={finish} services={services}/>
      : game === 'memory' ? <Memory session={session} update={update} finish={finish} services={services}/>
      : <Detective session={session} update={update} finish={finish} services={services}/>}
  </article>;
}

/**
 * «Як грати»: the game's scene with a short example on the audio clock.
 * The scene step comes from the sounding event (or, for the pulse, from elapsed beats),
 * so the picture never runs ahead of the sound. Stopping or leaving cancels it.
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

function summary(game, r) {
  if (game === 'trail') return t('explore.games.trail.summary', r);
  if (game === 'pulse') return t('explore.games.pulse.summary', {...r, error: r.meanErrorMs === null ? t('explore.games.pulse.noError') : t('explore.games.pulse.ms', {value: r.meanErrorMs})});
  if (game === 'memory') return t('explore.games.memory.summary', r);
  return t('explore.games.detective.summary', r);
}

// ------------------------------------------------------------------ Звуковий маршрут

function Trail({session, update, finish, services}) {
  const rounds = trailRounds(session.seed, session.level);
  const round = rounds[session.round];
  const [draft, setDraft] = useState([]);
  const [checked, setChecked] = useState(false);
  const [heard, setHeard] = useState(false);
  const {play, playing} = usePlayer(services.audio);
  const listen = async () => { await play(melodyScore(round.notes)); setHeard(true); };
  const put = dir => { if (!checked && draft.length < round.answer.length) setDraft([...draft, dir]); };
  const check = () => setChecked(true);
  const next = () => {
    const answers = [...session.answers, draft];
    setDraft([]); setChecked(false); setHeard(false);
    if (session.round + 1 >= rounds.length) finish({...session, answers}, scoreTrail(rounds, answers));
    else update({...session, round: session.round + 1, answers});
  };
  const ARROW = {1: '↑', '-1': '↓', 0: '='};
  return <div className="game-play">
    <p className="game-round">{t('explore.games.round', {n: session.round + 1, total: rounds.length})}</p>
    <button className="primary" onClick={listen} disabled={playing}>{heard ? t('explore.games.listenAgain') : t('explore.games.listen')}</button>
    <ol className="trail-slots" aria-label={t('explore.games.trail.title')}>
      {round.answer.map((a, i) => {
        const given = draft[i], state = checked ? (given === a ? 'is-right' : 'is-wrong') : '';
        return <li key={i} className={state}>
          <span aria-hidden="true">{given === undefined ? '·' : ARROW[given]}</span>
          {checked && given !== a && <small>{ARROW[a]}</small>}
        </li>;
      })}
    </ol>
    <div className="trail-buttons">
      <button onClick={() => put(1)} disabled={!heard || checked}>↑ {t('explore.games.trail.up')}</button>
      <button onClick={() => put(0)} disabled={!heard || checked}>= {t('explore.games.trail.same')}</button>
      <button onClick={() => put(-1)} disabled={!heard || checked}>↓ {t('explore.games.trail.down')}</button>
    </div>
    <div className="trainer-actions">
      <button className="secondary" onClick={() => setDraft(draft.slice(0, -1))} disabled={!draft.length || checked}>{t('explore.games.trail.clear')}</button>
      {checked ? <button className="primary" onClick={next}>{t('explore.games.next')}</button>
        : <button className="primary" onClick={check} disabled={draft.length < round.answer.length}>{t('explore.games.check')}</button>}
    </div>
  </div>;
}

// ------------------------------------------------------------------ Не загуби пульс

function Pulse({session, finish, services}) {
  const round = pulseRound(session.seed, session.level);
  const {play, playing} = usePlayer(services.audio);
  const startAt = useRef(null), taps = useRef([]);
  const [phase, setPhase] = useState('idle');
  const run = async () => {
    taps.current = [];
    setPhase('count');
    const done = await play(round.score, frame => {
      if (frame.done) return;
      setPhase(frame.elapsed >= round.expected[0] - round.T / 2 ? 'alone' : 'count');
    }, s => { startAt.current = s.startPerformanceTime; });
    if (done) finish(session, scorePulse(taps.current, round.expected, round.T));
    else setPhase('idle');
  };
  const tap = () => {
    if (startAt.current === null || !playing) return;
    const time = (performance.now() - startAt.current) / 1000;
    if (time >= round.tapFrom) taps.current.push(time);
  };
  useEffect(() => {
    const key = e => { if (e.code === 'Space' && playing) { e.preventDefault(); tap(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return <div className="game-play">
    <p className="game-round" role="status">{phase === 'alone' ? t('explore.games.pulse.alone') : t('explore.games.pulse.ready')}</p>
    {phase === 'idle' ? <button className="primary" onClick={run}>{t('explore.games.start')}</button>
      : <button className="pulse-tap" onPointerDown={e => { e.preventDefault(); tap(); }}>{t('explore.games.pulse.tap')}</button>}
  </div>;
}

// ------------------------------------------------------------------ Звукове меморі

function Memory({session, update, finish, services}) {
  const deck = memoryDeck(session.seed, session.level);
  const matched = session.answers.matched || [];
  const [open, setOpen] = useState([]);
  const moves = session.answers.moves || 0;
  const {play} = usePlayer(services.audio);
  const flip = async id => {
    if (open.includes(id) || matched.includes(id) || open.length === 2) return;
    const nextOpen = [...open, id];
    setOpen(nextOpen);
    await play(motifScore(deck[id]));
    if (nextOpen.length < 2) return;
    const [a, b] = nextOpen, same = deck[a].pair === deck[b].pair;
    const answers = {matched: same ? [...matched, a, b] : matched, moves: moves + 1};
    setOpen([]);
    if (answers.matched.length === deck.length) finish({...session, answers}, {moves: answers.moves});
    else update({...session, answers});
  };
  return <div className="game-play">
    <p className="game-round" role="status">{t('explore.games.memory.moves', {moves, found: matched.length / 2, pairs: deck.length / 2})}</p>
    <div className={`memory-grid size-${deck.length}`}>
      {deck.map(card => <button key={card.id} className={matched.includes(card.id) ? 'is-matched' : open.includes(card.id) ? 'is-open' : ''}
        aria-label={matched.includes(card.id) ? `${t('explore.games.memory.card', {n: card.id + 1})}: ${t('explore.games.memory.found')}` : t('explore.games.memory.card', {n: card.id + 1})}
        disabled={matched.includes(card.id)} onClick={() => flip(card.id)}>{card.id + 1}</button>)}
    </div>
  </div>;
}

// ------------------------------------------------------------------ Музичний детектив

function Detective({session, update, finish, services}) {
  const rounds = detectiveRounds(session.seed, session.level);
  const round = rounds[session.round];
  const given = session.answers[session.round];
  const [heard, setHeard] = useState(false);
  const {play, playing} = usePlayer(services.audio);
  const {score} = detectiveScore(round);
  const listen = async () => { await play(score); setHeard(true); };
  // A position is a categorical answer: one tap fixes it (pedagogical contract), no «Перевірити».
  const choose = i => { if (given === undefined) update({...session, answers: [...session.answers, i]}); };
  const next = () => {
    setHeard(false);
    if (session.round + 1 >= rounds.length) finish(session, {found: session.answers.filter((a, i) => a === rounds[i].changed).length, rounds: rounds.length});
    else update({...session, round: session.round + 1});
  };
  return <div className="game-play">
    <p className="game-round">{t('explore.games.round', {n: session.round + 1, total: rounds.length})}</p>
    <button className="primary" onClick={listen} disabled={playing}>{heard ? t('explore.games.listenAgain') : t('explore.games.listen')}</button>
    <div className="detective-positions" role="group" aria-label={t('explore.games.detective.title')}>
      {round.b.map((_, i) => <button key={i} disabled={i === 0 || !heard || given !== undefined}
        className={given === undefined ? '' : i === round.changed ? 'is-right' : i === given ? 'is-wrong' : ''}
        onClick={() => choose(i)}>{t('explore.games.detective.position', {n: i + 1})}</button>)}
    </div>
    {given !== undefined && <>
      <p role="status">{given === round.changed ? t('explore.games.detective.right', {n: round.changed + 1}) : t('explore.games.detective.wrong', {n: round.changed + 1})}</p>
      <button className="primary" onClick={next}>{t('explore.games.next')}</button>
    </>}
  </div>;
}
