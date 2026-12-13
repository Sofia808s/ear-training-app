// Explore («Відкриття»): Music, Games, Trainer, Experiments.
// It also hosts the earlier spaces (knowledge library, music stories, studio, echo and
// rhythm practice) so that nothing useful is lost and there is one way in.
// Free space, independent of the course: no course XP, no locks.

import KnowledgeEntry, {knownRules} from './KnowledgeEntry.jsx';
import {lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {usePlayer} from '../explore/use-player.js';
import {t, messages} from '../i18n/index.js';
import {COLLECTIONS, RIGHTS, LAYER_NAMES, ABOUT, QUESTIONS as PIECE_QUESTIONS, searchPieces, pieceById, excerptOf} from '../explore/catalog.js';
import {microscopeSvg, excerptAudio} from '../explore/score-view.js';
import {pieceCover} from '../explore/piece-covers.js';
import {createExploreStore} from '../explore/state.js';
import {exploreVignette} from '../design/vignettes.js';
import ExploreGames from './ExploreGames.jsx';
import TrainerSpace from './TrainerSpace.jsx';
import {MusicLibrary, WorkPage, MusicSources} from './MusicLibrary.jsx';
import {musicRegistry} from '../music/registry.js';
import {KnowledgeLibrary, MusicStory} from './ExperienceSpaces.jsx';
import {ExperimentsHub, Workshop, ToolSwitch, TOOLS} from './Workshops.jsx';
import {OneTimeHint} from './Settings.jsx';
import '../explore/explore.css';

// Where the back button of each inner page leads.
const PARENT = {audition: 'music', piece: 'music', work: 'music', sources: 'music', knowledge: 'music', stories: 'music', game: 'games', lab: 'experiments'};
// V18: the work library is the music space of every build. The public build lists only the works
// its release gate opened (owner's release decision 13.12.2026); the preview channel lists all.
const V6_LIBRARY = true;
// Owner's listening of V6 candidates: preview channel only; the public build drops the chunk.
/* global __MUSIC_CHANNEL__ */
// A literal check, so the public build folds it to false and emits no audition chunk.
const BindingAudition = typeof __MUSIC_CHANNEL__ !== 'undefined' && __MUSIC_CHANNEL__ === 'preview' ? lazy(() => import('./BindingAudition.jsx')) : null;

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
  const known = knownRules(store.read());
  if (area === 'music') body = V6_LIBRARY ? <MusicLibrary explore={explore} changed={changed} go={go} known={known}/> : <MusicSpace explore={explore} changed={changed} go={go} known={known}/>;
  else if (area === 'work' && V6_LIBRARY) body = <WorkPage key={id} id={id} explore={explore} changed={changed} services={services} go={go}/>;
  else if (area === 'sources' && V6_LIBRARY) body = <MusicSources/>;
  else if (area === 'audition' && BindingAudition) body = <Suspense fallback={<p>{t('ui.loading')}</p>}><BindingAudition services={services}/></Suspense>;
  else if (area === 'piece' && V6_LIBRARY) body = <PieceToWork key={id} id={id} fallback={<PiecePage catalog={catalog} piece={pieceById(id)} explore={explore} changed={changed} services={services} navigate={navigate} go={go}/>}/>;
  else if (area === 'piece') body = <PiecePage catalog={catalog} piece={pieceById(id)} explore={explore} changed={changed} services={services} navigate={navigate} go={go}/>;
  else if (area === 'games' || area === 'game') body = <ExploreGames game={area === 'game' ? id : null} explore={explore} changed={changed} services={services} go={go}/>;
  else if (area === 'trainer') body = <TrainerSpace store={store} catalog={catalog} navigate={navigate}/>;
  else if (area === 'experiments' || area === 'studio') body = <ExperimentsHub explore={explore} changed={changed} services={services} go={go}/>;
  else if (area === 'lab' && TOOLS.includes(id?.split('.')[0])) body = <><ToolSwitch current={id.split('.')[0]} go={go}/><Workshop key={id.split('.')[0]} tool={id.split('.')[0]} param={id.split('.')[1] || null} explore={explore} changed={changed} services={services} go={go} onState={onState}/></>;
  else if (area === 'knowledge') body = <HostedSpace title={t('explore.hosted.knowledge')} text={t('explore.hosted.knowledgeText')}><KnowledgeLibrary store={store} catalog={catalog} open={open} start={start}/></HostedSpace>;
  else if (area === 'stories') body = <HostedSpace title={t('explore.hosted.stories')} text={t('explore.hosted.storiesText')}><MusicStory audio={services.audio}/></HostedSpace>;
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

function MusicSpace({explore, changed, go, known = 0}) {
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
    <KnowledgeEntry count={known} go={go}/>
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
      {list.map(p => { const cover = pieceCover(p.id); return <li key={p.id} className={cover ? `has-cover region-${cover.region}` : 'no-cover'}>
        <button className="piece-card" onClick={() => go(`piece:${p.id}`)}>
          <span className="work-art piece-art" aria-hidden="true">
            {cover && <img src={cover.src} alt="" width={cover.width} height={cover.height} loading="lazy" decoding="async"/>}
          </span>
          <strong>{p.title}</strong>
          <span>{p.author}</span>
          <small className={p.excerpt ? 'is-ready' : 'is-preparing'}>{p.excerpt ? t('explore.music.ready') : t('explore.music.preparing')}</small>
        </button>
        <button className="favorite-toggle" aria-pressed={favorites.includes(p.id)} aria-label={`${favorites.includes(p.id) ? t('explore.music.unfavorite') : t('explore.music.favorite')}: ${p.title}`} onClick={() => { explore.toggleFavorite(p.id); changed(); }}>{favorites.includes(p.id) ? '♥' : '♡'}</button>
      </li>; })}
    </ul>
    {!list.length && <p className="explore-empty">{collection === 'favorites' && !query ? t('explore.music.noFavorites') : t('explore.music.empty')}</p>}
  </>;
}

/**
 * V13: an older piece link (lesson summary, favourites) opens the modern work page of the same
 * music, where the microscope now lives; the old page stays only for pieces without one.
 */
function PieceToWork({id, fallback}) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    musicRegistry().get(id).then(work => {
      if (!alive) return;
      if (work?.kind !== 'library') { setMissing(true); return; }
      history.replaceState(null, '', `#explore/${encodeURIComponent('work:' + work.id)}`);
      dispatchEvent(new HashChangeEvent('hashchange'));
    }).catch(() => alive && setMissing(true));
    return () => { alive = false; };
  }, [id]);
  return missing ? fallback : <p className="explore-empty">{t('ui.loading')}</p>;
}

