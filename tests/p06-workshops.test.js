// PACKAGE 06 · Experiments: the four workshop models, saved works, one-time intros, profile wiring.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  PIANO_OCTAVES, pianoBase, noteWithOctave,
  RHYTHM_STEPS, RHYTHM_TEMPO, newRhythm, validRhythm, resizeRhythm, rhythmScore,
  MELODY_SLOTS, MELODY_KEYS, newMelody, placeNote, removeNote, melodyScore, pairScore, transformFits,
  CHORD_RANGE, nameChord, toggleChordNote, raiseBass, chordScore,
  validWork, workSummary, cleanName, WORK_SCHEMA
} from '../src/explore/workshops.js';
import {TRANSFORMS} from '../src/explore/transform.js';
import {createExploreStore, validExplore} from '../src/explore/state.js';
import {collectExtras} from '../src/personal/backup-extras.js';
import {pianoLayout} from '../src/lab/model.js';
import {t, messages} from '../src/i18n/index.js';

const memory = (seed = {}) => { const data = {...seed}; return {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, data}; };

test('piano: octaves 3/4/5, one octave До–До with 8 white and 5 black keys', () => {
  assert.deepEqual([...PIANO_OCTAVES], [3, 4, 5]);
  assert.equal(pianoBase(4), 60);
  const keys = pianoLayout(pianoBase(4), 1);
  assert.equal(keys.filter(k => !k.sharp).length, 8);
  assert.equal(keys.filter(k => k.sharp).length, 5);
  assert.equal(noteWithOctave(60), 'До4');
  assert.equal(noteWithOctave(73), 'До♯5');
  const source = readFileSync(new URL('../src/components/Workshops.jsx', import.meta.url), 'utf8');
  assert.match(source, /addEventListener\('blur', stopAll\)/, 'all notes stop on blur');
  assert.match(source, /visibilitychange/, 'and when the tab is hidden');
});

test('rhythm: 8 cells by default, 8/16 steps, tempo 60–120, cells and pulse in the score', () => {
  const r = newRhythm();
  assert.equal(r.steps, 8);
  assert.ok(validRhythm(r));
  assert.deepEqual([...RHYTHM_STEPS], [8, 16]);
  assert.deepEqual([RHYTHM_TEMPO.min, RHYTHM_TEMPO.max], [60, 120]);
  assert.ok(!validRhythm({...r, bpm: 130}) && !validRhythm({...r, bpm: 50}));
  const long = resizeRhythm(r, 16);
  assert.equal(long.cells.length, 16);
  assert.deepEqual(long.cells.slice(8), r.cells, 'the second bar starts as a copy');
  assert.deepEqual(resizeRhythm(long, 8).cells, r.cells);
  const score = rhythmScore({...r, bpm: 60});
  const steps = score.events.filter(e => Number.isInteger(e.step));
  assert.equal(steps.length, r.cells.filter(Boolean).length);
  assert.ok(steps.every(e => Math.abs(e.at - e.step * .5) < 1e-9), 'a step is an eighth');
  assert.equal(score.events.filter(e => e.kind === 'click').length, 4, 'pulse on the 4 beats');
  assert.equal(rhythmScore({...r, pulse: false}).events.filter(e => e.kind === 'click').length, 0);
  assert.equal(score.duration, 4);
});

test('melody: 8 slots on До4–До5, replace a chosen slot, delete, scores carry the slot', () => {
  assert.equal(MELODY_SLOTS, 8);
  assert.deepEqual([...MELODY_KEYS], [60, 62, 64, 65, 67, 69, 71, 72]);
  let m = newMelody();
  for (const k of [60, 64, 67]) m = placeNote(m, null, k, 1);
  m = placeNote(m, 1, 65, 2);
  assert.deepEqual(m.notes, [60, 65, 67]);
  assert.deepEqual(m.rhythm, [1, 2, 1]);
  assert.deepEqual(removeNote(m, 0).notes, [65, 67]);
  let full = newMelody();
  for (let i = 0; i < 9; i++) full = placeNote(full, null, 60, 1);
  assert.equal(full.notes.length, 8, 'never more than eight sounds');
  const score = melodyScore(m, 60);
  assert.deepEqual(score.events.map(e => e.slot), [0, 1, 2]);
  assert.equal(score.duration, 4);
  const pair = pairScore(m, m);
  assert.ok(Math.abs(pair.events[3].at - (melodyScore(m).duration + .8)) < 1e-9, 'A/B pause 0.8 s');
});

