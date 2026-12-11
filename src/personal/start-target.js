// What the goal chosen in the first run actually changes: where the learner starts.
//   rhythm  → lesson 1.2 «Відчуй пульс» (opened and highlighted)
//   ear / memory → lesson 1.1 «Куди рухається звук?»
//   harmony → the chord trainer: a quick chords session starts at once (practice «quick-chords»)
//   explore → «Відкриття → Музика»
// The first goal in the learner's own order that has a target wins.
export const START_TARGETS = Object.freeze({
  rhythm: Object.freeze({kind: 'lesson', lesson: 'feel-pulse', title: 'Відчуй пульс', why: 'Твоя мета — ритм і пульс'}),
  ear: Object.freeze({kind: 'lesson', lesson: 'pitch-direction', title: 'Куди рухається звук?', why: 'Твоя мета — слух і мелодія'}),
  memory: Object.freeze({kind: 'lesson', lesson: 'pitch-direction', title: 'Куди рухається звук?', why: 'Твоя мета — мелодія й пам’ять'}),
  harmony: Object.freeze({kind: 'route', route: Object.freeze(['practice', 'quick-chords']), title: 'Тренажер акордів', why: 'Твоя мета — акорди та гармонія'}),
  explore: Object.freeze({kind: 'route', route: Object.freeze(['explore', 'music']), title: 'Відкриття: музика', why: 'Твоя мета — досліджувати музику'})
});

export function startTarget(goals = []) {
  for (const goal of Array.isArray(goals) ? goals : []) if (Object.hasOwn(START_TARGETS, goal)) return START_TARGETS[goal];
  return null;
}

/** The start lesson counts only after the first run is finished (never for «new» profiles). */
export function startLessonOf(profile) {
  if (profile?.onboarding?.status !== 'completed') return null;
  const target = startTarget(profile.goals);
  return target?.kind === 'lesson' ? target.lesson : null;
}
