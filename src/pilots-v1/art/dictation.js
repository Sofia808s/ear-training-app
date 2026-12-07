// «Мелодичний диктант»: a music notebook on the desk, a pencil and the eight white keys
// До4–До5. The notebook is where the learner writes: the given note is in ink, the learner's
// notes in graphite, a correction appears in lavender only after the answer. Pitch-only
// exercises (even, non-metric notes) are written as stemless noteheads; the folk song is
// engraved in real 2/4 rhythm. No balls, no orbits: contours are pencil lines on the staff.
import {wall, desk, pencil} from '../../lesson-art/materials.js';
import {backdrop, eveningGrade, ROOM_ART} from '../../design/atmosphere.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {nightWindow} from '../../lesson-art/instruments.js';
import {engrave, noteSpan} from '../../lesson-art/engraver.js';
import {staff, trebleClef, note, ukName, pitch} from '../../lesson-art/notation.js';
import {REPERTOIRE} from '../../lesson-art/repertoire.js';
import {clip, score} from '../material.js';
import {svgFrame, activeAt, nameOf, buildStory, sceneContext} from './common.js';

const P = 'ld';
const sp = midi => pitch(nameOf(midi));

/** A spiral-bound music notebook: paper, faint printed staves, binding loops along the top. */
function notebook({x, y, w, h, staves = []}) {
  const loops = Array.from({length: Math.floor(w / 46)}, (_, i) => `<rect x="${x + 24 + i * 46}" y="${y - 12}" width="10" height="26" rx="5" fill="url(#${P}-steel)" opacity=".9"/>`).join('');
  const printed = staves.map(sy => Array.from({length: 5}, (_, i) => `<line x1="${x + 40}" x2="${x + w - 40}" y1="${sy + i * 12}" y2="${sy + i * 12}" stroke="#c9bcd6" stroke-width="1"/>`).join('')).join('');
  return `<g filter="url(#${P}-shadow)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#${P}-paper)"/></g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#fff" filter="url(#${P}-paper-noise)"/>${printed}${loops}`;
}

/** Writes pitch-only notes on a staff at fixed slots. Returns ink, positions and slot x. */
function slotNotes(st, notes, {x0, step, cls = () => '', label = () => ''}) {
  let ink = '';
  const xs = notes.map((_, i) => x0 + i * step);
  notes.forEach((n, i) => {
    if (n === null || n === undefined) return;
    const p = sp(n);
    ink += `<g data-note="${i}" data-midi="${n}">${note(st, p, xs[i], {kind: 'quarter', stem: 'none', cls: cls(i)})}</g>`;
    const text = label(i);
    if (text) ink += `<text x="${xs[i]}" y="${Math.max(st.bottomY + st.space * 2.6, st.yOf(p) + st.space * 2.4)}" text-anchor="middle" font-size="17" font-weight="800" fill="#4a2f72">${text}</text>`;
  });
  return {ink, xs};
}

/** An empty slot to be filled: a dashed frame on the staff. */
const slotBox = (st, x, current = false) => `<rect x="${x - st.space * 1.1}" y="${st.y - st.space * 1.4}" width="${st.space * 2.2}" height="${st.space * 6.6}" rx="8" fill="${current ? '#f1e7ff' : 'none'}" stroke="#a98ad8" stroke-width="2" stroke-dasharray="6 6"/>`;

