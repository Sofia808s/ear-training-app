// «Обернення тризвуку»: an upright piano. A card on the music desk carries the chord on a
// staff; the keys below show the same notes. The learner's attention goes to two things only:
// which adjacent pair is the perfect fourth (none / top / bottom) and which note is the bass.
// Brackets always join two concrete notes; the wide original voicing of the Bach prelude is
// never bracketed, only its close reductions.
import {wall} from '../../lesson-art/materials.js';
import {keyboard} from '../../lesson-art/keyboard.js';
import {engrave} from '../../lesson-art/engraver.js';
import {staff, trebleClef, note, chord, accidental, intervalBracket, ukName, pitch} from '../../lesson-art/notation.js';
import {noteSpan} from '../../lesson-art/engraver.js';
import {REPERTOIRE} from '../../lesson-art/repertoire.js';
import {clip, score} from '../material.js';
import {svgFrame, activeAt, nameOf, buildStory, sceneContext} from './common.js';

const P = 'li';
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
const ROOT_LETTER = ['C', 'D', 'D', 'E', 'E', 'F', 'F', 'G', 'A', 'A', 'B', 'B'];   // D♭, E♭, F♯, A♭, B♭
const SHORT = {3: 'м.3', 4: 'в.3', 5: 'ч.4'};
const KIND = ['Основний вид', 'Перше обернення · секстакорд', 'Друге обернення · квартсекстакорд'];
const FOURTH_AT = ['кварти немає', 'кварта вгорі', 'кварта внизу'];
const clamp = x => Math.max(0, Math.min(1, x));
const ease = k => (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/** Spells a MIDI note with a given letter (single accidentals only). */
function spellAs(midi, letter) {
  for (const octave of [Math.floor(midi / 12) - 2, Math.floor(midi / 12) - 1, Math.floor(midi / 12)]) {
    const acc = midi - (12 * (octave + 1) + NATURAL[letter]);
    if (Math.abs(acc) <= 1) return pitch(letter + (acc === 1 ? '#' : acc === -1 ? 'b' : '') + octave);
  }
  return pitch(nameOf(midi));
}

/** Root and position of a three-note close-position triad, or null. */
export function triadShape(notes) {
  const [a, b, c] = [...notes].sort((x, y) => x - y);
  const i1 = b - a, i2 = c - b;
  if (i1 + i2 === 7 && [3, 4].includes(i1)) return {root: a, kind: 0};
  if (i2 === 5 && [3, 4].includes(i1)) return {root: c, kind: 1};
  if (i1 === 5 && [3, 4].includes(i2)) return {root: b, kind: 2};
  return null;
}

/** Spells chord tones as stacked thirds from the root (D♭–F–A♭, never C♯–F–G♯). */
export function spellChord(notes) {
  const shape = notes.length === 3 ? triadShape(notes) : null;
  if (!shape) return notes.map(n => pitch(nameOf(n)));
  const rootLetter = ROOT_LETTER[((shape.root % 12) + 12) % 12];
  const r = LETTERS.indexOf(rootLetter);
  return notes.map(n => {
    const d = (((n - shape.root) % 12) + 12) % 12;
    const step = d === 0 ? 0 : d <= 4 ? 2 : 4;
    return spellAs(n, LETTERS[(r + step) % 7]);
  });
}

function keyRange(notes) {
  let low = Math.min(...notes), high = Math.max(...notes);
  while (low % 12 !== 0) low--;
  while (high % 12 !== 11) high++;
  if (high - low < 23) high += 12;
  return [low, high];
}

/** Group events by onset: [{at, idx:[event indices], notes:[midi]}]. */
function onsets(events) {
  const out = [];
  events.forEach((e, i) => {
    const last = out.at(-1);
    if (last && Math.abs(last.at - e.at) < .01) { last.idx.push(i); last.notes.push(...e.notes); }
    else out.push({at: e.at, idx: [i], notes: [...e.notes]});
  });
  return out;
}

/**
 * Splits a played sequence into segments to draw: simultaneous notes become a block,
 * consecutive single notes become a broken group of `size` notes.
 */
function segments(events, size = 3) {
  const out = [];
  let run = null;
  for (const g of onsets(events)) {
    if (g.notes.length > 1) { run = null; out.push({kind: 'block', notes: g.notes, idx: g.idx}); continue; }
    if (!run || run.notes.length >= size) { run = {kind: 'broken', notes: [], idx: []}; out.push(run); }
    run.notes.push(g.notes[0]); run.idx.push(g.idx[0]);
  }
  return out;
}

/** The upright piano: black lacquer case, music desk and keys. Returns the drawing and the keyboard. */
function piano({notes, sounding = [], marked = [], top = 362, height = 480}) {
  const [lo, hi] = keyRange(notes);
  const kb = keyboard(P, {x: 150, y: top + 32, width: 900, height: height - top - 46, low: lo, high: hi});
  const labelled = [];
  for (let m = lo; m <= hi; m++) if (m % 12 === 0) labelled.push(m);
  const keys = kb.svg({sounding, marked, labelled: [...labelled, ...marked.filter(m => [0, 2, 4, 5, 7, 9, 11].includes(((m % 12) + 12) % 12))]});
  const caseSvg = `<g class="upright">
    <rect x="110" y="${top - 6}" width="980" height="${height - top + 6}" rx="12" fill="url(#${P}-lacquer)"/>
    <rect x="110" y="${top - 6}" width="980" height="14" rx="6" fill="url(#${P}-lacquer-shine)"/>
    <rect x="130" y="${top + 6}" width="940" height="22" rx="4" fill="#120c1c" opacity=".6"/>
  </g>`;
  return {svg: caseSvg + keys, kb};
}

/** A whole-note chord with its accidentals staggered so that neighbours never collide. */
function blockChord(st, ps, cx, cls = '') {
  const sorted = [...ps].sort((a, b) => b.step - a.step);
  let col = 0, acc = '';
  sorted.forEach(p => {
    if (!p.accidental) return;
    acc += accidental(p.accidental, cx - st.space * (1.7 + col * 1.25), st.yOf(p), st.space);
    col = col ? 0 : 1;
  });
  return `<g class="${cls}">${acc}</g>` + chord(st, [...ps].sort((a, b) => a.step - b.step), cx, {kind: 'whole', cls});
}

/** The card on the music desk. */
function card({x = 210, y = 16, w = 780, h = 330}) {
  return `<g filter="url(#${P}-shadow)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="url(#${P}-paper)"/></g>
    <rect x="${x - 30}" y="${y + h - 6}" width="${w + 60}" height="16" rx="5" fill="url(#${P}-lacquer)"/>`;
}

/**
 * Draws segments on one staff: broken groups as quarter notes with horizontal brackets
 * between neighbours, blocks as a whole-note chord with vertical brackets.
 * `explain` adds the brackets and the bass label; `activeIdx` lights the sounding notes.
 */
function drawSegments(st, segs, {x0, width, explain = true, activeIdx = [], accentFourth = false, names = false, pairsOnly = false}) {
  let ink = '', over = '';
  const slot = width / Math.max(1, segs.reduce((n, s) => n + (s.kind === 'block' ? 1.4 : s.notes.length), 0));
  let x = x0;
  segs.forEach((seg, si) => {
    const ps = spellChord(seg.notes);
    if (si) ink += `<line class="barline" x1="${x - slot * .2}" x2="${x - slot * .2}" y1="${st.y}" y2="${st.bottomY}"/>`;
    if (seg.kind === 'block') {
      const cx = x + slot * .5;
      const on = seg.idx.some(i => activeIdx.includes(i));
      const sorted = ps.map((p, i) => ({p, m: seg.notes[i]})).sort((a, b) => a.m - b.m);
      ink += blockChord(st, sorted.map(s => s.p), cx, on ? 'sounding' : '');
      if (explain) {
        sorted.slice(1).forEach((s, i) => {
          const size = s.m - sorted[i].m, fourth = size === 5;
          over += intervalBracket(st, sorted[i].p, s.p, cx + st.space * 1.5 + i * 7, SHORT[size] || '', {cls: fourth && accentFourth ? 'accent' : fourth ? '' : 'quiet'});
        });
        over += `<text x="${cx}" y="${Math.max(st.bottomY, st.yOf(sorted[0].p)) + st.space * 2.6}" text-anchor="middle" font-size="16" font-weight="800" fill="#5b2fa6">бас ${ukName(sorted[0].p)}</text>`;
      }
      if (names) over += `<text x="${cx}" y="${st.y - st.space * 3.2}" text-anchor="middle" font-size="15" fill="#6b5a7a">${sorted.map(s => ukName(s.p)).reverse().join(' · ')}</text>`;
      x += slot * 1.4;
      return;
    }
    const xs = seg.notes.map((_, i) => x + slot * (i + .5));
    // Broken chords are not metric here (0.9 s per note): noteheads without stems, pitch only.
    ps.forEach((p, i) => { ink += note(st, p, xs[i], {kind: 'quarter', stem: 'none', cls: activeIdx.includes(seg.idx[i]) ? 'sounding' : ''}); });
    if (explain) {
      const gap = st.space * .35;
      const pos = ps.map((p, i) => ({x: xs[i], top: st.yOf(p), bottom: st.yOf(p)}));
      for (let i = 1; i < ps.length; i++) {
        if (pairsOnly && i % 2 === 0) continue;
        const size = Math.abs(seg.notes[i] - seg.notes[i - 1]), fourth = size === 5;
        const a = {...pos[i - 1], x: pos[i - 1].x + (i > 1 ? gap : 0)}, b = {...pos[i], x: pos[i].x - (i < ps.length - 1 && !pairsOnly ? gap : 0)};
        over += noteSpan(st, a, b, SHORT[size] || '', {cls: fourth && accentFourth ? 'accent' : fourth ? '' : 'quiet'});
      }
      const lowest = seg.notes.indexOf(Math.min(...seg.notes));
      if (!pairsOnly && !names) over += `<text x="${xs[lowest]}" y="${Math.max(st.bottomY, st.yOf(ps[lowest])) + st.space * 2.6}" text-anchor="middle" font-size="16" font-weight="800" fill="#5b2fa6">бас ${ukName(ps[lowest])}</text>`;
    }
    if (names) { const nameY = Math.max(st.bottomY, ...ps.map(q => st.yOf(q))) + st.space * 2.2; ps.forEach((p, i) => { over += `<text x="${xs[i]}" y="${nameY}" text-anchor="middle" font-size="15" fill="#4a2f72">${ukName(p)}</text>`; }); }
    x += slot * seg.notes.length;
  });
  return {ink, over};
}

/** One practice composition: card with the staff on the piano's desk, keys below. */
function practiceScene({events, notes, time, sounding, explain, accentFourth = false, caption = '', size = 3, pairsOnly = false, names = false}) {
  const active = activeAt(events, time, sounding);
  const segs = events.length ? segments(events, size) : notes.length ? [{kind: 'block', notes, idx: []}] : [];
  const all = [...new Set(segs.flatMap(s => s.notes))];
  const st = staff({x: 300, y: 150, width: 600, space: 24, clef: 'treble'});
  const {ink, over} = drawSegments(st, segs, {x0: st.x + 90, width: st.width - 120, explain, activeIdx: active, accentFourth, names, pairsOnly});
  const soundingNotes = active.flatMap(i => events[i].notes);
  const {svg: keys} = piano({notes: all.length ? all : [60, 72], sounding: soundingNotes, marked: explain || !events.length ? all : []});
  const cap = caption ? `<text x="600" y="42" text-anchor="middle" class="title-text" font-size="20" fill="#3a2352">${caption}</text>` : '';
  return svgFrame(P, {w: 1200, h: 480, label: 'Акорд на нотному стані й на клавіатурі піаніно'},
    wall(P, {width: 1200, height: 480}) + keys + card({}) + cap
    + `<g class="ink">${st.lines()}${trebleClef(st, st.x + 8)}${ink}</g>${over}`);
}

/**
 * Lab: the chord stands as a stack. When one note is carried up an octave, it travels
 * slowly (1.1 s) along an arc to the top of the stack and settles (0.3 s); only then do the
 * brackets of the new shape appear.
 */
function labScene({events, time, sounding, fromNotes}) {
  const target = [...new Set(events.flatMap(e => e.notes))].sort((a, b) => a - b);
  const from = fromNotes ? [...fromNotes].sort((a, b) => a - b) : target;
  const leaving = from.find(n => !target.includes(n));
  const arriving = target.find(n => !from.includes(n));
  const moving = leaving !== undefined && arriving !== undefined && Number.isFinite(time);
  const k = moving ? ease(clamp(time / 1.1)) : 1;
  const settled = !moving || time >= 1.4;
  const shown = moving && !settled ? from.filter(n => n !== leaving) : target;
  const st = staff({x: 300, y: 150, width: 600, space: 24, clef: 'treble'});
  const cx = 640;
  const ps = spellChord(target.length === 3 ? target : from);
  const byMidi = m => ps[target.indexOf(m)] || spellChord(from)[from.indexOf(m)];
  const active = activeAt(events, time, sounding).flatMap(i => events[i].notes);
  let ink = st.lines() + trebleClef(st, st.x + 8);
  shown.forEach(m => { ink += note(st, byMidi(m), cx, {kind: 'whole', cls: active.includes(m) ? 'sounding' : ''}); });
  let over = '';
  if (moving && !settled) {
    const a = spellChord(from)[from.indexOf(leaving)], b = byMidi(arriving);
    const y = st.yOf(a) + (st.yOf(b) - st.yOf(a)) * k, x = cx + Math.sin(Math.PI * k) * 150;
    over += `<path d="M${cx} ${st.yOf(a)} Q${cx + 210} ${(st.yOf(a) + st.yOf(b)) / 2} ${cx} ${st.yOf(b)}" fill="none" stroke="#b08af7" stroke-width="2" stroke-dasharray="6 7"/>`
      + `<g class="ink"><ellipse class="head" cx="${x}" cy="${y}" rx="${st.space * .66}" ry="${st.space * .47}" transform="rotate(-18 ${x} ${y})" style="stroke:#8950db;stroke-width:2.4"/>${st.ledgers({...a, step: Math.round(a.step + (b.step - a.step) * k)}, x)}</g>`
      + `<text x="${cx + 190}" y="${(st.yOf(a) + st.yOf(b)) / 2}" font-size="16" font-weight="800" fill="#5b2fa6">${ukName(a)} → ${ukName(b)} · октава вгору</text>`;
  } else {
    const sorted = target.map(m => ({m, p: byMidi(m)}));
    sorted.slice(1).forEach((s, i) => {
      const size = s.m - sorted[i].m;
      over += intervalBracket(st, sorted[i].p, s.p, cx + st.space * 1.4 + i * 4, SHORT[size] || '', {cls: size === 5 ? 'accent' : 'quiet'});
    });
    const shape = triadShape(target);
    if (shape) over += `<text x="${st.x}" y="44" font-size="19" font-weight="800" fill="#3a2352">${KIND[shape.kind]}</text><text x="${st.x + st.width}" y="44" text-anchor="end" font-size="18" font-weight="800" fill="#5b2fa6">${FOURTH_AT[shape.kind]}</text>`;
    over += `<text x="${cx}" y="${Math.max(st.bottomY, st.yOf(sorted[0].p)) + st.space * 2.6}" text-anchor="middle" font-size="16" font-weight="800" fill="#5b2fa6">бас ${ukName(sorted[0].p)}</text>`;
  }
  const {svg: keys} = piano({notes: [...from, ...target], sounding: active, marked: settled ? target : shown});
  return svgFrame(P, {w: 1200, h: 480, label: 'Звук переноситься на октаву вгору'},
    wall(P, {width: 1200, height: 480}) + keys + card({}) + `<g class="ink">${ink}</g>${over}`);
}

/**
 * Mission: two harmonisations of the same progression, one system each. After the answer
 * the bass notes are joined by a line, so the leap and the step are visible.
 */
function missionScene({task, events, time, sounding, explain}) {
  const cands = task.candidates || [];
  const keyOf = sc => onsets(sc.events).map(g => Math.min(...g.notes)).join(',');
  const playingKey = events.length ? keyOf({events}) : '';
  const active = activeAt(events, time, sounding);
  const activeOnset = onsets(events).findIndex(g => g.idx.some(i => active.includes(i)));
  let body = '';
  cands.forEach((sc, ci) => {
    const groups = onsets(sc.events);
    const bass = groups.map(g => Math.min(...g.notes));
    const playing = playingKey && (playingKey === keyOf(sc) || playingKey === (task.bass?.[ci] || []).join(','));
    const st = staff({x: 250, y: 62 + ci * 184, width: 820, space: 16, clef: "treble"});
    let ink = st.lines() + trebleClef(st, st.x + 6);
    const xs = groups.map((_, i) => st.x + 140 + i * 170);
    const bassPts = [];
    groups.forEach((g, i) => {
      const sorted = [...g.notes].sort((a, b) => a - b), ps = spellChord(sorted);
      const on = playing && activeOnset === i;
      ink += blockChord(st, ps, xs[i], on ? 'sounding' : '');
      if (explain) ink += note(st, ps[0], xs[i], {kind: 'whole', cls: 'tonic', showAccidental: false});
      bassPts.push([xs[i], st.yOf(ps[0])]);
      if (i) ink += `<line class="barline" x1="${xs[i] - 85}" x2="${xs[i] - 85}" y1="${st.y}" y2="${st.bottomY}"/>`;
    });
    ink += `<line class="barline final" x1="${st.x + st.width}" x2="${st.x + st.width}" y1="${st.y}" y2="${st.bottomY}"/>`;
    const label = task.choiceLabels?.[ci] || `Варіант ${String.fromCharCode(65 + ci)}`;
    body += `<text x="${st.x - 20}" y="${st.y + st.space * 2 + 6}" text-anchor="end" font-size="18" font-weight="800" fill="${playing ? '#5b2fa6' : '#3a2352'}">${label}</text>`;
    body += `<g class="ink">${ink}</g>`;
    if (explain) {
      const smooth = bass.slice(1).every((n, i) => Math.abs(n - bass[i]) <= 2);
      body += `<polyline points="${bassPts.map(p => p.join(' ')).join(' ')}" fill="none" stroke="#8950db" stroke-width="2.5" stroke-dasharray="${smooth ? '0' : '7 6'}" opacity=".75"/>`
        + `<text x="${st.x + 140}" y="${st.bottomY + 62}" font-size="16" font-weight="800" fill="#5b2fa6">бас: ${bass.map(n => ukName(spellChord([n])[0], {octave: false})).join(' – ')} · ${smooth ? 'рухається плавно, сусідніми звуками' : 'стрибає'}</text>`;
    }
  });
  return svgFrame(P, {w: 1200, h: 420, label: 'Два варіанти гармонізації з виділеним басом'},
    wall(P, {width: 1200, height: 420}) + `<g filter="url(#${P}-shadow)"><rect x="130" y="16" width="980" height="380" rx="8" fill="url(#${P}-paper)"/></g>` + body);
}

/** Practice art entry point. */
export function inversionsArt({events = [], time = Infinity, sounding = false, task = null, phase = '', notes = null, fromNotes = null, quarterSupport = false, showAll = false}) {
  const playing = Number.isFinite(time);
  if (task?.bass || (task?.candidates && phase === 'mission')) return missionScene({task, events: playing ? events : [], time, sounding, explain: showAll || quarterSupport});
  if (phase === 'lab') return labScene({events: events.length ? events : (notes || task?.notes || []).map(n => ({at: 0, duration: 1, notes: [n]})), time, sounding, fromNotes: playing ? fromNotes : null});
  if (task?.intervalCompare) {
    const ev = events.length ? events : clip('chord-inversions', 'inversion_quarta_compare').events;
    return practiceScene({events: ev, notes: [], time, sounding, explain: true, size: 2, pairsOnly: true, caption: 'Терція До–Мі вужча · чиста кварта До–Фа ширша', names: true});
  }
  const ev = events.length ? events : (notes || task?.notes || []).map((n, i) => ({at: task?.mode === 'simultaneous' ? 0 : i, duration: 1, notes: [n]}));
  const explain = quarterSupport || (showAll && !playing && phase !== 'guided') || Boolean(task?.accent) || task?.type === 'demo';
  const heardNotes = [...new Set(ev.flatMap(e => e.notes))];
  const shape = heardNotes.length === 3 ? triadShape(heardNotes) : null;
  const caption = explain && shape && phase !== 'guided' ? `${KIND[shape.kind]} · ${FOURTH_AT[shape.kind]}` : '';
  return practiceScene({events: ev, notes: notes || task?.notes || [], time, sounding, explain, accentFourth: true, caption, names: phase === 'guided' && task?.part === 3});
}

// ---------------- stories ----------------

const cue = (at, sc, name) => ({at, score: sc, name});
const C = name => clip('chord-inversions', name);

/** Story stage: the piano with several stacks or groups on one card. */
function stackStage(ctx, items, {caption = '', explainAfter = 0, accent = true} = {}) {
  const st = staff({x: 250, y: 176, width: 700, space: 20, clef: 'treble'});
  let ink = st.lines() + trebleClef(st, st.x + 8), over = '';
  const keysOn = [], marked = new Set();
  const w = (st.width - 110) / items.length;
  items.forEach((item, i) => {
    const c = item.cue !== undefined ? ctx.cues[item.cue] : null;
    const visible = !c || (c.started && c.local >= (item.showAt || 0) - .01);
    if (!visible) return;
    const x0 = st.x + 100 + i * w;
    const evs = item.events || [{at: 0, duration: 1, notes: item.notes}];
    const segs = item.block ? [{kind: 'block', notes: item.notes, idx: evs.map((_, j) => j)}] : segments(evs, 3);
    const active = c ? c.active : [];
    const explain = !c || c.local > (item.explainAt ?? explainAfter);
    const {ink: a, over: b} = drawSegments(st, segs, {x0, width: w - 20, explain, activeIdx: active.map(j => j - (item.first || 0)).filter(j => j >= 0), accentFourth: accent, names: item.names});
    ink += a; over += b;
    if (i) ink += `<line class="barline" x1="${x0 - 10}" x2="${x0 - 10}" y1="${st.y}" y2="${st.bottomY}"/>`;
    if (item.title && explain) over += `<text x="${x0 + (w - 20) / 2}" y="92" text-anchor="middle" font-size="17" font-weight="800" fill="#3a2352">${item.title}</text>`;
    item.notes.forEach(n => marked.add(n));
    if (c) active.forEach(j => { const e = c.events[j]; if (e) keysOn.push(...e.notes); });
  });
  const all = [...marked];
  const {svg: keys} = piano({notes: all.length ? all : [60, 64, 67], sounding: keysOn, marked: all, top: 392, height: 520});
  return svgFrame(P, {w: 1200, h: 520, label: caption || 'Акорди на нотному стані й клавіатурі'},
    wall(P, {width: 1200, height: 520}) + keys + card({y: 16, h: 360})
    + (caption ? `<text x="600" y="50" text-anchor="middle" class="title-text" font-size="22" fill="#3a2352">${caption}</text>` : '')
    + `<g class="ink">${ink}</g>${over}`);
}

/** The carried note travels during the first 1.1 s of the scene and settles before the cue sounds. */
function movingStage(ctx, from, to, caption) {
  return labScene({events: to.map(n => ({at: 99, duration: 1, notes: [n]})), time: ctx.local, sounding: false, fromNotes: from})
    .replace('Звук переноситься на октаву вгору', caption);
}

function introScenes() {
  const root = C('root'), first = C('first'), second = C('second');
  const rootB = C('inversion_root_broken'), firstB = C('inversion_first_broken'), secondB = C('inversion_second_broken');
  const compare = C('inversion_quarta_compare'), arps = C('arps');
  const R = [60, 64, 67], F = [64, 67, 72], S = [67, 72, 76];
  return [
    {text: 'Три звуки — один акорд.', detail: 'До, Мі і Соль: дві терції одна над одною.', duration: 7, cues: [cue(.4, rootB, 'root-broken'), cue(3.3, root, 'root')],
      draw: ctx => stackStage(ctx, [{notes: R, events: rootB.events, cue: 0, explainAt: 2.2}, {notes: R, block: true, cue: 1, events: root.events, explainAt: .2}], {caption: 'До мажор: До · Мі · Соль'})},
    {text: 'Почуй терцію і кварту.', detail: 'Чиста кварта ширша за терцію.', duration: 8, cues: [cue(1, compare, 'compare')],
      draw: ctx => practiceSceneStory(ctx, compare)},
    {text: 'Перенесемо нижній звук на октаву.', detail: 'До переходить нагору; Мі і Соль залишаються.', duration: 8, cues: [cue(2, firstB, 'first-broken'), cue(5, first, 'first')],
      draw: ctx => ctx.local < 1.9 ? movingStage(ctx, R, F, 'До переноситься на октаву вгору') : stackStage(ctx, [{notes: F, events: firstB.events, cue: 0, explainAt: 2}, {notes: F, block: true, cue: 1, events: first.events, explainAt: .2}], {caption: 'Мі · Соль · До: кварта вгорі'})},
    {text: 'Ті самі назви нот, інше розташування.', duration: 8, cues: [cue(1, root, 'root'), cue(4, first, 'first')],
      draw: ctx => stackStage(ctx, [{notes: R, block: true, cue: 0, events: root.events, explainAt: .3, title: 'основний вид'}, {notes: F, block: true, cue: 1, events: first.events, explainAt: .3, title: 'перше обернення'}], {caption: 'До · Мі · Соль — у двох розташуваннях'})},
    {text: 'Бас — найнижчий звук.', detail: 'У першому оберненні в басі Мі.', duration: 9, cues: [cue(1, firstB, 'first-broken'), cue(5, first, 'first')],
      draw: ctx => stackStage(ctx, [{notes: F, events: firstB.events, cue: 0, explainAt: 2}, {notes: F, block: true, cue: 1, events: first.events, explainAt: .2}], {caption: 'Бас Мі · кварта Соль–До вгорі'})},
    {text: 'Перенесемо ще один звук.', detail: 'Тепер угору йде Мі — кварта опиняється внизу.', duration: 9, cues: [cue(2, secondB, 'second-broken'), cue(5.5, second, 'second')],
      draw: ctx => ctx.local < 1.9 ? movingStage(ctx, F, S, 'Мі переноситься на октаву вгору') : stackStage(ctx, [{notes: S, events: secondB.events, cue: 0, explainAt: 2}, {notes: S, block: true, cue: 1, events: second.events, explainAt: .2}], {caption: 'Соль · До · Мі: кварта внизу'})},
    {text: 'Кварта: немає, вгорі, внизу.', detail: 'Шукай пару сусідніх звуків, що звучить ширше.', duration: 10, cues: [cue(1, arps, 'arps')],
      draw: ctx => stackStage(ctx, [
        {notes: R, events: arps.events.slice(0, 3), cue: 0, first: 0, explainAt: 1.4, title: 'кварти немає'},
        {notes: F, events: arps.events.slice(3, 6).map(e => ({...e, at: e.at - 1.5})), cue: 0, first: 3, showAt: 1.5, explainAt: 2.9, title: 'кварта вгорі'},
        {notes: S, events: arps.events.slice(6, 9).map(e => ({...e, at: e.at - 3})), cue: 0, first: 6, showAt: 3, explainAt: 4.2, title: 'кварта внизу'}
      ], {caption: 'Три розташування одного акорду'})},
    {text: 'Тризвук, секстакорд, квартсекстакорд.', detail: 'Назви описують розташування, а не висоту.', duration: 10, cues: [cue(.5, root, 'root'), cue(3.5, first, 'first'), cue(6.5, second, 'second')],
      draw: ctx => stackStage(ctx, [
        {notes: R, block: true, cue: 0, events: root.events, explainAt: .2, title: 'тризвук'},
        {notes: F, block: true, cue: 1, events: first.events, explainAt: .2, title: 'секстакорд'},
        {notes: S, block: true, cue: 2, events: second.events, explainAt: .2, title: 'квартсекстакорд'}
      ], {caption: 'Основний вид і два обернення'})}
  ];
}

/** Intro scene 2: the two intervals on the card, with the same composition as practice. */
function practiceSceneStory(ctx, compare) {
  const c = ctx.cues[0];
  const local = c.started ? c.local : -1;
  const ev = compare.events.filter(e => local >= e.at - .01);
  const svg = practiceScene({events: ev, notes: [], time: local, sounding: ctx.sounding, explain: local > 4.8, size: 2, pairsOnly: true, names: local > 4.8,
    caption: 'Терція До–Мі · чиста кварта До–Фа'});
  return svg;
}

// Outro: Bach, Prelude in C, BWV 846, bars 1–5, engraved from the same clip that sounds.
const PRELUDE_BARS = {1: [[60, 64], [67, 72, 76]], 2: [[60, 62], [69, 74, 77]], 3: [[59, 62], [67, 74, 77]], 4: [[60, 64], [67, 72, 76]], 5: [[60, 64], [69, 76, 81]]};
const BAR_CHORD = {1: 'До мажор, бас До', 2: 'ре мінор септакорд, бас До', 3: 'Соль септакорд, бас Сі', 4: 'До мажор, бас До', 5: 'ля мінор, бас До'};

function preludeEvents(bar) {
  const [lower, upper] = PRELUDE_BARS[bar];
  const up = [], low = [];
  for (const half of [0, 2]) {
    low.push({at: half, duration: 2, value: 2, notes: lower});
    [0, 1, 2, 0, 1, 2].forEach((k, i) => up.push({at: half + .5 + i * .25, duration: .25, value: .25, notes: [upper[k]]}));
  }
  return {up, low};
}

/** Maps an event index of a bach_m* clip (16 events per bar) to the engraved note. */
function clipToEngraved(i) {
  const bar = Math.floor(i / 16), j = i % 16, half = j >= 8 ? 1 : 0, k = j % 8;
  return k < 2 ? {bar, staff: 'low', index: half} : {bar, staff: 'up', index: half * 6 + (k - 2)};
}

function preludeSheet(ctx, {bars = [1, 2, 3, 4, 5], reductions = null, bassLine = false, quiet = false, focus = null} = {}) {
  const c = ctx.cues.filter(q => q.started).at(-1);
  const startBar = c && /^bach_m(\d)$/.test(c.name) ? Number(c.name.slice(6)) : 1;
  const lit = new Set();
  if (c && !quiet && c.name.startsWith('bach_m') && !c.name.includes('reduced') && !c.name.includes('root')) {
    c.active.forEach(i => { const m = clipToEngraved(i); lit.add(`${m.bar + startBar}:${m.staff}:${m.index}`); });
  }
  const rows = reductions ? [bars] : [bars.slice(0, 3), bars.slice(3)];
  let body = '';
  rows.forEach((row, ri) => {
    if (!row.length) return;
    const y = 112 + ri * 200;
    const width = reductions ? 560 : row.length === 3 ? 1000 : 700;
    const up = [], low = [];
    row.forEach((n, bi) => {
      const e = preludeEvents(n);
      up.push(...e.up.map(x => ({...x, at: x.at + bi * 4})));
      low.push(...e.low.map(x => ({...x, at: x.at + bi * 4})));
    });
    const dimBar = n => focus && !focus.includes(n);
    const both = [...up, ...low];
    const t = engrave({events: up, spacingEvents: both, meter: [4, 4], x: 100, y, width, space: 11, showMeter: ri === 0, finalBar: false, bars: row.length, stemDirection: 'down',
      cls: i => { const n = row[Math.floor(i / 12)]; return lit.has(`${n}:up:${i % 12}`) ? 'sounding' : dimBar(n) ? 'future' : ''; }});
    const b = engrave({events: low, spacingEvents: both, meter: [4, 4], clef: 'bass', x: 100, y: y + 92, width, space: 11, showMeter: ri === 0, finalBar: false, bars: row.length, stemDirection: 'down',
      cls: i => { const n = row[Math.floor(i / 2)]; return lit.has(`${n}:low:${i % 2}`) ? 'sounding' : bassLine ? 'tonic' : dimBar(n) ? 'future' : ''; }});
    body += t.svg + b.svg + `<path d="M96 ${y} V${y + 92 + 44}" stroke="#2b1d3d" stroke-width="2.5"/>`;
    row.forEach((n, bi) => {
      const bs = t.barStarts[bi], cx = bs.x + bs.w / 2;
      body += `<text x="${cx}" y="${y - 24}" text-anchor="middle" font-size="13" fill="#7d6a55">т. ${n}</text>`;
      if (bassLine || focus?.includes(n)) body += `<text x="${cx}" y="${y + 180}" text-anchor="middle" font-size="14" font-weight="800" fill="#5b2fa6">${BAR_CHORD[n]}</text>`;
    });
  });
  if (reductions) {
    const st = staff({x: 720, y: 130, width: 380, space: 16, clef: 'treble'});
    let ink = st.lines() + trebleClef(st, st.x + 6), over = '';
    reductions.forEach((r, i) => {
      const rc = r.cue !== undefined ? ctx.cues[r.cue] : null;
      if (rc && !rc.started) return;
      const sorted = [...r.notes].sort((a, b) => a - b), ps = spellChord(sorted), cx = st.x + 110 + i * 120;
      ink += blockChord(st, ps, cx, rc && rc.active.length ? 'sounding' : '');
      sorted.slice(1).forEach((m, j) => { const size = m - sorted[j]; over += intervalBracket(st, ps[j], ps[j + 1], cx + 26 + j * 6, SHORT[size] || '', {cls: size === 5 ? 'accent' : 'quiet'}); });
      over += `<text x="${cx}" y="${st.bottomY + 46}" text-anchor="middle" font-size="14" font-weight="800" fill="#5b2fa6">${r.label}</text>`;
    });
    body += `<text x="${st.x}" y="${st.y - 44}" font-size="15" font-weight="800" fill="#3a2352">тісна редукція (навчальна)</text><g class="ink">${ink}</g>${over}`;
  }
  return svgFrame(P, {w: 1200, h: 560, label: 'Прелюдія до мажор BWV 846, такти 1–5'},
    wall(P, {width: 1200, height: 560}) + `<g filter="url(#${P}-shadow)"><rect x="60" y="20" width="1080" height="500" rx="8" fill="url(#${P}-paper)"/></g>`
    + `<text x="100" y="62" class="title-text" font-size="24" fill="#3a2352">${REPERTOIRE.prelude.title}</text><text x="1100" y="62" text-anchor="end" font-size="15" fill="#6b5a7a">${REPERTOIRE.prelude.composer}</text>`
    + body + `<text x="100" y="508" font-size="13" fill="#7d6a55">Ліва рука спрощено: два нижні звуки половинними, без затриманого входу Мі й ліг. Звучить авторська фігурація.</text>`);
}

function outroScenes() {
  const all = C('bach_m1_5'), m1 = C('bach_m1'), m5 = C('bach_m5');
  return [
    {text: 'Прелюдія до мажор BWV 846 · Й. С. Бах', duration: 4, cues: [], draw: ctx => preludeSheet(ctx, {quiet: true})},
    {text: 'Послухай початок прелюдії.', detail: 'Такти 1–5: у кожному такті — один акорд, розкладений фігурацією.', duration: 14, cues: [cue(.2, all, 'bach_m1')], draw: ctx => preludeSheet(ctx)},
    {text: 'У першому такті — до мажор.', detail: 'Бас До, звуки До, Мі, Соль: основний вид.', duration: 9, cues: [cue(.5, m1, 'bach_m1'), cue(4, C('bach_m1_reduced'), 'reduced1')],
      draw: ctx => preludeSheet(ctx, {bars: [1], focus: [1], reductions: [{notes: [60, 64, 67], cue: 1, label: 'основний вид'}]})},
    {text: 'У п’ятому — ля мінор, але в басі До.', detail: 'До–Мі–Ля: кварта вгорі, тобто перше обернення. Порівняй з Ля в басі.', duration: 12, cues: [cue(.5, m5, 'bach_m5'), cue(4, C('bach_m5_reduced'), 'reduced5'), cue(7, C('bach_m5_root'), 'root5')],
      draw: ctx => preludeSheet(ctx, {bars: [5], focus: [5], reductions: [{notes: [60, 64, 69], cue: 1, label: 'бас До'}, {notes: [57, 60, 64], cue: 2, label: 'бас Ля'}]})},
    {text: 'Обернення допомагають акордам рухатися.', detail: 'Бас ступає До – До – Сі – До – До, майже на місці.', duration: 14, cues: [cue(.2, all, 'bach_m1')], draw: ctx => preludeSheet(ctx, {bassLine: true})},
    {text: 'У гармонії важливий не лише склад, а й бас.', duration: 6, cues: [], draw: ctx => preludeSheet(ctx, {bassLine: true, quiet: true})}
  ];
}

export const inversionsStories = {
  intro: () => buildStory('intro', 'chord-inversions', introScenes(), score),
  outro: () => buildStory('outro', 'chord-inversions', outroScenes(), score)
};
export const inversionsStoryScene = (p, time, opts) => p.draw(sceneContext(p, time, opts));
