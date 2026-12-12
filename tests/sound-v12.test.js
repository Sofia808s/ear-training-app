// V12: real acoustics of the three spaces, endings on the tonic, no editorial notes on stage,
// truthful festival numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SPACES} from '../src/festival/stage-audio.js';
import {piece, tonicEnding, OWN_IDS} from '../src/festival/material.js';
import {CONCERTS, WEEKS, BOX_ACT_IDS, festivalClock} from '../src/festival/progress.js';

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('the three spaces really differ: dry square, warm dark church, long bright hall', () => {
  const {square, church, hall} = SPACES;
  assert.ok(square.seconds < 0.5 && square.wet <= 0.08 && square.dry === 1, 'the square is dry and close');
  assert.ok(church.seconds >= 2 && church.wet >= 0.4 && church.tone <= 4000, 'the church: medium echo, softened highs');
  assert.ok(hall.seconds > church.seconds + 1 && hall.wet > church.wet && hall.tone > 8000 && hall.darken < church.darken, 'the hall: deepest, with a bright tail');
  assert.ok(hall.predelay > church.predelay && church.predelay > square.predelay, 'the bigger the room, the later the first reflection');
});

test('every festival piece can close on its tonic: dominant, then the tonic chord with the tonic on top', () => {
  for (const id of [...OWN_IDS]) {
    const p = piece(id);
    const end = tonicEnding(p);
    const last = end.events.filter(e => !e.kind && e.beat === p.bar);
    assert.ok(last.length >= 4, id);
    assert.ok(last.every(e => [0, 3, 4, 7].includes(((e.midi - p.tonic) % 12 + 12) % 12)), `${id}: the final chord is a tonic triad`);
    assert.ok(last.some(e => e.midi === p.tonic), `${id}: the tonic itself sounds on top`);
    const first = end.events.filter(e => !e.kind && e.beat === 0).map(e => ((e.midi - p.tonic) % 12 + 12) % 12);
    assert.ok(first.includes(7) && first.includes(11), `${id}: a dominant with the leading note comes first`);
    assert.equal(end.length, p.bar * 3);
  }
});

test('no part of the festival loops for ever after the task: endings are wired in', () => {
  const play = read('src/festival/ui/parts-play.jsx');
  for (const part of ['PulsePart', 'CuePart', 'EntryPart', 'SilentPart', 'TempoPart', 'RebuildPart', 'AccompPart']) {
    const body = play.slice(play.indexOf(`export function ${part}`), play.indexOf('\nexport function', play.indexOf(`export function ${part}`) + 10));
    assert.match(body, /tonicEnding|finish\(/, part);
  }
  const box = read('src/festival/ui/DailyBox.jsx');
  assert.match(box, /tonicEnding\(p\)\.events/, 'Act I ends on the tonic');
  assert.match(box, /stage\.finish\(tonicEnding\(p\)/, 'Act II closes on the tonic once the canvas is complete');
  assert.match(read('src/festival/stage-audio.js'), /finish\(ending/, 'the stage can finish a loop at a bar line');
});

test('answers stay locked until the example has sounded to its end', () => {
  const kit = read('src/festival/ui/kit.jsx');
  assert.match(kit, /if \(!stage\.running\)/, 'playOnce does not end during the count-in');
  const listen = read('src/festival/ui/parts-listen.jsx');
  assert.equal((listen.match(/useListening\(\)/g) || []).length, 0, 'every listening part passes its round');
  assert.match(listen, /disabled=\{!ready && rounds\.picked == null\}/);
  assert.match(read('src/festival/ui/parts-play.jsx'), /if \(!heard\) return;\s*\/\/ A breath after the choir/);
});

test('no editorial or internal notes on stage: titles, box, concerts, library', () => {
  for (const id of OWN_IDS) {
    const p = piece(id);
    assert.doesNotMatch(`${p.title.uk} ${p.title.en}`, /застосунку|for the app/, id);
  }
  for (const file of ['src/festival/ui/DailyBox.jsx', 'src/festival/ui/FestivalV10.jsx', 'src/festival/lang.js', 'src/festival/concerts.js']) {
    assert.doesNotMatch(read(file), /ownTune|W\.arrangement|фондовий запис|чекає на приймання|редакційн/, file);
  }
  assert.match(read('src/components/MusicLibrary.jsx'), /const EDITORIAL = /);
});

test('the festival card numbers come from the data: 3 weeks, 21 concerts, 7 in week 1, 3 acts, countdown to 7 January', () => {
  assert.equal(WEEKS.length, 3);
  assert.equal(CONCERTS.length, 21);
  assert.equal(CONCERTS.filter(c => c.week === 'w1').length, 7);
  assert.equal(BOX_ACT_IDS.length, 3);
  assert.match(read('src/festival/ui/DailyBox.jsx'), /id: 'space'[\s\S]*id: 'console'[\s\S]*id: 'cadence'/);
  assert.equal(festivalClock(new Date('2026-12-12T10:00:00Z')).daysLeft, 26);
  assert.equal(festivalClock(new Date('2027-01-07T10:00:00Z')).daysLeft, 0);
  assert.equal(festivalClock(new Date('2026-12-01T10:00:00Z')).daysToStart, 10);
  const card = read('src/components/FestivalCard.jsx');
  assert.match(card, /artImage\('festival-hero'/);
  assert.doesNotMatch(card, /'Три тижні, 21 концерт/, 'no hard-coded numbers');
});
