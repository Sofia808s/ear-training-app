// V10 festival: the programme of 21 concerts, the daily box progress, the music material and the
// ensemble clock; the language address fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import {WEEKS, CONCERTS, concertsOf} from '../src/festival/concerts.js';
import {weekOpen, finishPart, festivalProgress, weekProgress, finishBoxAct, sparksOfWeek, boxToday, ROLES, festivalClock} from '../src/festival/progress.js';
import {piece, OWN_IDS, keysFor, toMajor, phraseNotes, drumFor, VOICE_NAMES} from '../src/festival/material.js';
import {tempoRamp, normaliseTempo, secondsAt, beatAt} from '../src/festival/stage-audio.js';
import {translate, addressWithoutLang} from '../src/i18n/en-dom.js';

const TYPES = ['echo', 'entry', 'pulse', 'cue', 'silent', 'tempo', 'modeFind', 'solo', 'rebuild', 'accomp', 'sameDiff', 'cadence', 'dialogue', 'meter', 'modePick',
  'voices', 'contour', 'steps', 'climax', 'colour', 'fix', 'bellRole', 'bellTune', 'bellFalse', 'bellCompose'];
const LATIN = /[A-Za-z]{3,}/;
const CYRILLIC = /[А-Яа-яІіЇїЄєҐґ]/;
const pairs = [];
const collect = v => { if (v && typeof v === 'object' && 'uk' in v && 'en' in v) pairs.push(v); };

test('three weeks of seven concerts, four musical parts each, on the agreed dates', () => {
  assert.deepEqual(WEEKS.map(w => [w.id, w.opens, w.art]), [['w1', '2026-12-11', 'festival-scene-1'], ['w2', '2026-12-19', 'festival-scene-2'], ['w3', '2026-12-25', 'festival-scene-3']]);
  assert.equal(CONCERTS.length, 21);
  for (const w of WEEKS) assert.equal(concertsOf(w.id).length, 7);
  for (const c of CONCERTS) {
    assert.equal(c.parts.length, 4, c.id);
    for (const part of c.parts) assert.ok(TYPES.includes(part.type), `${c.id}: ${part.type}`);
  }
  assert.ok(concertsOf('w1').some(c => c.piece === 'UA08') && concertsOf('w1').some(c => c.piece === 'UA07'));
  assert.ok(concertsOf('w3').every(c => c.piece === 'UA01'));
});

test('every festival text exists in both languages, Ukrainian without English words and English without Cyrillic', () => {
  for (const w of WEEKS) [w.title, w.text, w.dates].forEach(collect);
  for (const c of CONCERTS) { [c.title, c.lead].forEach(collect); c.parts.forEach(p => [p.title, p.text].forEach(collect)); }
  Object.values(ROLES).forEach(r => [r.title, r.text].forEach(collect));
  Object.values(VOICE_NAMES).forEach(collect);
  assert.ok(pairs.length > 200);
  for (const p of pairs) {
    assert.ok(!LATIN.test(p.uk), `uk: ${p.uk}`);
    assert.ok(!CYRILLIC.test(p.en), `en: ${p.en}`);
  }
  assert.equal(ROLES.guest.title.uk, 'Гість свята');
  assert.equal(ROLES.soloist.title.uk, 'Соліст');
});

test('weeks 2 and 3 stay locked until 19 and 25 December unless the preview opens them', () => {
  const at = d => new Date(`${d}T12:00:00+02:00`);
  assert.deepEqual(WEEKS.map(w => weekOpen(w, at('2026-12-12'))), [true, false, false]);
  assert.deepEqual(WEEKS.map(w => weekOpen(w, at('2026-12-19'))), [true, true, false]);
  assert.deepEqual(WEEKS.map(w => weekOpen(w, at('2026-12-25'))), [true, true, true]);
  assert.deepEqual(WEEKS.map(w => weekOpen(w, at('2026-12-12'), {preview: true})), [true, true, true]);
});

test('concert progress is additive and the trophy comes with the last concert', () => {
  let j = {role: 'guest', acts: {'square.star': {done: true}}};
  const now = new Date('2026-12-12T10:00:00Z');
  j = finishPart(j, 'w1-c1', 0, now);
  assert.equal(j.concerts['w1-c1'].done, false);
  for (const i of [1, 2, 3]) j = finishPart(j, 'w1-c1', i, now);
  assert.equal(j.concerts['w1-c1'].done, true);
  assert.deepEqual(j.acts, {'square.star': {done: true}});
  assert.equal(weekProgress(j, 'w1').done, 1);
  for (const c of CONCERTS) for (let i = 0; i < 4; i++) j = finishPart(j, c.id, i, now);
  const p = festivalProgress(j);
  assert.equal(p.complete, true); assert.equal(p.rays, 8);
  assert.ok(j.trophyAt && j.trophyV10At);
});

test('the daily box lights the spark of the day after its three acts', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  let j = {};
  j = finishBoxAct(j, 'space', {now, piece: 'UA08'});
  j = finishBoxAct(j, 'console', {now});
  assert.equal(boxToday(j, now).spark, false);
  j = finishBoxAct(j, 'cadence', {now});
  assert.equal(boxToday(j, now).spark, true);
  const s = sparksOfWeek(j, now);
  assert.equal(s.days.length, 7); assert.equal(s.lit, 1);
  assert.equal(festivalClock(now).daysLeft, 26);
});

test('every tune of the festival is playable: melody, phrases, keys and the parallel major', () => {
  const ids = [...OWN_IDS, 'UA08', 'UA07', 'UA01', 'UA05'];
  for (const id of ids) {
    const p = piece(id, {});
    assert.ok(p.melody.length > 8, id);
    assert.ok(p.voices.some(v => v.role === 'bass'), `${id} has a bass`);
    for (const w of p.phrases) assert.ok(phraseNotes(p, w).length >= 3, `${id} phrase ${w}`);
    assert.ok(keysFor(p).length >= 5 && keysFor(p).length <= 14, id);
    for (const v of p.voices) for (const e of v.events) assert.ok(e.kind || (Number.isInteger(e.midi) && e.midi >= 21 && e.midi <= 108), `${id} ${v.id} ${e.midi}`);
    assert.ok(p.title.uk && p.title.en);
  }
  assert.equal(toMajor(65, 62), 66); // F → F♯ over D
  assert.equal(toMajor(64, 62), 64);
  assert.equal(drumFor(3, 6).filter(e => e.kind === 'drum').length, 2);
});

test('the ensemble clock follows a tempo map both ways', () => {
  const map = normaliseTempo([{beat: 0, bpm: 60}, ...tempoRamp(60, 120, 4, 4)]);
  assert.equal(secondsAt(map, 4), 4);
  assert.ok(secondsAt(map, 8) < 8 && secondsAt(map, 8) > 4.5);
  for (const b of [0, 2, 4, 5.5, 8, 12]) assert.ok(Math.abs(beatAt(map, secondsAt(map, b)) - b) < 1e-6, String(b));
  assert.equal(secondsAt(normaliseTempo(90), 3), 2);
});

test('the language switch leaves no ?lang in the address and numbers are not glued to words', () => {
  assert.equal(addressWithoutLang('http://x.test/app/?lang=en&dev=1#festival'), '/app/?dev=1#festival');
  assert.equal(addressWithoutLang('http://x.test/?lang=uk'), '/');
  assert.equal(translate('Нагадувати про 10 хвилин музики'), 'Remind me about 10 minutes of music');
  assert.ok(!/[a-z]\d/.test(translate('Нагадувати про 15 хвилин музики')));
});
