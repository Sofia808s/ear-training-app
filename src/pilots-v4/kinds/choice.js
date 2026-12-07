/**
 * Categorical answer fixed by one tap (V4 §2): listen first, then answer.
 *
 * step: {
 *   kind: 'choice', title, lead,
 *   listen: {label, againLabel, build(api) → score | {score, marks}},
 *   options: [{id, label}], answer, layout: 'row' | 'positions',
 *   explain(api, record) → text shown after the answer,
 *   before: [{label, build, assisted}]  optional aids before the answer (guided, or assisted in practice),
 *   after:  [{label, build}]            optional listening after the answer,
 *   art(api, frame, {answered, record}) → picture (neutral before the answer in practice)
 * }
 */
import {esc} from '../html.js';

const built = value => value?.score ? value : {score: value, marks: null};

export default {
  view(step, api) {
    const r = api.record, answered = Boolean(r?.resolved), busy = api.busy();
    const heard = api.heard('listen');
    const listenLabel = heard ? (step.listen.againLabel || 'Послухати ще раз') : step.listen.label;
    const ready = heard && !busy && !answered;
    const options = step.options.map(o => {
      const chosen = answered && String(r.answer) === String(o.id);
      const right = answered && String(step.answer) === String(o.id);
      return `<button class="v4-option ${chosen ? 'is-chosen' : ''} ${answered && right ? 'is-right' : ''}" data-prod="choose" data-value="${esc(o.id)}" aria-pressed="${chosen}" ${ready ? '' : 'disabled'}>${esc(o.label)}${answered && right ? '<small>правильна відповідь</small>' : chosen ? '<small>твій вибір</small>' : ''}</button>`;
    }).join('');
    // Aids before the answer sit under the answers; listening after the answer joins the feedback line.
    const before = !answered && step.before ? step.before.map((a, i) => `<button class="secondary v4-aid" data-prod="before" data-value="${i}" ${busy || !heard ? 'disabled' : ''}>▶ ${esc(a.label)}</button>`).join('') : '';
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label" aria-live="off">${busy ? 'Слухай' : ''}</span></div>
      <button class="${heard ? 'secondary' : 'primary'} pilot-listen" data-prod="listen" ${busy ? 'disabled' : ''}>▶ ${esc(listenLabel)}</button>
      <div class="v4-options v4-options-${step.layout || 'row'}" role="group" aria-label="Відповідь">${options}</div>
      ${before ? `<div class="v4-aids">${before}</div>` : ''}`;
  },

  feedback(step, api) {
    const r = api.record;
    if (!r?.resolved) return '';
    const right = String(r.answer) === String(step.answer);
    const text = step.explain?.(api, r) ?? '';
    const after = (step.after || []).map((a, i) => `<button class="secondary v4-aid" data-prod="after" data-value="${i}" ${api.busy() ? 'disabled' : ''}>▶ ${esc(a.label)}</button>`).join('');
    // A neutral step (laboratory, no grading) names the answer without a verdict mark.
    if (step.neutral) return `<div class="v4-feedback-row"><p class="pilot-feedback conclusion">${esc(text)}</p>${after}</div>`;
    return `<div class="v4-feedback-row"><p class="pilot-feedback ${right ? 'positive' : 'coral'}">${right ? '✓ ' : '✕ '}${esc(text)}</p>${after}</div>`;
  },

  graph(step, api, frame) {
    return step.art(api, frame, {answered: Boolean(api.record?.resolved), record: api.record});
  },

  action(name, value, step, api) {
    if (name === 'listen') {
      const {score, marks} = built(step.listen.build(api));
      api.play(score, {name: 'listen', marks});
      return true;
    }
    if (name === 'choose') {
      if (!api.heard('listen') || api.busy() || api.record?.resolved) return true;
      const correct = String(value) === String(step.answer);
      if (api.graded) api.submit(correct, {answer: value});
      else api.resolve({answer: value, correct});
      api.stop();
      api.render();
      return true;
    }
    if (name === 'before' || name === 'after') {
      const aid = (name === 'before' ? step.before : step.after)?.[Number(value)];
      if (!aid) return true;
      if (name === 'before' && aid.assisted) api.markAssisted();
      const {score, marks} = built(aid.build(api));
      api.play(score, {name: name + value, marks});
      return true;
    }
    return false;
  },

  done(step, api) {
    return Boolean(api.record?.resolved);
  }
};
