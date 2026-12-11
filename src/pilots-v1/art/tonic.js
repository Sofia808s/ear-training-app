// «Тоніка»: a music stand with a grand staff. No orbits, no balls.
// The tonal context (I–V⁷–I) sits in the bass staff, the phrase in the treble; a lavender
// band marks the tonic pitch, degrees appear only after listening. Metric clips are engraved
// with real bars; practice phrases whose timing is not metric are written without stems
// (pitch content only), as in a theory book.
import {wall} from '../../lesson-art/materials.js';
import {musicStand} from '../../lesson-art/instruments.js';
import {engrave, spell, keyAlterations} from '../../lesson-art/engraver.js';
import {staff, trebleClef, bassClef, note, chord, barline, accidental, ukName, pitch} from '../../lesson-art/notation.js';
import {REPERTOIRE, toScore} from '../../lesson-art/repertoire.js';
import {clip, score} from '../material.js';
import {svgFrame, activeAt, buildStory, sceneContext} from './common.js';

const P = 'ln';
const FIFTHS = {0: 0, 2: 2, 5: -1, 7: 1};          // pitch class of the tonic → key signature
const KEY_NAME = {0: 'До мажор', 2: 'Ре мажор', 5: 'Фа мажор', 7: 'Соль мажор'};
const DEGREE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SIG = {treble: {1: ['F5', 'C5'], [-1]: ['B4']}, bass: {1: ['F3', 'C3'], [-1]: ['B2']}};

const fifthsOf = root => FIFTHS[((root % 12) + 12) % 12] ?? 0;
const degree = (p, tonic) => (DEGREE_LETTERS.indexOf(p.letter) - DEGREE_LETTERS.indexOf(tonic.letter) + 7) % 7 + 1;

function keySig(st, x, fifths, clef) {
  const n = Math.abs(fifths), list = (fifths > 0 ? ['F', 'C'] : ['B']).slice(0, n);
  const names = fifths > 0 ? (clef === 'treble' ? ['F5', 'C5'] : ['F3', 'C3']) : (clef === 'treble' ? ['B4'] : ['B2']);
  return names.slice(0, list.length).map((nm, i) => accidental(fifths > 0 ? 1 : -1, x + i * st.space * .95, st.yOf(pitch(nm)), st.space)).join('');
}

/**
 * Practice art: context chords + phrase (+ ending candidates) in one grand-staff system.
 * Candidates are drawn side by side in the ending column; the tonic one carries the band.
 */
