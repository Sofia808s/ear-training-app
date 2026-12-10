/**
 * Template D — motifs, phrases and local form (W01 pilot, then UA08, UA11, W02, W05, W10).
 *
 * Everything here is checked against the timeline, never taken on trust:
 *  - form.blocks: a local map of the studied excerpt only (never a map of the whole work). Each
 *    block is a real window; blocks keep their real beat positions, gaps are not closed up.
 *  - evidenceChecks: claims other than an exact repeat (the exact repeat is config.comparison):
 *      same-rhythm-contour  — same rhythm and melodic direction, different pitches (UA11);
 *      attack-count-contrast — the second window has more attacks than the first (W05);
 *      first-attacks-match   — the first N attacks agree in pitch and place, the next one does not (W05);
 *      transposed-note-ids   — two focus note lists, same rhythm, every pitch moved by N semitones (W10).
 *  - freeWindows: windows the learner may pick in the free step (or the form blocks plus the
 *    step window). Picking a window never starts sound.
 *  - each compare step gets a `relation`: exact | transposed | same-rhythm-contour | partial |
 *    contrast | different — from the checks above, so the page never claims more than holds.
 */
const EPSILON = 1e-6;
export const BLOCK_KINDS = Object.freeze(['intro', 'theme', 'return', 'variant', 'related', 'ending', 'contrast']);

const round = value => Math.round(value * 1000) / 1000;

function attacks(timeline, layerId, window) {
  return timeline.events
    .filter(e => e.layer === layerId && e.startBeat >= window.startBeat - EPSILON && e.startBeat < window.endBeat - EPSILON)
    .sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
}

/** Highest note per attack time: the melodic line of one layer (chords count once). */
function line(timeline, layerId, window) {
  const byBeat = new Map();
  for (const e of attacks(timeline, layerId, window)) {
    const key = round(e.startBeat - window.startBeat);
    if (!byBeat.has(key) || byBeat.get(key).midi < e.midi) byBeat.set(key, {at: key, midi: e.midi, length: round(e.endBeat - e.startBeat)});
  }
  return [...byBeat.values()].sort((a, b) => a.at - b.at);
}

const sign = value => (value > 0 ? 1 : value < 0 ? -1 : 0);

function check(item, timeline, windows, layerOf, focus, fail) {
  const name = `evidenceChecks ${item.type}`;
  const pair = (item.windows || []).map(id => windows[id]);
  const layerId = layerOf.get(item.voice);
  switch (item.type) {
    case 'same-rhythm-contour': {
      if (pair.length !== 2 || pair.some(w => !w) || !layerId) return fail(`${name}: вікна або голос`);
      const [a, b] = pair.map(w => line(timeline, layerId, w));
      const rhythm = a.length === b.length && a.every((n, i) => n.at === b[i].at && n.length === b[i].length);
      const contour = a.length === b.length && a.every((n, i) => i === 0 || sign(n.midi - a[i - 1].midi) === sign(b[i].midi - b[i - 1].midi));
      const samePitches = a.length === b.length && a.every((n, i) => n.midi === b[i].midi);
      if (!rhythm || !contour) return fail(`${name}: ритм або контур у ${item.windows.join('/')} не збігається`);
      if (samePitches) return fail(`${name}: висоти теж однакові — це точний повтор`);
      return {...item, windows: item.windows, notes: a.length};
    }
    case 'attack-count-contrast': {
      if (pair.length !== 2 || pair.some(w => !w) || !layerId) return fail(`${name}: вікна або голос`);
      const [a, b] = pair.map(w => new Set(attacks(timeline, layerId, w).map(e => round(e.startBeat - w.startBeat))).size);
      if (!(b > a)) return fail(`${name}: у другому вікні ${b} атак, у першому ${a}`);
      return {...item, counts: [a, b]};
    }
    case 'first-attacks-match': {
      if (pair.length !== 2 || pair.some(w => !w) || !layerId || !(item.count > 0)) return fail(`${name}: вікна, голос або кількість`);
      const [a, b] = pair.map(w => line(timeline, layerId, w));
      const same = i => a[i] && b[i] && a[i].at === b[i].at && a[i].midi === b[i].midi;
      const matching = Array.from({length: item.count}, (_, i) => same(i)).every(Boolean);
      if (!matching) return fail(`${name}: перші ${item.count} атак не збігаються`);
      if (same(item.count)) return fail(`${name}: збігається більше, ніж ${item.count} атак`);
      return {...item};
    }
    case 'transposed-note-ids': {
      const first = focus[item.first];
      const second = focus[item.second];
      if (!first || !second || first.length !== second.length) return fail(`${name}: списки нот`);
      if (Math.abs(item.semitones) !== 12) return fail(`${name}: на сторінці описано лише перенесення на октаву`);
      const notes = ids => ids.map(id => timeline.byId.get(id)).sort((x, y) => x.startBeat - y.startBeat);
      const [a, b] = [notes(first), notes(second)];
      const ok = a.every((n, i) => b[i].midi - n.midi === item.semitones
        && round(n.startBeat - a[0].startBeat) === round(b[i].startBeat - b[0].startBeat)
        && round(n.endBeat - n.startBeat) === round(b[i].endBeat - b[i].startBeat));
      if (!ok) return fail(`${name}: ноти не перенесено на ${item.semitones} півтонів з тим самим ритмом`);
      return {...item, startBeats: [a[0].startBeat, b[0].startBeat], notes: a.length};
    }
    default:
      return fail(`${name}: невідомий тип`);
  }
}

