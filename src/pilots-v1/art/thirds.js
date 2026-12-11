// «Терції»: a manuscript page and a keyboard on the desk.
// The two notes are spelled as a third (letters two steps apart: До–Мі♭, not До–Ре♯),
// the bracket names the distance between those two concrete notes, and the keyboard
// shows the same two keys. Semitone counts appear only as an auxiliary caption.
import {wall, desk, paperSheet, pencil} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {engrave, noteSpan, accidentalGlyph} from '../../lesson-art/engraver.js';
import {staff, trebleClef, bassClef, note, chord, intervalBracket, ukName, pitch} from '../../lesson-art/notation.js';
import {REPERTOIRE, toScore} from '../../lesson-art/repertoire.js';
import {clip, score, line} from '../material.js';
import {svgFrame, activeAt, spellThird, nameOf, buildStory, sceneContext} from './common.js';

const P = 'lt';
const NAME = {3: 'мала терція', 4: 'велика терція'};
const SHORT = {3: 'м.3', 4: 'в.3'};
const SEMI = {3: '3 півтони', 4: '4 півтони'};
const clamp = x => Math.max(0, Math.min(1, x));

function keyRange(notes) {
  const low = Math.min(...notes), high = Math.max(...notes);
  let from = low - 2;
  while (![0, 5].includes(((from % 12) + 12) % 12)) from--;
  let to = Math.max(high + 2, from + 12);
  while (![4, 11].includes(((to % 12) + 12) % 12)) to++;
  return [from, to];
}

/** Arc over the keyboard between the two keys, with the auxiliary semitone caption. */
function keyArc(kb, a, b, text) {
  const x1 = kb.centerOf(a), x2 = kb.centerOf(b), y = kb.topY - 24, mid = (x1 + x2) / 2;
  return `<g class="interval-bracket quiet"><path d="M${x1} ${y} Q${mid} ${y - 46} ${x2} ${y}" fill="none"/><text x="${mid}" y="${y - 34}" text-anchor="middle" font-size="16">${text}</text></g>`;
}

/**
 * The page: one staff with the two notes (melodic: side by side; harmonic: one chord),
 * a bracket after both have sounded, and the keyboard below.
 */
function thirdsPage({notes, harmonic, time, active, showAll, from = null, w = 1200, h = 400, story = false, caption = null}) {
  const [p1, p2] = spellThird(notes[0], notes[1]);
  const size = Math.abs(notes[1] - notes[0]);
  const sheetW = story ? 820 : 620, sheetX = story ? 190 : 40, top = story ? 24 : 18, sheetH = story ? 340 : h - 36;
  const st = staff({x: sheetX + 40, y: top + (story ? 120 : 110), width: sheetW - 80, space: story ? 24 : 21});
  const x1 = st.x + (harmonic ? 250 : 170), x2 = st.x + (harmonic ? 250 : 330);
  const heard1 = showAll || active.includes(0) || time >= 0, heard2 = showAll || harmonic ? heard1 : active.includes(1) || time >= (harmonic ? 0 : .7);
  const cls = i => active.includes(i) ? 'sounding' : '';
  let ink = st.lines() + trebleClef(st, st.x + 8);
  let moving = '';
  if (from && from[1] !== notes[1] && !harmonic) {
    // Only the upper note travels (900 ms); the lower one never moves.
    const [, old] = spellThird(from[0], from[1]);
    const k = clamp(time / .9), ease = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const y = st.yOf(old) + (st.yOf(p2) - st.yOf(old)) * ease;
    if (k < 1) moving = `<g class="ink"><ellipse class="head" cx="${x2}" cy="${y}" rx="${st.space * .66}" ry="${st.space * .47}" transform="rotate(-18 ${x2} ${y})" style="stroke:#8950db"/></g>`;
    ink += note(st, old, x2 + st.space * 2.4, {kind: 'half', cls: 'ghost'});
  }
  if (harmonic) ink += chord(st, [p1, p2].sort((a, b) => a.step - b.step), x1, {kind: 'half', cls: active.length ? 'sounding' : '', stem: 'up'});
  else {
    if (heard1) ink += note(st, p1, x1, {kind: 'half', cls: cls(0)});
    if (heard2 && !moving) ink += note(st, p2, x2, {kind: 'half', cls: cls(1)});
  }
  const ready = showAll || (heard2 && !active.length && !moving);
  const lowP = p1.step < p2.step ? p1 : p2, highP = p1.step < p2.step ? p2 : p1;
  const bracket = ready ? intervalBracket(st, lowP, highP, (harmonic ? x1 : x2) + st.space * 1.6, NAME[size] || '', {}) : '';
  // Names sit below the staff and below any ledger-line note.
  const nameY = Math.max(st.bottomY + st.space * 3, st.yOf(lowP) + st.space * 2.4);
  const names = ready ? `<text x="${x1}" y="${nameY}" text-anchor="middle" font-size="18" font-weight="800" fill="#4a2f72">${harmonic ? `${ukName(lowP)} + ${ukName(highP)}` : ukName(p1)}</text>${harmonic ? '' : `<text x="${x2}" y="${nameY}" text-anchor="middle" font-size="18" font-weight="800" fill="#4a2f72">${ukName(p2)}</text>`}` : '';
  const [lo, hi] = keyRange(notes);
  const kb = keyboard(P, story ? {x: 230, y: 440, width: 740, height: 150, low: lo, high: hi} : {x: 720, y: 150, width: 430, height: 190, low: lo, high: hi});
  const sounding = active.length ? notes.filter((n, i) => active.includes(i) || harmonic) : [];
  // Only До keys and the two task keys carry names: a full row of names is unreadable at this size.
  const labelled = [];
  for (let m = lo; m <= hi; m++) if (m % 12 === 0 || (ready && notes.includes(m))) labelled.push(m);
  const keys = kb.svg({sounding, marked: ready || heard1 ? notes.filter((n, i) => i === 0 || heard2) : [], labelled: story ? null : labelled});
  const arc = ready && SEMI[size] ? keyArc(kb, Math.min(...notes), Math.max(...notes), SEMI[size]) : '';
  return paperSheet(P, {x: sheetX, y: top, width: sheetW, height: sheetH})
    + `<g class="ink">${ink}</g>${moving}${bracket}${names}${keys}${arc}`
    + (caption ? `<text x="${sheetX + 30}" y="${top + 44}" class="title-text" font-size="22" fill="#3a2352">${caption}</text>` : '');
}

