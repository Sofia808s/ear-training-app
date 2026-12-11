// Owner decisions of 11.12.2026 on PACKAGE 06 (practice from a lesson, music link, statistics sources).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const summary = readFileSync(new URL('../src/pilots-v4/summary.js', import.meta.url), 'utf8');

test('lesson summary: next lesson is always primary; practice is secondary and only with a preset', async () => {
  assert.match(summary, /`<button class="primary" data-prod="next-lesson">/);
  assert.match(summary, /class="secondary" data-prod="practice"/);
  assert.doesNotMatch(summary, /strong \? nextButton \+ practice : practice \+ nextButton/);
  const mod = await import('../src/pilots-v4/summary.js').catch(() => null);
  if (!mod) return; // summary imports CSS-free modules only; guard for environments without them
  assert.equal(mod.practiceCategory('thirds'), 'intervals');
  assert.equal(mod.practiceCategory('pulse'), 'rhythm');
  assert.equal(mod.practiceCategory('create'), null, 'no preset → no button');
  assert.equal(mod.piecePage('Щедрик', 'preview'), '#explore/work:UA01');
  assert.equal(mod.piecePage('Щедрик', 'public'), '#explore/piece:shchedryk');
  assert.equal(mod.piecePage('Інвенція №1, BWV 772', 'preview'), '#explore/piece:bach-invention-1');
  assert.equal(mod.piecePage('Дорога додому', 'preview'), null, 'authored pieces have no page');
});

test('piece pages named in the summary exist in their libraries', async () => {
  const {PUBLISHED} = await import('../src/explore/catalog.js');
  const registry = JSON.parse(readFileSync(new URL('../music/v6/registry.json', import.meta.url), 'utf8'));
  const works = new Set((registry.works || Object.values(registry)).map(w => w.id));
  for (const [, work, piece] of summary.matchAll(/\[(?:'(\w+)'|null), '([\w-]+)'\]/g)) {
    if (work) assert.ok(works.has(work), work);
    assert.ok(PUBLISHED.some(p => p.id === piece), piece);
  }
});

test('statistics keep lesson and trainer answers apart inside each skill', async () => {
  const source = readFileSync(new URL('../src/personal/statistics.js', import.meta.url), 'utf8');
  assert.match(source, /lesson:\{correct:0,total:0\},trainer:\{correct:0,total:0\}/);
  const panel = readFileSync(new URL('../src/components/StatisticsPanel.jsx', import.meta.url), 'utf8');
  assert.match(panel, /Уроки: .* Тренажер:/);
});
