/**
 * Rhythm cells (V5 rhythm lessons): a row of cells, two (or more) per beat.
 *
 * mode 'edit'      — laboratory / creative: a tap only toggles a cell (no
 *                    autoplay); «▶ Послухати ритм» plays the cells over a quiet
 *                    pulse; «Далі» after the learner changed something and listened.
 * mode 'dictation' — write a heard rhythm: «▶ Послухати ритм» (the target),
 *                    toggle cells, «▶ Мій запис», «Перевірити» (an editable
 *                    record, so the check is explicit); the first check is the
 *                    graded answer; after it, right/wrong cells are marked and
 *                    the learner may correct and listen again.
 *
 * step: {kind: 'pattern', mode, title, lead, cells, per, bpm, start: [0/1],
 *        source(api) → score to hear instead of the target cells, targetLabel, mine: false (no «Мій запис»),
 *        target: [0/1] (dictation), midi, pulse (audible beat under the cells),
 *        picture(api, frame, {pattern, result}) → svg, explain(api, result) → text}
 */
import {esc} from '../html.js';
import {makeScore, VELOCITY, CLICK_NOTE} from '../music.js';

function cellsScore(pattern, {bpm, per = 2, midi = 67, pulse = true, hold = false}) {
  const T = 60 / bpm, step = T / per, beats = pattern.length / per;
  const events = [];
  // hold: a sound lasts until the next one (syncopation and dotted rhythms are heard as long notes).
  const span = i => { let k = i + 1; while (k < pattern.length && !pattern[k]) k++; return k - i; };
  pattern.forEach((on, i) => { if (on) events.push({at: i * step, duration: hold ? Math.min(span(i) * step * 0.92, 1.4) : Math.min(step * 0.9, 0.5), notes: [midi], velocity: VELOCITY.melody, role: 'rhythm', cell: i, q: i / per, qd: (hold ? span(i) : 1) / per, index: i}); });
  if (pulse) for (let b = 0; b < beats; b++) events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b % 4 === 0 ? 0.5 : 0.3, role: 'beat', q: b, qd: 0.25});
  if (!events.length) events.push({at: 0, duration: 0.08, notes: [CLICK_NOTE], velocity: 0.3, role: 'beat'});
  return makeScore(events, beats * T + 0.3);
}

export {cellsScore};

function st(step, api) {
  const l = api.local;
  l.pattern ??= [...(step.start ?? Array(step.cells ?? 8).fill(0))];
  return l;
}

