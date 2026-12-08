// Excerpts of real works used in the final stories of the five pilot lessons.
//
// Each excerpt is written once, in quarter-note units, per staff. The same events produce
// the engraved score and the audio (toScore), so a highlighted note is always the note heard.
// Sources and editorial status are stated per excerpt; where a fragment is a teaching
// reduction it says so, and nothing is presented as a complete or continuous performance
// unless it is one.

const ev = (at, midi, value, extra = {}) => ({at, duration: value, value, notes: [midi], ...extra});

/** A melody from [midi, value] pairs (a bare number is a quarter), starting at `start` quarters. */
const line = (start, list) => list.reduce((out, n) => {
  const [midi, value] = Array.isArray(n) ? n : [n, 1];
  const at = out.length ? out.at(-1).at + out.at(-1).value : start;
  out.push(ev(at, midi, value));
  return out;
}, []);

// Frère Jacques, eight bars in C major (shared by both canon voices).
const FRERE = [60, 62, 64, 60, 60, 62, 64, 60, 64, 65, [67, 2], 64, 65, [67, 2],
  [67, .5], [69, .5], [67, .5], [65, .5], 64, 60, [67, .5], [69, .5], [67, .5], [65, .5], 64, 60,
  60, 55, [60, 2], 60, 55, [60, 2]];
// Pachelbel's ground: D3 A2 B2 F#2 G2 D2 G2 A2, crotchets, two bars.
const GROUND = [50, 45, 47, 42, 43, 38, 43, 45];

