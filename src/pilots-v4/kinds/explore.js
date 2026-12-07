/**
 * Laboratory by choice (V5 labs of the 54 lessons): the learner changes one
 * thing and hears the result. Each option is one concrete action — «Зроби
 * стрічку довшою», «Перенеси третю точку вгору», «Заверши на До» — that
 * changes the picture first, then plays one example, then shows its own
 * conclusion. Nothing is graded; «Далі» appears after `need` different
 * options were heard (default: all). An option can be heard again at will.
 *
 * step: {
 *   kind: 'explore', title, lead,
 *   options: [{id, label, build(api) → score, after}],
 *   need: number,
 *   prompt: text before the first choice,
 *   picture(api, frame, {choice, tried}) → svg
 * }
 */
import {esc} from '../html.js';

export default {
  view(step, api) {
    const l = api.local, busy = api.busy();
    const tried = l.tried ?? [];
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
      <div class="v4-sources v5-explore" role="group" aria-label="Дії лабораторії">${step.options.map(o => {
        const on = busy && l.choice === o.id;
        return `<button class="secondary v4-source ${on ? 'is-playing' : l.choice === o.id ? 'is-selected' : ''} ${tried.includes(o.id) ? 'is-heard' : ''}" data-prod="explore" data-value="${esc(o.id)}" aria-pressed="${on}">${esc(o.label)}</button>`;
      }).join('')}</div>`;
  },

  feedback(step, api) {
    const l = api.local;
    const o = step.options.find(x => x.id === l.choice);
    if (!o) return step.prompt ? `<p class="pilot-feedback conclusion">${esc(step.prompt)}</p>` : '';
    if (!(l.tried ?? []).includes(o.id)) return '';
    const left = (step.need ?? step.options.length) - (l.tried ?? []).length;
    const more = left > 0 && step.moreText !== false ? ` <span class="v5-more">${esc(step.moreText || 'Спробуй й інший варіант.')}</span>` : '';
    return `<p class="pilot-feedback conclusion">${esc(typeof o.after === 'function' ? o.after(api) : o.after)}${more}</p>`;
  },

  graph(step, api, frame) {
    const l = api.local;
    return step.picture(api, frame, {choice: l.choice ?? null, tried: l.tried ?? []});
  },

  action(name, value, step, api) {
    if (name !== 'explore') return false;
    const o = step.options.find(x => String(x.id) === String(value));
    if (!o) return true;
    const l = api.local;
    l.choice = o.id;
    api.play(o.build(api), {name: 'opt-' + o.id, onDone() {
      l.tried = [...new Set([...(l.tried ?? []), o.id])];
      if (l.tried.length >= (step.need ?? step.options.length) && !api.record?.resolved) api.resolve({tried: l.tried});
    }});
    return true;
  },

  progress(step, api) {
    const need = step.need ?? step.options.length;
    return need > 1 ? {index: Math.min((api.local.tried ?? []).length, need - 1), done: Math.min((api.local.tried ?? []).length, need), total: need} : null;
  },

  done(step, api) {
    return (api.local.tried ?? []).length >= (step.need ?? step.options.length);
  }
};
