// Control scene 1 · Відчуй пульс — the metronome and the time strip.
import {materials, wall, desk} from '../../lesson-art/materials.js';
import {tapScore, assessTaps, clip, score} from '../../pilots-v1/material.js';

const P = 'pulse';
const TEMPI = [64, 80, 96];

/** The lesson's own steady clip (C5, 80 BPM), retimed to the chosen tempo. */
function steadyAt(bpm) {
  const base = clip('feel-pulse', 'steady'), k = 80 / bpm;
  return score(base.events.map(e => ({...e, at: e.at * k})), base.duration * k);
}

/** Weight height on the rod: higher weight = slower tempo, as on a real metronome. */
const weightFor = bpm => 0.38 + (96 - bpm) / 32 * 0.36;

function geometry(f) {
  if (f.narrow) return {
    deskTop: 520, metro: {x: 360, base: 470, h: 360, w: 230},
    strip: {x: 40, y: 560, w: 640, h: 180}, pad: {x: 110, y: 780, w: 500, h: 150}, perSecond: 92
  };
  return {
    deskTop: 470, metro: {x: 270, base: 600, h: 420, w: 270},
    strip: {x: 500, y: 140, w: 660, h: 220}, pad: {x: 560, y: 520, w: 520, h: 150}, perSecond: 104
  };
}

function metronome({x, base, h, w}, angle, weight, bpm) {
  const top = base - h, half = w / 2, topHalf = w * .16;
  const pivotY = base - h * .2, rod = h * .74;
  const wy = pivotY - rod * weight;
  const marks = [];
  for (let t = 40; t <= 208; t += 8) {
    const r = 0.38 + (96 - t) / 32 * 0.36;
    if (r < .12 || r > .98) continue;
    const y = pivotY - rod * r, major = [60, 72, 80, 96, 120].includes(t);
    marks.push(`<line x1="${x + 8}" x2="${x + (major ? 24 : 17)}" y1="${y}" y2="${y}" stroke="#7b5a35" stroke-width="${major ? 1.6 : 1}"/>`
      + (major ? `<text x="${x + 28}" y="${y + 4}" font-size="12" font-weight="800" fill="#6d4c2b">${t}</text>` : ''));
  }
  return `<g class="metronome">
    <ellipse cx="${x}" cy="${base + 6}" rx="${half * 1.25}" ry="16" fill="#3c2414" opacity=".25"/>
    <path d="M${x - half} ${base} L${x - topHalf} ${top} L${x + topHalf} ${top} L${x + half} ${base}Z" fill="url(#${P}-walnut)"/>
    <path d="M${x - half} ${base} L${x - topHalf} ${top} L${x + topHalf} ${top} L${x + half} ${base}Z" fill="url(#${P}-grain)"/>
    <path d="M${x + half} ${base} L${x + topHalf} ${top} L${x + topHalf + 18} ${top + 10} L${x + half + 22} ${base - 4}Z" fill="url(#${P}-walnut-side)"/>
    <path d="M${x - half} ${base} L${x - topHalf} ${top} L${x - topHalf + 8} ${top} L${x - half + 12} ${base}Z" fill="#d9a66e" opacity=".35"/>
    <path d="M${x - topHalf} ${top} L${x + topHalf} ${top} L${x + topHalf - 4} ${top - 14} L${x - topHalf + 4} ${top - 14}Z" fill="#a8723f"/>
    <path d="M${x - half * .62} ${base - 26} L${x - topHalf * .7} ${top + 30} L${x + topHalf * .7} ${top + 30} L${x + half * .62} ${base - 26}Z" fill="#2c1a0e" opacity=".9"/>
    <path d="M${x - half * .5} ${base - 34} L${x - topHalf * .55} ${top + 38} L${x + topHalf * .55} ${top + 38} L${x + half * .5} ${base - 34}Z" fill="#f4ead6"/>
    ${marks.join('')}
    <rect x="${x - half - 10}" y="${base - 8}" width="${w + 20}" height="16" rx="4" fill="url(#${P}-walnut)"/>
    <g transform="rotate(${angle} ${x} ${pivotY})">
      <line x1="${x}" y1="${pivotY}" x2="${x}" y2="${pivotY - rod}" stroke="#8f9198" stroke-width="5" stroke-linecap="round"/>
      <line x1="${x - 1}" y1="${pivotY}" x2="${x - 1}" y2="${pivotY - rod}" stroke="#eef0f3" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M${x - 17} ${wy - 13} h34 l-5 26 h-24z" fill="url(#${P}-brass)" stroke="#8a6421" stroke-width="1"/>
      <rect x="${x - 15}" y="${wy - 3}" width="30" height="3" fill="#fff" opacity=".35"/>
    </g>
    <circle cx="${x}" cy="${pivotY}" r="7" fill="url(#${P}-brass)" stroke="#8a6421"/>
    <text x="${x}" y="${base + 42}" text-anchor="middle" font-size="19" font-weight="800">${bpm} ударів за хвилину</text>
  </g>`;
}

