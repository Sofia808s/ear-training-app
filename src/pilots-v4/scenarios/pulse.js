/**
 * 1.2 «Відчуй пульс» (feel-pulse) — V4 scenario, contract lessons/02_PULSE.
 *
 * Goal: hear equal beats regardless of how many sounds there are and keep
 * them going in time. The main image is even motion, not counting; there
 * are no seconds, notes or metres to learn here.
 */
import {PULSE, clicks, rhythmEvents, tapRun, makeScore, rng} from '../music.js';
import {pulsePicture, pulseRows} from '../art/pulse.js';
import {sequence, listeningStrip} from '../../pilots-v1/flow.js';
import {pulseStories} from '../stories/pulse.js';
import {makeStory} from '../../pilots-v1/material.js';
import {storyVisual} from '../../pilots-v1/scenes.js';
import {tapProblem} from '../copy.js';

const ID = 'feel-pulse';
const LAB_SPAN = 4 * 60 / 64 + 0.4; // one scale for 64, 80 and 96 BPM (R09/R10: «масштаб незмінний»)

const fourClicks = bpm => makeScore(clicks(PULSE.steady, bpm), 4 * 60 / bpm);
const irregularClicks = (set, bpm = 80) => makeScore(clicks(set, bpm), 4 * 60 / bpm);
const together = bpm => makeScore([...clicks(PULSE.steady, bpm), ...rhythmEvents('R-A', bpm)], 4 * 60 / bpm + 0.2);

/** Picture for a listening step: the current example (or the first one before any sound). */
function listenArt(build, {metronome = true, span = LAB_SPAN} = {}) {
  return (api, frame) => {
    const events = frame?.events ?? build(api).events;
    return pulsePicture({events, time: frame ? frame.time : null, span, metronome});
  };
}

/** Picture for a tap step: the run while it plays, the two lines afterwards. */
function tapArt(run, {beats = true, metronome = false} = {}) {
  return (api, frame, {result}) => {
    const r = run(api);
    const playing = frame && frame.name === 'tap';
    if (!playing && result) return pulsePicture({events: r.score.events, span: r.score.duration, targets: r.targets, taps: result.taps, reveal: true, countIn: r.countIn, beats: true});
    return pulsePicture({events: r.score.events, time: playing ? frame.time : null, span: r.score.duration, targets: r.targets, taps: playing ? frame.stamps ?? [] : [], countIn: r.countIn, beats: beats && (playing || !result), metronome});
  };
}

/** A concrete teaching conclusion after a laboratory or guided tap attempt (never a penalty). */
function teach(result, {rhythm = false, silent = false} = {}) {
  if (result.verdict === 'none') return '';
  if (result.verdict === 'count' && rhythm && result.extras > 0) return 'Схоже, частина натискань припала на звуки ритму. Доля — рівний крок під ними: чотири натискання на чотири долі.';
  if (result.verdict === 'count' && result.missed > 0) return silent ? 'У тиші легко загубити крок. Продовжуй рух вступних ударів, ніби вони звучать далі.' : 'Кожна доля чекає одного натискання — навіть та, що здається тихою.';
  if (result.verdict === 'count') return 'Одне натискання на одну долю — не частіше.';
  if (result.verdict === 'slow') return 'Між натисканнями ставало більше часу. Наступного разу тримай крок вступу.';
  if (result.verdict === 'fast') return 'Проміжки коротшали. Не поспішай: долі приходять самі.';
  if (result.verdict === 'uneven') return 'Порівняй дві лінії: еталонні долі стоять на однаковій відстані, а твої натискання — то ближче, то далі.';
  if (result.verdict === 'pass-unsteady') return 'Порівняй дві лінії й спробуй зробити проміжки ще рівнішими.';
  return '';
}

/* ---------------- material of an attempt ---------------- */

function plan(seed) {
  const r = rng(seed);
  return {
    // R16: which variant is steady and which irregular set is used.
    steadyFirst: r() < 0.5,
    irregular: Math.floor(r() * PULSE.irregular.length),
    silentSlow: r() < 0.5 ? 72 : 80,
    silentFast: r() < 0.5 ? 88 : 96,
    melody: r() < 0.5 ? 'R-B' : 'R-C'
  };
}

/* ---------------- steps ---------------- */

