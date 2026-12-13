// Explore → Music, V6.1 (internal preview): the library of 24 works, the universal work
// player and the sources page. Data come only from the Music Registry (src/music/registry.js);
// sound only through the shared transport (src/music/transport.js).
//
// LISTENING_CONTRACT: a card opens the work directly; one work screen with cover, title,
// composer, synchronised contour, progress, play/pause, repeat and tempo; one optional
// detail that plays a window of the full score and returns to the whole; sources live on
// their own page. No XP, no mandatory steps, no permanent mixer.

import KnowledgeEntry from './KnowledgeEntry.jsx';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {musicRegistry, filterLibrary, isFavorite, SEGMENTS} from '../music/registry.js';
import {useMusicTransport} from '../music/use-music-transport.js';
import {contourSvg, BEAT_PX, LAYER_COLORS} from '../music/contour.js';
import {hasExploration, loadExploration} from '../music/explorations/index.js';
import {VoiceExploration, SpeedChoice} from './VoiceExploration.jsx';
import SuggestWork from './SuggestWork.jsx';
import WorkMicroscope from './WorkMicroscope.jsx';
import {WORK_EXCERPTS} from '../explore/work-excerpts.js';
import {PUBLISHED as V5_PUBLISHED, excerptOf} from '../explore/catalog.js';

/** Internal edition codes (R8 …) are for the registry, not for the reader. */
const cleanCredit = text => String(text || '').replace(/\s*\bR\d+\b/g, '').trim();
// The reader sees what the recording is, never the state of the editorial work behind it
// (checks, review rounds, bar counts): those stay in the registry.
const EDITORIAL = /звірк|review|correction|приймання|не повна партитура|записаних тактів/i;
const editionLabel = work => {
  const raw = String(work.edition || work.editorialRevision || '');
  if (/^R\d+$/.test(raw)) return 'Нова навчальна гармонізація застосунку';
  const text = raw.replace(/^R\d+\s*[—–-]\s*/, '');
  if (EDITORIAL.test(text)) return /фрагмент|excerpt|mm\./i.test(text) ? 'Нотний фрагмент, набраний для застосунку' : 'Ноти, набрані для застосунку';
  return text ? text[0].toUpperCase() + text.slice(1) : '';
};
import '../explore/music-v6.css';

// Library view state survives the trip to a work page and back (and a reload of the tab).
const MEMORY_KEY = 'ear-training-music-library-view';
function readMemory() {
  try { return {query: '', segment: 'all', scroll: 0, ...JSON.parse(globalThis.sessionStorage?.getItem(MEMORY_KEY) || '{}')}; }
  catch { return {query: '', segment: 'all', scroll: 0}; }
}
function writeMemory(value) {
  try { globalThis.sessionStorage?.setItem(MEMORY_KEY, JSON.stringify(value)); } catch { /* private mode */ }
}

function toggleFavoriteWork(explore, work) {
  const favorites = explore.read().favorites;
  if (isFavorite(work, favorites)) {
    for (const id of [work.id, ...(work.aliases || [])]) if (explore.read().favorites.includes(id)) explore.toggleFavorite(id);
  } else {
    explore.toggleFavorite(work.id);
  }
}

