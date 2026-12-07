/**
 * Music sketchbook (V5 1.11 «Музична лабораторія», creative missions):
 * a short melody whose notes the learner changes one at a time and compares
 * «до / після» by ear.
 *
 *   select   — a tap on a note card selects it (no sound);
 *   change   — «Вище» / «Нижче» moves it to the neighbouring white key,
 *              the length buttons set ½, 1 or 2 beats (by `mode`);
 *              the changed note sounds once, alone;
 *   compare  — «▶ Було» and «▶ Стало» are separate stable buttons;
 *   one change at a time — after a change, the next one waits until
 *              «Стало» was heard (V5: change one element and compare).
 * `add: true` offers «+ Додати звук» (a copy of the last sound, up to `max`).
 * Nothing is graded. «Далі» after `need` heard changes (default 1).
 *
 * step: {kind: 'sketch', title, lead, mode: 'pitch' | 'rhythm' | 'both',
 *        start: [[midi, beats]], keys: [midi], bpm, need, prompt,
 *        picture(api, frame, {before, after, sel}) → svg, reaction(notes, start) → text}
 */
import {esc} from '../html.js';
import {makeScore, VELOCITY, GATE, noteName} from '../music.js';

const LENGTHS = [{beats: 0.5, label: '½ долі'}, {beats: 1, label: '1 доля'}, {beats: 2, label: '2 долі'}];
const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];

export function sketchScore(notes, bpm = 80) {
  const T = 60 / bpm;
  let q = 0;
  const events = notes.map(([m, b], i) => {
    const e = {at: q * T, duration: b * T * GATE, notes: [m], velocity: VELOCITY.melody, q, qd: b, index: i};
    q += b;
    return e;
  });
  return makeScore(events, q * T + 0.3);
}

function st(step, api) {
  const l = api.local;
  l.notes ??= step.start.map(n => [...n]);
  l.sel ??= null;
  l.changes ??= 0;
  l.heardChanges ??= 0;
  return l;
}

const lengthLabel = b => (b === 0.5 ? '½' : b === 2 ? '2' : '1');

