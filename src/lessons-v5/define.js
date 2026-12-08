/**
 * A V5 lesson scenario for the shared engine (src/pilots-v4/engine.js).
 *
 * spec: {
 *   id, course, kind, skill, practiceLabel,
 *   plan(seed) → the concrete material of this attempt (saved in the checkpoint),
 *   lab: steps | (plan) → steps, guided, independent, mission: (plan) → steps,
 *   intro(), outro() → {definition, scene},
 *   goals, help, advice(result), missionGraded, creativeLabel, piece: {title, by, source},
 *   subResults(result)
 * }
 * Every step uses a kind of the shared runtime: listen, explore, choice, tap,
 * pattern, record, order, compose, rhythm, voicing.
 */
const call = (v, p) => (typeof v === 'function' ? v(p) : v ?? []);

export function defineLesson(spec) {
  let intro = null, outro = null;
  return {
    id: spec.id,
    kind: spec.kind ?? spec.skill,
    skill: spec.skill,
    practiceLabel: spec.practiceLabel,
    creativeLabel: spec.creativeLabel,
    missionGraded: Boolean(spec.missionGraded),
    noIndependent: Boolean(spec.noIndependent),
    missionText: spec.missionText,
    piece: spec.piece ?? null,
    plan: spec.plan ?? (() => ({})),
    steps(phase, p) {
      if (phase === 'lab') return call(spec.lab, p);
      if (phase === 'guided') return call(spec.guided, p);
      if (phase === 'independent') return call(spec.independent, p);
      if (phase === 'mission') return call(spec.mission, p);
      return [];
    },
    goals: spec.goals ?? {},
    help: {default: spec.help?.default ?? 'Послухай ще раз і порівнюй звук за звуком.', ...spec.help},
    story(kind) {
      if (kind === 'intro') return (intro ??= spec.intro());
      // A closing story built from the learner's own work (6.7, 6.8) is rebuilt every time.
      if (spec.dynamicOutro) return spec.outro();
      return (outro ??= spec.outro());
    },
    advice: spec.advice ?? (r => {
      const wrong = r.total - r.correct;
      if (!wrong) return spec.adviceGood ?? 'Навичка звучить упевнено. Наступний урок спирається на неї.';
      return spec.adviceWeak ?? spec.help?.independent ?? 'Повтори вправи цього уроку в тренажері.';
    }),
    subResults: spec.subResults,
    resultExtra: spec.resultExtra
  };
}

/** n graded items built from a balanced plan; ids continue the contract numbering. */
export const ids = (prefix, from, n) => Array.from({length: n}, (_, i) => prefix + String(from + i).padStart(2, '0'));