function useRegistryCall(call, deps) {
  const [result, setResult] = useState({status: 'loading', value: null, error: ''});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setResult({status: 'loading', value: null, error: ''});
    call().then(
      value => { if (alive) setResult({status: 'ready', value, error: ''}); },
      error => { if (alive) setResult({status: 'error', value: null, error: error?.message || ''}); }
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  return [result, () => setAttempt(n => n + 1)];
}

// ------------------------------------------------------------------ library

export function MusicLibrary({explore, changed, go, known = 0}) {
  const registry = musicRegistry();
  const [memory] = useState(readMemory);
  const [query, setQuery] = useState(memory.query);
  const [segment, setSegment] = useState(SEGMENTS.includes(memory.segment) ? memory.segment : 'all');
  const [library, retry] = useRegistryCall(() => registry.library(), []);
  const favorites = explore.read().favorites;
  const works = library.status === 'ready' ? library.value : [];
  const list = filterLibrary(works, {query, segment, favorites});
  const restored = useRef(false);

  useEffect(() => { writeMemory({...readMemory(), query, segment}); }, [query, segment]);
  useLayoutEffect(() => {
    if (restored.current || library.status !== 'ready') return;
    restored.current = true;
    if (memory.scroll > 0) globalThis.scrollTo?.(0, memory.scroll);
  }, [library.status, memory.scroll]);

  const open = work => {
    writeMemory({query, segment, scroll: globalThis.scrollY || 0});
    go(`work:${work.id}`);
  };

  return <div className="music-v6">
    <header className="explore-head compact">
      <h1>{t('explore.library.title')}</h1>
      <p>{t('explore.library.intro')}</p>
    </header>
    <KnowledgeEntry count={known} go={go}/>
    <div className="library-tools">
      <label className="explore-search">
        <span aria-hidden="true">⌕</span>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('explore.library.search')} aria-label={t('explore.library.search')}/>
      </label>
      <SuggestWork/>
      <div className="explore-tabs" role="group" aria-label={t('explore.library.title')}>
        {SEGMENTS.map(id => <button key={id} aria-pressed={segment === id} onClick={() => setSegment(id)}>{t(`explore.library.segments.${id}`)}</button>)}
      </div>
    </div>

    {library.status === 'loading' && <p className="music-status" role="status">{t('explore.library.loading')}</p>}
    {library.status === 'error' && <div className="music-status is-error" role="alert">
      <p>{t('explore.library.loadError')}</p>
      <button className="secondary" onClick={retry}>{t('explore.library.retry')}</button>
    </div>}

    {library.status === 'ready' && <>
      <p className="library-count" aria-live="polite">{t('explore.library.count', {n: list.length})}</p>
      <ul className="work-grid">
        {list.map(work => {
          const liked = isFavorite(work, favorites);
          return <li key={work.id} className={`work-card region-${work.region === 'UA' ? 'ua' : 'world'}`}>
            <button className="work-open" onClick={() => open(work)} aria-label={t('explore.library.open', {title: work.title})}>
              <span className="work-art" aria-hidden="true">
                {work.cover && <img src={registry.coverURL(work)} alt="" width={work.cover.width} height={work.cover.height} loading="lazy" decoding="async"/>}
              </span>
              <span className="work-text">
                <strong>{work.title}</strong>
                <span>{cleanCredit(work.composer)}</span>
                <span className="work-skills">{(work.skills || []).slice(0, 2).map(skill => <small key={skill}>{skill}</small>)}</span>
              </span>
            </button>
            <button className="work-heart" aria-pressed={liked}
              aria-label={t(liked ? 'explore.library.unfavorite' : 'explore.library.favorite', {title: work.title})}
              onClick={() => { toggleFavoriteWork(explore, work); changed(); }}>
              <span aria-hidden="true">{liked ? '♥' : '♡'}</span>
            </button>
          </li>;
        })}
      </ul>
      {!list.length && <div className="music-empty">
        <p>{segment === 'favorites' && !query ? t('explore.library.noFavorites') : t('explore.library.empty')}</p>
        {query && <button className="secondary" onClick={() => setQuery('')}>{t('explore.library.clear')}</button>}
      </div>}
    </>}
  </div>;
}

// ------------------------------------------------------------------ work page

const clock = seconds => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const speedText = value => String(value).replace('.', ',');

