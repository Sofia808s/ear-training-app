import test from 'node:test';
import assert from 'node:assert/strict';
import {PIECES, PUBLISHED, UNPUBLISHED, COLLECTIONS, searchPieces, excerptOf, pieceById} from '../src/explore/catalog.js';
import {trailRounds, scoreTrail, pulseRound, scorePulse, memoryDeck, detectiveRounds, detectiveScore, melodyScore, motifScore} from '../src/explore/games.js';
import {transposeDiatonic, mirrorDiatonic, mirrorChromatic, retrograde, scaleRhythm, TRANSFORMS, QUESTIONS} from '../src/explore/transform.js';
import {createExploreStore, EXPLORE_KEY} from '../src/explore/state.js';
import {validateScore} from '../src/core/score.js';
import {toScore} from '../src/lesson-art/repertoire.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), map: m}; };

test('music catalogue: 24 canonical pieces (published only with verified excerpts), 4 collections, no Russian repertoire', () => {
  assert.equal(PIECES.length, 24);
  assert.equal(new Set(PIECES.map(p => p.id)).size, 24);
  assert.equal(PUBLISHED.length, 12, 'only pieces with verified notation are public');
  assert.ok(PUBLISHED.every(p => p.excerpt) && UNPUBLISHED.every(p => !p.excerpt));
  assert.deepEqual(COLLECTIONS.map(c => c.id), ['ukraine', 'classics', 'motion', 'world']);
  for (const p of PIECES) {
    assert.ok(p.collections.length >= 1 && p.collections.every(c => COLLECTIONS.some(x => x.id === c)), p.id);
    assert.ok(!/Чайковськ|Рахманін|Глінк|Мусоргськ|Прокоф|Шостакович|Стравінськ|Римськ|Бородін/.test(p.author), p.id);
  }
  assert.ok(PIECES.filter(p => p.collections.includes('ukraine')).length >= 8, 'Ukrainian culture is the largest collection');
});

test('search finds by title and author, filters by collection and favorites', () => {
  assert.deepEqual(searchPieces('бетховен').map(p => p.id).sort(), ['fur-elise', 'ode-to-joy']);
  assert.ok(searchPieces('щедрик').some(p => p.id === 'shchedryk'));
  assert.ok(searchPieces('', {collection: 'world'}).every(p => p.collections.includes('world')));
  assert.deepEqual(searchPieces('', {collection: 'favorites', favorites: ['frere-jacques']}).map(p => p.id), ['frere-jacques']);
  assert.deepEqual(searchPieces('', {collection: 'favorites', favorites: ['saints']}), [], 'an unpublished favourite is not listed');
});

test('pieces with excerpts produce valid audio scores from the same staves that are engraved', () => {
  const withData = PIECES.filter(p => p.excerpt);
  assert.deepEqual(withData.map(p => p.id).sort(), ['bach-invention-1', 'bach-prelude', 'chopin-prelude-20', 'frere-jacques', 'fur-elise', 'joplin-entertainer', 'mozart-k265', 'ode-to-joy', 'oi-khodyt-son', 'pachelbel-canon', 'satie-gymnopedie-1', 'shchedryk']);
  for (const p of withData) {
    const ex = excerptOf(p), {score} = toScore(ex.staves, ex.bpm);
    validateScore(score);
    assert.ok(ex.meter && Object.values(ex.staves).every(list => list.length), p.id);
  }
  assert.deepEqual(Object.keys(excerptOf('fur-elise').staves), ['treble', 'bass'], 'Für Elise has two real layers');
  assert.equal(excerptOf('grieg-morning'), null, 'no invented data for pieces still in preparation');
  assert.ok(pieceById('oi-khodyt-son').warning, 'the unverified lullaby carries its warning');
});

test('sound trail: 5 rounds, steps of 0–5 semitones inside MIDI 55–79, answers match the melody, same seed → same game', () => {
  for (const level of ['easy', 'middle', 'hard']) {
    const rounds = trailRounds(42, level);
    assert.equal(rounds.length, 5);
    for (const r of rounds) {
      assert.equal(r.notes.length, {easy: 4, middle: 5, hard: 6}[level]);
      r.notes.forEach((n, i) => { assert.ok(n >= 55 && n <= 79); if (i) assert.ok(Math.abs(n - r.notes[i - 1]) <= 5); });
      assert.deepEqual(r.answer, r.notes.slice(1).map((n, i) => Math.sign(n - r.notes[i])));
    }
  }
  assert.deepEqual(trailRounds(9, 'easy'), trailRounds(9, 'easy'));
  assert.notDeepEqual(trailRounds(9, 'easy'), trailRounds(10, 'easy'));
  const rounds = trailRounds(3, 'easy');
  const perfect = scoreTrail(rounds, rounds.map(r => r.answer));
  assert.equal(perfect.routes, 5);
  assert.equal(perfect.transitions, perfect.total);
  const oneOff = scoreTrail(rounds, rounds.map((r, i) => i ? r.answer : r.answer.map((a, k) => k ? a : (a === 1 ? -1 : 1))));
  assert.equal(oneOff.routes, 4);
  assert.equal(oneOff.transitions, perfect.total - 1);
});

