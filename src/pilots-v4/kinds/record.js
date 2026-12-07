/**
 * Melodic dictation editor (5.6 D09–D19): restore the pitches of a melody
 * from a known first note. Rhythm is given and not graded.
 *
 * listen  → «Послухати мелодію» (the page shows empty places without height);
 * edit    → choose a place, press a key: only that key sounds and fills the place;
 *           a tap on a filled place selects it for replacement; «Скасувати»
 *           restores the previous value and the place, not just the last note;
 *           «Повільніше» is one transport toggle (75 %, same pitches) for everyone;
 *           «Послухати мій запис» plays the continuous filled beginning
 *           («Неповний запис») or the whole record;
 * checked → «Перевірити мелодію» only when every place is filled; two rows,
 *           ✓/× and the needed notes; «Прослухати різницю» (melody, then the
 *           record, labelled); editing stays possible and the first result stays.
 *
 * step: {
 *   kind: 'record', title, lead,
 *   target: [midi], given: [index], beats: [beats] (default 1 … 2),
 *   keys: [midi] white keys C4–C5, barAfter, bpm,
 *   parts: [{label, from, to}]     optional fragments, available after the first listening,
 *   mineFirst: bool                lab D11: listen to the record before the check,
 *   pairAid: bool                  after a wrong check: «Послухай Ре та свій звук»,
 *   spans(notes, result) → [{a, b, label}]  brackets after a right check,
 *   explain(api, result) → text, hint → text before the check
 * }
 */
import {esc} from '../html.js';
import {noteName, makeScore, VELOCITY, GATE, DICTATION} from '../music.js';
import {AB_GAP} from '../../pilots-v1/flow.js';
import {dictationPicture} from '../art/dictation.js';

const name = midi => noteName(midi, {octave: false});
const BLACK_AFTER = new Set([0, 2, 5, 7, 9]); // white keys followed by a black key (C D F G A)

function beatsOf(step) {
  return step.beats ?? step.target.map((_, i) => (i === step.target.length - 1 ? 2 : 1));
}

/** One note per place; `index` ties each event to its column, `role` to its row. */
export function notesScore(notes, beats, {bpm = DICTATION.bpm, role = 'target', from = 0} = {}) {
  const T = 60 / bpm;
  let at = 0;
  const events = [];
  notes.forEach((midi, k) => {
    const i = from + k, b = beats[i] ?? 1;
    if (midi != null) events.push({at, duration: Math.max(0.05, b * T * GATE), notes: [midi], velocity: VELOCITY.melody, role, index: i});
    at += b * T;
  });
  return makeScore(events, at + 0.25);
}

function state(step, api) {
  const l = api.local;
  const given = step.given ?? [0];
  l.notes ??= step.target.map((m, i) => (given.includes(i) ? m : null));
  l.history ??= [];
  l.slot ??= step.target.findIndex((_, i) => !given.includes(i));
  l.slow ??= false;
  l.stage ??= 'listen';
  return l;
}

const open = (step, i) => !(step.given ?? [0]).includes(i);
const full = l => l.notes.every(n => n != null);
const prefix = l => {
  const end = l.notes.findIndex(n => n == null);
  return end < 0 ? l.notes : l.notes.slice(0, end);
};
const bpmOf = (step, l) => (l.slow ? (step.bpm ?? DICTATION.bpm) * 0.75 : step.bpm ?? DICTATION.bpm);

function resultOf(step, l) {
  const places = step.target.map((_, i) => i).filter(i => open(step, i));
  const wrong = places.filter(i => l.notes[i] !== step.target[i]);
  return {right: places.length - wrong.length, total: places.length, wrong, allRight: !wrong.length, answer: [...l.notes]};
}

function keyboardView(step, l, disabled) {
  const keys = step.keys ?? DICTATION.keys;
  // White keys are the instrument; black keys are drawn as part of it but are not active in this lesson.
  return `<div class="v4-piano" role="group" aria-label="Клавіатура: До4–До5">${keys.map((k, i) => `<span class="v4-piano-cell">
      <button class="v4-piano-key" data-prod="rec-key" data-value="${k}" data-key-midi="${k}" ${disabled ? 'disabled' : ''} aria-label="${esc(noteName(k))}">${esc(name(k))}</button>
      ${i < keys.length - 1 && BLACK_AFTER.has(k % 12) ? '<span class="v4-piano-black" aria-hidden="true"></span>' : ''}</span>`).join('')}</div>`;
}