export function WorkPage({id, explore, changed, services, go}) {
  const registry = musicRegistry();
  const [loaded, retry] = useRegistryCall(async () => {
    const work = await registry.get(id);
    if (!work) throw Error(t('explore.work.missing'));
    const excerpt = await registry.timeline(work.id, 'excerpt');
    return {work, excerpt};
  }, [id]);
  const [transport, state] = useMusicTransport(services.audio);
  const [mode, setMode] = useState('whole'); // 'whole' | 'detail'
  const [exploring, setExploring] = useState(false);
  const wholePosition = useRef(0);
  const entryButton = useRef(null);
  const explorationEntry = useRef(null);
  const [guide, setGuide] = useState(null);
  useEffect(() => {
    if (!hasExploration(id)) return undefined;
    let alive = true;
    loadExploration(id).then(config => { if (alive) setGuide(config); }, () => {});
    return () => { alive = false; };
  }, [id]);

  const work = loaded.value?.work;
  const excerpt = loaded.value?.excerpt;

  // Load the listening excerpt into the transport. Never starts sound by itself.
  useEffect(() => {
    if (!transport || !excerpt) return;
    transport.load({workId: excerpt.id, kind: 'excerpt', timeline: excerpt});
    setMode('whole');
  }, [transport, excerpt]);

  if (loaded.status === 'loading') return <p className="music-status" role="status">{t('explore.work.loading')}</p>;
  if (loaded.status === 'error') {
    return <div className="music-status is-error" role="alert">
      <p>{loaded.error === t('explore.work.missing') ? t('explore.work.missing') : t('explore.work.error')}</p>
      {loaded.error !== t('explore.work.missing') && <button className="secondary" onClick={retry}>{t('explore.work.retry')}</button>}
    </div>;
  }

  const liked = isFavorite(work, explore.read().favorites);
  const v5Piece = V5_PUBLISHED.find(p => work.aliases?.includes(p.id));
  const guided = hasExploration(work.id);

  // Entering the exploration: remember the excerpt position, stop it, hand the transport over.
  const enterExploration = () => {
    wholePosition.current = state?.kind === 'excerpt' ? transport.frame().positionSeconds : 0;
    transport.pause();
    setExploring(true);
    requestAnimationFrame(() => explorationEntry.current?.scrollIntoView({block: 'start', behavior: 'smooth'}));
  };
  // Leaving it: the excerpt comes back at the remembered position, without sound.
  const exitExploration = async () => {
    setExploring(false);
    transport.load({workId: work.id, kind: 'excerpt', timeline: excerpt});
    await transport.seek(wholePosition.current);
    requestAnimationFrame(() => entryButton.current?.focus());
  };

  // Generated one-line descriptions («… Дослідження цифрового музичного матеріалу V6 …») are service text, not a story.
  const story = guide?.about && !/Дослідження цифрового музичного матеріалу/.test(guide.about) ? guide.about : '';
  // «Нотний мікроскоп» opens inside the player card (WorkMicroscope), never on an older page.
  // The excerpt comes from the older piece (same music) or from the library's own excerpts (V15).
  const scoreExcerpt = v5Piece ? excerptOf(v5Piece) : WORK_EXCERPTS[work.id] ?? null;
  const microscope = scoreExcerpt ? {excerpt: scoreExcerpt, audio: services.audio, onListened: layers => {
    if (!v5Piece) return;
    explore.discover?.(v5Piece.id, 'microscope');
    if (layers) explore.discover?.(v5Piece.id, 'layers');
    changed();
  }} : null;
  const heading = <div className="work-heading">
    <h1>{work.title}</h1>
    <p className="work-composer">{cleanCredit(work.composer)}</p>
    <p className="work-skills">{(work.skills || []).slice(0, 2).map(skill => <small key={skill}>{skill}</small>)}</p>
    {story && <p className="work-about">{story}</p>}
    {work.pianoAdaptation && <p className="work-adaptation"><strong>{t('explore.work.adaptation')}.</strong> {t('explore.work.adaptationText')}</p>}
    <button className="work-favorite" aria-pressed={liked} onClick={() => { toggleFavoriteWork(explore, work); changed(); }}>
      <span aria-hidden="true">{liked ? '♥' : '♡'}</span> {liked ? t('explore.work.unfavorite') : t('explore.work.favorite')}
    </button>
  </div>;
  const cover = work.cover && <div className={`work-cover ${work.cover?.width < 300 ? 'is-small' : ''}`}>
    <img src={registry.coverURL(work)} alt="" width={work.cover.width} height={work.cover.height}/>
  </div>;
  const player = !exploring && transport && state && state.workId === work.id;

  // E03 composition for works with a guided exploration: information on the left, the
  // atmosphere (approved cover) with the player on the right, the exploration below.
  if (guided) {
    return <article className={`work-page work-e03 region-${work.region === 'UA' ? 'ua' : 'world'}`}>
      <div className="work-e03-grid">
        <section className="work-info" aria-label={work.title}>{heading}</section>
        <section className="work-stage" aria-label={t('explore.work.contour')}>
          {work.cover && <div className="work-banner"><img src={registry.coverURL(work)} alt="" width={work.cover.width} height={work.cover.height}/></div>}
          {player && <Player transport={transport} state={state} work={work} mode="whole" registry={registry} compact microscope={microscope}/>}
        </section>
      </div>
      <div ref={explorationEntry} className="work-exploration-slot">
        {exploring
          ? <VoiceExploration work={work} transport={transport} registry={registry} explore={explore} onExit={exitExploration}/>
          : guide && <GuidedEntry entry={guide} buttonRef={entryButton} onEnter={enterExploration} explore={explore}/>}
      </div>
    </article>;
  }

  return <article className={`work-page region-${work.region === 'UA' ? 'ua' : 'world'}`}>
    <section className="work-hero" aria-label={work.title}>
      {cover}
      {heading}
    </section>

    {transport && state && state.workId === work.id && <Player transport={transport} state={state} work={work}
      mode={mode} microscope={microscope}
      registry={registry}
      onDetail={async window => {
        wholePosition.current = state.kind === 'excerpt' ? state.positionSeconds : 0;
        const full = await registry.timeline(work.id, 'full');
        transport.load({workId: work.id, kind: 'full', timeline: full});
        setMode('detail');
        await transport.setLoopWindow(window.id, {repeat: false});
        await transport.play();
      }}
      onWhole={async () => {
        transport.load({workId: work.id, kind: 'excerpt', timeline: excerpt});
        setMode('whole');
        await transport.seek(wholePosition.current);
      }}/>}

  </article>;
}

