// V4 blocks A–B: shared runtime contracts (tap scoring, A/B gap, playback
// status and timing log, build identity, stable redraw fallback).
import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreTaps, matchTaps, TAP_RULES} from '../src/core/tap-scoring.js';
import {assessTaps, tapScore} from '../src/pilots-v1/material.js';
import {previewOf, sequence, AB_GAP, tempoTendency} from '../src/pilots-v1/flow.js';
import {feedbackMessage} from '../src/pilots-v1/copy.js';
import {audioStatus, playbackLog, PLAYBACK_TEXT} from '../src/core/playback-status.js';
import {buildLabel, showsBuildBadge} from '../src/core/build-info.js';
import {patchHTML} from '../src/core/dom-patch.js';

const T = 0.75; // 80 BPM
const targets = [3, 3.75, 4.5, 5.25]; // after four count-in beats
const tapMessage = details => feedbackMessage('feel-pulse', {type: 'tap'}, {correct: details.good, details});

test('tap R1: four taps on the beat pass', () => {
  const r = scoreTaps(targets, targets, T);
  assert.equal(r.good, true);
  assert.equal(r.verdict, 'pass');
  assert.equal(r.matched.length, 4);
  assert.equal(tapMessage(r), 'Пульс залишився рівним.');
});

test('tap R2: a missing tap never passes and the message gives the number', () => {
  const r = scoreTaps([3, 3.75, 5.25], targets, T);
  assert.equal(r.good, false);
  assert.equal(r.missed, 1);
  assert.match(tapMessage(r), /Пропущено ударів: 1\./);
});

test('tap R3: an extra tap fails, also after the last beat', () => {
  const r = scoreTaps([...targets, 5.9], targets, T);
  assert.equal(r.good, false);
  assert.equal(r.extras, 1);
  assert.match(tapMessage(r), /Зайвих натискань: 1\./);
});

test('tap R4: all beats matched but uneven intervals fail with an evenness message', () => {
  const r = scoreTaps([3, 3.9, 4.45, 5.25], targets, T);
  assert.equal(r.missed, 0);
  assert.equal(r.extras, 0);
  assert.equal(r.good, false);
  assert.equal(r.verdict, 'uneven');
  assert.match(tapMessage(r), /нерівні/);
});

test('tap R5/R6: rushing and dragging are diagnosed from the median interval', () => {
  const rushed = scoreTaps([3, 3.6, 4.2, 4.8], targets, T);
  assert.equal(rushed.good, false);
  assert.equal(rushed.tempo, 'fast');
  assert.equal(tempoTendency(rushed), 'faster');
  const dragged = scoreTaps([3, 3.88, 4.76, 5.4], targets, T);
  assert.equal(dragged.tempo, 'slow');
  assert.equal(tempoTendency(dragged), 'slower');
});

test('tap R7: no taps gives the count-in message first', () => {
  const r = scoreTaps([], targets, T);
  assert.equal(r.verdict, 'none');
  assert.equal(tapMessage(r), 'Не було натискань. Почни після чотирьох вступних ударів.');
});

test('tap R8: early and late taps inside ±0.20 T still match; outside do not', () => {
  assert.equal(scoreTaps(targets.map(t => t + 0.19 * T), targets, T).good, true);
  assert.equal(scoreTaps(targets.map(t => t - 0.19 * T), targets, T).good, true);
  const late = scoreTaps(targets.map(t => t + 0.22 * T), targets, T);
  assert.equal(late.good, false);
  assert.equal(late.missed, 4);
});

test('tap R9: a doubled tap counts as extra, one to one matching never reuses a beat', () => {
  const r = scoreTaps([3, 3.03, 3.75, 4.5, 5.25], targets, T);
  assert.equal(r.matched.length, 4);
  assert.equal(r.extras, 1);
  assert.equal(new Set(r.matched.map(m => m.expected)).size, r.matched.length);
});

