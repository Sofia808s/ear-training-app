import {clip, concat, line, score, tonalPhrase, inversionNotes, shuffle, rng} from './material.js';

const labels = {
  thirds: [['3', 'Мала терція'], ['4', 'Велика терція']],
  'chord-inversions': [['0', 'Основний вид'], ['1', 'Перше обернення'], ['2', 'Друге обернення']]
};
const task = (title, sc, answer, options, extra = {}) => ({type: 'choice', title, score: sc, answer, options, ...extra});
const options = entries => entries.map(([id, label]) => ({id, label}));
/** A demonstration step: the learner acts, listens and reads a conclusion; nothing is graded. */
const demo = (title, steps, conclusion, extra = {}) => ({type: 'demo', title, steps, conclusion, ...extra});
/** The same phrase with one note left silent, so the learner hears where the gap is. */
const withGap = (sc, index) => score(sc.events.filter((_, i) => i !== index), sc.duration);
const broken = notes => line(notes, {spacing: .75, duration: .65});

export function guided(id) {
  if (id === 'feel-pulse') return [
    {type: 'tap', title: 'Відстукай 8 рівних долей разом зі звуком.', bpm: 80, count: 8, visual: true},
    {type: 'tap', title: 'Тримай пульс на слух — без світлової опори.', bpm: 72, count: 8, visual: false},
    {type: 'tap', title: 'Після відліку продовж 4 долі в тиші, у тому самому темпі.', bpm: 80, count: 4, silent: true, visual: false}
  ];

  if (id === 'thirds') return [[62, 65], [67, 71], [65, 68]].map((ns, i) => task('Яка відстань між двома звуками?', line(ns), String(ns[1] - ns[0]), options(labels[id]), {
    support: i === 0 ? 'graphic' : i === 1 ? 'named' : 'optional',
    references: [{label: 'Мала терція', score: line([60, 63]), notes: [60, 63]}, {label: 'Велика терція', score: line([60, 64]), notes: [60, 64]}],
    notes: ns
  }));

  if (id === 'tonic') {
    const phrase = root => [0, 4, 7, 5, 2].map(n => root + n);
    const g1 = phrase(60), g2 = phrase(62), g3 = phrase(65);
    return [
      {type: 'candidates', title: 'Яке завершення закінчується тонікою?', root: 60, notes: g1, skipOriginal: true,
        candidates: [tonalPhrase(60, [...g1, 60]), tonalPhrase(60, [...g1, 64])], answer: '0',
        listenLabel: 'Послухати два завершення', partLabels: ['Перше завершення', 'Друге завершення'], choiceLabels: ['Перше', 'Друге']},
      demo('Уяви повернення до опори.', [
        {action: 'Послухати й подумки продовжити', score: tonalPhrase(62, g2), silence: 2, hold: 'Уяви наступний звук…'},
        {action: 'Почути тоніку', score: tonalPhrase(62, [...g2, 62])}
      ], 'Ре — тоніка цієї тональності: після неї фраза звучить завершено.', {root: 62, notes: g2}),
      {type: 'candidates', title: 'Який звук є тонікою?', root: 65, notes: g3, options: [69, 65], answer: '1',
        score: tonalPhrase(65, g3), candidates: [tonalPhrase(65, [...g3, 69]), tonalPhrase(65, [...g3, 65])],
        preview: [{label: 'Фраза', score: tonalPhrase(65, g3)}, {label: 'Перший звук', score: line([69], {duration: 1})}, {label: 'Другий звук', score: line([65], {duration: 1})}],
        listenLabel: 'Послухати фразу й два звуки', choiceLabels: ['Перший звук', 'Другий звук']}
    ];
  }

  if (id === 'chord-inversions') {
    const all = [0, 1, 2].map(i => inversionNotes(60, i));
    const refs = all.map((n, i) => ({label: labels[id][i][1], score: line(n, {simultaneous: true, duration: 2}), notes: n}));
    return [
      demo('Почуй терцію і чисту кварту.', [{action: 'Послухати терцію й кварту', score: clip(id, 'inversion_quarta_compare')}],
        'Терція До–Мі вужча, чиста кварта До–Фа ширша.', {reveal: true, part: 1, intervalCompare: true, notes: [60, 64, 60, 65]}),
      ...all.map((ns, i) => task('Де чиста кварта між сусідніми звуками?', broken(ns), ['none', 'top', 'bottom'][i],
        options([['none', 'Кварти немає'], ['top', 'Між верхніми звуками'], ['bottom', 'Між нижніми звуками']]), {reveal: true, part: 1, notes: ns})),
      demo('Порівняй: кварта переходить згори вниз.', [{action: 'Послухати два обернення', score: concat([broken(all[1]), broken(all[2])])}],
        'У першому оберненні кварта Соль–До вгорі, у другому — внизу.', {part: 2, reveal: true, notes: all[1], accent: true}),
      ...all.map(ns => demo('Почуй ті самі звуки разом.', [{action: 'Послухати розкладено й разом', score: concat([broken(ns), line(ns, {simultaneous: true, duration: 2})])}],
        'Розкладені й одночасні звуки утворюють той самий акорд.', {part: 3, reveal: true, notes: ns})),
      task('Яке розташування чуєш?', line([62, 65, 70], {simultaneous: true, duration: 2}), '1', options(labels[id]), {part: 4, references: refs, notes: [62, 65, 70]})
    ].map(t => t.accent ? {...t, steps: t.steps.map(step => ({...step, score: {...step.score, events: step.score.events.map(e => ({...e, velocity: e.notes.some(n => n === 67 || n === 72) ? 85 / 127 : 68 / 127}))}}))} : t);
  }

  if (id === 'melodic-dictation') {
    const g1 = line([60, 62, 64, 62]), g2 = line([60, 62, 64, 65]);
    return [
      {type: 'candidates', title: 'Яким шляхом рухається мелодія?', score: g1, answer: '0', notes: [60, 62, 64, 62],
        candidates: [g1, line([60, 62, 60, 62])], contours: [[60, 62, 64, 62], [60, 62, 60, 62]],
        preview: [{label: 'Мелодія', score: g1}], listenLabel: 'Послухати мелодію', choiceLabels: ['Перший контур', 'Другий контур']},
      {type: 'candidates', title: 'Який звук пропущено?', score: g2, answer: '0', notes: [60, 62, 64, 65], missingNote: 2,
        candidates: [g2, line([60, 62, 65, 65])],
        preview: [{label: 'Мелодія', score: g2}, {label: 'Місце пропуску', score: withGap(g2, 2)}, {label: 'Варіант A', score: g2}, {label: 'Варіант B', score: line([60, 62, 65, 65])}],
        listenLabel: 'Послухати мелодію й варіанти', choiceLabels: ['Вставити A', 'Вставити B']},
      {type: 'input', title: 'Віднови три звуки після заданого Ре4.', notes: [62, 64, 65, 64], score: line([62, 64, 65, 64]), answer: [64, 65, 64]}
    ];
  }
}

