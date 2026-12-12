// Festival progress V10, kept in the existing festival record (store.js, version 1, additive):
//   journey.concerts: {<concertId>: {parts: {<index>: true}, done, at}}
//   journey.box:      {<YYYY-MM-DD>: {acts: {space, console, cadence}, spark: boolean, piece}}
//   journey.chime:    the peal composed in concert w1-c5 (array of {step, bell})
// Earlier records (journey.acts of V7–V9, rehearsals) stay untouched; XP is never touched.
import {kyivDay} from '../festivals/model.js';
import {WEEKS, CONCERTS, CONCERT_IDS} from './concerts.js';
export {CONCERTS};

const DAY = 86400000;
const dayIndex = iso => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);
export const FESTIVAL_START = '2026-12-11';
export const FESTIVAL_END = '2027-01-07';
/** The three acts of the daily box, in order (DailyBox.jsx ACTS uses the same ids). */
export const BOX_ACT_IDS = Object.freeze(['space', 'console', 'cadence']);

/** Is a festival week open today? ?dev=1 (preview) opens all. */
export function weekOpen(week, now = new Date(), {preview = false} = {}) {
  return preview || dayIndex(kyivDay(now)) >= dayIndex(week.opens);
}
export const concertDone = (journey, id) => Boolean(journey?.concerts?.[id]?.done);
export function partsDone(journey, id) {
  const parts = journey?.concerts?.[id]?.parts ?? {};
  return Object.keys(parts).filter(k => parts[k]).map(Number);
}

/** Records one finished part; a concert is done when all four parts are. Returns the new journey. */
export function finishPart(journey, concertId, index, now = new Date()) {
  const concert = CONCERTS.find(c => c.id === concertId);
  const before = journey.concerts?.[concertId] ?? {parts: {}, done: false, at: null};
  const parts = {...before.parts, [index]: true};
  const done = concert.parts.every((_, i) => parts[i]);
  const record = {...before, parts, done: before.done || done, at: before.done ? before.at : done ? now.toISOString() : null};
  const next = {...journey, concerts: {...(journey.concerts ?? {}), [concertId]: record}};
  if (allDone(next) && !next.trophyV10At) next.trophyV10At = now.toISOString();
  // The medallion in the profile reads trophyAt: the V10 festival earns the same golden star.
  if (allDone(next) && !next.trophyAt) next.trophyAt = now.toISOString();
  return next;
}

export function weekProgress(journey, weekId) {
  const ids = CONCERTS.filter(c => c.week === weekId).map(c => c.id);
  const done = ids.filter(id => concertDone(journey, id)).length;
  return {done, total: ids.length, complete: done === ids.length};
}
export function festivalProgress(journey) {
  const done = CONCERT_IDS.filter(id => concertDone(journey, id)).length;
  return {done, total: CONCERT_IDS.length, rays: Math.floor(done * 8 / CONCERT_IDS.length), complete: done === CONCERT_IDS.length};
}
export const allDone = journey => festivalProgress(journey).complete;

// ───────── the daily box ─────────

/** Festival day number (0 = 11 December) on the Kyiv calendar. */
export const festivalDay = (now = new Date()) => dayIndex(kyivDay(now)) - dayIndex(FESTIVAL_START);
export const boxOpen = (now = new Date()) => { const d = kyivDay(now); return d >= FESTIVAL_START && d <= FESTIVAL_END; };

/** The week of the daily constellation: 7 days from the festival start (week 4 holds the last days). */
export const sparkWeek = (now = new Date()) => Math.max(0, Math.floor(festivalDay(now) / 7));
export function sparksOfWeek(journey, now = new Date()) {
  const w = sparkWeek(now);
  const days = Array.from({length: 7}, (_, i) => {
    const date = new Date(Date.parse(FESTIVAL_START + 'T12:00:00Z') + (w * 7 + i) * DAY).toISOString().slice(0, 10);
    return {date, lit: Boolean(journey?.box?.[date]?.spark)};
  });
  return {week: w, days, lit: days.filter(d => d.lit).length};
}
export function finishBoxAct(journey, act, {now = new Date(), piece = null} = {}) {
  const date = kyivDay(now);
  const before = journey.box?.[date] ?? {acts: {}, spark: false, piece};
  const acts = {...before.acts, [act]: true};
  const spark = before.spark || ['space', 'console', 'cadence'].every(a => acts[a]);
  return {...journey, box: {...(journey.box ?? {}), [date]: {...before, acts, spark, piece: before.piece ?? piece}}};
}
export const boxToday = (journey, now = new Date()) => journey?.box?.[kyivDay(now)] ?? {acts: {}, spark: false};

/** Days to the festival end on the Kyiv calendar (negative before the start is not used). */
export function festivalClock(now = new Date()) {
  const today = dayIndex(kyivDay(now));
  return {before: today < dayIndex(FESTIVAL_START), after: today > dayIndex(FESTIVAL_END), daysLeft: Math.max(0, dayIndex(FESTIVAL_END) - today),
    daysToStart: Math.max(0, dayIndex(FESTIVAL_START) - today)};
}

/** The two roles of the festival: the guest plays slower with the first key lit. */
export const ROLES = Object.freeze({
  guest: {id: 'guest', tempo: 0.82, hintFirst: true,
    title: {uk: 'Гість свята', en: 'Festival guest'},
    text: {uk: 'Спокійніший темп, коротші фрази, перша клавіша підсвічена.', en: 'A calmer tempo, shorter phrases, the first key lit.'}},
  soloist: {id: 'soloist', tempo: 1, hintFirst: false,
    title: {uk: 'Соліст', en: 'Soloist'},
    text: {uk: 'Оригінальний темп, довші фрази, усе на слух.', en: 'The original tempo, longer phrases, everything by ear.'}}
});

export {WEEKS};