function GuidedEntry({entry, buttonRef, onEnter, explore}) {
  const saved = explore.readExploration?.(entry.id);
  const done = saved ? Object.values(saved.steps || {}).filter(s => s === 'completed').length : 0;
  return <section className="work-entry" aria-labelledby="work-entry-title">
    <div>
      <p className="ve-tag">{t('explore.exploration.tag')}</p>
      <h2 id="work-entry-title">{entry.title}</h2>
      <p>{entry.question}</p>
      <p className="section-note">{entry.entry?.text}</p>
    </div>
    <button ref={buttonRef} className="primary" onClick={onEnter}>{entry.entry?.label}{done ? ` · ${done}/${entry.steps.length}` : ''}</button>
  </section>;
}

function Player({transport, state, work, registry, mode, onDetail, onWhole, compact = false, microscope = null}) {
  const [lens, setLens] = useState('contour'); // 'contour' | 'microscope'
  const lensRef = useRef(lens);
  lensRef.current = lens;
  const showLens = next => { if (next === 'microscope') transport.pause(); setLens(next); };
  const view = useRef(null);
  const strip = useRef(null);
  const range = useRef(null);
  const timeText = useRef(null);
  const measureText = useRef(null);
  const dragging = useRef(false);
  const [timeline, setTimeline] = useState(null);

  // The timeline the picture shows is the one loaded in the transport (excerpt or full).
  useEffect(() => {
    let alive = true;
    registry.timeline(work.id, state.kind).then(value => { if (alive) setTimeline(value); });
    return () => { alive = false; };
  }, [registry, work.id, state.kind]);

  const focusWindow = useMemo(() => {
    const id = work.focus?.previewWindow;
    return work.full.windows.find(w => w.id === id) || null;
  }, [work]);

  const picture = useMemo(() => timeline && contourSvg(timeline, {title: t('explore.work.contour')}), [timeline]);

  // One rAF loop reads the transport position from the audio clock; nothing counts time here.
  useEffect(() => {
    if (!picture) return undefined;
    const host = view.current;
    // Bars are looked up live: React may replace the SVG node when the page re-renders.
    const bar = noteId => host.querySelector(`[data-id="${CSS.escape(noteId)}"]`);
    let lit = new Set();
    let frame = 0;
    const draw = () => {
      const f = transport.frame();
      const now = new Set(f.activeNoteIds);
      for (const noteId of lit) if (!now.has(noteId)) bar(noteId)?.classList.remove('on');
      for (const noteId of now) if (!lit.has(noteId) || !bar(noteId)?.classList.contains('on')) bar(noteId)?.classList.add('on');
      lit = now;
      const x = f.positionBeat * BEAT_PX;
      const width = strip.current?.clientWidth || 0;
      const shift = Math.max(0, Math.min(picture.width - width, x - width * 0.3));
      if (host.firstElementChild) host.firstElementChild.style.transform = `translateX(${-shift}px)`;
      strip.current?.style.setProperty('--playhead', `${x - shift}px`);
      if (range.current && !dragging.current) range.current.value = String(f.positionSeconds);
      if (timeText.current) timeText.current.textContent = t('explore.work.time', {current: clock(f.positionSeconds), total: clock(timeline.duration)});
      if (measureText.current) measureText.current.textContent = f.currentMeasure ? t('explore.work.measure', {n: f.currentMeasure}) : '';
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [picture, transport, timeline]);

  // Silent voices fade in the picture too (state shown by shape and text as well, not colour only).
  useEffect(() => {
    const host = view.current;
    if (!host || !picture) return;
    for (const [layer, voice] of Object.entries(state.voices || {})) {
      host.querySelectorAll(`[data-layer="${CSS.escape(layer)}"]`).forEach(el => el.classList.toggle('is-silent', !voice.audible));
    }
  }, [state.voices, picture]);

  // Keyboard: Space plays/pauses, arrows move 5 s (no ±5 buttons on screen).
  useEffect(() => {
    const onKey = event => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
      if (lensRef.current !== 'contour') return;
      if (event.code === 'Space' && tag !== 'BUTTON') { event.preventDefault(); transport.toggle(); }
      if (event.code === 'ArrowRight' || event.code === 'ArrowLeft') {
        event.preventDefault();
        const f = transport.frame();
        transport.seek(f.positionSeconds + (event.code === 'ArrowRight' ? 5 : -5));
      }
    };
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, [transport]);

  // One button per voice says whether it sounds. With a solo active, switching a silent voice
  // on adds it to the soloed group; otherwise the button mutes and unmutes.
  const toggleVoice = layerId => {
    const voices = state.voices || {};
    const voice = voices[layerId];
    const anySolo = Object.values(voices).some(v => v.solo);
    if (anySolo) {
      if (voice.muted) transport.setMuted(layerId, false);
      transport.setSolo(layerId, !voice.audible);
    } else {
      transport.setMuted(layerId, !voice.muted);
    }
  };

  const playing = state.status === 'playing';
  const preparing = state.status === 'preparing';
  const layers = timeline?.layers || [];
  const colorOf = picture?.colorOf;

  return <>
    <section className="work-player" aria-label={work.title}>
      {mode === 'detail' && <p className="detail-banner" role="status">{t('explore.work.detailPlaying')}: {focusWindow?.label}</p>}
      <div className="contour-head">
        {microscope
          ? <div className="view-switch" role="group" aria-label={t('explore.work.viewSwitch')}>
              <button type="button" aria-pressed={lens === 'contour'} onClick={() => showLens('contour')}>{t('explore.work.contour')}</button>
              <button type="button" aria-pressed={lens === 'microscope'} onClick={() => showLens('microscope')}>{t('explore.work.microscope')}</button>
            </div>
          : <h2>{t('explore.work.contour')}</h2>}
        <span className="contour-measure" ref={measureText} aria-live="off" hidden={lens !== 'contour'}/>
      </div>
      {lens === 'microscope' && microscope && <WorkMicroscope excerpt={microscope.excerpt} audio={microscope.audio} onBeforePlay={() => transport.pause()} onListened={microscope.onListened}/>}
      <div className="work-contour-body" hidden={lens !== 'contour'}>
      <div className="contour-strip" ref={strip}>
        <div className="contour-view" ref={view} dangerouslySetInnerHTML={{__html: picture?.svg || ''}}/>
        <span className="contour-playhead" aria-hidden="true"/>
      </div>

      <div className="transport-row">
        <button className="play-button" onClick={() => transport.toggle()} aria-pressed={playing} disabled={!timeline}>
          <span aria-hidden="true">{playing || preparing ? '❚❚' : '▶'}</span>
          <span>{preparing ? t('explore.work.preparing') : playing ? t('explore.work.pause') : t('explore.work.play')}</span>
        </button>
        <button className="secondary replay-button" onClick={() => transport.restart()} disabled={!timeline}>
          <span aria-hidden="true">↺</span> {t('explore.work.replay')}
        </button>
        <span className="transport-time" ref={timeText}/>
      </div>
      <input ref={range} className="progress" type="range" min="0" max={timeline?.duration || 1} step="0.05" defaultValue="0"
        aria-label={t('explore.work.progress')}
        onPointerDown={() => { dragging.current = true; }}
        onPointerUp={() => { dragging.current = false; }}
        onChange={event => transport.seek(Number(event.target.value))}/>
      {!compact && <SpeedChoice speed={state.speed} onPick={value => transport.setSpeed(value)}/>}
      {state.status === 'ended' && mode === 'whole' && <p className="music-status" role="status">{t('explore.work.ended')}</p>}
      {state.error && <p className="music-status is-error" role="alert">{state.error}</p>}
      </div>
    </section>

    {!compact && work.voiceControl && mode === 'whole' && layers.length > 1 && <details className="work-voices">
      <summary>{t('explore.work.voices')}</summary>
      <p className="section-note">{t('explore.work.voicesText')}</p>
      <ul>
        {layers.map(layer => {
          const voice = state.voices[layer.id] || {muted: false, solo: false, audible: true};
          return <li key={layer.id} className={voice.audible ? '' : 'is-silent'}>
            <span className="voice-name"><i style={{background: colorOf?.get(layer.id) || LAYER_COLORS[0]}} aria-hidden="true"/>{layer.label}</span>
            <button className="voice-toggle" aria-pressed={voice.audible} onClick={() => toggleVoice(layer.id)}>
              {voice.audible ? t('explore.work.voiceOn') : t('explore.work.voiceOff')}
            </button>
            <button className="voice-solo" aria-pressed={voice.solo} onClick={() => transport.setSolo(layer.id, !voice.solo)}>{t('explore.work.solo')}</button>
          </li>;
        })}
      </ul>
      <button className="quiet" onClick={() => transport.clearVoices()}>{t('explore.work.allVoices')}</button>
    </details>}

    {!compact && work.focus && focusWindow && <section className="work-detail">
      <h2>{work.focus.headline}</h2>
      <p>{work.focus.prompt}</p>
      {mode === 'whole'
        ? <button className="secondary" onClick={() => onDetail(focusWindow)}>{work.focus.button || t('explore.work.detail')}</button>
        : <>
          {state.status === 'ended' && <p className="detail-reflection">{work.focus.reflection}</p>}
          <button className="primary" onClick={onWhole}>{t('explore.work.backToWhole')}</button>
        </>}
    </section>}
  </>;
}

// ------------------------------------------------------------------ sources

/** A source address as people read it: «Добрий_вечір_тобі.png», not «%D0%94…». */
function readableUrl(url) {
  try { return decodeURI(url); } catch { return url; }
}

export function MusicSources() {
  const registry = musicRegistry();
  const [loaded, retry] = useRegistryCall(() => registry.load(), []);
  if (loaded.status === 'loading') return <p className="music-status" role="status">{t('explore.library.loading')}</p>;
  if (loaded.status === 'error') return <div className="music-status is-error" role="alert"><p>{t('explore.library.loadError')}</p><button className="secondary" onClick={retry}>{t('explore.library.retry')}</button></div>;
  const works = loaded.value.works;
  const group = kind => works.filter(w => w.kind === kind);
  const row = work => {
    // A public index carries only the clean licence and credit (release-gate.js publicWork).
    if (work.rights.license !== undefined) return <li key={work.id} className="source-entry">
      <h3>{work.title} <span>· {cleanCredit(work.composer) || t('explore.sources.unknown')}</span></h3>
      <dl>
        <dt>{t('explore.sources.credit')}</dt><dd>{work.rights.credit || t('explore.sources.unknown')}</dd>
        <dt>{t('explore.sources.license')}</dt><dd>{work.rights.license || t('explore.sources.unknown')}</dd>
        {work.rights.source && <><dt>{t('explore.sources.source')}</dt><dd><a href={work.rights.source} target="_blank" rel="noreferrer noopener">{readableUrl(work.rights.source)}</a></dd></>}
      </dl>
    </li>;
    const r5 = work.rights.r5 || {};
    return <li key={work.id} className="source-entry">
      <h3>{work.title} <span>· {cleanCredit(work.composer) || t('explore.sources.unknown')}</span></h3>
      <dl>
        <dt>{t('explore.sources.edition')}</dt><dd>{editionLabel(work) || t('explore.sources.unknown')}</dd>
        <dt>{t('explore.sources.editor')}</dt><dd>{r5.digitalEditor || t('explore.sources.unknown')}</dd>
        <dt>{t('explore.sources.license')}</dt><dd>{r5.license || t('explore.sources.unknown')}</dd>
        <dt>{t('explore.sources.status')}</dt><dd>{work.rights.hold ? t('explore.sources.hold') : work.rights.status}</dd>
        {r5.conditions && <><dt>{t('explore.sources.conditions')}</dt><dd>{r5.conditions}</dd></>}
        {(r5.source || work.sourceUrl) && <><dt>{t('explore.sources.source')}</dt><dd><a href={r5.source || work.sourceUrl} target="_blank" rel="noreferrer noopener">{readableUrl(r5.source || work.sourceUrl)}</a></dd></>}
      </dl>
      {work.release.notBefore && <p className="source-date">{t('explore.sources.notBefore', {date: work.release.notBefore.split('-').reverse().join('.')})}</p>}
    </li>;
  };
  return <article className="music-sources">
    <header className="explore-head compact">
      <h1>{t('explore.sources.title')}</h1>
      <p>{t('explore.sources.intro')}</p>
    </header>
    <h2>{t('explore.sources.library')}</h2>
    <ul>{group('library').map(row)}</ul>
    <h2>{t('explore.sources.training')}</h2>
    <ul>{group('training').map(row)}</ul>
    <p><a href="/audio-credits.html" target="_blank" rel="noreferrer">{t('explore.sources.samples')}</a></p>
  </article>;
}
