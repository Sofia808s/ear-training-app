// Package 03.B.1 — template B pilot W03 «Місячна соната»: a runtime role projection of the
// canonical notes (melody / arpeggio / bass support) on the same transport and scene.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../src/music/exploration.js';
import {projectRoles, rolesOf, studyTimelineFor} from '../src/music/study-timeline.js';
import {voiceLanes} from '../src/music/voice-lanes.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const PACKAGE = new URL('music/v6/package/', ROOT);
const read = (base, path) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const CONFIG = read(ROOT, 'src/music/explorations/W03.json');
const RAW = read(PACKAGE, 'content/W03/timeline.json');
const W03 = prepareTimeline(RAW, 'full');
const ROLES = projectRoles(W03, CONFIG.roleProjection, rolesOf(CONFIG));

test('W03 role projection: 132 existing note ids, 10/96/26, disjoint, complete for beats 0–32', () => {
  const byRole = CONFIG.roleProjection.noteIdsByRole;
  assert.deepEqual(Object.fromEntries(Object.entries(byRole).map(([k, v]) => [k, v.length])), {melody: 10, arpeggio: 96, bass: 26});
  const all = Object.values(byRole).flat();
  assert.equal(all.length, 132);
  assert.equal(new Set(all).size, 132, 'no note in two roles');
  assert.ok(all.every(id => W03.byId.has(id)));
  assert.equal(W03.events.filter(e => e.startBeat < 32).length, 132, 'every note starting in 0–32 has a role');
  assert.deepEqual(['n63', 'n64', 'n65'].map(id => ROLES.byId.get(id).layer), ['arpeggio', 'arpeggio', 'arpeggio']);
  assert.equal(ROLES.byId.get('n63').sourceLayer, '2', 'an arpeggio note played by the left hand');
  assert.equal(ROLES.byId.get('n73').layer, 'melody');
});

test('W03 projection changes only the layer: ids, pitch, velocity, beats and tempo map stay; canon untouched', () => {
  assert.equal(ROLES.kind, 'projection');
  assert.equal(ROLES.durationBeat, 32);
  assert.deepEqual(ROLES.windows, [], 'no inherited study windows of the whole sonata');
  assert.equal(ROLES.projection.clipped, 0);
  assert.equal(ROLES.events.length, 132);
  for (const e of ROLES.events) {
    const original = W03.byId.get(e.id);
    for (const key of ['midi', 'velocity', 'startBeat', 'endBeat', 'start', 'end']) assert.equal(e[key], original[key], `${e.id} ${key}`);
  }
  assert.equal(ROLES.map, W03.map);
  assert.equal(RAW.tempo.length, 1);
  assert.equal(RAW.tempo[0].bpm, 60, 'the source tempo of this fragment');
  assert.equal(W03.map.beatToSeconds(19), 19);
  const sums = readFileSync(new URL('SHA256SUMS.txt', PACKAGE), 'utf8');
  for (const path of ['content/W03/timeline.json', 'excerpts/W03/timeline.json']) {
    assert.ok(sums.includes(`${sha256(readFileSync(new URL(path, PACKAGE)))}  ${path}`), path);
  }
});

test('W03 projection refuses overlapping, missing or unknown notes', () => {
  const roles = rolesOf(CONFIG);
  const twice = structuredClone(CONFIG.roleProjection);
  twice.noteIdsByRole.bass.push('n73');
  assert.throws(() => projectRoles(W03, twice, roles), /одночасно в ролях/);
  const missing = structuredClone(CONFIG.roleProjection);
  missing.noteIdsByRole.arpeggio.pop();
  assert.throws(() => projectRoles(W03, missing, roles), /без ролі/);
  const unknown = structuredClone(CONFIG.roleProjection);
  unknown.noteIdsByRole.melody.push('n99999');
  assert.throws(() => projectRoles(W03, unknown, roles), /немає в партитурі/);
});

