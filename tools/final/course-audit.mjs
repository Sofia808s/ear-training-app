// FINAL.2: automatic structural audit of the 60 lessons (no browser).
// Writes verification/final/course-audit.json. Musical and pedagogical acceptance stays with the owner.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
globalThis.matchMedia ??= () => ({matches: false});
const {SCENARIOS} = await import('../../src/pilots-v4/scenarios/index.js');
const {practiceCategory} = await import('../../src/pilots-v4/summary.js');
const CATALOG = JSON.parse(readFileSync(new URL('../../EarTraining_V5_FINAL/CATALOG.json', import.meta.url), 'utf8'));
const rows = [];
for (const [i, l] of CATALOG.entries()) {
  const sc = SCENARIOS[l.id];
  const row = {n: l.number ?? `${l.course}.${i % 10 + 1}`, id: l.id, title: l.title, engine: sc ? 'v4/v5' : l.id === 'pitch-direction' ? 'pitch-pilot (accepted 1.1)' : 'missing', issues: []};
  if (sc) {
    const counts = {};
    let independent = 0, choices = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const plan = sc.plan(seed * 7919);
      const steps = sc.steps('independent', plan);
      independent = steps.length;
      for (const st of steps) if (st.kind === 'choice') { choices++; const a = String(st.answer); counts[a] = (counts[a] || 0) + 1; }
    }
    const phases = Object.fromEntries(['lab', 'guided', 'independent', 'mission'].map(p => [p, sc.steps(p, sc.plan(4242)).length]));
    const shares = Object.values(counts).map(c => c / (choices || 1));
    Object.assign(row, {skill: sc.skill, phases, independentSteps: independent, answerOptions: Object.keys(counts).length, maxAnswerShare: choices ? +Math.max(...shares).toFixed(2) : null,
      help: Object.keys(sc.help || {}).length, advice: typeof sc.advice === 'function', piece: sc.piece?.title ?? null, practicePreset: practiceCategory(sc.skill),
      stories: ['intro', 'outro'].map(k => sc.story(k).definition.parts.length)});
    if (!phases.lab) row.issues.push('no lab');
    if (!phases.guided) row.issues.push('no guided');
    if (!phases.independent && !sc.noIndependent) row.issues.push('no independent');
    row.stepHelp = sc.steps('independent', sc.plan(4242)).filter(st => st.help).length;
    if (row.help < 2 && !row.stepHelp) row.issues.push('only a default hint');
    if (choices && Object.keys(counts).length > 1 && Math.max(...shares) > 0.6) row.issues.push('unbalanced answers');
    if (choices && Object.keys(counts).length === 1) row.issues.push('one answer only');
  }
  rows.push(row);
}
mkdirSync(new URL('../../verification/final/', import.meta.url), {recursive: true});
writeFileSync(new URL('../../verification/final/course-audit.json', import.meta.url), JSON.stringify(rows, null, 1));
console.log('lessons', rows.length, 'engines', rows.filter(r => r.engine !== 'missing').length);
for (const r of rows.filter(r => r.issues.length)) console.log(r.n, r.id, r.issues.join('; '), r.maxAnswerShare ?? '', r.answerOptions ?? '');
