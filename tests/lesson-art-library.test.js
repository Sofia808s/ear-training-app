import test from 'node:test';
import assert from 'node:assert/strict';
import * as lib from '../src/lesson-art/library.js';

const {pitch, staff, spell, keyAlterations, noteValue, engrave, intervalBracket, noteSpan, keyboard,
  metronomeWeight, pendulumAngle, spellThird, buildStory, sceneContext, COMPONENTS} = lib;


test('library exposes every catalogued component as a function', () => {
  for (const entry of COMPONENTS)
    for (const name of entry.name.split(' / '))
      assert.equal(typeof lib[name.trim()], 'function', `${name} is exported`);
});

test('staff places every white key C4–C6 on consecutive diatonic positions in treble and bass clefs', () => {
  const st = staff({x: 0, y: 100, width: 400, space: 10});
  assert.equal(st.yOf(pitch('E4')), st.bottomY, 'E4 sits on the bottom line');
  assert.equal(st.yOf(pitch('F5')), st.y, 'F5 sits on the top line');
  const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const whites = [4, 5].flatMap(o => letters.map(l => l + o)).concat('C6');
  whites.slice(1).forEach((n, i) => assert.equal(st.yOf(pitch(whites[i])) - st.yOf(pitch(n)), 5, `${whites[i]} → ${n} is half a space`));
  const bass = staff({x: 0, y: 0, width: 300, space: 10, clef: 'bass'});
  assert.equal(bass.yOf(pitch('G2')), bass.bottomY);
  assert.equal(bass.yOf(pitch('A3')), bass.y);
  assert.equal(bass.yOf(pitch('C4')), bass.y - 10, 'middle C is one ledger line above the bass staff');
});

test('ledger lines: C4 has one below the treble staff, A5 one above, G4 none', () => {
  const st = staff({x: 0, y: 0, width: 200, space: 10});
  const count = p => (st.ledgers(pitch(p), 50).match(/ledger/g) || []).length;
  assert.equal(count('C4'), 1);
  assert.equal(count('A3'), 2);
  assert.equal(count('G4'), 0);
  assert.equal(count('A5'), 1);
  assert.equal(count('C6'), 2);
});

test('spelling follows the key: sharps in sharp keys, flats in flat keys; key signatures in standard order', () => {
  assert.equal(spell(66, 1).name, 'F#4');
  assert.equal(spell(70, -1).name, 'Bb4');
  assert.equal(spell(61, -2).name, 'Db4');
  assert.deepEqual(keyAlterations(2), {F: 1, C: 1});
  assert.deepEqual(keyAlterations(-3), {B: -1, E: -1, A: -1});
  assert.deepEqual(keyAlterations(0), {});
});

test('thirds are spelled letter-two-apart without double accidentals', () => {
  const names = (a, b) => spellThird(a, b).map(p => p.name).join('-');
  assert.equal(names(60, 63), 'C4-Eb4');
  assert.equal(names(66, 69), 'F#4-A4');
  assert.equal(names(71, 74), 'B4-D5');
  assert.equal(names(69, 72), 'A4-C5');
  for (let low = 55; low < 80; low++) for (const size of [3, 4]) {
    const [a, b] = spellThird(low, low + size);
    assert.equal(b.midi - a.midi, size);
    assert.equal((b.step - a.step), 2, `third ${a.name}-${b.name} spans two letters`);
  }
});

test('note values cover plain and dotted durations', () => {
  assert.deepEqual(noteValue(1), {kind: 'quarter', dots: 0});
  assert.deepEqual(noteValue(1.5), {kind: 'quarter', dots: 1});
  assert.deepEqual(noteValue(.75), {kind: 'eighth', dots: 1});
  assert.deepEqual(noteValue(3), {kind: 'half', dots: 1});
  assert.deepEqual(noteValue(4), {kind: 'whole', dots: 0});
});

