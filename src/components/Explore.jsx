// Explore («Відкриття»): Music, Games, Trainer, Experiments.
// It also hosts the earlier spaces (knowledge library, music stories, studio, echo and
// rhythm practice) so that nothing useful is lost and there is one way in.
// Free space, independent of the course: no course XP, no locks.

import {useCallback, useMemo, useRef, useState} from 'react';
import {usePlayer} from '../explore/use-player.js';
import {t, messages} from '../i18n/index.js';
import {COLLECTIONS, RIGHTS, LAYER_NAMES, ABOUT, QUESTIONS as PIECE_QUESTIONS, searchPieces, pieceById, excerptOf} from '../explore/catalog.js';
import {microscopeSvg, excerptAudio} from '../explore/score-view.js';
import {createExploreStore} from '../explore/state.js';
import {TRANSFORMS, QUESTIONS} from '../explore/transform.js';
import {motifScore} from '../explore/games.js';
import {engrave} from '../lesson-art/engraver.js';
import {exploreVignette} from '../design/vignettes.js';
import {statistics} from '../personal/statistics.js';
import {categorySkill} from '../personal/taxonomy.js';
import ExploreGames from './ExploreGames.jsx';
import {MusicLibrary, WorkPage, MusicSources} from './MusicLibrary.jsx';
import {MUSIC_CHANNEL} from '../music/registry.js';
import {KnowledgeLibrary, MusicStory} from './ExperienceSpaces.jsx';
import Laboratory from './Laboratory.jsx';
import {OneTimeHint} from './Settings.jsx';
import '../explore/explore.css';

const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const KEY_NAMES = ['До', 'Ре', 'Мі', 'Фа', 'Соль', 'Ля', 'Сі', 'До'];
// Where the back button of each inner page leads.
const PARENT = {piece: 'music', work: 'music', sources: 'music', knowledge: 'music', stories: 'music', game: 'games', studio: 'experiments'};
// V6.1: the 24-work library is an internal preview; the public build keeps the V5 library.
const V6_LIBRARY = MUSIC_CHANNEL === 'preview';

function HostedSpace({title, text, children}) {
  return <div className="hosted-space">
    <header className="explore-head compact"><h1>{title}</h1><p>{text}</p></header>
    {children}
  </div>;
}

const ENTRY_ICON = {music: '♪', games: '◈', trainer: '◎', experiments: '✦'};

export default function Explore({section, navigate, services, store, catalog, open, start, onState}) {
  const explore = useMemo(() => createExploreStore(), []);
  const [, refresh] = useState(0);
  const changed = useCallback(() => refresh(n => n + 1), []);
  const [area, id] = (section || '').split(':');
  const go = useCallback(next => { services.audio.stop(); navigate('explore', next); }, [navigate, services]);

  let body;
  if (area === 'music') body = V6_LIBRARY ? <MusicLibrary explore={explore} changed={changed} go={go}/> : <MusicSpace explore={explore} changed={changed} go={go}/>;
  else if (area === 'work' && V6_LIBRARY) body = <WorkPage key={id} id={id} explore={explore} changed={changed} services={services} go={go}/>;
  else if (area === 'sources' && V6_LIBRARY) body = <MusicSources/>;
  else if (area === 'piece') body = <PiecePage catalog={catalog} piece={pieceById(id)} explore={explore} changed={changed} services={services} navigate={navigate} go={go}/>;
  else if (area === 'games' || area === 'game') body = <ExploreGames game={area === 'game' ? id : null} explore={explore} changed={changed} services={services} go={go}/>;
  else if (area === 'trainer') body = <TrainerSpace store={store} catalog={catalog} navigate={navigate}/>;
  else if (area === 'experiments') body = <ExperimentsSpace explore={explore} changed={changed} services={services} go={go}/>;
  else if (area === 'knowledge') body = <HostedSpace title={t('explore.hosted.knowledge')} text={t('explore.hosted.knowledgeText')}><KnowledgeLibrary store={store} catalog={catalog} open={open} start={start}/></HostedSpace>;
  else if (area === 'stories') body = <HostedSpace title={t('explore.hosted.stories')} text={t('explore.hosted.storiesText')}><MusicStory audio={services.audio}/></HostedSpace>;
  else if (area === 'studio') body = <HostedSpace title={t('explore.hosted.studio')} text={t('explore.hosted.studioText')}><Laboratory services={services} onState={onState}/></HostedSpace>;
  else body = <ExploreHub go={go}/>;

  return <section className="explore" data-area={area || 'hub'}>
    {area && <button className="quiet explore-back" onClick={() => go(PARENT[area] ?? '')}>← {PARENT[area] ? t(`explore.entries.${PARENT[area]}.title`) : t('explore.back')}</button>}
    {body}
  </section>;
}

