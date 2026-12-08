/**
 * Rhythm echo (V5 rhythm lessons 1.5, 1.8, 3.x): hear a rhythm, then tap it.
 *
 * One action at a time:
 *   «▶ Послухати ритм» — the rhythm over a quiet pulse (cells light in turn);
 *   «Почати відлік»    — four count-in clicks, then the quiet pulse goes on and
 *                        the learner taps every sound of the rhythm (never the
 *                        rests). The tap field never moves.
 * The result is judged after the whole window by scoreRhythmTaps (one tap per
 * sound, ±0.20 of a beat, no extras) and shown as two rows: the rhythm and the
 * learner's taps. In independent practice the first completed attempt is the
 * graded answer; later attempts are for learning.
 *
 * step: {
 *   kind: 'echo', title, lead, pattern: [0/1], per (cells per beat, 2), bpm,
 *   midi, listen (default true: a listen button before the count-in),
 *   grid: 'show' | 'count' (hidden after the count-in) | 'none',
 *   syllables: [text per cell] (mission: the words of a rhyme),
 *   explain(result, api) → teaching text (laboratory / guided),
 *   report(result, api) → an extra concrete note shown in every mode (e.g. where the misses were),
 *   picture(api, frame, {result, running, stage}) → optional custom art
 * }
 */
import {esc} from '../html.js';
import {makeScore, VELOCITY, CLICK_NOTE} from '../music.js';
import {scoreRhythmTaps} from '../../core/tap-scoring.js';
import {tapVerdictText, tapDiagnosis} from '../copy.js';
import {cellsScore} from './pattern.js';
import {picture} from '../../lessons-v5/picture.js';

const COUNT_IN = 4;

/** Count-in, then the quiet pulse under the window; targets are the rhythm's onsets. */
export function echoRun(step) {
  const bpm = step.bpm ?? 80, per = step.per ?? 2, T = 60 / bpm;
  const beats = step.pattern.length / per;
  const events = [];
  for (let b = 0; b < COUNT_IN; b++) events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b === 0 ? 0.62 : 0.48, role: 'beat'});
  for (let b = 0; b < beats; b++) events.push({at: (COUNT_IN + b) * T, duration: 0.08, notes: [CLICK_NOTE], velocity: 0.2, role: 'beat'});
  const targets = step.pattern.flatMap((on, i) => (on ? [(COUNT_IN + i / per) * T] : []));
  return {score: makeScore(events, (COUNT_IN + beats + 0.5) * T), T, countIn: COUNT_IN, targets, scorer: scoreRhythmTaps};
}

export const echoListen = step => cellsScore(step.pattern, {bpm: step.bpm ?? 80, per: step.per ?? 2, midi: step.midi ?? 67, pulse: true, hold: Boolean(step.hold)});

/** A concrete teaching sentence for the typical rhythm errors (laboratory, guided). */
export function echoTeach(result, step) {
  if (!result || result.verdict === 'none') return '';
  const per = step.per ?? 2, T = result.T;
  const restsHit = (result.taps ?? []).filter(t => {
    const cell = Math.round((t / T - COUNT_IN) * per);
    return cell >= 0 && cell < step.pattern.length && !step.pattern[cell] && !(result.matched ?? []).some(m => Math.abs(m.tap - t) < 1e-6);
  }).length;
  if (restsHit) return 'Одне натискання впало на паузу. Пауза — теж подія: її витримують, а не відстукують.';
  const m = result.matched ?? [];
  if (m.length >= 4) {
    const half = Math.floor(m.length / 2);
    const avg = list => list.reduce((s, p) => s + (p.tap - p.expected), 0) / list.length;
    if (avg(m.slice(half)) - avg(m.slice(0, half)) < -0.1 * T) return 'Натискання поступово випереджали пульс. Тримай пульс рівним до кінця.';
  }
  if (result.missed && !result.extras) return 'Один зі звуків лишився без натискання. Послухай ритм ще раз і рахуй долі.';
  if (result.good) return 'Звуки на місцях, паузи витримано.';
  return '';
}

function art(step, api, frame, {result, running}) {
  if (step.picture) return step.picture(api, frame, {result, running});
  const bpm = step.bpm ?? 80, per = step.per ?? 2, T = 60 / bpm;
  const tapping = frame && frame.name === 'tap';
  const offset = tapping ? COUNT_IN : 0;
  const counting = tapping && frame.time >= 0 && frame.time < COUNT_IN * T;
  const hide = step.grid === 'none' ? !result || running : step.grid === 'count' ? tapping && !counting : false;
  const taps = !running && result ? {list: result.taps.map(t => t - COUNT_IN * T), matched: (result.matched ?? []).map(p => p.tap - COUNT_IN * T)} : null;
  return picture({
    id: 'v5ec', course: step.course ?? 1, scene: step.scene ?? 'table', frame: frame && frame.time >= 0 ? frame : null,
    cells: {pattern: step.pattern, per, bpm, offset, hide, syllables: step.syllables, taps, hold: step.hold, group: step.group, cursor: Boolean(frame && frame.time >= 0)},
    caption: hide && tapping ? 'Сітка схована: тримай пульс і відстукуй звуки' : counting ? 'Відлік: 1 · 2 · 3 · 4' : ''
  });
}