test('W03 config: template B, three roles, windows, the first melodic attack at beat 19', async () => {
  const study = await studyTimelineFor(CONFIG, W03, {});
  const r = resolveExploration(CONFIG, study);
  assert.equal(r.config.template, 'B');
  assert.deepEqual(r.voices.map(v => [v.key, v.layerId, v.label]), [['melody', 'melody', 'Мелодія'], ['arpeggio', 'arpeggio', 'Арпеджіо'], ['bass', 'bass', 'Опора']]);
  assert.deepEqual(Object.fromEntries(Object.entries(r.windows).map(([k, w]) => [k, [w.startBeat, w.endBeat]])),
    {intro: [0, 8], entry: [16, 24], main: [19, 32], bass: [24, 32]});
  const firstMelody = study.events.filter(e => e.layer === 'melody').sort((a, b) => a.startBeat - b.startBeat)[0];
  assert.deepEqual([firstMelody.id, firstMelody.startBeat], ['n73', 19]);
  // Step 1: real triplets, three attacks in every quarter beat.
  assert.deepEqual(r.steps[0].attackGroup, {voice: 'arpeggio', layerId: 'arpeggio', unitBeats: 1, size: 3, count: 8});
  assert.ok(r.steps[0].spans.every(g => g.noteIds.length === 3));
  // The melody's real rhythm includes a dotted figure (0.75 + 0.25).
  const rhythm = study.events.filter(e => e.layer === 'melody').map(e => e.endBeat - e.startBeat);
  assert.deepEqual(rhythm.slice(0, 3), [0.75, 0.25, 3]);
  assert.deepEqual(r.steps[1].context.keys, ['melody', 'arpeggio', 'bass']);
  assert.deepEqual([r.steps[3].context.range.startBeat, r.steps[3].context.range.endBeat], [24, 32]);
  const lanes = voiceLanes(study, {startBeat: 0, endBeat: 8, voices: r.voices, width: 800, spans: r.steps[0].spans, heights: [76, 56, 56]});
  assert.equal((lanes.svg.match(/class="lane-span is-group"/g) || []).length, 8);
  assert.equal(lanes.height, 20 + 76 + 56 + 56, 'the melody lane is larger');
});

function setup() {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: 'W03', kind: ROLES.kind, timeline: ROLES});
  const resolved = resolveExploration(CONFIG, ROLES);
  const exploration = createVoiceExploration({transport, resolved, store: null});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  return {...kit, transport, resolved, exploration, run};
}

test('W03 steps 1–2: each role sounds alone; the optional context never counts as heard', async () => {
  const {exploration, transport, run} = setup();
  await exploration.enter();
  assert.equal(transport.getState().status, 'ready', 'no autoplay');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, true, false]);
  await exploration.listen();
  run(8.2);
  assert.equal(exploration.getState().statuses.arpeggio, STEP_STATUS.completed);
  await exploration.next();
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, false, false]);
  await exploration.playContext();
  assert.equal(exploration.getState().context, true);
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, true, true]);
  run(8.2);
  assert.equal(transport.getState().status, 'ended');
  assert.notEqual(exploration.getState().statuses.melody, STEP_STATUS.completed, 'the context is not the step');
  await exploration.listen();
  assert.equal(exploration.getState().context, false);
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, false, false], 'back to the step voices');
  run(13.2);
  assert.equal(exploration.getState().statuses.melody, STEP_STATUS.completed);
});

test('W03 step 3: arpeggio and bass join the melody by gain only; no reset; loop ends at the boundary', async () => {
  const {exploration, transport, run, audio} = setup();
  await exploration.enter();
  await exploration.goTo(2);
  assert.equal(exploration.combine(), false, 'nothing to add before the music plays');
  await exploration.listen();
  run(1.5);
  const before = transport.frame().positionSeconds;
  const version = audio.version;
  exploration.combine();
  assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9);
  assert.equal(audio.version, version);
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, true, true]);
  run(2.2);
  assert.equal(exploration.getState().phase, 'discovery');
  assert.equal(transport.getState().loopRange.repeat, false);
  run(12);
  assert.equal(transport.getState().status, 'ended');
});

test('W03 free step: three independent roles, one always on, bass context on request', async () => {
  const {exploration, transport} = setup();
  await exploration.enter();
  await exploration.goTo(3);
  exploration.toggleVoice('melody');
  exploration.toggleVoice('arpeggio');
  assert.equal(exploration.toggleVoice('bass'), false);
  exploration.soloVoice('arpeggio');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, true, false]);
  await exploration.playContext();
  const loop = transport.getState().loopRange;
  assert.deepEqual([loop.startBeat, loop.endBeat, loop.repeat], [24, 32, false]);
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, false, true]);
  await exploration.setRepeat(true);
  const back = transport.getState().loopRange;
  assert.deepEqual([back.startBeat, back.endBeat, back.repeat], [19, 32, true]);
});