function ExploreHub({go}) {
  return <>
    <header className="explore-head">
      <span className="eyebrow">{t('explore.eyebrow')}</span>
      <h1>{t('explore.title')}</h1>
      <p>{t('explore.intro')}</p>
    </header>
    <OneTimeHint id="explore-intro">{t('explore.hint')}</OneTimeHint>
    <div className="explore-entries">
      {['music', 'games', 'trainer', 'experiments'].map(key =>
        <button key={key} className={`explore-entry entry-${key}`} onClick={() => go(key)}>
          <span className="entry-art" aria-hidden="true" dangerouslySetInnerHTML={{__html: exploreVignette(key)}}/>
          <strong>{t(`explore.entries.${key}.title`)}</strong>
          <span>{t(`explore.entries.${key}.text`)}</span>
        </button>)}
    </div>
  </>;
}

// ------------------------------------------------------------------ Music

function MusicSpace({explore, changed, go}) {
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState('all');
  const favorites = explore.read().favorites;
  const list = searchPieces(query, {collection, favorites});
  const tabs = [{id: 'all', title: t('explore.music.all')}, ...COLLECTIONS, {id: 'favorites', title: t('explore.music.favorites')}];
  return <>
    <header className="explore-head compact">
      <h1>{t('explore.entries.music.title')}</h1>
      <p>{t('explore.entries.music.text')}</p>
    </header>
    <div className="explore-subentries">
      <button className="subentry" onClick={() => go('stories')}><strong>{t('explore.hosted.stories')}</strong><span>{t('explore.hosted.storiesShort')}</span></button>
      <button className="subentry" onClick={() => go('knowledge')}><strong>{t('explore.hosted.knowledge')}</strong><span>{t('explore.hosted.knowledgeShort')}</span></button>
    </div>
    <h2 className="explore-subtitle">{t('explore.music.pieces')}</h2>
    <label className="explore-search">
      <span aria-hidden="true">⌕</span>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('explore.music.search')} aria-label={t('explore.music.search')}/>
    </label>
    <div className="explore-tabs" role="group" aria-label={t('explore.entries.music.title')}>
      {tabs.map(tab => <button key={tab.id} aria-pressed={collection === tab.id} onClick={() => setCollection(tab.id)}>{tab.title}</button>)}
    </div>
    {collection !== 'all' && collection !== 'favorites' && <p className="collection-text">{COLLECTIONS.find(c => c.id === collection).text}</p>}
    <ul className="piece-list">
      {list.map(p => <li key={p.id}>
        <button className="piece-card" onClick={() => go(`piece:${p.id}`)}>
          <strong>{p.title}</strong>
          <span>{p.author}</span>
          <small className={p.excerpt ? 'is-ready' : 'is-preparing'}>{p.excerpt ? t('explore.music.ready') : t('explore.music.preparing')}</small>
        </button>
        <button className="favorite-toggle" aria-pressed={favorites.includes(p.id)} aria-label={`${favorites.includes(p.id) ? t('explore.music.unfavorite') : t('explore.music.favorite')}: ${p.title}`} onClick={() => { explore.toggleFavorite(p.id); changed(); }}>{favorites.includes(p.id) ? '♥' : '♡'}</button>
      </li>)}
    </ul>
    {!list.length && <p className="explore-empty">{collection === 'favorites' && !query ? t('explore.music.noFavorites') : t('explore.music.empty')}</p>}
  </>;
}