export function tonicArt({events = [], time = Infinity, sounding = false, task = null, showAll = false}) {
  const root = task?.root ?? 60;
  const fifths = fifthsOf(root), tonic = spell(root, fifths);
  const melody = (task?.notes || events.filter(e => e.notes.length === 1 && !events.some(o => o !== e && Math.abs(o.at - e.at) < .01)).map(e => e.notes[0]));
  const phrase = task?.ending ? melody.slice(0, 5) : melody.slice(0, 5);
  const lastMelody = sc => sc?.events?.filter(e => e.notes.length === 1 && e.notes[0] >= 57).at(-1)?.notes[0];
  const options = task?.options || task?.fill || (task?.candidates ? task.candidates.map(lastMelody).filter(n => n !== undefined) : null);
  const keyAlt = keyAlterations(fifths);
  const needsAcc = p => (p.accidental || 0) !== (keyAlt[p.letter] || 0);
  const answer = task?.answer !== undefined ? Number(task.answer) : -1;
  const W = 1200, H = 400;
  const tr = staff({x: 90, y: 92, width: 1030, space: 17, clef: 'treble'});
  const bs = staff({x: 90, y: 232, width: 1030, space: 17, clef: 'bass'});
  const sigW = Math.abs(fifths) * 17;
  const shift = root - 60;
  const chords = [[48, 52, 55], [43, 47, 50, 53], [48, 52, 55]].map(c => c.map(n => spell(n + shift, fifths)));
  const active = activeAt(events, time, sounding);
  const soundingNotes = active.flatMap(i => events[i].notes);
  const on = midi => soundingNotes.includes(midi);
  const ctxX = [90 + 110 + sigW, 90 + 190 + sigW, 90 + 270 + sigW];
  let ink = tr.lines() + bs.lines() + trebleClef(tr, tr.x + 6) + bassClef(bs, bs.x + 8)
    + keySig(tr, tr.x + 62, fifths, 'treble') + keySig(bs, bs.x + 62, fifths, 'bass')
    + `<path d="M${tr.x - 4} ${tr.y} V${bs.bottomY}" stroke="#2b1d3d" stroke-width="3"/>`;
  chords.forEach((ps, i) => { ink += chord(bs, ps.slice().sort((a, b) => a.step - b.step), ctxX[i], {kind: 'whole', cls: ps.some(p => on(p.midi)) ? 'sounding' : ''}); });
  const split = ctxX[2] + 56;
  ink += barline(tr, split, {to: bs.bottomY}) + barline(tr, split + 5, {to: bs.bottomY});
  const startX = split + 60, colW = 124, nOpt = options ? options.length : 0;
  const step = Math.min(84, (tr.x + tr.width - startX - nOpt * colW - 30) / Math.max(1, phrase.length));
  const melodyP = phrase.map(n => spell(n, fifths));
  melodyP.forEach((p, i) => { ink += note(tr, p, startX + i * step, {kind: 'quarter', stem: 'none', showAccidental: needsAcc(p), cls: on(p.midi) ? 'sounding' : ''}); });
  const endX = startX + phrase.length * step + (nOpt ? 50 : 40);
  let over = '';
  // Tonic band at the tonic pitch(es) of the treble staff.
  const bandPitches = [root, root + 12].filter(n => n >= 57 && n <= 84).map(n => spell(n, fifths));
  const bands = bandPitches.map(p => `<rect x="${split + 20}" y="${tr.yOf(p) - 9}" width="${tr.x + tr.width - split - 26}" height="18" rx="9" fill="#b08af7" opacity=".16"/>`).join('');
  if (options) {
    options.forEach((n, i) => {
      const p = spell(n, fifths), x = endX + i * colW, isTonic = n % 12 === root % 12;
      ink += note(tr, p, x, {kind: 'quarter', stem: 'none', showAccidental: needsAcc(p), cls: on(n) ? 'sounding' : isTonic ? 'tonic' : 'ghost'});
      over += `<text x="${x}" y="${tr.y - 52}" text-anchor="middle" font-size="14" font-weight="800" fill="${isTonic ? '#5b2fa6' : '#8a7a9c'}">${task?.choiceLabels?.[i] || String.fromCharCode(65 + i)}</text>`
        + `<text x="${x}" y="${bs.y - 26}" text-anchor="middle" font-size="16" font-weight="800" fill="${isTonic ? '#5b2fa6' : '#8a7a9c'}">${ukName(p, {octave: false})}${isTonic ? ' · тоніка' : ''}</text>`;
    });
    over += `<rect x="${endX - colW / 2 + 6}" y="${tr.y - 72}" width="${options.length * colW - 12}" height="${tr.space * 4 + 92}" rx="12" fill="none" stroke="#8950db" stroke-dasharray="7 6" opacity=".7"/>`;
  }
  // Degrees under the phrase, and the last-note label.
  melodyP.forEach((p, i) => { over += `<text x="${startX + i * step}" y="${bs.y - 26}" text-anchor="middle" font-size="16" font-weight="800" fill="#6b5a7a">${degree(p, tonic)}</text>`; });
  over += `<text x="${startX}" y="${bs.bottomY + 40}" font-size="15" fill="#6b5a7a">цифри — ступені ладу; ${KEY_NAME[root % 12] || ''}</text>`;
  over += ['I', 'V⁷', 'I'].map((t, i) => `<text x="${ctxX[i]}" y="${bs.bottomY + 40}" text-anchor="middle" font-size="18" font-weight="800" fill="#4a2f72">${t}</text>`).join('');
  return svgFrame(P, {w: W, h: H, label: 'Тональний контекст і фраза на нотному стані'},
    wall(P, {width: W, height: H}) + musicStand(P, {x: 40, y: 16, w: 1120, h: 350}) + bands + `<g class="ink">${ink}</g>` + over);
}

