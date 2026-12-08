/**
 * Mark the places of a fragment (V5 course 5: «познач входження мотиву»).
 * The fragment is heard as a whole; its segments (bars) are buttons under
 * the picture. A tap marks or unmarks a segment — nothing sounds, nothing is
 * judged yet. The marking is an editable record, so the check is explicit:
 * «Перевірити» appears after the fragment was heard and at least one segment
 * is marked. The first check is the graded answer; after it every segment
 * shows ✓ or × and the explanation; listening stays possible.
 *
 * step: {
 *   kind: 'mark', title, lead, hint,
 *   listen: {label, build(api) → score},
 *   reference?: {label, build(api) → score},   — the motif to look for (own button)
 *   segments: [{id, label}], answer: [id], yes/no: result tags (default «мотив» / «інше»),
 *   explain(api, result) → text,
 *   picture(api, frame, {marked, result, playing}) → svg
 * }
 */
import {esc} from '../html.js';

function state(api) {
  const l = api.local;
  l.marked ??= [];
  return l;
}

const heard = (step, api) => api.heard('fragment') && (!step.reference || api.heard('reference'));

export default {
  view(step, api) {
    const l = state(api), busy = api.busy(), result = l.result ?? null;
    const ref = step.reference
      ? `<button class="secondary v4-source ${busy && l.playing === 'reference' ? 'is-playing' : ''} ${api.heard('reference') ? 'is-heard' : ''}" data-prod="mark-reference" aria-pressed="${busy && l.playing === 'reference'}">▶ ${esc(step.reference.label)}</button>`
      : '';
    const frag = `<button class="secondary v4-source ${busy && l.playing === 'fragment' ? 'is-playing' : ''} ${api.heard('fragment') ? 'is-heard' : ''}" data-prod="mark-listen" aria-pressed="${busy && l.playing === 'fragment'}">▶ ${esc(step.listen.label ?? 'Послухати фрагмент')}</button>`;
    const segs = step.segments.map(sg => {
      const on = l.marked.includes(sg.id);
      const mark = result ? (result.rows[sg.id] ? 'is-right' : 'is-wrong') : '';
      return `<button class="v4-option v5-mark-seg ${on ? 'is-chosen' : ''} ${mark}" data-prod="mark-toggle" data-value="${esc(sg.id)}" aria-pressed="${on}" ${result || !heard(step, api) ? 'disabled' : ''}>${esc(sg.label)}${result ? `<small>${result.rows[sg.id] ? '✓' : '×'} ${step.answer.includes(sg.id) ? esc(step.yes ?? 'мотив') : esc(step.no ?? 'інше')}</small>` : ''}</button>`;
    }).join('');
    const canCheck = !result && heard(step, api) && l.marked.length > 0;
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
      <div class="v4-sources v5-actions">${ref}${frag}</div>
      <div class="v4-options v5-mark">${segs}</div>
      ${result ? '' : `<div class="v5-actions"><button class="${canCheck ? 'primary' : 'secondary'}" data-prod="mark-check" ${canCheck ? '' : 'disabled'}>Перевірити</button></div>`}`;
  },

  feedback(step, api) {
    const l = state(api);
    if (!l.result) {
      if (!heard(step, api)) return `<p class="pilot-feedback conclusion">${esc(step.hint ?? 'Послухай фрагмент, потім познач такти.')}</p>`;
      return '';
    }
    const text = step.explain?.(api, l.result) ?? (l.result.correct ? 'Усе позначено правильно.' : `Правильно ${l.result.right} із ${l.result.total}.`);
    return `<p class="pilot-feedback ${l.result.correct ? 'positive' : 'coral'}">${l.result.correct ? '✓ ' : ''}${esc(text)}</p>`;
  },

  graph(step, api, frame) {
    const l = state(api);
    return step.picture(api, frame, {marked: l.marked, result: l.result ?? null, playing: api.busy() ? l.playing : null});
  },

  action(name, value, step, api) {
    const l = state(api);
    if (name === 'mark-listen' || name === 'mark-reference') {
      const which = name === 'mark-listen' ? 'fragment' : 'reference';
      const src = which === 'fragment' ? step.listen : step.reference;
      if (!src) return true;
      l.playing = which;
      api.play(src.build(api), {name: which, onDone() { api.render(); }});
      return true;
    }
    if (name === 'mark-toggle') {
      if (l.result || !heard(step, api)) return true;
      const id = String(value);
      if (!step.segments.some(s => String(s.id) === id)) return true;
      l.marked = l.marked.includes(id) ? l.marked.filter(x => x !== id) : [...l.marked, id];
      api.save();
      api.render();
      return true;
    }
    if (name === 'mark-check') {
      if (l.result || !heard(step, api) || !l.marked.length) return true;
      api.stop();
      const want = new Set(step.answer.map(String));
      const rows = Object.fromEntries(step.segments.map(s => [s.id, l.marked.includes(String(s.id)) === want.has(String(s.id))]));
      const right = Object.values(rows).filter(Boolean).length;
      l.result = {rows, right, total: step.segments.length, correct: right === step.segments.length};
      const answer = [...l.marked].sort().join(',');
      if (api.graded) api.submit(l.result.correct, {answer, right});
      else api.resolve({answer, correct: l.result.correct});
      api.save();
      api.render();
      return true;
    }
    return false;
  },

  done(step, api) {
    return Boolean(state(api).result || api.record?.resolved);
  }
};