export const REPERTOIRE = {
  shchedryk: {
    title: 'Щедрик',
    composer: 'Микола Леонтович (обробка народної щедрівки)',
    source: 'IMSLP, Леонтович «Щедрик»; мотив сопрано, навчальний запис без ключових знаків (знаки при нотах).',
    status: 'Чотири такти остинатного мотиву; темп навчальний.',
    meter: [3, 4], fifths: 0, bpm: 90,
    staves: {
      treble: [0, 3, 6, 9].flatMap(b => [
        ev(b, 70, 1, {name: 'Bb4'}), ev(b + 1, 69, .5), ev(b + 1.5, 70, .5, {name: 'Bb4'}), ev(b + 2, 67, 1)
      ])
    }
  },

  furElise: {
    title: 'До Елізи',
    composer: 'Людвіг ван Бетховен, WoO 59',
    source: 'IMSLP, WoO 59 (перше видання 1867, Nohl); затакт і такти 1–3, обидві руки.',
    status: 'Справжній початок твору в повільнішому темпі (шістнадцята = 0,25 с).',
    meter: [3, 8], fifths: 0, pickup: .5, bpm: 60,
    staves: {
      treble: [
        ev(0, 76, .25), ev(.25, 75, .25, {name: 'D#5'}),
        ev(.5, 76, .25), ev(.75, 75, .25, {name: 'D#5'}), ev(1, 76, .25), ev(1.25, 71, .25), ev(1.5, 74, .25), ev(1.75, 72, .25),
        ev(2, 69, .5), ev(2.75, 60, .25), ev(3, 64, .25), ev(3.25, 69, .25),
        ev(3.5, 71, .5), ev(4.25, 64, .25), ev(4.5, 68, .25, {name: 'G#4'}), ev(4.75, 71, .25)
      ],
      bass: [
        ev(2, 45, .25), ev(2.25, 52, .25), ev(2.5, 57, .25),
        ev(3.5, 40, .25), ev(3.75, 52, .25), ev(4, 56, .25, {name: 'G#3'})
      ]
    },
    // Thirds between concrete neighbouring notes of the right hand (indices into staves.treble).
    thirds: [
      {from: 5, to: 6, label: 'м.3', names: 'Сі–Ре'},
      {from: 7, to: 8, label: 'м.3', names: 'До–Ля'},
      {from: 9, to: 10, label: 'в.3', names: 'До–Мі'}
    ]
  },

  twinkle: {
    title: 'Ah, vous dirai-je, maman',
    composer: 'тема варіацій В. А. Моцарта, K. 265',
    source: 'Тема K. 265 (IMSLP), до мажор, 2/4; мелодія теми без супроводу.',
    status: 'Навчальна одноголоса редукція теми: такти 1–8.',
    meter: [2, 4], fifths: 0, bpm: 88,
    staves: {
      treble: [60, 60, 67, 67, 69, 69, [67, 2], 65, 65, 64, 64, 62, 62, [60, 2]].reduce((out, n) => {
        const [midi, value] = Array.isArray(n) ? n : [n, 1];
        const at = out.length ? out.at(-1).at + out.at(-1).value : 0;
        out.push(ev(at, midi, value));
        return out;
      }, [])
    }
  },

  prelude: {
    title: 'Прелюдія до мажор',
    composer: 'Йоганн Себастьян Бах, BWV 846',
    source: 'Mutopia / IMSLP, ДТК I; такти 1 і 5.',
    status: 'Права рука — точний запис фігурації; ліва рука показана як звуки До4 і Мі4 без голосоведення й ліг.',
    meter: [4, 4], fifths: 0, bpm: 96,
    bars: {
      1: {upper: [67, 72, 76], lower: [60, 64], chord: 'До мажор, бас До'},
      5: {upper: [69, 76, 81], lower: [60, 64], chord: 'ля мінор, бас До'}
    }
  },

  lullaby: {
    title: 'Ой ходить сон коло вікон',
    composer: 'українська народна колискова',
    source: 'Варіант із Вінниччини (Томашпільський р-н), збірник Н. Матвієнко; дані уроку folk_excerpt.',
    status: 'Фрагмент початку пісні; потребує звіряння авторкою з першоджерелом.',
    meter: [2, 4], fifths: 0, bpm: 72,
    staves: {
      treble: [ev(0, 64, .5), ev(.5, 64, 1), ev(1.5, 67, .5), ev(2, 67, 1), ev(3, 67, .5), ev(3.5, 69, .5), ev(4, 71, .5), ev(4.5, 69, .5)]
    },
    endAt: 5
  },

  odeToJoy: {
    title: 'Ода до радості',
    composer: 'Людвіг ван Бетховен, Симфонія №9, фінал',
    source: 'Симфонія №9 op. 125, фінал, перший виклад теми (віолончелі й контрабаси, ре мажор); звірити з партитурою IMSLP.',
    status: 'Тема, такти 1–8, без супроводу, як у першому викладі; записано октавою вище звучання для зручного читання.',
    meter: [4, 4], fifths: 2, bpm: 104,
    staves: {
      treble: line(0, [66, 66, 67, 69, 69, 67, 66, 64, 62, 62, 64, 66, [66, 1.5], [64, .5], [64, 2],
        66, 66, 67, 69, 69, 67, 66, 64, 62, 62, 64, 66, [64, 1.5], [62, .5], [62, 2]])
    }
  },

  frereJacques: {
    title: 'Frère Jacques',
    composer: 'французька народна пісня-канон',
    source: 'Загальновідома народна мелодія; до мажор, 4/4; звірити варіант з опублікованим збірником.',
    status: 'Канон на два голоси: другий голос вступає з третього такту; вісім тактів першого голосу.',
    meter: [4, 4], fifths: 0, bpm: 104,
    layerNames: {treble: 'Перший голос', canon: 'Другий голос (вступає пізніше)'},
    staves: {
      treble: line(0, FRERE),
      canon: line(8, FRERE).filter(e => e.at < 32)
    },
    endAt: 32
  },

  inventionOne: {
    title: 'Інвенція №1',
    composer: 'Й. С. Бах, BWV 772',
    source: 'Bach-Gesellschaft; нотний текст Mutopia Project (bach-invention-01.ly, CC BY-SA 3.0), такти 1–2.',
    status: 'Справжні такти 1–2 обох голосів; прикраси (трель) не виконуються.',
    meter: [4, 4], fifths: 0, bpm: 60,
    layerNames: {treble: 'Верхній голос', bass: 'Нижній голос'},
    staves: {
      treble: [
        ...line(0.25, [[60, .25], [62, .25], [64, .25], [65, .25], [62, .25], [64, .25], [60, .25], [67, .5], [72, .5], [71, .5], [72, .5]]),
        ...line(4, [[74, .25], [67, .25], [69, .25], [71, .25], [72, .25], [69, .25], [71, .25], [67, .25], [74, .5], [79, .5], [77, .5], [79, .5]])
      ],
      bass: [
        ...line(2.25, [[48, .25], [50, .25], [52, .25], [53, .25], [50, .25], [52, .25], [48, .25]]),
        ...line(4, [[55, .5], [43, .5]]),
        ...line(6.25, [[55, .25], [57, .25], [59, .25], [60, .25], [57, .25], [59, .25], [55, .25]])
      ]
    }
  },

  entertainer: {
    title: 'The Entertainer',
    composer: 'Скотт Джоплін, 1902',
    source: 'Репродукція першого видання (1902); нотний текст Mutopia Project (entertainer.ly), вступ, такти 1–2, верхній голос.',
    status: 'Справжні такти 1–2 вступу (2/4), верхній голос; у першому виданні нижній голос дублює мелодію.',
    meter: [2, 4], fifths: 0, bpm: 72,
    staves: {
      treble: [
        ...line(0, [[86, .25], [88, .25], [84, .25], [81, .5], [83, .25], [79, .5]]),
        ...line(2, [[74, .25], [76, .25], [72, .25], [69, .5], [71, .25], [67, .5]])
      ]
    }
  },

  chopinPrelude20: {
    title: 'Прелюдія до мінор',
    composer: 'Фридерик Шопен, op. 28 №20',
    source: 'Edition Peters; нотний текст Mutopia Project (chopin.prelude.op28.no20.ly, public domain), такти 1–2, обидві руки.',
    status: 'Справжні такти 1–2 (Largo); затримання на третій долі записано окремим голосом. Педаль не відтворюється.',
    meter: [4, 4], fifths: -3, bpm: 46,
    layerNames: {upper: 'Права рука', inner: 'Права рука, нижній голос', lower: 'Ліва рука'},
    // Bar 1: c – f7 (A♭ over F) – G7 with E♭–D, G–F suspension – c. Bar 2: A♭ – D♭ – E♭7 with C–B♭, E♭–D♭ – A♭.
    chords: ['до мінор', 'фа мінор (септакорд)', 'соль мажор (D7)', 'до мінор', 'ля♭ мажор', 'ре♭ мажор', 'мі♭ мажор (D7)', 'ля♭ мажор'],
    staves: {
      upper: [
        {at: 0, duration: 1, value: 1, notes: [55, 60, 63, 67], names: ['G3', 'C4', 'Eb4', 'G4']},
        {at: 1, duration: 1, value: 1, notes: [56, 60, 63, 68], names: ['Ab3', 'C4', 'Eb4', 'Ab4']},
        {at: 2, duration: .75, value: .75, notes: [63, 67], names: ['Eb4', 'G4']},
        {at: 2.75, duration: .25, value: .25, notes: [62, 65]},
        {at: 3, duration: 1, value: 1, notes: [51, 55, 60, 63], names: ['Eb3', 'G3', 'C4', 'Eb4']},
        {at: 4, duration: 1, value: 1, notes: [51, 56, 60, 63], names: ['Eb3', 'Ab3', 'C4', 'Eb4']},
        {at: 5, duration: 1, value: 1, notes: [53, 56, 61, 65], names: ['F3', 'Ab3', 'Db4', 'F4']},
        {at: 6, duration: .75, value: .75, notes: [60, 63], names: ['C4', 'Eb4']},
        {at: 6.75, duration: .25, value: .25, notes: [58, 61], names: ['Bb3', 'Db4']},
        {at: 7, duration: 1, value: 1, notes: [48, 51, 56, 60], names: ['C3', 'Eb3', 'Ab3', 'C4']}
      ],
      inner: [
        {at: 2, duration: 1, value: 1, notes: [55, 59]},
        {at: 6, duration: 1, value: 1, notes: [49, 51, 55], names: ['Db3', 'Eb3', 'G3']}
      ],
      lower: [
        {at: 0, duration: 1, value: 1, notes: [36, 48]}, {at: 1, duration: 1, value: 1, notes: [29, 41]},
        {at: 2, duration: 1, value: 1, notes: [31, 43]}, {at: 3, duration: 1, value: 1, notes: [36, 43, 48]},
        {at: 4, duration: 1, value: 1, notes: [32, 44], names: ['Ab1', 'Ab2']}, {at: 5, duration: 1, value: 1, notes: [25, 37], names: ['Db1', 'Db2']},
        {at: 6, duration: 1, value: 1, notes: [27, 39], names: ['Eb1', 'Eb2']}, {at: 7, duration: 1, value: 1, notes: [32, 44], names: ['Ab1', 'Ab2']}
      ]
    }
  },

  gymnopedie1: {
    title: 'Гімнопедія №1',
    composer: 'Ерік Саті, 1888',
    source: 'Нотний текст Mutopia Project (gymnopedie_1.ly), такти 1–9: бас, акорди й мелодія.',
    status: 'Справжні такти 1–9 (Lent et douloureux), темп навчальний; педаль не відтворюється.',
    meter: [3, 4], fifths: 2, bpm: 66,
    layerNames: {melody: 'Мелодія', chords: 'Акорди', bass: 'Бас'},
    // G2 + B3 D4 F♯4 = соль мажорний септакорд; D3 + A3 C♯4 F♯4 = ре мажорний септакорд.
    staves: {
      melody: [
        ev(13, 78, 1), ev(14, 81, 1), ev(15, 79, 1), ev(16, 78, 1), ev(17, 73, 1),
        ev(18, 71, 1), ev(19, 73, 1), ev(20, 74, 1), ev(21, 69, 3), ev(24, 66, 3)
      ],
      chords: Array.from({length: 9}, (_, b) => ({at: b * 3 + 1, duration: 2, value: 2, notes: b % 2 ? [57, 61, 66] : [59, 62, 66]})),
      bass: Array.from({length: 9}, (_, b) => ev(b * 3, b % 2 ? 50 : 43, 3))
    }
  },

  pachelbelCanon: {
    title: 'Канон ре мажор',
    composer: 'Йоганн Пахельбель',
    source: 'Канон і жига ре мажор, P. 37 (IMSLP): бас-континуо й перша скрипка, такти 1–6.',
    status: 'Справжні такти 1–6 двох партій; друга й третя скрипки не показані.',
    meter: [4, 4], fifths: 2, bpm: 60,
    layerNames: {treble: 'Перша скрипка', bass: 'Бас (повторюється)'},
    staves: {
      treble: line(8, [[78, 2], [76, 2], [74, 2], [73, 2], [71, 2], [69, 2], [71, 2], [73, 2]]),
      bass: line(0, [...GROUND, ...GROUND, ...GROUND])
    }
  }
};

