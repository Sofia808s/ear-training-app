// Festivals: temporary musical events (06_EXPLORE_AND_PRODUCT §6).
//
// A festival is NEVER activated by the calendar alone: it needs dates approved by the
// author in APPROVED_DATES. Without approval it is visible only in an explicit dev preview.
// Phases: announce (5–7 days before) → active (7–14 days, the last 2–3 a gentle countdown)
// → ended (the pieces stay in Explore → Music, the reward stays in the profile).
// No penalties for missed days: every chapter that has opened stays open (catch-up).

export const APPROVED_DATES = Object.freeze({
  // Approved by the author on 2026-12-11: «Різдвяна мандрівка», 11 грудня — 7 січня.
  christmas: {start: '2026-12-11', end: '2027-01-07'}
});

const DAY = 86400000;
const dayIndex = iso => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);
// Festival days follow the Kyiv calendar (V5 QA), whatever the device time zone is.
// Older engines know the zone only as Europe/Kiev; without Intl time zones the device date is used.
const kyivFormat = (() => {
  for (const timeZone of ['Europe/Kyiv', 'Europe/Kiev']) {
    try { return new Intl.DateTimeFormat('en-CA', {timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}); } catch { /* unknown zone */ }
  }
  return null;
})();
const deviceIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const localIso = now => {
  const d = new Date(now);
  if (!kyivFormat) return deviceIso(d);
  const parts = Object.fromEntries(kyivFormat.formatToParts(d).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

/** Today on the Kyiv calendar as YYYY-MM-DD. */
export const kyivDay = (now = new Date()) => localIso(now);

export function validDates({start, end} = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(end || '')) return false;
  const length = dayIndex(end) - dayIndex(start) + 1;
  return length >= 7 && length <= 28;
}

/**
 * Phase of a festival on a given day.
 * {phase: 'hidden'|'announce'|'active'|'ended', daysToStart, dayNumber, daysLeft, countdown, openChapters}
 */
export function festivalPhase(festival, dates, now = new Date()) {
  if (!dates || !validDates(dates)) return {phase: 'hidden', reason: 'dates-not-approved'};
  const today = dayIndex(localIso(now)), start = dayIndex(dates.start), end = dayIndex(dates.end);
  const announceDays = festival.announceDays ?? 7;
  if (today < start - announceDays) return {phase: 'hidden', reason: 'too-early'};
  if (today < start) return {phase: 'announce', daysToStart: start - today, openChapters: 0};
  if (today > end) return {phase: 'ended', openChapters: festival.chapters.length};
  const dayNumber = today - start + 1, length = end - start + 1, daysLeft = end - today;
  // Chapters open evenly across the festival; once open they stay open.
  const openChapters = Math.min(festival.chapters.length, Math.ceil(dayNumber / length * festival.chapters.length));
  return {phase: 'active', dayNumber, length, daysLeft, countdown: daysLeft <= (festival.countdownDays ?? 3) - 1, openChapters};
}

/** At most one festival visible at a time: the first non-hidden in calendar order. */
export function currentFestival(festivals, approved = APPROVED_DATES, now = new Date(), preview = null) {
  if (preview) {
    const f = festivals.find(x => x.id === preview.id);
    if (f) return {festival: f, state: festivalPhase(f, preview.dates, preview.now || now), preview: true};
  }
  for (const f of festivals) {
    const state = festivalPhase(f, approved[f.id], now);
    if (state.phase !== 'hidden') return {festival: f, state, preview: false};
  }
  return null;
}

/** Progress from completed chapter missions (stored by festival id; never by course XP). */
export function festivalProgress(festival, record = {}) {
  const done = festival.chapters.filter(c => record.chapters?.[c.id]?.completed).length;
  return {done, total: festival.chapters.length, completed: done === festival.chapters.length, reward: done === festival.chapters.length ? festival.reward : null};
}