export default {
  view(step, api) {
    const l = st(step, api), busy = api.busy();
    const keys = step.keys ?? KEYS;
    const pending = l.changes > l.heardChanges;
    const playing = which => busy && l.now === which;
    const sources = `<div class="v4-sources" role="group" aria-label="Порівняння до і після">
      <button class="secondary v4-source ${playing('before') ? 'is-playing' : ''} ${api.heard('before') ? 'is-heard' : ''}" data-prod="sketch-play" data-value="before">▶ Було</button>
      <button class="${pending ? 'primary' : 'secondary'} v4-source ${playing('after') ? 'is-playing' : ''} ${l.changes && !pending ? 'is-heard' : ''}" data-prod="sketch-play" data-value="after">▶ Стало</button>
    </div>`;
    const cards = l.notes.map(([m, b], i) => `<button class="v5-note-card ${l.sel === i ? 'is-selected' : ''}" data-prod="sketch-select" data-value="${i}" aria-pressed="${l.sel === i}" aria-label="Звук ${i + 1}: ${esc(noteName(m))}, ${lengthLabel(b)} долі">
        <strong>${esc(noteName(m, {octave: false}))}</strong><small>${lengthLabel(b)}</small></button>`).join('');
    const locked = l.sel === null || pending || busy;
    const k = l.sel === null ? -1 : keys.indexOf(l.notes[l.sel][0]);
    const pitch = step.mode !== 'rhythm' ? `<button class="secondary" data-prod="sketch-pitch" data-value="up" ${locked || k >= keys.length - 1 ? 'disabled' : ''}>Вище ↑</button>
      <button class="secondary" data-prod="sketch-pitch" data-value="down" ${locked || k <= 0 ? 'disabled' : ''}>Нижче ↓</button>` : '';
    const rhythm = step.mode !== 'pitch' ? LENGTHS.map(x => `<button class="secondary ${l.sel !== null && l.notes[l.sel][1] === x.beats ? 'is-selected' : ''}" data-prod="sketch-length" data-value="${x.beats}" ${locked ? 'disabled' : ''}>${x.label}</button>`).join('') : '';
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
      ${sources}
      <div class="v5-note-cards" role="group" aria-label="Звуки мелодії">${cards}</div>
      <div class="v5-actions">${pitch}${rhythm}${step.add ? `<button class="secondary" data-prod="sketch-add" ${pending || busy || l.notes.length >= (step.max ?? 8) ? 'disabled' : ''}>+ Додати звук</button>` : ''}<button class="quiet" data-prod="sketch-reset" ${busy || !l.changes ? 'disabled' : ''}>Відновити</button></div>`;
  },

  feedback(step, api) {
    const l = st(step, api);
    const pending = l.changes > l.heardChanges;
    if (pending) return '<p class="pilot-feedback conclusion">Тепер послухай «Стало» — і лише потім змінюй наступний звук.</p>';
    if (!l.changes) return `<p class="pilot-feedback conclusion">${esc(step.prompt ?? 'Обери один звук і зміни його.')}</p>`;
    const text = step.reaction ? step.reaction(l.notes, step.start) : 'Порівняй «Було» і «Стало». Можна змінити ще один звук.';
    return `<p class="pilot-feedback conclusion">${esc(text)}</p>`;
  },

  graph(step, api, frame) {
    const l = st(step, api);
    return step.picture(api, frame, {before: step.start, after: l.notes, sel: l.sel, playing: api.busy() ? l.now : null});
  },

  action(name, value, step, api) {
    const l = st(step, api), bpm = step.bpm ?? 80;
    const keys = step.keys ?? KEYS;
    if (name === 'sketch-play') {
      l.now = value;
      const pending = l.changes > l.heardChanges;
      api.play(sketchScore(value === 'before' ? step.start : l.notes, bpm), {name: value, onDone() {
        if (value === 'after' && pending) {
          l.heardChanges = l.changes;
          if (l.heardChanges >= (step.need ?? 1) && !api.record?.resolved) api.resolve({notes: l.notes.map(n => [...n])});
        }
      }});
      return true;
    }
    if (name === 'sketch-select') {
      api.stop();
      l.sel = Number(value);
      api.render();
      return true;
    }
    if (name === 'sketch-pitch' || name === 'sketch-length') {
      if (l.sel === null || l.changes > l.heardChanges) return true;
      const note = l.notes[l.sel];
      if (name === 'sketch-pitch') {
        const k = keys.indexOf(note[0]);
        const next = keys[k + (value === 'up' ? 1 : -1)];
        if (next === undefined) return true;
        note[0] = next;
      } else {
        if (note[1] === Number(value)) return true;
        note[1] = Number(value);
      }
      l.changes++;
      l.now = 'note';
      api.play(sketchScore([[note[0], Math.min(note[1], 1)]], bpm), {name: 'note'});
      api.save();
      return true;
    }
    if (name === 'sketch-add') {
      if (l.changes > l.heardChanges || l.notes.length >= (step.max ?? 8)) return true;
      const last = l.notes.at(-1);
      l.notes.push([last[0], 1]);
      l.sel = l.notes.length - 1;
      l.changes++;
      l.now = 'note';
      api.play(sketchScore([[last[0], 1]], bpm), {name: 'note'});
      api.save();
      return true;
    }
    if (name === 'sketch-reset') {
      api.stop();
      l.notes = step.start.map(n => [...n]);
      l.heardChanges = l.changes;
      l.sel = null;
      api.save();
      api.render();
      return true;
    }
    return false;
  },

  done(step, api) {
    const l = st(step, api);
    return Boolean(api.record?.resolved || l.heardChanges >= (step.need ?? 1));
  }
};
