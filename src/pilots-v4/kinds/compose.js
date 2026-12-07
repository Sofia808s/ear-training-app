/**
 * Creative mission: finish a musical question with your own notes
 * (3.1 «Створи відповідь мелодії», K17–K19).
 *
 * listen  → «Послухати» the question (the empty places stay empty);
 * edit    → choose a slot, press a key: only that key sounds; «Скасувати»
 *           restores the previous value; any slot can be changed again;
 * preview → «Послухати мою фразу» plays context + question + the chosen notes;
 * done    → «Завершити» (only after a preview) shows a factual reaction.
 * Nothing is graded: the result is «Фразу створено» plus one diagnostic fact.
 *
 * step: {
 *   kind: 'compose', title, lead,
 *   keys: [midi], slots: n,
 *   question(api) → score, full(api, notes) → score,
 *   picture(api, frame, {notes, stage, active}) → svg,
 *   reaction(notes) → text
 * }
 */
import {esc} from '../html.js';
import {noteName, makeScore, VELOCITY} from '../music.js';

function state(step, api) {
  const l = api.local;
  l.notes ??= Array(step.slots).fill(null);
  l.history ??= [];
  l.slot ??= 0;
  l.stage ??= 'listen';
  return l;
}

export default {
  view(step, api) {
    const l = state(step, api), busy = api.busy();
    if (l.stage === 'listen') {
      return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
        <button class="primary" data-prod="compose-question" ${busy ? 'disabled' : ''}>▶ Послухати</button>`;
    }
    const slots = l.notes.map((n, i) => `<button class="v4-slot ${l.slot === i ? 'is-current' : ''}" data-prod="compose-slot" data-value="${i}" aria-pressed="${l.slot === i}" aria-label="Місце ${i + 1}: ${n ? noteName(n) : 'порожнє'}" ${busy ? 'disabled' : ''}><small>${i + 1}</small>${n ? esc(noteName(n, {octave: false})) : '—'}</button>`).join('');
    const keys = step.keys.map(k => `<button class="v4-key" data-prod="compose-key" data-value="${k}" data-key-midi="${k}" ${busy || l.stage === 'done' ? 'disabled' : ''}>${esc(noteName(k, {octave: false}))}<small>${Math.floor(k / 12) - 1}</small></button>`).join('');
    const full = l.notes.every(Boolean);
    const tools = l.stage === 'done'
      ? `<button class="secondary" data-prod="compose-preview" ${busy ? 'disabled' : ''}>▶ Послухати мою фразу</button><button class="secondary" data-prod="compose-change" ${busy ? 'disabled' : ''}>Змінити звуки</button>`
      : `<button class="${l.previewed ? 'secondary' : 'primary'}" data-prod="compose-preview" ${busy || !full ? 'disabled' : ''}>▶ Послухати мою фразу</button>
         <button class="secondary" data-prod="compose-undo" ${busy || !l.history.length ? 'disabled' : ''}>Скасувати</button>
         ${l.previewed ? `<button class="primary" data-prod="compose-finish" ${busy ? 'disabled' : ''}>Завершити</button>` : ''}`;
    return `<div class="v4-slots" role="group" aria-label="Місця для твоїх звуків">${slots}</div>
      <div class="v4-keys" role="group" aria-label="Доступні звуки">${keys}</div>
      <div class="v4-compose-tools">${tools}</div>`;
  },

  feedback(step, api) {
    const l = state(step, api);
    if (l.stage === 'listen') return api.heard('question') ? '' : '';
    if (l.stage === 'done') return `<p class="pilot-feedback conclusion">${esc(step.reaction(l.notes))}</p>`;
    if (!l.notes.some(Boolean)) return '<p class="pilot-feedback conclusion">Обери місце й натисни клавішу. Кожна клавіша звучить окремо.</p>';
    if (!l.notes.every(Boolean)) return '<p class="pilot-feedback conclusion">Заповни обидва місця, потім послухай свою фразу.</p>';
    return l.previewed ? '<p class="pilot-feedback conclusion">Якщо фраза звучить так, як задумано, натисни «Завершити». Можна ще змінити звуки.</p>' : '';
  },

  graph(step, api, frame) {
    const l = state(step, api);
    return step.picture(api, frame, {notes: l.notes, stage: l.stage, slot: l.slot});
  },

  action(name, value, step, api) {
    const l = state(step, api);
    if (name === 'compose-question') {
      api.play(step.question(api), {name: 'question', onDone() { l.stage = 'edit'; }});
      return true;
    }
    if (name === 'compose-slot') {
      l.slot = Number(value);
      api.save();
      api.render();
      return true;
    }
    if (name === 'compose-key') {
      if (l.stage === 'done') return true;
      const midi = Number(value);
      l.history.push({slot: l.slot, value: l.notes[l.slot]});
      l.notes[l.slot] = midi;
      l.previewed = false;
      // The next empty place becomes current; filled places stay editable by tapping them.
      const empty = l.notes.findIndex(n => !n);
      if (empty >= 0) l.slot = empty;
      api.play(makeScore([{at: 0, duration: 0.7, notes: [midi], velocity: VELOCITY.melody}], 0.9), {name: 'key', count: false});
      return true;
    }
    if (name === 'compose-undo') {
      const last = l.history.pop();
      if (last) { l.notes[last.slot] = last.value; l.slot = last.slot; l.previewed = false; }
      api.save();
      api.render();
      return true;
    }
    if (name === 'compose-preview') {
      if (!l.notes.every(Boolean)) return true;
      api.play(step.full(api, l.notes), {name: 'mine', onDone() { l.previewed = true; }});
      return true;
    }
    if (name === 'compose-finish') {
      if (!l.previewed) return true;
      api.stop();
      l.stage = 'done';
      api.resolve({created: true, notes: [...l.notes], home: step.home?.(l.notes) ?? null});
      api.render();
      return true;
    }
    if (name === 'compose-change') {
      l.stage = 'edit';
      l.previewed = false;
      api.save();
      api.render();
      return true;
    }
    return false;
  },

  done(step, api) {
    return state(step, api).stage === 'done';
  }
};