test('melody transformations: six, each previewed before it is applied; unfit results cannot be applied', () => {
  assert.equal(TRANSFORMS.length, 6);
  const m = {notes: [60, 64, 67, 72], rhythm: [1, 1, 1, 1], bpm: 84};
  for (const x of TRANSFORMS) {
    const out = x.apply(m);
    assert.equal(out.notes.length, 4, x.id);
    assert.deepEqual(m.notes, [60, 64, 67, 72], 'the original is not changed by a preview');
  }
  assert.ok(transformFits(TRANSFORMS.find(x => x.id === 'mirror').apply(m)));
  assert.ok(!transformFits({notes: [60], rhythm: [8]}));
  const source = readFileSync(new URL('../src/components/Workshops.jsx', import.meta.url), 'utf8');
  assert.match(source, /workshops\.melody\.apply/);
  assert.match(source, /workshops\.melody\.cancel/);
});

test('chords: three sounds by toggling, named by root with the real bass, «Співзвуччя» otherwise', () => {
  assert.equal(CHORD_RANGE.high - CHORD_RANGE.low, 24, 'two octaves');
  let notes = [];
  for (const k of [64, 60, 67]) notes = toggleChordNote(notes, k);
  assert.deepEqual(notes, [60, 64, 67]);
  assert.deepEqual(toggleChordNote(notes, 72), notes, 'a fourth sound is refused');
  assert.deepEqual(toggleChordNote(notes, 64), [60, 67]);
  const c = nameChord([60, 64, 67]);
  assert.equal(c.type, 'major'); assert.equal(c.rootName, 'До'); assert.equal(c.position, 0);
  const six = nameChord([64, 67, 72]);
  assert.equal(six.rootName, 'До'); assert.equal(six.position, 1); assert.equal(six.positionName, 'секстакорд'); assert.equal(six.bassName, 'Мі');
  const sixFour = nameChord([67, 72, 76]);
  assert.equal(sixFour.position, 2); assert.equal(sixFour.positionName, 'квартсекстакорд');
  assert.equal(nameChord([57, 60, 64]).type, 'minor');
  assert.equal(nameChord([71, 74, 77]).type, 'diminished');
  const aug = nameChord([60, 64, 68]);
  assert.equal(aug.type, 'augmented');
  assert.equal(aug.root, null, 'no root guessed for the symmetric triad');
  assert.equal(aug.position, null, 'no inversion name');
  assert.equal(aug.bassName, 'До');
  assert.equal(workSummary({type: 'chord', data: {notes: [64, 68, 72]}}).key, 'chordAugmented');
  assert.equal(nameChord([60, 62, 67]).kind, 'other');
  assert.equal(nameChord([60, 64, 72]).kind, 'other', 'two До are not a triad');
  assert.deepEqual(raiseBass([60, 64, 67]), [64, 67, 72]);
  assert.equal(raiseBass([60, 72, 76]), null, 'would double a sound');
  assert.equal(raiseBass([76, 79, 84]), null, 'would leave the keyboard');
  assert.equal(chordScore([60, 64, 67]).events.length, 1);
  assert.equal(chordScore([60, 64, 67], true).events.length, 3);
});

test('works: additive store with stable ids, edit, duplicate, delete; old data stays valid', () => {
  const legacy = {version: 1, favorites: ['x'], discovered: {}, games: {trail: {records: {easy: {routes: 3}}}}, motifs: [{notes: [60, 62], rhythm: [1, 1], at: '2026-01-01T00:00:00.000Z'}]};
  const storage = memory({'ear-training-explore-v1': JSON.stringify(legacy)});
  const store = createExploreStore(storage);
  assert.deepEqual(store.works(), []);
  const w = store.saveWork({type: 'rhythm', name: cleanName('  Мій   ритм ', 'x'), data: newRhythm()}, new Date('2026-12-11T10:00:00Z'));
  assert.equal(w.name, 'Мій ритм');
  assert.equal(w.schema, WORK_SCHEMA);
  const edited = store.saveWork({id: w.id, type: 'rhythm', name: 'Інший', data: {...newRhythm(), bpm: 100}}, new Date('2026-12-11T11:00:00Z'));
  assert.equal(edited.id, w.id);
  assert.equal(edited.createdAt, w.createdAt);
  assert.equal(store.works().length, 1);
  const copy = store.duplicateWork(w.id, '(копія)');
  assert.notEqual(copy.id, w.id);
  assert.equal(copy.name, 'Інший (копія)');
  store.removeWork(w.id);
  assert.deepEqual(store.works().map(x => x.id), [copy.id]);
  assert.equal(store.saveWork({type: 'melody', name: 'x', data: {notes: [1], rhythm: [1], bpm: 84}}), null, 'invalid data is refused');
  const saved = JSON.parse(storage.data['ear-training-explore-v1']);
  assert.ok(validExplore(saved));
  assert.deepEqual(saved.favorites, ['x']);
  assert.equal(saved.motifs.length, 1, 'legacy motifs are kept');
  assert.ok(collectExtras(storage).explore.works.length === 1, 'works are part of the backup');
});

