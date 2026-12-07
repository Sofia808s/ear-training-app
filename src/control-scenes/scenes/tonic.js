// Control scene 3 · Тоніка — the tonal context I–V7–I, an open phrase, its completion, the same feeling in G major.
import {materials, wall} from '../../lesson-art/materials.js';
import {staff, trebleClef, bassClef, note, chord, rest, barline, keySignature, pitch, ukName} from '../../lesson-art/notation.js';
import {clip} from '../../pilots-v1/material.js';

const P = 'tonic';
const VERSIONS = {
  open: {clip: 'context_open', key: 'C', tonic: 'C', title: 'До мажор · фраза без завершення'},
  complete: {clip: 'context_complete', key: 'C', tonic: 'C', title: 'До мажор · фраза повертається до тоніки'},
  transposed: {clip: 'context_transposed', key: 'G', tonic: 'G', title: 'Соль мажор · та сама фраза вище'}
};
const NAMES_C = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const spell = midi => pitch(NAMES_C[midi % 12] + (Math.floor(midi / 12) - 1));
const DEGREE = {C: {C: 1, D: 2, E: 3, F: 4, G: 5, A: 6, B: 7}, G: {G: 1, A: 2, B: 3, C: 4, D: 5, E: 6, F: 7}};
const ROMAN = ['I', 'V⁷', 'I'];

/** Groups the clip's events (the same ones the audio plays) into chords and melody notes. */
function music(version) {
  const sc = clip('tonic', VERSIONS[version].clip), T = 60 / 80;
  const byStart = new Map();
  sc.events.forEach((e, i) => {
    const beat = Math.round(e.at / T * 100) / 100;
    if (!byStart.has(beat)) byStart.set(beat, []);
    byStart.get(beat).push({midi: e.notes[0], index: i, at: e.at, duration: e.duration});
  });
  const chords = [], melody = [];
  for (const [beat, list] of byStart) (beat < 6 ? chords : melody).push({beat, list});
  return {score: sc, chords, melody, T};
}

function geometry(f) {
  if (f.narrow) return {stand: {x: 20, y: 40, w: 680, h: 800}, system: {x: 50, y: 230, w: 610, space: 15}, gap: 150, wallH: 980};
  return {stand: {x: 50, y: 26, w: 1100, h: 574}, system: {x: 110, y: 205, w: 950, space: 19}, gap: 150, wallH: 720};
}

function pianoFront(f) {
  // The upper part of a black lacquered piano: music desk ledge and fallboard.
  const y = f.narrow ? 860 : 610;
  return `<g class="piano-front">
    <rect x="0" y="${y}" width="${f.W}" height="${f.H - y}" fill="url(#${P}-lacquer)"/>
    <rect x="0" y="${y}" width="${f.W}" height="${f.H - y}" fill="url(#${P}-lacquer-shine)" opacity=".7"/>
    <rect x="0" y="${y - 18}" width="${f.W}" height="22" fill="#22192f"/>
    <rect x="0" y="${y - 18}" width="${f.W}" height="4" fill="#d9c6f2" opacity=".55"/>
  </g>`;
}

