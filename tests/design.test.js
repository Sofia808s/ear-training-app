import test from 'node:test';
import assert from 'node:assert/strict';
import {COLOR, COURSE, IDENTITY, identityOf, contrast} from '../src/design/tokens.js';
import {room, surface, atmosphereDefs} from '../src/design/atmosphere.js';
import {materials, wall, desk} from '../src/lesson-art/materials.js';

test('text tokens meet WCAG AA on the light surfaces', () => {
  for (const bg of [COLOR.ivory, COLOR.lavender]) {
    assert.ok(contrast(COLOR.ink, bg) >= 7, `ink on ${bg}`);
    assert.ok(contrast(COLOR.inkSoft, bg) >= 4.5, `inkSoft on ${bg}`);
  }
  assert.ok(contrast('#FFFFFF', COLOR.primary) >= 4.5, 'white text on the primary button');
});

test('six course identities and five distinct lesson rooms', () => {
  assert.equal(Object.keys(COURSE).length, 6);
  const lessons = ['pulse', 'thirds', 'tonic', 'inversions', 'dictation'];
  const compositions = new Set(lessons.map(k => IDENTITY[k].composition));
  assert.equal(compositions.size, 5, 'every pilot lesson has its own composition');
  assert.equal(identityOf('lt'), IDENTITY.thirds);
  assert.equal(identityOf('unknown'), IDENTITY.neutral);
});

test('rooms and surfaces are lavender, not a universal wooden desk', () => {
  for (const p of ['lp', 'lt', 'ln', 'li', 'ld']) {
    const svg = materials(p) + wall(p, {width: 1200, height: 400}) + desk(p, {width: 1200, height: 400, top: 300});
    assert.ok(svg.includes(`${p}-a-wall`) && svg.includes(`${p}-a-surface`));
    assert.ok(!/url\(#\w+-walnut\)/.test(wall(p, {width: 1200, height: 400}) + desk(p, {width: 1200, height: 400, top: 300})), 'room and table carry no wood');
    assert.ok(!/NaN|undefined/.test(svg));
  }
  assert.match(atmosphereDefs('x'), /x-a-light/);
  assert.match(room('ld', {width: 800, height: 500}), /a-evening/);
  assert.match(surface('lt', {width: 800, height: 500, top: 300}), /lt-a-surface/);
});
