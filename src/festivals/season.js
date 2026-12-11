// Season indicator for the festival card: where the real date is between the first and last evening.
const DAY = 86400000;
const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const dayCount = (a, b) => Math.round((b - a) / DAY);
const asDate = value => new Date(value + 'T00:00:00');
const label = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const daysWord = n => (n % 10 === 1 && n % 100 !== 11 ? 'день' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'дні' : 'днів');

/** Season indicator from the real date: where we are between the first and the last evening. */
export function seasonState(dates, now = new Date()) {
  const start = asDate(dates.start), end = asDate(dates.end);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const total = dayCount(start, end) + 1;
  if (today < start) return {kind: 'soon', days: dayCount(today, start), total, passed: 0, range: `${label(start)} — ${label(end)}`};
  if (today > end) return {kind: 'over', days: 0, total, passed: total, range: `${label(start)} — ${label(end)}`};
  return {kind: 'now', days: dayCount(today, end) + 1, total, passed: dayCount(start, today) + 1, range: `${label(start)} — ${label(end)}`};
}

