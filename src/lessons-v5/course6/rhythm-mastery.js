/**
 * 6.4 «Ритмічна майстерність» (rhythm-mastery) — V5 contract LESSONS/6_4.
 * Goal: keep the pulse inside complex patterns. Explanation: the inner pulse
 * — the beats stay even while their divisions change.
 * S01: 72 BPM — eighths, a dotted quarter with an eighth, triplets, each in
 * its own beat. All patterns live on one grid of six cells a beat, so eighths
 * (cells 0, 3), triplets (0, 2, 4) and the dotted rhythm share one clock.
 * Lab: 2 against 3 (polyrhythm), then echo each division and their mix.
 * Guided: the learner taps the pulse under a mixed pattern — with the grid,
 * the grid only before the count-in, no grid. Independent: three new
 * patterns, the pulse alone (no clicks) — the inner pulse is the answer.
 * Typical error: the pulse is lost after triplets; the help «Рахуй долі, а не звуки».
 * Mission: echo two bars of mixed divisions; the misses are shown separately
 * by beat and division. Close-up: Brahms's Hungarian Dance No. 5 is not checked
 * against a score in this build — an authored dance with the same contrasts
 * over an unchanged pulse (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, makeScore, VELOCITY, CLICK_NOTE} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';
import {cellsScore} from '../../pilots-v4/kinds/pattern.js';

const ID = 'rhythm-mastery';
const C = 6;
const SCENE = 'stand';
const BPM = 72;
const PER = 6;
const T = 60 / BPM;

/* ---------------- divisions on a six-cell beat ---------------- */

const DIV = {
  Q: {cells: [1, 0, 0, 0, 0, 0], name: 'чверть'},
  E: {cells: [1, 0, 0, 1, 0, 0], name: 'восьмі'},
  T: {cells: [1, 0, 1, 0, 1, 0], name: 'тріоль'},
  D: {cells: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], name: 'пунктир'}
};
const beatsOf = list => list.reduce((n, k) => n + DIV[k].cells.length / PER, 0);
const patternOf = list => list.flatMap(k => DIV[k].cells);
/** Division name per beat (a dotted figure fills two beats). */
const namesByBeat = list => list.flatMap(k => (k === 'D' ? [DIV.D.name, DIV.D.name] : [DIV[k].name]));

const S01 = ['E', 'D', 'T'];
const PATTERNS = {
  a: ['T', 'E', 'Q', 'T'],
  b: ['D', 'T', 'E'],
  c: ['Q', 'T', 'T', 'E'],
  d: ['E', 'T', 'D'],
  e: ['T', 'Q', 'E', 'T'],
  f: ['E', 'E', 'T', 'Q'],
  g: ['T', 'D', 'E']
};

/** The pattern sounded over a quiet pulse (the listening example). */
const withPulse = (pattern, {midi = 72, pulse = true} = {}) => cellsScore(pattern, {bpm: BPM, per: PER, midi, pulse, hold: true});

/** A short label row under the cells: the division of each beat. */
const caption = list => namesByBeat(list).map((n, i) => `${i + 1}: ${n}`).join(' · ');