/**
 * Mission result: the whole phrase on the page, the restored fourth note in lavender and the
 * bracket between the two concrete notes that form the third. Shown only after the answer.
 */
function missionPhrase(task) {
  const ns = task.notes, k = task.missing;
  const st = staff({x: 120, y: 130, width: 960, space: 21});
  const [pa, pb] = spellThird(ns[k - 1], ns[k]);
  const ps = ns.map((n, i) => i === k - 1 ? pa : i === k ? pb : pitch(nameOf(n)));
  const step = 150, x0 = st.x + 170;
  let ink = st.lines() + trebleClef(st, st.x + 8);
  const memory = {};                       // accidentals last for the bar: restore with ♮
  ps.forEach((p, i) => {
    const key = p.letter + p.octave, prev = memory[key] || 0, x = x0 + i * step;
    const natural = !p.accidental && prev ? accidentalGlyph(0, x - st.space * 1.7, st.yOf(p), st.space) : '';
    memory[key] = p.accidental;
    ink += natural + note(st, p, x, {kind: 'quarter', showAccidental: p.accidental !== prev, cls: i === k ? 'tonic' : ''});
  });
  ink += `<line class="barline" x1="${st.x + st.width}" x2="${st.x + st.width}" y1="${st.y}" y2="${st.bottomY}"/>`;
  const size = Math.abs(ns[k] - ns[k - 1]);
  const at = i => ({x: x0 + i * step, top: Math.min(st.yOf(ps[i]), st.yOf(ps[i]) - st.space * 3.4), bottom: st.yOf(ps[i])});
  const span = noteSpan(st, at(k - 1), at(k), `${ukName(ps[k - 1])}–${ukName(ps[k])} · ${NAME[size] || ''}`);
  const nameY = Math.max(st.bottomY + 52, ...ps.map(p => st.yOf(p) + 44));
  const names = ps.map((p, i) => `<text x="${x0 + i * step}" y="${nameY}" text-anchor="middle" font-size="18" font-weight="800" fill="${i === k ? '#5b2fa6' : '#4a2f72'}">${ukName(p)}</text>`).join('');
  return paperSheet(P, {x: 60, y: 24, width: 1080, height: 340})
    + `<text x="${x0 + k * step}" y="${nameY + 26}" text-anchor="middle" font-size="15" fill="#6b5a7a">відновлений звук</text>`
    + `<g class="ink">${ink}</g>${span}${names}`;
}

