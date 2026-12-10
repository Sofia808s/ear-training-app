// Template C (pulse and rhythm) parts of the exploration scene: the rhythm picture and the tap
// field. The scene shell (head, steps, voices, transport, discovery, way on) is the same as in
// templates A/B (VoiceExploration.jsx); only the picture and the tap field differ.
//
// The picture keeps the pulse and the rhythm apart: one row of real attacks per voice (a chord
// is one mark), a separate row for the even pulse (strong pulses larger and numbered) and a row
// with the learner's own taps. Everything follows the audio clock of the shared transport.

import {useEffect, useMemo, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {rhythmPicture} from '../music/pulse.js';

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

/** The step window: the optional context window while it plays. */
const rangeOf = (step, state) => (state.context && step.context ? step.context.range : step.windowRange);

export function RhythmPicture({timeline, step, resolved, state, transport, exploration}) {
  const host = useRef(null);
  const holder = useRef(null);
  const playhead = useRef(null);
  const width = useWidth(host);
  const rhythm = resolved.rhythm;
  const range = rangeOf(step, state);
  const grid = rhythm.byWindow[step.window];
  const guided = step.action === 'pulse-tap' && step.pulseMode === 'guided';
  const studyGrid = rhythm.meterSource !== 'score';

  const picture = useMemo(() => (width ? rhythmPicture(timeline, {
    startBeat: range.startBeat,
    endBeat: range.endBeat,
    voices: resolved.voices,
    width,
    rhythm,
    pulse: grid,
    taps: state.taps,
    showPulse: state.pulseShown,
    focusIds: resolved.focusIds,
    showMeasures: resolved.showMeasures && !studyGrid,
    labels: {title: t('explore.pulse.pictureTitle')}
  }) : null), [timeline, range, resolved, width, rhythm, grid, state.taps, state.pulseShown, studyGrid]);

  // One rAF loop: heard time is counted, sounding notes and the current pulse light up.
  useEffect(() => {
    if (!picture) return undefined;
    let frame = 0;
    let lit = new Set();
    const draw = () => {
      exploration.tick();
      const root = holder.current;
      const f = transport.frame();
      const now = new Set(f.activeNoteIds);
      if (root) {
        for (const id of lit) if (!now.has(id)) root.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach(el => el.classList.remove('on'));
        for (const id of now) root.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach(el => el.classList.add('on'));
        // The pulse that is sounding now (just reached, never the next one in advance).
        const playing = transport.getState().status === 'playing' && !transport.countIn?.();
        root.querySelectorAll('.rp').forEach(dot => {
          const beat = Number(dot.dataset.beat);
          dot.classList.toggle('is-now', playing && f.positionBeat >= beat - 1e-3 && f.positionBeat < beat + rhythm.pulseBeat * 0.35);
        });
        root.querySelectorAll('.ra').forEach(mark => {
          const beat = Number(mark.dataset.beat);
          mark.classList.toggle('is-now', playing && f.positionBeat >= beat - 1e-3 && f.positionBeat < beat + 0.12);
        });
      }
      lit = now;
      const beat = Math.min(Math.max(f.positionBeat, range.startBeat), range.endBeat);
      playhead.current?.style.setProperty('--x', `${picture.xOf(beat)}px`);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [picture, transport, exploration, range, rhythm]);

  // Silent voices fade (the voices panel says it in words too).
  useEffect(() => {
    const root = holder.current;
    if (!root) return;
    for (const v of state.voices) {
      root.querySelectorAll(`.r-voice[data-layer="${CSS.escape(v.layerId)}"]`).forEach(el => el.classList.toggle('is-silent', !v.audible));
    }
  }, [state.voices, picture]);

  const rows = picture?.rows || [];
  const labelOf = row => (row.kind === 'voice' ? resolved.voices.find(v => v.key === row.key)?.label
    : row.kind === 'pulse' ? t(studyGrid ? 'explore.pulse.studyGrid' : 'explore.pulse.pulseRow')
      : t('explore.pulse.tapRow'));

  return <figure className={`pulse-picture${guided ? ' is-guided' : ''}`}>
    <div ref={host} className="pulse-frame-host">
      <div className="pulse-frame" style={picture ? {width: `${picture.width}px`} : undefined}>
        <div ref={holder} dangerouslySetInnerHTML={{__html: picture?.svg || ''}}/>
        {rows.map(row => <span key={`${row.kind}-${row.key || ''}`} className={`pulse-label is-${row.kind}`}
          style={{top: `${row.top + 1}px`, '--voice': resolved.voices.find(v => v.key === row.key)?.color}}>{labelOf(row)}</span>)}
        <span className="ve-playhead" ref={playhead} aria-hidden="true"/>
      </div>
    </div>
    {!state.pulseShown && <p className="pulse-hidden">{t('explore.pulse.gridAfter')}</p>}
    <figcaption>
      <span><strong>{t('explore.pulse.caption')}</strong><span className="ve-caption-more">{t('explore.pulse.captionShort')}</span></span>
      <details className="ve-info">
        <summary aria-label={t('explore.pulse.info')}><span aria-hidden="true">i</span></summary>
        <p>{t(studyGrid ? 'explore.pulse.noteStudy' : 'explore.pulse.note', {bar: t(`explore.pulse.bar.${barKey(rhythm)}`)})}{Object.keys(resolved.focus || {}).some(name => /offbeat/i.test(name)) ? t('explore.pulse.focusNote') : ''}</p>
      </details>
    </figcaption>
  </figure>;
}

/** «дві долі по три восьмі» and the like: how the bar is felt, from the grid itself. */
function barKey(rhythm) {
  if (rhythm.pulseBeat === 1.5 && rhythm.grouping === 2) return 'compound2';
  return `simple${rhythm.grouping}`;
}

/**
 * The tap field: large and always in the same place. pointerdown taps at once (no wait for
 * click); a keyboard press arrives as a click with detail 0 and taps too. Space taps from
 * anywhere in the scene (handled by the scene).
 */
export function TapPad({state, exploration}) {
  const playing = state.transport.status === 'playing';
  const counting = Boolean(state.countIn);
  const [pressed, setPressed] = useState(false);
  const press = () => {
    if (exploration.tap()) {
      setPressed(true);
      globalThis.setTimeout?.(() => setPressed(false), 110);
    }
  };
  const label = counting
    ? t('explore.pulse.countIn', {n: Math.max(1, state.countIn.index + 1), total: state.countIn.total})
    : t('explore.pulse.tap');
  return <div className="tap-pad-wrap">
    <button type="button" className={`tap-pad${pressed ? ' is-pressed' : ''}${playing && !counting ? ' is-live' : ''}`}
      aria-label={`${t('explore.pulse.tap')}. ${t('explore.pulse.tapHint')}`}
      onPointerDown={event => { if (event.button === 0) { event.preventDefault(); press(); } }}
      onClick={event => { if (event.detail === 0) press(); }}>
      <span className="tap-pad-text" aria-live="polite">{label}</span>
      <span className="tap-pad-count">{t('explore.pulse.tapCount', {n: state.taps.length})}</span>
    </button>
  </div>;
}

/** Metronome switch: the audible pulse is optional support. */
export function MetronomeSwitch({state, exploration}) {
  return <button type="button" className="ve-repeat ve-metronome" aria-pressed={state.metronome}
    onClick={() => exploration.setMetronome(!state.metronome)}>
    <span aria-hidden="true">♩</span> {t(state.metronome ? 'explore.pulse.metronomeOn' : 'explore.pulse.metronomeOff')}
  </button>;
}
