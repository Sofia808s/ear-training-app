import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {echoKeys} from '../src/festival/ui/cadence-rules.js';
import {spellingFor, noteName} from '../src/festival/lang.js';
import * as M from '../src/festival/material.js';
import {CONCERTS} from '../src/festival/concerts.js';
import {microscopeSvg} from '../src/explore/score-view.js';
import {WORK_EXCERPTS} from '../src/explore/work-excerpts.js';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const names = (tonic, mode) => { const sp = spellingFor(tonic, mode); return [1, 3, 6, 8, 10].map(pc => noteName(60 + pc, {flats: sp})); };

test('v16 echo keyboard: every note the visitor must play is on the keys, in every concert and role', () => {
  // The Barcarolle phrase of W2C6 once lost its fourth note to a «lowest 12 keys» cut.
  assert.deepEqual(echoKeys([60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81], [72, 74, 76, 77]).filter(m => [72, 74, 76, 77].includes(m)), [72, 74, 76, 77]);
  const tls = {};
  for (const id of ['UA01', 'UA05', 'UA07', 'UA08']) {
    const file = new URL(`../dist-preview/music/v6/excerpts/${id}/timeline.json`, import.meta.url);
    if (!fs.existsSync(file)) continue;
    const t = JSON.parse(fs.readFileSync(file, 'utf8'));
    tls[id] = {...t, events: t.notes.map(n => ({...n, midi: n.pitch, endBeat: n.startBeat + n.durationBeat, velocity: n.velocity / 127}))};
  }
  const phraseOf = (p, i) => p.phrases[((i % p.phrases.length) + p.phrases.length) % p.phrases.length];
  let checked = 0;
  for (const timelines of [tls, {}]) for (const c of CONCERTS) for (const part of c.parts.filter(x => x.type === 'echo')) {
    const p = M.piece(c.piece, timelines);
    for (const role of ['guest', 'soloist']) {
      const targets = (part.phrases ?? [0, 1]).flatMap((ph, k) => {
        const notes = M.phraseNotes(p, phraseOf(p, ph));
        const len = part.lengths?.[role]?.[k] ?? (role === 'guest' ? 5 : 8);
        return notes.slice(0, Math.max(2, Math.min(len, notes.length))).map(n => n.midi);
      });
      const keys = echoKeys([...M.keysFor(p), ...targets], targets);
      assert.deepEqual(targets.filter(m => !keys.includes(m)), [], `${c.id} ${p.id} ${role}`);
      checked++;
    }
  }
  assert.ok(checked >= 10);
});

test('v16 spelling: one key, one spelling (C minor with flats, E minor and the Ukrainian mode on D with sharps)', () => {
  assert.deepEqual(names(60, 'minor'), ['Ре♭', 'Мі♭', 'Фа♯', 'Ля♭', 'Сі♭']);
  assert.deepEqual(names(64, 'minor'), ['До♯', 'Ре♯', 'Фа♯', 'Соль♯', 'Ля♯']);
  const d = names(62, 'minor');
  assert.equal(d[3], 'Соль♯'); assert.equal(d[4], 'Сі♭');
  const play = read('src/festival/ui/parts-play.jsx');
  assert.doesNotMatch(play, /flats=\{false\}/);
  assert.doesNotMatch(play, /\.slice\(0, 12\)/);
});

test('v16 cue and pulse: a tap after every voice is in is ignored; the pulse result names the extra tap', () => {
  const play = read('src/festival/ui/parts-play.jsx');
  assert.match(play, /entered\.length >= order\.length/);
  assert.match(play, /був зайвий удар/);
});

test('v16 inversions lab: the title names the action of the button under it', () => {
  assert.match(read('src/pilots-v4/scenarios/inversions.js'), /LAB_VIEWS\[Math\.min\(api\.local\.done \?\? 0, LAB_VIEWS\.length - 1\)\]\.title/);
});

test('v16 microscope: on a phone the sheet is engraved for the real width and scaled to it, never wider', () => {
  const view = microscopeSvg(WORK_EXCERPTS.W03, {width: 290, fit: true});
  assert.equal(view.fits, false);
  const wide = microscopeSvg(WORK_EXCERPTS.W03, {width: 760, fit: true});
  assert.equal(wide.fits, true);
  const component = read('src/components/WorkMicroscope.jsx');
  assert.match(component, /useLayoutEffect/);
  assert.doesNotMatch(component, /useState\(760\)/);
});

test('v16 dark theme: the bare button reset never outweighs a button class (the gold festival buttons)', () => {
  const css = read('src/theme/dark-palette.css');
  assert.match(css, /:where\(html\[data-theme="dark"\]\) button \{/);
  assert.doesNotMatch(css, /^html\[data-theme="dark"\] button \{/m);
});