test('engraver writes the same pitches as the events, one bar line between 4/4 bars, and keeps key accidentals in the signature', () => {
  const events = [67, 69, 71, 72, 74, 72, 71, 67].map((m, i) => ({at: i * 1, duration: 1, notes: [m]}));
  const out = engrave({events, meter: [4, 4], fifths: 1, x: 0, y: 40, width: 600, space: 12});
  const names = out.positions.map(p => p.pitches[0].name);
  assert.deepEqual(names, ['G4', 'A4', 'B4', 'C5', 'D5', 'C5', 'B4', 'G4']);
  assert.equal((out.svg.match(/class="accidental/g) || []).length, 1, 'only the F♯ of the key signature, no in-key accidentals');
  assert.equal(out.barStarts.length, 2);
  assert.equal(out.positions.length, events.length);
  out.positions.forEach((p, i) => assert.equal(p.ys[0], out.staff.yOf(pitch(names[i]))));
  assert.ok(out.positions.every((p, i, a) => i === 0 || p.x > a[i - 1].x), 'onsets advance left to right');
});

test('engraver beams eighths within a beat and respects a forced stem direction', () => {
  const events = [60, 62, 64, 65].map((m, i) => ({at: i * .5, duration: .5, notes: [m]}));
  const down = engrave({events, meter: [2, 4], x: 0, y: 40, width: 400, space: 12, stemDirection: 'down'});
  assert.ok(/beam/.test(down.svg), 'eighths are beamed');
  assert.ok(down.positions.every(p => p.up === false), 'all stems go down');
});

test('chord seconds are displaced so both noteheads stay visible', () => {
  const out = engrave({events: [{at: 0, duration: 2, notes: [60, 62, 67]}], meter: [2, 4], x: 0, y: 40, width: 300, space: 12});
  const heads = [...out.svg.matchAll(/<ellipse[^>]*cx="([\d.]+)"/g)].map(m => Number(m[1]));
  assert.ok(new Set(heads.map(v => v.toFixed(1))).size >= 2, 'C4 and D4 heads do not overlap');
});

test('interval brackets connect the two concrete noteheads and carry the label', () => {
  const st = staff({x: 0, y: 40, width: 300, space: 12});
  const svg = intervalBracket(st, pitch('C4'), pitch('E4'), 120, 'в.3');
  const [top, bottom] = [st.yOf(pitch('E4')), st.yOf(pitch('C4'))];
  assert.ok(svg.includes(`M120 ${top}`) && svg.includes(`V${bottom}`));
  assert.ok(svg.includes('>в.3<'));
  const a = {x: 100, top: 80, bottom: 90, stem: {tip: 50}}, b = {x: 160, top: 70, bottom: 80, stem: {tip: 40}};
  const span = noteSpan(st, a, b, 'м.3');
  const y = Number(/H[\d.]+/.exec(span) && /V([\d.-]+) H/.exec(span)[1]);
  assert.ok(y < 40, 'melodic span sits above the stems of both notes');
});

test('keyboard: 8 white keys C4–C5 with black keys between, labels in Ukrainian, sounding keys lit', () => {
  const kb = keyboard('t', {x: 0, y: 0, width: 400, low: 60, high: 72});
  const svg = kb.svg({sounding: [64], marked: [60]});
  assert.equal((svg.match(/class="key white/g) || []).length, 8);
  assert.equal((svg.match(/class="key black/g) || []).length, 5);
  assert.ok(svg.includes('До4') && svg.includes('До5') && svg.includes('Мі4'));
  assert.ok(/class="key white lit" data-midi="64"/.test(svg));
  assert.ok(kb.centerOf(61) > kb.centerOf(60) && kb.centerOf(61) < kb.centerOf(62), 'C#4 lies between C4 and D4');
});

test('metronome: slower tempo moves the weight up; the pendulum swings once per beat', () => {
  assert.ok(metronomeWeight(60) > metronomeWeight(120));
  const beats = [0, .75, 1.5, 2.25];
  const a = pendulumAngle(beats, 0), b = pendulumAngle(beats, .75);
  assert.ok(Math.sign(a) !== Math.sign(b) || Math.abs(a - b) > 1, 'opposite extremes on consecutive beats');
});

test('stories share one clock: cue events are placed at scene start + cue time', () => {
  const score = {events: [{at: 0, duration: .5, notes: [60]}, {at: .5, duration: .5, notes: [64]}], duration: 1};
  const story = buildStory('intro', 'demo', [
    {text: 'A', duration: 2, cues: [{at: .5, score, name: 'x'}], draw: () => ''},
    {text: 'B', duration: 3, cues: [{at: 1, score, name: 'y'}], draw: () => ''}
  ], (events, duration) => ({events, duration}));
  assert.equal(story.score.duration, 5);
  const second = story.parts[1];
  const group = second.groups[0];
  assert.equal(group.name, 'y');
  assert.equal(group.offset, 2 + 1);
  assert.deepEqual(group.events.map(e => e.at), [3, 3.5]);
  const ctx = sceneContext(second, 3.6);
  assert.ok(ctx.cues[0].started);
});
