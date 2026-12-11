// Saved festival progress, separate from lessons and XP.
// localStorage key `ear-training-festivals`, version 1:
// {version: 1, festivals: {<festivalId>: {chapters: {<chapterId>: Chapter}, gift: number[] | null}}}
// Chapter: {seed, index, answers: [{id, correct}], completed, correct, total, completedAt}
// An unfinished chapter resumes with the same seed and answers; «Ще раз» starts a new seed.

import {newSeed} from '../explore/random.js';

export const FESTIVAL_KEY = 'ear-training-festivals';
/** Preview runs (?festival-preview=…) keep their own progress and never touch the real record. */
export const FESTIVAL_PREVIEW_KEY = FESTIVAL_KEY + '-preview';
const empty = () => ({version: 1, festivals: {}});

export function validFestivalData(value) {
  return Boolean(value && value.version === 1 && value.festivals && typeof value.festivals === 'object');
}

export function createFestivalStore(storage = globalThis.localStorage, key = FESTIVAL_KEY) {
  const read = () => {
    try {
      const value = JSON.parse(storage?.getItem(key) || 'null');
      return validFestivalData(value) ? value : empty();
    } catch { return empty(); }
  };
  const write = value => { try { storage?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const update = (festivalId, change) => {
    const data = read();
    const record = data.festivals[festivalId] || {chapters: {}, gift: null};
    data.festivals[festivalId] = change(record) || record;
    write(data);
    return data.festivals[festivalId];
  };
  return {
    record: festivalId => read().festivals[festivalId] || {chapters: {}, gift: null},
    /** Current attempt of a chapter; creates one (new seed) if there is none or it was finished and `fresh` is asked. */
    attempt(festivalId, chapterId, {fresh = false} = {}) {
      let out;
      update(festivalId, record => {
        const old = record.chapters[chapterId];
        if (!old || fresh || !Number.isInteger(old.seed)) {
          record.chapters[chapterId] = {seed: newSeed(), index: 0, answers: [], completed: Boolean(old?.completed), correct: old?.correct ?? 0, total: old?.total ?? 0, completedAt: old?.completedAt ?? null, finished: false};
        }
        out = record.chapters[chapterId];
        return record;
      });
      return out;
    },
    answer(festivalId, chapterId, answer) {
      return update(festivalId, record => {
        const c = record.chapters[chapterId];
        if (c && c.answers.length === c.index) c.answers.push(answer);
        return record;
      }).chapters[chapterId];
    },
    next(festivalId, chapterId, total) {
      return update(festivalId, record => {
        const c = record.chapters[chapterId];
        if (!c || c.answers.length <= c.index) return record;
        c.index += 1;
        if (c.index >= total) {
          c.finished = true;
          c.completed = true;
          c.correct = c.answers.filter(a => a.correct).length;
          c.total = total;
          c.completedAt = new Date().toISOString();
        }
        return record;
      }).chapters[chapterId];
    },
    /** «Різдвяна мандрівка Україною» (journey.js): {role, acts: {<scene.act>: {done, at, tries}}, solo, trophyAt}.
     *  Added to the same version-1 record, so the earlier evenings and the gift stay as they were. */
    journey: festivalId => read().festivals[festivalId]?.journey ?? {role: null, acts: {}, solo: null, trophyAt: null},
    updateJourney(festivalId, change) {
      return update(festivalId, record => {
        const j = record.journey ?? {role: null, acts: {}, solo: null, trophyAt: null};
        record.journey = change({...j, acts: {...j.acts}}) || j;
        return record;
      }).journey;
    },
    /** Unfinished gift: kept between visits, never counted as done. */
    saveGiftDraft(festivalId, notes) {
      return update(festivalId, record => { record.giftDraft = [...notes]; return record; });
    },
    saveGift(festivalId, chapterId, notes) {
      return update(festivalId, record => {
        record.gift = [...notes];
        record.giftDraft = [...notes];
        record.chapters[chapterId] = {...(record.chapters[chapterId] || {}), completed: true, finished: true, completedAt: new Date().toISOString()};
        return record;
      });
    }
  };
}
