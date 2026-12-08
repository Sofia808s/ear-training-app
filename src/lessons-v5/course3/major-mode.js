/**
 * 3.3 «Мажор» (major-mode) — V5 contract LESSONS/3_3.
 * Goal: hear the major scale and its third degree. Major is defined by the
 * major third above the tonic, not by «cheerfulness»: slow and quiet phrases
 * in major and quick ones that are not major are mixed on purpose.
 * Composition: a light diatonic ladder under the staff.
 */
import {defineLesson} from '../define.js';
import {picker, balanced, nameOf} from '../music.js';
import {picture} from '../picture.js';
import {story, part, closeUp} from '../story.js';
import {fromRepertoire} from '../pieces.js';
import {degrees, inKey, keyName, tonicName, tonalView, scaleScore, triadScore, brokenTriad, degreeMidi} from '../tonal.js';

const ID = 'major-mode';
const C = 3;
const SCENE = 'window';
const OPTIONS = [{id: 'major', label: 'Мажор'}, {id: 'other', label: 'Не мажор'}];
const view = (sc, tonic, mode, o = {}) => tonalView(sc, tonic, mode, {scene: SCENE, id: 'v5mj', ...o});
const third = (tonic, mode) => nameOf(degreeMidi(tonic, 3, mode));

/* ---------------- stories ---------------- */

function intro() {
  const t = 60;
  return story(ID, 'intro', [
    part('Гама До мажор: вісім сходинок від До до До.', scaleScore(t), f => view(scaleScore(t), t, 'major', {frame: f}), {length: 8}),
    part('Головне — третя сходинка. Від До до Мі — велика терція.', brokenTriad(t), f => view(brokenTriad(t), t, 'major', {frame: f, marks: {1: 'stable', 3: 'focus'}}), {length: 7}),
    part('Саме вона робить лад *мажорним* — не темп і не настрій.', triadScore(t), f => view(triadScore(t), t, 'major', {frame: f, staff: false, marks: {3: 'focus'}}), {length: 6}),
    part('Порівняй: До–Мі♭–Соль. Третя сходинка нижча — це вже не мажор.', brokenTriad(t, 'minor'), f => view(brokenTriad(t, 'minor'), t, 'minor', {frame: f, marks: {3: 'focus'}}), {length: 7})
  ]);
}

function outro() {
  const {score, meta} = fromRepertoire('odeToJoy', {bpm: 96, until: 16});
  const ev = score.events.map(e => ({...e, degree: {62: 1, 64: 2, 66: 3, 67: 4, 69: 5}[e.notes[0]]}));
  return closeUp({
    lesson: ID, course: C, scene: 'stand', title: meta.title, subtitle: 'Л. ван Бетховен, ре мажор',
    score: {...score, events: ev}, staff: {events: ev, meter: meta.meter, fifths: meta.fifths},
    listen: 'Послухай перше речення «Оди до радості».',
    feature: {
      text: 'Тема починається з третьої сходинки — Фа♯ над тонікою Ре. Мажор.',
      staff: {marks: {0: 'focus', 1: 'focus'}},
      ladder: {count: 8, marks: {1: 'stable', 3: 'focus'}, names: {1: 'Ре', 3: 'Фа♯'}},
      caption: 'Ре–Фа♯ — велика терція: саме вона робить лад мажорним.'
    },
    again: 'Почуй ще раз, як мелодія тримається мажорної III.'
  });
}

/* ---------------- laboratory ---------------- */

const PHRASE = [1, 2, 3, 4, 5, 3, [1, 2]];
const TRY = {
  scale: {label: 'Гама До мажор', build: () => scaleScore(60), mode: 'major', after: 'Сходинки до третьої: тон, тон. Від До до Мі — велика терція.'},
  triad: {label: 'Тризвук До–Мі–Соль', build: () => brokenTriad(60), mode: 'major', after: 'До–Мі–Соль: велика терція внизу. Мажорний тризвук.'},
  low: {label: 'Опусти III: До–Мі♭–Соль', build: () => brokenTriad(60, 'minor'), mode: 'minor', after: 'Мі♭ нижче на півтон: терція мала. Це вже не мажор.'},
  phrase: {label: 'Фраза з Мі♭', build: () => degrees(PHRASE, 60, 'minor'), mode: 'minor', after: 'Та сама фраза, лише III нижча — і лад змінився.'}
};

