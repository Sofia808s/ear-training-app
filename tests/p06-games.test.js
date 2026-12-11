// PACKAGE 06 · Games: generation, unambiguous answers, scoring, records, no course XP.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  GAME_SCHEMA, TRAIL, PULSE, MEMORY, DETECTIVE, trailRounds, scoreTrail, pulseRound, scorePulseRound, scorePulse,
  memoryDeck, sameSound, detectiveRounds, detectiveScores, detectiveExplanation, noteLabel
} from '../src/explore/games.js';
import {createExploreStore, EXPLORE_KEY} from '../src/explore/state.js';
import {melodyStaff, trailRoute, pulseLanes} from '../src/explore/game-views.js';
import {validateScore} from '../src/core/score.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };
const SEEDS = Array.from({length: 40}, (_, i) => i * 7919 + 3);
const LEVELS = ['easy', 'middle', 'hard'];

test('trail: every phrase has both directions, balanced up/down, limited repeats, level-sized steps', () => {
  for (const level of LEVELS) for (const seed of SEEDS) for (const r of trailRounds(seed, level)) {
    assert.equal(r.answer.length, TRAIL.transitions[level]);
    const up = r.answer.filter(a => a > 0).length, down = r.answer.filter(a => a < 0).length, same = r.answer.length - up - down;
    assert.ok(up >= 1 && down >= 1, 'both directions occur');
    assert.ok(Math.abs(up - down) <= 1, 'up and down are balanced');
    assert.ok(same <= (level === 'hard' ? 2 : 1));
    const [lo, hi] = TRAIL.steps[level];
    r.notes.slice(1).forEach((n, i) => { const d = Math.abs(n - r.notes[i]); assert.ok(d === 0 || (d >= lo && d <= hi)); });
  }
});

test('trail: scoring names the direction of wrong steps', () => {
  const rounds = trailRounds(5, 'middle');
  const answers = rounds.map(r => r.answer.map(a => (a > 0 ? -1 : a)));
  const s = scoreTrail(rounds, answers);
  assert.equal(s.wrong.up, rounds.reduce((n, r) => n + r.answer.filter(a => a > 0).length, 0));
  assert.equal(s.wrong.down + s.wrong.same, 0);
  assert.match(trailRoute(rounds[0], answers[0], 'x'), /stroke-dasharray/, 'wrong transitions are drawn dashed');
});

test('pulse: tempo ranges by level, count-in never scored, the alone beats follow the guided ones', () => {
  for (const level of LEVELS) for (let round = 0; round < PULSE.rounds; round++) {
    const r = pulseRound(9, level, round);
    validateScore(r.score);
    assert.ok(PULSE.tempi[level].includes(r.bpm));
    assert.equal(r.guided.length, 4);
    assert.equal(r.expected.length, 8);
    assert.ok(r.guided[0] >= PULSE.countIn * r.T - 1e-9, 'count-in beats are not targets');
    assert.ok(Math.abs(r.expected[0] - (PULSE.countIn + PULSE.guided) * r.T) < 1e-9);
    const scoredCountIn = scorePulseRound([0, r.T, 2 * r.T, 3 * r.T], r);
    assert.equal(scoredCountIn.matched + scoredCountIn.extra, 0, 'taps during the count-in change nothing');
    // Hard is silent in the alone part; easy supports the beat; middle never sounds on the beat.
    const alone = r.score.events.filter(e => e.kind !== 'click');
    if (level === 'hard') assert.equal(alone.length, 0);
    if (level === 'middle') assert.ok(alone.every(e => Math.abs((e.at / r.T) % 1 - .5) < 1e-6), 'off-beat only');
  }
});

test('pulse: one tap per beat, early/late classified, extras and misses counted, record by points', () => {
  const r = pulseRound(3, 'easy', 0), T = r.T;
  const taps = r.expected.map((t, i) => t + (i % 2 ? .12 : -.12) * T);
  const s = scorePulseRound(taps, r);
  assert.deepEqual([s.matched, s.early, s.late, s.onTime], [8, 4, 4, 0]);
  const doubled = scorePulseRound([...r.expected, ...r.expected.map(t => t + .01)], r);
  assert.equal(doubled.matched, 8, 'a second tap never takes the same beat');
  assert.equal(doubled.extra, 8);
  const missing = scorePulseRound(r.expected.slice(0, 6), r);
  assert.equal(missing.missed, 2);
  const total = scorePulse([s, doubled, missing]);
  assert.equal(total.points, total.matched - total.extra);
});

