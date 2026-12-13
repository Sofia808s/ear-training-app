/**
 * 4.4 «Обернення» (chord-inversions) — V4 scenario, contract lessons/05_INVERSIONS
 * and material H.
 *
 * Skill: hear the inversions of close-position triads. Root position — two
 * thirds; first inversion — a third below, a perfect fourth above; second
 * inversion — the fourth below, a third above. The bass relative to the
 * root defines the inversion. Arpeggios come before block chords: hearing
 * simultaneous chords is a later, acquired skill, so it is never demanded first.
 */
import {INVERSIONS, arpeggio, blockChord, triadFromBass, makeScore, VELOCITY, shift, rng, shuffle} from '../music.js';
import {chordPicture, intervalPairs, chordName, POSITION_NAME, STRUCTURE} from '../art/inversions.js';
import {sequence, listeningStrip, AB_GAP} from '../../pilots-v1/flow.js';
import {listened} from '../kinds/choice.js';
import {inversionsIntro} from '../stories/inversions.js';
import {makeStory} from '../../pilots-v1/material.js';
import {storyVisual} from '../../pilots-v1/scenes.js';

const ID = 'chord-inversions';
const LEAD = 0.6; // the moved note travels first, then the new chord sounds (H03, H08)
const PAIR_GAP = 0.65; // H13/H14: two separate intervals with a .65 s pause (teaching pairs only)

const pair = (a, b) => makeScore([
  {at: 0, duration: 0.6, notes: [a], velocity: VELOCITY.melody},
  {at: 0.7, duration: 0.8, notes: [b], velocity: VELOCITY.melody}
], 1.7);

/** Arpeggio, the 0.8 s comparison pause, then the same notes together (H11, H16). */
function arpThenChord(notes) {
  return sequence([{label: 'По черзі', score: arpeggio(notes)}, {label: 'Разом', score: blockChord(notes)}], AB_GAP);
}

const OPTIONS = POSITION_NAME.map((label, id) => ({id, label}));
const STRUCT_OPTIONS = STRUCTURE.map((label, id) => ({id, label: label[0].toUpperCase() + label.slice(1)}));

/* ---------------- laboratory: one chord, five actions ---------------- */

const C = [60, 64, 67], C1 = [64, 67, 72], C2 = [67, 72, 76];
const LAB_VIEWS = [
  {title: 'Три звуки — один акорд.', label: '▶ Послухати До–Мі–Соль', notes: C, build: () => arpeggio(C), after: 'Основний вид: дві терції одна над одною, у басі До.', show: {brackets: true, bass: true}},
  {title: 'Перенеси нижнє До на октаву вгору.', label: 'Перенести До', notes: C1, from: C, build: () => shift(arpeggio(C1), LEAD), after: 'Мі–Соль–До: кварта вгорі. Бас тепер Мі.', show: {brackets: true, bass: true}},
  {title: 'Перенеси нижнє Мі на октаву вгору.', label: 'Перенести Мі', notes: C2, from: C1, build: () => shift(arpeggio(C2), LEAD), after: 'Соль–До–Мі: кварта внизу. Бас тепер Соль.', show: {brackets: true, bass: true}},
  {title: 'Почуй кварту окремо.', label: '▶ Послухати кварту', notes: C2, build: () => sequence([{label: 'Кварта Соль–До', score: pair(67, 72)}, {label: 'Цілий акорд', score: arpeggio(C2)}], AB_GAP).score, after: 'Два нижні звуки, Соль і До, утворюють кварту.', show: {brackets: true, bass: true}, focus: 'lower'},
  {title: 'Послухай ті самі звуки разом.', label: '▶ По черзі, потім разом', notes: C2, mode: 'both', build: () => arpThenChord(C2).score, after: 'Разом звучать ті самі три звуки: кварта лишилася внизу.', show: {brackets: true, bass: true}}
];

const LAB = [{
  id: 'H08', kind: 'listen',
  // The titles are instructions, so each one names the action of the button under it (the next one).
  title: api => LAB_VIEWS[Math.min(api.local.done ?? 0, LAB_VIEWS.length - 1)].title,
  lead: 'Бас — найнижчий звук. Розкладено — ноти одна за одною.',
  actions: LAB_VIEWS.map(v => ({label: v.label, build: v.build, after: v.after})),
  art(api, frame, stage) {
    const i = Math.max(0, api.local.view ?? 0), v = LAB_VIEWS[i];
    const playing = frame && frame.time !== undefined;
    if (stage < 0 && !playing) return chordPicture({notes: v.notes, frame: {time: -1, events: v.build().events}});
    return chordPicture({notes: v.notes, mode: v.mode ?? 'arpeggio', frame: playing ? frame : null, from: v.from, lead: v.from ? LEAD : 0, show: v.show, focus: v.focus});
  }
}];

/* ---------------- guided: six concrete tasks ---------------- */