// ---------------- metric system for the lab and the intro ----------------

const BEAT = 60 / 80;
function metricSystem({cueEvents, offset, local, active, fifths = 0, title = '', open = false, showDegrees = true, tonicName = 'До', h = 620, top = 40}) {
  const toQ = e => ({at: (e.at - offset) / BEAT, duration: e.duration / BEAT, value: e.duration / BEAT > 1.5 ? 2 : 1, notes: e.notes});
  // Context chords arrive as simultaneous single-note events; the melody is one note at a time.
  const inChord = e => e.notes.length > 1 || cueEvents.some(o => o !== e && Math.abs(o.at - e.at) < .01);
  const bass = cueEvents.filter(inChord).map(toQ);
  const melody = cueEvents.filter(e => !inChord(e)).map(toQ);
  const merged = [];
  bass.forEach(e => { const last = merged.at(-1); if (last && Math.abs(last.at - e.at) < .01) last.notes.push(...e.notes); else merged.push({...e, notes: [...e.notes]}); });
  const idx = cueEvents.map((e, i) => i);
  const activeNotes = active.flatMap(i => cueEvents[i]?.notes || []);
  const heard = q => local === null || local >= q.at * BEAT - .01;
  const both = [...melody, ...merged];
  const t = engrave({events: melody, spacingEvents: both, meter: [4, 4], fifths, x: 120, y: top + 120, width: 960, space: 18, bars: 4, finalBar: !open, endAt: open ? 12 : null, cls: i => activeNotes.includes(melody[i].notes[0]) && local >= melody[i].at * BEAT ? 'sounding' : heard(melody[i]) ? (melody[i].notes[0] % 12 === (fifths ? 7 : 0) && i === melody.length - 1 ? 'tonic' : '') : 'future',
    labels: i => showDegrees && heard(melody[i]) ? String(degree(spell(melody[i].notes[0], fifths), spell(fifths ? 67 : 60, fifths))) : ''});
  const b = engrave({events: merged.map(e => ({...e, value: 2})), spacingEvents: both, meter: [4, 4], fifths, clef: 'bass', x: 120, y: top + 280, width: 960, space: 18, bars: 4, finalBar: !open, stemDirection: 'down',
    cls: i => merged[i].notes.some(n => activeNotes.includes(n)) && local >= merged[i].at * BEAT ? 'sounding' : heard(merged[i]) ? '' : 'future'});
  const tonicT = spell(fifths ? 67 : 60, fifths), tonicB = spell(fifths ? 43 : 48, fifths);
  const band = (st, p) => `<rect x="${st.x + 130}" y="${st.yOf(p) - 10}" width="${st.width - 136}" height="20" rx="10" fill="#b08af7" opacity=".18"/>`;
  const romans = ['I', 'V⁷', 'I'].map((r, i) => merged[i] ? `<text x="${b.positions[i].x}" y="${b.staff.bottomY + 64}" text-anchor="middle" font-size="20" font-weight="800" fill="#4a2f72">${r}</text>` : '').join('');
  const slot = open ? `<rect x="${t.barStarts[3].x + 12}" y="${t.staff.y - 30}" width="${t.barStarts[3].w - 30}" height="${t.staff.space * 4 + 60}" rx="12" fill="none" stroke="#8950db" stroke-width="2" stroke-dasharray="8 7"/><text x="${t.barStarts[3].x + t.barStarts[3].w / 2 - 8}" y="${t.staff.y + 48}" text-anchor="middle" font-size="40" font-weight="800" fill="#8950db">?</text>` : '';
  const brace = `<path d="M116 ${top + 120} V${top + 280 + 72}" stroke="#2b1d3d" stroke-width="3"/>`;
  return musicStand(P, {x: 60, y: top, w: 1080, h: h - top - 80})
    + band(t.staff, tonicT) + band(b.staff, tonicB)
    + `<text x="${t.staff.x + 140}" y="${t.staff.bottomY + 46}" font-size="16" font-weight="800" fill="#5b2fa6">смуга тоніки · ${tonicName}</text>`
    + `<text x="110" y="${top + 50}" class="title-text" font-size="26" fill="#3a2352">${title}</text>`
    + t.svg + b.svg + brace + romans + slot;
}

