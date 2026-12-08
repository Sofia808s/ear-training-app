/**
 * 5.7 «Ритмічний диктант» (rhythmic-dictation) — V5 contract LESSONS/5_7.
 * Goal: restore sounds and rests without a model. Explanation: first the
 * pulse, then the places where sounds begin. S01: 80 BPM, onsets 0, 1, 1.5,
 * 3 in four beats. Typical error: skipping the rests — every written cell
 * row is also shown as notes and rests, so a missing rest is visible.
 * Composition: a copybook — the cells above, the same rhythm in note values
 * below (notes and rests), drawn from one event list.
 *
 * Close-up: «Щедрик» already closes 1.5 (№5) and another folk song with an
 * ostinato is not chosen, so the close-up is an authored ostinato song
 * (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';

const ID = 'rhythmic-dictation';
const C = 5;
const SCENE = 'desk';
const BPM = 80;

/**
 * Cells (two per beat) → note values with rests: a sound lasts until the next
 * sound, but never past the end of its beat; the gaps are rests.
 */
export function cellsToLine(pattern, {midi = 67} = {}) {
  const items = [];
  let i = 0;
  while (i < pattern.length) {
    if (pattern[i]) {
      let k = i + 1;
      const beatEnd = i % 2 === 0 ? i + 2 : i + 1;
      while (k < pattern.length && !pattern[k] && k < beatEnd) k++;
      items.push([midi, (k - i) / 2]);
      i = k;
    } else {
      let k = i + 1;
      while (k < pattern.length && !pattern[k] && (k % 2 !== 0)) k++;
      items.push([null, (k - i) / 2]);
      i = k;
    }
  }
  return items;
}

/** The rhythm as notes; an empty row (nothing written yet) is a staff without notes. */
const notesOf = pattern => (pattern.some(Boolean) ? line(cellsToLine(pattern), {bpm: BPM}) : {events: [], duration: pattern.length / 2 * 60 / BPM});
const sound = (pattern, o = {}) => cellsScore(pattern, {bpm: BPM, per: 2, midi: 67, pulse: true, ...o});

function copybook(pattern, frame, o = {}) {
  const sc = notesOf(pattern);
  const beats = pattern.length / 2;
  return picture({
    id: o.id ?? 'v5rd', course: C, scene: o.scene ?? SCENE, frame: frame && frame.time >= 0 ? frame : null, events: sc.events, title: o.title,
    cells: o.cells === false ? null : {pattern, per: 2, bpm: BPM, barEvery: beats > 4 ? 8 : 0, marks: o.marks, hide: o.hideCells, cursor: Boolean(frame && frame.time >= 0)},
    staff: o.staff === false ? null : {events: sc.events, meter: [4, 4], bars: Math.ceil(beats / 4), hide: o.hideNotes, clef: 'treble'},
    caption: o.caption ?? ''
  });
}

/* ---------------- stories ---------------- */

const S01 = [1, 0, 1, 1, 0, 0, 1, 0];

function intro() {
  const sc = sound(S01);
  return story(ID, 'intro', [
    part('Спершу пульс: чотири рівні кроки.', sound([0, 0, 0, 0, 0, 0, 0, 0]), f => copybook([0, 0, 0, 0, 0, 0, 0, 0], f, {staff: false}), {length: 6}),
    part('Тепер — де починаються звуки: на «раз», на «два», на «і» й на «чотири».', sc, f => copybook(S01, f, {staff: false}), {length: 7}),
    part('Той самий ритм у знаках: чверть, дві восьмі, пауза, чверть.', sc, f => copybook(S01, f, {caption: 'Третя доля — пауза: її теж записують'}), {length: 8})
  ]);
}

/** Authored ostinato song: the ostinato (low) under a melody (high), four bars. */
const OST = [1, 0, 1, 1, 1, 0, 0, 0];
function song() {
  const ost = line([...cellsToLine(OST, {midi: 50}), ...cellsToLine(OST, {midi: 50}), ...cellsToLine(OST, {midi: 50}), ...cellsToLine(OST, {midi: 50})], {bpm: BPM, velocity: 0.5, role: 'bass'});
  const mel = line([[62, 1], [65, 1], [69, 2], [67, 1], [65, 1], [64, 2], [62, 1], [64, 1], [65, 1], [67, 1], [69, 2], [62, 2]], {bpm: BPM});
  const events = [...ost.events.map(e => ({...e, staff: 'ost'})), ...mel.events.map(e => ({...e, staff: 'mel'}))].sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return {score: {events, duration: Math.max(ost.duration, mel.duration)}, ost: events.filter(e => e.staff === 'ost'), mel: events.filter(e => e.staff === 'mel')};
}

