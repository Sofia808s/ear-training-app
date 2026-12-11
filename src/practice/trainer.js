// Explore → Trainer: presets, the recommendation from real answers, and what a finished
// session says about itself. Pure functions; the screen is src/components/TrainerSpace.jsx,
// the session itself runs in the shared course controllers (src/components/Practice.jsx).
//
// Rules (V5 app/03 §2, PACKAGE 06 §7): a recommendation only from independent answers;
// fewer than 3 answers in a skill → no personal diagnosis; one error is never a diagnosis.
// Trainer statistics stay apart from lesson results and never complete a lesson.

import {PRACTICE_CATEGORIES} from './settings.js';
import {categorySkill} from '../personal/taxonomy.js';

/** Minimum independent answers in a skill before it can be recommended at all. */
export const MIN_ANSWERS = 3;
/** Below this share of first-time-correct answers a skill is worth training. */
export const WEAK_BELOW = .8;
/** Task counts offered for a session; 10 is the quick start. */
export const COUNTS = Object.freeze([5, 10, 20]);
export const QUICK_COUNT = 10;
export const DIFFICULTIES = Object.freeze(['beginner', 'intermediate', 'advanced']);

/** The skills the trainer offers, each a category the practice generators really support. */
export const PRESETS = Object.freeze(['pitch', 'intervals', 'scales', 'chords', 'rhythm', 'memory']
  .map(id => ({id, ...PRACTICE_CATEGORIES.find(c => c.id === id)})));

/** Practice intent for a quick session: `quick`, `quick-<category>` or `quick-<category>-<difficulty>`. */
export function quickIntent(category = null, difficulty = null) {
  if (!category) return 'quick';
  return difficulty && difficulty !== 'beginner' ? `quick-${category}-${difficulty}` : `quick-${category}`;
}

export function parseQuickIntent(intent) {
  if (intent === 'quick') return {category: 'mixed', difficulty: 'beginner'};
  const match = /^quick-([a-z]+)(?:-(beginner|intermediate|advanced))?$/.exec(intent || '');
  if (!match || !PRACTICE_CATEGORIES.some(c => c.id === match[1])) return null;
  return {category: match[1], difficulty: match[2] || 'beginner'};
}

/**
 * The recommendation shown at the top of the trainer.
 * `skills` are statistics().skills ({id, label, correct, total}).
 * Returns {kind: 'general'} until some skill has MIN_ANSWERS answers;
 * {kind: 'weak', skill, category, percent} for the weakest skill below WEAK_BELOW with
 * at least 6 answers; {kind: 'preliminary'} while no skill has 6 answers (owner decision OC-23:
 * a small sample is never presented as an assessment); otherwise {kind: 'steady'} for the least
 * practised skill.
 */
export function recommendation(skills) {
  const list = Object.values(skills || {}).filter(s => s && s.total >= MIN_ANSWERS);
  if (!list.length) return {kind: 'general'};
  const categoryOf = skill => Object.keys(categorySkill).find(c => categorySkill[c] === skill) || null;
  const weak = list.filter(s => s.total >= 6 && s.correct / s.total < WEAK_BELOW)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
  if (weak) return {kind: 'weak', skill: weak, category: categoryOf(weak.id), percent: Math.round(weak.correct / weak.total * 100)};
  const least = [...list].sort((a, b) => a.total - b.total)[0];
  // With fewer than 6 answers in every skill nothing is judged yet: the hint is preliminary.
  if (!list.some(s => s.total >= 6)) return {kind: 'preliminary', skill: least, category: categoryOf(least.id)};
  return {kind: 'steady', skill: least, category: categoryOf(least.id)};
}

/**
 * What was confused with what in a finished session: for every independent task answered
 * wrongly the first time, the right option and the first chosen one (both by their labels).
 * Only tasks with categorical options are counted: a tapped rhythm has no «chosen option».
 */
export function practiceConfusions(tasks, records) {
  const pairs = new Map();
  tasks.forEach((task, i) => {
    const record = records[i];
    if (!task.independent || record?.first !== false || !Array.isArray(task.options)) return;
    const first = record.answers?.[0]?.value;
    const right = task.options.find(o => o.id === task.answer)?.label;
    const chosen = task.options.find(o => o.id === first)?.label;
    if (!right || !chosen || right === chosen) return;
    const key = `${right}→${chosen}`;
    const value = pairs.get(key) || {right, chosen, count: 0};
    value.count++;
    pairs.set(key, value);
  });
  return [...pairs.values()].sort((a, b) => b.count - a.count);
}

/**
 * The next training after a session, from what this session actually measured.
 * Returns {text key, values, intent} for the summary.
 */
export function nextTraining(settings, result) {
  const total = result.total || 0, correct = result.correct || 0;
  const category = settings.category === 'mixed'
    ? weakestCategory(result.breakdown) || 'mixed'
    : settings.category;
  const top = result.confusions?.[0];
  if (top && top.count >= 2) return {key: 'confusion', values: top, intent: quickIntent(category === 'mixed' ? null : category, settings.difficulty)};
  if (total && correct / total >= .9) {
    const harder = DIFFICULTIES[Math.min(DIFFICULTIES.length - 1, DIFFICULTIES.indexOf(settings.difficulty) + 1)];
    return harder === settings.difficulty
      ? {key: 'keep', values: {}, intent: quickIntent(category === 'mixed' ? null : category, settings.difficulty)}
      : {key: 'harder', values: {}, intent: quickIntent(category === 'mixed' ? null : category, harder)};
  }
  return {key: 'repeat', values: {}, intent: quickIntent(category === 'mixed' ? null : category, settings.difficulty)};
}

/** In a mixed session: the category of the weakest breakdown group with at least 2 tasks. */
function weakestCategory(breakdown = []) {
  const groups = new Map();
  for (const b of breakdown) {
    const title = b.label.split(' · ')[0];
    const category = PRACTICE_CATEGORIES.find(c => c.title === title)?.id;
    if (!category) continue;
    const g = groups.get(category) || {total: 0, correct: 0};
    g.total += b.total; g.correct += b.correct;
    groups.set(category, g);
  }
  const weak = [...groups.entries()].filter(([, g]) => g.total >= 2 && g.correct < g.total)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0];
  return weak?.[0] || null;
}