/** Validates form, evidence checks and free windows; adds `relation` to compare steps. */
export function resolveForm(config, timeline, windows, steps, layerOf, focus, comparisons, fail) {
  const blocks = (config.form?.blocks || []).map(block => {
    const range = windows[block.window];
    if (!range) { fail(`form: вікна ${block.window} немає`); return null; }
    if (!BLOCK_KINDS.includes(block.kind)) fail(`form ${block.window}: невідомий тип ${block.kind}`);
    if (!String(block.label || '').trim()) fail(`form ${block.window}: без назви`);
    return {id: block.window, label: block.label, kind: block.kind, startBeat: range.startBeat, endBeat: range.endBeat};
  }).filter(Boolean);
  if (config.template === 'D') {
    if (!blocks.length) fail('шаблон D без form.blocks');
    if (config.form?.comparisonScale !== 'shared-beat-and-pitch') fail('form.comparisonScale');
  }

  const checks = (config.evidenceChecks || []).map(item => check(item, timeline, windows, layerOf, focus, fail)).filter(Boolean);

  const free = steps.find(s => s.action === 'free-exploration');
  const choiceIds = config.freeWindows?.length
    ? config.freeWindows
    : [...new Set([...blocks.map(b => b.id), ...(free ? [free.window] : [])])];
  const freeChoices = blocks.length || config.freeWindows ? choiceIds.map(id => {
    if (!windows[id]) { fail(`freeWindows: вікна ${id} немає`); return null; }
    const block = blocks.find(b => b.id === id);
    return {id, label: block?.label || null, kind: block?.kind || 'whole', startBeat: windows[id].startBeat, endBeat: windows[id].endBeat};
  }).filter(Boolean) : [];

  const relations = {};
  for (const step of steps) {
    if (step.action !== 'compare' || config.template !== 'D') continue;
    const ids = step.fragments.map(f => f.id);
    const same = list => list?.length === 2 && list[0] === ids[0] && list[1] === ids[1];
    const exactAll = comparisons.filter(c => same(c.windows));
    const exact = exactAll.length ? {notes: exactAll.reduce((sum, c) => sum + c.notes, 0), voices: exactAll.map(c => c.voice)} : null;
    // A step that plays one voice is about that voice; otherwise the first claim for the pair.
    const forPair = checks.filter(c => same(c.windows));
    const evidence = forPair.find(c => step.audibleKeys.length === 1 && c.voice === step.audibleKeys[0]) || forPair[0];
    const transposed = checks.find(c => c.type === 'transposed-note-ids'
      && step.fragments.every((f, i) => c.startBeats[i] >= f.range.startBeat - EPSILON && c.startBeats[i] < f.range.endBeat - EPSILON));
    let relation = {kind: 'different'};
    if (exact) relation = {kind: 'exact', notes: exact.notes, voices: exact.voices};
    else if (transposed) relation = {kind: 'transposed', semitones: transposed.semitones, notes: transposed.notes};
    else if (evidence?.type === 'same-rhythm-contour') relation = {kind: 'same-rhythm-contour', notes: evidence.notes};
    else if (evidence?.type === 'first-attacks-match') relation = {kind: 'partial', count: evidence.count};
    else if (evidence?.type === 'attack-count-contrast') relation = {kind: 'contrast', counts: evidence.counts};
    if (relation.kind === 'different') {
      // Computed, not declared: how many first sounds of the leading voice agree in place and pitch.
      const layerId = layerOf.get(step.audibleKeys[0]);
      const [a, b] = step.fragments.map(f => line(timeline, layerId, f.range));
      let shared = 0;
      while (a[shared] && b[shared] && a[shared].at === b[shared].at && a[shared].midi === b[shared].midi) shared++;
      if (shared >= 3 && shared < Math.min(a.length, b.length)) relation = {kind: 'shared-start', notes: shared, voice: step.audibleKeys[0]};
    }
    relations[step.id] = relation;
  }

  const span = blocks.length
    ? {startBeat: Math.min(...blocks.map(b => b.startBeat)), endBeat: Math.max(...blocks.map(b => b.endBeat))}
    : null;
  return {form: blocks.length ? {blocks, span} : null, evidenceChecks: checks, freeChoices, relations};
}

/**
 * Shared pitch scale for compared rows: per layer the lowest and highest pitch over all
 * compared windows, so equal pitches sit at equal heights in A and B.
 */
export function sharedPitchRanges(timeline, layerIds, ranges) {
  const out = {};
  for (const layerId of layerIds) {
    const pitches = timeline.events
      .filter(e => e.layer === layerId && ranges.some(r => e.startBeat < r.endBeat - EPSILON && e.endBeat > r.startBeat + EPSILON))
      .map(e => e.midi);
    if (pitches.length) out[layerId] = [Math.min(...pitches), Math.max(...pitches)];
  }
  return out;
}