function outro() {
  const {score, ost, mel} = song();
  const base = {id: 'v5ord', course: C, scene: 'stand', title: 'Пісня з остинато', subtitle: AUTHORED};
  const minis = () => ({followFrame: true, items: [
    {label: 'Мелодія', events: mel, meter: [4, 4], bars: 4, line: false},
    {label: 'Остинато (повторюється)', events: ost, meter: [4, 4], bars: 4, clef: 'bass', line: false}
  ]});
  return story(ID, 'outro', [
    part('Навчальна пісня. Під мелодією весь час звучить один ритм.', score, f => picture({...base, frame: f, events: score.events, minis: minis()}), {length: 12, tail: 1.6}),
    part('Остинато — повторюваний ритм: чверть, дві восьмі, чверть, пауза.', null, () => picture({...base, events: [],
      cells: {pattern: OST, per: 2, bpm: BPM, cursor: false}, staff: {events: notesOf(OST).events, meter: [4, 4], bars: 1}, caption: 'Пауза на четвертій долі — частина ритму'}), {length: 8}),
    part('Почуй ще раз і порахуй, скільки разів повториться остинато.', score, f => picture({...base, frame: f, events: score.events, minis: minis()}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const LAB = [
  {
    id: 'RD-L1', kind: 'pattern', mode: 'edit', bpm: BPM, per: 2, start: [1, 0, 1, 0, 1, 0, 1, 0],
    title: 'Збудуй ритм із клітинок.',
    lead: 'Додай звук на «і» й зроби одну долю тихою. Під клітинками з’являться знаки.',
    prompt: 'Торкнися клітинок, потім послухай.',
    after: (api, pattern) => {
      const items = cellsToLine(pattern);
      const rests = items.filter(([m]) => m === null).length;
      return `У знаках: ${items.map(([m, q]) => (m === null ? (q >= 1 ? 'пауза-чверть' : 'пауза-восьма') : q >= 1 ? 'чверть' : 'восьма')).join(', ')}.${rests ? '' : ' Пауз поки немає.'}`;
    },
    picture: (api, frame, {pattern}) => copybook(pattern, frame, {caption: 'Клітинки вгорі, ті самі звуки знаками внизу'})
  },
  {
    id: 'RD-L2', kind: 'pattern', mode: 'dictation', bpm: BPM, per: 2, cells: 8, group: 4, target: S01,
    title: 'Перший диктант: чотири долі.',
    lead: 'Послухай ритм, познач клітинки зі звуками. Спершу пульс, потім місця звуків.',
    explain: (api, r) => (r.correct ? 'Так: звуки на 1, 2, «і» та 4, а третя доля — пауза.' : 'Порахуй пульс уголос і познач лише ті місця, де звук починається.'),
    picture: (api, frame, {pattern, result}) => copybook(pattern, frame, {cells: false, hideNotes: !result, caption: result ? '' : 'Знаки з’являться після перевірки'})
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Пульс звучить, пульсові риски видно. Запиши ритм.', pulse: true},
  {lead: 'Пульс звучить тихо. Рахуй долі самостійно.', pulse: true},
  {lead: 'Без пульсу: тримай його про себе.', pulse: false}
];

function dictation(id, target, {graded, mode}) {
  return {
    id, kind: 'pattern', mode: 'dictation', graded, bpm: BPM, per: 2, cells: target.length, group: 4, target, pulse: mode.pulse,
    title: 'Запиши ритм на два такти.',
    lead: graded ? 'Новий малюнок. Зараховується перша перевірка.' : mode.lead,
    hint: 'Скільки звуків на першу долю? Пауза — це клітинки без звуку.',
    explain: (api, r) => {
      if (r.correct) return 'Ритм записано правильно — разом із паузами.';
      const missedRest = target.some((v, i) => !v && api.local.pattern?.[i]);
      return missedRest ? 'Де пауза, клітинки мають лишитися порожніми. Позначені — виправ.' : `Правильно ${r.right} із ${r.total} клітинок. Позначені — послухай ще раз.`;
    },
    picture: (api, frame, {pattern, result}) => copybook(result ? target : pattern, frame, {cells: false, hideNotes: !result, caption: result ? 'Правильний запис' : ''})
  };
}

const guided = p => p.guided.map((t, i) => dictation('RD-G' + (i + 1), t, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((t, i) => dictation('RD-I0' + (i + 1), t, {graded: true, mode: {pulse: false}}));

/* ---------------- mission: an ostinato ---------------- */

const OSTINATI = [
  {title: 'Остинато барабана', cells: [1, 0, 1, 1, 1, 0, 0, 0]},
  {title: 'Остинато бубна', cells: [1, 1, 1, 0, 1, 0, 0, 0]},
  {title: 'Остинато кроків', cells: [1, 0, 0, 0, 1, 1, 1, 0]}
];

function ostinatoStep(id, o) {
  const target = [...o.cells, ...o.cells];
  const mel = line([[62, 1], [65, 1], [69, 2], [67, 1], [65, 1], [64, 2]], {bpm: BPM});
  const ost = cellsScore(target, {bpm: BPM, per: 2, midi: 50, pulse: false});
  const both = {events: [...ost.events.map(e => ({...e, velocity: 0.7})), ...mel.events.map(e => ({...e, velocity: 0.35}))].sort((a, b) => a.at - b.at), duration: Math.max(ost.duration, mel.duration)};
  both.events.forEach((e, i) => { e.index = i; });
  return {
    id, kind: 'pattern', mode: 'dictation', graded: true, bpm: BPM, per: 2, cells: 16, group: 4, target, pulse: false,
    source: () => both, targetLabel: 'Послухати пісню',
    title: `${o.title}: запиши ритм`,
    lead: 'Мелодія звучить зверху, а внизу повторюється ритм. Запиши два такти нижнього ритму.',
    hint: 'Слухай низький звук: він повторює той самий такт двічі.',
    explain: (api, r) => (r.correct ? 'Так: один такт ритму, повторений двічі — це остинато.' : 'Обидва такти однакові. Порівняй позначені клітинки й послухай ще раз.'),
    picture: (api, frame, {pattern, result}) => copybook(result ? target : pattern, null, {cells: false, hideNotes: !result, title: o.title, caption: result ? 'Два однакові такти' : 'Знаки з’являться після перевірки'})
  };
}

const mission = p => p.mission.map((k, i) => ostinatoStep(`RD-M${i + 1}`, OSTINATI[k]));

/* ---------------- plan ---------------- */

const BEAT = {q: [1, 0], ee: [1, 1], r: [0, 0]};
function twoBars(r) {
  for (let guard = 0; guard < 200; guard++) {
    const beats = Array.from({length: 8}, (_, b) => (b === 0 ? (r() < 0.5 ? 'q' : 'ee') : ['q', 'ee', 'r', 'q'][Math.floor(r() * 4)]));
    const rests = beats.filter(b => b === 'r').length, ee = beats.filter(b => b === 'ee').length;
    if (rests >= 1 && rests <= 3 && ee >= 2 && beats[7] !== 'ee') return beats.flatMap(b => BEAT[b]);
  }
  return [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0];
}

export function plan(seed) {
  const {r, shuffle} = picker(seed, 0x57f);
  return {
    items: [twoBars(r), twoBars(r), twoBars(r)],
    guided: [twoBars(r), twoBars(r), twoBars(r)],
    mission: shuffle([0, 1, 2]).slice(0, 2)
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'ритмічний диктант', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Пісня з остинато', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Збудувати ритм із клітинок і побачити його в нотних знаках.',
    guided: 'Записувати ритм, коли звучний пульс зникає.',
    independent: 'Три нові ритми на два такти. Зараховується перша перевірка.',
    mission: 'Записати ритм остинато під мелодією.',
    outro: 'Почути остинато — ритм, що повторюється під піснею.'
  },
  help: {
    default: 'Скільки звуків на першу долю? Спершу пульс, потім місця звуків.',
    mission: 'Слухай лише низький звук і рахуй долі: такт повторюється.'
  },
  adviceWeak: 'Порада: рахуй долі вголос і познач спершу звуки на долях, потім — на «і».'
});