export function thirdsArt({events = [], time = Infinity, sounding = false, showAll = false, notes = null, fromNotes = null, task = null, phase = ''}) {
  if (task?.missing !== undefined && task.notes?.length > 2 && showAll)
    return svgFrame(P, {w: 1200, h: 400, label: 'Фраза з відновленим звуком і терцією між двома нотами'},
      wall(P, {width: 1200, height: 400}) + desk(P, {width: 1200, height: 400, top: 300}) + missionPhrase(task));
  let ns = notes || task?.notes || [...new Set(events.flatMap(e => e.notes))].slice(0, 2);
  if (ns.length > 2) ns = task?.missing !== undefined ? ns.slice(task.missing - 1, task.missing + 1) : ns.slice(0, 2);
  if (ns.length < 2) return svgFrame(P, {}, wall(P, {width: 1200, height: 400}));
  const harmonic = events.length >= 2 && Math.abs(events[0].at - events[1].at) < .01 || task?.mode === 'harmonic';
  const local = Number.isFinite(time) && events.length ? time - events[0].at : Infinity;
  const active = activeAt(events, time, sounding);
  const page = thirdsPage({notes: ns, harmonic, time: local, active, showAll: showAll || !Number.isFinite(time), from: phase === 'lab' ? fromNotes : null});
  return svgFrame(P, {w: 1200, h: 400, label: 'Дві ноти на нотному стані та на клавіатурі'},
    wall(P, {width: 1200, height: 400}) + desk(P, {width: 1200, height: 400, top: 300}) + page);
}

// ---------------- stories ----------------

const cue = (at, sc, name) => ({at, score: sc, name});
const frame = (inner, label) => svgFrame(P, {w: 1200, h: 620, label}, wall(P, {width: 1200, height: 620}) + desk(P, {width: 1200, height: 620, top: 400}) + inner + pencil(P, {x: 900, y: 400, length: 220, angle: -6}));

function pageFor(ctx, ci, notes, extra = {}) {
  const c = ctx.cues[ci] || ctx.cues[0];
  const harmonic = c && c.events.length >= 2 && Math.abs(c.events[0].at - c.events[1].at) < .01;
  return thirdsPage({notes, harmonic, time: c ? c.local : 99, active: c ? c.active : [], showAll: false, story: true, ...extra});
}

function measures(list, ctx, {title = ''} = {}) {
  // Several pairs on one staff, each in its own measure, brackets after hearing.
  const st = staff({x: 110, y: 170, width: 980, space: 22});
  const w = (st.width - 80) / list.length;
  let ink = st.lines() + trebleClef(st, st.x + 8), over = '';
  list.forEach((item, m) => {
    const x0 = st.x + 80 + m * w, [p1, p2] = spellThird(item.notes[0], item.notes[1]);
    const c = ctx.cues[item.cue ?? -1];
    const offset = item.offset || 0, local = c ? c.local - offset : 99;
    const active = c ? c.active.map(i => i - (item.first || 0)).filter(i => i >= 0 && i < 2) : [];
    const show = !c || local >= -.01;
    if (m) ink += `<line class="barline" x1="${x0}" x2="${x0}" y1="${st.y}" y2="${st.bottomY}"/>`;
    if (!show) return;
    if (item.harmonic) ink += chord(st, [p1, p2].sort((a, b) => a.step - b.step), x0 + w / 2, {kind: 'half', stem: 'up', cls: active.length ? 'sounding' : ''});
    else {
      ink += note(st, p1, x0 + w * .3, {kind: 'half', cls: active.includes(0) ? 'sounding' : ''});
      if (!c || local > .7) ink += note(st, p2, x0 + w * .62, {kind: 'half', cls: active.includes(1) ? 'sounding' : ''});
    }
    const size = Math.abs(item.notes[1] - item.notes[0]);
    if (!c || local > 1.6) {
      const lowP = p1.step < p2.step ? p1 : p2, highP = p1.step < p2.step ? p2 : p1;
      over += intervalBracket(st, lowP, highP, x0 + (item.harmonic ? w / 2 + 26 : w * .62 + 26), SHORT[size]);
      over += `<text x="${x0 + w / 2}" y="${st.bottomY + 78}" text-anchor="middle" font-size="19" font-weight="800" fill="#4a2f72">${ukName(p1)}–${ukName(p2)}</text>`;
    }
  });
  return paperSheet(P, {x: 70, y: 40, width: 1060, height: 340}) + (title ? `<text x="110" y="90" class="title-text" font-size="24" fill="#3a2352">${title}</text>` : '') + `<g class="ink">${ink}</g>${over}`;
}

