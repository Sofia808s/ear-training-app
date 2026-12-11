// Template D (motifs, phrases, local form) parts of the exploration scene: the local form map,
// the window choice of the free step and the relation of a compared pair. The rest of the scene
// (A/B buttons, lanes on one beat and pitch scale, transport) is shared with templates A/B.
//
// The map shows only the studied excerpt. Blocks keep their real lengths; a long gap between
// blocks is a visible break with its own length written on it, never closed up.

import {useEffect, useRef} from 'react';
import {t} from '../i18n/index.js';

const LONG_GAP_BEATS = 4;

/** Segments left to right: blocks and gaps, in real beats. */
function segmentsOf(blocks) {
  const sorted = [...blocks].sort((a, b) => a.startBeat - b.startBeat);
  const out = [];
  sorted.forEach((block, index) => {
    const previous = sorted[index - 1];
    if (previous && block.startBeat > previous.endBeat + 1e-6) {
      out.push({kind: 'gap', startBeat: previous.endBeat, endBeat: block.startBeat});
    }
    out.push({kind: 'block', ...block});
  });
  return out;
}

function gapText(segment, timeline, showMeasures) {
  const beats = segment.endBeat - segment.startBeat;
  if (showMeasures) {
    const from = timeline.map.measureAt(segment.startBeat);
    const to = timeline.map.measureAt(segment.endBeat - 1e-3);
    // A repeat unrolled in the timeline restarts the written bars: then «bars x–y» would mislead.
    const before = timeline.map.measureAt(segment.startBeat - 1e-3);
    if (from !== null && to !== null && from > before && to >= from) {
      return from === to ? t('explore.form.gapMeasure', {n: from}) : t('explore.form.gapMeasures', {from, to});
    }
  }
  const seconds = Math.round(timeline.map.beatToSeconds(segment.endBeat) - timeline.map.beatToSeconds(segment.startBeat));
  return seconds >= 10
    ? t('explore.form.gapSeconds', {time: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`})
    : t('explore.form.gapBeats', {n: Math.round(beats * 100) / 100});
}

export function FormMap({resolved, step, state, transport, exploration}) {
  const holder = useRef(null);
  const {form, timeline} = resolved;
  const free = step.action === 'free-exploration';
  const choices = free ? resolved.freeChoices : [];
  const pickable = new Set(choices.map(c => c.id));
  // Blocks the current step is about: its window, its A/B fragments or the picked window.
  const involved = new Set(free
    ? [state.freeWindow || step.window]
    : step.action === 'compare' ? step.fragments.map(f => f.id) : [step.window]);

  // The block heard now is marked from the audio clock (no moving parts in the map itself).
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const beat = transport.frame().positionBeat;
      const playing = transport.getState().status === 'playing';
      holder.current?.querySelectorAll('[data-block]').forEach(el => {
        const inside = beat >= Number(el.dataset.start) - 1e-6 && beat < Number(el.dataset.end) - 1e-6;
        el.classList.toggle('is-playing', playing && inside);
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [transport]);

  if (!form) return null;
  const segments = segmentsOf(form.blocks);
  const whole = choices.find(c => c.kind === 'whole');

  return <section className="form-map" aria-label={t('explore.form.title')}>
    <p className="form-map-title">{t('explore.form.title')}</p>
    <div className="form-map-row" ref={holder}>
      {segments.map(segment => {
        if (segment.kind === 'gap') {
          const long = segment.endBeat - segment.startBeat > LONG_GAP_BEATS;
          return <span key={`gap-${segment.startBeat}`} className={`form-gap${long ? ' is-long' : ''}`}
            style={long ? undefined : {flexGrow: segment.endBeat - segment.startBeat}}>
            {long && <span>{gapText(segment, timeline, resolved.showMeasures)}</span>}
          </span>;
        }
        const kind = t(`explore.form.kind.${segment.kind}`);
        const repeats = segment.label.toLowerCase().slice(0, 3) === kind.toLowerCase().slice(0, 3);
        const text = <>
          <strong>{segment.label}</strong>
          {!repeats && <span className="form-kind">{kind}</span>}
        </>;
        const className = `form-block is-${segment.kind}${involved.has(segment.id) ? ' is-current' : ''}`;
        const style = {flexGrow: segment.endBeat - segment.startBeat};
        const data = {'data-block': segment.id, 'data-start': segment.startBeat, 'data-end': segment.endBeat};
        return pickable.has(segment.id)
          ? <button key={segment.id} type="button" className={className} style={style} {...data}
            aria-pressed={involved.has(segment.id)} onClick={() => exploration.chooseWindow(segment.id)}>{text}</button>
          : <span key={segment.id} className={className} style={style} {...data}>{text}</span>;
      })}
    </div>
    {free && whole && <div className="form-map-actions">
      <button type="button" className="ve-repeat" aria-pressed={!state.freeWindow}
        onClick={() => exploration.chooseWindow(whole.id)}>{t('explore.form.whole')}</button>
      <span className="form-map-hint">{t('explore.form.pickHint')}</span>
    </div>}
  </section>;
}

// Relations that only restate an authored discovery (it is validated by the same evidence
// checks): shown only when the step has no discovery text of its own. Exact, transposed and
// shared-start relations add a count, the voices or the octave, so they always stay.
const RESTATING = new Set(['partial', 'contrast', 'same-rhythm-contour', 'different']);

/** What the compared pair really has in common, computed from the notes (shown after both). */
export function RelationNote({step, resolved}) {
  const relation = step.relation;
  if (!relation || (step.discovery && RESTATING.has(relation.kind))) return null;
  const nameOf = key => resolved.voices.find(v => v.key === key)?.label || '';
  const voice = nameOf(relation.voice);
  const voices = (relation.voices || []).map(nameOf).join(', ');
  const text = t(`explore.form.relation.${relation.kind}`, {
    notes: relation.notes,
    count: relation.count,
    a: relation.counts?.[0],
    b: relation.counts?.[1],
    octaves: Math.abs(relation.semitones || 0) / 12,
    direction: t((relation.semitones || 0) < 0 ? 'explore.form.lower' : 'explore.form.higher'),
    voice,
    voices
  });
  return <p className={`ve-relation is-${relation.kind}`}>{text}</p>;
}
