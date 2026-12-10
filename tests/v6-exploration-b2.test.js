// Package 03.B.2–03.B.5 — the other seven template-B works, from the V6 BCD specifications
// adapted by tools/music-v6/adapt-bcd-spec.mjs. Each config is resolved against its real score,
// its specification evidence is verified note for note, and each work's own musical claim is
// checked from the timeline. The guided steps run on the shared transport.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../src/music/exploration.js';
import {studyTimelineFor} from '../src/music/study-timeline.js';
import {voiceLanes} from '../src/music/voice-lanes.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8'));
const configOf = id => read(`src/music/explorations/${id}.json`);
const fullOf = id => prepareTimeline(read(`music/v6/package/content/${id}/timeline.json`), 'full');
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = midi => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
const notes = (timeline, layer, from, to) => timeline.events
  .filter(e => e.layer === layer && e.startBeat >= from - 1e-6 && e.startBeat < to - 1e-6)
  .sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);

async function load(id) {
  const config = configOf(id);
  const full = fullOf(id);
  const study = await studyTimelineFor(config, full, {});
  return {config, full, study, resolved: resolveExploration(config, study)};
}

export const B_WORKS = ['UA04', 'UA06', 'UA07', 'UA12', 'W04', 'W09', 'W11'];

for (const id of B_WORKS) {
  test(`${id}: template B config resolves; window evidence, voices and colours as specified; no XP`, async () => {
    const {config, resolved} = await load(id);
    assert.equal(config.template, 'B');
    assert.equal(config.graded, false);
    assert.equal(config.xp, false);
    assert.equal(resolved.steps.length, 4);
    assert.deepEqual(resolved.steps.map(s => s.action).slice(-1), ['free-exploration']);
    assert.ok(config.windowEvidence && Object.keys(config.windowEvidence).length, 'specification evidence is kept');
    // The page shows the specification's names; the score's own labels stay for the checks.
    for (const voice of resolved.voices) assert.ok(voice.label && voice.fullLabel);
    assert.equal(config.sourceEvidence.sourceSHA256AtAuthoring.length, 64);
  });

  test(`${id}: a stale window evidence is refused`, async () => {
    const {config, study} = await load(id);
    const stale = structuredClone(config);
    const [windowId, evidence] = Object.entries(stale.windowEvidence)[0];
    const [voiceKey] = Object.keys(evidence.noteIds);
    evidence.noteIds[voiceKey] = [...evidence.noteIds[voiceKey], 'no-such-note'];
    assert.throws(() => resolveExploration(stale, study), new RegExp(`windowEvidence ${windowId}`));
  });
}

test('UA04 Елегія R13: the middle voice enters on beat 15 with one held F4 (three quarters) under a moving melody', async () => {
  const {full, resolved} = await load('UA04');
  const inner = notes(full, '3', 0, 18);
  assert.deepEqual(inner.map(e => [e.id, nameOf(e.midi), e.startBeat, e.endBeat - e.startBeat]), [['UA04-p4-v3-n99', 'F4', 15, 3]]);
  assert.equal(notes(full, '1', 15, 18).length, 3, 'the melody moves meanwhile');
  assert.equal(notes(full, '3', 0, 9).length, 0, 'not required in the opening window');
  const step = resolved.steps.find(s => s.id === 'inner');
  assert.deepEqual(step.entries.map(e => [e.key, e.beat]), [['inner', 15]]);
  assert.deepEqual(resolved.focusIds, ['UA04-p4-v3-n99']);
  const lanes = voiceLanes(full, {startBeat: 13.5, endBeat: 18, voices: resolved.voices, width: 700, focusIds: resolved.focusIds});
  assert.equal((lanes.svg.match(/is-focus/g) || []).length, 1);
});

for (const id of ['UA06', 'UA07', 'UA12']) {
  test(`${id}: track 3 is silent in every window and left out; no meter, so no measure numbers`, async () => {
    const {config, full, resolved} = await load(id);
    assert.deepEqual(resolved.scope.excludedSourceLayers, ['3']);
    for (const w of Object.values(config.windows)) {
      assert.equal(full.events.filter(e => e.layer === '3' && e.startBeat < w.endBeat && e.endBeat > w.startBeat).length, 0);
    }
    assert.equal(resolved.showMeasures, false);
    const w = resolved.windows.main;
    const lanes = voiceLanes(full, {startBeat: w.startBeat, endBeat: w.endBeat, voices: resolved.voices, width: 700, showMeasures: resolved.showMeasures});
    assert.doesNotMatch(lanes.svg, /lane-measure|lane-bar/);
    const sounding = structuredClone(config);
    sounding.scope.excludedSourceLayers = ['2'];
    assert.throws(() => resolveExploration(sounding, full), /scope/);
  });
}