function semitoneSteps(ctx, ci, low, high) {
  // Auxiliary: count the half steps on the keyboard (never instead of listening).
  const c = ctx.cues[ci] || ctx.cues[0];
  const kb = keyboard(P, {x: 210, y: 150, width: 780, height: 230, low: 60, high: 72});
  const steps = [];
  for (let m = low; m < high; m++) {
    const x1 = kb.centerOf(m), x2 = kb.centerOf(m + 1), shown = !c || c.local > 1.2 + (m - low) * .35;
    if (shown) steps.push(`<g class="interval-bracket quiet"><path d="M${x1} 132 Q${(x1 + x2) / 2} 104 ${x2} 132" fill="none"/><text x="${(x1 + x2) / 2}" y="102" text-anchor="middle" font-size="15">${m - low + 1}</text></g>`);
  }
  const [p1, p2] = spellThird(low, high);
  return kb.svg({sounding: c && c.active.length ? [low, high].filter((n, i) => c.active.includes(i)) : [], marked: [low, high]})
    + steps.join('') + `<text x="600" y="430" text-anchor="middle" class="title-text" font-size="26" fill="#3a2352">${ukName(p1)}–${ukName(p2)}: ${NAME[high - low]}, ${SEMI[high - low]}</text>`;
}

function introScenes() {
  const major = clip('thirds', 'major'), minor = clip('thirds', 'minor'), compare = clip('thirds', 'compare');
  const transpose = clip('thirds', 'transpose'), desc = clip('thirds', 'descending_demo'), harmonic = clip('thirds', 'harmonic');
  return [
    {text: 'Два звуки — одна відстань.', duration: 7, cues: [cue(.8, major, 'major')], draw: ctx => frame(pageFor(ctx, 0, [60, 64], {caption: 'До і Мі'}), 'Велика терція До–Мі')},
    {text: 'Змінимо лише верхній звук.', detail: 'Нижнє До стоїть на місці.', duration: 7, cues: [cue(1, minor, 'minor')], draw: ctx => frame(pageFor(ctx, 0, [60, 63], {from: [60, 64], caption: 'Мі опускається на Мі♭'}), 'Верхній звук опускається')},
    {text: 'Почуй різницю.', duration: 9, cues: [cue(1, compare, 'compare')], draw: ctx => frame(measures([{notes: [60, 64], cue: 0, first: 0}, {notes: [60, 63], cue: 0, offset: 3 * .75, first: 2}], ctx, {title: 'Від спільного До'}), 'Дві терції від одного звуку')},
    {text: 'Різниця — один півтон.', detail: 'Мі і Мі♭ — сусідні клавіші.', duration: 10, cues: [cue(2, compare, 'compare')],
      draw: ctx => {
        const c = ctx.cues[0], kb = keyboard(P, {x: 210, y: 150, width: 780, height: 230, low: 60, high: 72});
        const on = c.active.map(i => c.events[i].notes[0]);
        return frame(kb.svg({sounding: on, marked: [60, 63, 64]}) + keyArc(kb, 63, 64, 'один півтон') + `<text x="600" y="440" text-anchor="middle" class="title-text" font-size="26" fill="#3a2352">До–Мі і До–Мі♭</text>`, 'Півтон між Мі і Мі♭');
      }},
    {text: 'Мала терція — 3 півтони. Велика — 4.', detail: 'Лічба — лише опора; головне — почути ширину.', duration: 10, cues: [cue(1, minor, 'minor'), cue(5, major, 'major')],
      draw: ctx => frame(ctx.cues[1].started ? semitoneSteps({cues: [ctx.cues[1]]}, 0, 60, 64) : semitoneSteps(ctx, 0, 60, 63), 'Півтони на клавіатурі')},
    {text: 'Інша початкова нота — та сама відстань.', duration: 11, cues: [cue(1, transpose, 'transpose'), cue(6, desc, 'descending')],
      draw: ctx => frame(measures([
        {notes: [60, 64], cue: 0, first: 0}, {notes: [65, 69], cue: 0, offset: 3 * .75, first: 2},
        {notes: [67, 64], cue: 1, first: 0}, {notes: [67, 63], cue: 1, offset: 3 * .75, first: 2}
      ], ctx, {title: 'Вгору і вниз, від різних звуків'}), 'Терції від різних звуків')},
    {text: 'Терція може звучати одночасно.', duration: 10, cues: [cue(1, harmonic, 'harmonic'), cue(5, harmonic, 'harmonic')], draw: ctx => frame(pageFor(ctx, ctx.cues[1].started ? 1 : 0, [65, 69], {caption: 'Фа і Ля разом'}), 'Одночасна терція')},
    {text: 'Висота змінюється, відстань залишається.', duration: 6, cues: [],
      draw: ctx => frame(measures([{notes: [60, 64]}, {notes: [60, 63]}, {notes: [65, 69]}, {notes: [65, 69], harmonic: true}], ctx), 'Терції в різних місцях')}
  ];
}

