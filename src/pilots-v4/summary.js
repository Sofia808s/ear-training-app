/**
 * Lesson summary (V4 §5): one screen, one real number, one next step.
 *
 * - «X із N · Самостійно, з першої спроби» from the first independent answers.
 * - The mission appears beside it only when it is graded; a creative mission
 *   shows «Створено» without a number.
 * - One concrete advice chosen from the learner's actual mistakes.
 * - At X/N ≥ 0.8 the primary action is the next lesson; below that, practice
 *   of the skill is primary and the next lesson stays available.
 * - The medallion means the lesson was completed, not mastery.
 */
import {esc} from './html.js';
import {completionArt} from '../pitch-pilot/learning-ux.js';
import {VERSION} from './state.js';

export function resultOf(scenario, s) {
  const steps = scenario.steps('independent', s.plan);
  // Creative independent steps (6.7) are not part of the accuracy.
  const independent = s.records.independent.filter((r, i) => !steps[i]?.creative);
  const correct = independent.filter(r => r?.first?.correct).length;
  const total = steps.filter(st => !st.creative).length;
  const mission = s.records.mission;
  const extra = scenario.resultExtra?.(s) ?? {};
  return {
    version: 1, completed: true, correct, total,
    replays: s.replays, hints: s.hints, lastAttemptAt: new Date().toISOString(),
    pilotVersion: VERSION, introCompleted: s.story.intro.done, seed: s.seed,
    evidence: independent.map((r, i) => ({independent: true, first: Boolean(r?.first?.correct), assisted: Boolean(r?.first?.assisted), firstAssisted: Boolean(r?.first?.assisted), kind: scenario.kind, skill: scenario.skill, taskId: scenario.id + ':' + s.seed + ':' + i})),
    assessmentAnswers: independent.map(r => ({correct: Boolean(r?.first?.correct), assisted: Boolean(r?.first?.assisted)})),
    independent: structuredClone(independent),
    guided: structuredClone(s.records.guided),
    mission: structuredClone(mission),
    missionGraded: Boolean(scenario.missionGraded),
    missionCorrect: mission.filter(r => r?.first?.correct).length,
    missionTotal: scenario.steps('mission', s.plan).filter(st => st.graded).length,
    ...extra
  };
}

export function summaryView(scenario, r, {lesson, xp, nextLesson, error, ending = null}) {
  const ratio = r.total ? r.correct / r.total : 0;
  const creative = !r.total;
  const strong = creative || ratio >= 0.8;
  const advice = scenario.advice?.(r) ?? '';
  const mission = scenario.missionGraded
    ? `<section class="v4-summary-mission"><h2>Музична місія</h2><strong>${esc(scenario.missionText ? scenario.missionText(r) : `${r.missionCorrect} із ${r.missionTotal}`)}</strong></section>`
    : `<section class="v4-summary-mission"><h2>Музична місія</h2><strong>${esc(scenario.creativeLabel || 'Створено')}</strong></section>`;
  const parts = (scenario.subResults?.(r) || []).map(p => `<li><span>${esc(p.label)}</span><strong>${esc(p.value)}</strong></li>`).join('');
  const practice = `<button class="${strong ? 'secondary' : 'primary'}" data-prod="practice" data-value="${esc(scenario.skill)}">Потренувати: ${esc(scenario.practiceLabel)}</button>`;
  const nextLabel = ending && nextLesson ? `Курс ${nextLesson.level}: перший урок` : 'Наступний урок';
  const nextButton = nextLesson ? `<button class="${strong ? 'primary' : 'secondary'}" data-prod="next-lesson">${esc(nextLabel)}</button>` : '';
  const endingBlock = !ending ? '' : ending.programme
    ? `<section class="v4-summary-ending"><h2>Усі шість курсів пройдено</h2><p>Далі — повторення в тренажері й нова музика у «Відкритті».</p><nav class="v4-summary-links"><a href="#profile/achievements">Колекція медальйонів</a><a href="#profile/stats">Статистика</a><a href="#explore/trainer">Тренажер</a></nav></section>`
    : `<section class="v4-summary-ending"><h2>Курс ${ending.level} завершено</h2><ul>${ending.skills.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`;
  return `<section class="pilot-summary v4-summary">
    <div class="v4-summary-top">${completionArt()}<span class="summary-completed">Урок завершено</span><h1>${esc(lesson.title)}</h1></div>
    <div class="v4-summary-main">
      ${creative ? `<section class="v4-summary-score"><strong>Творчий урок</strong><span>${esc(scenario.creativeNote || 'Без балів за смак: важливо створити й послухати')}</span></section>` : `<section class="v4-summary-score"><strong>${r.correct} із ${r.total}</strong><span>Самостійно, з першої спроби</span></section>`}
      ${mission}
    </div>
    ${parts ? `<ul class="v4-summary-parts">${parts}</ul>` : ''}
    ${advice ? `<p class="v4-summary-advice">${esc(advice)}</p>` : ''}
    ${endingBlock}
    ${scenario.piece ? `<p class="v4-summary-piece"><span>Музика зблизька</span> ${esc(scenario.piece.title)}${scenario.piece.by ? ' · ' + esc(scenario.piece.by) : ''}</p>` : ''}
    <p class="pilot-xp">+${xp} XP <small>за це проходження</small></p>
    <div class="pilot-summary-actions">${strong ? nextButton + practice : practice + nextButton}<button class="quiet" data-prod="exit">До курсу</button></div>
    ${error ? '<button data-prod="save-result">Спробувати зберегти ще</button>' : ''}
  </section>`;
}
