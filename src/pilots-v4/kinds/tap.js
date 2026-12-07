/**
 * Tapping along with a pulse (V4 tap contract).
 *
 * The tap field never moves: it is drawn in every state, disabled outside the
 * active window. One button in one place changes with the state:
 * «Почати відлік» → (running) → «Ще раз». The result is judged only after the
 * whole window has passed (scoreTaps); silence is never a success.
 *
 * step: {
 *   kind: 'tap', title, lead,
 *   run(api) → {score, T, countIn, targets},
 *   explain(result, api) → teaching text for laboratory and guided steps,
 *   art(api, frame, {result, running})
 * }
 * In independent practice the first completed attempt is the graded answer;
 * later attempts are shown for learning and never change it.
 */
import {esc} from '../html.js';
import {tapVerdictText, tapDiagnosis} from '../copy.js';

export default {
  view(step, api) {
    const l = api.local, busy = api.busy();
    const tried = Boolean(l.last);
    const label = busy ? 'Відлік…' : tried ? (step.againLabel || 'Ще раз') : (step.startLabel || 'Почати відлік');
    return `<button class="${tried ? 'secondary' : 'primary'} v4-tap-start" data-prod="tap-start" ${busy ? 'disabled' : ''}>${esc(label)}</button>
      <button class="v4-tap-pad" data-prod="tap" ${busy ? '' : 'disabled'} aria-label="Поле для натискань. Натискай на кожну долю або клавішу пробіл.">
        <span data-tap-status class="v4-tap-status">${busy ? 'Слухай…' : tried ? 'Спробу завершено' : 'Поле для натискань'}</span>
        <small>натискай тут або пробіл</small>
      </button>`;
  },

  feedback(step, api) {
    const result = api.local.last;
    if (!result) return '';
    const graded = api.graded;
    const first = graded ? api.record?.first : null;
    const ok = result.good;
    let text = tapVerdictText(result);
    const teach = !graded && step.explain ? step.explain(result, api) : '';
    if (teach) text += ' ' + teach;
    const note = graded && first && api.local.attempts > 1 ? `<small class="v4-note">Зараховано першу спробу: ${first.correct ? 'пульс рівний' : 'не зараховано'}. Повторення — для тренування.</small>` : '';
    const diagnosis = tapDiagnosis(result);
    return `<p class="pilot-feedback ${ok ? 'positive' : 'coral'}">${esc(text)}</p>${diagnosis ? `<small class="v4-note">${esc(diagnosis)}</small>` : ''}${note}`;
  },

  graph(step, api, frame) {
    return step.art(api, frame, {result: api.local.last ?? null, running: api.busy()});
  },

  action(name, value, step, api) {
    if (name === 'tap') return true;
    if (name !== 'tap-start') return false;
    const run = step.run(api);
    const l = api.local;
    api.play(run.score, {
      name: 'tap',
      tap: {targets: run.targets, T: run.T, countIn: run.countIn, scorer: run.scorer},
      onDone(result) {
        l.attempts = (l.attempts ?? 0) + 1;
        l.last = {...result, T: run.T, targets: run.targets};
        if (api.graded) {
          if (!api.record?.first) api.submit(result.good, {taps: result.taps, verdict: result.verdict, missed: result.missed, extras: result.extras, tempo: result.tempo});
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
