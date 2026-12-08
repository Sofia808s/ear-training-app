/**
 * 5.9 «Місія: музична мова» (language-mission) — V5 contract LESSONS/5_9.
 * Goal: put motif, rhythm and dictation together — pitch + time + phrasing.
 * S01: a 4 + 4 theme with a known first note and rhythm:
 *   Мі Фа Соль Ре | Ре Мі Фа До, dotted rhythm (♩. ♪ ♩ ♩).
 * Lab «розбір теми»: hear the theme layer by layer (motif, rhythm, pitches,
 * phrasing), restore the second motif, name the rhythmic device.
 * Guided: one feature at a time (how the answer phrase relates, rhythm,
 * ending), the support fades. Independent: six mixed items on new themes.
 * Mission: record a new theme (the first note of each phrase is given),
 * then analyse the same theme — its answer phrase and its rhythm.
 * Typical error: overload — the help always says «Почни з мотиву».
 * Close-up: K. 331 is not checked against a score in this build, so the
 * close-up is an authored theme in the same period form (registry blocker).
 */
import {defineLesson} from '../define.js';
import {picker, line} from '../music.js';
import {picture} from '../picture.js';
import {story, part} from '../story.js';
import {AUTHORED} from '../pieces.js';

const ID = 'language-mission';
const C = 5;
const SCENE = 'desk';
const BPM = 76;

/* ---------------- material ---------------- */

/** Rhythms of one 4/4 bar with four notes (beats). */
const RHYTHMS = {
  even: {beats: [1, 1, 1, 1], label: 'Рівний ритм', text: 'чотири рівні чверті'},
  dotted: {beats: [1.5, 0.5, 1, 1], label: 'Пунктир', text: 'довгий звук із крапкою й короткий після нього'},
  sync: {beats: [0.5, 1, 0.5, 2], label: 'Синкопа', text: 'довший звук починається між долями'}
};

/** How the answer phrase relates to the first one. */
const RELATIONS = {
  repeat: {label: 'Повторює мотив', text: 'друга фраза починається тим самим мотивом, змінюється лише закінчення'},
  sequence: {label: 'Повторює вище чи нижче', text: 'друга фраза повторює форму першої на крок вище чи нижче'},
  contrast: {label: 'Новий мотив', text: 'друга фраза має інший мотив: інші кроки й стрибки'}
};

/**
 * Themes: two phrases of four notes on C4–C5 white keys (До мажор).
 * Sequences move every note one scale step; repeats keep the first three notes.
 */
const THEMES = {
  t01: {p1: [64, 65, 67, 62], p2: [62, 64, 65, 60], relation: 'sequence'},
  t02: {p1: [64, 65, 67, 64], p2: [62, 64, 65, 62], relation: 'sequence'},
  t03: {p1: [62, 64, 65, 62], p2: [60, 62, 64, 60], relation: 'sequence'},
  t04: {p1: [60, 64, 62, 60], p2: [62, 65, 64, 62], relation: 'sequence'},
  t05: {p1: [65, 64, 62, 64], p2: [64, 62, 60, 62], relation: 'sequence'},
  t06: {p1: [67, 65, 64, 62], p2: [67, 65, 64, 60], relation: 'repeat'},
  t07: {p1: [60, 62, 64, 65], p2: [60, 62, 64, 67], relation: 'repeat'},
  t08: {p1: [64, 67, 65, 62], p2: [64, 67, 65, 60], relation: 'repeat'},
  t09: {p1: [72, 71, 69, 67], p2: [72, 71, 69, 71], relation: 'repeat'},
  t10: {p1: [60, 64, 67, 64], p2: [65, 64, 62, 60], relation: 'contrast'},
  t11: {p1: [64, 65, 64, 62], p2: [67, 69, 71, 72], relation: 'contrast'},
  t12: {p1: [72, 67, 69, 67], p2: [65, 64, 65, 67], relation: 'contrast'},
  t13: {p1: [67, 67, 69, 67], p2: [60, 62, 64, 60], relation: 'contrast'}
};