test('keep the pulse: 4 count-in + 4 clicks, then 8 silent beats; ±0.20 T window, extra taps counted', () => {
  const round = pulseRound(5, 'easy');
  validateScore(round.score);
  assert.ok([72, 80, 88].includes(round.bpm));
  const clicks = round.score.events.filter(e => e.kind === 'click');
  assert.equal(clicks.length, 8);
  assert.equal(round.expected.length, 8);
  assert.ok(round.score.events.filter(e => e.kind !== 'click').every(e => e.at >= 8 * round.T - 1e-9), 'accompaniment only in the silent part');
  const exact = scorePulse(round.expected, round.expected, round.T);
  assert.deepEqual([exact.hits, exact.extra, exact.meanErrorMs], [8, 0, 0]);
  const late = scorePulse(round.expected.map(t => t + .25 * round.T), round.expected, round.T);
  assert.equal(late.hits, 0, 'a quarter-beat late is outside the window');
  const withExtra = scorePulse([...round.expected, round.expected[2] + round.T / 2], round.expected, round.T);
  assert.equal(withExtra.extra, 1);
  assert.equal(pulseRound(5, 'hard').bpm >= 96, true);
});

test('sound memory: pairs are identical in pitch and rhythm, motifs differ between pairs', () => {
  for (const [level, size] of [['easy', 6], ['middle', 8], ['hard', 12]]) {
    const deck = memoryDeck(77, level);
    assert.equal(deck.length, size);
    const byPair = Object.groupBy ? Object.groupBy(deck, c => c.pair) : deck.reduce((o, c) => ((o[c.pair] ||= []).push(c), o), {});
    const keys = Object.values(byPair).map(([a, b]) => { assert.deepEqual([a.notes, a.rhythm], [b.notes, b.rhythm]); return a.notes.join() + a.rhythm.join(); });
    assert.equal(new Set(keys).size, size / 2);
    deck.forEach(c => { assert.ok(c.notes.length >= 3 && c.notes.length <= 4); validateScore(motifScore(c)); });
  }
});

test('music detective: exactly one changed note (never the anchor), by 1–3 semitones', () => {
  for (const level of ['easy', 'middle', 'hard']) for (const r of detectiveRounds(11, level)) {
    const diff = r.a.map((n, i) => n !== r.b[i] ? i : -1).filter(i => i >= 0);
    assert.deepEqual(diff, [r.changed]);
    assert.ok(r.changed >= 1);
    assert.ok(Math.abs(r.b[r.changed] - r.a[r.changed]) >= 1 && Math.abs(r.b[r.changed] - r.a[r.changed]) <= 3);
    validateScore(detectiveScore(r).score);
  }
  validateScore(melodyScore([60, 62, 64]));
});

test('transformations: diatonic transposition and mirror stay in C major; chromatic mirror differs', () => {
  const motif = [60, 62, 64, 67];
  assert.deepEqual(transposeDiatonic(motif, 1), [62, 64, 65, 69]);
  assert.deepEqual(transposeDiatonic([71], 1), [72]);
  assert.deepEqual(mirrorDiatonic(motif), [60, 59, 57, 53]);
  assert.deepEqual(mirrorChromatic(motif), [60, 58, 56, 53]);
  assert.deepEqual(retrograde(motif), [67, 64, 62, 60]);
  assert.deepEqual(scaleRhythm([1, .5], 2), [2, 1]);
  for (const t of TRANSFORMS) { const out = t.apply({notes: motif, rhythm: [1, 1, .5, .5]}); assert.equal(out.notes.length, 4); assert.ok(t.explain.length > 20); }
  assert.ok(QUESTIONS.every(q => q.notes.length === q.rhythm.length));
});

