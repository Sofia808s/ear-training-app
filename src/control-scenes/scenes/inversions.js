// Control scene 4 · Обернення тризвуків — the lowest note moves up an octave; the fourth appears on top, then at the bottom.
import {materials, wall} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {staff, trebleClef, note, chord, intervalBracket, barline, pitch, ukName} from '../../lesson-art/notation.js';
import {inversionScore, concat} from '../../pilots-v1/material.js';

const P = 'inv';
const POSITIONS = [['C4', 'E4', 'G4'], ['E4', 'G4', 'C5'], ['G4', 'C5', 'E5']].map(list => list.map(pitch));
const NAMES = ['Основний вид', 'Перше обернення', 'Друге обернення'];
const INTERVAL = {3: 'м.3', 4: 'в.3', 5: 'ч.4'};
const MOVES = [null, ['C4', 'C5'], ['E4', 'E5']];

/** Arpeggio (0.9 s notes, 0.2 s gaps) then the block chord (1.6 s) — the Repair v2 timing used by the lesson. */
const scoreFor = (pitches, isolate = false) => {
  const notes = pitches.map(p => p.midi);
  return isolate ? inversionScore(notes, 'broken') : concat([inversionScore(notes, 'broken'), inversionScore(notes, 'simultaneous')], .4);
};

function geometry(f) {
  if (f.narrow) return {card: {x: 40, y: 40, w: 640, h: 480}, staffBox: {x: 80, y: 190, w: 560, space: 19}, keys: {x: 40, y: 700, w: 640, h: 200}, wallH: 640};
  return {card: {x: 210, y: 30, w: 780, h: 370}, staffBox: {x: 250, y: 150, w: 700, space: 19}, keys: {x: 130, y: 500, w: 940, h: 170}, wallH: 450};
}

