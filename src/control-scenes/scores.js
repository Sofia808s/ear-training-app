// Development page: every engraved excerpt and notation case on one sheet, for checking
// pitches, clefs, accidentals, meters, note values, rests and bracket placement by eye.
import '../lesson-art/ink.css';
import {engrave, noteSpan} from '../lesson-art/engraver.js';
import {REPERTOIRE, preludeBar} from '../lesson-art/repertoire.js';
import {intervalBracket} from '../lesson-art/notation.js';

const W = 1100;
const cases = [];
const block = (title, note, height, draw) => cases.push({title, note, height, draw});

function grand(ex, {width = W - 40, space = 13, gap = 110, endAt = null} = {}) {
  const both = [...ex.staves.treble, ...(ex.staves.bass || [])];
  const t = engrave({events: ex.staves.treble, spacingEvents: both, meter: ex.meter, fifths: ex.fifths, pickup: ex.pickup || 0, x: 20, y: 40, width, space, endAt: endAt ?? ex.endAt ?? null, finalBar: false, labels: i => ''});
  const bars = t.barStarts.length;
  const parts = [t.svg];
  if (ex.staves.bass) parts.push(engrave({events: ex.staves.bass, spacingEvents: both, meter: ex.meter, fifths: ex.fifths, pickup: ex.pickup || 0, clef: 'bass', x: 20, y: 40 + gap, width, space, bars, finalBar: false}).svg);
  return {t, svg: parts.join('')};
}

for (const key of ['shchedryk', 'furElise', 'twinkle', 'lullaby']) {
  const ex = REPERTOIRE[key];
  block(`${ex.title} · ${ex.composer}`, `${ex.source} ${ex.status}`, ex.staves.bass ? 300 : 190, () => {
    const {t, svg} = grand(ex);
    const brackets = (ex.thirds || []).map((b, i) => {
      const a = t.positions[b.from], c = t.positions[b.to];
      return noteSpan(t.staff, a, c, b.label + ' · ' + b.names, {below: i === 2});
    }).join('');
    return svg + brackets;
  });
}

block('Прелюдія BWV 846 · такти 1 і 5', REPERTOIRE.prelude.status, 300, () => [1, 5].map((n, i) => {
  const bar = preludeBar(n), x = 20 + i * 540;
  return engrave({events: bar.upper, spacingEvents: [...bar.upper, ...bar.lower], meter: [4, 4], x, y: 40, width: 500, space: 13, finalBar: false}).svg
    + engrave({events: bar.lower, spacingEvents: [...bar.upper, ...bar.lower], meter: [4, 4], clef: 'bass', x, y: 150, width: 500, space: 13, finalBar: false, stemDirection: 'down'}).svg
    + `<text x="${x + 250}" y="270" text-anchor="middle" font-size="16">Такт ${n}: ${REPERTOIRE.prelude.bars[n].chord}</text>`;
}).join(''));

block('Ключові знаки й тривалості', 'Ре, Фа, Соль мажор; ціла, половинна з крапкою, чверть, восьмі, шістнадцяті, паузи.', 190, () =>
  engrave({events: [{at: 0, duration: 1, notes: [62]}, {at: 1, duration: .5, notes: [66]}, {at: 1.5, duration: .5, notes: [69]}, {at: 2, duration: 1.5, notes: [74]}, {at: 3.5, duration: .5, notes: [73]},
    {at: 4, duration: 3, notes: [62]}, {at: 8, duration: .25, notes: [64]}, {at: 8.25, duration: .25, notes: [66]}, {at: 8.5, duration: .25, notes: [67]}, {at: 8.75, duration: .25, notes: [69]}, {at: 10, duration: 1, notes: [62, 66, 69]}],
    meter: [4, 4], fifths: 2, x: 20, y: 40, width: W - 40, space: 13}).svg);

block('Терції від До: висхідна, низхідна, одночасна', 'Мі♭ пишеться як Мі з бемолем (мала терція), а не Ре-дієз.', 190, () =>
  engrave({events: [{at: 0, duration: 1, notes: [60]}, {at: 1, duration: 1, notes: [63], name: 'Eb4'}, {at: 2, duration: 1, notes: [64]}, {at: 3, duration: 1, notes: [60]}, {at: 4, duration: 2, notes: [60, 64]}, {at: 6, duration: 2, notes: [65, 69]}],
    meter: [4, 4], x: 20, y: 40, width: W - 40, space: 13}).svg);

document.querySelector('#scores').innerHTML = `<main style="font-family:system-ui;max-width:${W + 40}px;margin:20px auto;color:#291b3e">
  <h1>Перевірка нотації (інструмент розробки)</h1>
  ${cases.map(c => `<section style="margin:20px 0"><h2 style="font-size:20px;margin:0">${c.title}</h2><p style="margin:4px 0;color:#6b5a7a">${c.note}</p>
    <svg class="lesson-svg" viewBox="0 0 ${W} ${c.height}" style="width:100%;background:#fffdf8;border:1px solid #e6dccd;border-radius:10px">${c.draw()}</svg></section>`).join('')}
</main>`;
