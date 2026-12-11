// Where a tour bubble may stand: the first spot around the target that covers no button, field or link.
/** Candidate spots for the bubble around a target, best first; the arrow points at the target centre. */
export function bubbleCandidates(rect, view, size) {
  const margin = 14, gap = 16, cx = rect.left + rect.width / 2;
  const clampX = x => Math.max(margin, Math.min(x, view.w - size.w - margin));
  const spots = [
    {side: 'below', top: rect.bottom + gap, left: clampX(cx - size.w / 2)},
    {side: 'above', top: rect.top - gap - size.h, left: clampX(cx - size.w / 2)},
    {side: 'below', top: rect.bottom + gap, left: clampX(rect.left)},
    {side: 'right', top: Math.max(margin, rect.top), left: rect.right + gap},
    {side: 'left', top: Math.max(margin, rect.top), left: rect.left - gap - size.w},
    {side: 'above', top: margin, left: clampX(cx - size.w / 2)},
    {side: 'below', top: view.h - size.h - margin, left: clampX(cx - size.w / 2)}
  ].filter(c => c.top >= margin - 1 && c.top + size.h <= view.h - margin + 1 && c.left >= margin - 1 && c.left + size.w <= view.w - margin + 1);
  return spots.map(c => ({...c, arrow: Math.max(22, Math.min(cx - c.left, size.w - 22))}));
}
const overlapArea = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
/** The first candidate that covers no button, field or link; otherwise the one that covers the least. */
export function pickSpot(candidates, size, controls) {
  let best = null;
  for (const c of candidates) {
    const box = {left: c.left, top: c.top, right: c.left + size.w, bottom: c.top + size.h};
    const covered = controls.reduce((sum, r) => sum + overlapArea(box, r), 0);
    if (covered === 0) return c;
    if (!best || covered < best.covered) best = {...c, covered};
  }
  return best;
}