/** One bar of the prelude: the right-hand figure (8th rest + 6 sixteenths, twice) and the left-hand notes. */
export function preludeBar(number) {
  const bar = REPERTOIRE.prelude.bars[number];
  const upper = [];
  for (const half of [0, 2]) [0, 1, 2, 0, 1, 2].forEach((k, i) => upper.push(ev(half + .5 + i * .25, bar.upper[k], .25)));
  const lower = [0, 2].map(at => ({at, duration: 2, value: 2, notes: bar.lower}));
  return {upper, lower};
}

/**
 * Audio score for staves of an excerpt: one list of events in seconds, plus for every staff
 * the index of each written note in that list (so graphics can ask "is this note sounding?").
 */
export function toScore(staves, bpm, {articulation = .92, velocity = 76} = {}) {
  const k = 60 / bpm, events = [], index = {};
  for (const [name, list] of Object.entries(staves)) {
    index[name] = list.map(e => {
      events.push({at: e.at * k, duration: Math.max(.08, e.duration * k * articulation), notes: e.notes, velocity: (e.velocity ?? velocity) / 127});
      return events.length - 1;
    });
  }
  const order = events.map((e, i) => i).sort((a, b) => events[a].at - events[b].at || a - b);
  const remap = new Map(order.map((old, i) => [old, i]));
  for (const name of Object.keys(index)) index[name] = index[name].map(i => remap.get(i));
  const sorted = order.map(i => events[i]);
  const end = Math.max(...sorted.map(e => e.at + e.duration));
  return {score: {events: sorted, duration: end + .3}, index};
}
