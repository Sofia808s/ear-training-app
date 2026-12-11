// Sequential opening of lessons (owner, 11.12.2026). A new learner has only lesson 1.1 open;
// the next one opens when the previous one is completed. A lesson that already has progress
// (completed or an unfinished attempt) stays open, so nobody who skipped around loses access.
// «Відкриття» is never gated. The author's ?dev=1 opens everything for the session (core/dev-mode.js).
import {availableLessons, safeCheckpoint} from '../core/home-state.js';
import {loadProgress} from '../core/progress.js';
import {startLessonOf} from '../personal/start-target.js';

import {devMode} from '../core/dev-mode.js';

/** Every lesson open: only in the author's demonstration mode (?dev=1). */
export const unlockAll = (search, session, storage) => devMode(search, session, storage);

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
  // The lesson the first-run check recommended is open too (FINAL V9: the express check for experienced learners).
  const placed = data?.profile?.onboarding?.status === 'completed' ? data?.profile?.placement?.lessonId : null;
  if (placed && lessons.some(l => l.id === placed)) open.add(placed);
  return open;
}
