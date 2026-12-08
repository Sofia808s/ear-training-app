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
 *   question(api) → score, full(api, notes, beats) → score,
 *   picture(api, frame, {notes, beats, stage, active}) → svg,
 *   reaction(notes, beats) → text
 *   — course 6 (6.7, 6.8), all optional —
 *   start: [midi | null]            notes already in place (an editable draft),
 *   beats: [beats], durations: [beats]   a duration per place and a choice of values,
 *   plain(api, notes, beats) → score   «▶ Лише мої звуки» (without the accompaniment),
 *   plainLabel, plainAlways         another label (6.8: «Оригінал»), available before every place is filled,
 *   questionLabel                   the first listening button,
 *   save: {melody(notes, beats) → {notes: [{midi, beats}], bpm}, name}  after «Завершити»:
 *         a name field and «Зберегти в Мої мелодії» (Explore → Experiments)
 * }
 */
import {esc} from '../html.js';
import {noteName, makeScore, VELOCITY} from '../music.js';

const DUR = {0.5: '♪', 1: '♩', 1.5: '♩.', 2: '𝅗𝅥', 3: '𝅗𝅥.', 4: '𝅝'};
const DUR_NAME = {0.5: '♪ восьма', 1: '♩ чверть', 1.5: '♩. з крапкою', 2: '𝅗𝅥 половинна', 3: '𝅗𝅥. з крапкою', 4: '𝅝 ціла'};

function state(step, api) {
  const l = api.local;
  l.notes ??= step.start ? [...step.start] : Array(step.slots).fill(null);
  l.beats ??= step.beats ? [...step.beats] : Array(step.slots).fill(1);
  l.history ??= [];
  l.slot ??= Math.max(0, l.notes.findIndex(n => !n));
  l.stage ??= 'listen';
  return l;
}