export default {
  view(step, api) {
    const l = state(step, api), busy = api.busy();
    const heard = api.heard('melody');
    const status = `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label" aria-live="off">${busy ? 'Слухай' : ''}</span></div>`;
    const parts = heard && step.parts ? step.parts.map((p, i) => `<button class="secondary" data-prod="rec-part" data-value="${i}" ${busy ? 'disabled' : ''}>▶ ${esc(p.label)}</button>`).join('') : '';
    const slow = step.slowToggle === false ? '' : `<button class="secondary v4-toggle" data-prod="rec-slow" aria-pressed="${l.slow}" ${busy ? 'disabled' : ''}>${l.slow ? '✓ ' : ''}Повільніше</button>`;
    const transport = `<div class="v4-transport">
      <button class="${heard ? 'secondary' : 'primary'}" data-prod="rec-listen" ${busy ? 'disabled' : ''}>▶ ${heard ? 'Послухати ще раз' : esc(step.listenLabel ?? 'Послухати мелодію')}</button>${slow}${parts}</div>`;
    if (!heard && l.stage === 'listen') return status + transport;

    const slots = l.notes.map((n, i) => open(step, i)
      ? `<button class="v4-slot ${l.slot === i ? 'is-current' : ''} ${l.stage === 'checked' && l.result && !l.edited ? (n === step.target[i] ? 'is-right' : 'is-wrong') : ''}" data-prod="rec-slot" data-value="${i}" aria-pressed="${l.slot === i}" aria-label="Місце ${i + 1}: ${n == null ? 'порожнє' : esc(noteName(n))}" ${busy ? 'disabled' : ''}><small>${i + 1}</small>${n == null ? '—' : esc(name(n))}</button>`
      : '').join(''); // given notes live only in the notebook
    const filled = prefix(l).filter((n, i) => n != null).length;
    const mineLabel = full(l) ? 'Послухати мій запис' : 'Неповний запис';
    const canCheck = full(l) && !busy && (!step.mineFirst || l.mineHeard) && (l.stage !== 'checked' || l.edited);
    const tools = [
      `<button class="secondary" data-prod="rec-mine" ${busy || filled < 2 ? 'disabled' : ''}>▶ ${mineLabel}</button>`,
      `<button class="secondary" data-prod="rec-undo" ${busy || !l.history.length ? 'disabled' : ''}>Скасувати</button>`,
      l.stage === 'checked' && !l.edited
        ? `<button class="secondary" data-prod="rec-diff" ${busy ? 'disabled' : ''}>▶ Прослухати різницю</button>`
        : `<button class="${canCheck ? 'primary' : 'secondary'}" data-prod="rec-check" ${canCheck ? '' : 'disabled'}>Перевірити мелодію</button>`
    ].join('');
    return status + transport
      + `<div class="v4-record-row"><div class="v4-slots" role="group" aria-label="Місця мелодії">${slots}</div><div class="v4-compose-tools">${tools}</div></div>`
      + keyboardView(step, l, busy);
  },

  feedback(step, api) {
    const l = state(step, api);
    if (!api.heard('melody')) return '';
    if (l.stage === 'checked' && l.result && !l.edited) {
      const r = l.result;
      const text = step.explain?.(api, r) ?? (r.allRight ? 'Усі звуки на своїх місцях.' : `Правильно ${r.right} із ${r.total}. Під твоїм записом — звуки мелодії.`);
      const w = r.wrong[0];
      const pair = step.pairAid && w > 0 ? `<button class="secondary v4-aid" data-prod="rec-pair" data-value="${w}" ${api.busy() ? 'disabled' : ''}>▶ Послухай ${esc(name(step.target[w - 1]))} та свій звук</button>` : '';
      return `<div class="v4-feedback-row"><p class="pilot-feedback ${r.allRight ? 'positive' : 'conclusion'}">${r.allRight ? '✓ ' : ''}${esc(text)}</p>${pair}</div>`;
    }
    if (l.stage === 'checked' && l.edited) return '<p class="pilot-feedback conclusion">Запис змінено. Перевір ще раз — перший результат уже збережено.</p>';
    if (!l.notes.some((n, i) => n != null && open(step, i))) return `<p class="pilot-feedback conclusion">${esc(step.hint ?? 'Обери місце й натисни клавішу. Кожна клавіша звучить окремо.')}</p>`;
    if (full(l) && step.mineFirst && !l.mineHeard) return '<p class="pilot-feedback conclusion">Спершу послухай свій запис, потім перевір мелодію.</p>';
    return '';
  },

  graph(step, api, frame) {
    const l = state(step, api);
    const checked = l.stage === 'checked' && !l.edited;
    const spans = checked && l.result?.allRight && step.spans ? step.spans(l.notes, l.result) : [];
    return dictationPicture({
      target: step.target, notes: l.notes, given: step.given ?? [0], beats: beatsOf(step),
      active: checked || !api.heard('melody') ? -1 : l.slot, frame, checked, spans,
      barAfter: step.barAfter ?? -1, caption: step.caption ?? '',
      direction: checked ? null : step.direction ?? null
    });
  },

  action(name, value, step, api) {
    const l = state(step, api);
    const beats = beatsOf(step), bpm = bpmOf(step, l);
    if (name === 'rec-listen') {
      api.play(notesScore(step.target, beats, {bpm}), {name: 'melody', keys: false, onDone() { if (l.stage === 'listen') l.stage = 'edit'; }});
      return true;
    }
    if (name === 'rec-slow') {
      l.slow = !l.slow;
      api.save();
      api.render();
      return true;
    }
    if (name === 'rec-part') {
      const p = step.parts?.[Number(value)];
      if (!p) return true;
      api.play(notesScore(step.target.slice(p.from, p.to + 1), beats, {bpm, from: p.from}), {name: 'part' + value, keys: false});
      return true;
    }
    if (name === 'rec-slot') {
      const i = Number(value);
      if (!open(step, i)) return true;
      l.slot = i;
      api.save();
      api.render();
      return true;
    }
    if (name === 'rec-key') {
      if (api.busy() || l.slot < 0) return true;
      const midi = Number(value), i = l.slot;
      l.history.push({slot: i, value: l.notes[i]});
      l.notes[i] = midi;
      if (l.stage === 'checked') l.edited = true;
      l.mineHeard = false;
      // The next empty place becomes active; a full record keeps the place just written.
      const next = l.notes.findIndex((n, k) => n == null && open(step, k) && k > i);
      const first = l.notes.findIndex((n, k) => n == null && open(step, k));
      l.slot = next >= 0 ? next : first >= 0 ? first : i;
      api.save();
      api.play(notesScore([midi], [1], {bpm: DICTATION.bpm}), {name: 'key', preview: true, count: false});
      api.render();
      return true;
    }
    if (name === 'rec-undo') {
      const last = l.history.pop();
      if (!last) return true;
      l.notes[last.slot] = last.value;
      l.slot = last.slot;
      if (l.stage === 'checked') l.edited = true;
      l.mineHeard = false;
      api.save();
      api.render();
      return true;
    }
    if (name === 'rec-mine') {
      const notes = prefix(l);
      if (notes.length < 2) return true;
      api.play(notesScore(notes, beats, {bpm, role: 'mine'}), {name: 'mine', marks: [{label: full(l) ? 'Твій запис' : 'Неповний запис', start: 0, end: 99}], onDone() { l.mineHeard = full(l); }});
      return true;
    }
    if (name === 'rec-check') {
      if (!full(l) || (step.mineFirst && !l.mineHeard)) return true;
      const result = resultOf(step, l);
      l.result = result;
      l.stage = 'checked';
      l.edited = false;
      if (!result.allRight) l.slot = result.wrong[0];
      const details = {answer: result.answer, right: result.right, total: result.total, correct: result.allRight};
      if (api.graded) api.submit(result.allRight, details);
      else api.resolve(details);
      api.stop();
      api.render();
      return true;
    }
    if (name === 'rec-diff') {
      const melodyPart = notesScore(step.target, beats, {bpm, role: 'target'});
      const minePart = notesScore(l.notes, beats, {bpm, role: 'mine'});
      const offset = melodyPart.duration + AB_GAP;
      const events = [...melodyPart.events, ...minePart.events.map(e => ({...e, at: e.at + offset}))];
      api.play(makeScore(events, offset + minePart.duration), {name: 'diff', keys: false, marks: [{label: 'Мелодія', start: 0}, {label: 'Твій запис', start: offset}]});
      return true;
    }
    if (name === 'rec-pair') {
      const w = Number(value);
      const pair = notesScore([step.target[w - 1], l.notes[w]], [1, 1], {bpm: DICTATION.bpm, role: 'mine'});
      api.play(pair, {name: 'pair', keys: false, marks: [{label: noteName(step.target[w - 1], {octave: false}), start: 0}, {label: 'Твій звук', start: 60 / DICTATION.bpm}]});
      return true;
    }
    return false;
  },

  done(step, api) {
    return Boolean(api.record?.resolved);
  }
};