function PiecePage({catalog, piece, explore, changed, services, navigate, go}) {
  const excerpt = useMemo(() => piece && excerptOf(piece), [piece]);
  const [hidden, setHidden] = useState([]);
  const {play, stop, playing} = usePlayer(services.audio);
  const graph = useRef(null);
  // The score is drawn at 1:1 for the room the paper really has, so short notes keep their spacing.
  const [room, setRoom] = useState(900);
  useEffect(() => {
    const host = graph.current;
    if (!host || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => setRoom(Math.max(280, Math.floor(entry.contentRect.width))));
    observer.observe(host);
    return () => observer.disconnect();
  }, [excerpt]);
  const view = useMemo(() => excerpt && microscopeSvg(excerpt, {hidden, width: room, fit: true}), [excerpt, hidden, room]);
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
      // A wide score follows the sounding notes sideways, smoothly.
      const lit = host.querySelector('.is-sounding');
      if (lit && host.scrollWidth > host.clientWidth) {
        const box = lit.getBoundingClientRect(), view = host.getBoundingClientRect();
        if (box.left < view.left + 24 || box.right > view.right - 24) host.scrollTo({left: host.scrollLeft + box.left - view.left - view.width * .3, behavior: 'smooth'});
      }
    });
  }
  const toggleLayer = name => { stop(); setHidden(h => h.includes(name) ? h.filter(x => x !== name) : [...h, name]); };
  const lessons = piece.lessons.map(id => catalog.getLesson(id)).filter(Boolean);

  return <article className="piece-page">
    <header className="explore-head compact">
      <span className="eyebrow">{piece.collections.map(c => COLLECTIONS.find(x => x.id === c).title).join(' · ')}</span>
      <h1>{piece.title}</h1>
      <p>{piece.author}</p>
      <button className="favorite-toggle big" aria-pressed={favorite} onClick={() => { explore.toggleFavorite(piece.id); changed(); }}>
        <span aria-hidden="true">{favorite ? '♥' : '♡'}</span> {favorite ? t('explore.music.unfavorite') : t('explore.music.favorite')}
      </button>
    </header>
    {ABOUT[piece.id] && <section className="piece-section piece-about">
      <h2>{t('explore.music.about')}</h2>
      <p>{ABOUT[piece.id]}</p>
    </section>}
    {excerpt ? <>
      {piece.warning && <p className="piece-warning" role="note">{piece.warning}</p>}
      <section className="piece-section piece-stage">
        {pieceCover(piece.id) && <div className="work-banner piece-banner"><img src={pieceCover(piece.id).src} alt="" width={pieceCover(piece.id).width} height={pieceCover(piece.id).height}/></div>}
        <div className="work-player piece-player">
          <h2>{t('explore.music.listenFor')}</h2>
          <p>{piece.listenFor}</p>
          <button className="primary" onClick={listen}>{playing ? t('explore.music.stop') : '▶ ' + t('explore.music.listen')}</button>
        </div>
      </section>
      <section className="piece-section">
        <h2>{t('explore.music.microscope')}</h2>
        <p className="section-note">{t('explore.music.microscopeText')}</p>
        <div className={`microscope-paper${view.fits ? '' : ' is-fit'}`} ref={graph} dangerouslySetInnerHTML={{__html: view.svg}}/>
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