export function independent(id, s) {
  return s.items.map(item => {
    if (id === 'feel-pulse') {
      if (item.kind === 'choice') return {
        type: 'candidates', title: 'Яка послідовність рівномірна?', skipOriginal: true,
        candidates: item.order.map(k => clip(id, k)), answer: String(item.order.indexOf('steady')),
        listenLabel: 'Послухати обидві', previewGap: .8, partLabels: ['Перша послідовність', 'Друга послідовність'], choiceLabels: ['Перша', 'Друга']
      };
      return {...item, type: 'tap', title: item.phrase ? 'Відстукай 8 долей усередині музичної фрази.' : 'Почуй відлік і продовж пульс у тиші.', visual: false};
    }
    if (id === 'thirds' || id === 'chord-inversions') return {...item, type: 'choice', title: id === 'thirds' ? 'Яку терцію чуєш?' : 'Яке розташування тризвуку чуєш?', options: options(labels[id])};
    if (id === 'tonic') return {
      ...item, type: 'candidates', title: 'Який звук є тонікою?',
      preview: [{label: 'Фраза', score: item.score}, {label: 'Перший звук', score: line([item.options[0]], {duration: 1})}, {label: 'Другий звук', score: line([item.options[1]], {duration: 1})}],
      listenLabel: 'Послухати фразу й два звуки', choiceLabels: ['Перший звук', 'Другий звук']
    };
    return {...item, type: 'input', title: 'Послухай і віднови мелодію. Перший звук уже заданий.'};
  });
}

export function missions(id, s) {
  const r = rng(s.seed + 91);
  if (id === 'feel-pulse') return [{type: 'rhythm', title: 'Створи ритм і відчуй під ним рівні долі.', bpm: 80}];

  if (id === 'thirds') return [[60, 62, 64, 67, 65], [65, 67, 69, 73, 72]].map((ns, i) => {
    const fill = shuffle(i ? [72, 73] : [67, 68], r), phrase = line(ns);
    const candidates = fill.map(n => line(ns.map((x, j) => j === 3 ? n : x)));
    return {
      type: 'candidates', title: 'Віднови пропущений четвертий звук.', score: phrase, answer: String(fill.indexOf(ns[3])),
      candidates, fill, notes: ns, missing: 3, slots: 5, resultPlayback: true,
      preview: [{label: 'Фраза', score: phrase}, {label: 'Місце пропуску', score: withGap(phrase, 3)}, {label: 'Варіант A', score: candidates[0]}, {label: 'Варіант B', score: candidates[1]}],
      listenLabel: 'Послухати фразу й варіанти', choiceLabels: ['Вставити A', 'Вставити B']
    };
  });

  if (id === 'tonic') return [60, 65].map(root => {
    const ns = [0, 4, 7, 5, 11].map(n => n + root), ends = shuffle([12, 16, 19], r);
    return {
      type: 'candidates', title: 'Заверши фразу тонікою.', ending: true, root, notes: [...ns, root + 12],
      fill: ends.map(n => root + n), missing: 5, slots: 6, resultPlayback: true, skipOriginal: true,
      score: tonalPhrase(root, ns), answer: String(ends.indexOf(12)),
      candidates: ends.map(n => tonalPhrase(root, [...ns, root + n])),
      listenLabel: 'Послухати три завершення', partLabels: ['Закінчення A', 'Закінчення B', 'Закінчення C'],
      choiceLabels: ['Закінчення A', 'Закінчення B', 'Закінчення C']
    };
  });

  if (id === 'chord-inversions') {
    const order = shuffle(['mission_A', 'mission_B'], r);
    return [{
      type: 'candidates', title: 'У якому варіанті бас рухається плавніше?', skipOriginal: true,
      candidates: order.map(k => clip(id, k)), answer: String(order.indexOf('mission_B')),
      bass: order.map(k => k === 'mission_A' ? [60, 65, 67, 60] : [60, 60, 59, 60]),
      listenLabel: 'Послухати обидва варіанти'
    }];
  }

  const sc = clip(id, 'folk_mission'), ns = sc.events.map(e => e.notes[0]);
  return [{type: 'input', title: 'Віднови три звуки колискової після заданого Мі4.', score: sc, notes: ns, answer: ns.slice(1), folk: true}];
}