const LAB = [
  {
    id: 'MJ-L1', kind: 'explore', need: 4,
    title: 'Зміни третю сходинку.',
    lead: 'Тоніка — До. Послухай мажор, потім опусти III.',
    prompt: 'Почни з гами До мажор.',
    options: Object.entries(TRY).map(([id, o]) => ({id, label: o.label, build: o.build, after: o.after})),
    picture: (api, frame, {choice}) => {
      const o = TRY[choice ?? 'scale'];
      return view(o.build(), 60, o.mode, {frame, marks: choice ? {1: 'stable', 3: 'focus'} : {1: 'stable'}, names: {1: 'До', 3: third(60, o.mode)}});
    }
  },
  {
    id: 'MJ-L2', kind: 'choice', neutral: true, title: 'Повільно й тихо. Мажор чи ні?',
    lead: 'Не поспішай із відповіддю за настроєм. Послухай третю сходинку.',
    listen: {label: 'Послухати', build: () => inKey(degrees([5, [3, 2], 2, [1, 3]], 65, 'major', {bpm: 50}), 65, 'major', {bpm: 60})},
    options: OPTIONS, answer: 'major',
    explain: () => 'Повільно й ніжно, але III — Ля над тонікою Фа: велика терція. Це мажор.',
    art: (api, frame, {answered}) => (answered ? view(degrees([5, [3, 2], 2, [1, 3]], 65), 65, 'major', {marks: {1: 'stable', 3: 'focus'}}) : picture({id: 'v5mjn', course: C, scene: SCENE, frame, neutral: 'Акорди, потім фраза'}))
  }
];

/* ---------------- practice ---------------- */

const GUIDE = [
  {lead: 'Ноти й сходинки видно.', show: 'all'},
  {lead: 'Лише сходинки: III позначено.', show: 'ladder'},
  {lead: 'Лише слухом. Ноти з’являться після відповіді.', show: null}
];

const KEYS = [60, 62, 65, 67, 57, 64, 55];

function modeItem(id, it, {graded, mode: m}) {
  const t = it.tonic;
  const sc = inKey(degrees(it.body, t, it.mode, {bpm: it.bpm}), t, it.mode);
  const answer = it.mode === 'major' ? 'major' : 'other';
  return {
    id, kind: 'choice', graded, title: 'Мажор чи ні?',
    lead: graded ? `Тоніка — ${tonicName(t, it.mode)}. Зараховується перша відповідь.` : `Тоніка — ${tonicName(t, it.mode)}. ${m.lead}`,
    listen: {label: 'Послухати', build: () => sc},
    options: OPTIONS, answer,
    explain: () => `III — ${third(t, it.mode)}: ${it.mode === 'major' ? 'велика терція над тонікою. Мажор' : 'мала терція над тонікою. Не мажор'}${it.bpm < 60 && it.mode === 'major' ? ', хоч і повільно' : it.bpm > 90 && it.mode !== 'major' ? ', хоч і швидко' : ''}.`,
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, t, it.mode, {marks: {1: 'stable', 3: 'focus'}, names: {1: tonicName(t, it.mode), 3: third(t, it.mode)}, caption: keyName(t, it.mode)});
      if (!graded && m.show === 'all') return view(sc, t, it.mode, {frame, marks: {3: 'focus'}});
      if (!graded && m.show === 'ladder') return view(sc, t, it.mode, {frame, staff: false, marks: {3: 'focus'}});
      return picture({id: 'v5mjn', course: C, scene: SCENE, frame, neutral: 'Акорди, потім фраза'});
    }
  };
}