test('memory: 4/6/8 pairs, identical sound inside a pair, no two pairs share rhythm and contour', () => {
  for (const level of LEVELS) for (const seed of SEEDS) {
    const deck = memoryDeck(seed, level);
    assert.equal(deck.length, MEMORY.pairs[level] * 2);
    deck.forEach((c, i) => assert.equal(c.id, i, 'ids follow positions, nothing hidden in the order'));
    for (const a of deck) for (const b of deck) if (a.id !== b.id) assert.equal(sameSound(a, b), a.pair === b.pair, 'a pair is defined by sound');
    const shapes = new Set();
    for (const c of deck.filter((c, i, all) => all.findIndex(x => x.pair === c.pair) === i)) {
      const shape = c.notes.slice(1).map((n, i) => Math.sign(n - c.notes[i])).join() + '|' + c.rhythm.join();
      assert.ok(!shapes.has(shape));
      shapes.add(shape);
    }
  }
  const first = memoryDeck(1, 'easy').map(c => c.pair).join(), second = memoryDeck(2, 'easy').map(c => c.pair).join();
  assert.notEqual(first, second, 'positions are shuffled per game');
});

test('detective: one change, level-sized, never repeats a neighbour, same rhythm; explanation names both notes', () => {
  for (const level of LEVELS) for (const seed of SEEDS) for (const r of detectiveRounds(seed, level)) {
    assert.equal(r.a.length, DETECTIVE.length[level]);
    const diff = r.a.map((n, i) => (n !== r.b[i] ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(diff, [r.changed]);
    assert.ok(r.changed >= 1);
    const size = Math.abs(r.b[r.changed] - r.a[r.changed]), [lo, hi] = DETECTIVE.shift[level];
    assert.ok(size >= lo && size <= hi);
    assert.notEqual(r.b[r.changed], r.b[r.changed - 1]);
    if (r.changed + 1 < r.b.length) assert.notEqual(r.b[r.changed], r.b[r.changed + 1]);
    const {a, b} = detectiveScores(r);
    assert.deepEqual(a.events.map(e => [e.at, e.duration, e.velocity]), b.events.map(e => [e.at, e.duration, e.velocity]), 'rhythm and loudness are identical');
  }
  const info = detectiveExplanation({a: [60, 64, 67, 64], b: [60, 64, 69, 64], changed: 2});
  assert.deepEqual(info, {n: 3, from: 'Соль4', to: 'Ля4', up: true});
  assert.equal(noteLabel(61), 'До♯4');
  assert.match(melodyStaff([60, 64, 69, 64], {mark: 2, label: 'B'}), /is-changed/);
});

test('records: kept per level under the new rules, never from an unfinished game; legacy records stay', () => {
  const storage = memory();
  storage.setItem(EXPLORE_KEY, JSON.stringify({version: 1, favorites: [], discovered: {}, motifs: [], games: {trail: {records: {easy: {routes: 2}}, session: {seed: 3, level: 'easy', round: 1, answers: [[1]]}}}}));
  const store = createExploreStore(storage);
  const better = (a, b) => a.routes > b.routes;
  assert.deepEqual(store.recordBest('trail', `easy@${GAME_SCHEMA}`, {routes: 1}, better), {isNew: true, first: true});
  assert.deepEqual(store.recordBest('trail', `easy@${GAME_SCHEMA}`, {routes: 1}, better), {isNew: false, first: false});
  assert.deepEqual(store.recordBest('trail', `easy@${GAME_SCHEMA}`, {routes: 4}, better), {isNew: true, first: false});
  const saved = JSON.parse(storage.getItem(EXPLORE_KEY)).games.trail;
  assert.equal(saved.records.easy.routes, 2, 'the legacy record is untouched');
  assert.equal(saved.records[`easy@${GAME_SCHEMA}`].routes, 4);
  assert.equal(saved.session.schema, undefined, 'a legacy session has no schema, so the game closes it instead of resuming it');
});

test('games never touch course XP or lesson progress', () => {
  const source = readFileSync(new URL('../src/components/ExploreGames.jsx', import.meta.url), 'utf8')
    + readFileSync(new URL('../src/explore/games.js', import.meta.url), 'utf8');
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(code, /\bxp\b|addXp|saveResult|recordPracticeSession|completeLesson/i);
  const lanes = pulseLanes(pulseRound(1, 'easy', 0), [], 'Долі');
  assert.match(lanes, /Твої натискання/);
});
