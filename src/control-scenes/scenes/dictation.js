// Control scene 5 · Мелодичний диктант — a notebook with numbered places, a pencil contour and a real 8-key keyboard.
import {materials, wall, desk, paperSheet, pencil, spiralNotebook} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {staff, trebleClef, note, pitch, ukName} from '../../lesson-art/notation.js';
import {clip, line, score} from '../../pilots-v1/material.js';

const P = 'dict';
const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const NAMES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
const toPitch = midi => pitch(NAMES[KEYS.indexOf(midi)]);
const demo = () => clip('melodic-dictation', 'demo');   // До4 Мі4 Соль4 Мі4 Ре4, the lesson's own example
const TARGET = () => demo().events.map(e => e.notes[0]);

function geometry(f) {
  if (f.narrow) return {deskTop: 560, sheet: {x: 40, y: 40, w: 640, h: 470}, staffBox: {x: 80, y: 200, w: 560, space: 19}, keys: {x: 60, y: 690, w: 600, h: 220}, pencil: {x: 420, y: 600}};
  return {deskTop: 450, sheet: {x: 170, y: 30, w: 860, h: 390}, staffBox: {x: 220, y: 170, w: 760, space: 19}, keys: {x: 300, y: 510, w: 600, h: 170}, pencil: {x: 920, y: 470}};
}