export default {
  view(step, api) {
    const l = api.local, busy = api.busy();
    const tried = Boolean(l.last);
    const needListen = step.listen !== false;
    const heard = !needListen || api.heard('listen');
    const showListen = needListen || (step.listenAfter && tried);
    const playingListen = busy && l.now === 'listen';
    const listen = showListen ? `<button class="${heard ? 'secondary' : 'primary'} v4-source ${playingListen ? 'is-playing' : ''} ${heard ? 'is-heard' : ''}" data-prod="echo-listen" ${busy && !playingListen ? 'disabled' : ''}>▶ ${esc(heard ? 'Послухати ще раз' : 'Послухати ритм')}</button>` : '';
    const startLabel = busy && l.now === 'tap' ? 'Відлік…' : tried ? 'Ще раз' : 'Почати відлік';
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
      <div class="v5-actions">${listen}<button class="${tried || !heard ? 'secondary' : 'primary'} v4-tap-start" data-prod="tap-start" ${busy || !heard ? 'disabled' : ''}>${esc(startLabel)}</button></div>
      <button class="v4-tap-pad" data-prod="tap" ${busy && l.now === 'tap' ? '' : 'disabled'} aria-label="Поле для натискань. Натискай на кожен звук ритму або клавішу пробіл.">
        <span data-tap-status class="v4-tap-status">${busy && l.now === 'tap' ? 'Слухай…' : tried ? 'Спробу завершено' : heard ? 'Поле для натискань' : 'Спочатку послухай ритм'}</span>
        <small>натискай тут або пробіл</small>
      </button>`;
  },

  feedback(step, api) {
    const result = api.local.last;
    if (!result) return '';
    const graded = api.graded;
    const first = graded ? api.record?.first : null;
    let text = tapVerdictText(result);
    const teach = !graded ? (step.explain ? step.explain(result, api) : echoTeach(result, step)) : '';
    const offBeat = text.startsWith('Натискання не збіглися');
    if (teach && result.verdict === 'count' && !offBeat) {
      // The concrete teaching sentence replaces the generic advice; the counts stay.
      text = [result.missed ? `Пропущено звуків: ${result.missed}.` : '', result.extras ? `Зайвих натискань: ${result.extras}.` : '', teach].filter(Boolean).join(' ');
    } else if (teach) text += ' ' + teach;
    const note = graded && first && api.local.attempts > 1 ? `<small class="v4-note">Зараховано першу спробу: ${first.correct ? 'ритм повторено' : 'не зараховано'}. Повторення — для тренування.</small>` : '';
    const diagnosis = offBeat ? tapDiagnosis(result) : '';
    // A step may add a concrete report (6.4: where the misses were), graded or not.
    const report = step.report ? step.report(result, api) : '';
    return `<p class="pilot-feedback ${result.good ? 'positive' : 'coral'}">${esc(text)}</p>${diagnosis ? `<small class="v4-note">${esc(diagnosis)}</small>` : ''}${report ? `<small class="v4-note">${esc(report)}</small>` : ''}${note}`;
  },

  graph(step, api, frame) {
    return art(step, api, frame, {result: api.local.last ?? null, running: api.busy() && api.local.now === 'tap'});
  },

  action(name, value, step, api) {
    const l = api.local;
    if (name === 'tap') return true;
    if (name === 'echo-listen') {
      l.now = 'listen';
      api.play(echoListen(step), {name: 'listen'});
      return true;
    }
    if (name !== 'tap-start') return false;
    const run = echoRun(step);
    l.now = 'tap';
    api.play(run.score, {
      name: 'tap',
      tap: {targets: run.targets, T: run.T, countIn: run.countIn, scorer: run.scorer},
      onDone(result) {
        l.attempts = (l.attempts ?? 0) + 1;
        l.last = {...result, T: run.T, targets: run.targets};
        if (api.graded) {
          if (!api.record?.first) api.submit(result.good, {taps: result.taps, verdict: result.verdict, missed: result.missed, extras: result.extras});
        } else if (!api.record?.resolved) {
          api.resolve({verdict: result.verdict});
        }
      }
    });
    return true;
  },

  done(step, api) {
    return Boolean(api.local.last);
  }
};