function cellsView(pattern, o = {}) {
  return picture({
    id: o.id ?? 'v5rm', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: o.events ?? [], title: o.title, subtitle: o.subtitle,
    cells: {pattern, per: PER, bpm: BPM, group: o.group ?? 4, hide: o.hide, taps: o.taps, tapsLabel: o.tapsLabel, offset: o.offset ?? 0, marks: o.marks, cursor: o.cursor ?? true, barEvery: o.barEvery},
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const p = patternOf(S01);
  const sc = withPulse(p);
  return story(ID, 'intro', [
    part('Чотири долі, 72 удари на хвилину. Послухай малюнок над тихим пульсом.', sc, f => cellsView(p, {frame: f}), {length: 7, tail: 1}),
    part('Восьмі, пунктир і тріоль — кожен поділ у своїй долі.', sc, f => cellsView(p, {frame: f, caption: caption(S01)}), {length: 7, tail: 1}),
    part('Звуки змінюються, а долі — ні. Рахуй долі, а не звуки.', withPulse(p), f => cellsView(p, {frame: f, caption: 'Пульс рівний: 1 · 2 · 3 · 4'}), {length: 7, tail: 1.4})
  ]);
}

/**
 * Authored dance (ля мінор, 2/4): two phrases of four bars over one pulse.
 * Bars mix eighths, triplets and the dotted figure; the second phrase answers
 * with the divisions in another order — the pulse never changes.
 */
const DANCE = {
  divisions: ['E', 'E', 'T', 'Q', 'D', 'E', 'T', 'T', 'E', 'Q', 'D', 'T', 'Q', 'Q'],
  pitches: [69, 72, 76, 74, 72, 71, 69, 71, 72, 74, 76, 77, 76, 74, 72, 74, 76, 72, 71, 69, 71, 72, 71, 69, 71, 68, 71, 69]
};
function dance() {
  const pattern = patternOf(DANCE.divisions);
  const rhythm = cellsScore(pattern, {bpm: 76, per: PER, midi: 69, pulse: false, hold: true});
  const notes = rhythm.events.filter(e => e.role === 'rhythm');
  const events = notes.map((e, i) => ({...e, notes: [DANCE.pitches[i % DANCE.pitches.length]], velocity: VELOCITY.melody, role: 'melody'}));
  const beats = pattern.length / PER, t = 60 / 76;
  for (let b = 0; b < beats; b += 2) events.push({at: b * t, duration: t * 0.9, notes: [b % 4 === 0 ? 45 : 52], velocity: 0.45, role: 'bass'});
  events.sort((a, b) => a.at - b.at);
  events.forEach((e, i) => { e.index = i; });
  return {score: makeScore(events, beats * t + 0.6), pattern};
}
function outro() {
  const {score, pattern} = dance();
  const v = (f, o = {}) => picture({id: 'v5orm', course: C, scene: 'stand', frame: f ?? null, events: score.events, title: 'Танець із тріолями', subtitle: AUTHORED,
    cells: {pattern, per: PER, bpm: 76, group: 2, barEvery: 2 * PER, cursor: Boolean(f)}, caption: o.caption});
  return story(ID, 'outro', [
    part('Навчальний танець. Послухай його цілком.', score, f => v(f), {length: 12, tail: 1.6}),
    part('Поділи змінюються з такту в такт: восьмі, тріолі, пунктир. Пульс — той самий.', null, () => v(null, {caption: 'Кожна клітинка-група — одна доля'}), {length: 8}),
    part('Почуй ще раз і тримай долю в собі.', score, f => v(f), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory ---------------- */

const TWO_THREE = {
  two: {label: 'Двійки', pattern: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], midi: 60, after: 'Дві рівні восьмі на кожну долю.'},
  three: {label: 'Тріолі', pattern: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], midi: 79, after: 'Три рівні звуки на ту саму долю — трохи щільніше.'},
  both: {label: 'Разом: 2 проти 3', after: 'Двійки внизу, тріолі вгорі: збігаються лише на початку долі.'}
};
function twoThree(id) {
  if (id !== 'both') return withPulse(TWO_THREE[id].pattern, {midi: TWO_THREE[id].midi});
  const a = cellsScore(TWO_THREE.two.pattern, {bpm: BPM, per: PER, midi: 60, hold: true}), b = cellsScore(TWO_THREE.three.pattern, {bpm: BPM, per: PER, midi: 79, pulse: false, hold: true});
  const events = [...a.events, ...b.events].sort((x, y) => x.at - y.at).map((e, i) => ({...e, index: i}));
  return makeScore(events, Math.max(a.duration, b.duration));
}

const LAB = [
  {
    id: 'RM-L1', kind: 'explore', need: 3,
    title: 'Два проти трьох.',
    lead: 'Та сама доля, різні поділи. Послухай кожен, а потім разом.',
    prompt: 'Почни з двійок.',
    options: Object.entries(TWO_THREE).map(([id, o]) => ({id, label: o.label, after: o.after, build: () => twoThree(id)})),
    picture: (api, frame, {choice}) => {
      if (!choice) return cellsView(TWO_THREE.two.pattern, {hide: true, group: 2, caption: 'Дві долі'});
      if (choice === 'both') return cellsView([1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0], {frame, group: 2, caption: 'Разом: спільний лише перший удар долі'});
      return cellsView(TWO_THREE[choice].pattern, {frame, group: 2, caption: TWO_THREE[choice].label});
    }
  },
  {
    id: 'RM-L2', kind: 'echo', pattern: patternOf(['E', 'T']), per: PER, bpm: BPM, grid: 'show', course: C, scene: SCENE, group: 2,
    title: 'Повтори кожен поділ.',
    lead: 'Перша доля — дві восьмі, друга — тріоль. Послухай і відстукай кожен звук.',
    explain: r => (r.good ? 'Обидва поділи на місці, а доля не змінилася.' : 'Тріоль — три звуки на ту саму долю, що й дві восьмі. Не поспішай на третьому.')
  },
  {
    id: 'RM-L3', kind: 'echo', pattern: patternOf(S01), per: PER, bpm: BPM, grid: 'count', course: C, scene: SCENE, group: 4,
    title: 'Тепер поєднай без зміни пульсу.',
    lead: 'Восьмі, пунктир, тріоль. Після відліку сітка ховається — тримай долі в собі.',
    explain: r => (r.good ? 'Три різні поділи — і рівний пульс під ними.' : 'Після пунктиру тріоль приходить точно на четверту долю. Рахуй долі, а не звуки.')
  }
];

/* ---------------- practice: the pulse under a pattern ---------------- */

/** Count-in (4 clicks), then the pattern alone; the learner taps every beat (targets: the beats). */
function pulseRun(list, {clicks = false} = {}) {
  const pattern = [...patternOf(list), ...patternOf(list)];
  const beats = pattern.length / PER;
  const events = [];
  for (let b = 0; b < 4; b++) events.push({at: b * T, duration: 0.08, notes: [CLICK_NOTE], velocity: b === 0 ? 0.62 : 0.48, role: 'beat'});
  const rhythm = cellsScore(pattern, {bpm: BPM, per: PER, midi: 72, pulse: false, hold: true});
  events.push(...rhythm.events.map(e => ({...e, at: e.at + 4 * T})));
  if (clicks) for (let b = 0; b < beats; b++) events.push({at: (4 + b) * T, duration: 0.06, notes: [CLICK_NOTE], velocity: 0.16, role: 'beat'});
  events.sort((a, b) => a.at - b.at);
  const targets = Array.from({length: beats}, (_, b) => (4 + b) * T);
  return {score: makeScore(events, (4 + beats + 0.5) * T), T, countIn: 4, targets, pattern};
}

const GUIDE = [
  {lead: 'Сітка показує долі. Натискай на кожну долю — не на звуки.', grid: 'show', clicks: true},
  {lead: 'Сітку видно до відліку. Далі тримай долі в собі.', grid: 'count', clicks: false},
  {lead: 'Без сітки й без клацань: лише малюнок і твій пульс.', grid: 'none', clicks: false}
];

function item(id, list, {graded, mode: m}) {
  const opts = {clicks: graded ? false : m.clicks};
  const run = () => pulseRun(list, opts);
  const pattern = run().pattern;
  return {
    id, kind: 'tap', graded,
    title: 'Тримай пульс під малюнком.',
    lead: graded ? 'Новий малюнок, вісім доль. Натискай на кожну долю. Зараховується перша спроба.' : m.lead,
    run,
    explain: r => (r?.good ? 'Пульс рівний, хоч поділи змінювалися.' : 'Рахуй долі, а не звуки: тріолі й пунктир не змінюють довжини долі.'),
    art: (api, frame, {result, running}) => {
      const tapping = frame && frame.name === 'tap';
      const counting = tapping && frame.time < 4 * T;
      const hide = graded || m.grid === 'none' ? !result || running : m.grid === 'count' ? tapping && !counting : false;
      const taps = !running && result ? {list: result.taps.map(x => x - 4 * T), matched: (result.matched ?? []).map(x => x.tap - 4 * T)} : null;
      // Beat cells (one per beat) above the pattern would crowd the page: the taps sit over the pattern cells.
      return cellsView(pattern, {frame: tapping ? {...frame, time: frame.time - 4 * T} : null, hide, taps, tapsLabel: 'Твій пульс', group: 4, barEvery: 4 * PER,
        caption: counting ? 'Відлік: 1 · 2 · 3 · 4' : hide && tapping ? 'Сітка схована: тримай долі' : result ? caption([...list, ...list]) : 'Натискай на кожну долю'});
    }
  };
}

const guided = p => p.guided.map((list, i) => item('RM-G' + (i + 1), PATTERNS[list], {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((list, i) => item('RM-I0' + (i + 1), PATTERNS[list], {graded: true, mode: {}}));

/* ---------------- mission: echo two bars, misses by beat ---------------- */

/** Two bars of 2/4 with mixed divisions (four beats). */
const MISSION = {
  m1: ['T', 'E', 'D'],
  m2: ['E', 'T', 'T', 'Q'],
  m3: ['D', 'T', 'E'],
  m4: ['Q', 'E', 'T', 'E']
};

function report(list) {
  const names = namesByBeat(list);
  return (r) => {
    if (!r) return '';
    const got = new Set((r.matched ?? []).map(m => m.expected.toFixed(4)));
    const misses = (r.expected ?? []).filter(t => !got.has(t.toFixed(4)));
    if (!misses.length) return r.extras ? `Пропусків немає. Зайвих натискань: ${r.extras}.` : 'Пропусків немає: кожен звук на місці.';
    const beats = [...new Set(misses.map(t => Math.floor(t / T - 4 + 1e-6)))].sort((a, b) => a - b);
    return `Пропуски: ${beats.map(b => `доля ${b + 1} (${names[b]})`).join(', ')}.`;
  };
}

function mission(p) {
  return p.mission.map((key, i) => {
    const list = MISSION[key];
    return {
      id: `RM-M${i + 1}`, kind: 'echo', graded: true, pattern: patternOf(list), per: PER, bpm: BPM, grid: 'count', course: C, scene: 'table', group: 2,
      title: i === 0 ? 'Відтвори два такти.' : 'Ще два такти, інший порядок.',
      lead: 'Змішані поділи на рівному пульсі. Послухай, а після відліку відстукай кожен звук. Пропуски покажемо окремо.',
      report: report(list)
    };
  });
}

/* ---------------- plan ---------------- */

export function plan(seed) {
  const {shuffle} = picker(seed, 0x64a);
  const keys = shuffle(Object.keys(PATTERNS));
  return {
    guided: keys.slice(0, 3),
    items: keys.slice(3, 6),
    mission: shuffle(Object.keys(MISSION)).slice(0, 2)
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'rhythm', practiceLabel: 'пульс у складних малюнках', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Танець із тріолями', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Почути два проти трьох і повторити кожен поділ, а потім їх поєднання.',
    guided: 'Тримати пульс під малюнком, коли сітка зникає.',
    independent: 'Три нові малюнки: лише твій внутрішній пульс.',
    mission: 'Відтворити два такти зі змішаними поділами.',
    outro: 'Почути танець, де поділи змінюються, а пульс — ні.'
  },
  help: {
    default: 'Рахуй долі, а не звуки. Тріоль і дві восьмі займають ту саму долю.',
    mission: 'Рахуй долі, а не звуки: спершу знайди, де кожна доля починається.'
  },
  adviceWeak: 'Порада: відстукуй долю ногою, а поділи — рукою; після тріолей не поспішай.'
});
