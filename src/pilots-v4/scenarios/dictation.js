/**
 * 5.6 «Мелодичний диктант» (melodic-dictation) — V4 scenario, contract
 * lessons/06_DICTATION and material D (01_MUSIC_DATA).
 *
 * Goal: write down the pitches of a short diatonic melody from a known first
 * note. Rhythm is given and never graded; range C4–C5, white keys only (the
 * black keys are drawn as part of the instrument, inactive, never lit).
 * No absolute pitch is needed: every new note is found from the previous one.
 */
import {DICTATION, rng, shuffle, noteName} from '../music.js';
import {dictationPicture} from '../art/dictation.js';
import {notesScore} from '../kinds/record.js';
import {dictationStories} from '../stories/dictation.js';
import {makeStory} from '../../pilots-v1/material.js';
import {storyVisual} from '../../pilots-v1/scenes.js';

const ID = 'melodic-dictation';
const name = m => noteName(m, {octave: false});
const even = notes => notes.map((_, i) => (i === notes.length - 1 ? 2 : 1));
const play = notes => notesScore(notes, even(notes));

/* ---------------- laboratory: one motif, step by step ---------------- */

const DB = DICTATION['D-B']; // Ре Мі Фа Мі

const LAB = [
  {
    id: 'D07', kind: 'listen', title: 'Послухай короткий мотив.',
    lead: 'Нічого не треба записувати — лише слухати. Скільки звуків у мотиві?',
    actions: [{label: 'Послухати мотив', build: () => play(DB), after: 'У мотиві чотири звуки. Далі відновимо їх по одному.'}],
    art: (api, frame) => dictationPicture({target: DB, notes: DB, given: [], frame: frame && frame.time !== undefined ? {...frame, name: 'melody'} : null, hideAll: true})
  },
  {
    id: 'D08', kind: 'choice', neutral: true,
    title: 'Почни від Ре. Куди рухається наступний звук?',
    lead: 'Перший звук — Ре — уже записано.',
    listen: {label: 'Послухати Ре і наступний звук', build: () => play(DB.slice(0, 2))},
    options: [{id: 'up', label: '↗ Угору'}, {id: 'down', label: '↘ Униз'}],
    answer: 'up',
    explain: (api, r) => (r.answer === 'up' ? 'Так, угору: другий звук вищий за Ре.' : 'Послухай ще раз: другий звук вищий за Ре — мелодія йде вгору.'),
    art: (api, frame, {answered}) => dictationPicture({target: DB.slice(0, 2), notes: [DB[0], null], given: [0], frame: frame && frame.time !== undefined ? {...frame, name: 'melody'} : null, direction: answered ? {from: 0, to: 1, dir: 'up'} : null})
  },
  {
    id: 'D09', kind: 'record', title: 'Знайди наступну ноту.',
    lead: 'Від Ре вгору. Натисни клавішу, яка звучить другою.',
    target: DB.slice(0, 2), given: [0], listenLabel: 'Послухати пару', pairAid: true,
    spans: () => [{a: 0, b: 1, label: 'в.2'}],
    explain: (api, r) => (r.allRight ? 'Ре–Мі: велика секунда, сусідній звук угору.' : `Твій звук — ${name(r.answer[1])}. Послухай Ре та свій звук і виправ запис.`)
  },
  {
    id: 'D10', kind: 'record',
    title: api => (api.local.stage === 'checked' || (api.local.notes ?? []).every(n => n != null) ? 'Перевір, як звучить твій запис.' : 'Запиши ще два звуки.'),
    lead: api => (api.local.stage === 'checked' ? 'Рядки «Твій запис» і «Мелодія» стоять на тих самих місцях.' : 'Ре і Мі вже записано. Послухай групу з другого звуку.'),
    target: DB, given: [0, 1], mineFirst: true, pairAid: true,
    parts: [{label: 'Група Мі–?–?', from: 1, to: 3}],
    explain: (api, r) => (r.allRight ? 'Ре–Мі–Фа–Мі: запис збігається з мелодією.' : `Правильно ${r.right} із ${r.total}. Виправ запис і перевір ще раз.`)
  }
];

