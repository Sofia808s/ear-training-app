// Daily music habit: «Мета дня: 5 хв музики», the streak and gentle reminders.
// Stored on this device only, separate from lesson progress and XP:
// localStorage `ear-training-daily`, version 1:
// {version: 1, days: {'YYYY-MM-DD': {seconds, wins, sources: {lesson, game, trainer, festival}}},
//  reminder: {on, time: '10:00'|'14:00'|'19:30', lastShown: 'YYYY-MM-DD' | null},
//  goalMinutes?: 5 | 10 | 15}   (FINAL V9, additive: the learner's daily goal; each day keeps the goal it was played with)
// Nothing here changes XP or lesson results; a missed day never takes anything away except the streak.

export const DAILY_KEY = 'ear-training-daily';
export const GOAL_SECONDS = 300;
export const GOAL_CHOICES = Object.freeze([5, 10, 15]);
const goalOf = data => (GOAL_CHOICES.includes(data?.goalMinutes) ? data.goalMinutes : 5) * 60;
/** Current daily goal in minutes (5 unless the learner chose 10 or 15). */
export const goalMinutes = (data = readDaily()) => goalOf(data) / 60;
/** Chooses the daily goal; today's bar is recounted at once, earlier days keep their own goal. */
export function setGoalMinutes(minutes, storage = globalThis.localStorage) {
  if (!GOAL_CHOICES.includes(minutes)) return readDaily(storage);
  const data = readDaily(storage), key = dayKey();
  data.goalMinutes = minutes;
  if (data.days[key]) data.days[key] = {...data.days[key], goal: minutes * 60};
  return write(data, storage);
}
export const REMINDER_TIMES = Object.freeze([
  {time: '10:00', label: 'Ранок'}, {time: '14:00', label: 'День'}, {time: '19:30', label: 'Вечір'}
]);
export const SOURCES = Object.freeze(['lesson', 'game', 'trainer', 'festival']);
const DAY = 86400000;

const empty = () => ({version: 1, days: {}, reminder: {on: false, time: '19:30', lastShown: null}});
export const dayKey = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const shiftDay = (key, by) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(new Date(y, m - 1, d).getTime() + by * DAY + 3600000)); };

export function readDaily(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage?.getItem(DAILY_KEY) || 'null');
    if (v?.version === 1 && v.days && typeof v.days === 'object') return {...empty(), ...v, reminder: {...empty().reminder, ...v.reminder}};
  } catch { /* broken or private mode */ }
  return empty();
}
function write(value, storage) {
  try { storage?.setItem(DAILY_KEY, JSON.stringify(value)); } catch { /* private mode */ }
  try { globalThis.dispatchEvent?.(new CustomEvent('ear-daily-changed')); } catch { /* no window */ }
  return value;
}

/** A clean start: the days played (and so the streak) are cleared; the goal and the reminder stay. */
export function resetDays(storage = globalThis.localStorage) {
  const data = readDaily(storage);
  return write({...data, days: {}, reminder: {...data.reminder, lastShown: null}}, storage);
}

/** Adds music time (and a win) for today. Keeps 60 days of history. */
export function recordActivity(source, {seconds = 0, minutes = 0, win = false} = {}, now = new Date(), storage = globalThis.localStorage) {
  if (!SOURCES.includes(source)) return readDaily(storage);
  const data = readDaily(storage), key = dayKey(now);
  const day = data.days[key] ?? {seconds: 0, wins: 0, sources: {}};
  const add = Math.max(0, Math.min(600, seconds + minutes * 60));
  day.seconds = Math.round(day.seconds + add);
  day.goal = goalOf(data);
  day.wins += win ? 1 : 0;
  day.sources = {...day.sources, [source]: Math.round((day.sources[source] ?? 0) + add)};
  data.days[key] = day;
  const keep = Object.keys(data.days).sort().slice(-60);
  data.days = Object.fromEntries(keep.map(k => [k, data.days[k]]));
  return write(data, storage);
}

/** Today's goal, the streak (days in a row with the goal reached) and a greeting for the time of day. */
export function dailyState(now = new Date(), data = readDaily()) {
  const key = dayKey(now), today = data.days[key] ?? {seconds: 0, wins: 0, sources: {}};
  const goal = goalOf(data);
  const met = k => (data.days[k]?.seconds ?? 0) >= (k === key ? goal : data.days[k]?.goal ?? GOAL_SECONDS);
  let streak = 0, k = met(key) ? key : shiftDay(key, -1);
  while (met(k) && streak < 400) { streak++; k = shiftDay(k, -1); }
  return {
    seconds: today.seconds, wins: today.wins, sources: today.sources,
    goal, goalMinutes: goal / 60, ratio: Math.min(1, today.seconds / goal), done: met(key),
    streak, greeting: greeting(now, goal / 60)
  };
}

export function greeting(now = new Date(), minutes = 5) {
  const h = now.getHours();
  if (h >= 5 && h < 12) return 'Доброго ранку!';
  if (h >= 12 && h < 18) return `Час на ${minutes} хвилин музики`;
  return 'Вечірній настрій для слуху';
}

export function setReminder(change, storage = globalThis.localStorage) {
  const data = readDaily(storage);
  data.reminder = {...data.reminder, ...change};
  return write(data, storage).reminder;
}

/** Is a reminder due now? (time passed today, goal not met, not shown yet today) */
export function reminderDue(now = new Date(), data = readDaily()) {
  const r = data.reminder;
  if (!r?.on) return false;
  const [h, m] = r.time.split(':').map(Number);
  const passed = now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
  return passed && r.lastShown !== dayKey(now) && !dailyState(now, data).done;
}
export const markReminderShown = (now = new Date(), storage) => setReminder({lastShown: dayKey(now)}, storage);
