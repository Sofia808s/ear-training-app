/**
 * 2.10 «Місія: відстань і час» (distance-mission) — V5 contract LESSONS/2_10.
 * Goal: combine intervals, memory and rhythm. Distance, order and time are
 * different sides of one musical pattern.
 * Composition: a restoration desk — a damaged manuscript whose missing notes
 * and missing rhythm are restored one at a time.
 *
 * Laboratory: name the interval of a known pair, restore one sound, check the
 * rhythm separately. Guided: one interval (one gap) at a time. Independent:
 * mixed phrases with two gaps. Mission: «restoration» of a new phrase — two
 * missing sounds and one rhythm fragment.
 * Typical error: a hasty answer before the sound ends; answers unlock after listening.
 */
import {defineLesson} from '../define.js';
import {line, picker} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';
import {ivScore, ivView, IV} from '../intervals.js';

const ID = 'distance-mission';
const C = 2;
const SCENE = 'table';
const BPM = 80;

/** Brackets between neighbouring notes with interval names (shown after a right check). */
const spansOf = notes => notes.slice(1).map((m, i) => ({a: i, b: i + 1, label: IV[Math.abs(m - notes[i])]?.short ?? ''})).filter(s => s.label && s.label !== 'ч.1');
const sheet = (notes, frame, {hole = -1, brackets = false, caption = ''} = {}) => {
  // An erased note is a rest on the old manuscript: its place is kept, its pitch is not shown.
  const sc = line(notes.map((m, i) => [i === hole ? null : m, i === notes.length - 1 ? 2 : 1]));
  return picture({
    id: 'v5dm', course: C, scene: SCENE, frame, events: sc.events, pencil: true,
    staff: {events: sc.events, meter: [notes.length + 1, 4], bars: 1, showMeter: false, names: true,
      brackets: brackets ? spansOf(notes) : []},
    caption
  });
};

/* ---------------- stories ---------------- */

function intro() {
  const notes = [60, 64, 65, 67];
  const sc = line([60, 64, 65, [67, 2]]);
  const gap = line([60, 64, [null, 1], [67, 2]]);
  return story(ID, 'intro', [
    part('На реставраційному столі — стара мелодія: До, Мі, Фа, Соль.', sc, f => sheet(notes, f), {length: 6}),
    part('Між звуками — відстані: терція, секунда, секунда.', sc, f => sheet(notes, f, {brackets: true}), {length: 7}),
    part('Один звук стерся. Відстань від сусідів допоможе його знайти.', gap, f => sheet(notes, f, {hole: 2, caption: 'Третій звук стерся'}), {length: 7}),
    part('А ритм — окрема сторона зразка. Його відновлюють окремо.', cellsScore([1, 0, 1, 1, 1, 0, 0, 0], {bpm: BPM, per: 2}), f => picture({id: 'v5dmr', course: C, scene: SCENE, frame: f, events: cellsScore([1, 0, 1, 1, 1, 0, 0, 0], {bpm: BPM, per: 2}).events, cells: {pattern: [1, 0, 1, 1, 1, 0, 0, 0], per: 2, bpm: BPM}}), {length: 6})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('furElise');
  const ev = score.events;
  const thirds = meta.thirds.map(t => ({a: t.from, b: t.to, label: t.label, below: true}));
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен, WoO 59',
    score: {...score, events: ev.filter(e => e.staff === 'treble')}, staff: {events: ev.filter(e => e.staff === 'treble'), meter: meta.meter, fifths: meta.fifths, pickup: meta.pickup},
    listen: 'Послухай знайомий початок «До Елізи».',
    feature: {
      text: 'Тепер ти чуєш його складники: секунди на початку, далі терції.',
      staff: {brackets: [{a: 0, b: 1, label: 'м.2'}, {a: 2, b: 3, label: 'м.2'}, ...thirds]},
      caption: 'Мі–Ре♯ — мала секунда; Сі–Ре, До–Ля — малі терції; До–Мі — велика.'
    },
    again: 'Почуй цілком: відстані, порядок і ритм разом.'
  });
}

/* ---------------- laboratory ---------------- */

const record = (id, target, given, o) => ({
  id, kind: 'record', target, given, spans: notes => spansOf(notes), ...o,
  explain: (api, r) => (r.allRight ? `Відновлено: ${target.map((m, i) => (given.includes(i) ? null : i + 1)).filter(Boolean).join(' і ')} — правильно. Дужки показують відстані.` : 'Не все збіглося. Порівняй відстань від сусіднього звука — дужка підкаже.')
});

const LAB = [
  {
    id: 'DM-L1', kind: 'choice', neutral: true, title: 'Яка відстань між першими звуками?',
    lead: 'До → Мі. Вибери інтервал.',
    listen: {label: 'Послухати пару', build: () => ivScore(60, 64)},
    options: [{id: 2, label: 'Секунда'}, {id: 4, label: 'Терція'}, {id: 5, label: 'Кварта'}], answer: 4,
    explain: () => 'До–Мі: велика терція. Між ними поміщається Ре.',
    art: (api, frame, {answered}) => (answered ? ivView(60, 64, {names: true, label: 'в.3', scene: SCENE}) : picture({id: 'v5dmn', course: C, scene: SCENE, frame, neutral: 'Два звуки'}))
  },
  record('DM-L2', [60, 64, 65, 67], [0, 1, 3], {
    title: 'Віднови стертий звук.',
    lead: 'Третій звук стерся. Він на крок вище за Мі.'
  }),
  {
    id: 'DM-L3', kind: 'echo', pattern: [1, 0, 1, 1, 1, 0, 0, 0], bpm: BPM, grid: 'show', scene: SCENE,
    title: 'Тепер перевір ритм окремо.',
    lead: 'Ритм тієї самої мелодії. Послухай і відстукай.'
  }
];

