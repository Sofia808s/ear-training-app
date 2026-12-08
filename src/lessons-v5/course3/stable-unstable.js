/**
 * 3.2 «Стійкі й нестійкі звуки» (stable-unstable) — V5 contract LESSONS/3_2.
 * Goal: tell stable degrees of a major key (I, III, V rest) from unstable ones
 * (II, IV, VI, VII lean towards them).
 * Composition: three lit points around the tonal centre — a ladder of degrees
 * whose stable steps are warmer, the staff above it.
 *
 * Every example first states the key with a quiet cadence. Stability is not
 * «the last note»: endings on III and V are stable too, and the independent
 * set changes keys so the answer never rests on absolute pitch.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, compare, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {degrees, inKey, cadence, degreeMidi, fifthsOf, keyName, isStable} from '../tonal.js';

const ID = 'stable-unstable';
const C = 3;
const SCENE = 'window';
const OPTIONS = [{id: 'stable', label: 'Спокій: стійкий'}, {id: 'unstable', label: 'Очікування: нестійкий'}];
const STABLE_MARKS = {1: 'stable', 3: 'stable', 5: 'stable', 8: 'stable'};

/** Staff of the melody (events with degree) plus the ladder of degrees. */
function view(sc, tonic, {frame = null, marks = null, numbers = true, staff = true, caption = '', id = 'v5su'} = {}) {
  const mel = sc.events.filter(e => e.degree !== undefined);
  return picture({
    id, course: C, scene: SCENE, frame, events: sc.events,
    staff: staff ? {events: mel, meter: [Math.max(4, Math.ceil(mel.at(-1).q + mel.at(-1).qd)), 4], bars: 1, showMeter: false, fifths: fifthsOf(tonic)} : null,
    ladder: {count: 8, marks: marks ?? {}, hideNumbers: !numbers, names: {1: nameOf(tonic)}},
    caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const t = 60;
  const stable = inKey(degrees([1, 3, [5, 2]], t), t);
  const unstable = inKey(degrees([2, 4, [7, 2]], t), t);
  return story(ID, 'intro', [
    part('Спершу акорди називають тоніку: До.', cadence(t), f => view(degrees([[1, 2]], t), t, {frame: f, staff: false, marks: {1: 'stable'}}), {length: 5}),
    part('До, Мі, Соль — звуки, на яких можна спочити. Вони *стійкі*.', stable, f => view(stable, t, {frame: f, marks: STABLE_MARKS}), {length: 8}),
    part('Ре, Фа, Сі — *нестійкі*: після них хочеться продовження.', unstable, f => view(unstable, t, {frame: f, marks: STABLE_MARKS}), {length: 8}),
    part('Сі тягнеться до До — і напруга знімається.', inKey(degrees([7, [8, 2]], t), t), f => view(inKey(degrees([7, [8, 2]], t), t), t, {frame: f, marks: STABLE_MARKS}), {length: 7}),
    part('Стійкість — це не «остання нота», а спокій після неї.', null, () => view(degrees([1, 3, 5, [8, 2]], t), t, {marks: STABLE_MARKS}), {length: 5})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 96});
  const ev = score.events;
  const end1 = 14, end2 = ev.length - 1;
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен, ре мажор',
    score, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай тему «Оди до радості» до кінця.',
    feature: {
      text: 'Перше речення зупиняється на Мі — нестійко. Друге — на тоніці Ре.',
      staff: {marks: {[end1]: 'focus', [end2]: 'focus'}, brackets: [{a: end1, b: end1, label: 'II — чекає'}, {a: end2, b: end2, label: 'I — спокій'}]},
      caption: 'Тому після першого речення мелодія мусить продовжитися.'
    },
    again: 'Почуй ще раз: питання — і спокійна відповідь.'
  });
}

/* ---------------- laboratory ---------------- */

const RUN = [1, 2, 3, 4, 5, 4, 3];
const STOPS = {
  d1: {label: 'Зупини на До (I)', end: 1, after: 'На До фраза спочиває. Це тоніка — найстійкіший звук.'},
  d2: {label: 'Зупини на Ре (II)', end: 2, after: 'На Ре фраза ніби питає: хочеться ще одного кроку вниз.'},
  d5: {label: 'Зупини на Соль (V)', end: 5, after: 'Соль теж стійкий: зупинка спокійна, хоч і не така остаточна.'},
  d7: {label: 'Зупини на Сі (VII)', end: 7, after: 'Сі гостро тягнеться вгору до До. Нестійкий.'}
};
const phraseTo = o => degrees([...RUN, [o.end, 2]], 60);