// ---------------- stories ----------------

const cue = (at, sc, name) => ({at, score: sc, name});
const frame = (inner, label) => svgFrame(P, {w: 1200, h: 620, label}, wall(P, {width: 1200, height: 620}) + inner);

function contextScene(clipName, opts) {
  return ctx => {
    const c = ctx.cues.filter(q => q.started).at(-1) || ctx.cues[0];
    return frame(metricSystem({cueEvents: c.events, offset: c.offset, local: c.local, active: c.active, ...opts}), 'Тональний контекст і фраза');
  };
}

function introScenes() {
  const complete = clip('tonic', 'context_complete'), open = clip('tonic', 'context_open'), transposed = clip('tonic', 'context_transposed');
  const melodyOnly = sc => score(sc.events.filter(e => e.notes[0] >= 57).map(e => ({...e, at: e.at - 7 * BEAT})));
  return [
    {text: 'Послухай завершену фразу.', duration: 11, cues: [cue(.2, complete, 'complete')], draw: contextScene('complete', {title: 'До мажор · фраза із завершенням'})},
    {text: 'А тепер — без останнього звуку.', duration: 10, cues: [cue(.2, open, 'open')], draw: contextScene('open', {title: 'Та сама фраза без завершення', open: true})},
    {text: 'Чого очікує музика?', detail: 'Фраза зупинилася на Ре — другому ступені.', duration: 7, cues: [cue(1, clip('tonic', 'open'), 'open-melody')],
      draw: ctx => { const c = ctx.cues[0]; const ev = c.events.map(e => ({...e, at: e.at + 7 * BEAT})); return frame(metricSystem({cueEvents: ev, offset: c.offset, local: c.local + 7 * BEAT, active: c.active, title: 'Остання нота — Ре', open: true}), 'Відкрита фраза'); }},
    {text: 'Ось музичний дім.', detail: 'Повернення на До звучить завершено.', duration: 10, cues: [cue(1, clip('tonic', 'complete'), 'complete-melody')],
      draw: ctx => { const c = ctx.cues[0]; const ev = c.events.map(e => ({...e, at: e.at + 7 * BEAT})); return frame(metricSystem({cueEvents: ev, offset: c.offset, local: c.local + 7 * BEAT, active: c.active, title: 'Повернення на До'}), 'Повернення до тоніки'); }},
    {text: 'Тоніка — стійкий центр ладу.', detail: 'Тоніка — не просто остання нота, а звук, до якого тяжіє лад.', duration: 11, cues: [cue(.2, complete, 'complete')], draw: contextScene('complete', {title: 'I — V⁷ — I і фраза, що повертається на I ступінь'})},
    {text: 'Музичний дім може змінюватися.', detail: 'Соль мажор: усе на чисту квінту вище, ступені ті самі.', duration: 11, cues: [cue(.2, transposed, 'transposed')], draw: contextScene('transposed', {title: 'Соль мажор · та сама фраза', fifths: 1, tonicName: 'Соль'})},
    {text: 'Спробуй знайти повернення.', duration: 5, cues: [], draw: ctx => frame(metricSystem({cueEvents: open.events, offset: 0, local: null, active: [], title: 'Де дім цієї фрази?', open: true, showDegrees: false}), 'Відкрита фраза')}
  ];
}