test('one-time intros: seen per workshop; every workshop has a 3-step guide', () => {
  const store = createExploreStore(memory());
  assert.equal(store.seen('lab-piano'), false);
  store.markSeen('lab-piano');
  assert.equal(store.seen('lab-piano'), true);
  assert.equal(store.seen('lab-rhythm'), false);
  for (const tool of ['piano', 'rhythm', 'melody', 'chord']) assert.equal(messages.workshops.guide[tool].length, 3, tool);
});

test('work summaries and texts render without placeholders', () => {
  const works = [
    {id: 'a', schema: 1, type: 'rhythm', name: 'r', data: newRhythm()},
    {id: 'b', schema: 1, type: 'melody', name: 'm', data: {notes: [60, 62], rhythm: [1, 1], bpm: 84}},
    {id: 'c', schema: 1, type: 'chord', name: 'c', data: {notes: [64, 67, 72]}},
    {id: 'd', schema: 1, type: 'chord', name: 'd', data: {notes: [60, 61, 62]}}
  ];
  for (const w of works) {
    assert.ok(validWork(w), w.id);
    const s = workSummary(w);
    assert.doesNotMatch(t(`workshops.works.${s.key}`, s.values), /\{|undefined/);
  }
  assert.equal(t('workshops.works.chord', workSummary(works[2]).values), 'мажорний тризвук від До · секстакорд');
});

test('routes and profile: Experiments hub, lab:<tool>.<work>, old studio link, works and records in the profile', () => {
  const explore = readFileSync(new URL('../src/components/Explore.jsx', import.meta.url), 'utf8');
  assert.match(explore, /area === 'experiments' \|\| area === 'studio'/);
  assert.match(explore, /area === 'lab' && TOOLS\.includes/);
  const profile = readFileSync(new URL('../src/components/ProfileExtras.jsx', import.meta.url), 'utf8');
  assert.match(profile, /<WorksList/);
  assert.match(profile, /<PlayRecords/);
  assert.match(profile, /<TrainerHistory/);
  const source = readFileSync(new URL('../src/components/Workshops.jsx', import.meta.url), 'utf8');
  const code = source.replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /addXp|saveResult|completeLesson/, 'experiments complete no lessons and add no XP rule');
  assert.equal(code.match(/recordCreativeSession/g).length, 1, 'only the existing creative activity of the earlier Laboratory is kept');
});

test('drafts of the earlier Laboratory: opened when they fit, never deleted, reason otherwise', async () => {
  const {legacyDraft} = await import('../src/explore/workshops.js');
  const rhythm = {beats: 4, subdivision: 2, bpm: 84, reference: true, loop: false, pattern: [true, false, true, false, true, true, true, false]};
  const r = legacyDraft('rhythm', rhythm);
  assert.ok(r.ok);
  assert.equal(r.value.steps, 8);
  assert.equal(legacyDraft('rhythm', {...rhythm, beats: 8, pattern: Array(16).fill(true)}).value.steps, 16);
  assert.equal(legacyDraft('rhythm', {...rhythm, subdivision: 3, pattern: Array(12).fill(true)}).reason, 'grid');
  assert.equal(legacyDraft('rhythm', {...rhythm, beats: 16, pattern: Array(32).fill(true)}).reason, 'grid');
  const melody = {name: 'Моя мелодія', bpm: 84, notes: [{midi: 60, beats: 1}, {midi: 64, beats: .5}]};
  assert.deepEqual(legacyDraft('melody', melody).value.notes, [60, 64]);
  assert.equal(legacyDraft('melody', {...melody, notes: Array(9).fill({midi: 60, beats: 1})}).reason, 'long');
  assert.equal(legacyDraft('melody', {...melody, notes: []}).reason, 'empty');
});
