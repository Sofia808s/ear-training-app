/**
 * Tap-along scoring (V4 lessons/02_PULSE «Точний tap алгоритм»), shared by the
 * pulse lesson, the rhythm trainer, games and festival activities.
 *
 * Times are seconds from the start of the audio timeline; `targets` are the
 * beats the learner should tap (after the count-in), `T` is one beat.
 *
 * 1. Taps and targets are paired one to one: the largest possible number of
 *    pairs within ±0.20 T, and among those the smallest total error.
 * 2. Missing = targets without a pair; extra = taps without a pair.
 * 3. Pass only when every target is paired, there are no extra taps and every
 *    interval between consecutive paired taps differs from T by at most 0.25 T.
 * 4. Diagnostics: median interval above 1.12 T = slowing, below 0.88 T =
 *    rushing; median absolute deviation above 0.12 T (3+ intervals) = uneven.
 */
export const TAP_RULES = Object.freeze({
  matchTolerance: 0.2,
  intervalTolerance: 0.25,
  slowAbove: 1.12,
  fastBelow: 0.88,
  unevenAbove: 0.12,
  epsilon: 1e-6
});

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = (sorted.length - 1) / 2;
  return (sorted[Math.floor(mid)] + sorted[Math.ceil(mid)]) / 2;
}

/**
 * Optimal monotone matching. For points on a line, an optimal matching never
 * crosses, so dynamic programming over both sorted lists finds the maximum
 * number of pairs with the minimum total absolute error.
 */
export function matchTaps(taps, targets, tolerance) {
  const a = [...taps].sort((x, y) => x - y), b = [...targets].sort((x, y) => x - y);
  const better = (p, q) => p.count > q.count || (p.count === q.count && p.cost < q.cost - 1e-12);
  const table = Array.from({length: a.length + 1}, () => Array(b.length + 1).fill(null));
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (i === 0 || j === 0) { table[i][j] = {count: 0, cost: 0, from: null}; continue; }
      let best = {...table[i - 1][j], from: [i - 1, j, false]};
      const skipTarget = {...table[i][j - 1], from: [i, j - 1, false]};
      if (better(skipTarget, best)) best = skipTarget;
      const error = Math.abs(a[i - 1] - b[j - 1]);
      if (error <= tolerance + TAP_RULES.epsilon) {
        const prev = table[i - 1][j - 1];
        const pair = {count: prev.count + 1, cost: prev.cost + error, from: [i - 1, j - 1, true]};
        if (better(pair, best)) best = pair;
      }
      table[i][j] = best;
    }
  }
  const pairs = [];
  let i = a.length, j = b.length;
  while (i > 0 && j > 0) {
    const [pi, pj, paired] = table[i][j].from;
    if (paired) pairs.unshift({tap: a[i - 1], expected: b[j - 1]});
    i = pi; j = pj;
  }
  return pairs;
}

export function scoreTaps(taps, targets, T, rules = TAP_RULES) {
  const accepted = [...taps].sort((x, y) => x - y);
  const matched = matchTaps(accepted, targets, rules.matchTolerance * T);
  const missed = targets.length - matched.length;
  const extras = accepted.length - matched.length;

  const pairedIntervals = matched.slice(1).map((m, i) => m.tap - matched[i].tap);
  const evenIntervals = pairedIntervals.every(x => Math.abs(x - T) <= rules.intervalTolerance * T + rules.epsilon);

  // Diagnostics use the learner's own consecutive taps.
  const intervals = accepted.slice(1).map((x, i) => x - accepted[i]);
  const medianIOI = median(intervals);
  const spread = intervals.length >= 3 ? median(intervals.map(x => Math.abs(x - medianIOI))) : 0;
  const tempo = intervals.length < 2 ? '' : medianIOI > rules.slowAbove * T ? 'slow' : medianIOI < rules.fastBelow * T ? 'fast' : '';
  const uneven = intervals.length >= 3 && spread > rules.unevenAbove * T;

  const good = targets.length > 0 && missed === 0 && extras === 0 && evenIntervals;
  const verdict = !accepted.length ? 'none'
    : missed || extras ? 'count'
    : !evenIntervals ? (tempo || 'uneven')
    : good && (tempo || uneven) ? 'pass-unsteady'
    : 'pass';
  return {good, taps: accepted, expected: [...targets], matched, missed, extras, medianIOI, spread, tempo, uneven, evenIntervals, verdict};
}

/**
 * Tapping a rhythm (not a pulse): the same one-to-one matching and the same
 * tolerance (±0.20 of a beat), every onset matched and no extra taps. The
 * onsets are not evenly spaced, so the evenness test of the pulse does not apply.
 */
export function scoreRhythmTaps(taps, targets, T, rules = TAP_RULES) {
  const accepted = [...taps].sort((x, y) => x - y);
  const matched = matchTaps(accepted, targets, rules.matchTolerance * T);
  const missed = targets.length - matched.length;
  const extras = accepted.length - matched.length;
  const good = targets.length > 0 && missed === 0 && extras === 0;
  const verdict = !accepted.length ? 'none' : missed || extras ? 'count' : 'pass';
  return {good, taps: accepted, expected: [...targets], matched, missed, extras, medianIOI: 0, spread: 0, tempo: '', uneven: false, evenIntervals: true, verdict, rhythm: true};
}