function PiecePage({catalog, piece, explore, changed, services, navigate, go}) {
  const excerpt = useMemo(() => piece && excerptOf(piece), [piece]);
  const [hidden, setHidden] = useState([]);
  const {play, stop, playing} = usePlayer(services.audio);
  const graph = useRef(null);
  const view = useMemo(() => excerpt && microscopeSvg(excerpt, {hidden}), [excerpt, hidden]);
  if (!piece) return <p className="explore-empty">{t('explore.music.empty')}</p>;
  const favorite = explore.read().favorites.includes(piece.id);
  const found = explore.read().discovered[piece.id] || [];

  async function listen() {
    if (playing) { stop(); return; }
    const {score, index} = excerptAudio(excerpt, {hidden});
    explore.discover(piece.id, 'listen');
    if (hidden.length) explore.discover(piece.id, 'layers');
    explore.discover(piece.id, 'microscope');
    changed();
    await play(score, frame => {
      const host = graph.current;
      if (!host) return;
      const on = new Set(frame.active || []);
      for (const [staffName, list] of Object.entries(index))
        list.forEach((scoreIndex, noteIndex) => host.querySelector(`[data-staff="${staffName}"] [data-event="${noteIndex}"]`)?.classList.toggle('is-sounding', on.has(scoreIndex)));
    });
  }
  const toggleLayer = name => { stop(); setHidden(h => h.includes(name) ? h.filter(x => x !== name) : [...h, name]); };
  const lessons = piece.lessons.map(id => catalog.getLesson(id)).filter(Boolean);

  return <article className="piece-page">
    <header className="explore-head compact">
      <span className="eyebrow">{piece.collections.map(c => COLLECTIONS.find(x => x.id === c).title).join(' · ')}</span>
      <h1>{piece.title}</h1>
      <p>{piece.author}</p>
      <button className="favorite-toggle big" aria-pressed={favorite} onClick={() => { explore.toggleFavorite(piece.id); changed(); }}>{favorite ? '♥ ' + t('explore.music.unfavorite') : '♡ ' + t('explore.music.favorite')}</button>
    </header>
    {ABOUT[piece.id] && <section className="piece-section piece-about">
      <h2>{t('explore.music.about')}</h2>
      <p>{ABOUT[piece.id]}</p>
    </section>}
    {excerpt ? <>
      {piece.warning && <p className="piece-warning" role="note">{piece.warning}</p>}
      <section className="piece-section">
        <h2>{t('explore.music.listenFor')}</h2>
        <p>{piece.listenFor}</p>
        <button className="primary" onClick={listen}>{playing ? t('explore.music.stop') : '▶ ' + t('explore.music.listen')}</button>
      </section>
      <section className="piece-section">
        <h2>{t('explore.music.microscope')}</h2>
        <p className="section-note">{t('explore.music.microscopeText')}</p>
        <div className="microscope-paper" ref={graph} dangerouslySetInnerHTML={{__html: view.svg}}/>
      </section>
      <section className="piece-section">
        <h2>{t('explore.music.layers')}</h2>
        {Object.keys(excerpt.staves).length > 1 ? <>
          <p className="section-note">{t('explore.music.layersText')}</p>
          <div className="layer-toggles">{Object.keys(excerpt.staves).map(name =>
            <label key={name}><input type="checkbox" checked={!hidden.includes(name)} onChange={() => toggleLayer(name)}/>{(excerpt.layerNames || LAYER_NAMES)[name]}</label>)}</div>
        </> : <p className="section-note">{t('explore.music.oneLayer')}</p>}
      </section>
      {PIECE_QUESTIONS[piece.id] && <ListeningQuestions questions={PIECE_QUESTIONS[piece.id]} onAnswer={() => { explore.discover(piece.id, 'questions'); changed(); }}/>}
      <dl className="piece-facts">
        <dt>{t('explore.music.source')}</dt><dd>{excerpt.source}</dd>
        <dt>{t('explore.music.status')}</dt><dd>{excerpt.status}</dd>
        <dt>{t('explore.music.rights')}</dt><dd>{RIGHTS[piece.rights]}</dd>
      </dl>
      {found.length > 0 && <p className="discovered">{t('explore.music.discovered', {list: found.map(f => messages.explore.music.feature[f]).join(', ')})}</p>}
    </> : <>
      <p className="piece-preparing">{t('explore.music.preparingText')}</p>
      <dl className="piece-facts"><dt>{t('explore.music.rights')}</dt><dd>{RIGHTS[piece.rights]}</dd></dl>
    </>}
    {lessons.length > 0 && <section className="piece-section">
      <h2>{t('explore.music.inLesson')}</h2>
      {lessons.map(l => <button key={l.id} className="secondary" onClick={() => navigate('lesson', l.id)}>{t('explore.music.openLesson')}: {l.title}</button>)}
    </section>}
  </article>;
}