const LAB = [
  {
    id: 'R07', kind: 'listen', title: 'Послухай чотири рівні удари.',
    actions: [{label: '▶ Послухати', build: () => fourClicks(80), after: 'Відчуй їх разом: кожен удар приходить через однаковий проміжок.'}],
    art: listenArt(() => fourClicks(80))
  },
  {
    id: 'R08', kind: 'tap', title: 'Відстукай разом із чотирма ударами.',
    lead: 'Спочатку чотири вступні удари, потім ще чотири — натискай разом із ними.',
    run: () => tapRun({bpm: 80, count: 4, mode: 'clicks'}),
    explain: r => teach(r),
    art: tapArt(() => tapRun({bpm: 80, count: 4, mode: 'clicks'}), {beats: true})
  },
  {
    id: 'R09', kind: 'listen', title: 'А якщо пульс швидший?',
    actions: [{label: 'Прискорити', build: () => fourClicks(96), after: 'Удари ближче один до одного.'}],
    art: (api, frame) => pulsePicture({events: (frame?.events ?? (api.local.done ? fourClicks(96) : fourClicks(80)).events), time: frame ? frame.time : null, span: LAB_SPAN, metronome: true})
  },
  {
    id: 'R10', kind: 'listen', title: 'А якщо повільніший?',
    actions: [{label: 'Уповільнити', build: () => fourClicks(64), after: 'Проміжки довші.'}],
    art: (api, frame) => pulsePicture({events: (frame?.events ?? (api.local.done ? fourClicks(64) : fourClicks(96)).events), time: frame ? frame.time : null, span: LAB_SPAN, metronome: true})
  },
  {
    id: 'R11', kind: 'listen', title: 'Пульс і ритм — не одне й те саме.',
    lead: 'Нижче — рівні долі. Вище — ритм: малюнок звуків поверх них.',
    actions: [{label: '▶ Послухати разом', build: () => together(80), after: 'Чотири долі, п’ять звуків.'}],
    art: (api, frame) => pulsePicture({events: (frame?.events ?? together(80).events), time: frame ? frame.time : null, metronome: false})
  },
  {
    id: 'R12', kind: 'tap', title: 'Відстукай долі, а не кожен звук.',
    lead: 'Після вступу звучать долі й ритм. Натискай лише на рівні долі.',
    run: () => tapRun({bpm: 80, count: 4, mode: 'clicks+rhythm', rhythm: 'R-A'}),
    explain: r => teach(r, {rhythm: true}),
    art: tapArt(() => tapRun({bpm: 80, count: 4, mode: 'clicks+rhythm', rhythm: 'R-A'}), {beats: true})
  }
];

const GUIDED = [
  {
    id: 'R13', kind: 'tap', title: 'Тримай рівний пульс разом зі звуком.',
    lead: 'Вісім ударів. Кожна доля світиться — натискай разом із нею.',
    run: () => tapRun({bpm: 80, count: 8, mode: 'clicks'}),
    explain: r => teach(r),
    art: tapArt(() => tapRun({bpm: 80, count: 8, mode: 'clicks'}), {beats: true})
  },
  {
    id: 'R14', kind: 'tap', title: 'Тепер орієнтуйся на звук.',
    lead: 'Ті самі вісім ударів, але без світла на стрічці. Слухай і натискай.',
    run: () => tapRun({bpm: 72, count: 8, mode: 'clicks'}),
    explain: r => teach(r),
    art: tapArt(() => tapRun({bpm: 72, count: 8, mode: 'clicks'}), {beats: false})
  },
  {
    id: 'R15', kind: 'tap', title: 'Продовж чотири долі в тиші.',
    lead: 'Після чотирьох вступних ударів звук замовкне. Продовж крок сам.',
    run: () => tapRun({bpm: 80, count: 4, mode: 'silent'}),
    explain: r => teach(r, {silent: true}),
    art: tapArt(() => tapRun({bpm: 80, count: 4, mode: 'silent'}), {beats: false})
  }
];