export default {
  view(step, api) {
    const l = st(step, api), busy = api.busy();
    const opts = {bpm: step.bpm ?? 80, per: step.per ?? 2};
    const cells = l.pattern.map((on, i) => `<button class="v5-cell ${on ? 'is-on' : ''} ${i % opts.per === 0 ? 'is-beat' : ''} ${l.result ? (l.result.cells[i] ? 'is-right' : 'is-wrong') : ''}" data-prod="cell" data-value="${i}" aria-pressed="${Boolean(on)}" aria-label="Клітинка ${i + 1}${i % opts.per === 0 ? ', доля ' + (i / opts.per + 1) : ''}: ${on ? 'звук' : 'тиша'}">${i % opts.per === 0 ? `<span>${(i / opts.per) % (step.group ?? 4) + 1}</span>` : ''}</button>`).join('');
    let actions;
    if (step.mode === 'dictation') {
      const heard = api.heard('target');
      actions = `<button class="${heard ? 'secondary' : 'primary'}" data-prod="pattern-target">▶ ${heard ? 'Послухати ще раз' : esc(step.targetLabel ?? 'Послухати ритм')}</button>
        ${step.mine === false ? '' : `<button class="secondary" data-prod="pattern-mine" ${!heard || !l.pattern.some(Boolean) ? 'disabled' : ''}>▶ Мій запис</button>`}
        <button class="${heard && l.touched && !l.result ? 'primary' : 'secondary'}" data-prod="pattern-check" ${!heard || !l.touched || busy ? 'disabled' : ''}>Перевірити</button>`;
    } else {
      actions = `<button class="${l.touched && !l.heardAfter ? 'primary' : 'secondary'}" data-prod="pattern-listen" ${!l.pattern.some(Boolean) ? 'disabled' : ''}>▶ Послухати ритм</button>
        ${step.reset !== false ? `<button class="secondary" data-prod="pattern-reset" ${busy ? 'disabled' : ''}>Відновити</button>` : ''}`;
    }
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div><div class="v5-cells-row" role="group" aria-label="Ритмічні клітинки">${cells}</div><div class="v5-actions">${actions}</div>`;
  },

  feedback(step, api) {
    const l = st(step, api);
    if (step.mode === 'dictation') {
      if (!l.result) return !api.heard('target') ? '' : `<p class="pilot-feedback conclusion">${esc(step.hint ?? 'Увімкни клітинки, де звучить звук. Пульс підкаже долі.')}</p>`;
      const text = step.explain?.(api, l.result) ?? (l.result.correct ? 'Ритм записано правильно.' : `Правильно ${l.result.right} із ${l.result.total} клітинок. Послухай ще раз і виправ позначені.`);
      return `<p class="pilot-feedback ${l.result.correct ? 'positive' : 'coral'}">${l.result.correct ? '✓ ' : ''}${esc(text)}</p>`;
    }
    if (!l.pattern.some(Boolean)) return '<p class="pilot-feedback coral">Додай хоча б один звук.</p>';
    if (!l.touched) return `<p class="pilot-feedback conclusion">${esc(step.prompt ?? 'Торкнися клітинки, щоб додати або прибрати звук.')}</p>`;
    if (l.heardAfter && step.after) return `<p class="pilot-feedback conclusion">${esc(typeof step.after === 'function' ? step.after(api, l.pattern) : step.after)}</p>`;
    return '';
  },

  graph(step, api, frame) {
    const l = st(step, api);
    return step.picture ? step.picture(api, frame, {pattern: l.pattern, result: l.result ?? null}) : '';
  },

  action(name, value, step, api) {
    const l = st(step, api);
    const opts = {bpm: step.bpm ?? 80, per: step.per ?? 2, midi: step.midi ?? 67, pulse: step.pulse !== false, hold: Boolean(step.hold)};
    if (name === 'cell') {
      const i = Number(value);
      if (step.mode === 'dictation' && !api.heard('target')) return true;
      api.stop();
      l.pattern[i] = l.pattern[i] ? 0 : 1;
      l.touched = true;
      l.heardAfter = false;
      if (l.result && step.mode === 'dictation') l.result = null;
      api.save();
      api.render();
      return true;
    }
    if (name === 'pattern-reset') {
      l.pattern = [...(step.start ?? Array(step.cells ?? 8).fill(0))];
      l.touched = true;
      l.heardAfter = false;
      api.save();
      api.render();
      return true;
    }
    if (name === 'pattern-listen') {
      if (!l.pattern.some(Boolean)) return true;
      api.play(cellsScore(l.pattern, opts), {name: 'mine', onDone() {
        if (l.touched || step.need === 0) { l.heardAfter = true; if (!api.record?.resolved) api.resolve({pattern: l.pattern.join('')}); }
      }});
      return true;
    }
    if (name === 'pattern-target') {
      // A dictation may listen to real music (`source`) instead of the cells themselves.
      api.play(step.source ? step.source(api) : cellsScore(step.target, opts), {name: 'target'});
      return true;
    }
    if (name === 'pattern-mine') {
      api.play(cellsScore(l.pattern, opts), {name: 'mine'});
      return true;
    }
    if (name === 'pattern-check') {
      const cells = l.pattern.map((v, i) => Boolean(v) === Boolean(step.target[i]));
      const right = cells.filter(Boolean).length;
      l.result = {cells, right, total: cells.length, correct: right === cells.length};
      if (api.graded) api.submit(l.result.correct, {answer: l.pattern.join(''), right});
      else if (!api.record?.resolved) api.resolve({answer: l.pattern.join(''), correct: l.result.correct});
      api.save();
      api.render();
      return true;
    }
    return false;
  },

  done(step, api) {
    const l = st(step, api);
    return step.mode === 'dictation' ? Boolean(l.result || api.record?.resolved) : Boolean(l.heardAfter || api.record?.resolved);
  }
};
