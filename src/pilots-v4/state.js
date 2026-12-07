/**
 * Saved state of a V4 pilot attempt (checkpoint version 7).
 *
 * Everything needed to resume exactly is stored: seed and plan (the concrete
 * material of this attempt), phase and step, per-step working state
 * (`local`), records and story positions. Attempts of the older pilot
 * runtime (versions 5 and 6) are never converted: they stay saved and can be
 * continued in the old runtime or replaced by an explicit restart.
 */
export const VERSION = 7;
export const PHASES = ['intro', 'lab', 'guided', 'independent', 'mission', 'outro', 'summary'];
export const STAGE_NAMES = ['Навчальна історія', 'Лабораторія', 'Разом досліджуємо', 'Самостійна практика', 'Музична місія', 'Музика зблизька', 'Твій результат'];

export function newSeed(previous = null) {
  let seed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  if (seed === previous) seed = (seed + 1) >>> 0;
  return seed;
}

export function freshState(scenario, {previousSeed = null, skipIntro = false} = {}) {
  let seed = newSeed(previousSeed);
  // A new attempt must differ from the previous one in its material.
  if (previousSeed !== null) {
    const before = JSON.stringify(scenario.plan(previousSeed));
    for (let i = 0; i < 50 && JSON.stringify(scenario.plan(seed)) === before; i++) seed = (seed + 1) >>> 0;
  }
  return {
    version: VERSION,
    lessonId: scenario.id,
    seed,
    plan: scenario.plan(seed),
    phase: skipIntro ? 'lab' : 'intro',
    index: 0,
    records: {lab: [], guided: [], independent: [], mission: []},
    local: {},
    heard: [],
    story: {intro: {position: 0, heard: [], done: skipIntro, timing: 2}, outro: {position: 0, heard: [], done: false, timing: 2}},
    hints: 0,
    replays: 0,
    transition: true
  };
}

const isRecord = r => r === null || r === undefined || (typeof r === 'object' && (r.first === undefined || (typeof r.first.correct === 'boolean' && typeof r.first.assisted === 'boolean')));

export function validState(s, scenario) {
  try {
    if (!s || s.version !== VERSION || s.lessonId !== scenario.id || !Number.isInteger(s.seed)) return false;
    if (!PHASES.includes(s.phase) || !Number.isInteger(s.index) || s.index < 0) return false;
    if (JSON.stringify(s.plan) !== JSON.stringify(scenario.plan(s.seed))) return false;
    const count = scenario.steps(s.phase, s.plan)?.length ?? 1;
    if (['lab', 'guided', 'independent', 'mission'].includes(s.phase) && s.index >= count) return false;
    if (!['lab', 'guided', 'independent', 'mission'].every(k => Array.isArray(s.records?.[k]) && s.records[k].every(isRecord))) return false;
    if (!s.local || typeof s.local !== 'object' || !Array.isArray(s.heard)) return false;
    if (!['intro', 'outro'].every(k => s.story?.[k] && Number.isFinite(s.story[k].position) && typeof s.story[k].done === 'boolean')) return false;
    return true;
  } catch {
    return false;
  }
}

/** The first graded answer never changes; later answers only update the visible state. */
export function submitFirst(record, {correct, assisted = false, details = {}}) {
  const first = record?.first ?? {correct: correct && !assisted, assisted, ...details};
  return {...record, first, correct, resolved: true, ...details};
}