function independent(p) {
  const steady = fourClicks(80), uneven = irregularClicks(PULSE.irregular[p.irregular]);
  const parts = p.steadyFirst ? [steady, uneven] : [uneven, steady];
  const answer = p.steadyFirst ? 'A' : 'B';
  const compare = () => sequence([{label: 'Варіант А', score: parts[0]}, {label: 'Варіант Б', score: parts[1]}]);
  const silentSlow = () => tapRun({bpm: p.silentSlow, count: 4, mode: 'silent'});
  const silentFast = () => tapRun({bpm: p.silentFast, count: 4, mode: 'silent'});
  const melody = () => tapRun({bpm: 80, count: 4, mode: 'silent', rhythm: p.melody});
  return [
    {
      id: 'R16', kind: 'choice', title: 'У якому фрагменті удари рівні?',
      lead: 'Прозвучать два фрагменти: А, коротка пауза, Б.',
      listen: {label: 'Послухати А і Б', againLabel: 'Послухати ще раз', build: compare},
      options: [{id: 'A', label: 'Варіант А'}, {id: 'B', label: 'Варіант Б'}], answer,
      explain: (api, r) => (String(r.answer) === answer ? 'Так, у варіанті ' : 'Рівні удари були у варіанті ') + (answer === 'A' ? 'А' : 'Б') + '. В іншому проміжки різні, тому рівний крок зникає.',
      art(api, frame, {answered}) {
        if (!answered) return listeningStrip({active: Boolean(frame && frame.time >= 0), label: frame?.label || 'Два фрагменти'});
        // After the answer both rows are revealed on one scale.
        return pulseRows(parts.map((sc, i) => ({label: i ? 'Б' : 'А', note: sc === steady ? 'рівні проміжки' : 'різні проміжки', even: sc === steady, events: sc.events})));
      }
    },
    {
      id: 'R17', kind: 'tap', title: 'Продовж чотири долі в тиші.',
      run: silentSlow, art: tapArt(silentSlow, {beats: false})
    },
    {
      id: 'R18', kind: 'tap', title: 'Продовж чотири долі в тиші — тепер швидше.',
      run: silentFast, art: tapArt(silentFast, {beats: false})
    },
    {
      id: 'R19', kind: 'tap', title: 'Відстукай рівні долі під мелодію.',
      lead: 'Після вступу звучить лише мелодія. Тримай під нею чотири рівні долі.',
      run: melody, art: tapArt(melody, {beats: false})
    }
  ];
}

const MISSION = [
  {id: 'R20', kind: 'rhythm', title: 'Створи власний ритм.', lead: 'Зміни ритм, послухай його й відстукай під ним рівний пульс.', bpm: 80}
];

export const pulse = {
  id: ID,
  kind: 'pulse',
  skill: 'pulse',
  practiceLabel: 'рівний пульс',
  creativeLabel: 'Ритм створено',
  missionGraded: false,
  plan,
  steps(phase, p) {
    if (phase === 'lab') return LAB;
    if (phase === 'guided') return GUIDED;
    if (phase === 'independent') return independent(p);
    if (phase === 'mission') return MISSION;
    return [];
  },
  goals: {
    lab: 'Почути рівні удари й відстукати їх разом зі звуком.',
    guided: 'Тримати пульс, коли опори поступово зникають.',
    independent: 'Чотири завдання. Зараховується перша спроба.',
    mission: 'Створити власний ритм і тримати під ним пульс.',
    outro: 'Почути пульс у справжній музиці.'
  },
  help: {
    lab: 'Слухай удари й не поспішай. У лабораторії помилка — це лише підказка, що змінити.',
    guided: 'Почни натискати одразу після чотирьох вступних ударів і тримай той самий крок.',
    independent: 'Пригадай крок вступних ударів і продовжуй його рівно. Одне натискання — одна доля.',
    mission: 'Торкайся клітинок, щоб додати або прибрати звук. Пульс — це рівні долі під твоїм ритмом.',
    default: 'Пульс — це рівні кроки музики. Слухай вступ і продовжуй той самий крок.'
  },
  story(kind) {
    if (pulseStories[kind]) return {definition: pulseStories[kind].definition, scene: pulseStories[kind].scene};
    return {definition: makeStory(ID, kind), scene: storyVisual(ID, kind)};
  },
  subResults(r) {
    const ab = r.independent?.[0]?.first;
    return [
      {label: 'Рівні й нерівні удари', value: ab ? (ab.correct ? 'зараховано' : 'не зараховано') : '—'},
      {label: 'Пульс у тиші та під мелодією', value: `${r.independent.slice(1).filter(x => x?.first?.correct).length} із 3`}
    ];
  },
  advice(r) {
    const problem = tapProblem(r.independent.slice(1).map(x => x?.first ? {good: x.first.correct, verdict: x.first.verdict} : null));
    if (problem === 'count') return 'Порада: рахуй про себе вступ «1-2-3-4» і починай натискати одразу на наступну долю — одне натискання на кожну.';
    if (problem === 'slow') return 'Порада: у тиші крок сповільнювався. Потренуй рівний пульс із тихими долями й продовжуй вступ подумки.';
    if (problem === 'fast') return 'Порада: крок прискорювався. Слухай вступ уважніше й не поспішай із наступним натисканням.';
    if (problem === 'uneven' || problem === 'none') return 'Порада: потренуй рівний пульс — спершу разом із клацанням, потім у тиші.';
    if (r.independent?.[0]?.first && !r.independent[0].first.correct) return 'Порада: порівнюй проміжки між ударами — у рівному фрагменті вони однакові.';
    return 'Пульс тримався рівно. Спробуй почути його в улюбленій музиці.';
  }
};