const guided = p => p.guided.map((it, i) => modeItem('MJ-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => modeItem('MJ-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: the mode of real themes ---------------- */

const THEMES = {
  ode: {key: 'odeToJoy', until: 8, title: 'Ода до радості', by: 'Л. ван Бетховен', answer: 'major', text: 'Тоніка Ре, III — Фа♯: велика терція. Мажор.'},
  mozart: {key: 'twinkle', until: 8, title: 'Тема K. 265', by: 'В. А. Моцарт', answer: 'major', text: 'Тоніка До, мелодія спирається на До–Мі–Соль. Мажор.'},
  frere: {key: 'frereJacques', until: 8, title: 'Frère Jacques', by: 'народна пісня', answer: 'major', text: 'До–Ре–Мі–До: III — Мі, велика терція. Мажор.'},
  shchedryk: {key: 'shchedryk', until: 6, title: 'Щедрик', by: 'М. Леонтович', answer: 'other', text: 'Тоніка Соль, а над нею Сі♭ — мала терція. Це не мажор.'}
};

function mission(p) {
  return p.themes.map((k, n) => {
    const t = THEMES[k];
    const {score, meta} = fromRepertoire(t.key, {until: t.until});
    return {
      id: 'MJ-M' + (n + 1), kind: 'choice', graded: true,
      title: `${t.title}: мажор чи ні?`,
      lead: 'Справжня тема без акордів. Знайди тоніку й послухай третю сходинку.',
      listen: {label: 'Послухати тему', build: () => score},
      options: OPTIONS, answer: t.answer,
      explain: () => t.text,
      art: (api, frame, {answered}) => picture({id: 'v5mjm', course: C, scene: 'stand', frame, events: score.events, title: t.title, subtitle: t.by,
        staff: {events: score.events, meter: meta.meter, fifths: meta.fifths, hide: !answered}})
    };
  });
}

/* ---------------- plan ---------------- */

const BODIES = [[1, 2, 3, 2, 1, 3, 5, [1, 2]], [5, 4, 3, 2, 3, 1, [1, 2]], [1, 3, 5, 4, 3, 2, [1, 2]], [3, 2, 3, 4, 5, 3, [1, 2]]];

export function plan(seed) {
  const {r, pick, shuffle} = picker(seed, 0x33a);
  const majors = balanced(seed, 6, 0x33b);
  const keys = shuffle(KEYS);
  const items = majors.map((major, i) => ({
    tonic: keys[i], mode: major ? 'major' : 'minor', body: pick(BODIES),
    // Mood decoupled from mode: slow majors and quick minors appear.
    bpm: major ? (r() < 0.5 ? 54 : 80) : (r() < 0.5 ? 100 : 72)
  }));
  return {
    items,
    guided: [{tonic: 60, mode: 'major', body: BODIES[0], bpm: 76}, {tonic: 67, mode: 'minor', body: BODIES[2], bpm: 96}, {tonic: 65, mode: 'major', body: BODIES[1], bpm: 56}],
    themes: shuffle([...shuffle(['ode', 'mozart', 'frere']).slice(0, 2), 'shchedryk'])
  };
}

export default defineLesson({
  id: ID, course: C, skill: 'mode', practiceLabel: 'мажор', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Ода до радості', by: 'Л. ван Бетховен'},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Змінити третю сходинку й почути, як змінюється лад.',
    guided: 'Чути мажор, коли ноти й сходинки зникають.',
    independent: 'Шість фраз від різних тонік, повільних і швидких. Зараховується перша відповідь.',
    mission: 'Визначити лад справжніх тем.',
    outro: 'Почути мажорну III в «Оді до радості».'
  },
  help: {
    default: 'Послухай третій звук від тоніки. Велика терція — мажор, хоч би яким був темп.',
    mission: 'Знайди звук, на якому тема спочиває, і заспівай від нього три сходинки вгору.'
  },
  adviceWeak: 'Порада: перед відповіддю заспівай тоніку й третю сходинку. Настрій і темп не визначають лад.'
});