export default {
  id: 'tonic', number: 3, lesson: 'Тоніка',
  title: 'Музичний дім фрази',
  lede: 'Спершу звучить тональний контекст. Мелодія без останнього звуку ніби зависає; повернення до тоніки звучить завершено.',
  explanation: {
    teaches: 'Чути тоніку як стійкий звук установленої тональності, а не як «останню ноту» чи «найнижчий звук». Відчуття повернення зберігається після транспонування.',
    hear: 'Три акорди I–V⁷–I у басу, потім мелодія До–Мі–Соль–Фа–Ре без завершення; далі та сама фраза з поверненням на До; далі все те саме в Соль мажорі, на чисту квінту вище.',
    see: 'Нотний аркуш на пюпітрі фортепіано: справжній двоголосний нотний стан (скрипковий і басовий ключі) з тактовими рисками, паузами й ключовими знаками. Лавандова смуга позначає висоту тоніки в обох станах. Під акордами — функції I, V⁷, I; під нотами мелодії — щаблі, які відкриваються після звучання. Порожнє місце в кінці відкритої фрази позначене пунктиром.',
    attention: 'На останній такт: у відкритій фразі він порожній, і фраза зупиняється на Ре (II щабель). Після завершення остання нота стає на смугу тоніки. У Соль мажорі смуга переходить на Соль.',
    phenomenon: 'Тональний центр: після I–V⁷–I слух очікує повернення на I щабель. Ре (II) — нестійкий звук, До (I) — стійкий. При транспонуванні всі звуки зсуваються однаково, а функції щаблів залишаються.',
    elements: [
      ['Скрипковий і басовий ключі', 'мелодія записана у скрипковому, акорди контексту — у басовому.'],
      ['Тактові риски й паузи', 'реальний ритм фрагмента у 4/4; паузи показують, коли мелодія мовчить.'],
      ['I, V⁷, I', 'гармонічні функції акордів контексту.'],
      ['Цифри під нотами', 'щаблі мелодії відносно тоніки; з’являються після звучання.'],
      ['Лавандова смуга', 'висота тоніки (До або Соль) в обох нотних станах; світиться, коли звучить тоніка.'],
      ['Пунктирна рамка', 'місце, де фраза ще не завершена.'],
      ['Ключовий знак Фа♯', 'тональність Соль мажор; він діє на всі Фа.'],
      ['Пюпітр і світло', 'художній шар: фортепіано, на якому грається приклад.']
    ],
    source: 'Кліпи context_open, context_complete, context_transposed з пакета tonic v1; ноти на аркуші побудовано з тих самих подій, які відтворює аудіо.'
  },

  initial: () => ({version: 'open', step: 0, heard: {open: false, complete: false, transposed: false}}),

  controls(s, view) {
    const next = s.step === 0 ? {id: 'open', label: '▶ Послухати незавершену фразу'} : s.step === 1 ? {id: 'complete', label: '▶ Почути завершення'} : s.step === 2 ? {id: 'transposed', label: '▶ Змінити тональність'} : null;
    return [
      ...(next ? [{...next, kind: 'primary', disabled: view.playing}] : []),
      ...['open', 'complete', 'transposed'].filter(v => s.heard[v] && v !== next?.id).map(v => ({id: v, label: '↺ ' + (v === 'open' ? 'Незавершена' : v === 'complete' ? 'Завершена' : 'Соль мажор'), pressed: s.version === v, disabled: view.playing}))
    ];
  },

  async action(id, s, api) {
    s.version = id;
    const ok = await api.play(music(id).score);
    if (ok) { s.heard[id] = true; s.step = Math.max(s.step, {open: 1, complete: 2, transposed: 3}[id]); }
  },

  caption(s, view) {
    const v = VERSIONS[s.version];
    if (view.playing) return view.time < 4.5 ? 'Тональний контекст: I — V⁷ — I' : 'Мелодія';
    if (!s.heard[s.version]) return 'Спершу прозвучать три акорди, потім мелодія.';
    if (s.version === 'open') return 'Чуєш, ніби музична думка ще триває? Фраза зупинилась на Ре — II щаблі.';
    if (s.version === 'complete') return 'До — тоніка цієї тональності: фраза повернулася додому.';
    return 'Мелодія змінилася за висотою, відчуття повернення збереглося: тепер тоніка — Соль.';
  },

  render(s, view, f) {
    const g = geometry(f), v = VERSIONS[s.version], m = music(s.version);
    const sp = g.system.space, x0 = g.system.x, width = g.system.w;
    const tr = staff({x: x0, y: g.system.y, width, space: sp, clef: 'treble'});
    const bs = staff({x: x0, y: g.system.y + g.gap, width, space: sp, clef: 'bass'});
    const sharps = v.key === 'G';
    const timeX = x0 + sp * (sharps ? 5.7 : 4.8), startX = timeX + sp * 1.8, barW = (width - (startX - x0)) / 4;
    const beatX = beat => startX + Math.floor(beat / 4) * barW + 26 + (beat % 4) * (barW - 40) / 4;
    const t = view.time, heardAll = s.heard[s.version] && !view.playing;
    const sounding = i => view.playing && view.active.includes(i);
    const played = at => heardAll || (t !== null && t >= at);

    // Tonic band in both staves.
    const tonicT = pitch(v.tonic + 4), tonicB = pitch(v.tonic + 3);
    const tonicOn = view.playing && view.active.some(i => m.score.events[i].notes[0] % 12 === tonicT.midi % 12);
    const band = (st, p) => `<rect x="${x0 + 40}" y="${st.yOf(p) - sp * .55}" width="${width - 40}" height="${sp * 1.1}" rx="${sp * .5}" fill="#b08af7" opacity="${tonicOn ? .38 : .16}"/>`;
    const bandLabel = `<text x="${x0 + width - 12}" y="${tr.yOf(tonicT) + sp * 2.2}" text-anchor="end" font-size="16" font-weight="800" fill="#5b2fa6">смуга тоніки · ${ukName(tonicT, {octave: false})}</text>`;

    // Bass: the three context chords (half notes), then rests.
    const bassNotes = m.chords.map((c, i) => {
      const ps = c.list.map(n => spell(n.midi)).sort((a, b) => a.step - b.step);
      const cls = c.list.some(n => sounding(n.index)) ? 'sounding' : played(c.list[0].at) ? '' : 'future';
      return chord(bs, ps, beatX(c.beat), {kind: 'half', cls, stem: 'up'})
        + `<text x="${beatX(c.beat)}" y="${bs.bottomY + sp * 3.6}" text-anchor="middle" font-size="18" font-weight="800" fill="#4a2f72" stroke="none">${ROMAN[i]}</text>`;
    }).join('') + rest(bs, beatX(6), 'half') + rest(bs, startX + 2 * barW + barW / 2, 'whole') + rest(bs, startX + 3 * barW + barW / 2, 'whole');

    // Treble: whole rest, half + quarter rest, then the melody.
    const melody = m.melody.map(({beat, list}) => {
      const n = list[0], p = spell(n.midi), kind = n.duration > 1 ? 'half' : 'quarter';
      const isTonic = p.midi % 12 === tonicT.midi % 12 && beat >= 12;
      const cls = sounding(n.index) ? 'sounding' : played(n.at) ? (isTonic ? 'tonic' : '') : 'future';
      const degree = played(n.at) ? DEGREE[v.key][p.letter] : '';
      return note(tr, p, beatX(beat), {kind, cls, label: degree ? String(degree) : ''});
    }).join('');
    const ending = m.melody.some(x => x.beat >= 12) ? rest(tr, beatX(14), 'half')
      : `<rect x="${startX + 3 * barW + 14}" y="${tr.y - sp * 1.5}" width="${barW - 28}" height="${sp * 7}" rx="12" fill="none" stroke="#8950db" stroke-width="2" stroke-dasharray="8 7" opacity=".8"/><text x="${startX + 3.5 * barW}" y="${tr.y + sp * 2.4}" text-anchor="middle" font-size="${sp * 2.2}" font-weight="800" fill="#8950db" stroke="none">?</text>`;
    const trebleRests = rest(tr, startX + barW / 2, 'whole') + rest(tr, beatX(4) + 8, 'half') + rest(tr, beatX(6), 'quarter');

    const bars = [1, 2, 3].map(i => barline(tr, startX + i * barW, {to: bs.y + 4 * sp})).join('') + barline(tr, x0 + width, {to: bs.y + 4 * sp, double: true});
    const brace = `<path d="M${x0 - 4} ${tr.y} V${bs.y + 4 * sp}" stroke="#2b1d3d" stroke-width="3"/>`;
    const keySig = sharps ? keySignature(tr, x0 + sp * 3.7, [pitch('F5')]) + keySignature(bs, x0 + sp * 3.7, [pitch('F3')]) : '';
    const time = `<g font-family="'Pilot Montserrat', serif" font-weight="900" font-size="${sp * 2.1}" fill="#2b1d3d" stroke="none">${[tr, bs].map(st => `<text x="${timeX}" y="${st.y + sp * 1.9}" text-anchor="middle">4</text><text x="${timeX}" y="${st.y + sp * 3.95}" text-anchor="middle">4</text>`).join('')}</g>`;
    const {x, y, w, h} = g.stand;
    return materials(P) + wall(P, {width: f.W, height: f.H})
      + `<g filter="url(#${P}-shadow)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="url(#${P}-paper)"/></g>`
      + `<text x="${x + 50}" y="${y + 64}" class="title-text" font-size="${f.narrow ? 24 : 28}" fill="#3a2352">${v.title}</text>`
      + band(tr, tonicT) + band(bs, tonicB) + bandLabel
      + `<g class="ink">${tr.lines()}${bs.lines()}${brace}${trebleClef(tr, x0 + 6)}${bassClef(bs, x0 + 8)}${keySig}${time}${bars}${trebleRests}${melody}${ending}${bassNotes}</g>`
      + pianoFront(f);
  }
};