export default {
  view(step, api) {
    const l = state(step, api), busy = api.busy();
    if (l.stage === 'listen') {
      return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
        <button class="primary" data-prod="compose-question" ${busy ? 'disabled' : ''}>▶ ${esc(step.questionLabel ?? 'Послухати')}</button>`;
    }
    const slots = l.notes.map((n, i) => `<button class="v4-slot ${l.slot === i ? 'is-current' : ''}" data-prod="compose-slot" data-value="${i}" aria-pressed="${l.slot === i}" aria-label="Місце ${i + 1}: ${n ? noteName(n) : 'порожнє'}" ${busy ? 'disabled' : ''}><small>${i + 1}</small>${n ? esc(noteName(n, {octave: false})) : '—'}${step.durations ? `<small class="v4-slot-dur">${esc(DUR[l.beats[i]] ?? '')}</small>` : ''}</button>`).join('');
    const keys = step.keys.map(k => `<button class="v4-key" data-prod="compose-key" data-value="${k}" data-key-midi="${k}" ${busy || l.stage === 'done' ? 'disabled' : ''}>${esc(noteName(k, {octave: false}))}<small>${Math.floor(k / 12) - 1}</small></button>`).join('');
    const full = l.notes.every(Boolean);
    // «Лише мої звуки» (6.7) or «Оригінал» (6.8 A/B: the original and the edited version on separate buttons).
    const plain = step.plain ? `<button class="secondary" data-prod="compose-plain" ${busy || (!full && !step.plainAlways) ? 'disabled' : ''}>▶ ${esc(step.plainLabel ?? 'Лише мої звуки')}</button>` : '';
    const durs = step.durations && l.stage !== 'done'
      ? `<div class="v4-durations" role="group" aria-label="Тривалість вибраного звука">${step.durations.map(d => `<button class="v4-option ${l.beats[l.slot] === d ? 'is-chosen' : ''}" data-prod="compose-dur" data-value="${d}" aria-pressed="${l.beats[l.slot] === d}" ${busy ? 'disabled' : ''}>${esc(DUR_NAME[d] ?? String(d))}</button>`).join('')}</div>`
      : '';
    const saving = l.stage === 'done' && step.save
      ? `<div class="v4-save"><label>Назва<input data-prod-input="name" maxlength="60" value="${esc(l.name ?? step.save.name ?? 'Моя фраза')}"/></label><button class="${l.saved ? 'secondary' : 'primary'}" data-prod="compose-save" ${busy ? 'disabled' : ''}>${l.saved ? 'Зберегти ще раз' : 'Зберегти в «Мої мелодії»'}</button>${l.saved ? `<small class="v4-note" role="status">Збережено: «${esc(l.savedName)}». Її можна відкрити у «Відкритті» → Експерименти.</small>` : l.saveError ? `<small class="v4-note" role="status">${esc(l.saveError)}</small>` : ''}</div>`
      : '';
    const tools = l.stage === 'done'
      ? `<button class="secondary" data-prod="compose-preview" ${busy ? 'disabled' : ''}>▶ Послухати мою фразу</button>${plain}<button class="secondary" data-prod="compose-change" ${busy ? 'disabled' : ''}>Змінити звуки</button>${saving}`
      : `<button class="${l.previewed ? 'secondary' : 'primary'}" data-prod="compose-preview" ${busy || !full ? 'disabled' : ''}>▶ Послухати мою фразу</button>${plain}
         <button class="secondary" data-prod="compose-undo" ${busy || !l.history.length ? 'disabled' : ''}>Скасувати</button>
         ${l.previewed ? `<button class="primary" data-prod="compose-finish" ${busy ? 'disabled' : ''}>Завершити</button>` : ''}`;
    return `<div class="v4-slots" role="group" aria-label="Місця для твоїх звуків">${slots}</div>${durs}
      <div class="v4-keys" role="group" aria-label="Доступні звуки">${keys}</div>
      <div class="v4-compose-tools">${tools}</div>`;
  },

  feedback(step, api) {
    const l = state(step, api);
    if (l.stage === 'listen') return api.heard('question') ? '' : '';
    if (l.stage === 'done') return `<p class="pilot-feedback conclusion">${esc(step.reaction(l.notes, l.beats))}</p>`;
    if (!l.notes.some(Boolean)) return '<p class="pilot-feedback conclusion">Обери місце й натисни клавішу. Кожна клавіша звучить окремо.</p>';
    if (!l.notes.every(Boolean)) return '<p class="pilot-feedback conclusion">Заповни всі місця, потім послухай свою фразу.</p>';
    return l.previewed ? '<p class="pilot-feedback conclusion">Якщо фраза звучить так, як задумано, натисни «Завершити». Можна ще змінити звуки.</p>' : '';
  },

  graph(step, api, frame) {
    const l = state(step, api);
    return step.picture(api, frame, {notes: l.notes, beats: l.beats, stage: l.stage, slot: l.slot, playing: l.playing ?? null});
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
      if (last) { l.notes[last.slot] = last.value; if (last.beats !== undefined) l.beats[last.slot] = last.beats; l.slot = last.slot; l.previewed = false; }
      api.save();
      api.render();
      return true;
    }
    if (name === 'compose-preview') {
      if (!l.notes.every(Boolean)) return true;
      l.playing = 'mine';
      api.play(step.full(api, l.notes, l.beats), {name: 'mine', onDone() { l.previewed = true; l.playing = null; }});
      return true;
    }
    if (name === 'compose-plain') {
      if ((!l.notes.every(Boolean) && !step.plainAlways) || !step.plain) return true;
      l.playing = 'plain';
      api.play(step.plain(api, l.notes, l.beats), {name: 'plain', onDone() { l.playing = null; }});
      return true;
    }
    if (name === 'compose-dur') {
      if (l.stage === 'done' || !step.durations) return true;
      l.history.push({slot: l.slot, value: l.notes[l.slot], beats: l.beats[l.slot]});
      l.beats[l.slot] = Number(value);
      l.previewed = false;
      api.save();
      api.render();
      return true;
    }
    if (name === 'compose-save') {
      if (l.stage !== 'done' || !step.save) return true;
      const name = (l.name ?? step.save.name ?? 'Моя фраза').trim() || 'Моя фраза';
      const m = step.save.melody(l.notes, l.beats);
      l.workId ??= `lesson-${api.lessonId}-${Date.now().toString(36)}`;
      const ok = api.saveMelody?.({id: l.workId, name, updatedAt: new Date().toISOString(), notes: m.notes, bpm: m.bpm});
      if (ok) { l.saved = true; l.savedName = name; l.saveError = ''; api.resolve({created: true, saved: true, notes: [...l.notes], beats: [...l.beats], name}); }
      else l.saveError = 'Не вдалося зберегти. Фраза лишається тут — спробуй ще раз.';
      api.save();
      api.render();
      return true;
    }
    if (name === 'compose-finish') {
      if (!l.previewed) return true;
      api.stop();
      l.stage = 'done';
      api.resolve({created: true, notes: [...l.notes], beats: [...l.beats], home: step.home?.(l.notes) ?? null});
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

  input(name, value, step, api) {
    if (name === 'name') { state(step, api).name = value.slice(0, 60); api.save(); }
  },

  done(step, api) {
    return state(step, api).stage === 'done';
  }
};