const RESOLVE = {
  si: {label: 'Сі → До', list: [7, [8, 2]], after: 'Сі → До: найсильніше тяжіння, на пів тону вгору.'},
  re: {label: 'Ре → До', list: [2, [1, 2]], after: 'Ре → До: крок униз, і настає спокій.'},
  fa: {label: 'Фа → Мі', list: [4, [3, 2]], after: 'Фа → Мі: нестійкий звук сходить на стійкий сусідній.'}
};

const LAB = [
  {
    id: 'SU-L1', kind: 'explore', need: 3,
    title: 'Зупини фразу на різних звуках.',
    lead: 'Тоніка — До. Обери, де зупинитися, і послухай.',
    prompt: 'Почни із зупинки на До.',
    options: Object.entries(STOPS).map(([id, o]) => ({id, label: o.label, build: () => inKey(phraseTo(o), 60), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = STOPS[choice ?? 'd1'];
      const sc = inKey(phraseTo(o), 60);
      return view(sc, 60, {frame, marks: choice ? {[o.end]: isStable(o.end) ? 'stable' : 'focus', 1: 'stable'} : {1: 'stable'}});
    }
  },
  {
    id: 'SU-L2', kind: 'explore', need: 3,
    title: 'Почуй, куди тягнуться нестійкі.',
    lead: 'Кожен нестійкий звук має свою стійку сусідку.',
    prompt: 'Почни із Сі → До.',
    options: Object.entries(RESOLVE).map(([id, o]) => ({id, label: o.label, build: () => inKey(degrees(o.list, 60), 60), after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = RESOLVE[choice ?? 'si'];
      return view(inKey(degrees(o.list, 60), 60), 60, {frame, marks: STABLE_MARKS, id: 'v5sur'});
    }
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Тоніку позначено на драбині, звуки світяться.', marks: {1: 'stable'}, numbers: true},
  {lead: 'Тоніку позначено, номерів немає.', marks: {1: 'stable'}, numbers: false},
  {lead: 'Лише слухом. Драбина з’явиться після відповіді.', hide: true}
];

const KEYS = {C: 60, G: 67, F: 65, D: 62, A: 57, Bb: 58};

function endItem(id, it, {graded, mode}) {
  const t = KEYS[it.key];
  const sc = inKey(degrees([...it.body, [it.end, 2]], t), t);
  const answer = isStable(it.end) ? 'stable' : 'unstable';
  const endName = nameOf(degreeMidi(t, it.end));
  return {
    id, kind: 'choice', graded, title: 'Фраза зупинилася стійко чи нестійко?',
    lead: graded ? `${keyName(t)}. Зараховується перша відповідь.` : `${keyName(t)}. ${mode.lead}`,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer,
    explain: () => `Кінець на ${endName}: ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][(it.end - 1) % 7]} ступінь — ${answer === 'stable' ? 'стійкий, фраза спочиває' : 'нестійкий, хочеться продовження'}.`,
    art: (api, frame, {answered}) => (answered ? view(sc, t, {marks: {...STABLE_MARKS, [it.end]: answer === 'stable' ? 'stable' : 'focus'}})
      : mode.hide || graded ? picture({id: 'v5sun', course: C, scene: SCENE, frame, neutral: 'Акорди, потім фраза'})
        : view(sc, t, {frame, staff: false, marks: mode.marks, numbers: mode.numbers}))
  };
}

const guided = p => p.guided.map((it, i) => endItem('SU-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => endItem('SU-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the sentences of the Ode ---------------- */

function mission() {
  const {score} = fromRepertoire('odeToJoy', {bpm: 96});
  const ev = score.events;
  const T = 60 / 96;
  const cut = (a, b) => {
    const list = ev.slice(a, b + 1);
    const t0 = list[0].at, q0 = list[0].q;
    return {events: list.map(e => ({...e, at: e.at - t0, q: e.q - q0})), duration: list.at(-1).at - t0 + list.at(-1).duration + 0.3};
  };
  const s1 = cut(0, 14), s2 = cut(15, ev.length - 1);
  const staffOf = (part, mark) => ({events: part.events, meter: [4, 4], fifths: 2, marks: {[part.events.length - 1]: mark}});
  return [
    {
      id: 'SU-M1', kind: 'choice', graded: true,
      title: '«Ода до радості»: яке речення закінчується спокійно?',
      lead: 'Два речення теми. Послухай кожне окремо.',
      listen: {label: 'Послухати', build: () => compare([{label: 'Речення 1', score: s1}, {label: 'Речення 2', score: s2}]), split: true},
      options: [{id: 1, label: 'Перше'}, {id: 2, label: 'Друге'}], answer: 2,
      explain: () => 'Друге речення приходить на тоніку Ре — спокій. Перше зупиняється на Мі й чекає продовження.',
      art: (api, frame, {answered}) => picture({id: 'v5sum', course: C, scene: 'stand', frame, events: [], title: 'Ода до радості', subtitle: 'Л. ван Бетховен',
        minis: answered ? {items: [{label: 'Речення 1', ...staffOf(s1, 'wrong'), line: false, bars: 4}, {label: 'Речення 2', ...staffOf(s2, 'right'), line: false, bars: 4}]} : null,
        neutral: answered ? undefined : 'Два речення'})
    },
    {
      id: 'SU-M2', kind: 'choice', graded: true,
      title: 'На якому звуці зупиняється перше речення?',
      lead: 'Тоніка — Ре. Можна спершу почути її окремо.',
      listen: {label: 'Послухати речення 1', build: () => s1},
      before: [{label: 'Тоніка Ре', build: () => cadence(62), assisted: false}],
      options: [{id: 1, label: 'Ре — I'}, {id: 2, label: 'Мі — II'}, {id: 3, label: 'Фа♯ — III'}], answer: 2,
      explain: () => 'На Мі, II ступені: на крок вище тоніки. Тому речення звучить як питання.',
      art: (api, frame, {answered}) => picture({id: 'v5sum2', course: C, scene: 'stand', frame, events: s1.events,
        staff: answered ? {...staffOf(s1, 'focus'), bars: 4} : null,
        ladder: {count: 8, marks: answered ? {...STABLE_MARKS, 2: 'focus'} : {1: 'stable'}, names: {1: 'Ре'}}})
    }
  ];
}

/* ---------------- plan ---------------- */

const BODIES = [[3, 2, 1, 2, 3], [5, 4, 3, 2, 3], [1, 3, 5, 4, 3], [5, 6, 5, 4, 3], [3, 4, 5, 3, 2], [1, 2, 3, 5, 4]];
const ENDS = {stable: [1, 3, 5, 8], unstable: [2, 4, 6, 7]};

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x32a);
  const stables = balanced(seed, 6, 0x32b);
  const keys = shuffle(['G', 'F', 'D', 'A', 'Bb', 'C']);
  const items = stables.map((st, i) => {
    const body = pick(BODIES);
    let end;
    do end = pick(ENDS[st ? 'stable' : 'unstable']); while (end === body.at(-1));
    return {key: keys[i], body, end};
  });
  return {
    items,
    guided: [{key: 'C', body: [1, 2, 3, 4], end: 5}, {key: 'G', body: [5, 4, 3, 1], end: 2}, {key: 'F', body: [3, 4, 5, 6], end: 7}]
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'tonality', practiceLabel: 'стійкі й нестійкі', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ода до радості', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Зупиняти фразу на різних ступенях і чути спокій чи очікування.',
    guided: 'Визначати стійкість, коли позначки зникають.',
    independent: 'Шість фраз у різних тональностях. Зараховується перша відповідь.',
    mission: 'Почути, як закінчуються речення «Оди до радості».',
    outro: 'Почути питання й відповідь у темі Бетховена.'
  },
  help: {
    default: 'Послухай тонічну опору й порівняй: чи можна на цьому звуці спочити?',
    mission: 'Заспівай тоніку Ре після речення. Якщо речення вже на ній — воно завершене.'
  },
  adviceWeak: 'Порада: після кожної фрази заспівай тоніку. Якщо до неї ще треба йти — кінець був нестійкий.'
});