/**
 * Listening questions on the excerpt: one tap answers, the first answer stays, the reason is
 * shown right away. Nothing is scored; the learner may listen again at any time above.
 */
function ListeningQuestions({questions, onAnswer}) {
  const [chosen, setChosen] = useState({});
  return <section className="piece-section listening-questions">
    <h2>{t('explore.music.questions')}</h2>
    <p className="section-note">{t('explore.music.questionsText')}</p>
    <ol>{questions.map((item, qi) => {
      const pick = chosen[qi], answered = pick !== undefined;
      return <li key={qi}>
        <p className="question-text">{item.q}</p>
        <div className="question-options" role="group" aria-label={item.q}>
          {item.options.map((label, oi) => {
            const state = !answered ? '' : oi === item.answer ? 'is-right' : oi === pick ? 'is-wrong' : '';
            return <button key={oi} className={'question-option ' + state} disabled={answered} aria-pressed={pick === oi}
              onClick={() => { setChosen(c => ({...c, [qi]: oi})); onAnswer(); }}>
              {answered && oi === item.answer ? '✓ ' : answered && oi === pick ? '✗ ' : ''}{label}
            </button>;
          })}
        </div>
        {answered && <p className="question-why" role="status">
          <strong>{pick === item.answer ? t('explore.music.right') : t('explore.music.listenAgain')}</strong> {item.why}
        </p>}
      </li>;
    })}</ol>
  </section>;
}

// ------------------------------------------------------------------ Trainer

function TrainerSpace({store, catalog, navigate}) {
  const stats = useMemo(() => { try { return statistics(store.read(), catalog); } catch { return null; } }, [store, catalog]);
  const weakest = stats?.recommendations?.[0];
  const weakestCategory = weakest && Object.keys(categorySkill).find(c => categorySkill[c] === weakest.id);
  const skills = stats ? Object.values(stats.skills).filter(s => s.total > 0) : [];
  return <>
    <header className="explore-head compact">
      <h1>{t('explore.trainer.title')}</h1>
      <p>{t('explore.entries.trainer.text')}</p>
    </header>
    <section className="piece-section trainer-card">
      <h2>{t('explore.trainer.recommendation')}</h2>
      <p>{weakest ? t('explore.trainer.basedOnErrors', {skill: weakest.label, percent: Math.round(weakest.correct / weakest.total * 100)}) : t('explore.trainer.general')}</p>
      <div className="trainer-actions">
        <button className="primary" onClick={() => navigate('practice', weakestCategory ? `quick-${weakestCategory}` : 'quick')}>{t('explore.trainer.quick')}</button>
        <button className="secondary" onClick={() => navigate('practice')}>{t('explore.trainer.change')}</button>
      </div>
    </section>
    <section className="piece-section">
      <h2>{t('explore.trainer.exercises')}</h2>
      <div className="explore-subentries">
        {[['echo', 'game:echo'], ['rhythm-game', 'game:rhythm-game']].map(([intent, key]) => <button key={intent} className="subentry" onClick={() => navigate('practice', intent)}>
          <strong>{t(`explore.trainer.${intent === 'echo' ? 'echo' : 'rhythm'}`)}</strong>
          <span>{t(`explore.trainer.${intent === 'echo' ? 'echoText' : 'rhythmText'}`)}</span>
          {store.practiceState().eventCheckpoints?.[key] && <small className="is-ready">{t('explore.trainer.resume')}</small>}
        </button>)}
      </div>
    </section>
    {skills.length > 0 && <section className="piece-section">
      <h2>{t('explore.trainer.skills')}</h2>
      <ul className="skill-bars">{skills.map(s => <li key={s.id}><span>{s.label}</span><meter min="0" max={s.total} value={s.correct}/><small>{s.correct} / {s.total}</small></li>)}</ul>
    </section>}
  </>;
}

