// Sequential opening of lessons (owner, 11.12.2026). A new learner has only lesson 1.1 open;
// the next one opens when the previous one is completed. A lesson that already has progress
// (completed or an unfinished attempt) stays open, so nobody who skipped around loses access.
// «Відкриття» is never gated. For testing: ?unlock-all=1 opens everything (remembered on this
// device), ?unlock-all=0 restores the rule.
import {availableLessons, safeCheckpoint} from '../core/home-state.js';
import {loadProgress} from '../core/progress.js';
import {startLessonOf} from '../personal/start-target.js';

const KEY = 'ear-training-unlock-all';

export function unlockAll(search = globalThis.location?.search || '', storage = globalThis.localStorage) {
  const asked = new URLSearchParams(search).get('unlock-all');
  try {
    if (asked === '1') storage?.setItem(KEY, '1');
    else if (asked === '0') storage?.removeItem(KEY);
    return storage?.getItem(KEY) === '1';
  } catch { return asked === '1'; }
}

const record = (data, id) => (data?.lessons && typeof data.lessons[id] === 'object' && data.lessons[id]) || {};
const completedOf = value => Boolean(loadProgress({getItem: key => (value[key] ? JSON.stringify(value[key]) : null)})?.completed);

/** Set of lesson ids the learner can start now. */
export function openLessons(catalog, data, {all = unlockAll()} = {}) {
  const lessons = availableLessons(catalog.lessons, catalog.levels);
  if (all) return new Set(lessons.map(l => l.id));
  const open = new Set();
  let previousDone = true; // the first lesson is always open
  for (const lesson of lessons) {
    const value = record(data, lesson.id);
    const done = completedOf(value);
    if (previousDone || done || safeCheckpoint(lesson, value.checkpoint)) open.add(lesson.id);
    previousDone = done;
  }
  // The lesson the learner's own goal points at is open from the start (e.g. 1.2 for «Ритм»).
  const start = startLessonOf(data?.profile);
  if (start && lessons.some(l => l.id === start)) open.add(start);
  return open;
}

export function setUnlockAll(on, storage = globalThis.localStorage) {
  try { if (on) storage?.setItem(KEY, '1'); else storage?.removeItem(KEY); } catch { /* private mode */ }
}