test('explore store keeps its own key, survives corrupt data and never touches course progress', () => {
  const storage = memory();
  storage.setItem('ear-training-app-v1', '{"lessons":{"x":1}}');
  storage.setItem(EXPLORE_KEY, '{broken');
  const store = createExploreStore(storage);
  assert.deepEqual(store.read().favorites, []);
  store.toggleFavorite('shchedryk');
  store.discover('shchedryk', 'listen');
  store.discover('shchedryk', 'listen');
  store.record('trail', 'easy', {routes: 3}, (a, b) => a.routes > b.routes);
  store.record('trail', 'easy', {routes: 2}, (a, b) => a.routes > b.routes);
  store.saveSession('trail', {seed: 4, answers: [[1]]});
  const saved = JSON.parse(storage.getItem(EXPLORE_KEY));
  assert.deepEqual(saved.favorites, ['shchedryk']);
  assert.deepEqual(saved.discovered.shchedryk, ['listen']);
  assert.equal(saved.games.trail.records.easy.routes, 3, 'the better record is kept');
  assert.equal(saved.games.trail.session.seed, 4);
  assert.equal(storage.getItem('ear-training-app-v1'), '{"lessons":{"x":1}}');
  assert.equal(createExploreStore(storage).read().games.trail.session.answers[0][0], 1, 'resume reads the same session');
});

test('new excerpts are exact: Ode theme, Frère Jacques canon, Pachelbel ground and first violin', async () => {
  const {REPERTOIRE} = await import('../src/lesson-art/repertoire.js');
  const midi = list => list.map(e => e.notes[0]);
  assert.deepEqual(midi(REPERTOIRE.odeToJoy.staves.treble).slice(0, 13), [66, 66, 67, 69, 69, 67, 66, 64, 62, 62, 64, 66, 66]);
  assert.equal(REPERTOIRE.odeToJoy.staves.treble.at(-1).notes[0], 62, 'theme ends on the tonic D');
  const fj = REPERTOIRE.frereJacques.staves;
  assert.deepEqual(midi(fj.canon), midi(fj.treble).slice(0, fj.canon.length), 'second voice repeats the first exactly');
  assert.equal(fj.canon[0].at, 8, 'second voice enters at bar 3');
  const pc = REPERTOIRE.pachelbelCanon.staves;
  assert.deepEqual(midi(pc.bass), [50, 45, 47, 42, 43, 38, 43, 45].flatMap(n => [n]).concat([50, 45, 47, 42, 43, 38, 43, 45], [50, 45, 47, 42, 43, 38, 43, 45]));
  assert.deepEqual(midi(pc.treble), [78, 76, 74, 73, 71, 69, 71, 73]);
  assert.equal(pc.treble[0].at, 8, 'first violin enters at bar 3');
});

test('every listening question has a valid answer and a reason; about notes exist only for real pieces', async () => {
  const {QUESTIONS, ABOUT} = await import('../src/explore/catalog.js');
  for (const [id, list] of Object.entries(QUESTIONS)) {
    assert.ok(PIECES.find(p => p.id === id && p.excerpt), id + ' must have an excerpt to listen to');
    for (const item of list) {
      assert.ok(item.options.length >= 2 && item.answer >= 0 && item.answer < item.options.length, id);
      assert.ok(item.why.length > 20, id);
    }
    assert.ok(new Set(list.map(i => i.answer)).size > 1 || list.length === 1 || id === 'bach-prelude', id + ': answers not always in the same position');
  }
  for (const id of Object.keys(ABOUT)) assert.ok(PIECES.find(p => p.id === id), id);
});

test('microscope wraps long excerpts into four-bar systems and keeps every note index', async () => {
  const {microscopeSvg} = await import('../src/explore/score-view.js');
  for (const id of ['ode-to-joy', 'frere-jacques', 'pachelbel-canon']) {
    const ex = excerptOf(id), {svg} = microscopeSvg(ex);
    for (const [name, list] of Object.entries(ex.staves)) {
      const block = svg.split(`data-staff="${name}"`).slice(1).join('');
      list.forEach((e, i) => assert.ok(block.includes(`data-event="${i}"`), `${id} ${name} note ${i}`));
      const barLength = ex.meter[0] * 4 / ex.meter[1];
      for (const e of list) assert.ok(Math.floor(e.at / (4 * barLength) + 1e-9) === Math.floor((e.at + e.duration - 1e-6) / (4 * barLength)), `${id}: note crosses a system break`);
    }
    assert.doesNotMatch(svg, /NaN|undefined/);
  }
});
