// PACKAGE 06 · Trainer: quick start of 10, presets, recommendation from real data, confusions, report.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PRESETS, COUNTS, QUICK_COUNT, MIN_ANSWERS, recommendation, quickIntent, parseQuickIntent, practiceConfusions, nextTraining} from '../src/practice/trainer.js';
import {DEFAULT_PRACTICE, difficultyPreset, validPracticeSettings, createPracticeDefinition, practiceConfigs} from '../src/practice/settings.js';
import {buildLesson} from '../src/learning/session.js';
import {t} from '../src/i18n/index.js';

test('quick start: 10 tasks; presets are real practice categories; intents round-trip with the level', () => {
  assert.equal(QUICK_COUNT, 10);
  assert.deepEqual([...COUNTS], [5, 10, 20]);
  assert.deepEqual(PRESETS.map(p => p.id), ['pitch', 'intervals', 'scales', 'chords', 'rhythm', 'memory']);
  for (const p of PRESETS) for (const d of ['beginner', 'intermediate', 'advanced']) {
    const intent = quickIntent(p.id, d);
    assert.deepEqual(parseQuickIntent(intent), {category: p.id, difficulty: d});
    const settings = {...difficultyPreset({...DEFAULT_PRACTICE, category: p.id}, d), count: QUICK_COUNT};
    assert.ok(validPracticeSettings(settings), `${intent} gives valid settings`);
    const definition = createPracticeDefinition(settings);
    assert.equal(definition.spec.checks, 10);
  }
  assert.deepEqual(parseQuickIntent('quick'), {category: 'mixed', difficulty: 'beginner'});
  assert.equal(parseQuickIntent('quick-unknown'), null);
});

test('levels change the generators: harder levels widen the material, never a fake option', () => {
  const easy = practiceConfigs(difficultyPreset(DEFAULT_PRACTICE, 'beginner'));
  const hard = practiceConfigs(difficultyPreset(DEFAULT_PRACTICE, 'advanced'));
  const pick = (list, c) => list.find(x => x.category === c);
  assert.ok(pick(hard, 'intervals').pool.length > pick(easy, 'intervals').pool.length);
  assert.ok(pick(hard, 'memory').length > pick(easy, 'memory').length);
  assert.ok(pick(hard, 'pitch').steps.every(s => s <= 2) && pick(easy, 'pitch').steps.every(s => s >= 5), 'small pitch steps only on the hard level');
  assert.ok(pick(hard, 'rhythm').bpm > pick(easy, 'rhythm').bpm);
});

test('a 10-task session is balanced: answers are spread, no trivial run of the same answer', () => {
  for (const category of ['intervals', 'chords', 'scales', 'pitch']) {
    const settings = {...difficultyPreset({...DEFAULT_PRACTICE, category}, 'intermediate'), count: 10};
    const tasks = buildLesson(createPracticeDefinition(settings), 12345).filter(x => x.independent);
    assert.equal(tasks.length, 10, category);
    const answers = tasks.map(x => x.answer);
    const counts = Object.values(answers.reduce((o, a) => ({...o, [a]: (o[a] || 0) + 1}), {}));
    assert.ok(new Set(answers).size >= 2, `${category}: more than one right answer`);
    assert.ok(Math.max(...counts) <= 6, `${category}: no answer dominates`);
    let run = 1, longest = 1;
    for (let i = 1; i < answers.length; i++) { run = answers[i] === answers[i - 1] ? run + 1 : 1; longest = Math.max(longest, run); }
    assert.ok(longest <= 3, `${category}: no long run of the same answer`);
  }
});

test('recommendation comes only from real answers: nothing below 3, weak only with 6+ and under 80 %', () => {
  assert.deepEqual(recommendation({}), {kind: 'general'});
  assert.deepEqual(recommendation({intervals: {id: 'intervals', label: 'Інтервали', correct: 0, total: MIN_ANSWERS - 1}}), {kind: 'general'});
  const one = recommendation({intervals: {id: 'intervals', label: 'Інтервали', correct: 1, total: 4}});
  assert.equal(one.kind, 'preliminary', 'four answers with errors are not yet a diagnosis');
  const weak = recommendation({
    intervals: {id: 'intervals', label: 'Інтервали', correct: 4, total: 10},
    harmony: {id: 'harmony', label: 'Гармонія', correct: 9, total: 10}
  });
  assert.equal(weak.kind, 'weak');
  assert.equal(weak.category, 'intervals');
  assert.equal(weak.percent, 40);
});

test('confusions: right vs first chosen option, independent tasks only, assisted answers excluded', () => {
  const task = (answer, independent = true) => ({independent, answer, options: [{id: 'm3', label: 'Мала терція'}, {id: 'M3', label: 'Велика терція'}]});
  const tasks = [task('M3'), task('M3'), task('m3'), task('M3', false), {independent: true, answer: 'x'}];
  const records = [
    {first: false, answers: [{value: 'm3'}]},
    {first: false, answers: [{value: 'm3'}, {value: 'M3'}]},
    {first: true, answers: [{value: 'm3'}]},
    {first: false, answers: [{value: 'm3'}]},
    {first: false, answers: [{value: 'y'}]}
  ];
  assert.deepEqual(practiceConfusions(tasks, records), [{right: 'Велика терція', chosen: 'Мала терція', count: 2}]);
});

test('next training follows the measured result', () => {
  const settings = {...DEFAULT_PRACTICE, category: 'intervals', difficulty: 'beginner'};
  assert.equal(nextTraining(settings, {total: 10, correct: 10, breakdown: [], confusions: []}).key, 'harder');
  assert.equal(nextTraining(settings, {total: 10, correct: 10}).intent, 'quick-intervals-intermediate');
  assert.equal(nextTraining({...settings, difficulty: 'advanced'}, {total: 10, correct: 10}).key, 'keep');
  assert.equal(nextTraining(settings, {total: 10, correct: 5, confusions: [{right: 'a', chosen: 'b', count: 3}]}).key, 'confusion');
  assert.equal(nextTraining(settings, {total: 10, correct: 5, confusions: []}).key, 'repeat');
  const mixed = nextTraining({...DEFAULT_PRACTICE, category: 'mixed'}, {total: 10, correct: 6, breakdown: [{label: 'Акорди · Мажор', total: 3, correct: 1}, {label: 'Інтервали · Кварта', total: 3, correct: 3}]});
  assert.equal(mixed.intent, 'quick-chords', 'a mixed session points at its weakest measured category');
  for (const key of ['confusion', 'harder', 'keep', 'repeat']) assert.doesNotMatch(t(`trainer.summary.next.${key}`, {right: 'a', chosen: 'b'}), /\{/);
});

test('trainer sessions are stored apart from lessons and the report adds confusions without touching lesson results', () => {
  const source = readFileSync(new URL('../src/learning/controller.js', import.meta.url), 'utf8');
  assert.match(source, /confusions:practiceConfusions\(tasks,state\.records\)/);
  assert.match(source, /if\(lesson\.mode==='practice'\)\{summaryResult=.*recordPracticeSession/);
  const screen = readFileSync(new URL('../src/components/TrainerSpace.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(screen, /saveResult|addXp|completeLesson/);
});