export default {
  id: 'dictation', number: 5, lesson: 'Мелодичний диктант',
  title: 'Зошит мелодії',
  lede: 'Мелодію записують частинами: спершу напрямок, потім відома перша нота, далі кожен наступний звук від попереднього.',
  explanation: {
    teaches: 'Стратегію диктанту: прослухати цілком, побачити напрямок руху, спертися на відому першу ноту й відновлювати висоти крок за кроком.',
    hear: 'Мелодія До4–Мі4–Соль4–Мі4–Ре4 (приклад уроку, 80 BPM). Кожне натискання клавіші звучить одразу. «Послухати мій запис» відтворює твої ноти; незаповнені місця мовчать.',
    see: 'Нотний зошит із п’ятьма пронумерованими місцями на справжньому нотному стані. Олівцевий контур малюється під час звучання по моментах звуків. Внизу 8 білих клавіш До4–До5 з назвами. Після перевірки правильні ноти чорні, помилкові — теракотові, поруч блідо показано потрібну.',
    attention: 'На напрямок руху між сусідніми звуками і на активне місце (лавандова рамка), куди запишеться наступна нота.',
    phenomenon: 'Мелодичний контур (вгору/вниз, крок/стрибок) і висота звуку на нотному стані: кожна клавіша має своє місце на лінії чи між лініями. Перший звук відомий — від нього рахується рух.',
    elements: [
      ['Пронумеровані місця 1–5', 'позиції звуків мелодії; перше задане й заблоковане.'],
      ['Лавандова рамка', 'активне місце для наступної ноти.'],
      ['Олівцевий контур', 'напрямок руху; з’являється разом зі звуками, без назв нот.'],
      ['Ноти на стані', 'твій запис у справжній нотації; ти можеш змінити будь-яке місце.'],
      ['Клавіатура До4–До5', 'вісім білих клавіш (рішення B1); натискання записує й озвучує ноту.'],
      ['Колір після перевірки', 'чорна — збігається, теракотова — ні; бліда нота поруч — правильна висота. Стан підписано й словами.']
    ],
    source: 'Кліп demo з пакета melodic-dictation v1; клавіатура та діапазон — рішення авторки B1. Запис і перевірка повторюють логіку уроку (перша нота задана).'
  },

  initial: () => ({input: [60, null, null, null, null], active: 1, contour: false, anchor: false, checked: false, history: []}),

  controls(s, view) {
    const full = s.input.every(n => n !== null), any = s.input.slice(1).some(n => n !== null);
    return [
      {id: 'listen', label: view.playing ? 'Звучить…' : '▶ Послухати мелодію', kind: !s.contour ? 'primary' : 'secondary', disabled: view.playing},
      ...(s.contour ? [] : [{id: 'contour', label: 'Показати напрямок', disabled: view.playing}]),
      {id: 'mine', label: '▶ Послухати мій запис', disabled: view.playing || !any},
      {id: 'undo', label: '↶ Скасувати', disabled: view.playing || !s.history.length},
      {id: 'check', label: 'Перевірити мелодію', kind: full && !s.checked ? 'primary' : 'secondary', disabled: view.playing || !full}
    ];
  },

  async action(id, s, api) {
    if (id === 'listen') { s.playKind = 'demo'; s.contourRun = s.contour; await api.play(demo()); return; }
    if (id === 'contour') { s.playKind = 'demo'; s.contour = true; s.contourRun = true; await api.play(demo()); return; }
    if (id === 'mine') {
      const d = demo();
      // Empty places stay silent; mineMap remembers which place each sounding event belongs to.
      s.mineMap = s.input.map((n, i) => n === null ? null : i).filter(i => i !== null);
      const events = s.mineMap.map(i => ({...d.events[i], notes: [s.input[i]]}));
      s.playKind = 'mine'; s.contourRun = false;
      await api.play(score(events, d.duration));
      return;
    }
    if (id === 'undo') {
      const last = s.history.pop();
      if (last) { s.input[last.slot] = last.prev; s.active = last.slot; s.checked = false; }
      return;
    }
    if (id === 'check') { s.checked = true; return; }
    if (id.startsWith('slot:')) { const i = Number(id.slice(5)); if (i > 0) s.active = i; return; }
    if (id.startsWith('key:')) {
      const midi = Number(id.slice(4));
      s.history.push({slot: s.active, prev: s.input[s.active]});
      s.input[s.active] = midi;
      s.checked = false;
      const next = s.input.findIndex((n, i) => i > s.active && n === null);
      s.active = next > 0 ? next : Math.min(4, s.active + 1);
      s.playKind = 'key'; s.lastKey = midi; s.contourRun = false;
      await api.play(line([midi], {duration: .6}));
    }
  },

  caption(s, view) {
    if (view.playing) return s.contourRun ? 'Слідкуй за напрямком: вгору, вгору, вниз, вниз.' : 'Слухай мелодію цілком.';
    if (s.checked) {
      const target = TARGET(), right = s.input.slice(1).filter((n, i) => n === target[i + 1]).length;
      return right === 4 ? 'Усі чотири невідомі звуки збігаються.' : `Збігається ${right} з 4. Теракотові ноти відрізняються; бліда поруч — потрібна висота.`;
    }
    return `Перший звук — До4. Натисни клавішу для місця ${s.active + 1}.`;
  },

  render(s, view, f) {
    const g = geometry(f), sp = g.staffBox.space;
    const st = staff({x: g.staffBox.x, y: g.staffBox.y, width: g.staffBox.w, space: sp, clef: 'treble'});
    const target = TARGET(), d = demo();
    const slotX = i => st.x + 130 + i * ((st.width - 170) / 5) + 30;
    const slotW = (st.width - 170) / 5 - 16;
    const slots = s.input.map((n, i) => {
      const isActive = i === s.active && !s.checked;
      return `<g data-act="slot:${i}" role="button" aria-label="Місце ${i + 1}">
        <rect x="${slotX(i) - slotW / 2}" y="${st.y - sp * 3.2}" width="${slotW}" height="${sp * 10.4}" rx="12" fill="${isActive ? '#efe4fa' : '#fff'}" fill-opacity="${isActive ? .8 : .01}" stroke="${isActive ? '#8950db' : '#d8cbe6'}" stroke-width="${isActive ? 2.5 : 1.2}" ${i === 0 ? 'stroke-dasharray="0"' : ''}/>
        <text x="${slotX(i)}" y="${st.y - sp * 1.8}" text-anchor="middle" font-size="16" font-weight="800" fill="#6b5a7a">${i + 1}${i === 0 ? ' · задано' : ''}</text>
      </g>`;
    }).join('');
    // The target melody never lights keys or places: only the learner's own notes are highlighted.
    let soundingSlots = [], keysPlaying = [];
    if (view.playing && s.playKind === 'mine') { soundingSlots = view.active.map(j => s.mineMap[j]); keysPlaying = soundingSlots.map(i => s.input[i]); }
    if (view.playing && s.playKind === 'key') keysPlaying = [s.lastKey];
    const written = s.input.map((n, i) => {
      if (n === null) return '';
      const wrong = s.checked && i > 0 && n !== target[i];
      const sounding = soundingSlots.includes(i) ? ' sounding' : '';
      const ghost = wrong ? note(st, toPitch(target[i]), slotX(i) + sp * 1.6, {kind: 'quarter', cls: 'ghost', stem: 'up'}) : '';
      return ghost + note(st, toPitch(n), slotX(i), {kind: 'quarter', cls: (wrong ? 'wrong' : '') + sounding, stem: 'up'});
    }).join('');
    const status = s.checked ? s.input.map((n, i) => i === 0 ? '' : `<text x="${slotX(i)}" y="${st.bottomY + sp * 4.6}" text-anchor="middle" font-size="15" font-weight="800" fill="${n === target[i] ? '#2f6f5e' : '#a3473c'}">${n === target[i] ? '✓ ' + ukName(toPitch(n)) : '≠ ' + ukName(toPitch(n))}</text>`).join('') : '';
    // Pencil contour: drawn onset by onset along the slots, at the real heights of the target (direction only, no names).
    let contour = '';
    if (s.contour) {
      const upto = view.playing && s.contourRun ? d.events.filter(e => view.time >= e.at).length : target.length;
      const pts = target.slice(0, upto).map((m, i) => [slotX(i), st.yOf(toPitch(m)) - sp * 3.4]);
      if (pts.length > 1) contour = `<path d="M${pts.map(p => p.join(' ')).join(' L')}" fill="none" stroke="#7b6a8c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".75" stroke-dasharray="1 0"/>`
        + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#7b6a8c" opacity=".8"/>`).join('');
    }
    const kb = keyboard(P, {x: g.keys.x, y: g.keys.y, width: g.keys.w, height: g.keys.h, low: 60, high: 72});
    // Only white keys are part of this task (decision B1); black keys are shown dimmed and are not clickable.
    const keyHits = KEYS.map(m => {
      const w = g.keys.w / 8;
      return `<rect data-act="key:${m}" role="button" aria-label="${ukName(toPitch(m))}" x="${g.keys.x + KEYS.indexOf(m) * w + 1}" y="${g.keys.y + g.keys.h * .64}" width="${w - 2}" height="${g.keys.h * .36}" fill="#fff" fill-opacity="0"/>`;
    }).join('');
    return materials(P) + wall(P, {width: f.W, height: g.deskTop}) + desk(P, {width: f.W, height: f.H, top: g.deskTop})
      + spiralNotebook(P, {x: g.sheet.x, y: g.sheet.y, width: g.sheet.w, height: g.sheet.h})
      + `<text x="${g.sheet.x + 40}" y="${g.sheet.y + 50}" class="title-text" font-size="22" fill="#3a2352">Запиши мелодію: п’ять звуків</text>`
      + slots + contour + `<g class="ink">${st.lines()}${trebleClef(st, st.x + 8)}${written}</g>` + status
      + pencil(P, {x: g.pencil.x, y: g.pencil.y, length: 220, angle: -16})
      + kb.svg({sounding: keysPlaying, marked: !s.checked && s.input[s.active] !== null ? [s.input[s.active]] : []}) + keyHits;
  }
};
