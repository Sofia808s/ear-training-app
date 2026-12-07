// Control scene 2 · Терції — one lower note, two distances (C–E and C–E♭), then the same distance elsewhere.
import {materials, wall, desk, paperSheet, pencil} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {staff, trebleClef, note, chord, intervalBracket, pitch, ukName} from '../../lesson-art/notation.js';
import {line} from '../../pilots-v1/material.js';

const P = 'thirds';
const PAIRS = {
  major: ['C4', 'E4'], minor: ['C4', 'Eb4'],
  shiftedMajor: ['F4', 'A4'], shiftedMinor: ['F4', 'Ab4']
};
const NAMES = {4: ['велика терція', '4 півтони'], 3: ['мала терція', '3 півтони']};

function geometry(f) {
  if (f.narrow) return {deskTop: 600, sheet: {x: 30, y: 40, w: 660, h: 470}, staffBox: {x: 70, y: 200, w: 580, space: 26}, keys: {x: 50, y: 690, w: 620, h: 220}, pencil: {x: 470, y: 570}};
  // Keyboard in the foreground, a smaller score card above it, the arched window to the right.
  return {deskTop: 430, sheet: {x: 70, y: 30, w: 640, h: 370}, staffBox: {x: 110, y: 150, w: 560, space: 26}, keys: {x: 120, y: 480, w: 760, h: 196}, pencil: {x: 640, y: 420}};
}

const pairOf = s => PAIRS[(s.shifted ? 'shifted' : '') + (s.shifted ? (s.minor ? 'Minor' : 'Major') : (s.minor ? 'minor' : 'major'))].map(pitch);

function scoreFor(s) {
  const [a, b] = pairOf(s);
  return s.together ? line([a.midi, b.midi], {simultaneous: true, duration: 2}) : line([a.midi, b.midi]);
}

