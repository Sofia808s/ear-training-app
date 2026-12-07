/**
 * Mission «Створи ритм» (1.2, R20–R23): a creative step, not a dictation.
 *
 * edit   → the learner toggles cells (a tap only toggles, it does not play);
 * listen → «Послухати ритм» plays two cycles, the cells light in turn;
 * tap    → «Відстукати пульс»: count-in 4, then four beats under the
 *          learner's own rhythm, the grid stays but without a moving hint;
 * result → two lines (reference and taps) and a reaction to the taps.
 * Nothing here is graded: creativity has no single right answer and the taps
 * are training (they never duplicate the independent score).
 *
 * step: {kind: 'rhythm', title, lead, bpm}
 */
import {esc} from '../html.js';
import {clicks, patternEvents, makeScore} from '../music.js';
import {pulsePicture, patternGrid} from '../art/pulse.js';
import {tapVerdictText} from '../copy.js';

const DEFAULT = [1, 0, 1, 0, 1, 0, 1, 0];

function state(api) {
  const l = api.local;
  l.pattern ??= [...DEFAULT];
  l.stage ??= 'edit';
  return l;
}

function listenScore(pattern, bpm) {
  const T = 60 / bpm;
  return makeScore([...patternEvents(pattern, bpm), ...patternEvents(pattern, bpm, {offsetBeats: 4})], 8 * T + 0.3);
}

function tapScore(pattern, bpm) {
  const T = 60 / bpm;
  const events = [...clicks([0, 1, 2, 3], bpm), ...patternEvents(pattern, bpm, {offsetBeats: 4})];
  return {score: makeScore(events, 8.5 * T), T, countIn: 4, targets: [4, 5, 6, 7].map(b => b * T)};
}

export default {
  view(step, api) {
    const l = state(api), busy = api.busy();
    const empty = !l.pattern.some(Boolean);
    let main = '', second = '';
    if (l.stage === 'edit') {
      main = l.touched ? `<button class="primary" data-prod="rhythm-listen" ${busy || empty ? 'disabled' : ''}>▶ Послухати ритм</button>` : '';
      second = `<button class="secondary" data-prod="rhythm-reset" ${busy ? 'disabled' : ''}>Відновити</button>`;
    } else if (l.stage === 'heard' || l.stage === 'done') {
      main = `<button class="${l.stage === 'done' ? 'secondary' : 'primary'}" data-prod="rhythm-tap" ${busy ? 'disabled' : ''}>${l.stage === 'done' ? 'Відстукати ще раз' : 'Відстукати пульс'}</button>`;
      second = `<button class="secondary" data-prod="rhythm-edit" ${busy ? 'disabled' : ''}>Змінити ритм</button>`;
    }
    const pad = l.stage !== 'edit'
      ? `<button class="v4-tap-pad" data-prod="tap" ${busy && l.running === 'tap' ? '' : 'disabled'} aria-label="Поле для натискань. Натискай на кожну долю або пробіл."><span data-tap-status class="v4-tap-status">${busy && l.running === 'tap' ? 'Слухай…' : 'Поле для натискань'}</span><small>натискай тут або пробіл</small></button>`
      : '';
    return `<div class="v4-rhythm-actions">${main}${second}</div>${pad}`;
  },

  feedback(step, api) {
    const l = state(api);
    if (l.stage === 'edit') {
      if (!l.pattern.some(Boolean)) return '<p class="pilot-feedback coral">Додай хоча б один звук.</p>';
      return l.touched ? '' : '<p class="pilot-feedback conclusion">Торкнися клітинки, щоб додати звук.</p>';
    }
    if (l.stage === 'heard') return '<p class="pilot-feedback conclusion">Тепер відстукай рівні долі під свій ритм.</p>';
    if (l.stage === 'done' && l.last) return `<p class="pilot-feedback ${l.last.good ? 'positive' : 'conclusion'}">Власний ритм створено. ${esc(tapVerdictText(l.last))}</p>`;
    return '';
  },

  graph(step, api, frame) {
    const l = state(api);
    const T = 60 / step.bpm;
    let cursor = -1;
    if (frame && frame.name === 'pattern' && frame.time >= 0) cursor = Math.floor(frame.time / (T / 2)) % 8;
    const grid = patternGrid(l.pattern, {cursor, hint: l.stage === 'edit' && !l.touched});
    if (l.stage === 'done' && l.last && !(frame && frame.name === 'tap')) {
      const run = tapScore(l.pattern, step.bpm);
      return grid + pulsePicture({events: run.score.events, span: run.score.duration, targets: run.targets, taps: l.last.taps, reveal: true, countIn: 4, beats: true});
    }
    if (frame && frame.name === 'tap') {
      const run = tapScore(l.pattern, step.bpm);
      return grid + pulsePicture({events: run.score.events, time: frame.time, span: run.score.duration, targets: run.targets, taps: frame.stamps ?? [], countIn: 4, beats: false});
    }
    return grid;
  },

  action(name, value, step, api) {
    const l = state(api);
    if (name === 'cell') {
      if (api.busy() || l.stage !== 'edit') {
        if (l.stage === 'edit') return true;
        // A cell tapped after listening returns to editing: the rhythm changes.
        l.stage = 'edit';
      }
      const i = Number(value);
      l.pattern[i] = l.pattern[i] ? 0 : 1;
      l.touched = true;
      api.save();
      api.render();
      return true;
    }
    if (name === 'rhythm-reset') {
      l.pattern = [...DEFAULT];
      l.touched = true;
      api.save();
      api.render();
      return true;
    }
    if (name === 'rhythm-edit') {
      api.stop();
      l.stage = 'edit';
      api.save();
      api.render();
      return true;
    }
    if (name === 'rhythm-listen') {
      if (!l.pattern.some(Boolean)) return true;
      l.running = 'pattern';
      api.play(listenScore(l.pattern, step.bpm), {name: 'pattern', onDone() { l.stage = l.stage === 'done' ? 'done' : 'heard'; l.running = null; }});
      return true;
    }
    if (name === 'rhythm-tap') {
      const run = tapScore(l.pattern, step.bpm);
      l.running = 'tap';
      api.play(run.score, {
        name: 'tap', tap: {targets: run.targets, T: run.T, countIn: run.countIn},
        onDone(result) {
          l.running = null;
          l.last = {...result};
          l.stage = 'done';
          l.created = [...l.pattern];
          api.resolve({created: true, pattern: l.pattern.join(''), verdict: result.verdict});
        }
      });
      return true;
    }
    if (name === 'tap') return true;
    return false;
  },

  done(step, api) {
    return state(api).stage === 'done';
  }
};
