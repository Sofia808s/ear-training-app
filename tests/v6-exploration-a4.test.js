// Package 02.A.4 — W12 «Frère Jacques»: an educational canon built from the canonical one-voice
// melody (derived timeline), never a new work, never in the public channel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepareTimeline} from '../src/music/timeline.js';
import {createMusicTransport} from '../src/music/transport.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../src/music/exploration.js';
import {deriveTimeline, studyTimelineFor} from '../src/music/study-timeline.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const ROOT = new URL('../', import.meta.url);
const PACKAGE = new URL('music/v6/package/', ROOT);
const read = (base, path) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const CONFIG = read(ROOT, 'src/music/explorations/W12.json');
const RAW = read(ROOT, 'src/music/explorations/derived/W12-canon-lab.timeline.json');
const CANONICAL_BYTES = readFileSync(new URL('content/W12/timeline.json', PACKAGE));
const W12 = prepareTimeline(JSON.parse(CANONICAL_BYTES), 'full');
const LAB = deriveTimeline(RAW, W12, CONFIG.derivedTimeline);

test('W12 canonical timeline is unchanged and has one melodic voice of 32 notes', () => {
  const sums = readFileSync(new URL('SHA256SUMS.txt', PACKAGE), 'utf8');
  for (const path of ['content/W12/timeline.json', 'excerpts/W12/timeline.json']) {
    assert.ok(sums.includes(`${sha256(readFileSync(new URL(path, PACKAGE)))}  ${path}`), path);
  }
  assert.equal(W12.layers.length, 1);
  assert.equal(W12.events.length, 32);
});

test('W12 canon lab: 96 notes, 32 per voice, copies of the melody shifted by 0/8/16 beats', () => {
  assert.equal(LAB.kind, 'derived');
  assert.equal(LAB.id, 'W12', 'the parent work; no new canonical work');
  assert.equal(LAB.derivedId, 'W12-canon-lab');
  assert.equal(LAB.events.length, 96);
  for (const [index, layer] of ['1', '2', '3'].entries()) {
    const notes = LAB.events.filter(e => e.layer === layer).sort((a, b) => a.startBeat - b.startBeat);
    assert.equal(notes.length, 32);
    notes.forEach((note, k) => {
      const original = W12.events[k];
      assert.equal(note.midi, original.midi);
      assert.equal(note.startBeat, original.startBeat + index * 8);
      assert.equal(note.endBeat - note.startBeat, original.endBeat - original.startBeat);
    });
  }
  assert.equal(RAW.releaseReady, false, 'the educational score is not released by itself');
  assert.equal(sha256(readFileSync(new URL('src/music/explorations/derived/W12-canon-lab.timeline.json', ROOT))),
    '3004a95ec09470d0f1ec9552a6d6e5da0e0379dbc1983910f4a446006288515f', 'the file is byte-identical to the delivered one');
});

test('W12 canon lab is refused when a copy differs from the melody', () => {
  const broken = structuredClone(RAW);
  broken.notes.find(n => n.layer === '3').pitch += 1;
  assert.throws(() => deriveTimeline(broken, W12, CONFIG.derivedTimeline), /не збігається/);
  const shifted = structuredClone(RAW);
  assert.throws(() => deriveTimeline(shifted, W12, {...CONFIG.derivedTimeline, offsetBeats: [0, 8, 12]}), /не збігається/);
});

test('W12 derived score follows the release gate of its parent', async () => {
  const loadDerived = async () => RAW;
  await assert.rejects(studyTimelineFor(CONFIG, W12, {loadDerived, isAllowed: async () => false}), /недоступна/);
  const study = await studyTimelineFor(CONFIG, W12, {loadDerived, isAllowed: async id => id === 'W12'});
  assert.equal(study.events.length, 96);
  // Only the preview loader knows derived files; the public bundle has no loader at all.
  const index = readFileSync(new URL('src/music/explorations/index.js', ROOT), 'utf8');
  assert.match(index, /const DERIVED = PREVIEW \? import\.meta\.glob\('\.\/derived\/\*\.timeline\.json'/);
  assert.ok(!readdirSync(new URL('music/v6/package/content/', ROOT)).includes('W12-canon-lab'), 'no new library work');
});

test('W12 config: four steps on the derived score, entries 0/8/16, phrases verified', () => {
  const r = resolveExploration(CONFIG, LAB);
  assert.deepEqual(r.steps.map(s => [s.id, s.window, s.playbackMode, s.audibleKeys.join('+')]), [
    ['melody', 'melody', 'once', 'first'], ['entries', 'entries', 'once', 'first+second+third'],
    ['combine', 'overlap', 'loop', 'first'], ['free', 'whole', 'loop', 'first+second+third']
  ]);
  assert.deepEqual(r.steps[1].entries.map(e => e.beat), [0, 8, 16]);
  assert.deepEqual(r.comparisons[0].voices, ['first', 'second', 'third']);
  assert.equal(r.comparisons[0].notes, 32);
  assert.equal(r.comparisons.length, 5, 'and every phrase repeats once');
  assert.match(CONFIG.sceneNote, /Навчальна побудова канону/);
});

test('W12 steps: three independent voices; the canon joins by gain only', async () => {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: 'W12', kind: LAB.kind, timeline: LAB});
  const resolved = resolveExploration(CONFIG, LAB);
  const exploration = createVoiceExploration({transport, resolved, store: null});
  const run = seconds => {
    const end = kit.audio.context.currentTime + seconds;
    while (kit.audio.context.currentTime < end - 1e-9) { kit.advance(0.04); exploration.tick(); }
  };
  await exploration.enter();
  assert.equal(transport.getState().status, 'ready');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [true, false, false]);
  await exploration.listen();
  run(20.2);
  assert.equal(exploration.getState().statuses.melody, STEP_STATUS.completed);
  await exploration.goTo(2);
  await exploration.listen();
  run(1);
  const before = transport.frame().positionSeconds;
  const version = kit.audio.version;
  exploration.combine();
  assert.ok(Math.abs(transport.frame().positionSeconds - before) < 1e-9);
  assert.equal(kit.audio.version, version);
  run(2.2);
  assert.equal(exploration.getState().phase, 'discovery');
  assert.deepEqual([...transport.frame().activeLayerIds].sort(), ['1', '2', '3'], 'different parts of one tune at once');
  await exploration.goTo(3);
  exploration.soloVoice('third');
  assert.deepEqual(exploration.getState().voices.map(v => v.audible), [false, false, true]);
  assert.equal(exploration.toggleVoice('third'), false);
});