const closed = th => th.p2.at(-1) % 12 === 0;
const notesOf = th => [...th.p1, ...th.p2];
const beatsOf = rh => [...RHYTHMS[rh].beats, ...RHYTHMS[rh].beats];
const scoreOf = (th, rh, bpm = BPM) => line(notesOf(th).map((m, i) => [m, beatsOf(rh)[i]]), {bpm});

const S01 = {theme: THEMES.t01, rhythm: 'dotted'};

/**
 * The theme on a staff (4/4, two bars). Layers: brackets over the motifs
 * (`motifs`), a phrase bracket over the whole (`phrase`), a caption.
 */
function view(sc, o = {}) {
  const spans = [];
  if (o.motifs) spans.push({a: 0, b: 3, label: 'мотив', level: 0}, {a: 4, b: 7, label: o.answerLabel ?? 'відповідь', level: 0});
  if (o.motifs === 'first') spans.pop();
  if (o.phrase) spans.push({a: 0, b: sc.events.length - 1, label: o.phraseLabel ?? 'тема', level: 1});
  return picture({
    id: o.id ?? 'v5lm', course: C, scene: o.scene ?? SCENE, frame: o.frame ?? null, events: sc.events, title: o.title, subtitle: o.subtitle,
    staff: o.hide ? null : {events: sc.events, meter: [4, 4], bars: o.bars ?? 2, progressive: o.progressive, brackets: spans, marks: o.marks ?? {}},
    neutral: o.hide ? (o.neutral ?? 'Нова тема') : undefined,
    caption: o.caption
  });
}

/* ---------------- stories ---------------- */

function intro() {
  const sc = scoreOf(S01.theme, S01.rhythm);
  const motif = line(S01.theme.p1.map((m, i) => [m, RHYTHMS.dotted.beats[i]]), {bpm: BPM});
  return story(ID, 'intro', [
    part('Тема з восьми звуків. Послухай її спокійно, цілком.', sc, f => view(sc, {frame: f, progressive: true}), {length: 8, tail: 1.2}),
    part('Мотив: чотири звуки з пунктиром — довгий, короткий, два рівні.', motif, f => view(motif, {frame: f, bars: 1, motifs: 'first'}), {length: 5, tail: 1}),
    part('Відповідь — той самий мотив на крок нижче, з крапкою на До.', sc,
      f => view(sc, {frame: f, motifs: true, phrase: true, caption: 'Мотив → відповідь → крапка на До'}), {length: 9, tail: 1.4})
  ]);
}

/**
 * Authored close-up: a four-bar period in 4/4, До мажор.
 * Bars 1–2 (question) end on Соль; bars 3–4 begin the same way and close on До.
 * The motif «♩. ♪ ♩ ♩» opens both halves.
 */
const PERIOD_NOTES = [
  [64, 1.5], [65, 0.5], [67, 1], [64, 1], [65, 1.5], [64, 0.5], [62, 2],
  [64, 1.5], [65, 0.5], [67, 1], [72, 1], [71, 0.5], [67, 0.5], [65, 0.5], [62, 0.5], [60, 2]
];

function outro() {
  const sc = line(PERIOD_NOTES, {bpm: 80});
  const base = {id: 'v5olm', scene: 'stand', title: 'Тема для розбору', subtitle: AUTHORED, bars: 4};
  const n = sc.events.length;
  const pic = (f, extra = {}) => picture({
    id: base.id, course: C, scene: base.scene, frame: f ?? null, events: sc.events, title: base.title, subtitle: base.subtitle,
    staff: {events: sc.events, meter: [4, 4], bars: 4, progressive: extra.progressive, brackets: extra.brackets ?? []},
    caption: extra.caption
  });
  const halves = [{a: 0, b: 6, label: 'питання', level: 1}, {a: 7, b: n - 1, label: 'відповідь', level: 1}];
  const motifs = [{a: 0, b: 3, label: 'мотив', level: 0}, {a: 7, b: 10, label: 'мотив', level: 0}];
  return story(ID, 'outro', [
    part('Навчальна п’єса в чотири такти. Послухай її цілком.', sc, f => pic(f, {progressive: true}), {length: 12, tail: 1.6}),
    part('Пунктирний мотив відкриває обидві половини. Перша зупиняється на Ре, друга — на До.', null,
      () => pic(null, {brackets: [...motifs, ...halves], caption: 'Питання — відповідь: мотив, ритм і крапка'}), {length: 9}),
    part('Почуй ще раз: мотив, ритм і фразування разом.', sc, f => pic(f, {brackets: [...motifs, ...halves]}), {length: 12, tail: 1.8})
  ]);
}

