import test from 'node:test';
import assert from 'node:assert/strict';
import {bubbleCandidates, pickSpot} from '../src/components/tour-placement.js';

const view = {w: 1440, h: 900}, size = {w: 300, h: 160};
const target = {left: 500, top: 300, right: 900, bottom: 380, width: 400, height: 80};

test('the first free spot is chosen and covers no control', () => {
  const controls = [{left: 480, top: 400, right: 920, bottom: 460}]; // right under the target
  const spot = pickSpot(bubbleCandidates(target, view, size), size, controls);
  const box = {left: spot.left, top: spot.top, right: spot.left + size.w, bottom: spot.top + size.h};
  const hit = controls.some(r => box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top);
  assert.equal(hit, false);
  assert.equal(spot.side, 'above');
});
test('with no controls around, the bubble goes below the target', () => {
  assert.equal(pickSpot(bubbleCandidates(target, view, size), size, []).side, 'below');
});
test('every candidate stays inside the viewport', () => {
  for (const c of bubbleCandidates({left: 10, top: 780, right: 70, bottom: 840, width: 60, height: 60}, {w: 375, h: 812}, {w: 300, h: 150})) {
    assert.ok(c.left >= 13 && c.left + 300 <= 375 - 13 && c.top >= 13 && c.top + 150 <= 812 - 13);
  }
});