test('UA06 Ой ходить сон: repeated C#5, then a longer C#5 and a rest in the first phrase', async () => {
  const {full} = await load('UA06');
  const melody = notes(full, '1', 0.25, 6.25);
  assert.deepEqual(melody.map(e => nameOf(e.midi)), ['C#5', 'C#5', 'A4', 'C#5']);
  const last = melody.at(-1);
  assert.ok(last.endBeat - last.startBeat > 1.5, 'the last sound is longer');
  assert.ok(last.endBeat < 6.25 - 0.5, 'a rest follows before the answer');
});

test('UA07 Нова радість стала: two melodic attacks over each sonority of the lower parts', async () => {
  const {full} = await load('UA07');
  const melody = notes(full, '1', 0.125, 4.125).map(e => e.startBeat);
  const lower = [...new Set([...notes(full, '2', 0.125, 4.125), ...notes(full, '4', 0.125, 4.125)].map(e => e.startBeat))].sort((a, b) => a - b);
  assert.deepEqual(lower, [0.125, 1.125, 2.125, 3.125]);
  assert.equal(melody.length, 7);
  assert.ok(melody.length > lower.length, 'the melody attacks more often than the harmony changes');
});

test('UA12 Їхав козак за Дунай: G4–F#4 pair repeats at the start; the bass moves on its own', async () => {
  const {full} = await load('UA12');
  const melody = notes(full, '1', 0.5, 4.5).map(e => nameOf(e.midi));
  assert.deepEqual(melody, ['G4', 'F#4', 'G4', 'F#4']);
  const bass = notes(full, '4', 0.5, 16.5).map(e => nameOf(e.midi));
  assert.deepEqual(bass.slice(0, 5), ['G2', 'G3', 'G2', 'A2', 'C3']);
});

test('W04 Бах BWV 846: the upper figure repeats each half measure; lower notes are held; pitch-class cards per measure', async () => {
  const {config, full, resolved} = await load('W04');
  const shape = (from, to) => notes(full, '2', from, to).map(e => [e.startBeat - from, e.midi]);
  assert.deepEqual(shape(0, 2), shape(2, 4), 'the same figure twice in measure 1');
  assert.deepEqual(notes(full, '2', 0, 2).map(e => nameOf(e.midi)), ['G4', 'C5', 'E5', 'G4', 'C5', 'E5']);
  const lower = notes(full, '1', 0, 12).map(e => e.endBeat - e.startBeat);
  const upper = notes(full, '2', 0, 12).map(e => e.endBeat - e.startBeat);
  assert.ok(Math.min(...lower) > Math.max(...upper), 'the lower notes are held longer');
  assert.deepEqual(resolved.harmonyCards.map(c => [c.window, c.pitchClasses]), [['first', [0, 4, 7]], ['second', [0, 2, 5, 9]], ['third', [2, 5, 7, 11]]]);
  // The upper figure is not called a melody anywhere on the page.
  const texts = [config.title, config.laneNote, ...config.steps.flatMap(s => [s.title, s.instruction, s.discovery])].join(' ');
  assert.doesNotMatch(texts.replace('не окрема мелодія', ''), /мелоді/i);
  const wrong = structuredClone(config);
  wrong.harmonyCards[1].pitchClasses = [0, 4, 7];
  assert.throws(() => resolveExploration(wrong, full), /harmonyCards second/);
  const step = resolved.steps.find(s => s.action === 'compare');
  assert.deepEqual(step.fragments.map(f => f.id), ['first', 'second']);
});

test('W09 Шопен op.28 №4: B4 held for three quarters over repeated chords; the final sonorities are chords in both parts', async () => {
  const {config, full, resolved} = await load('W09');
  const held = full.byId.get('n2');
  assert.deepEqual([nameOf(held.midi), held.startBeat, held.endBeat - held.startBeat, held.layer], ['B4', 1, 3, '1']);
  assert.deepEqual(resolved.focusIds, ['n2']);
  const attacks = [...new Set(notes(full, '2', 1, 4).map(e => e.startBeat))];
  assert.deepEqual(attacks, [1, 1.5, 2, 2.5, 3, 3.5], 'six chord attacks under one melody note');
  const ending = notes(full, '1', 95, 103);
  assert.deepEqual([...new Set(ending.map(e => e.startBeat))], [95, 97]);
  assert.ok(ending.filter(e => e.startBeat === 95).length > 1, 'the upper part is a chord, not a single line');
  const free = config.steps.find(s => s.action === 'free-exploration');
  assert.equal(free.playbackMode, 'once', 'the final sonorities play once, no forced loop');
});