// ------------------------------------------------------------------ Experiments

function MotifStaff({notes, rhythm, label}) {
  if (!notes.length) {
    // An empty bar with clef and time signature: the place where the motif will appear.
    const blank = engrave({events: [], meter: [4, 4], x: 10, y: 34, width: 320, space: 11, bars: 1, showRests: false, finalBar: false});
    return <div className="motif-staff empty" role="img" aria-label={label} dangerouslySetInnerHTML={{__html: `<svg class="lesson-svg" viewBox="0 0 340 120">${blank.svg}</svg>`}}/>;
  }
  let at = 0;
  const events = notes.map((midi, i) => { const e = {at, duration: rhythm[i], notes: [midi]}; at += rhythm[i]; return e; });
  const total = Math.max(4, Math.ceil(at));
  const out = engrave({events, meter: [4, 4], x: 10, y: 34, width: Math.max(320, 90 * total), space: 11, bars: Math.ceil(total / 4), showRests: true});
  return <div className="motif-staff" role="img" aria-label={label} dangerouslySetInnerHTML={{__html: `<svg class="lesson-svg" viewBox="0 0 ${Math.max(340, 90 * total + 20)} 120">${out.svg}</svg>`}}/>;
}

function KeyRow({onKey, sounding = []}) {
  return <div className="explore-keys" role="group" aria-label="Клавіші До4–До5">
    {KEYS.map((m, i) => <button key={m} className={sounding.includes(m) ? 'is-sounding' : ''} onClick={() => onKey(m)}>{KEY_NAMES[i]}{i === 7 ? '5' : '4'}</button>)}
  </div>;
}