export default {
  id: 'thirds', number: 2, lesson: 'Терції',
  title: 'Дві відстані від одного звуку',
  lede: 'Нижній звук залишається на місці. Змінюється лише верхній — і разом із ним відстань.',
  explanation: {
    teaches: 'Розрізняти велику й малу терцію як відстань між двома конкретними звуками, незалежно від висоти та від того, звучать вони по черзі чи разом.',
    hear: 'До4–Мі4 (велика терція), потім До4–Мі♭4 (мала): змінюється лише верхній звук. Далі та сама відстань у Фа4–Ля4 і звуки разом. Фортепіано Yamaha, темп 80, однакова гучність.',
    see: 'Розгорнутий нотний зошит зі справжнім нотним станом: Мі та Мі♭ стоять на одній лінії, різниця — знак бемоля. Внизу клавіатура, де верхня клавіша зміщується з білої Мі на чорну Мі♭. Дужки з назвою інтервалу з’являються після звучання.',
    attention: 'На верхній звук: він єдиний рухається. Нижнє До не змінюється ні в нотах, ні на клавіатурі. Попередній верхній звук залишається блідим слідом для порівняння.',
    phenomenon: 'Терція — інтервал між звуками через один щабель (До–Мі, До–Мі♭). Велика терція має 4 півтони, мала — 3. Назва залежить від відстані, а не від абсолютної висоти: Фа–Ля теж велика терція.',
    elements: [
      ['Нотний стан і скрипковий ключ', 'справжнє положення звуків; Мі4 — перша лінія, До4 — додаткова лінія.'],
      ['Знак ♭', 'знижує Мі на півтон; лінія та сама — змінюється звук, а не позиція.'],
      ['Лавандова дужка біля нот', 'назва інтервалу між саме цими двома нотами; показується після звучання.'],
      ['Блідий слід', 'попередній верхній звук для порівняння двох відстаней.'],
      ['Клавіатура До4–До5', 'де звучать ці звуки; клавіші світяться точно під час звуку.'],
      ['Дуга над клавішами', 'та сама відстань у півтонах на клавіатурі; підпис з’являється після звучання.'],
      ['Олівець і зошит', 'художній шар: робоче місце музиканта, без навчального значення.']
    ],
    source: 'Лабораторія уроку «Терції» (v1/Repair v2): До–Мі → До–Мі♭ → Фа–Ля → разом. Звук — та сама функція line() із пілота.'
  },

  initial: () => ({minor: false, shifted: false, together: false, heard: false, ghost: null, slide: 1}),

  controls(s, view) {
    return [
      {id: 'play', label: view.playing ? 'Звучить…' : s.heard ? '▶ Послухати ще раз' : '▶ Послухати два звуки', kind: s.heard ? 'secondary' : 'primary', disabled: view.playing},
      {id: 'flat', label: s.minor ? 'Повернути Мі' : 'Опустити верхній звук на півтон', kind: s.heard && !s.minor ? 'primary' : 'secondary', disabled: view.playing},
      {id: 'shift', label: s.shifted ? 'Повернути на До' : 'Перенести обидва звуки на Фа', disabled: view.playing},
      {id: 'together', label: s.together ? 'По черзі' : 'Разом', pressed: s.together, disabled: view.playing}
    ];
  },

  async action(id, s, api) {
    const before = pairOf(s);
    if (id === 'play') { s.heard = false; const ok = await api.play(scoreFor(s)); s.heard = ok; return; }
    if (id === 'flat') { s.ghost = before[1]; s.minor = !s.minor; }
    if (id === 'shift') { s.ghost = null; s.shifted = !s.shifted; }
    if (id === 'together') { s.together = !s.together; }
    s.heard = false;
    s.slide = 0;
    await api.animate(900, k => { s.slide = k; });
    const ok = await api.play(scoreFor(s));
    s.heard = ok;
  },

  caption(s, view) {
    const [a, b] = pairOf(s), size = b.midi - a.midi;
    if (view.playing) return `${ukName(a)} — ${ukName(b)}${s.together ? ', разом' : ''}`;
    if (!s.heard) return 'Послухай два звуки.';
    return `${ukName(a)}–${ukName(b)}: ${NAMES[size][0]}, ${NAMES[size][1]}.` + (s.ghost ? ' Блідий слід — попередній верхній звук.' : '');
  },

  render(s, view, f) {
    const g = geometry(f), [a, b] = pairOf(s), size = b.midi - a.midi;
    const st = staff({x: g.staffBox.x, y: g.staffBox.y, width: g.staffBox.w, space: g.staffBox.space, clef: 'treble'});
    const ev = scoreFor(s).events;
    const isOn = i => view.playing && view.active.includes(i);
    const x1 = st.x + 200, x2 = s.together ? x1 : st.x + 360;
    const sounding = view.playing ? view.active.flatMap(i => ev[i].notes) : [];
    const ghost = s.ghost && s.ghost.name !== b.name ? note(st, s.ghost, x2 + (s.together ? 0 : 0), {kind: 'half', cls: 'ghost', stem: 'up'}) : '';
    let notes;
    if (s.together) notes = chord(st, [a, b], x1, {kind: 'half', stem: 'up', cls: isOn(0) ? 'sounding' : ''});
    else notes = note(st, a, x1, {kind: 'half', cls: isOn(0) ? 'sounding' : '', stem: 'up'}) + note(st, b, x2, {kind: 'half', cls: isOn(1) ? 'sounding' : '', stem: 'up'});
    const bracket = s.heard ? intervalBracket(st, a, b, x2 + 26, NAMES[size][0]) : '';
    const label = s.heard ? `<text x="${x2 + 26 + 16}" y="${(st.yOf(a) + st.yOf(b)) / 2 + 26}" font-size="15" fill="#6b5a7a">${NAMES[size][1]}</text>` : '';
    const names = s.heard ? `<text x="${x1}" y="${st.bottomY + 66}" text-anchor="middle" font-size="16" font-weight="800" fill="#4a2f72">${ukName(a)}</text>`
      + (s.together ? '' : `<text x="${x2}" y="${st.bottomY + 66}" text-anchor="middle" font-size="16" font-weight="800" fill="#4a2f72">${ukName(b)}</text>`) : '';
    const kb = keyboard(P, {x: g.keys.x, y: g.keys.y, width: g.keys.w, height: g.keys.h, low: 60, high: 72});
    const lower = kb.centerOf(a.midi), upper = kb.centerOf(b.midi);
    const arcTop = g.keys.y - 46;
    const arc = s.heard ? `<g class="interval-bracket"><path d="M${lower} ${g.keys.y - 22} C${lower} ${arcTop}, ${upper} ${arcTop}, ${upper} ${g.keys.y - 22}" fill="none"/><text x="${(lower + upper) / 2}" y="${arcTop - 6}" text-anchor="middle">${NAMES[size][1]}</text></g>` : '';
    const ghostKey = s.ghost && s.ghost.name !== b.name ? `<circle cx="${kb.centerOf(s.ghost.midi)}" cy="${g.keys.y + (s.ghost.accidental ? g.keys.h * .5 : g.keys.h * .72)}" r="7" fill="#b08af7" opacity=".45"/>` : '';
    return materials(P) + wall(P, {width: f.W, height: g.deskTop}) + desk(P, {width: f.W, height: f.H, top: g.deskTop})
      + paperSheet(P, {x: g.sheet.x, y: g.sheet.y, width: g.sheet.w, height: g.sheet.h, rotate: 0})
      + `<g>
          <text x="${g.sheet.x + 40}" y="${g.sheet.y + 56}" class="title-text" font-size="22" fill="#4a2f72">${s.shifted ? 'Та сама відстань в іншому місці' : 'Нижній звук на місці'}</text>
          <g class="ink">${st.lines()}${trebleClef(st, st.x + 8)}${ghost}${notes}</g>${bracket}${label}${names}
        </g>`
      + pencil(P, {x: g.pencil.x, y: g.pencil.y, length: 230, angle: -8})
      + kb.svg({sounding, marked: [a.midi, b.midi], labelled: [60, 62, 64, 65, 67, 69, 71, 72]}) + ghostKey + arc;
  }
};