test('W11 Шуман «Мрії»: roles by exact note ids in 0–10 (12/3/10), only the layer changes; the line rises E4 → F5', async () => {
  const {config, full, study, resolved} = await load('W11');
  const byRole = config.roleProjection.noteIdsByRole;
  assert.deepEqual(Object.fromEntries(Object.entries(byRole).map(([k, v]) => [k, v.length])), {melody: 12, inner: 3, bass: 10});
  const all = Object.values(byRole).flat();
  assert.equal(new Set(all).size, 25, 'no note in two roles');
  assert.equal(full.events.filter(e => e.startBeat < 10).length, 25, 'every note starting in 0–10 has a role');
  assert.equal(study.kind, 'projection');
  assert.equal(study.projection.clipped, 0, 'no note crosses beat 10: nothing cut, no extra attack');
  for (const e of study.events) {
    const original = full.byId.get(e.id);
    for (const key of ['midi', 'velocity', 'startBeat', 'endBeat', 'start', 'end']) assert.equal(e[key], original[key], `${e.id} ${key}`);
  }
  assert.equal(study.map, full.map, 'the same tempo map');
  // Inner notes are right-hand notes that are not the line: an editorial study classification.
  assert.deepEqual(byRole.inner.map(id => full.byId.get(id).layer), ['1', '1', '1']);
  const rise = notes(study, 'melody', 3.5, 8).map(e => nameOf(e.midi));
  assert.deepEqual(rise, ['E4', 'F4', 'A4', 'C5', 'F5', 'F5']);
  assert.match(config.sceneNote, /навчальна класифікація/);
  assert.deepEqual(resolved.voices.map(v => v.key), ['melody', 'inner', 'bass']);
});

function setup(study, config) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: config.workId, kind: study.kind, timeline: study});
  const resolved = resolveExploration(config, study);
  const exploration = createVoiceExploration({transport, resolved, store: null});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run};
}

for (const id of B_WORKS) {
  test(`${id}: guided steps on the shared transport — no autoplay, once completes, combine by gain only`, async () => {
    const {config, study} = await load(id);
    const {exploration, transport, run, audio, resolved} = setup(study, config);
    await exploration.enter();
    assert.equal(transport.getState().status, 'ready', 'no autoplay');
    for (const [index, step] of resolved.steps.entries()) {
      if (step.action !== 'listen') continue;
      await exploration.goTo(index);
      await exploration.listen();
      run(step.windowRange.end - step.windowRange.start + 0.5);
      assert.equal(exploration.getState().statuses[step.id], STEP_STATUS.completed, step.id);
    }
    const combineIndex = resolved.steps.findIndex(s => s.action === 'enable-voice-group');
    const compareIndex = resolved.steps.findIndex(s => s.action === 'compare');
    if (compareIndex >= 0) {
      const step = resolved.steps[compareIndex];
      await exploration.goTo(compareIndex);
      await exploration.playFragment(step.fragments[0].id);
      run(step.fragments[0].range.end - step.fragments[0].range.start + 0.5);
      assert.equal(transport.getState().status, 'ended', 'the second fragment never starts by itself');
      await exploration.playFragment(step.fragments[1].id);
      run(step.fragments[1].range.end - step.fragments[1].range.start + 0.5);
      assert.equal(exploration.getState().statuses[step.id], STEP_STATUS.completed);
    }
    if (combineIndex < 0) return;
    await exploration.goTo(combineIndex);
    await exploration.listen();
    run(0.8);
    const before = transport.frame().positionSeconds;
    const version = audio.version;
    exploration.combine();
    assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9);
    assert.equal(audio.version, version, 'no rescheduling');
    run(2.6);
    assert.equal(exploration.getState().statuses[resolved.steps[combineIndex].id], STEP_STATUS.completed);
  });
}

test('minor fixes of 02.A: W12 short note + info, UA10 inner voice names, W06 cycle words off the notes, «увімкнено» state', async () => {
  const w12 = configOf('W12');
  assert.equal(w12.sceneNote, 'Навчальна побудова канону');
  assert.match(w12.sceneInfo, /не історична багатоголосна редакція/);
  const ua10 = configOf('UA10');
  assert.deepEqual([ua10.voices.upper.display, ua10.voices.middle.display], ['Верхній голос', 'Середній голос']);
  // W06: the bass lane keeps a strip under its notes for «коло 1/2».
  const {full, resolved} = await load('W06');
  const step = resolved.steps[0];
  const voices = resolved.voices;
  const args = {startBeat: 0, endBeat: 16, voices, width: 800, laneHeight: 56};
  const plain = voiceLanes(full, args);
  const marked = voiceLanes(full, {...args, spans: step.spans, spanLabel: item => `коло ${item.index}`});
  const bass = voices.findIndex(v => v.key === 'bass');
  const ys = svg => [...svg.matchAll(/data-layer="4"><rect class="vb" x="[\d.]+" y="([\d.]+)"/g)].map(m => Number(m[1]));
  assert.ok(ys(marked.svg).length >= 16, "bass notes drawn");
  const lowest = svg => Math.max(...[...svg.matchAll(/data-layer="4"><rect class="vb" x="[\d.]+" y="([\d.]+)"/g)].map(m => Number(m[1])));
  assert.ok(lowest(marked.svg) + 10 <= marked.tops[bass] + marked.heights[bass] - 4 - 14, 'notes end above the words');
  assert.ok(lowest(marked.svg) < lowest(plain.svg));
  const i18n = readFileSync(new URL('src/i18n/uk-explore.js', ROOT), 'utf8');
  assert.match(i18n, /voiceOn: 'увімкнено'/);
});