function outroScenes() {
  const ex = REPERTOIRE.twinkle;
  const full = toScore(ex.staves, ex.bpm);
  const firstHalf = toScore({treble: ex.staves.treble.slice(0, 7)}, ex.bpm);
  const secondHalf = toScore({treble: ex.staves.treble.slice(7).map(e => ({...e, at: e.at - 8}))}, ex.bpm);
  const sheet = (ctx, {mark = 'none'} = {}) => {
    const c = ctx.cues.filter(q => q.started).at(-1);
    const act = c ? c.active : [];
    const lineFor = (from, to, y, offsetIdx) => {
      const events = ex.staves.treble.slice(from, to).map(e => ({...e, at: e.at - ex.staves.treble[from].at}));
      const which = c?.name;
      const isActive = i => (which === 'full' && act.includes(i + offsetIdx)) || (which === 'first' && from === 0 && act.includes(i)) || (which === 'second' && from === 7 && act.includes(i));
      const last = events.length - 1;
      return engrave({events, meter: ex.meter, x: 120, y, width: 960, space: 17, showMeter: from === 0, finalBar: from === 7,
        cls: i => isActive(i) ? 'sounding' : i === last && mark !== 'none' ? (from === 7 ? 'tonic' : 'mark') : '',
        labels: i => i === last && mark !== 'none' ? (from === 7 ? 'До · тоніка' : 'Соль') : ''});
    };
    const a = lineFor(0, 7, 130, 0), b = lineFor(7, 14, 300, 7);
    const band = st => `<rect x="${st.x + 90}" y="${st.yOf(pitch('C4')) - 10}" width="${st.width - 96}" height="20" rx="10" fill="#b08af7" opacity=".16"/>`;
    const notes = mark !== 'none'
      ? `<text x="1080" y="${a.staff.y - 26}" text-anchor="end" font-size="17" font-weight="800" fill="#8a7a9c">фраза зупиняється на Соль</text><text x="1080" y="${b.staff.y - 26}" text-anchor="end" font-size="17" font-weight="800" fill="#5b2fa6">фраза повертається на До</text>` : '';
    return frame(musicStand(P, {x: 60, y: 30, w: 1080, h: 500})
      + `<text x="110" y="84" class="title-text" font-size="26" fill="#3a2352">${ex.title}</text><text x="1090" y="84" text-anchor="end" font-size="16" fill="#6b5a7a">${ex.composer}</text>`
      + band(a.staff) + band(b.staff) + a.svg + b.svg + notes
      + `<text x="110" y="500" font-size="14" fill="#7d6a55">${ex.status}</text>`, 'Тема K. 265 у двох фразах');
  };
  return [
    {text: 'Ah, vous dirai-je, maman · тема варіацій Моцарта', duration: 4, cues: [], draw: ctx => sheet(ctx)},
    {text: 'Послухай мелодію.', duration: 12, cues: [cue(.3, full.score, 'full')], draw: ctx => sheet(ctx)},
    {text: 'Перша фраза зупиняється на Соль.', detail: 'Не кожна фраза закінчується тонікою.', duration: 9, cues: [cue(1, firstHalf.score, 'first')], draw: ctx => sheet(ctx, {mark: 'first'})},
    {text: 'Друга повертається до До.', detail: 'До — тоніка до мажору.', duration: 10, cues: [cue(1, secondHalf.score, 'second')], draw: ctx => sheet(ctx, {mark: 'both'})},
    {text: 'Почуй повернення ще раз.', duration: 13, cues: [cue(.5, full.score, 'full')], draw: ctx => sheet(ctx, {mark: 'both'})},
    {text: 'Тоніка допомагає відчути музичний центр.', duration: 6, cues: [], draw: ctx => sheet(ctx, {mark: 'both'})}
  ];
}

export const tonicStories = {
  intro: () => buildStory('intro', 'tonic', introScenes(), score),
  outro: () => buildStory('outro', 'tonic', outroScenes(), score)
};
export const tonicStoryScene = (p, time, opts) => p.draw(sceneContext(p, time, opts));

/** Lab: the same metric system as the intro, driven by the lab's own clips. */
export function tonicLabArt({events = [], time = Infinity, sounding = false, task = null}) {
  const transposed = events.some(e => e.notes.includes(71));
  const open = !events.some((e, i) => i === events.length - 1 && e.duration > 1);
  const local = Number.isFinite(time) ? time : null;
  return svgFrame(P, {w: 1200, h: 520, label: 'Тональний контекст і фраза'}, wall(P, {width: 1200, height: 520})
    + metricSystem({cueEvents: events, offset: 0, local, active: activeAt(events, time, sounding), fifths: transposed ? 1 : 0, tonicName: transposed ? 'Соль' : 'До', open, h: 520, top: 0, title: ''}));
}