export default {
  id: 'inversions', number: 4, lesson: 'Обернення тризвуків',
  title: 'Кварта вгорі, кварта внизу',
  lede: 'Переносимо нижній звук на октаву вгору. Звуки акорду ті самі, але між сусідніми з’являється чиста кварта — спершу вгорі, потім унизу.',
  explanation: {
    teaches: 'Розрізняти основний вид, перше й друге обернення тісного мажорного тризвуку за місцем чистої кварти між сусідніми звуками.',
    hear: 'До-мажорний тризвук розкладено знизу вгору (кожен звук 0,9 с, паузи 0,2 с), потім разом 1,6 с. Після кожного перенесення — нове розташування тим самим способом. Кнопка «Лише кварта» відтворює ізольовану пару Соль4–До5.',
    see: 'Картка з нотним станом: три ноти розкладено й той самий акорд одночасно, з дужками між сусідніми нотами (в.3, м.3, ч.4). Нижня нота плавно переходить на октаву вгору. Внизу — клавіатура До4–Мі5 із підсвіченими клавішами акорду.',
    attention: 'На дужку ч.4: в основному виді її немає, у першому оберненні вона між верхніми звуками, у другому — між нижніми. Решта звуків під час перенесення не рухаються.',
    phenomenon: 'Обернення: той самий набір звуків До–Мі–Соль, але інший звук у басу. У тісному розташуванні інтервали між сусідніми звуками: 4+3 (основний вид), 3+5 (перше), 5+4 (друге). Правило стосується тісного розташування, а не широких акордів.',
    elements: [
      ['Три ноти ліворуч', 'розкладене звучання знизу вгору, у порядку відтворення.'],
      ['Акорд праворуч', 'ті самі звуки одночасно.'],
      ['Дужки в.3 / м.3 / ч.4', 'інтервал між саме цими сусідніми нотами; ч.4 виділено.'],
      ['Траєкторія переносу', 'один звук іде на октаву вгору; інші залишаються на місці.'],
      ['Клавіатура До4–Мі5', 'ті самі звуки на інструменті; світяться під час звучання.'],
      ['Назва розташування', 'з’являється після звучання.']
    ],
    source: 'Лабораторія уроку «Обернення тризвуків» (Repair v2 L1–L3) з таймінгом 0,9 + 0,2 с і 1,6 с; звук будується тією ж функцією inversionScore, що й завдання уроку.'
  },

  initial: () => ({pos: 0, heard: false, moving: null, isolate: false}),

  controls(s, view) {
    const busy = view.playing || Boolean(s.moving);
    return [
      {id: 'play', label: busy && view.playing ? 'Звучить…' : s.heard ? '▶ Послухати ще раз' : '▶ Послухати тризвук', kind: s.heard ? 'secondary' : 'primary', disabled: busy},
      ...(s.pos < 2 ? [{id: 'move', label: s.pos === 0 ? 'Перенести До на октаву вгору' : 'Перенести Мі на октаву вгору', kind: s.heard ? 'primary' : 'secondary', disabled: busy}] : [{id: 'reset', label: 'Повернути основний вид', disabled: busy}]),
      ...(s.pos > 0 ? [{id: 'isolate', label: 'Лише кварта Соль–До', disabled: busy}] : [])
    ];
  },

  async action(id, s, api) {
    if (id === 'play') { s.isolate = false; s.heard = await api.play(scoreFor(POSITIONS[s.pos])) || s.heard; return; }
    if (id === 'isolate') { s.isolate = true; await api.play(scoreFor([pitch('G4'), pitch('C5')], true)); s.isolate = false; return; }
    if (id === 'reset') { s.pos = 0; s.heard = false; return; }
    if (id === 'move') {
      const [from, to] = MOVES[s.pos + 1].map(pitch);
      s.heard = false;
      s.moving = {from, to, k: 0, target: s.pos + 1};
      await api.animate(1100, k => { s.moving.k = k; });
      await api.animate(300, () => {});
      s.pos = s.moving.target;
      s.moving = null;
      s.heard = await api.play(scoreFor(POSITIONS[s.pos]));
    }
  },

  caption(s, view) {
    if (s.moving) return `${ukName(s.moving.from)} переходить на октаву вгору — ${ukName(s.moving.to)}.`;
    if (s.isolate) return 'Чиста кварта Соль4–До5.';
    if (view.playing) return 'Знизу вгору, потім разом.';
    if (!s.heard) return NAMES[s.pos] === 'Основний вид' ? 'Послухай тризвук До–Мі–Соль.' : 'Послухай нове розташування.';
    return [`${NAMES[0]}: дві терції, кварти немає.`, `${NAMES[1]}: кварта між верхніми звуками.`, `${NAMES[2]}: кварта між нижніми звуками.`][s.pos];
  },

  render(s, view, f) {
    const g = geometry(f), sp = g.staffBox.space;
    const st = staff({x: g.staffBox.x, y: g.staffBox.y, width: g.staffBox.w, space: sp, clef: 'treble'});
    const notes = s.moving ? POSITIONS[s.moving.target - 1] : POSITIONS[s.pos];
    const ev = s.isolate ? [] : scoreFor(notes).events;
    const on = i => view.playing && !s.isolate && view.active.includes(i);
    const arpX = [st.x + 140, st.x + 230, st.x + 320], chordX = st.x + 500;
    let drawn = '';
    if (s.moving) {
      // The moving note glides along an arc; the other two stay put.
      const {from, to, k} = s.moving, ease = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const y = st.yOf(from) + (st.yOf(to) - st.yOf(from)) * ease, lift = Math.sin(Math.PI * ease) * 40;
      const rest = notes.filter(p => p.name !== from.name);
      drawn += rest.map(p => note(st, p, arpX[notes.indexOf(p)], {kind: 'quarter', stem: 'up'})).join('');
      drawn += chord(st, rest, chordX, {kind: 'half', stem: 'up'});
      for (const x of [arpX[0], chordX]) drawn += `<ellipse class="head filled" cx="${x + lift}" cy="${y}" rx="${sp * .66}" ry="${sp * .47}" transform="rotate(-18 ${x + lift} ${y})" fill="#8950db" stroke="#8950db"/>`;
      drawn += `<path d="M${arpX[0]} ${st.yOf(from)} C${arpX[0] + 50} ${st.yOf(from)}, ${arpX[0] + 50} ${st.yOf(to)}, ${arpX[0]} ${st.yOf(to)}" fill="none" stroke="#b08af7" stroke-width="2" stroke-dasharray="5 6"/>`;
    } else {
      drawn += notes.map((p, i) => note(st, p, arpX[i], {kind: 'quarter', stem: 'up', cls: on(i) ? 'sounding' : ''})).join('');
      drawn += chord(st, notes, chordX, {kind: 'half', stem: 'up', cls: on(3) || on(4) || on(5) ? 'sounding' : ''});
    }
    const brackets = !s.moving && s.heard ? [0, 1].map(i => {
      const size = notes[i + 1].midi - notes[i].midi;
      return intervalBracket(st, notes[i], notes[i + 1], chordX + 30 + i * 0, INTERVAL[size], {cls: size === 5 ? '' : 'quiet'});
    }).join('') : '';
    const bar = barline(st, st.x + 420) + barline(st, st.x + st.width, {double: true});
    const caption = s.heard && !s.moving ? `<text x="${chordX}" y="${st.bottomY + sp * 4.2}" text-anchor="middle" class="title-text" font-size="22" fill="#4a2f72">${NAMES[s.pos]}</text>` : '';
    const labels = notes.map((p, i) => `<text x="${arpX[i]}" y="${st.bottomY + sp * 4.2}" text-anchor="middle" font-size="15" font-weight="700" fill="#6b5a7a">${ukName(p)}</text>`).join('');
    const kb = keyboard(P, {x: g.keys.x, y: g.keys.y, width: g.keys.w, height: g.keys.h, low: 60, high: 76});
    const sounding = view.playing ? (s.isolate ? [67, 72] : view.active.flatMap(i => ev[i]?.notes || [])) : [];
    const {x, y, w, h} = g.card;
    return materials(P) + wall(P, {width: f.W, height: g.wallH})
      + `<rect x="0" y="${g.wallH}" width="${f.W}" height="${f.H - g.wallH}" fill="url(#${P}-walnut)"/><rect x="0" y="${g.wallH}" width="${f.W}" height="${f.H - g.wallH}" fill="url(#${P}-grain)"/>`
      + `<g filter="url(#${P}-shadow)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="url(#${P}-paper)"/></g>`
      + `<text x="${x + 36}" y="${y + 52}" class="title-text" font-size="22" fill="#3a2352">Розкладено → разом</text>`
      + `<g class="ink">${st.lines()}${trebleClef(st, st.x + 8)}${bar}${drawn}</g>${brackets}${caption}${labels}`
      + kb.svg({sounding, marked: notes.map(p => p.midi), labelled: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76]});
  }
};