export function labTasks(id) {
  if (id === 'feel-pulse') return [
    {title: 'Послухай чотири рівні удари.', action: 'Послухати', score: clip(id, 'steady')},
    {title: 'Відстукай чотири удари разом.', action: 'Почати відлік', type: 'tap', bpm: 80, count: 4, visual: true},
    {title: 'Зроби пульс швидшим.', action: 'Швидше', score: {...clip(id, 'steady'), events: clip(id, 'steady').events.map(e => ({...e, at: e.at * 80 / 96})), duration: 3}, bpm: 96},
    {title: 'Долі ближче одна до одної — відстукай разом.', action: 'Почати відлік', type: 'tap', bpm: 96, count: 4, visual: true},
    {title: 'А тепер — повільніше.', action: 'Повільніше', score: {...clip(id, 'steady'), events: clip(id, 'steady').events.map(e => ({...e, at: e.at * 80 / 64})), duration: 4.2}, bpm: 64},
    {title: 'Проміжки довші — відстукай чотири повільні долі.', action: 'Почати відлік', type: 'tap', bpm: 64, count: 4, visual: true}
  ];
  if (id === 'thirds') return [
    {title: 'До–Мі. Зміни лише верхній звук.', action: 'Опустити Мі на півтон', score: line([60, 64]), nextScore: line([60, 63]), notes: [60, 64]},
    {title: 'До–Мі♭: відстань стала меншою.', action: 'Повернути Мі', score: line([60, 63]), nextScore: line([60, 64]), notes: [60, 63]},
    {title: 'Відстань зберігається в іншому місці.', action: 'Перенести обидва звуки', score: line([60, 64]), nextScore: line([65, 69]), notes: [60, 64]},
    {title: 'Фа–Ля. Послухай звуки разом.', action: 'Поєднати звуки', score: line([65, 69]), nextScore: line([65, 69], {simultaneous: true, duration: 2}), notes: [65, 69]},
    {title: 'Відстань та сама, звуки разом.', action: 'Завершити', score: line([65, 69], {simultaneous: true, duration: 2}), notes: [65, 69]}
  ];
  if (id === 'tonic') return [
    {title: 'Почуй фразу, якій бракує завершення.', action: 'Почути завершення', score: clip(id, 'context_open'), nextScore: clip(id, 'context_complete')},
    {title: 'До — тоніка цієї тональності.', action: 'Змінити тональність', score: clip(id, 'context_complete'), nextScore: clip(id, 'context_transposed')},
    {title: 'Мелодія змінилася за висотою, відчуття повернення збереглося.', action: 'Завершити', score: clip(id, 'context_transposed')}
  ];
  if (id === 'chord-inversions') return [
    {title: 'Перенеси нижнє До на октаву вгору.', action: 'Перенести До', score: concat([clip(id, 'root'), clip(id, 'inversion_root_broken')]), nextScore: clip(id, 'inversion_first_broken'), notes: [60, 64, 67]},
    {title: 'Кварта тепер угорі. Перенеси нижнє Мі.', action: 'Перенести Мі', score: clip(id, 'inversion_first_broken'), nextScore: clip(id, 'inversion_second_broken'), notes: [64, 67, 72]},
    {title: 'Кварта тепер унизу.', action: 'Завершити', score: clip(id, 'inversion_second_broken'), notes: [67, 72, 76]}
  ];
  return [
    {title: 'Послухай мелодію цілком.', action: 'Показати напрямок', score: clip(id, 'demo'), notes: null},
    {title: 'Поміть рух між звуками.', action: 'Знайти першу ноту', score: clip(id, 'demo'), notes: [60, 64, 67, 64, 62]},
    {title: 'Перший звук — До4. Натисни Мі4 для другого.', action: 'Мі4', score: clip(id, 'anchor'), key: 64},
    {title: 'Кожна нота займає своє місце.', action: 'Послухати запис', score: clip(id, 'demo'), notes: [60, 64, 67, 64, 62]},
    {title: 'Мелодію можна відновлювати частинами.', action: 'Завершити', score: clip(id, 'demo'), notes: [60, 64, 67, 64, 62]}
  ];
}