/* ---------------- laboratory: «розбір теми» ---------------- */

const LAYERS = {
  motif: {label: 'Мотив', after: 'Мотив — перші чотири звуки. З нього росте вся тема.',
    build: () => line(S01.theme.p1.map((m, i) => [m, RHYTHMS.dotted.beats[i]]), {bpm: BPM})},
  rhythm: {label: 'Ритм', after: 'Лише ритм на одному звуці: довгий, короткий, два рівні — і так двічі.',
    build: () => line(beatsOf('dotted').map(b => [67, b]), {bpm: BPM})},
  pitches: {label: 'Висоти', after: 'Лише висоти, рівними чвертями: мотив і його повтор на крок нижче.',
    build: () => line(notesOf(S01.theme).map(m => [m, 1]), {bpm: BPM})},
  phrasing: {label: 'Фразування', after: 'Усе разом: перша фраза зупиняється на Ре, друга приходить на До.',
    build: () => scoreOf(S01.theme, 'dotted')}
};

const LAB = [
  {
    id: 'LM-L1', kind: 'explore', need: 4,
    title: 'Розбери тему на шари.',
    lead: 'Кожна кнопка вмикає один шар теми. Послухай усі чотири.',
    prompt: 'Почни з мотиву.',
    options: Object.entries(LAYERS).map(([id, o]) => ({id, label: o.label, after: o.after, build: o.build})),
    picture: (api, frame, {choice}) => {
      if (!choice) return view(scoreOf(S01.theme, 'dotted'), {hide: true, neutral: 'Тема чекає на розбір'});
      const sc = LAYERS[choice].build();
      if (choice === 'motif') return view(sc, {frame, bars: 1, motifs: 'first', caption: 'Мотив'});
      if (choice === 'rhythm') return view(sc, {frame, caption: 'Ритм без висот'});
      if (choice === 'pitches') return view(sc, {frame, motifs: true, caption: 'Висоти без ритму'});
      return view(sc, {frame, motifs: true, phrase: true, caption: 'Висоти + ритм + фразування'});
    }
  },
  {
    id: 'LM-L2', kind: 'record',
    title: 'Віднови мотив відповіді.',
    lead: 'Друга фраза повторює мотив на крок нижче. Два її звуки стерлися.',
    target: notesOf(S01.theme), given: [0, 1, 2, 3, 4, 7], beats: beatsOf('dotted'), barAfter: 3, bpm: BPM,
    parts: [{label: 'Фраза 1', from: 0, to: 3}, {label: 'Фраза 2', from: 4, to: 7}],
    spans: () => [{a: 0, b: 3, label: 'мотив'}, {a: 4, b: 7, label: 'на крок нижче'}],
    hint: 'Ре — Мі — ? — ? — До. Порівняй із першою фразою: Мі — Фа — Соль — Ре.',
    explain: (api, r) => (r.allRight ? 'Так: Фа і До. Відповідь — той самий мотив на крок нижче.' : 'Порівняй із першою фразою: кожен звук відповіді на крок нижчий.')
  },
  {
    id: 'LM-L3', kind: 'choice', neutral: true,
    title: 'Який ритмічний прийом у мотиві?',
    lead: 'Послухай тему й зосередься лише на часі.',
    listen: {label: 'Послухати тему', build: () => scoreOf(S01.theme, 'dotted')},
    options: Object.entries(RHYTHMS).map(([id, r]) => ({id, label: r.label})), answer: 'dotted',
    explain: () => 'Пунктир: довгий звук із крапкою і короткий після нього, на початку кожної фрази.',
    art: (api, frame, {answered}) => view(scoreOf(S01.theme, 'dotted'), {frame, hide: !answered, motifs: answered})
  }
];