function outroScenes() {
  const ex = REPERTOIRE.furElise;
  const full = toScore(ex.staves, ex.bpm);
  const pair = b => toScore({treble: [ex.staves.treble[b.from], ex.staves.treble[b.to]].map((e, i) => ({...e, at: i * .5, duration: .45, value: .5}))}, ex.bpm).score;
  const sheet = (ctx, {spans = [], quiet = false, focus = null} = {}) => {
    const c = ctx.cues.filter(q => q.started).at(-1);
    const isFull = c && c.name === 'elise';
    const activeT = isFull && !quiet ? c.active.filter(i => full.index.treble.includes(i)).map(i => full.index.treble.indexOf(i)) : [];
    const activeB = isFull && !quiet ? c.active.filter(i => full.index.bass.includes(i)).map(i => full.index.bass.indexOf(i)) : [];
    const pairActive = c && c.name === 'pair' ? c.active : [];
    const clsT = i => activeT.includes(i) || (focus && pairActive.includes(i === focus.from ? 0 : i === focus.to ? 1 : -1)) ? 'sounding' : focus && ![focus.from, focus.to].includes(i) ? 'future' : '';
    const both = [...ex.staves.treble, ...ex.staves.bass];
    const t = engrave({events: ex.staves.treble, spacingEvents: both, meter: ex.meter, fifths: 0, pickup: ex.pickup, x: 100, y: 160, width: 1000, space: 17, finalBar: false, cls: clsT});
    const b = engrave({events: ex.staves.bass, spacingEvents: both, meter: ex.meter, fifths: 0, pickup: ex.pickup, clef: 'bass', x: 100, y: 300, width: 1000, space: 17, bars: t.barStarts.length, finalBar: false, cls: i => activeB.includes(i) ? 'sounding' : focus ? 'future' : ''});
    const brace = `<path d="M96 160 V${300 + 68}" stroke="#2b1d3d" stroke-width="3"/>`;
    const brackets = spans.map((s, i) => noteSpan(t.staff, t.positions[s.from], t.positions[s.to], s.label, {below: i === 2, level: i === 1 ? 1 : 0, cls: focus && focus !== s ? 'quiet' : ''})).join('');
    return frame(`<g filter="url(#${P}-shadow)"><rect x="70" y="24" width="1060" height="430" rx="8" fill="url(#${P}-paper)"/></g>
      <text x="110" y="74" class="title-text" font-size="26" fill="#3a2352">${ex.title}</text><text x="1090" y="74" text-anchor="end" font-size="16" fill="#6b5a7a">${ex.composer}</text>
      ${t.svg}${b.svg}${brace}${brackets}<text x="110" y="442" font-size="14" fill="#7d6a55">${ex.status}</text>`, 'Початок «До Елізи» з дужками терцій');
  };
  const [bd, ca, ce] = ex.thirds;
  return [
    {text: 'До Елізи · Людвіг ван Бетховен', duration: 4, cues: [], draw: ctx => sheet(ctx, {quiet: true})},
    {text: 'Послухай початок твору.', detail: 'Затакт і три такти, обидві руки.', duration: 9, cues: [cue(.4, full.score, 'elise')], draw: ctx => sheet(ctx)},
    {text: 'Мала терція: Сі–Ре.', duration: 6, cues: [cue(.8, pair(bd), 'pair'), cue(3.2, pair(bd), 'pair')], draw: ctx => sheet(ctx, {spans: [bd], focus: bd})},
    {text: 'Ще одна мала терція: До–Ля, униз.', duration: 6, cues: [cue(.8, pair(ca), 'pair'), cue(3.2, pair(ca), 'pair')], draw: ctx => sheet(ctx, {spans: [bd, ca], focus: ca})},
    {text: 'Велика терція: До–Мі.', detail: 'Вона ширша на півтон.', duration: 6, cues: [cue(.8, pair(ce), 'pair'), cue(3.2, pair(ce), 'pair')], draw: ctx => sheet(ctx, {spans: [bd, ca, ce], focus: ce})},
    {text: 'Обидві терції живуть в одній музиці.', duration: 9, cues: [cue(.4, full.score, 'elise')], draw: ctx => sheet(ctx, {spans: [bd, ca, ce]})},
    {text: 'Тепер ти можеш почути цю різницю.', duration: 5, cues: [], draw: ctx => sheet(ctx, {spans: [bd, ca, ce]})}
  ];
}

export const thirdsStories = {
  intro: () => buildStory('intro', 'thirds', introScenes(), score),
  outro: () => buildStory('outro', 'thirds', outroScenes(), score)
};

export const thirdsStoryScene = (p, time, opts) => p.draw(sceneContext(p, time, opts));