/* ---------------- guided: three different methods ---------------- */

function guided(p) {
  const DC = DICTATION['D-C'];
  const parts = [DC.slice(0, 3), DC.slice(3)];
  // Cards are shown А, Б; which musical part carries which letter depends on the seed.
  const cards = p.cardsFlip ? [{label: 'А', notes: parts[1]}, {label: 'Б', notes: parts[0]}] : [{label: 'А', notes: parts[0]}, {label: 'Б', notes: parts[1]}];
  const answer = p.cardsFlip ? [1, 0] : [0, 1];
  const DD = DICTATION['D-D'], DE = DICTATION['D-E'];
  return [
    {
      id: 'D12', kind: 'order', title: 'Розстав частини в правильній послідовності.',
      lead: 'Послухай усю мелодію, потім кожну частину окремо.',
      cards, answer
    },
    {
      id: 'D13', kind: 'record', title: 'Віднови пропущений звук.',
      lead: 'Відомі перший, третій і четвертий звуки. Знайди другий.',
      target: DD, given: [0, 2, 3], parts: [{label: 'Послухати пару 1–2', from: 0, to: 1}], pairAid: true,
      spans: () => [{a: 0, b: 1, label: 'м.3'}],
      explain: (api, r) => (r.allRight ? 'Мі–Соль: мала терція вгору.' : `Твій звук — ${name(r.answer[1])}. Послухай Мі та свій звук і виправ запис.`)
    },
    {
      id: 'D14', kind: 'record', title: 'Віднови три звуки після Ре.',
      lead: 'Слухай мелодію частинами: спершу звуки 1–3, потім 3–4.',
      target: DE, given: [0], parts: [{label: 'Звуки 1–3', from: 0, to: 2}, {label: 'Звуки 3–4', from: 2, to: 3}], pairAid: true,
      explain: (api, r) => (r.allRight ? 'Ре–Фа–Мі–Ре: мелодія піднялася на терцію й повернулася назад.' : `Правильно ${r.right} із ${r.total}. Послухай пару й виправ запис.`)
    }
  ];
}

/* ---------------- independent: three dictations ---------------- */

const same = (a, b) => a.length === b.length && a.every((m, i) => m === b[i]);
const USED = [DICTATION['D-B'], DICTATION['D-C'], DICTATION['D-D'], DICTATION['D-E']];

/** One melody of 4 notes and two of 5 (pools A and B); none repeats the lab or guided ones. */
export function dictationItems(seed) {
  const r = rng(seed ^ 0x2d1c7a35);
  // A melody that repeats a lab or guided one, or its beginning, is left out.
  const starts = (a, b) => same(a.slice(0, b.length), b) || same(b.slice(0, a.length), a);
  const fresh = pool => pool.filter(m => !USED.some(u => starts(u, m)));
  const four = shuffle(fresh(DICTATION.four), r)[0];
  const a = shuffle(fresh(DICTATION.fiveA), r)[0];
  const b = shuffle(fresh(DICTATION.fiveB).filter(m => !same(m, a)), r)[0];
  return [four, a, b].map((notes, i) => ({id: 'D' + (15 + i), notes}));
}

function independent(p) {
  return p.items.map(item => ({
    id: item.id, kind: 'record', title: 'Послухай і віднови мелодію.',
    lead: `Перший звук задано: ${name(item.notes[0])}.`,
    target: item.notes, given: [0]
  }));
}

/* ---------------- mission: the answer of a phrase ---------------- */

const DM = DICTATION.mission;
const MISSION = [{
  id: 'D18', kind: 'record', graded: true,
  title: 'Музичний редактор: віднови відповідь фрази.',
  lead: 'Перший такт і перший звук відповіді — Фа — задано. Запиши три останні звуки.',
  target: DM.map(([m]) => m), beats: DM.map(([, b]) => b), given: [0, 1, 2, 3, 4], barAfter: 3,
  parts: [{label: 'Перший мотив', from: 0, to: 3}, {label: 'Відповідь', from: 4, to: 7}],
  explain: (api, r) => (r.allRight ? 'Відновлено 3 із 3 звуків: відповідь спускається Мі–Ре–До і завершує фразу.' : `Відновлено ${r.right} із 3 звуків. Під твоїм записом — звуки відповіді; послухай фразу цілком.`)
}];

