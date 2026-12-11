import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {prepareTimeline} from '../src/music/timeline.js';
import {JOURNEY, ACT_IDS, ROLES, countdownText, countdownBadge, sceneOpen, opensLabel, journeyProgress, sceneProgress, jamOpen} from '../src/festivals/journey.js';
import * as M from '../src/festivals/acts-music.js';
import {createFestivalStore} from '../src/festivals/store.js';
import {createMixer} from '../src/festivals/mixer.js';

const timeline = id => prepareTimeline(JSON.parse(fs.readFileSync(new URL(`../music/v6/package/excerpts/${id}/timeline.json`, import.meta.url))), 'excerpt');
const kyivNoon = iso => new Date(iso + 'T10:00:00Z');
const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v))}; };

test('countdown is computed from the date: 27 days on 11 December, last day on 7 January', () => {
  assert.equal(countdownText(kyivNoon('2026-12-11')), 'Фестиваль триває · Залишилось 27 днів (до 7 січня)');
  assert.equal(countdownText(kyivNoon('2027-01-05')), 'Фестиваль триває · Залишилось 2 дні (до 7 січня)');
  assert.equal(countdownText(kyivNoon('2027-01-06')), 'Фестиваль триває · Залишилось 1 день (до 7 січня)');
  assert.equal(countdownText(kyivNoon('2027-01-07')), 'Фестиваль триває · Останній день (7 січня)');
  assert.equal(countdownText(kyivNoon('2027-01-08')), 'Фестиваль завершився');
  assert.equal(countdownBadge(kyivNoon('2026-12-11')), '27 дн.');
});

test('scenes open on 11, 19 and 25 December; preview opens all three', () => {
  const [s1, s2, s3] = JOURNEY.scenes;
  const day = kyivNoon('2026-12-11');
  assert.deepEqual([s1, s2, s3].map(s => sceneOpen(s, day)), [true, false, false]);
  assert.deepEqual([s1, s2, s3].map(s => sceneOpen(s, kyivNoon('2026-12-19'))), [true, true, false]);
  assert.deepEqual([s1, s2, s3].map(s => sceneOpen(s, kyivNoon('2026-12-25'))), [true, true, true]);
  assert.deepEqual([s1, s2, s3].map(s => sceneOpen(s, day, {preview: true})), [true, true, true]);
  assert.equal(opensLabel(s2), 'Відкриється 19 грудня');
  assert.equal(opensLabel(s3), 'Відкриється 25 грудня (на Різдво)');
});

test('fourteen numbers (8 + 3 + 3) light the eight rays; the trophy needs all of them', () => {
  assert.equal(ACT_IDS.length, 14);
  assert.equal(JOURNEY.scenes[0].acts.length, 8);
  const acts = Object.fromEntries(ACT_IDS.slice(0, 7).map(id => [id, {done: true}]));
  assert.deepEqual(journeyProgress({acts}), {done: 7, total: 14, rays: 4, complete: false, trophy: false});
  assert.equal(journeyProgress({acts: {'square.enter': {done: true}}}).done, 1, 'a finished act of the earlier week 1 still counts');
  const all = Object.fromEntries(ACT_IDS.map(id => [id, {done: true}]));
  assert.equal(journeyProgress({acts: all}).rays, 8);
  assert.equal(sceneProgress(JOURNEY.scenes[0], {acts: all}).complete, true);
  assert.equal(jamOpen({trophyAt: '2026-12-30'}, kyivNoon('2027-01-07')), true);
  assert.equal(jamOpen({trophyAt: '2026-12-30'}, kyivNoon('2027-01-08')), false);
  assert.ok(ROLES.guest.tempo < ROLES.soloist.tempo && ROLES.guest.phrase === 3 && ROLES.guest.hintFirst && !ROLES.soloist.hintFirst);
});

test('journey progress is stored next to the earlier festival record without touching it', () => {
  const storage = memory();
  const store = createFestivalStore(storage);
  store.saveGift('christmas', 'gift', [60, 62, 64]);
  store.updateJourney('christmas', j => ({...j, role: 'guest', acts: {...j.acts, 'square.enter': {done: true}}}));
  const record = store.record('christmas');
  assert.deepEqual(record.gift, [60, 62, 64]);
  assert.equal(store.journey('christmas').role, 'guest');
  assert.equal(store.journey('christmas').acts['square.enter'].done, true);
});

test('scene 1 material comes from «Добрий вечір тобі» and «Нова радість стала»', () => {
  const ua08 = timeline('UA08'), ua07 = timeline('UA07');
  assert.equal(M.carolStrophe(ua08).length, 24);
  assert.deepEqual(M.strongBeatTap(3.85), {good: true, nearest: 4, error: 3.85 - 4, early: true});
  assert.equal(M.strongBeatTap(3.7).good, false);
  assert.equal(M.strongBeatTap(1).good, false, 'the second beat of 2/4 is weak');
  for (const size of [3, 4, 5]) {
    const phrases = M.echoPhrases(ua08, size, 11);
    assert.equal(phrases.length, 3);
    for (const p of phrases) {
      assert.equal(p.midis.length, size);
      assert.ok(p.midis.every(m => M.ENTER.keys.includes(m)), 'every answer can be played on the keys');
    }
  }
  assert.equal(M.echoCheck([62, 62], [62, 62, 60]), 'continue');
  assert.equal(M.echoCheck([62, 64], [62, 62, 60]), 'wrong');
  assert.equal(M.echoCheck([62, 62, 60], [62, 62, 60]), 'done');
  assert.deepEqual(M.processionRhythm(ua07, 1).onsets, [0, 0.5, 1, 1.5, 2, 2.5, 3, 4]);
});