const GUIDED = [
  {
    id: 'H12', kind: 'choice', title: 'Порівняй терцію і кварту.',
    lead: 'Два інтервали від спільного До. Який ширший?',
    listen: {label: 'Послухати А і Б', build: () => sequence([{label: 'Приклад А', score: pair(60, 64)}, {label: 'Приклад Б', score: pair(60, 65)}]), split: true},
    options: [{id: 'A', label: 'А'}, {id: 'B', label: 'Б'}], answer: 'B',
    explain: () => 'Б ширший: До–Фа — чиста кварта, а До–Мі — терція.',
    art: (api, frame, {answered}) => intervalPairs([[60, 64], [60, 65]], {frame: frame && frame.time !== undefined ? frame : null, heardAll: listened(api.step, api), reveal: answered})
  },
  {
    id: 'H13', kind: 'choice', title: 'Де чиста кварта?',
    lead: 'Спочатку нижня пара звуків, потім верхня.',
    listen: {label: 'Послухати дві пари', build: () => sequence([{label: 'Нижня пара', score: pair(64, 67)}, {label: 'Верхня пара', score: pair(67, 72)}], PAIR_GAP), split: true},
    options: [{id: 'low', label: 'Внизу'}, {id: 'high', label: 'Вгорі'}], answer: 'high',
    explain: () => 'Кварта вгорі: Соль–До. Унизу Мі–Соль — терція. Це перше обернення.',
    art: (api, frame, {answered}) => chordPicture({notes: C1, frame: frame && frame.time !== undefined ? frame : null, show: {brackets: listened(api.step, api), bass: answered, position: answered}})
  },
  {
    id: 'H14', kind: 'choice', title: 'Де чиста кварта?',
    lead: 'Той самий спосіб: нижня пара, потім верхня.',
    listen: {label: 'Послухати дві пари', build: () => sequence([{label: 'Нижня пара', score: pair(67, 72)}, {label: 'Верхня пара', score: pair(72, 76)}], PAIR_GAP), split: true},
    options: [{id: 'low', label: 'Внизу'}, {id: 'high', label: 'Вгорі'}], answer: 'low',
    explain: () => 'Кварта внизу: Соль–До. Вгорі До–Мі — терція. Це друге обернення.',
    art: (api, frame, {answered}) => chordPicture({notes: C2, frame: frame && frame.time !== undefined ? frame : null, show: {brackets: answered, bass: answered, position: answered}})
  },
  {
    id: 'H15', kind: 'choice', title: 'Чуєш дві терції чи кварту?',
    listen: {label: 'Послухати акорд по черзі', build: () => arpeggio([62, 66, 69])},
    options: STRUCT_OPTIONS, answer: 0,
    explain: () => 'Ре–Фа♯–Ля: дві терції одна над одною. Це основний вид: у басі основний тон Ре.',
    art: (api, frame, {answered}) => answered ? chordPicture({notes: [62, 66, 69], show: {brackets: true, bass: true, name: true}}) : listeningStrip({active: Boolean(frame && frame.time >= 0), label: 'Акорд по черзі'})
  },
  {
    id: 'H16', kind: 'choice', title: 'Послухай акорд спочатку по черзі, потім разом.',
    listen: {label: 'Послухати', build: () => arpThenChord([57, 60, 65])},
    options: OPTIONS, answer: 1,
    explain: () => 'Ля–До–Фа: терція внизу, кварта вгорі. Це Фа мажор у першому оберненні: бас Ля.',
    art: (api, frame, {answered}) => answered ? chordPicture({notes: [57, 60, 65], mode: 'both', show: {brackets: true, bass: true, name: true}}) : listeningStrip({active: Boolean(frame && frame.time >= 0), label: frame?.label || 'Акорд'})
  },
  {
    id: 'H17', kind: 'choice', title: 'Яке розташування чуєш?',
    lead: 'Тепер одразу разом. Якщо важко — розклади акорд.',
    listen: {label: 'Послухати акорд', build: () => blockChord([62, 67, 71])},
    before: [{label: 'Розкласти акорд', build: () => arpeggio([62, 67, 71])}],
    options: OPTIONS, answer: 2,
    explain: () => 'Ре–Соль–Сі: кварта внизу. Це Соль мажор у другому оберненні. Якщо разом поки важко — повертайся до розкладених прикладів.',
    art: (api, frame, {answered}) => answered ? chordPicture({notes: [62, 67, 71], mode: 'chord', show: {brackets: true, bass: true, name: true}}) : listeningStrip({active: Boolean(frame && frame.time >= 0), label: 'Акорд'})
  }
];

/* ---------------- independent: 3 arpeggios + 3 chords ---------------- */

/** Bass 55–65, top ≤ 77, each position once per block; basses of the classes overlap. */
export function inversionItems(seed) {
  const r = rng(seed ^ 0x68e31da4);
  const basses = shuffle([55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65], r);
  const block = (mode, offset) => shuffle([0, 1, 2], r).map((kind, i) => ({mode, kind, bass: basses[offset + i]}));
  return [...block('arpeggio', 0), ...block('chord', 3)].map(i => ({...i, notes: triadFromBass(i.bass, i.kind)}));
}