function ExperimentsSpace({explore, changed, services, go}) {
  const {play} = usePlayer(services.audio);
  const [motif, setMotif] = useState({notes: [], rhythm: []});
  const [transform, setTransform] = useState(TRANSFORMS[0].id);
  const [sounding, setSounding] = useState([]);
  const [question, setQuestion] = useState(0);
  const [answer, setAnswer] = useState({notes: [], rhythm: []});
  const [message, setMessage] = useState('');
  const chosen = TRANSFORMS.find(x => x.id === transform);
  const result = motif.notes.length ? chosen.apply(motif) : {notes: [], rhythm: []};

  const tap = m => { play(motifScore({notes: [m], rhythm: [1]})); };
  const add = (state, set) => m => { tap(m); if (state.notes.length < 8) set({notes: [...state.notes, m], rhythm: [...state.rhythm, 1]}); };
  const frames = list => frame => setSounding(frame.active?.length ? frame.active.map(i => list[i]).filter(Boolean) : []);
  const playMotif = m => { if (m.notes.length < 2) { setMessage(t('explore.experiments.needNotes')); return; } setMessage(''); play(motifScore(m), frames(m.notes)); };
  const both = () => {
    if (motif.notes.length < 2) { setMessage(t('explore.experiments.needNotes')); return; }
    const a = motifScore(motif), b = motifScore(result), gap = 1;
    const score = {events: [...a.events, ...b.events.map(e => ({...e, at: e.at + a.duration + gap}))], duration: a.duration + gap + b.duration};
    play(score, frames([...motif.notes, ...result.notes]));
  };
  const q = QUESTIONS[question];
  const dialogue = () => {
    const a = motifScore(q);
    if (answer.notes.length < 2) { play(a, frames(q.notes)); return; }
    const b = motifScore(answer), gap = .6;
    play({events: [...a.events, ...b.events.map(e => ({...e, at: e.at + a.duration + gap}))], duration: a.duration + gap + b.duration}, frames([...q.notes, ...answer.notes]));
  };
  const saved = explore.read().motifs;

  return <>
    <header className="explore-head compact">
      <h1>{t('explore.entries.experiments.title')}</h1>
      <p>{t('explore.entries.experiments.text')}</p>
    </header>

    <section className="piece-section experiment">
      <h2>{t('explore.experiments.motif')}</h2>
      <p className="section-note">{t('explore.experiments.motifText')}</p>
      <MotifStaff notes={motif.notes} rhythm={motif.rhythm} label={t('explore.experiments.original')}/>
      <KeyRow onKey={add(motif, setMotif)} sounding={sounding}/>
      <div className="experiment-tools">
        <button className="secondary" onClick={() => playMotif(motif)}>{t('explore.experiments.play')}</button>
        <button className="secondary" onClick={() => setMotif({notes: motif.notes.slice(0, -1), rhythm: motif.rhythm.slice(0, -1)})} disabled={!motif.notes.length}>{t('explore.experiments.undo')}</button>
        <button className="secondary" onClick={() => setMotif({notes: [], rhythm: []})} disabled={!motif.notes.length}>{t('explore.experiments.clear')}</button>
        <button className="secondary" onClick={() => { explore.saveMotif(motif); changed(); }} disabled={motif.notes.length < 2}>{t('explore.experiments.save')}</button>
      </div>
      {message && <p className="explore-message" role="status">{message}</p>}
    </section>

    <section className="piece-section experiment">
      <h2>{t('explore.experiments.transforms')}</h2>
      <div className="explore-tabs" role="group" aria-label={t('explore.experiments.transforms')}>
        {TRANSFORMS.map(x => <button key={x.id} aria-pressed={transform === x.id} onClick={() => setTransform(x.id)}>{x.label}</button>)}
      </div>
      <p className="section-note">{chosen.explain}</p>
      <MotifStaff notes={result.notes} rhythm={result.rhythm} label={t('explore.experiments.result')}/>
      <button className="primary" onClick={both}>{t('explore.experiments.playBoth')}</button>
    </section>

    <section className="piece-section experiment">
      <h2>{t('explore.experiments.dialogue')}</h2>
      <p className="section-note">{t('explore.experiments.dialogueText')}</p>
      <p>{q.text}</p>
      <MotifStaff notes={q.notes} rhythm={q.rhythm} label={t('explore.experiments.question')}/>
      <MotifStaff notes={answer.notes} rhythm={answer.rhythm} label={t('explore.experiments.answer')}/>
      <KeyRow onKey={add(answer, setAnswer)} sounding={sounding}/>
      <p className="section-note">{t('explore.experiments.hint')}</p>
      <div className="experiment-tools">
        <button className="primary" onClick={dialogue}>{answer.notes.length >= 2 ? t('explore.experiments.answer') : t('explore.experiments.question')}</button>
        <button className="secondary" onClick={() => setAnswer({notes: answer.notes.slice(0, -1), rhythm: answer.rhythm.slice(0, -1)})} disabled={!answer.notes.length}>{t('explore.experiments.undo')}</button>
        <button className="secondary" onClick={() => { setQuestion((question + 1) % QUESTIONS.length); setAnswer({notes: [], rhythm: []}); }}>{t('explore.experiments.nextQuestion')}</button>
      </div>
    </section>

    {saved.length > 0 && <section className="piece-section">
      <h2>{t('explore.experiments.saved')}</h2>
      <ul className="saved-motifs">{saved.map(m => <li key={m.at}>
        <span>{m.notes.map(n => KEY_NAMES[KEYS.indexOf(n)] ?? n).join(' · ')}</span>
        <button className="secondary" onClick={() => setMotif({notes: m.notes, rhythm: m.rhythm})}>{t('explore.experiments.load')}</button>
        <button className="quiet" onClick={() => { explore.removeMotif(m.at); changed(); }}>{t('explore.experiments.remove')}</button>
      </li>)}</ul>
    </section>}

    <section className="piece-section studio-link">
      <h2>{t('explore.experiments.studio')}</h2>
      <p className="section-note">{t('explore.experiments.studioText')}</p>
      <button className="secondary" onClick={() => go('studio')}>{t('explore.experiments.openStudio')}</button>
    </section>
  </>;
}