/* ---------------- practice: one feature at a time ---------------- */

const FEATURES = {
  relation: {
    title: 'Як відповідає друга фраза?',
    options: Object.entries(RELATIONS).map(([id, r]) => ({id, label: r.label})),
    answer: it => it.theme.relation,
    explain: it => `${RELATIONS[it.theme.relation].label}: ${RELATIONS[it.theme.relation].text}.`
  },
  rhythm: {
    title: 'Який ритмічний прийом у мотиві?',
    options: Object.entries(RHYTHMS).map(([id, r]) => ({id, label: r.label})),
    answer: it => it.rhythm,
    explain: it => `${RHYTHMS[it.rhythm].label}: ${RHYTHMS[it.rhythm].text}.`
  },
  ending: {
    title: 'Чим закінчується тема?',
    options: [{id: 'closed', label: 'Крапкою на тоніці'}, {id: 'open', label: 'Незавершено'}],
    answer: it => (closed(it.theme) ? 'closed' : 'open'),
    explain: it => (closed(it.theme) ? 'Тема приходить на До — тоніку. Думка закінчена.' : 'Тема зупиняється не на тоніці — думка ще чекає продовження.')
  }
};

const GUIDE = [
  {lead: 'Дужки показують мотив і відповідь. Порівняй їх.', support: 'full'},
  {lead: 'Ноти видно, підписів немає. Слухай, як рухається час.', support: 'notes'},
  {lead: 'Лише слух. Ноти покажемо після відповіді.', support: null}
];

function item(id, it, {graded, mode: m}) {
  const f = FEATURES[it.feature];
  const sc = scoreOf(it.theme, it.rhythm);
  return {
    id, kind: 'choice', graded, title: f.title,
    lead: graded ? 'Нова тема. Зараховується перша відповідь.' : m.lead,
    listen: {label: 'Послухати тему', build: () => sc},
    options: f.options, answer: f.answer(it),
    explain: () => f.explain(it),
    art: (api, frame, {answered}) => {
      if (answered) return view(sc, {frame, motifs: true, phrase: it.feature === 'ending', phraseLabel: closed(it.theme) ? 'тема → До' : 'тема без крапки'});
      if (!graded && m.support === 'full') return view(sc, {frame, motifs: true});
      if (!graded && m.support === 'notes') return view(sc, {frame});
      return view(sc, {frame, hide: true});
    }
  };
}

const guided = p => p.guided.map((it, i) => item('LM-G' + (i + 1), it, {graded: false, mode: GUIDE[i]}));
const independent = p => p.items.map((it, i) => item('LM-I0' + (i + 1), it, {graded: true, mode: {}}));

/* ---------------- mission: record and analyse a theme ---------------- */

function mission(p) {
  const {theme, rhythm} = p.mission;
  const sc = scoreOf(theme, rhythm);
  const analysis = (id, feature) => ({...item(id, {theme, rhythm, feature}, {graded: true, mode: {}}),
    title: `Твоя тема: ${FEATURES[feature].title.toLowerCase()}`,
    lead: 'Та сама тема з твого запису. Послухай і подивись на ноти: що в ній відбувається?',
    art: (api, frame, {answered}) => view(sc, {frame, motifs: answered, caption: answered ? '' : 'Записана тема'})
  });
  return [
    {
      id: 'LM-M1', kind: 'record', graded: true,
      title: 'Запиши нову тему.',
      lead: 'Дано перший звук кожної фрази й ритм. Почни з мотиву, потім віднови відповідь.',
      target: notesOf(theme), given: [0, 4], beats: beatsOf(rhythm), barAfter: 3, bpm: BPM,
      parts: [{label: 'Фраза 1', from: 0, to: 3}, {label: 'Фраза 2', from: 4, to: 7}],
      spans: () => [{a: 0, b: 3, label: 'мотив'}, {a: 4, b: 7, label: 'відповідь'}],
      hint: 'Почни з мотиву: перші чотири звуки. Потім порівняй з ними відповідь.',
      explain: (api, r) => (r.allRight ? 'Тему записано повністю. Тепер проаналізуй її.' : 'Не все збіглося. Порівняй рядки: де твій запис відходить від теми? Аналіз далі — на правильній темі.')
    },
    analysis('LM-M2', 'relation'),
    analysis('LM-M3', 'rhythm')
  ];
}

