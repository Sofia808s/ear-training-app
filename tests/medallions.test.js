import test from 'node:test';
import assert from 'node:assert/strict';
import * as catalog from '../src/core/catalog.js';
import {objectFamily} from '../src/stage03/themes.js';
import {lessonMedallion} from '../src/design/medallions.js';

const colors = {main: '#8950DB', accent: '#C9973A'};

test('every lesson gets a medallion with real notation and no leaked values', () => {
  for (const lesson of catalog.lessons) {
    const svg = lessonMedallion(objectFamily(lesson), 'lesson-' + lesson.id, colors);
    assert.match(svg, /class="head/, lesson.id);
    assert.ok(!/NaN|undefined|\$\{/.test(svg), lesson.id);
    assert.ok(svg.includes(`lesson-${lesson.id}-arrow`), 'gradient and marker ids are unique per lesson');
  }
});

test('neighbouring lessons inside a course do not repeat the same medallion', () => {
  for (const level of catalog.levels) {
    const list = catalog.lessons.filter(l => l.level === level.number);
    for (let i = 1; i < list.length; i++) {
      const strip = l => lessonMedallion(objectFamily(l), 'lesson-' + l.id, colors).replaceAll('lesson-' + l.id, 'x');
      assert.notEqual(strip(list[i]), strip(list[i - 1]), `${list[i - 1].id} → ${list[i].id}`);
    }
  }
});