/** A pencil contour through the note positions (direction, not exact pitch). */
function contour(st, notes, xs, upto = notes.length, {cls = 'pencil-line'} = {}) {
  const pts = notes.slice(0, upto).map((n, i) => `${xs[i]},${st.yOf(sp(n))}`);
  if (pts.length < 2) return '';
  return `<polyline class="${cls}" points="${pts.join(' ')}" fill="none" stroke="#7d6a55" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
}

/** Direction words between neighbouring notes. */
const directionWord = (a, b) => (b > a ? 'вгору' : b < a ? 'вниз' : 'той самий');

function keysStrip({sounding = [], marked = [], y = 372, h = 92, x = 360, w = 480}) {
  const kb = keyboard(P, {x, y, width: w, height: h, low: 60, high: 72});
  return kb.svg({sounding, marked, labelled: null});
}

/** The practice page: notebook with one staff, optional keys below. */
function page({body, keys = '', title = '', label = 'Нотний зошит з мелодією'}) {
  // With keys, the notebook is shorter and the keys lie on the desk in front of it.
  const h = keys ? 480 : 400, bookH = keys ? 316 : 330;
  return svgFrame(P, {w: 1200, h, label},
    wall(P, {width: 1200, height: h}) + desk(P, {width: 1200, height: h, top: keys ? 300 : h - 120})
    + notebook({x: 150, y: 24, w: 900, h: bookH, staves: [bookH - 30]})
    + (title ? `<text x="200" y="74" class="title-text" font-size="22" fill="#3a2352">${title}</text>` : '')
    + body + keys + pencil(P, {x: 920, y: h - 40, length: 170, angle: -14}));
}

/**
 * Practice art. Input tasks (after the answer): the anchor in ink, the learner's notes in
 * graphite, each wrong note with the correct one beside it in lavender.
 */
export function dictationArt({events = [], time = Infinity, sounding = false, task = null, phase = '', notes = null, input = null, scene = 0, showAll = false, quarterSupport = false}) {
  const active = activeAt(events, time, sounding);
  const playing = Number.isFinite(time);
  if (task?.folk) return folkPractice({events, time, active, task, input, explain: showAll || quarterSupport});
  const st = staff({x: 220, y: 120, width: 760, space: 18, clef: 'treble'});
  let ink = st.lines() + trebleClef(st, st.x + 8);
  if (phase === 'lab') return labPage({st, ink, events, time, active, task, scene, playing});
  const target = task?.notes || notes || events.map(e => e.notes[0]);
  const heardNow = i => !playing || (events[i] && time >= events[i].at - .01);
  const step = Math.min(120, (st.width - 150) / Math.max(1, target.length));
  const x0 = st.x + 130;
  let over = '';
  if (task?.type === 'input' && input && input.length) {
    // Result: graphite record, ink anchor, lavender corrections.
    const xs = target.map((_, i) => x0 + i * step);
    target.forEach((n, i) => {
      const mine = i === 0 ? n : input[i];
      const ok = mine === n;
      if (mine !== null && mine !== undefined) ink += `<g data-note="${i}">${note(st, sp(mine), xs[i], {kind: 'quarter', stem: 'none', cls: i === 0 ? '' : ok ? 'graphite' : 'graphite wrong'})}</g>`;
      if (!ok) ink += note(st, sp(n), xs[i] + st.space * 1.9, {kind: 'quarter', stem: 'none', cls: 'tonic'});
      const text = i === 0 ? `${ukName(sp(n))} · опора` : ok ? `${ukName(sp(n))} ✓` : `${ukName(sp(n))}, не ${mine == null ? '—' : ukName(sp(mine))}`;
      over += `<text x="${xs[i] + (ok ? 0 : st.space)}" y="${st.bottomY + st.space * 3.2}" text-anchor="middle" font-size="16" font-weight="800" fill="${ok ? '#4a2f72' : '#7a3fd0'}">${text}</text>`;
    });
    return page({body: `<g class="ink">${ink}</g>${over}`, title: 'Твій запис і мелодія', label: 'Запис учня, порівняний із мелодією'});
  }
  if (task?.contours) {
    // Guided: which path does the melody take? After the answer the heard path is drawn.
    const {ink: w, xs} = slotNotes(st, target, {x0, step: 150, cls: i => active.includes(i) ? 'sounding' : ''});
    ink += w;
    over += contour(st, target, xs);
    target.slice(1).forEach((n, i) => { over += `<text x="${(xs[i] + xs[i + 1]) / 2}" y="${st.y - 22}" text-anchor="middle" font-size="15" fill="#6b5a7a">${directionWord(target[i], n)}</text>`; });
    return page({body: `<g class="ink">${ink}</g>${over}`, title: 'Шлях мелодії'});
  }
  if (task?.missingNote !== undefined) {
    const k = task.missingNote;
    const {ink: w, xs} = slotNotes(st, target.map((n, i) => (i === k && !showAll && !quarterSupport ? null : n)), {x0, step: 150,
      cls: i => (i === k ? 'tonic' : active.includes(i) ? 'sounding' : ''), label: i => (i === k ? ukName(sp(target[k])) : '')});
    ink += w;
    if (!showAll && !quarterSupport) over += slotBox(st, xs[k], true);
    return page({body: `<g class="ink">${ink}</g>${over}`, title: 'Пропущений звук'});
  }
  // Plain phrase (guided input demo, independent before input is known): what was heard so far.
  const {ink: w, xs} = slotNotes(st, target.map((n, i) => (heardNow(i) ? n : null)), {x0, step,
    cls: i => (active.includes(i) ? 'sounding' : ''), label: i => (i === 0 ? `${ukName(sp(target[0]))} · опора` : '')});
  ink += w;
  target.forEach((n, i) => { if (!heardNow(i)) over += slotBox(st, xs[i]); });
  return page({body: `<g class="ink">${ink}</g>${over}`});
}

/** Lab pages follow the five lab steps (scene = step index). */
function labPage({st, ink, events, time, active, task, scene, playing}) {
  const demo = clip('melodic-dictation', 'demo').events.map(e => e.notes[0]);
  const ns = task?.notes || demo;
  const x0 = st.x + 130, step = 140;
  const heard = i => !playing || (events[i] && time >= events[i].at - .01);
  let over = '';
  const soundingKeys = active.flatMap(i => events[i]?.notes || []);
  if (scene === 0) {
    // Only listening: five pencil dashes, one per sound, no pitch.
    demo.forEach((_, i) => { over += `<line x1="${x0 + i * step - 18}" x2="${x0 + i * step + 18}" y1="${st.bottomY + 40}" y2="${st.bottomY + 40}" stroke="#7d6a55" stroke-width="${heard(i) ? 4 : 1.5}" opacity="${heard(i) ? .85 : .35}" stroke-linecap="round"/>`; });
    return page({body: `<g class="ink">${ink}</g>${over}`, title: 'Спочатку — тільки слухати', keys: keysStrip({sounding: soundingKeys})});
  }
  if (scene === 1) {
    const xs = ns.map((_, i) => x0 + i * step);
    const upto = ns.filter((_, i) => heard(i)).length;
    ns.forEach((n, i) => { if (heard(i)) ink += note(st, sp(n), xs[i], {kind: 'quarter', stem: 'none', cls: active.includes(i) ? 'sounding' : 'graphite'}); });
    over += contour(st, ns, xs, upto);
    ns.slice(1).forEach((n, i) => { if (heard(i + 1)) over += `<text x="${(xs[i] + xs[i + 1]) / 2}" y="${st.y - 22}" text-anchor="middle" font-size="16" font-weight="800" fill="#5b2fa6">${directionWord(ns[i], n)}</text>`; });
    return page({body: `<g class="ink">${ink}</g>${over}`, title: 'Рух між звуками', keys: keysStrip({sounding: soundingKeys})});
  }
  if (scene === 2) {
    // The anchor is given; the next key the learner presses becomes the second note.
    const pressed = events.filter(e => e.at >= 0).map(e => e.notes[0]).filter(n => n !== 60);
    const xs = [0, 1, 2, 3, 4].map(i => x0 + i * step);
    ink += note(st, sp(60), xs[0], {kind: 'quarter', stem: 'none'});
    if (pressed.length) ink += note(st, sp(pressed[0]), xs[1], {kind: 'quarter', stem: 'none', cls: 'graphite'});
    for (let i = pressed.length ? 2 : 1; i < 5; i++) over += slotBox(st, xs[i], i === 1);
    over += `<text x="${xs[0]}" y="${st.bottomY + 46}" text-anchor="middle" font-size="16" font-weight="800" fill="#4a2f72">До4 · опора</text>`;
    return page({body: `<g class="ink">${ink}</g>${over}`, title: 'Перший звук задано', keys: keysStrip({sounding: soundingKeys, marked: [60, ...pressed.slice(0, 1)]})});
  }
  const xs = ns.map((_, i) => x0 + i * step);
  ns.forEach((n, i) => {
    ink += note(st, sp(n), xs[i], {kind: 'quarter', stem: 'none', cls: active.includes(i) ? 'sounding' : ''});
    if (scene !== 4) over += `<text x="${xs[i]}" y="${Math.max(st.bottomY + 46, st.yOf(sp(n)) + 44)}" text-anchor="middle" font-size="16" font-weight="800" fill="#4a2f72">${ukName(sp(n))}</text>`;
  });
  if (scene === 4) {
    // Two overlapping parts, drawn under the staff so the title stays clear.
    const pos = i => ({x: xs[i], top: st.yOf(sp(ns[i])), bottom: st.yOf(sp(ns[i]))});
    over += noteSpan(st, pos(0), {...pos(2), x: xs[2] - 6}, 'частина 1', {below: true, cls: 'quiet'}) + noteSpan(st, {...pos(2), x: xs[2] + 6}, pos(4), 'частина 2', {below: true, cls: 'quiet'});
  }
  return page({body: `<g class="ink">${ink}</g>${over}`, title: scene === 4 ? 'Частинами, з перекриттям' : 'Кожна нота — своє місце', keys: keysStrip({sounding: soundingKeys, marked: ns})});
}

/** Folk mission: the first bar and a half of the lullaby in 2/4, written as the learner restores it. */
function folkPractice({events, time, active, task, input, explain}) {
  const ex = REPERTOIRE.lullaby;
  const target = task.notes;
  const staves = ex.staves.treble.slice(0, target.length);
  const record = input && input.length ? input : null;
  const shown = staves.map((e, i) => ({...e, notes: [i === 0 ? target[0] : record ? (record[i] ?? target[i]) : target[i]]}));
  const t = engrave({events: shown, meter: ex.meter, fifths: 0, x: 220, y: 130, width: 760, space: 18, bars: 2, finalBar: false,
    cls: i => (active.includes(i) ? 'sounding' : record && i > 0 && record[i] !== target[i] ? 'graphite wrong' : record && i > 0 ? 'graphite' : ''),
    labels: i => (i === 0 ? 'Мі4 · опора' : explain ? ukName(sp(target[i])) : '')});
  let over = '';
  if (record && explain) target.forEach((n, i) => {
    if (i && record[i] !== n) { const p = t.positions[i]; over += note(t.staff, sp(n), p.x + 30, {kind: 'quarter', stem: 'none', cls: 'tonic'}); }
  });
  return page({body: t.svg + over, title: `${ex.title} · перші звуки`, label: 'Початок колискової, записаний у зошиті'});
}

// ---------------- stories ----------------

const cue = (at, sc, name) => ({at, score: sc, name});
const C = name => clip('melodic-dictation', name);

function storyFrame(body, {label, keys = '', window = false, title = ''} = {}) {
  return svgFrame(P, {w: 1200, h: 560, label},
    // The author's concept 31 as the room, graded to evening; notebook, keys and notation stay programmatic.
    // Framed above the concept's desk, so its own notebook and pencil stay out of view.
    backdrop(P, ROOM_ART.dictation, {width: 1200, height: 560, deskY: 600})
    + eveningGrade(P, {width: 1200, height: 560, lampX: 1130, lampY: 260})
    + notebook({x: window ? 250 : 170, y: 34, w: window ? 880 : 860, h: 390, staves: [360]})
    + (title ? `<text x="${window ? 290 : 210}" y="86" class="title-text" font-size="24" fill="#3a2352">${title}</text>` : '')
    + body + keys);
}

/** Neutral listening mark: three short arcs that breathe while sound plays (no pitch, no notes). */
const listening = (on, x = 600, y = 250) => `<g class="listening-mark" opacity="${on ? 1 : .45}">
  <path d="M${x - 40} ${y - 30} q-22 30 0 60 M${x - 20} ${y - 18} q-12 18 0 36" fill="none" stroke="#8950db" stroke-width="4" stroke-linecap="round"/>
  <path d="M${x + 40} ${y - 30} q22 30 0 60 M${x + 20} ${y - 18} q12 18 0 36" fill="none" stroke="#8950db" stroke-width="4" stroke-linecap="round"/>
  <text x="${x}" y="${y + 70}" text-anchor="middle" font-size="18" fill="#6b5a7a">слухаємо</text></g>`;

function introScenes() {
  const demo = C('demo'), anchor = C('anchor'), ch1 = C('dict_chunk_1'), ch2 = C('dict_chunk_2'), wrong = C('dict_incorrect_demo');
  const D = demo.events.map(e => e.notes[0]);
  const st = staff({x: 260, y: 170, width: 700, space: 20, clef: 'treble'});
  const x0 = st.x + 140, step = 120, xs = D.map((_, i) => x0 + i * step);
  const base = st.lines() + trebleClef(st, st.x + 8);
  const localHeard = (c, i) => Boolean(c && c.started && c.events[i] && c.local >= c.events[i].at - c.offset - .01);
  return [
    {text: 'Спочатку послухай.', detail: 'Ще нічого не записуємо.', duration: 7, cues: [cue(1, demo, 'demo')],
      draw: ctx => storyFrame(`<g class="ink">${base}</g>${listening(ctx.cues[0].active.length > 0)}`, {label: 'Чистий аркуш, лише слухання'})},
    {text: 'Не намагайся запам’ятати все одразу.', detail: 'П’ять звуків — п’ять місць.', duration: 8, cues: [cue(1, demo, 'demo')],
      draw: ctx => {
        const c = ctx.cues[0];
        const dashes = D.map((_, i) => `<line x1="${xs[i] - 22}" x2="${xs[i] + 22}" y1="${st.bottomY + 50}" y2="${st.bottomY + 50}" stroke="${c.active.includes(i) ? '#8950db' : '#7d6a55'}" stroke-width="${localHeard(c, i) ? 5 : 2}" opacity="${localHeard(c, i) ? .9 : .35}" stroke-linecap="round"/><text x="${xs[i]}" y="${st.bottomY + 84}" text-anchor="middle" font-size="18" fill="#6b5a7a">${i + 1}</text>`).join('');
        return storyFrame(`<g class="ink">${base}</g>${dashes}`, {label: 'П’ять позицій без висоти'});
      }},
    {text: 'Відчуй напрямок.', detail: 'Олівець веде лінію за звуком: вгору, вниз.', duration: 10, cues: [cue(1, demo, 'demo')],
      draw: ctx => {
        const c = ctx.cues[0], upto = D.filter((_, i) => localHeard(c, i)).length;
        let words = '';
        D.slice(1).forEach((n, i) => { if (localHeard(c, i + 1)) words += `<text x="${(xs[i] + xs[i + 1]) / 2}" y="${st.y - 26}" text-anchor="middle" font-size="17" font-weight="800" fill="#5b2fa6">${directionWord(D[i], n)}</text>`; });
        const tip = upto ? `<g transform="translate(${xs[upto - 1] + 6} ${st.yOf(sp(D[upto - 1])) - 4})">${pencil(P, {x: 0, y: 0, length: 120, angle: -60})}</g>` : '';
        return storyFrame(`<g class="ink">${base}</g>${contour(st, D, xs, upto)}${words}${tip}`, {label: 'Лінія напрямку мелодії'});
      }},
    {text: 'Перший звук — точка опори.', detail: 'До4 задано; решту відновлюємо слухом.', duration: 10, cues: [cue(1, anchor, 'anchor'), cue(4, demo, 'demo')],
      draw: ctx => {
        const a = ctx.cues[0], d = ctx.cues[1];
        let ink = base, over = '';
        if (a.started) ink += note(st, sp(60), xs[0], {kind: 'quarter', stem: 'none', cls: a.active.length || d.active.includes(0) ? 'sounding' : ''});
        for (let i = 1; i < 5; i++) over += slotBox(st, xs[i], false);
        if (a.started) over += `<text x="${xs[0]}" y="${st.bottomY + 52}" text-anchor="middle" font-size="18" font-weight="800" fill="#4a2f72">До4 · опора</text>`;
        const on = [...a.active.map(() => 60), ...d.active.map(i => D[i])];
        return storyFrame(`<g class="ink">${ink}</g>${over}`, {label: 'Опорний звук До4', keys: keysStrip({sounding: on, marked: [60], y: 452, h: 90, x: 380, w: 440})});
      }},
    {text: 'Поділи фразу на частини.', detail: 'Три звуки, потім ще три — середній звук спільний.', duration: 10, cues: [cue(1, ch1, 'chunk1'), cue(5, ch2, 'chunk2')],
      draw: ctx => {
        const [c1, c2] = ctx.cues;
        let ink = base, over = '';
        D.forEach((n, i) => {
          const seen = (i < 3 && localHeard(c1, i)) || (i >= 2 && localHeard(c2, i - 2));
          const lit = (i < 3 && c1.active.includes(i)) || (i >= 2 && c2.active.includes(i - 2));
          if (seen) ink += note(st, sp(n), xs[i], {kind: 'quarter', stem: 'none', cls: lit ? 'sounding' : 'graphite'});
        });
        const pos = i => ({x: xs[i], top: st.yOf(sp(D[i])), bottom: st.yOf(sp(D[i]))});
        if (c1.started) over += noteSpan(st, pos(0), {...pos(2), x: xs[2] - 6}, 'частина 1', {below: true, cls: 'quiet'});
        if (c2.started) over += noteSpan(st, {...pos(2), x: xs[2] + 6}, pos(4), 'частина 2', {below: true, cls: 'quiet'});
        return storyFrame(`<g class="ink">${ink}</g>${over}`, {label: 'Фраза частинами'});
      }},
    {text: 'Віднови звуки.', detail: 'Демонстрація: кожна клавіша заповнює наступне місце.', duration: 10, cues: [cue(1, demo, 'demo')],
      draw: ctx => {
        const c = ctx.cues[0];
        let ink = base, over = '';
        D.forEach((n, i) => {
          if (localHeard(c, i)) {
            ink += note(st, sp(n), xs[i], {kind: 'quarter', stem: 'none', cls: c.active.includes(i) ? 'sounding' : i ? 'graphite' : ''});
            over += `<text x="${xs[i]}" y="${Math.max(st.bottomY + 52, st.yOf(sp(n)) + 46)}" text-anchor="middle" font-size="17" font-weight="800" fill="#4a2f72">${ukName(sp(n))}</text>`;
          } else over += slotBox(st, xs[i]);
        });
        return storyFrame(`<g class="ink">${ink}</g>${over}<text x="600" y="412" text-anchor="middle" font-size="16" fill="#6b5a7a">Демонстрація запису — у практиці клавіші натискаєш ти</text>`,
          {label: 'Демонстрація введення', keys: keysStrip({sounding: c.active.map(i => D[i]), marked: D.filter((_, i) => localHeard(c, i)), y: 452, h: 90, x: 380, w: 440})});
      }},
    {text: 'Порівняй запис із мелодією.', detail: 'У записі один звук помилковий: Фа замість Соль.', duration: 10, cues: [cue(.5, wrong, 'record'), cue(5, demo, 'melody')],
      draw: ctx => {
        const [w, d] = ctx.cues;
        const W = wrong.events.map(e => e.notes[0]);
        let ink = base, over = '';
        W.forEach((n, i) => { if (localHeard(w, i)) ink += note(st, sp(n), xs[i], {kind: 'quarter', stem: 'none', cls: w.active.includes(i) ? 'sounding' : i === 2 && d.started ? 'graphite wrong' : 'graphite'}); });
        if (d.started) {
          D.forEach((n, i) => { if (localHeard(d, i) && n !== W[i]) ink += note(st, sp(n), xs[i] + 40, {kind: 'quarter', stem: 'none', cls: d.active.includes(i) ? 'sounding' : 'tonic'}); });
          if (localHeard(d, 2)) over += `<text x="${xs[2] + 20}" y="${st.y - 28}" text-anchor="middle" font-size="18" font-weight="800" fill="#7a3fd0">Соль, не Фа</text>`;
        }
        over += `<text x="${st.x + 120}" y="${st.bottomY + 74}" font-size="16" fill="#6b5a7a">${d.started ? 'графіт — запис · бузковий — мелодія' : 'запис з однією помилкою'}</text>`;
        return storyFrame(`<g class="ink">${ink}</g>${over}`, {label: 'Запис і мелодія поруч'});
      }}
  ];
}

function outroScenes() {
  const ex = REPERTOIRE.lullaby;
  const excerpt = C('folk_excerpt'), mission = C('folk_mission');
  const sheet = (ctx, {count = 0, names = true, highlight = null, listen = false} = {}) => {
    const c = ctx.cues.filter(q => q.started).at(-1);
    const playing = c && ['mission', 'excerpt'].includes(c.name);
    // While a cue plays, a note is written when it sounds; before the cue, the bar already learned stays.
    const before = ctx.cues.length && !ctx.cues[0].started;
    const all = ex.staves.treble.slice(0, count);
    const list = before ? (count === 8 ? all.slice(0, 4) : [])
      : playing ? all.filter((e, i) => !c.events[i] || c.local >= c.events[i].at - c.offset - .01) : all;
    let body = '';
    if (listen) body += listening(Boolean(c && c.active.length), 690, 250);
    if (list.length) {
      const t = engrave({events: list, meter: ex.meter, fifths: 0, x: 300, y: 170, width: 760, space: 20, bars: count === 4 ? 2 : 3, endAt: count === 4 ? null : ex.endAt, finalBar: false,
        cls: i => (playing && c.active.includes(i) ? 'sounding' : highlight && i >= highlight[0] && i <= highlight[1] ? 'mark' : ''),
        labels: i => (names ? ukName(sp(list[i].notes[0]), {octave: false}) : '')});
      body += t.svg;
      if (highlight && list.length > highlight[1]) body += noteSpan(t.staff, t.positions[highlight[0]], t.positions[highlight[1]], 'угору й назад', {cls: 'quiet'});
    }
    return storyFrame(body + `<text x="290" y="406" font-size="14" fill="#7d6a55">${ex.composer} · ${ex.status}</text>`,
      {label: 'Колискова в нотному зошиті біля нічного вікна', window: true, title: ex.title});
  };
  return [
    {text: 'Ой ходить сон коло вікон · українська народна колискова', duration: 5, cues: [], draw: ctx => sheet(ctx)},
    {text: 'Послухай фрагмент.', detail: 'Поки що без нот — тільки звук.', duration: 8, cues: [cue(1, excerpt, 'listen')], draw: ctx => sheet(ctx, {listen: true})},
    {text: 'Спочатку знайдемо опору.', detail: 'Мі — перший звук. Повторені звуки записуються окремо.', duration: 11, cues: [cue(1, mission, 'mission'), cue(5, mission, 'mission')], draw: ctx => sheet(ctx, {count: 4})},
    {text: 'Далі — короткий рух угору й назад.', detail: 'Соль, Ля, Сі — і назад на Ля.', duration: 10, cues: [cue(1, excerpt, 'excerpt')], draw: ctx => sheet(ctx, {count: 8, highlight: [4, 7]})},
    {text: 'Послухай ще раз.', detail: 'Без назв нот: запис залишається.', duration: 9, cues: [cue(1, excerpt, 'excerpt')], draw: ctx => sheet(ctx, {count: 8, names: false})},
    {text: 'Почута музика може залишитися у твоїй пам’яті.', duration: 6, cues: [], draw: ctx => sheet(ctx, {count: 8, names: false})}
  ];
}

export const dictationStories = {
  intro: () => buildStory('intro', 'melodic-dictation', introScenes(), score),
  outro: () => buildStory('outro', 'melodic-dictation', outroScenes(), score)
};
export const dictationStoryScene = (p, time, opts) => p.draw(sceneContext(p, time, opts));