function independent(p) {
  return p.items.map((item, n) => {
    const arp = item.mode === 'arpeggio';
    return {
      id: 'H' + (18 + n), kind: 'choice', title: 'Яке розташування чуєш?',
      lead: arp ? 'Акорд прозвучить по черзі.' : 'Акорд прозвучить разом.',
      listen: {label: arp ? 'Послухати акорд по черзі' : 'Послухати акорд', build: () => (arp ? arpeggio(item.notes) : blockChord(item.notes))},
      before: arp ? undefined : [{label: 'Розкласти акорд', build: () => arpeggio(item.notes), assisted: true}],
      // After the answer: the other form of the same chord (an arpeggio already heard one by one is heard together).
      after: [arp ? {label: 'Послухати разом', build: () => blockChord(item.notes)} : {label: 'Розкласти акорд', build: () => arpeggio(item.notes)}],
      options: OPTIONS, answer: item.kind,
      explain(api, r) {
        const right = `${POSITION_NAME[item.kind]}: ${STRUCTURE[item.kind]}. ${chordName(item.notes)}.`;
        return Number(r.answer) === item.kind ? right : `Твоя відповідь: ${POSITION_NAME[Number(r.answer)].toLowerCase()}. Тут ${POSITION_NAME[item.kind].toLowerCase()} — ${STRUCTURE[item.kind]}.`;
      },
      art: (api, frame, {answered}) => answered
        ? chordPicture({notes: item.notes, mode: arp ? 'arpeggio' : 'chord', frame: frame && frame.time !== undefined && frame.name === 'listen' ? frame : null, show: {brackets: true, bass: true, name: true}})
        : listeningStrip({active: Boolean(frame && frame.time >= 0), label: 'Акорд'})
    };
  });
}

/* ---------------- mission ---------------- */

const MISSION = [{
  id: 'H24', kind: 'voicing',
  title: api => (api.local.stage === 'edit' ? 'Зміни розташування другого й третього акордів.' : api.local.stage === 'result' ? 'Послухай результат.' : 'Послухай чотири акорди.'),
  lead: api => (api.local.stage === 'edit' ? 'Перший і останній акорди не змінюються. Нехай бас рухається менше.' : api.local.stage === 'result' ? 'Ланцюг акордів і лінія басу з нотами.' : 'Зосередься на найнижчих звуках.'),
  chords: INVERSIONS.mission.root, choices: INVERSIONS.mission.choices, bpm: INVERSIONS.mission.bpm
}];

/* ---------------- scenario ---------------- */

function plan(seed) {
  return {items: inversionItems(seed)};
}

const sub = (r, mode) => {
  const items = r.plan?.items ?? [];
  return r.independent.filter((x, i) => items[i]?.mode === mode && x?.first?.correct).length;
};

export const inversions = {
  id: ID,
  kind: 'chord',
  skill: 'inversions',
  practiceLabel: 'обернення тризвуків',
  creativeLabel: 'Послідовність створено',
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
    lab: 'Побачити й почути, де в акорді кварта.',
    guided: 'Шість кроків: від інтервалів до цілого акорду.',
    independent: 'Шість акордів: спершу по черзі, потім разом. Зараховується перша відповідь.',
    mission: 'Зробити бас плавнішим.',
    outro: 'Почути обернення в прелюдії Баха.'
  },
  help: {
    lab: 'Кожна дія переносить один звук. Слухай, де опинилася кварта.',
    guided: 'Шукай кварту: її немає — основний вид; вгорі — перше обернення; внизу — друге.',
    independent: 'Слухай два нижні звуки: терція чи кварта? Якщо акорд звучить разом, його можна розкласти — тоді відповідь позначиться як з допомогою.',
    mission: 'Обери форму, у якій найнижчий звук ближче до попереднього басу.',
    default: 'Бас — найнижчий звук. Обернення залежить від того, який звук акорду в басі.'
  },
  story(kind) {
    if (kind === 'intro') return {definition: inversionsIntro.definition, scene: inversionsIntro.scene};
    return {definition: makeStory(ID, kind), scene: storyVisual(ID, kind)};
  },
  resultExtra: s => ({plan: s.plan}),
  subResults: r => (r.plan ? [{label: 'Розкладені акорди', value: `${sub(r, 'arpeggio')} із 3`}, {label: 'Акорди разом', value: `${sub(r, 'chord')} із 3`}] : []),
  advice(r) {
    const a = sub(r, 'arpeggio'), c = sub(r, 'chord');
    if (a === 3 && c === 3) return 'Обернення чуються і по черзі, і разом. Спробуй знайти їх у знайомій музиці.';
    if (a >= 2 && c < 2) return 'Порада: одночасні акорди — окрема навичка. Потренуй перехід «по черзі → разом», слухаючи той самий акорд обома способами.';
    return 'Порада: потренуй розкладені акорди — шукай, де між сусідніми звуками з’являється кварта.';
  }
};