test('salon: the tune fits both accompaniments, closings differ only in their ending', () => {
  const thirds = mode => new Set(M.salonAccompaniment(mode).map(e => e.midi % 12));
  assert.ok(thirds('major').has(4) && !thirds('major').has(3));
  assert.ok(thirds('minor').has(3) && !thirds('minor').has(4));
  assert.ok(M.SALON_TUNE.every(e => ![3, 4, 8, 9].includes(e.midi % 12)), 'the tune avoids the third and the sixth');
  const d = M.dialogueRound(0);
  assert.equal(d.options.filter(o => o.good).length, 1);
  assert.equal(d.options.find(o => o.good).events.find(e => e.beat === 3 && e.vel > 0.6).midi % 12, 0, 'the right closing ends on the tonic');
  const c = M.candleVoices(timeline('UA05'));
  assert.deepEqual(c.voices.map(v => v.id), ['melody', 'middle', 'bass']);
  assert.equal(c.length, 12);
});

test('Carnegie Hall: the four choir entries come from the Leontovych score; the rehearsal fixes one real note', () => {
  const ua01 = timeline('UA01');
  assert.deepEqual(M.voiceEntries(ua01).map(e => e.beat), [0, 12, 24, 36]);
  assert.equal(M.catchEntry(12.5, M.voiceEntries(ua01), []), 1);
  assert.equal(M.catchEntry(8, M.voiceEntries(ua01), []), -1);
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = M.rehearsalRound(ua01, {notes: 16, seed, options: 3});
    assert.equal(r.phrase[r.index].midi, r.right);
    assert.notEqual(r.wrong, r.right);
    assert.ok(r.candidates.includes(r.right) && r.candidates.includes(r.wrong));
    assert.equal(r.withWrong.filter((e, i) => e.midi !== r.phrase[i].midi).length, 1);
  }
  const loop = M.encoreLoop(ua01);
  assert.equal(loop.length, 12);
  const score = M.soloScore({bpm: 108, notes: [{beat: 1, midi: 67}, {beat: 13, midi: 70}], loop});
  assert.ok(score.events.some(e => e.notes[0] === 70 && Math.abs(e.at - 13 * 60 / 108) < 1e-9));
});

test('the live ensemble schedules looping tracks on one clock and can mute them', async () => {
  const t0 = performance.now();
  const gain = () => ({gain: {value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(v) { this.value = v; }, setTargetAtTime() {}}, connect() {}, disconnect() {}});
  const ctx = {get currentTime() { return (performance.now() - t0) / 1000; }, createGain: gain, destination: {}};
  const notes = [];
  const audio = {stop() {}, prepare: async () => ctx, prepareInstrument: async () => a => { notes.push(a); return {osc: {stop() {}, disconnect() {}}, gain: gain()}; }, output: {}};
  const m = createMixer(audio);
  await m.start({bpm: 240, lead: 0.05, tracks: [{id: 'bells', events: M.bells(), loop: 2}]});
  await new Promise(r => setTimeout(r, 700));
  m.setGain('bells', 0);
  assert.equal(m.gainOf('bells'), 0);
  m.stop();
  assert.ok(notes.length >= 4, `looped notes: ${notes.length}`);
  assert.ok(notes.every(n => n.velocity === notes[0].velocity), 'one prepared sample layer');
  const starts = notes.filter(n => n.midi === 74).map(n => n.start);
  assert.ok(Math.abs(starts[1] - starts[0] - 0.5) < 1e-6, 'one bar of 2/4 at 240 bpm is 0.5 s');
});

test('daily rehearsal: one challenge per day from the open scenes, more on demand, premieres labelled', async () => {
  const {rehearsalOfDay, rehearsalActs, rehearsalOpen, rehearsalDays, JOURNEY} = await import('../src/festivals/journey.js');
  const d1 = new Date('2026-12-12T10:00:00+02:00'), d2 = new Date('2026-12-13T10:00:00+02:00');
  assert.equal(rehearsalActs(d1).length, 8, 'only the first scene is open in the first week');
  assert.equal(rehearsalActs(d1, {preview: true}).length, 14);
  assert.notEqual(rehearsalOfDay(d1).key, rehearsalOfDay(d2).key, 'a new day brings a new challenge');
  assert.notEqual(rehearsalOfDay(d1, 0).key, rehearsalOfDay(d1, 1).key, 'the next challenge of the same day differs');
  assert.equal(rehearsalOpen(new Date('2027-01-07T20:00:00+02:00')), true);
  assert.equal(rehearsalOpen(new Date('2027-01-08T10:00:00+02:00')), false);
  assert.equal(rehearsalDays({rehearsals: {'2026-12-12': true, '2026-12-13': true}}), 2);
  assert.deepEqual(JOURNEY.scenes.map(s => s.premiere), ['Тиждень 1 · 11–18 грудня', 'Тиждень 2 · з 19 грудня', 'Тиждень 3 · Різдвяна прем\'єра 25 грудня']);
});