function timeStrip(g, s, view) {
  const {x, y, w, h} = g.strip, ps = g.perSecond, left = x + 34, axisY = y + h * .5;
  const run = s.run, T = 60 / s.bpm;
  const beats = run ? run.events : steadyAt(s.bpm).events.map(e => ({at: e.at, role: 'beat'}));
  const now = view.time;
  const seconds = Math.floor((w - 60) / ps);
  const ticks = Array.from({length: seconds + 1}, (_, i) => `<line x1="${left + i * ps}" x2="${left + i * ps}" y1="${axisY + 42}" y2="${axisY + 50}" stroke="#a6927a"/><text x="${left + i * ps}" y="${axisY + 66}" text-anchor="middle" font-size="12" fill="#7d6a55">${i} с</text>`).join('');
  const marks = beats.map((b, i) => {
    const bx = left + b.at * ps, heard = now === null || now >= b.at, sounding = now !== null && now >= b.at && now < b.at + .16;
    const intro = b.role === 'count';
    const label = intro ? `${i + 1}` : String(i + 1 - (run ? run.countIn : 0));
    return `<g opacity="${heard ? 1 : .25}">
      <line x1="${bx}" x2="${bx}" y1="${axisY - 36}" y2="${axisY + 36}" stroke="${intro ? '#b7a7c9' : '#5b2fa6'}" stroke-width="${sounding ? 7 : intro ? 3 : 4}" stroke-linecap="round"/>
      <text x="${bx}" y="${axisY - 46}" text-anchor="middle" font-size="15" font-weight="800" fill="${intro ? '#9a8ab0' : '#4a2392'}">${label}</text>
    </g>`;
  }).join('');
  // Bracket for one beat between the first two playable beats.
  const firstPlay = beats.findIndex(b => b.role !== 'count');
  const b0 = beats[firstPlay], b1 = beats[firstPlay + 1];
  const bracket = b0 && b1 ? `<g class="interval-bracket"><path d="M${left + b0.at * ps} ${axisY + 22} v8 H${left + b1.at * ps} v-8" fill="none"/><text x="${left + (b0.at + b1.at) / 2 * ps}" y="${axisY + 36 + 14}" text-anchor="middle" font-size="16">${T.toFixed(2).replace('.', ',')} с</text></g>` : '';
  const taps = (s.taps || []).map(t => `<path d="M${left + t * ps} ${axisY + 4} l-4 26 l8 0z" fill="#8950db" opacity=".9"/>`).join('');
  const playhead = now !== null && now >= 0 ? `<line x1="${left + now * ps}" x2="${left + now * ps}" y1="${y + 18}" y2="${y + h - 18}" stroke="#d07a4a" stroke-width="2" opacity=".7"/>` : '';
  const countLabel = run ? `<text x="${left + (run.countIn - 1) * T * ps / 2}" y="${y + h - 14}" text-anchor="middle" font-size="14" fill="#8a7a9c">вступ</text>` : '';
  return `<g class="time-strip" filter="url(#${P}-shadow)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="url(#${P}-paper)"/>
    <line x1="${left - 10}" x2="${x + w - 16}" y1="${axisY}" y2="${axisY}" stroke="#cdbda6" stroke-width="2"/>
    ${ticks}${marks}${bracket}${taps}${playhead}${countLabel}
    <text x="${x + 18}" y="${y + 26}" font-size="14" font-weight="800" fill="#6b5a7a">ЧАС · одна шкала для всіх темпів</text>
  </g>`;
}

function tapPad(g, s, view) {
  const {x, y, w, h} = g.pad, active = s.mode === 'tap' && view.playing;
  const flash = s.lastTapAt !== undefined && performance.now() - s.lastTapAt < 140;
  return `<g data-act="tap" class="tap-pad" role="button" aria-label="Зона натискання">
    <rect x="${x}" y="${y + 12}" width="${w}" height="${h}" rx="30" fill="#4A2C7A" opacity=".16"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="#FFFDF9" stroke="#D9C6F2" stroke-width="2"/>
    <rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" rx="22" fill="${flash ? '#c9a7f7' : active ? '#e9d9ff' : '#f6effd'}"/>
    <text x="${x + w / 2}" y="${y + h / 2 + 2}" text-anchor="middle" font-size="26" font-weight="800" class="title-text" fill="${active ? '#4a2392' : '#4F3F66'}">${active ? 'Натискай тут' : 'Зона натискання'}</text>
    <text x="${x + w / 2}" y="${y + h / 2 + 30}" text-anchor="middle" font-size="15" fill="#6b5a7a">або клавіша «пробіл»</text>
  </g>`;
}