/* ---------------- practice ---------------- */

const guided = p => p.guided.map((t, i) => record('DM-G' + (i + 1), t.notes, t.given, {
  title: 'Віднови один звук.',
  lead: i === 0 ? `Пропущено звук ${t.hole + 1}. ${t.hint}` : i === 1 ? `Пропущено звук ${t.hole + 1}. Слухай відстань від сусіда.` : `Пропущено звук ${t.hole + 1}.`
}));

const independent = p => p.items.map((t, i) => ({
  ...record('DM-I0' + (i + 1), t.notes, t.given, {
    title: 'Віднови два стерті звуки.',
    lead: 'Зараховується перша перевірка.'
  }),
  graded: true
}));

/* ---------------- mission: the restoration ---------------- */

function mission(p) {
  const m = p.mission;
  return [
    {
      ...record('DM-M1', m.notes, m.given, {title: 'Реставрація: два стерті звуки.', lead: 'Нова фраза зі знайомих інтервалів. Віднови обидва пропуски.'}),
      graded: true
    },
    {
      id: 'DM-M2', kind: 'pattern', mode: 'dictation', graded: true, bpm: BPM, per: 2, cells: 8, group: 4,
      target: m.rhythm, start: [...m.rhythm.slice(0, 4), 0, 0, 0, 0],
      title: 'Реставрація: ритм другої половини.',
      lead: 'Перша половина такту збереглася. Віднови другу.',
      hint: 'Заповни клітинки, де звучить звук, у другій половині такту.',
      picture: (api, frame, {result}) => picture({id: 'v5dmp', course: C, scene: SCENE, frame, events: cellsScore(m.rhythm, {bpm: BPM, per: 2}).events,
        cells: {pattern: result ? m.rhythm : [...m.rhythm.slice(0, 4), 0, 0, 0, 0], per: 2, bpm: BPM}, caption: result ? 'Відновлений ритм' : 'Друга половина стерлася'})
    }
  ];
}

/* ---------------- plan ---------------- */

const KEYS = [60, 62, 64, 65, 67, 69, 71, 72];
const NAMES = {2: 'секунду', 4: 'терцію', 5: 'кварту', 7: 'квінту'};

/** A phrase on C4–C5 white keys of 5 notes with moves of a second to a fifth. */
function phrase(r) {
  for (;;) {
    let k = Math.floor(r() * 5);
    const notes = [KEYS[k]];
    for (let i = 0; i < 4; i++) {
      const step = [1, 1, 2, 2, 3, 4][Math.floor(r() * 6)] * (r() < 0.5 ? 1 : -1);
      k = Math.max(0, Math.min(7, k + step));
      notes.push(KEYS[k]);
    }
    if (new Set(notes).size >= 4 && notes.slice(1).every((m, i) => m !== notes[i])) return notes;
  }
}

const RHYTHMS = [[1, 0, 1, 1, 1, 0, 1, 0], [1, 1, 1, 0, 1, 0, 1, 1], [1, 0, 1, 0, 1, 1, 1, 0], [1, 1, 1, 0, 1, 1, 1, 0]];

export function plan(seed) {
  const {r, pick} = picker(seed, 0x2aa);
  const guided = [1, 2, 3].map(hole => {
    const notes = phrase(r);
    const d = Math.abs(notes[hole] - notes[hole - 1]);
    return {notes, hole, given: notes.map((_, i) => i).filter(i => i !== hole),
      hint: `Від попереднього звука — ${NAMES[d] ?? 'знайома відстань'} ${notes[hole] > notes[hole - 1] ? 'вгору' : 'вниз'}.`};
  });
  const gaps = () => { const a = 1 + Math.floor(r() * 3); return [a, a + 1 + Math.floor(r() * (4 - a))]; };
  const items = [0, 1, 2].map(() => { const notes = phrase(r); const g = gaps(); return {notes, given: notes.map((_, i) => i).filter(i => !g.includes(i))}; });
  const mNotes = phrase(r), mg = gaps();
  return {guided, items, mission: {notes: mNotes, given: mNotes.map((_, i) => i).filter(i => !mg.includes(i)), rhythm: pick(RHYTHMS)}};
}

export default defineLesson({
  id: ID, course: C, skill: 'intervals', practiceLabel: 'реставрація мелодій', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'До Елізи', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Назвати відстань, відновити звук і окремо перевірити ритм.',
    guided: 'Відновлювати по одному звуку за відстанню від сусіда.',
    independent: 'Три фрази з двома пропусками. Зараховується перша перевірка.',
    mission: 'Відреставрувати нову фразу: два звуки й ритм.',
    outro: 'Почути секунди й терції в «До Елізи».'
  },
  help: {
    default: 'Яка дужка тут найширша? Порівнюй відстань від сусіднього звука, а не саму висоту.',
    mission: 'Спершу дослухай до кінця. Потім відновлюй по одному пропуску.'
  },
  adviceWeak: 'Порада: перед відповіддю дослухай фразу до кінця й заспівай пропущене місце.'
});