/* ---------------- plan ---------------- */

const POOL = Object.keys(THEMES).filter(k => THEMES[k] !== S01.theme);

export function plan(seed) {
  const {pick, shuffle} = picker(seed, 0x59a);
  const byRel = rel => shuffle(POOL.filter(k => THEMES[k].relation === rel));
  const seq = byRel('sequence'), rep = byRel('repeat'), con = byRel('contrast');
  const rhythms = () => shuffle(Object.keys(RHYTHMS));
  // Guided: one feature each, on three different themes.
  const guided = [
    {feature: 'relation', theme: THEMES[seq.pop()], rhythm: 'even'},
    {feature: 'rhythm', theme: THEMES[rep.pop()], rhythm: pick(['dotted', 'sync'])},
    {feature: 'ending', theme: THEMES[con.pop()], rhythm: pick(Object.keys(RHYTHMS))}
  ];
  // Mission: a theme not used in practice, with a rhythm that has a device.
  const missionTheme = THEMES[pick([seq, rep, con].filter(l => l.length > 2)).pop()];
  // Independent: two of each feature; relations balanced over the three kinds.
  const rest = shuffle([...seq, ...rep, ...con]);
  const relFirst = [seq.length ? seq[0] : rest[0], rep.length ? rep[0] : rest[1], con.length ? con[0] : rest[2]];
  const relPick = shuffle(relFirst).slice(0, 2);
  const others = rest.filter(k => !relPick.includes(k));
  const rh = [...rhythms(), ...rhythms()];
  const features = shuffle(['relation', 'relation', 'rhythm', 'rhythm', 'ending', 'ending']);
  // Ending items: one theme that closes on the tonic and one that stays open.
  const endings = [others.find(k => closed(THEMES[k])), others.find(k => !closed(THEMES[k]))].filter(Boolean);
  while (endings.length < 2) endings.push(others.find(k => !endings.includes(k)));
  const plain = others.filter(k => !endings.includes(k));
  const endOrder = shuffle(endings);
  let r = 0, o = 0, e = 0;
  const items = features.map((feature, i) => ({
    feature,
    theme: THEMES[feature === 'relation' ? relPick[r++] : feature === 'ending' ? endOrder[e++] : plain[o++ % plain.length]],
    rhythm: rh[i]
  }));
  return {guided, items, mission: {theme: missionTheme, rhythm: pick(['dotted', 'sync'])}};
}

export default defineLesson({
  id: ID, course: C, skill: 'form', practiceLabel: 'розбір теми', missionGraded: true,
  missionText: r => `${r.missionCorrect} із ${r.missionTotal}`,
  piece: {title: 'Тема для розбору', by: AUTHORED},
  plan, lab: LAB, guided, independent, mission, intro, outro,
  goals: {
    lab: 'Розібрати тему на шари: мотив, ритм, висоти, фразування.',
    guided: 'Чути одну ознаку теми за раз: відповідь, ритм, закінчення.',
    independent: 'Шість нових тем: змішані питання про відповідь, ритм і закінчення.',
    mission: 'Записати нову тему й проаналізувати її.',
    outro: 'Почути, як мотив, ритм і фразування складаються в цілу тему.'
  },
  help: {
    default: 'Почни з мотиву: перші чотири звуки. Потім порівняй з ними другу фразу.',
    mission: 'Почни з мотиву: запиши перші чотири звуки, а відповідь порівнюй із ними.'
  },
  adviceWeak: 'Порада: розбирай тему по одному шару — спершу мотив, потім ритм, потім закінчення.'
});