test('matching keeps the maximum number of pairs with the smallest total error', () => {
  const pairs = matchTaps([0.97, 1.02, 2.1], [1, 2], 0.2);
  assert.equal(pairs.length, 2);
  assert.deepEqual(pairs.map(p => p.tap), [1.02, 2.1]);
  assert.equal(TAP_RULES.intervalTolerance, 0.25);
});

test('the pilot wrapper uses the shared algorithm in every mode, silent included', () => {
  const silent = tapScore({bpm: 80, count: 4, silent: true});
  assert.deepEqual(silent.expected, targets);
  assert.equal(assessTaps([3, 3.75, 5.25], silent.expected, silent.T).good, false, 'a skipped silent beat no longer passes');
  assert.equal(assessTaps(targets, silent.expected, silent.T).good, true);
});

test('A/B comparisons keep at least 0.8 s of silence and switch the label at the attack', () => {
  assert.equal(AB_GAP, 0.8);
  const part = {events: [{at: 0, duration: 0.5, notes: [60], velocity: 0.6}], duration: 0.5};
  const {marks} = previewOf({preview: [{label: 'Варіант А', score: part}, {label: 'Варіант Б', score: part}], previewGap: 0.3});
  assert.ok(marks[1].start - marks[0].end >= 0.8 - 1e-9, 'a shorter authored gap is raised to 0.8 s');
  const {score} = sequence([{label: 'A', score: part}, {label: 'B', score: part}]);
  assert.equal(score.events[1].at, 0.5 + 0.8);
});

test('audio status reports preparing → playing → idle once per change', () => {
  const seen = [];
  const off = audioStatus.subscribe(state => seen.push(state));
  audioStatus.emit('preparing');
  audioStatus.emit('preparing');
  audioStatus.emit('playing');
  audioStatus.emit('idle');
  off();
  assert.deepEqual(seen, ['preparing', 'playing', 'idle']);
  assert.equal(PLAYBACK_TEXT.preparing, 'Готуємо звук…');
  assert.equal(PLAYBACK_TEXT.interrupted, 'Відтворення перервано. Послухай ще раз.');
});

test('B01 timing log: lag per event and no event shown after its token was stopped', () => {
  playbackLog.enabled = true;
  playbackLog.clear();
  playbackLog.record({kind: 'scheduled', token: 1, eventId: 0, scheduledT: 1000});
  playbackLog.record({kind: 'shown', token: 1, eventId: 0, visualT: 1012});
  playbackLog.record({kind: 'stopped', token: 1, visualT: 1100});
  playbackLog.record({kind: 'scheduled', token: 2, eventId: 0, scheduledT: 1300});
  playbackLog.record({kind: 'shown', token: 2, eventId: 0, visualT: 1305});
  assert.deepEqual(playbackLog.lag().map(x => x.ms), [12, 5]);
  assert.deepEqual(playbackLog.stale(), []);
  playbackLog.record({kind: 'shown', token: 1, eventId: 1, visualT: 1150});
  assert.equal(playbackLog.stale().length, 1, 'a frame from a cancelled playback is detected');
  playbackLog.clear();
  playbackLog.enabled = false;
});

test('build identity is shown only on the dev server or with ?build', () => {
  assert.equal(buildLabel({head: 'abc1234', dirty: true, builtAt: '2026-12-07T18:00:00.000Z'}), 'abc1234+зміни · 2026-12-07 18:00 UTC');
  assert.equal(showsBuildBadge({dev: true}), true);
  assert.equal(showsBuildBadge({search: '?build'}), true);
  assert.equal(showsBuildBadge({search: '?x=1&build=1'}), true);
  assert.equal(showsBuildBadge({search: ''}), false);
  assert.equal(showsBuildBadge({search: '?builder'}), false);
});

test('stable redraw falls back to plain assignment without a DOM', () => {
  const box = {innerHTML: ''};
  patchHTML(box, '<svg><circle/></svg>');
  assert.equal(box.innerHTML, '<svg><circle/></svg>');
});
