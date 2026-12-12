import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pieceOfDay, daySeed, boxPool} from '../src/festival/box-day.js';
import {OWN_IDS} from '../src/festival/material.js';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const DAYS = 28; // 11 December – 7 January

test('v14 box: the piece changes with the date; two days in a row never repeat it', () => {
  const pool = boxPool({});
  assert.ok(pool.length >= 7, `the public build has ${pool.length} pieces`);
  assert.ok(pool.every(id => OWN_IDS.includes(id)));
  const titles = [];
  for (let day = 0; day < DAYS; day++) titles.push(pieceOfDay(day, {}).id);
  for (let day = 1; day < DAYS; day++) assert.notEqual(titles[day], titles[day - 1], `day ${day}`);
  assert.equal(new Set(titles.slice(0, 7)).size, 7, 'a whole week without a repeat');
});

test('v14 box: the tasks of the day follow the date, and stay the same within one visit', () => {
  const seeds = Array.from({length: DAYS}, (_, day) => daySeed(day, 5));
  assert.equal(new Set(seeds).size, DAYS);
  assert.equal(daySeed(3, 5), daySeed(3, 5));
  assert.notEqual(daySeed(3, 5), daySeed(3, 6));
});

test('v14 box: acts run in order, the spark only after Act III', () => {
  const box = read('src/festival/ui/DailyBox.jsx');
  assert.match(box, /Далі до Акту II · Складання святкового полотна/);
  assert.match(box, /Далі до Акту III · Фінальний акорд побажання/);
  assert.match(box, /const target = act \+ 1;/);
  assert.doesNotMatch(box, /nextOpen/);
  assert.match(box, /act >= ACTS\.length && <div className="f10-finale"/);
  assert.match(box, /До застосунку/);
});

test('v14 about: the sheet is titled «Про застосунок, права та ліцензії» and has the branded cards', () => {
  assert.match(read('src/components/Profile.jsx'), /Про застосунок, права та ліцензії/);
  const about = read('src/components/ProfileExtras.jsx');
  for (const cls of ['about14-hero', 'about14-grid', 'about14-support', 'about14-sources']) assert.match(about, new RegExp(cls));
  assert.match(read('src/i18n/en-ui.js'), /'Про застосунок, права та ліцензії': 'About the app, rights and licences'/);
  assert.match(read('tools/build-dark-theme.mjs'), /about-sheet/);
});
