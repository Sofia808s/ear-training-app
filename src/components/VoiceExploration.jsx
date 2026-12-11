// Guided exploration scene. Template A — voices (UA02 «Дударик», UA01 «Щедрик», UA03 «Гра в
// зайчика», UA10 «Ой у вишневому саду», W06 Канон Пахельбеля, W12 Frère Jacques); template B —
// musical roles (W03 «Місячна соната»: melody, arpeggio, bass support from a role projection).
// One learning surface: a compact top row (way back, step), title, one instruction, voice
// lanes, compact voices, transport right under the scene, a short discovery and the way on.
// The work page's main player is hidden meanwhile: one transport, one playback interface.
// Individual mechanics come from the config only: later entries (entryBeats) and A/B
// fragments (action "compare") use the same scene, lanes and transport. A study timeline other
// than the full score (W12 educational canon, W03 role projection) comes from
// src/music/study-timeline.js and is loaded into the same transport; leaving restores the excerpt.

import {useEffect, useMemo, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {loadExploration, loadDerivedTimeline} from '../music/explorations/index.js';
import {studyTimelineFor} from '../music/study-timeline.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../music/exploration.js';
import {voiceLanes} from '../music/voice-lanes.js';
import {SPEEDS} from '../music/transport.js';
import {RhythmPicture, TapPad, MetronomeSwitch} from './PulseScene.jsx';
import {FormMap, RelationNote} from './FormScene.jsx';
import {sharedPitchRanges} from '../music/form.js';

const clock = seconds => {
  const s = Math.max(0, Math.floor(seconds + 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const speedText = value => String(value).replace('.', ',');
const MAIN_SPEEDS = [1, 0.75];

/**
 * Layers that really have a sounding note now (audio clock), as a stable array: a voice can be
 * switched on and still be silent until it enters (UA01, W06, W12, UA04).
 */
function useSoundingLayers(transport) {
  const [sounding, setSounding] = useState([]);
  useEffect(() => {
    let frame = 0;
    let last = '';
    const read = () => {
      const f = transport.getState().status === 'playing' ? transport.frame() : null;
      const ids = f ? [...new Set(f.activeLayerIds)].sort() : [];
      const key = ids.join('|');
      if (key !== last) { last = key; setSounding(ids); }
      frame = requestAnimationFrame(read);
    };
    read();
    return () => cancelAnimationFrame(frame);
  }, [transport]);
  return sounding;
}

function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const host = ref.current;
    if (!host) return undefined;
    const measure = () => setWidth(Math.round(host.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export function VoiceExploration({work, transport, registry, explore, onExit}) {
  const [setup, setSetup] = useState({status: 'loading', resolved: null, exploration: null});
  const [state, setState] = useState(null);

  // Config + full score → validated exploration on the page's single transport.
  useEffect(() => {
    let alive = true;
    let created = null;
    (async () => {
      try {
        const [config, full] = await Promise.all([loadExploration(work.id), registry.timeline(work.id, 'full')]);
        // The studied timeline: the full score, an educational derived score or a role projection.
        const study = await studyTimelineFor(config, full, {
          loadDerived: loadDerivedTimeline,
          isAllowed: async id => Boolean(await registry.get(id))
        });
        if (!alive) return;
        const resolved = resolveExploration(config, study);
        transport.load({workId: work.id, kind: study.kind, timeline: study});
        const store = {
          read: () => explore.readExploration?.(config.id) || null,
          write: value => {
            explore.saveExploration?.(config.id, value);
            if (value.finished) explore.discover?.(work.id, 'voice-exploration');
          }
        };
        created = createVoiceExploration({transport, resolved, store});
        await created.enter();
        if (!alive) { created.dispose(); return; }
        setSetup({status: 'ready', resolved, exploration: created, timeline: study});
      } catch (failure) {
        if (alive) setSetup({status: 'error', error: failure?.message || ''});
      }
    })();
    return () => {
      alive = false;
      created?.dispose();
    };
  }, [work.id, transport, registry, explore]);

  useEffect(() => setup.exploration?.subscribe(setState), [setup.exploration]);

  if (setup.status === 'loading' || (setup.status === 'ready' && !state)) {
    return <section className="voice-exploration is-loading"><p className="music-status" role="status">{t('explore.exploration.loading')}</p></section>;
  }
  if (setup.status === 'error') {
    return <section className="voice-exploration" role="alert">
      <p className="music-status is-error">{t('explore.exploration.error')}</p>
      <button className="secondary" onClick={onExit}>{t('explore.exploration.exit')}</button>
    </section>;
  }
  return <Scene setup={setup} state={state} transport={transport} onExit={onExit}/>;
}

function Scene({setup, state, transport, onExit}) {
  const {resolved, exploration, timeline} = setup;
  const config = resolved.config;
  const step = resolved.steps[state.stepIndex];
  const free = step.action === 'free-exploration';
  const playing = state.transport.status === 'playing';
  const preparing = state.transport.status === 'preparing';
  const heading = useRef(null);
  const sounding = useSoundingLayers(transport);

  const pulseTemplate = config.template === 'C';
  const tapStep = pulseTemplate && (step.action === 'pulse-tap' || free);

  // Keyboard: Space listens or pauses (not while a button or input has focus). In a template C
  // step with the tap field, Space is a tap while the music plays (never a second action).
  useEffect(() => {
    const onKey = event => {
      const tag = event.target?.tagName;
      if (event.code !== 'Space' || event.repeat) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || event.target?.isContentEditable) return;
      if (tapStep && playing) {
        if (event.target?.classList?.contains('tap-pad') || !['BUTTON', 'SUMMARY'].includes(tag)) {
          event.preventDefault();
          exploration.tap();
        }
        return;
      }
      if (['BUTTON', 'SUMMARY'].includes(tag)) return;
      event.preventDefault();
      if (playing || preparing) exploration.pause(); else exploration.listen();
    };
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, [exploration, playing, preparing, tapStep]);

  // On entry the scene moves to the top of the viewport, so the step and its main control are
  // visible without scrolling past the work page (a phone shows the cover above the scene).
  useEffect(() => {
    const section = heading.current?.closest('.voice-exploration');
    const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-reduced-motion');
    section?.scrollIntoView?.({block: 'start', behavior: reduce ? 'auto' : 'smooth'});
    heading.current?.focus({preventScroll: true});
  }, []);

  if (state.phase === 'completed') {
    return <section className="voice-exploration" aria-labelledby="ve-title">
      <SceneHead config={config} state={state} heading={heading} onExit={onExit}/>
      <div className="ve-complete">
        <h3>{t('explore.exploration.completedTitle')}</h3>
        <p>{t('explore.exploration.completedText')}</p>
        <ul className="ve-summary">
          {resolved.steps.map(s => <li key={s.id} data-state={state.statuses[s.id]}>
            {t('explore.exploration.summary', {title: s.title, state: stepStateText(s, state)})}
          </li>)}
        </ul>
        <div className="ve-nav">
          <button className="primary" onClick={onExit}>{t('explore.exploration.exit')}</button>
          <button className="secondary" onClick={() => exploration.restartExploration()}>{t('explore.exploration.restart')}</button>
        </div>
      </div>
    </section>;
  }

  return <section className={`voice-exploration${roles(config) ? ' is-roles' : ''}`} aria-labelledby="ve-title">
    <SceneHead config={config} state={state} steps={resolved.steps} heading={heading} onExit={onExit}/>
    <StepProgress steps={resolved.steps} state={state} onPick={index => exploration.goTo(index)}/>

    <div className="ve-stage" key={step.id}>
      <p className="ve-instruction" aria-live="polite"><strong>{step.title}.</strong> {step.instruction}</p>
      {config.template === 'D' && <FormMap resolved={resolved} step={step} state={state} transport={transport} exploration={exploration}/>}
      {pulseTemplate
        ? <RhythmPicture timeline={timeline} step={step} resolved={resolved} state={state} transport={transport} exploration={exploration}/>
        : <Lanes timeline={timeline} step={step} resolved={resolved} state={state} transport={transport} exploration={exploration}/>}
      {tapStep && <TapPad state={state} exploration={exploration}/>}
      {/* One melodic part (UA11): no mixer, nothing to switch. */}
      {resolved.voices.length > 1 && <Voices resolved={resolved} state={state} free={free} exploration={exploration} sounding={sounding}/>}
      <TransportBar step={step} state={state} free={free} transport={transport} exploration={exploration} roleMode={roles(config)}/>

      {state.notice && <p className="ve-notice" role="status">{state.notice === 'last-voice'
        ? t(roles(config) ? 'explore.exploration.lastRole' : 'explore.exploration.lastVoice')
        : t('explore.exploration.startFirst', {start: startLabel(step, state), action: step.actionLabel})}</p>}

      {state.phase === 'discovery' && <div className="ve-discovery" role="status">
        <h3>{t('explore.exploration.discoveryTitle')}</h3>
        {step.relation && <RelationNote step={step} resolved={resolved}/>}
        {step.action === 'pulse-tap' && <p className="ve-pulse-state">{t(state.taps.length ? 'explore.pulse.tappedDone' : 'explore.pulse.heard')}</p>}
        <p>{step.discovery}</p>
      </div>}

      <div className="ve-nav">
        {state.stepIndex > 0 && <button className="quiet" onClick={() => exploration.back()}>← {t('explore.exploration.back')}</button>}
        <span className="ve-nav-space"/>
        {free
          ? <button className="secondary" onClick={() => exploration.finish()}>{t('explore.exploration.finish')}</button>
          : state.phase === 'discovery'
            ? <button className="primary" onClick={() => exploration.next()}>{t('explore.exploration.next')} →</button>
            : <button className="quiet" onClick={() => exploration.skip()}>{t('explore.exploration.skip')}</button>}
      </div>
    </div>
  </section>;
}

/** «почуто», or for a pulse step «прослухано» / «відстукано» (taps are optional, never scored). */
function stepStateText(step, state) {
  const status = state.statuses[step.id];
  if (step.action === 'pulse-tap' && status === STEP_STATUS.completed) {
    return t(state.tapped?.[step.id] ? 'explore.pulse.stateTapped' : 'explore.pulse.stateHeard');
  }
  return t(`explore.exploration.stepState.${status}`);
}

/** Template B speaks of musical roles, template A of voices. */
const roles = config => config.template === 'B';

/**
 * W04 harmony cards: the pitch classes of a measure as Ukrainian note names. Only the white
 * keys are named here (all W04 cards); any other class is refused rather than spelled at random.
 */
const NATURALS = {0: 'до', 2: 'ре', 4: 'мі', 5: 'фа', 7: 'соль', 9: 'ля', 11: 'сі'};
function pitchClassNames(card) {
  return card.pitchClasses.map(pc => NATURALS[pc] ?? '?').join(' · ');
}

/** «Почути: сопрано і альт» — the label of the button that starts a combine step. */
function startLabel(step, state) {
  const names = state.voices.filter(v => step.audibleKeys.includes(v.key)).map(v => v.label.toLocaleLowerCase('uk'));
  return t('explore.exploration.startGroup', {voices: names.join(' і ')});
}

/**
 * Compact top row: the way back on the left, the step on the right, so the title keeps the
 * whole width below. On phones a slim progress strip stands between them (decorative: the
 * step text and the step list carry the same information).
 */
function SceneHead({config, state, steps, heading, onExit}) {
  const exitLabel = config.exit?.label || t('explore.exploration.exit');
  return <div className="ve-head">
    <div className="ve-top">
      <button className="quiet ve-exit" onClick={onExit} aria-label={exitLabel}>
        <span aria-hidden="true">←</span> <span className="ve-exit-long">{exitLabel}</span><span className="ve-exit-short">{t('explore.exploration.exitShort')}</span>
      </button>
      {state.phase !== 'completed' && <span className="ve-mini" aria-hidden="true">
        {steps.map((s, index) => <i key={s.id} data-state={state.statuses[s.id]} className={index === state.stepIndex ? 'is-current' : ''}/>)}
      </span>}
      <p className="ve-count">
        <span className="ve-count-long">{t('explore.exploration.tag')} · {t('explore.exploration.step', {n: state.stepIndex + 1, total: state.stepCount})}</span>
        <span className="ve-count-short">{t('explore.exploration.stepShort', {n: state.stepIndex + 1, total: state.stepCount})}</span>
      </p>
    </div>
    <h2 id="ve-title" ref={heading} tabIndex={-1}>{config.title}</h2>
    {config.sceneNote && <div className="ve-scene-note">
      <p>{config.sceneNote}</p>
      {config.sceneInfo && <details className="ve-info">
        <summary aria-label={t('explore.exploration.sceneInfo')}><span aria-hidden="true">i</span></summary>
        <p>{config.sceneInfo}</p>
      </details>}
    </div>}
  </div>;
}

function StepProgress({steps, state, onPick}) {
  return <ol className="ve-steps" aria-label={t('explore.exploration.stepNav')}>
    {steps.map((s, index) => {
      const status = state.statuses[s.id];
      const current = index === state.stepIndex;
      const label = current ? t('explore.exploration.stepState.current') : t(`explore.exploration.stepState.${status}`);
      return <li key={s.id} data-state={status} className={current ? 'is-current' : ''}>
        <button onClick={() => onPick(index)} aria-current={current ? 'step' : undefined} aria-label={`${index + 1}. ${s.title} — ${label}`}>
          <span className="ve-step-mark" aria-hidden="true">{status === STEP_STATUS.completed ? '✓' : index + 1}</span>
          <span className="ve-step-title">{s.title}</span>
          {status === STEP_STATUS.skipped && !current && <span className="ve-step-skip">{t('explore.exploration.stepState.skipped')}</span>}
        </button>
        <span className="ve-step-bar" aria-hidden="true"/>
      </li>;
    })}
  </ol>;
}

/**
 * The rows of the picture. A usual step: one row, all voices, the step window. An A/B step:
 * one row per fragment with the compared voices only, on one time scale.
 */
function laneRows(step, resolved, timeline, context, freeWindow = null) {
  // «такти 3–4» only where the source has a reliable meter (never invented).
  const measuresOf = range => {
    if (!resolved.showMeasures) return '';
    const from = timeline.map.measureAt(range.startBeat);
    const to = timeline.map.measureAt(range.endBeat - 1e-3);
    return from === to ? t('explore.exploration.measure', {n: from}) : t('explore.exploration.measures', {from, to});
  };
  const cardOf = id => resolved.harmonyCards.find(card => card.window === id) || null;
  if (context && step.context) {
    // The optional context (W03): its own window with every voice, nothing counted.
    const range = step.context.range;
    const measures = measuresOf(range);
    return [{id: `context-${step.id}`, range, voices: resolved.voices, entries: [], spans: [], label: step.context.label, measures}];
  }
  if (step.action !== 'compare') {
    const range = freeWindow ? resolved.windows[freeWindow] : step.windowRange;
    return [{id: freeWindow || step.window, range, voices: resolved.voices, entries: step.entries, spans: step.spans || [], label: ''}];
  }
  const voices = resolved.voices.filter(v => step.audibleKeys.includes(v.key));
  return step.fragments.map(f => ({id: f.id, range: f.range, voices, entries: [], spans: [], label: f.label, measures: measuresOf(f.range), card: cardOf(f.id)}));
}

function Lanes({timeline, step, resolved, state, transport, exploration}) {
  const host = useRef(null);
  const rowHosts = useRef([]);
  const playheads = useRef([]);
  const width = useWidth(host);
  const narrow = width > 0 && width < 560;
  const laneHeight = narrow ? 40 : 56;
  // Stable across renders: a fresh {} would rebuild the picture (and its rAF loop) every time.
  const weights = useMemo(() => resolved.config.visualization?.laneWeights || {}, [resolved]);
  const roleMode = roles(resolved.config);
  const rows = useMemo(() => laneRows(step, resolved, timeline, state.context, state.freeWindow), [step, resolved, timeline, state.context, state.freeWindow]);
  // A/B rows: one pitch scale per voice across both fragments (equal pitches at equal height).
  const pitchRanges = useMemo(() => (rows.length > 1
    ? sharedPitchRanges(timeline, [...new Set(rows.flatMap(r => r.voices.map(v => v.layerId)))], rows.map(r => r.range))
    : null), [rows, timeline]);
  const longest = Math.max(...rows.map(r => r.range.endBeat - r.range.startBeat));

  const pictures = useMemo(() => width ? rows.map(row => voiceLanes(timeline, {
    startBeat: row.range.startBeat,
    endBeat: row.range.endBeat,
    voices: row.voices,
    // Equal beats take equal width in every row, so A/B fragments compare on one scale.
    width: width * (row.range.endBeat - row.range.startBeat) / longest,
    laneHeight,
    heights: row.voices.map(v => Math.round(laneHeight * (weights[v.key] || 1))),
    title: row.label ? `${t(roleMode ? 'explore.exploration.roles' : 'explore.exploration.lanes')}: ${row.label}` : t(roleMode ? 'explore.exploration.roles' : 'explore.exploration.lanes'),
    entries: row.entries,
    entryLabel: t('explore.exploration.entry'),
    spans: row.spans,
    spanLabel: item => (item.kind === 'cycle' ? t('explore.exploration.cycle', {n: item.index}) : ''),
    chordBeats: row.id === step.window ? step.chordBeats || [] : [],
    chordLayers: step.chordLayers || [],
    focusIds: resolved.focusIds,
    showMeasures: resolved.showMeasures,
    pitchRanges
  })) : [], [timeline, rows, width, laneHeight, longest, weights, roleMode, step, pitchRanges, resolved]);

  // One rAF loop: the exploration counts heard time, the picture follows the audio clock.
  useEffect(() => {
    if (!pictures.length) return undefined;
    let frame = 0;
    let lit = new Set();
    const find = selector => rowHosts.current.map(el => el?.querySelector(selector)).filter(Boolean);
    const draw = () => {
      exploration.tick();
      const f = transport.frame();
      const now = new Set(f.activeNoteIds);
      for (const id of lit) if (!now.has(id)) find(`[data-id="${CSS.escape(id)}"]`).forEach(el => el.classList.remove('on'));
      for (const id of now) find(`[data-id="${CSS.escape(id)}"]`).forEach(el => el.classList.add('on'));
      lit = now;
      const active = exploration.getState().fragment;
      rows.forEach((row, index) => {
        const head = playheads.current[index];
        if (!head) return;
        const inside = f.positionBeat >= row.range.startBeat - 1e-6 && f.positionBeat <= row.range.endBeat + 1e-6;
        const shown = rows.length === 1 || (row.id === active && inside);
        head.style.opacity = shown ? '1' : '0';
        const beat = Math.min(Math.max(f.positionBeat, row.range.startBeat), row.range.endBeat);
        head.style.setProperty('--x', `${pictures[index].xOf(beat)}px`);
        // An entry lights up once the audio clock has reached it (never by a mute switch).
        rowHosts.current[index]?.querySelectorAll('.lane-entry').forEach(mark => {
          mark.classList.toggle('is-reached', f.positionBeat >= Number(mark.dataset.beat) - 1e-6);
        });
        // Cycles and attack groups follow the audio clock too: the current one is marked.
        const sounding = f.activeNoteIds.length > 0;
        rowHosts.current[index]?.querySelectorAll('.lane-span').forEach(mark => {
          const from = Number(mark.dataset.start);
          const to = Number(mark.dataset.end);
          mark.classList.toggle('is-current', sounding && f.positionBeat >= from - 1e-6 && f.positionBeat < to - 1e-6);
        });
      });
      frame = requestAnimationFrame(draw);
    };
    // The first frame waits for the browser: tick() may notify, and a state update inside
    // this effect must never run synchronously (it would re-enter the effect).
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [pictures, rows, transport, exploration]);

  // Silent voices stay visible but fade (shape + text in the panel say it too).
  useEffect(() => {
    for (const root of rowHosts.current) {
      if (!root) continue;
      for (const v of state.voices) {
        root.querySelectorAll(`.lane[data-layer="${CSS.escape(v.layerId)}"]`).forEach(el => el.classList.toggle('is-silent', !v.audible));
      }
    }
  }, [state.voices, pictures]);

  return <figure className={`ve-lanes${rows.length > 1 ? ' is-compare' : ''}`}>
    <div ref={host} className="ve-lanes-rows">
      {rows.map((row, index) => <div key={row.id} className={`ve-lanes-row${row.id === state.fragment ? ' is-active' : ''}`}>
        {row.label && <p className="ve-row-label"><strong>{row.label}</strong> {row.measures && <span>{row.measures}</span>}
          {row.card && <span className="ve-card" aria-label={t('explore.exploration.pitchClassesLabel', {notes: pitchClassNames(row.card)})}>{pitchClassNames(row.card)}</span>}</p>}
        <div className="ve-lanes-frame" style={pictures[index] ? {width: `${pictures[index].width}px`} : undefined}>
          <div ref={el => { rowHosts.current[index] = el; }} dangerouslySetInnerHTML={{__html: pictures[index]?.svg || ''}}/>
          {pictures[index] && row.voices.map((v, lane) => {
            const audible = state.voices.find(x => x.key === v.key)?.audible;
            return <span key={v.key} className={`ve-lane-label${audible ? '' : ' is-silent'}`} style={{top: `${pictures[index].tops[lane] + 2}px`, '--voice': v.color}}>{v.label}</span>;
          })}
          <span className="ve-playhead" ref={el => { playheads.current[index] = el; }} aria-hidden="true"/>
        </div>
      </div>)}
    </div>
    <figcaption>
      <span><strong>{t(roleMode ? 'explore.exploration.roles' : 'explore.exploration.lanes')}</strong><span className="ve-caption-more">{t(roleMode ? 'explore.exploration.rolesShort' : 'explore.exploration.lanesShort')}</span></span>
      <details className="ve-info">
        <summary aria-label={t(roleMode ? 'explore.exploration.rolesInfo' : 'explore.exploration.lanesInfo')}><span aria-hidden="true">i</span></summary>
        <p>{resolved.config.laneNote ? `${resolved.config.laneNote} ` : ''}{t(roleMode ? 'explore.exploration.rolesNote' : 'explore.exploration.lanesNote')}</p>
      </details>
    </figcaption>
  </figure>;
}

function Voices({resolved, state, free, exploration, sounding}) {
  const roleMode = roles(resolved.config);
  // «звучить» only while the voice has a note now; switched on but silent is «увімкнено».
  const stateOf = v => (!v.audible ? t('explore.exploration.voiceQuiet')
    : sounding.includes(v.layerId) ? t('explore.exploration.voiceSounds') : t('explore.exploration.voiceOn'));
  return <div className={`ve-voices${free ? ' is-free' : ''}`} role="group" aria-label={t(roleMode ? 'explore.exploration.rolesTitle' : 'explore.exploration.voicesTitle')}>
    <ul style={{'--voices': state.voices.length}}>
      {state.voices.map(v => {
        const status = stateOf(v);
        if (!free) {
          // Guided steps: a plain status line, not a control (nothing here can be pressed).
          return <li key={v.key} className={`ve-voice is-static${v.audible ? '' : ' is-silent'}`} style={{'--voice': v.color}}>
            <i aria-hidden="true"/><span className="ve-voice-name" title={v.fullLabel}>{v.label}</span>
            <span className="ve-voice-state">{status}</span>
          </li>;
        }
        const action = v.audible ? t('explore.exploration.actionMute') : t('explore.exploration.actionUnmute');
        return <li key={v.key} className={`ve-voice${v.audible ? '' : ' is-silent'}`} style={{'--voice': v.color}}>
          <button className="ve-voice-toggle" aria-pressed={v.audible}
            aria-label={t('explore.exploration.voiceToggle', {voice: v.fullLabel || v.label, state: status, action})}
            onClick={() => exploration.toggleVoice(v.key)}>
            <i aria-hidden="true"/><span className="ve-voice-name">{v.label}</span><span className="ve-voice-state">{status}</span>
          </button>
          <button className="ve-voice-solo" aria-pressed={state.soloKey === v.key}
            aria-label={t(roleMode ? 'explore.exploration.soloRole' : 'explore.exploration.soloLabel', {voice: v.fullLabel || v.label})}
            onClick={() => exploration.soloVoice(v.key)}>{t('explore.exploration.solo')}</button>
        </li>;
      })}
    </ul>
  </div>;
}

function TransportBar({step, state, free, transport, exploration, roleMode}) {
  const compareStep = step.action === 'compare';
  const range = state.context && step.context ? step.context.range
    : compareStep ? (step.fragments.find(f => f.id === state.fragment) || step.fragments[0]).range : step.windowRange;
  const timeText = useRef(null);
  const meter = useRef(null);
  const slider = useRef(null);
  const dragging = useRef(false);
  const playing = state.transport.status === 'playing';
  const preparing = state.transport.status === 'preparing';
  const active = playing || preparing;
  const length = range.end - range.start;

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const f = transport.frame();
      const inside = Math.min(Math.max(f.positionSeconds - range.start, 0), length);
      if (timeText.current) timeText.current.textContent = t('explore.exploration.time', {current: clock(inside), total: clock(length)});
      meter.current?.style.setProperty('--done', `${(inside / length) * 100}%`);
      if (slider.current && !dragging.current) slider.current.value = String(f.positionSeconds);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [transport, range, length]);

  const combineStep = step.action === 'enable-voice-group';
  const discovered = state.phase === 'discovery';
  let main;
  if (compareStep) {
    // A/B: each fragment has its own button and plays once; nothing starts the other one.
    main = <div className="ve-ab" role="group" aria-label={step.actionLabel}>
      {state.fragments.map(f => {
        const on = active && state.fragment === f.id;
        return <button key={f.id} className={`ve-ab-button${on ? ' is-playing' : ''}${f.heard ? ' is-heard' : ''}`}
          aria-label={t(on ? 'explore.exploration.fragmentPause' : 'explore.exploration.fragmentPlay', {label: f.label}) + (f.heard ? `, ${t('explore.exploration.stepState.completed')}` : '')}
          onClick={() => (on ? exploration.pause() : exploration.playFragment(f.id))}>
          <span aria-hidden="true">{on ? '❚❚' : '▶'}</span> {f.label}
          {f.heard && <span className="ve-ab-mark" aria-hidden="true">✓</span>}
        </button>;
      })}
    </div>;
  } else if (combineStep && playing && !state.combined) {
    main = <button className="primary ve-main" onClick={() => exploration.combine()}>{step.actionLabel}</button>;
  } else if (active && state.context) {
    main = <button className="secondary ve-main" onClick={() => exploration.pause()}><span aria-hidden="true">❚❚</span> {t('explore.exploration.pause')}</button>;
  } else if (active) {
    main = <button className={combineStep && !discovered ? 'secondary ve-main' : 'primary ve-main'} onClick={() => exploration.pause()}>
      <span aria-hidden="true">❚❚</span> {preparing ? t('explore.exploration.preparing') : discovered && combineStep ? t('explore.exploration.finishLoop') : t('explore.exploration.pause')}
    </button>;
  } else if (discovered) {
    main = <button className="secondary ve-main" onClick={() => exploration.again()}><span aria-hidden="true">↺</span> {t('explore.exploration.heardAgain')}</button>;
  } else {
    main = <button className="primary ve-main" onClick={() => exploration.listen()}>
      <span aria-hidden="true">▶</span> {free ? t('explore.work.play') : combineStep ? startLabel(step, state) : step.actionLabel}
    </button>;
  }

  return <div className="ve-transport">
    <div className="ve-transport-row">
      {main}
      {combineStep && playing && !state.combined && <button className="secondary" onClick={() => exploration.pause()}><span aria-hidden="true">❚❚</span> {t('explore.exploration.pause')}</button>}
      {combineStep && state.combined && !discovered && playing && <span className="ve-hint" role="status">{t('explore.exploration.combinedHint')}</span>}
      {!active && !discovered && state.phase === 'paused' && !free && !compareStep && !state.context && <button className="quiet" onClick={() => exploration.again()}><span aria-hidden="true">↺</span> {t('explore.exploration.again')}</button>}
      {step.context && !(active && state.context) && <button className="quiet ve-context" onClick={() => exploration.playContext()}>
        <span aria-hidden="true">▷</span> {step.context.label}
      </button>}
      {state.context && !active && <button className="primary ve-main" onClick={() => exploration.listen()}>
        <span aria-hidden="true">▶</span> {free ? t('explore.work.play') : step.actionLabel}
      </button>}
      <span className="ve-time" ref={timeText}/>
    </div>
    {free
      ? <>
        <input ref={slider} className="progress" type="range" min={range.start} max={range.end} step="0.05" defaultValue={range.start}
          aria-label={t('explore.exploration.position')}
          onPointerDown={() => { dragging.current = true; }}
          onPointerUp={() => { dragging.current = false; }}
          onChange={event => transport.seek(Number(event.target.value))}/>
        <div className="ve-free-row">
          {state.voices.length > 1 && <button className="ve-repeat ve-all" onClick={() => exploration.allVoices()}
            disabled={state.voices.every(v => v.audible) && !state.soloKey}>{t(roleMode ? 'explore.exploration.allRoles' : 'explore.exploration.allVoices')}</button>}
          <button className="ve-repeat" aria-pressed={Boolean(state.transport.loopRange?.repeat)}
            onClick={() => exploration.setRepeat(!state.transport.loopRange?.repeat)}>↻ {t('explore.exploration.repeat')}</button>
          {state.metronome !== undefined && step.action === 'free-exploration' && state.transport.pulse && <MetronomeSwitch state={state} exploration={exploration}/>}
          <SpeedChoice speed={state.transport.speed} onPick={value => transport.setSpeed(value)}/>
        </div>
      </>
      : <>
        <div className="ve-meter" ref={meter} aria-hidden="true"><span/></div>
        {step.action === 'pulse-tap' && <div className="ve-free-row"><MetronomeSwitch state={state} exploration={exploration}/></div>}
      </>}
  </div>;
}

/** 1× and 0.75× at hand; 0.5× and 1.25× in a small menu. */
export function SpeedChoice({speed, onPick}) {
  const others = SPEEDS.filter(v => !MAIN_SPEEDS.includes(v));
  const label = value => t('explore.work.speed', {value: speedText(value)});
  return <div className="speed-choice" role="group" aria-label={t('explore.work.tempo')}>
    <span className="speed-title">{t('explore.work.tempo')}</span>
    {MAIN_SPEEDS.map(value => <button key={value} aria-pressed={speed === value}
      aria-label={t('explore.work.speedLabel', {value: speedText(value)})} onClick={() => onPick(value)}>{label(value)}</button>)}
    <details className="speed-more">
      <summary aria-label={t('explore.work.moreSpeeds')}>{others.includes(speed) ? label(speed) : '…'}</summary>
      <div className="speed-menu">
        {others.map(value => <button key={value} aria-pressed={speed === value}
          aria-label={t('explore.work.speedLabel', {value: speedText(value)})}
          onClick={event => { onPick(value); event.currentTarget.closest('details').open = false; }}>{label(value)}</button>)}
      </div>
    </details>
  </div>;
}