/* ---------------- scenario ---------------- */

function plan(seed) {
  const r = rng(seed ^ 0x7f4a11c3);
  return {cardsFlip: r() < 0.5, items: dictationItems(seed)};
}

/** Notes right on the first check (given notes never count). */
const notesRight = rows => rows.reduce((sum, x) => sum + (x?.first?.right ?? 0), 0);
const notesTotal = (rows, items) => items.reduce((sum, it, i) => sum + (rows[i]?.first?.total ?? it.notes.length - 1), 0);

export const dictation = {
  id: ID,
  kind: 'dictation',
  skill: 'melodic-dictation',
  practiceLabel: 'мелодичний диктант',
  missionGraded: true,
  missionText: r => {
    const first = r.mission?.[0]?.first;
    return first ? `${first.right} із ${first.total}` : '—';
  },
  plan,
  steps(phase, p) {
    if (phase === 'lab') return LAB;
    if (phase === 'guided') return guided(p);
    if (phase === 'independent') return independent(p);
    if (phase === 'mission') return MISSION;
    return [];
  },
  goals: {
    lab: 'Знайти кожен наступний звук від попереднього.',
    guided: 'Три способи: частини, пропущений звук, запис від відомого звуку.',
    independent: 'Три диктанти. Зараховується перша перевірка.',
    mission: 'Відновити відповідь музичної фрази.',
    outro: 'Почути, як зі слухання народжується нотний запис.'
  },
  help: {
    lab: 'Порівнюй новий звук із попереднім: вище чи нижче, сусідній чи через один.',
    guided: 'Слухай частинами. Кожен звук шукай від попереднього, а не навмання.',
    independent: 'Перший звук задано. Спершу запам’ятай напрям мелодії, потім шукай кожен звук від попереднього. «Повільніше» звучить у тій самій висоті.',
    mission: 'Відповідь починається з Фа. Послухай окремо «Відповідь» і порівнюй кожен звук із попереднім.',
    default: 'Відновлюй мелодію від відомого звуку: напрям, потім відстань до наступного.'
  },
  story(kind) {
    if (dictationStories[kind]) return {definition: dictationStories[kind].definition, scene: dictationStories[kind].scene};
    return {definition: makeStory(ID, kind), scene: storyVisual(ID, kind)};
  },
  resultExtra: s => ({plan: s.plan}),
  subResults(r) {
    const items = r.plan?.items ?? [];
    return [{label: 'Звуки з першої перевірки', value: `${notesRight(r.independent)} із ${notesTotal(r.independent, items)}`}];
  },
  advice(r) {
    const items = r.plan?.items ?? [];
    let direction = 0, distance = 0, late = 0;
    r.independent.forEach((x, i) => {
      const target = items[i]?.notes, mine = x?.first?.answer;
      if (!target || !mine) return;
      target.forEach((m, k) => {
        if (k === 0 || mine[k] === m) return;
        const want = Math.sign(m - target[k - 1]), got = Math.sign(mine[k] - target[k - 1]);
        if (want !== got) direction++; else distance++;
        if (k >= 3) late++;
      });
    });
    if (!direction && !distance) return 'Усі мелодії записано з першої перевірки. Спробуй записати коротку мелодію з улюбленої пісні від її першого звуку.';
    if (direction >= distance) return 'Порада: спершу слухай напрям — угору чи вниз — і лише потім шукай сам звук.';
    if (late > (direction + distance) / 2) return 'Порада: довгу мелодію слухай частинами — кінець фрази легше відновити окремо.';
    return 'Порада: напрям ти чуєш; тепер порівнюй відстань — сусідній звук чи через один (секунда чи терція).';
  }
};