export default {
  id: 'pulse', number: 1, lesson: 'Відчуй пульс',
  title: 'Метроном і стрічка часу',
  lede: 'Пульс — це рівні проміжки між долями. Змінюючи темп, ми змінюємо саме відстань між ними.',
  explanation: {
    teaches: 'Що пульс складається з рівних долей, а темп визначає тривалість однієї долі. Уміння вступити після відліку й утримати рівні проміжки.',
    hear: 'Чотири рівні удари фортепіанного До5 у темпі 64, 80 або 96 ударів за хвилину. У режимі «Відстукати» — чотири вступні удари, потім чотири удари, які треба відстукати разом.',
    see: 'Дерев’яний метроном: маятник доходить до краю саме в момент удару, латунний тягарець показує темп на шкалі. Праворуч — паперова стрічка часу з відмітками долей, дужкою тривалості долі та твоїми натисканнями.',
    attention: 'На однакову відстань між відмітками і на те, як вона змінюється разом із темпом. Шкала часу одна для всіх темпів, тому швидший пульс справді виглядає щільнішим.',
    phenomenon: 'Темп = кількість долей за хвилину; тривалість долі T = 60 / BPM: 64 → 0,94 с, 80 → 0,75 с, 96 → 0,63 с. Пульс зберігається, навіть коли звук замовкає.',
    elements: [
      ['Метроном', 'джерело пульсу; тягарець вище — повільніше, нижче — швидше (як у справжнього механізму).'],
      ['Маятник', 'крайнє положення збігається з ударом за аудіогодинником.'],
      ['Стрічка часу', 'горизонталь — секунди; відмітки стоять у моменти ударів.'],
      ['Світлі відмітки «вступ»', 'чотири вступні удари; натискання на них не рахуються.'],
      ['Темні відмітки', 'долі, які треба відстукати.'],
      ['Дужка під долями', 'тривалість однієї долі в секундах.'],
      ['Лавандові риски', 'твої натискання, виміряні на тому самому годиннику, що й звук.'],
      ['Дерев’яна подушка', 'зона натискання (також пробіл).']
    ],
    source: 'Кліп steady з пакета feel-pulse v1 (До5, 80 BPM), перетемпований; відлік і оцінювання — існуючі tapScore та assessTaps без зміни порогів.'
  },

  initial: () => ({bpm: 80, weight: weightFor(80), mode: 'listen', taps: [], run: null, result: null}),

  controls(s, view) {
    return [
      {id: 'listen', label: view.playing && s.mode === 'listen' ? 'Звучить…' : '▶ Послухати чотири долі', kind: 'primary', disabled: view.playing},
      ...TEMPI.map(t => ({id: 'tempo:' + t, label: t === 64 ? 'Повільніше · 64' : t === 96 ? 'Швидше · 96' : 'Помірно · 80', pressed: s.bpm === t, disabled: view.playing})),
      {id: 'tap-run', label: s.result ? 'Повторити з відліком' : 'Відстукати разом', disabled: view.playing}
    ];
  },

  async action(id, s, api) {
    if (id.startsWith('tempo:')) {
      const target = Number(id.slice(6)), from = s.weight, to = weightFor(target);
      s.bpm = target; s.run = null; s.taps = []; s.result = null;
      await api.animate(700, k => { s.weight = from + (to - from) * (1 - Math.pow(1 - k, 3)); });
      return;
    }
    if (id === 'listen') {
      s.mode = 'listen'; s.run = null; s.taps = []; s.result = null;
      await api.play(steadyAt(s.bpm));
      return;
    }
    if (id === 'tap-run') {
      const run = tapScore({bpm: s.bpm, count: 4, countIn: 4});
      s.mode = 'tap'; s.taps = []; s.result = null;
      s.run = {countIn: 4, expected: run.expected, T: run.T, events: run.score.events.map((e, i) => ({at: e.at, role: i < 4 ? 'count' : 'beat'}))};
      const ok = await api.play(run.score);
      if (ok) s.result = assessTaps(s.taps, run.expected, run.T);
    }
  },

  tap(s, time) {
    if (s.mode !== 'tap' || time === null || !s.run) return;
    const {expected, T} = s.run;
    if (time < expected[0] - .4 * T || time > expected.at(-1) + .4 * T) return;
    if (s.taps.length && time - s.taps.at(-1) < .04) return;
    s.taps.push(time);
    s.lastTapAt = performance.now();
  },

  caption(s, view) {
    if (view.playing && s.mode === 'tap' && s.run) {
      const T = s.run.T, beat = Math.floor(Math.max(0, view.time) / T);
      return view.time < s.run.expected[0] - .4 * T ? 'Приготуйся: ' + Array.from({length: Math.min(4, beat + 1)}, (_, i) => i + 1).join(' · ') : 'Твоя черга: натискай разом з ударами';
    }
    if (view.playing) return 'Слухай: маятник доходить до краю на кожному ударі.';
    if (s.result) return s.result.good ? 'Проміжки між натисканнями рівні — пульс утримано.' : 'Порівняй свої риски з відмітками долей і спробуй ще раз з відліком.';
    return `Темп ${s.bpm}: одна доля триває ${(60 / s.bpm).toFixed(2).replace('.', ',')} с.`;
  },

  render(s, view, f) {
    const g = geometry(f), T = 60 / s.bpm;
    let angle = 0;
    if (view.playing && view.time !== null && view.time >= 0) angle = 24 * Math.cos(Math.PI * view.time / T);
    return materials(P) + wall(P, {width: f.W, height: g.deskTop}) + desk(P, {width: f.W, height: f.H, top: g.deskTop})
      + timeStrip(g, s, view) + metronome(g.metro, angle, s.weight, s.bpm) + tapPad(g, s, view);
  }
};
