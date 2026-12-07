/**
 * Discovery step (laboratory): a short chain of concrete actions. Each action
 * changes the picture first, then plays one example, then shows its
 * conclusion. «Далі» appears only after the whole chain was heard.
 *
 * step: {kind: 'listen', title, lead, actions: [{label, build(api) → score | {score, marks}, after}], art(api, frame, stage)}
 */
import {esc} from '../html.js';

const built = value => value?.score ? value : {score: value, marks: null};

export default {
  view(step, api) {
    const l = api.local, done = l.done ?? 0, all = step.actions.length;
    const current = step.actions[done];
    const busy = api.busy();
    const primary = current
      ? `<button class="primary v4-act" data-prod="listen-act" ${busy ? 'disabled' : ''}>${esc(current.label)}</button>`
      : `<button class="secondary v4-act" data-prod="listen-again" ${busy ? 'disabled' : ''}>▶ ${esc(step.againLabel || 'Послухати ще раз')}</button>`;
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>${primary}${done && done < all ? '' : ''}`;
  },

  feedback(step, api) {
    const done = api.local.done ?? 0;
    const text = done ? step.actions[done - 1].after : '';
    return text ? `<p class="pilot-feedback conclusion">${esc(text)}</p>` : '';
  },

  graph(step, api, frame) {
    const l = api.local;
    const stage = l.view ?? (l.done ? l.done - 1 : -1);
    return step.art(api, frame, stage);
  },

  action(name, value, step, api) {
    const l = api.local;
    if (name === 'listen-act') {
      const i = l.done ?? 0;
      if (i >= step.actions.length) return true;
      l.view = i;
      const {score, marks} = built(step.actions[i].build(api));
      api.play(score, {name: 'act' + i, marks, onDone() { l.done = Math.max(l.done ?? 0, i + 1); }});
      return true;
    }
    if (name === 'listen-again') {
      const i = step.actions.length - 1;
      l.view = i;
      const {score, marks} = built(step.actions[i].build(api));
      api.play(score, {name: 'again', marks});
      return true;
    }
    return false;
  },

  /** A chain of actions in one step counts as its own progress (one object, several discoveries). */
  progress(step, api) {
    return step.actions.length > 1 ? {index: Math.min(api.local.done ?? 0, step.actions.length - 1), done: api.local.done ?? 0, total: step.actions.length} : null;
  },

  done(step, api) {
    return (api.local.done ?? 0) >= step.actions.length;
  }
};
