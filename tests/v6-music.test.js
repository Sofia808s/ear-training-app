// V6.1 Music Foundation: import, registry, release gates, tempo map and the music transport.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {createTempoMap} from '../src/music/tempo-map.js';
import {prepareTimeline, validateTimeline, polyphonyOf} from '../src/music/timeline.js';
import {registryForChannel, servedFiles, isAvailable, publicBlockers, todayISO} from '../src/music/release-gate.js';
import {createMusicRegistry, filterLibrary, isFavorite} from '../src/music/registry.js';
import {createMusicTransport, SPEEDS} from '../src/music/transport.js';
import {musicChannelPlugin, explorationModule} from '../tools/vite-music-plugin.js';
import {fakeMusicAudio} from './helpers/fake-audio.js';

const PACKAGE = new URL('../music/v6/package/', import.meta.url);
const file = path => new URL(path, PACKAGE);
const json = path => JSON.parse(readFileSync(file(path), 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const REGISTRY = JSON.parse(readFileSync(new URL('../music/v6/registry.json', import.meta.url), 'utf8'));
const work = id => REGISTRY.works.find(w => w.id === id);

// ------------------------------------------------------------------ import

test('V6 import: package files match SHA256SUMS byte for byte (WAVs kept as local QA)', () => {
  const lines = readFileSync(file('SHA256SUMS.txt'), 'utf8').trim().split('\n');
  let checked = 0;
  for (const line of lines) {
    const [hash, rawPath] = line.split(/\s+\*?/);
    const path = rawPath.replace(/^\.\//, '');
    if (path.endsWith('.wav')) continue; // music/v6-qa, gitignored; checked by tools when present
    assert.equal(sha256(readFileSync(file(path))), hash, path);
    checked++;
  }
  assert.equal(checked, 198 - 24);
});

test('V6 import: 35/35 full timelines with MIDI, 24/24 excerpts, 24/24 approved covers', () => {
  const content = readdirSync(file('content'));
  assert.equal(content.length, 35);
  for (const id of content) {
    assert.ok(existsSync(file(`content/${id}/timeline.json`)), id);
    assert.ok(existsSync(file(`content/${id}/performance.mid`)), id);
  }
  const catalog = json('catalog.json');
  assert.equal(catalog.length, 24);
  const covers = json('design/art-manifest.json').covers;
  assert.equal(covers.length, 24);
  for (const card of catalog) {
    assert.ok(existsSync(file(card.listeningTimeline)), card.id);
    const cover = covers.find(c => c.id === card.id);
    assert.equal(sha256(readFileSync(file(`design/${cover.path}`))), cover.sha256, card.id);
  }
  // Owner decision 10.12.2026: all 24 covers approved; manifest statuses fixed, images unchanged.
  assert.ok(covers.every(c => c.artStatus === 'approved'));
  assert.match(readFileSync(file('design/ART_CONTRACT.md'), 'utf8'), /усі 24 затверджено/);
  assert.ok(REGISTRY.works.filter(w => w.cover).every(w => w.cover.ownerApproved === true));
  assert.equal(REGISTRY.works.length, 35);
  assert.equal(REGISTRY.works.filter(w => w.kind === 'library').length, 24);
  assert.equal(REGISTRY.works.filter(w => w.kind === 'training').length, 11);
});

test('V6 import: local amendments change no music and match SHA256SUMS', () => {
  const amendments = json('LOCAL_AMENDMENTS.json');
  assert.equal(amendments.musicDataChanged, false);
  assert.equal(amendments.changes.length, 19);
  for (const change of amendments.changes) {
    assert.equal(sha256(readFileSync(file(change.path))), change.after, change.path);
  }
  for (const id of readdirSync(file('excerpts'))) {
    const excerpt = json(`excerpts/${id}/timeline.json`);
    if (!excerpt.sourceTimelineSHA256) continue;
    assert.equal(excerpt.sourceTimelineSHA256, sha256(readFileSync(file(`content/${id}/timeline.json`))), id);
  }
});

test('V6 import: ids are unique, windows are valid, every timeline prepares', () => {
  const workIds = new Set(REGISTRY.works.map(w => w.id));
  assert.equal(workIds.size, 35);
  for (const w of REGISTRY.works) {
    const full = json(w.full.path);
    validateTimeline(full);
    const prepared = prepareTimeline(full, 'full');
    assert.equal(prepared.byId.size, full.notes.length, `${w.id}: unique note ids`);
    for (const window of prepared.windows) {
      assert.ok(window.end > window.start, `${w.id}/${window.id}`);
      for (const noteId of window.noteIds) assert.ok(prepared.byId.has(noteId), `${w.id}/${window.id}/${noteId}`);
    }
    assert.equal(sha256(readFileSync(file(w.full.path))), w.full.sha256);
  }
});

test('V6 import: each listening excerpt is an exact prefix of its full score (no music changed)', () => {
  for (const w of REGISTRY.works.filter(x => x.excerpt)) {
    const full = new Map(json(w.full.path).notes.map(n => [n.id, n]));
    const excerpt = json(w.excerpt.path);
    validateTimeline(excerpt, {kind: 'excerpt'});
    for (const note of excerpt.notes) {
      const source = full.get(note.id);
      assert.ok(source, `${w.id}: ${note.id} exists in full score`);
      assert.equal(note.pitch, source.pitch, `${w.id}/${note.id} pitch`);
      assert.equal(note.startBeat, source.startBeat, `${w.id}/${note.id} start`);
      assert.ok(note.durationBeat <= source.durationBeat + 1e-9, `${w.id}/${note.id} duration`);
    }
    const fullTempo = json(w.full.path).tempo;
    for (const t of excerpt.tempo) assert.ok(fullTempo.some(f => f.beat === t.beat && f.bpm === t.bpm), `${w.id}: tempo prefix`);
  }
});

test('V6 import: final editorial revisions, UA10 only R8 with new lower voices', () => {
  assert.deepEqual(REGISTRY.editorialRevisions, {UA01: 'R7', UA02: 'R7', UA03: 'R11', UA04: 'R13', UA05: 'R13', UA10: 'R8'});
  for (const [id, revision] of Object.entries(REGISTRY.editorialRevisions)) {
    assert.ok(json(`content/${id}/timeline.json`).edition.startsWith(revision), id);
    assert.ok(json(`excerpts/${id}/timeline.json`).edition.startsWith(revision), id);
  }
  const ua10 = json('content/UA10/timeline.json');
  assert.equal(ua10.notes.length, 107);
  assert.equal(ua10.notes.filter(n => n.layer === '1' || n.layer === 1).length, 50);
  assert.match(ua10.rights, /No Yashchenko lower/);
});

test('V6 rights: R5 attributions are kept next to the newer V6 status', () => {
  const w05 = work('W05');
  assert.match(w05.rights.r5.digitalEditor, /Noctave/);
  assert.equal(w05.rights.r5.license, 'CC BY 4.0');
  const ua08 = work('UA08');
  assert.match(ua08.rights.status, /^HOLD/);
  assert.equal(ua08.rights.r5.status, 'documented_conditions');
  assert.ok(ua08.rights.notes.some(n => /Діє V6/.test(n)));
  for (const w of REGISTRY.works) assert.ok(w.rights.r5, `${w.id}: R5 entry kept`);
});

// ------------------------------------------------------------------ tempo map

test('tempo map: quarter beats ↔ seconds across tempo changes (UA02 88/60/88/76…)', () => {
  const map = createTempoMap(json('content/UA02/timeline.json'));
  assert.equal(map.beatToSeconds(0), 0);
  assert.ok(Math.abs(map.beatToSeconds(2) - 2 * 60 / 88) < 1e-9);
  assert.ok(Math.abs(map.beatToSeconds(4) - (2 * 60 / 88 + 2 * 60 / 60)) < 1e-9);
  for (const beat of [0, 1.5, 2, 3.25, 4, 59.5, 60, 61, 100, 151]) {
    assert.ok(Math.abs(map.secondsToBeat(map.beatToSeconds(beat)) - beat) < 1e-9, `round trip ${beat}`);
  }
  assert.equal(map.measureAt(0), 1);
  assert.equal(map.measureAt(4), 2);
});

test('tempo map: duplicate tempo at one beat — the last entry wins (W11)', () => {
  const map = createTempoMap({tempo: [{beat: 0, bpm: 60}, {beat: 0, bpm: 120}, {beat: 4, bpm: 60}]});
  assert.equal(map.bpmAt(0), 120);
  assert.equal(map.beatToSeconds(4), 2);
  assert.equal(map.beatToSeconds(5), 3);
  const w11 = createTempoMap(json('content/W11/timeline.json'));
  assert.ok(w11.beatToSeconds(32) > 0);
});

test('tempo map: measures from meter changes (UA10 3/4 → 2/4 → 3/4)', () => {
  const map = createTempoMap({tempo: [{beat: 0, bpm: 60}], meter: [{beat: 0, numerator: 3, denominator: 4}, {beat: 6, numerator: 2, denominator: 4}, {beat: 8, numerator: 3, denominator: 4}]});
  assert.equal(map.measureAt(0), 1);
  assert.equal(map.measureAt(3), 2);
  assert.equal(map.measureAt(6), 3);
  assert.equal(map.measureAt(8), 4);
  assert.equal(map.measureAt(11), 5);
});

// ------------------------------------------------------------------ release gate

// Owner's release decision 13.12.2026 (music/v6/release-decision.json): every public-domain
// work played by the app's own engine is open; UA01, UA05, UA07, UA08 stay closed; UA04 keeps
// its date (the 1956 edition used for checking enters the EU public domain on 2027-01-01).
const CLOSED = ['UA01', 'UA05', 'UA07', 'UA08'];

test('release gate: the public build opens the decided works only, with no working notes', () => {
  const pub = registryForChannel(REGISTRY, {channel: 'public', today: '2026-12-13'});
  const ids = pub.works.map(w => w.id);
  assert.equal(pub.works.length, 30);
  for (const id of [...CLOSED, 'UA04']) assert.ok(!ids.includes(id), id);
  assert.equal(pub.libraryOrder.length, 19);
  assert.deepEqual(pub.bindings, [], 'the lesson-binding QA table stays internal');
  assert.deepEqual(pub.editorialRevisions, {});
  assert.equal(servedFiles(pub).length, 30 + 19 + 19);
  assert.ok(servedFiles(pub).every(p => /timeline\.json$|\.webp$/.test(p)), 'no MIDI, WAV or docs are ever served');
  const text = JSON.stringify(pub);
  assert.doesNotMatch(text, /звір|перевір|\breview|pending|приймання|verify|releaseReady=false|не підтверджено/i);
  assert.doesNotMatch(text, /HOLD/);
  for (const w of pub.works) {
    assert.ok(w.rights.license && w.rights.credit, `${w.id}: licence and credit`);
    assert.equal(w.rights.hold, false);
    assert.ok(!('description' in w) && !('contentStatus' in w) && !('edition' in w), w.id);
    assert.ok(!/^EXT-/.test(w.title), `${w.id}: a readable title`);
  }
  const later = registryForChannel(REGISTRY, {channel: 'public', today: '2027-01-01'});
  assert.ok(later.works.some(w => w.id === 'UA04'), 'Lysenko\'s Elegy opens on 2027-01-01');
  assert.ok(!later.works.some(w => CLOSED.includes(w.id)));
  const preview = registryForChannel(REGISTRY, {channel: 'preview'});
  assert.equal(preview.works.length, 35);
  assert.equal(servedFiles(preview).length, 35 + 24 + 24);
});

test('release gate: only a person opens a work; closed works and dates hold', () => {
  for (const w of REGISTRY.works) {
    const opened = !CLOSED.includes(w.id);
    assert.equal(w.release.releaseReady, opened, w.id);
    assert.equal(w.rights.hold, opened ? false : w.rights.hold, w.id);
    if (opened) assert.match(w.release.decidedBy, /owner/);
    else assert.ok(publicBlockers(w, '2030-01-01').length > 0, w.id);
  }
  const cleared = id => ({...work(id), rights: {...work(id).rights, hold: false}, release: {...work(id).release, releaseReady: true, rightsClearedForPublicRelease: true}});
  assert.equal(isAvailable(cleared('UA04'), {channel: 'public', today: '2026-12-31'}), false);
  assert.equal(isAvailable(cleared('UA04'), {channel: 'public', today: '2027-01-01'}), true);
  assert.equal(isAvailable(work('UA05'), {channel: 'public', today: '2030-01-01'}), false);
  assert.equal(isAvailable({...cleared('W01'), rights: {hold: true}}, {channel: 'public', today: '2027-06-01'}), false);
  assert.match(todayISO(new Date('2026-12-31T23:30:00Z')), /^2027-01-01$/, 'Kyiv calendar day');
});

test('release gate: the Vite plugin emits the gated index and only open works in a public build', async () => {
  const emitted = [];
  const plugin = musicChannelPlugin();
  const config = plugin.config({}, {command: 'build', mode: 'production'});
  assert.equal(config.define.__MUSIC_CHANNEL__, '"public"');
  plugin.generateBundle.call({emitFile: asset => emitted.push(asset)});
  const expected = registryForChannel(REGISTRY, {channel: 'public'});
  assert.equal(emitted[0].fileName, 'music/v6/index.json');
  assert.equal(JSON.parse(emitted[0].source).works.length, expected.works.length);
  assert.equal(emitted.length, 1 + servedFiles(expected).length);
  for (const id of CLOSED) assert.ok(!emitted.some(a => a.fileName.includes(`/${id}`)), id);
  // Exploration configs: a closed work leaves no chunk in the public bundle.
  const table = explorationModule('public');
  for (const id of CLOSED) assert.ok(!table.includes(`${id}.json`), id);
  assert.match(table, /W12-canon-lab\.timeline\.json/);
  assert.match(explorationModule('preview'), /UA01\.json/);

  const preview = musicChannelPlugin();
  preview.config({}, {command: 'build', mode: 'preview'});
  const previewFiles = [];
  preview.generateBundle.call({emitFile: asset => previewFiles.push(asset.fileName)});
  assert.equal(previewFiles.length, 1 + 83);
  assert.ok(!previewFiles.some(name => /\.(mid|wav|pdf|md|csv)$/.test(name)));
});

test('service worker never caches /music/', () => {
  const sw = readFileSync(new URL('../public/app-sw.js', import.meta.url), 'utf8');
  assert.match(sw, /pathname\.startsWith\('\/music\/'\)\) return;/);
});

// ------------------------------------------------------------------ registry

function fakeFetcher(channel = 'preview') {
  const index = registryForChannel(REGISTRY, {channel});
  const calls = [];
  const fetcher = async url => {
    calls.push(url);
    if (url === '/music/v6/index.json') return {ok: true, json: async () => JSON.parse(JSON.stringify(index))};
    const path = url.replace('/music/v6/', '');
    if (!existsSync(file(path))) return {ok: false};
    return {ok: true, json: async () => json(path)};
  };
  return {fetcher, calls};
}

test('registry: 24 library works in catalogue order, 11 training materials, V5 aliases', async () => {
  const {fetcher} = fakeFetcher();
  const registry = createMusicRegistry({fetcher, channel: 'preview'});
  const library = await registry.library();
  assert.equal(library.length, 24);
  assert.deepEqual(library.map(w => w.id), json('catalog.json').map(c => c.id));
  assert.equal((await registry.training()).length, 11);
  assert.equal(await registry.canonicalId('shchedryk'), 'UA01');
  assert.equal(await registry.canonicalId('fur-elise'), 'W01');
  assert.equal(await registry.get('nothing'), null);
});

test('registry: timelines load lazily, once, and excerpt/full stay separate', async () => {
  const {fetcher, calls} = fakeFetcher();
  const registry = createMusicRegistry({fetcher, channel: 'preview'});
  await registry.load();
  assert.equal(calls.length, 1, 'only the index at start');
  const excerpt = await registry.timeline('UA02', 'excerpt');
  const again = await registry.timeline('UA02', 'excerpt');
  const full = await registry.timeline('UA02', 'full');
  assert.equal(excerpt, again);
  assert.equal(calls.length, 3);
  assert.equal(excerpt.kind, 'excerpt');
  assert.equal(full.kind, 'full');
  assert.ok(full.duration > excerpt.duration);
});

test('registry: a public index lists the open works; a channel mismatch is an error', async () => {
  const pub = createMusicRegistry({fetcher: fakeFetcher('public').fetcher, channel: 'public'});
  const open = registryForChannel(REGISTRY, {channel: 'public'}).libraryOrder.length;
  assert.equal((await pub.library()).length, open);
  assert.ok(open >= 19);
  const wrong = createMusicRegistry({fetcher: fakeFetcher('preview').fetcher, channel: 'public'});
  await assert.rejects(wrong.load(), /Не вдалося відкрити музичну бібліотеку/);
});

test('library: search, segments and favourites saved under V5 or V6 ids', () => {
  const library = REGISTRY.libraryOrder.map(work);
  assert.equal(filterLibrary(library, {segment: 'ua'}).length, 12);
  assert.equal(filterLibrary(library, {segment: 'world'}).length, 12);
  assert.deepEqual(filterLibrary(library, {query: 'щедрик'}).map(w => w.id), ['UA01']);
  assert.deepEqual(filterLibrary(library, {query: 'ЛИСЕНКО'}).map(w => w.id), ['UA04', 'UA05']);
  const favorites = ['shchedryk', 'W07'];
  assert.deepEqual(filterLibrary(library, {segment: 'favorites', favorites}).map(w => w.id), ['UA01', 'W07']);
  assert.equal(isFavorite(work('UA01'), favorites), true);
  assert.equal(filterLibrary(library, {query: 'zzz'}).length, 0);
});

// ------------------------------------------------------------------ lesson bindings

test('lesson bindings: 66 references, all technically valid, V5 examples kept, no status change', () => {
  assert.equal(REGISTRY.bindings.length, 66);
  assert.equal(new Set(REGISTRY.bindings.map(b => b.lesson)).size, 60);
  for (const b of REGISTRY.bindings) {
    assert.equal(b.canonicalId, 'ok', `${b.lesson} ${b.workId}`);
    assert.equal(b.noteIds, 'ok');
    assert.equal(b.decision, 'keep-v5-example');
    assert.equal(b.semanticVerified, false);
    assert.notEqual(b.lessonStatus, '');
  }
  const status = JSON.parse(readFileSync(new URL('../verification/v5/STATUS.json', import.meta.url), 'utf8'));
  assert.equal(status.lessons.filter(l => l.status === 'verified').length, 1, 'only 1.1 is verified');
});

// ------------------------------------------------------------------ transport

const synthetic = ({notes, tempo = [{beat: 0, bpm: 60}], layers = [{id: '1', label: 'Верхній голос'}, {id: '2', label: 'Нижній голос'}], durationBeat = 8, meter = [{beat: 0, numerator: 4, denominator: 4}]}) =>
  prepareTimeline({schema: 'eartraining.music.timeline.v1', id: 'T', notes, tempo, meter, layers, durationBeat, studyWindows: durationBeat >= 4 ? [{id: 'w', label: 'вікно', startBeat: 2, endBeat: 4, noteIds: [], status: 'candidate'}] : []}, 'full');

const note = (id, pitch, startBeat, durationBeat, layer = '1', velocity = 80) => ({id, pitch, startBeat, durationBeat, velocity, layer});

function setup(timeline) {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  transport.load({workId: 'T', kind: 'full', timeline});
  return {...kit, transport};
}

test('transport: loading never starts sound', () => {
  const {transport, voices, audio} = setup(synthetic({notes: [note('a', 60, 0, 1)]}));
  assert.equal(transport.getState().status, 'ready');
  assert.equal(voices.length, 0);
  assert.equal(audio.context, null, 'no AudioContext before the first play');
});

test('transport: simultaneous notes of the same pitch are separate voices and active ids', async () => {
  const {transport, voices, advance} = setup(synthetic({notes: [note('a', 64, 0, 2, '1'), note('b', 64, 0, 1, '2'), note('c', 64, 1, 1, '2')]}));
  await transport.play();
  advance(0.2);
  const atStart = voices.filter(v => v.args.midi === 64 && v.args.start < 0.1);
  assert.equal(atStart.length, 2, 'two voices for two notes of one pitch');
  assert.deepEqual(atStart.map(v => v.noteId).sort(), ['a', 'b']);
  const frame = transport.frame();
  assert.deepEqual(frame.activeNoteIds.sort(), ['a', 'b']);
  assert.deepEqual(frame.activeLayerIds.sort(), ['1', '2']);
  advance(1);
  assert.deepEqual(transport.frame().activeNoteIds.sort(), ['a', 'c'], 'b ended, c started: same pitch, other event');
});

test('transport: pause cancels scheduled events and keeps the position; resume replays held notes', async () => {
  const {transport, voices, advance, audio, pending} = setup(synthetic({notes: [note('long', 60, 0, 4), note('later', 67, 3, 1)]}));
  await transport.play();
  advance(1.5);
  transport.pause();
  const state = transport.getState();
  assert.equal(state.status, 'paused');
  assert.ok(Math.abs(state.positionSeconds - 1.5) < 0.1, `position ${state.positionSeconds}`);
  assert.equal(audio.nodes.size, 0, 'shared engine released every voice');
  assert.equal(pending(), 0, 'scheduler stopped');
  const before = voices.length;
  advance(2);
  assert.equal(voices.length, before, 'nothing scheduled while paused');
  await transport.play();
  advance(0.1);
  const resumed = voices.slice(before).find(v => v.noteId === 'long');
  assert.ok(resumed, 'held note resumes');
  assert.ok(resumed.args.offset > 1.4 && resumed.args.offset < 1.6, `offset ${resumed.args.offset}`);
  assert.ok(Math.abs(resumed.args.duration - (4 - resumed.args.offset)) < 0.1, 'remaining duration only');
});

test('transport: seek inside a held note plays its remaining duration from the right offset', async () => {
  const {transport, voices, advance} = setup(synthetic({notes: [note('held', 62, 0, 6)], durationBeat: 8}));
  await transport.seek(2.5);
  assert.equal(transport.getState().status, 'ready');
  await transport.play();
  advance(0.1);
  const v = voices.find(x => x.noteId === 'held');
  assert.ok(Math.abs(v.args.offset - 2.5) < 1e-9);
  assert.ok(Math.abs(v.args.duration - 3.5) < 1e-9);
  // Seeking while playing re-anchors and silences the old voice.
  await transport.seek(5);
  advance(0.1);
  const after = voices.filter(x => x.noteId === 'held').at(-1);
  assert.ok(Math.abs(after.args.offset - 5) < 1e-9);
  assert.ok(v.osc.stopAt !== null, 'old voice stopped');
});

test('transport: speed changes timing only, never the pitch of a voice', async () => {
  const notes = [note('a', 60, 0, 1), note('b', 62, 1, 1), note('c', 64, 2, 1)];
  const {transport, voices, advance} = setup(synthetic({notes}));
  assert.deepEqual(SPEEDS, [0.5, 0.75, 1, 1.25]);
  await transport.setSpeed(0.5);
  await transport.play();
  advance(5);
  const [a, b, c] = ['a', 'b', 'c'].map(id => voices.find(v => v.noteId === id));
  assert.ok(Math.abs((b.args.start - a.args.start) - 2) < 1e-9, 'one beat at 60 bpm lasts 2 s at speed 0.5');
  assert.ok(Math.abs((c.args.start - b.args.start) - 2) < 1e-9);
  assert.equal(a.args.midi, 60);
  assert.equal(b.args.midi, 62);
  assert.ok(Math.abs(a.args.duration - 2) < 1e-9);
  assert.throws(() => transport.setSpeed(2), /швидкість/);
});

test('transport: beats are not seconds — position follows the tempo map', async () => {
  const {transport, advance} = setup(synthetic({notes: [note('a', 60, 0, 8)], tempo: [{beat: 0, bpm: 120}, {beat: 4, bpm: 60}]}));
  await transport.play();
  advance(2.06 + 0.5);
  const frame = transport.frame();
  // 4 beats at 120 bpm = 2 s, then 0.5 s at 60 bpm = half a beat.
  assert.ok(Math.abs(frame.positionSeconds - 2.5) < 0.05, `seconds ${frame.positionSeconds}`);
  assert.ok(Math.abs(frame.positionBeat - 4.5) < 0.05, `beat ${frame.positionBeat}`);
  assert.equal(frame.currentMeasure, 2);
});

test('transport: loop wraps to the window start and cancels stale events', async () => {
  const notes = [note('a', 60, 0, 1), note('b', 62, 2, 1), note('c', 64, 3, 1), note('d', 65, 5, 1)];
  const {transport, voices, advance} = setup(synthetic({notes}));
  await transport.setLoopWindow('w');
  assert.deepEqual([transport.getState().loopRange.startBeat, transport.getState().loopRange.endBeat], [2, 4]);
  await transport.play();
  advance(5);
  const ids = voices.map(v => v.noteId);
  assert.ok(!ids.includes('a') && !ids.includes('d'), 'nothing outside the loop');
  assert.ok(ids.filter(id => id === 'b').length >= 2, 'loop repeated');
  const position = transport.frame().positionSeconds;
  assert.ok(position >= 2 && position < 4, `position in loop ${position}`);
  await transport.setLoop(null);
  advance(4);
  assert.ok(voices.some(v => v.noteId === 'd'), 'after clearing the loop the music continues');
});

test('transport: a detail window plays once and ends at its own end', async () => {
  const notes = [note('a', 60, 0, 1), note('b', 62, 2, 1), note('c', 64, 3, 1), note('d', 65, 5, 1)];
  const {transport, voices, advance} = setup(synthetic({notes}));
  await transport.setLoopWindow('w', {repeat: false});
  await transport.play();
  advance(4);
  const ids = voices.map(v => v.noteId);
  assert.deepEqual(ids, ['b', 'c']);
  const state = transport.getState();
  assert.equal(state.status, 'ended');
  assert.equal(state.positionSeconds, 4);
  await transport.play();
  advance(0.1);
  assert.ok(Math.abs(transport.frame().positionSeconds - 2) < 0.1, 'a second play starts the window again');
});

test('transport: mute and solo move layer gains only, never the position', async () => {
  const {transport, advance} = setup(synthetic({notes: [note('a', 60, 0, 8, '1'), note('b', 48, 0, 8, '2')]}));
  await transport.play();
  advance(1);
  const before = transport.frame().positionSeconds;
  transport.setMuted('2', true);
  let state = transport.getState();
  assert.equal(state.status, 'playing');
  assert.deepEqual(state.voices, {1: {muted: false, solo: false, audible: true}, 2: {muted: true, solo: false, audible: false}});
  assert.deepEqual(transport.frame().activeLayerIds, ['1']);
  transport.setSolo('2', true);
  state = transport.getState();
  assert.equal(state.voices['2'].audible, true);
  assert.equal(state.voices['1'].audible, false);
  advance(0.5);
  assert.ok(Math.abs(transport.frame().positionSeconds - before - 0.5) < 0.05, 'position kept running');
  transport.clearVoices();
  assert.equal(transport.getState().voices['1'].audible, true);
});

test('transport: another playback or a route change stops it cleanly; a new timeline replaces the old one', async () => {
  const {transport, advance, audio, voices} = setup(synthetic({notes: [note('a', 60, 0, 8)]}));
  await transport.play();
  advance(1);
  audio.stop(); // e.g. Explore navigation calls services.audio.stop()
  advance(0.1);
  assert.equal(transport.getState().status, 'paused');
  await transport.play();
  advance(0.2);
  const count = voices.length;
  transport.load({workId: 'U', kind: 'excerpt', timeline: synthetic({notes: [note('x', 70, 0, 1)]})});
  assert.equal(transport.getState().status, 'ready');
  assert.equal(transport.getState().workId, 'U');
  assert.equal(audio.nodes.size, 0);
  advance(1);
  assert.equal(voices.length, count, 'no voice of the old timeline after the change');
});

test('transport: dispose releases voices, timers and listeners', async () => {
  const {transport, advance, audio, pending} = setup(synthetic({notes: [note('a', 60, 0, 8)]}));
  let calls = 0;
  transport.subscribe(() => calls++);
  await transport.play();
  advance(0.5);
  transport.dispose();
  const seen = calls;
  advance(1);
  assert.equal(pending(), 0);
  assert.equal(audio.nodes.size, 0);
  assert.equal(calls, seen);
  assert.equal(await transport.play(), false);
});

test('transport: the end of the piece is reported once and play starts again from 0', async () => {
  const {transport, advance} = setup(synthetic({notes: [note('a', 60, 0, 1)], durationBeat: 2}));
  await transport.play();
  advance(2.5);
  assert.equal(transport.getState().status, 'ended');
  assert.equal(transport.getState().positionSeconds, 2);
  await transport.play();
  advance(0.1);
  assert.ok(transport.frame().positionSeconds < 0.2);
});

test('transport: all 35 full scores and 24 excerpts load, play, seek and clean up', async () => {
  const kit = fakeMusicAudio();
  const transport = createMusicTransport(kit.audio, {timers: kit.timers, now: kit.now});
  const parts = REGISTRY.works.flatMap(w => [[w.id, 'full', w.full.path], ...(w.excerpt ? [[w.id, 'excerpt', w.excerpt.path]] : [])]);
  assert.equal(parts.length, 59);
  for (const [id, kind, path] of parts) {
    const timeline = prepareTimeline(json(path), kind);
    transport.load({workId: id, kind, timeline});
    const before = kit.voices.length;
    await transport.play();
    kit.advance(1);
    await transport.seek(timeline.duration / 2);
    kit.advance(0.5);
    assert.ok(kit.voices.length > before, `${id}/${kind}: sound scheduled`);
    const state = transport.getState();
    assert.equal(state.status, 'playing', `${id}/${kind}`);
    assert.ok(state.positionSeconds > 0 && state.positionSeconds <= timeline.duration);
    transport.pause();
    assert.equal(kit.audio.nodes.size, 0, `${id}/${kind}: clean`);
    assert.ok(polyphonyOf(timeline.events) >= 1);
  }
  transport.dispose();
  assert.equal(kit.pending(), 0);
});
