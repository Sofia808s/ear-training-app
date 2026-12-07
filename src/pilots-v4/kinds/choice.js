/**
 * Categorical answer fixed by one tap (V4 §2, V5 §1): listen first, then answer.
 *
 * step: {
 *   kind: 'choice', title, lead,
 *   listen: {label, againLabel, build(api) → score | {score, marks}, split},
 *   options: [{id, label}], answer, layout: 'row' | 'positions',
 *   explain(api, record) → text shown after the answer,
 *   before: [{label, build, assisted, split}]  optional aids before the answer,
 *   after:  [{label, build, split}]            optional listening after the answer,
 *   art(api, frame, {answered, record}) → picture (neutral before the answer in practice)
 * }
 *
 * V5: compared fragments (A/B, sample and task, phrase and candidate notes)
 * are never played one after another automatically. With `split: true` every
 * marked part of the built score becomes its own stable button («▶ Приклад А»,
 * «▶ Приклад Б», «▶ Завдання»). The learner decides when to hear the next one;
 * a new button stops the previous sound; only the sounding button is lit.
 * The answers unlock after every part was heard at least once. The picture
 * still receives the frame on the timeline of the whole comparison, so the
 * lesson art draws the same way as before.
 */
import {esc} from '../html.js';
import {makeScore} from '../music.js';

const built = value => value?.score ? value : {score: value, marks: null};

/** Cuts a marked score into one score per part: {label, score, start, offset}. */
export function splitParts({score, marks}) {
  return marks.map((m, i) => {
    const end = m.end ?? marks[i + 1]?.start ?? score.duration;
    const offset = score.events.findIndex(e => e.at >= m.start - 1e-6);
    const events = score.events.filter(e => e.at >= m.start - 1e-6 && e.at < end - 1e-6).map(e => ({...e, at: e.at - m.start}));
    return {label: m.label, start: m.start, offset: Math.max(0, offset), score: makeScore(events, end - m.start + 0.15)};
  });
}

const sourceName = (prefix, i) => prefix + i;

function sourcesOf(aid, api) {
  if (!aid?.split) return null;
  const b = built(aid.build(api));
  return b.marks?.length > 1 ? {whole: b, parts: splitParts(b)} : null;
}

/** True when every part of the step's listening was heard (or its single example). */
export function listened(step, api) {
  const src = sourcesOf(step.listen, api);
  return src ? src.parts.every((_, i) => api.heard(sourceName('listen:', i))) : api.heard('listen');
}

function sourceButtons(prefix, src, api, {disabled = false} = {}) {
  const playing = api.busy() ? api.local.playing : null;
  return src.parts.map((p, i) => {
    const name = sourceName(prefix, i), on = playing === name;
    const heard = api.heard(name);
    return `<button class="secondary v4-source ${on ? 'is-playing' : ''} ${heard ? 'is-heard' : ''}" data-prod="source" data-value="${esc(name)}" aria-pressed="${on}" ${disabled ? 'disabled' : ''}>▶ ${esc(p.label)}</button>`;
  }).join('');
}

function playSource(name, step, api) {
  const [group, index] = name.split(':');
  const aid = group === 'listen' ? step.listen : (group === 'before' ? step.before : step.after)?.[Number(group === 'listen' ? 0 : index.split('.')[0])];
  const src = sourcesOf(aid, api);
  if (!src) return;
  const i = Number(index.split('.').at(-1));
  const part = src.parts[i];
  if (!part) return;
  if (group === 'before' && aid.assisted) api.markAssisted();
  api.local.playing = name;
  api.local.part = {start: part.start, offset: part.offset, group, aid: group === 'listen' ? 0 : Number(index.split('.')[0])};
  api.play(part.score, {name, marks: [{label: part.label, start: 0}], onDone() { delete api.local.playing; }});
}

export default {
  view(step, api) {
    const r = api.record, answered = Boolean(r?.resolved), busy = api.busy();
    const src = sourcesOf(step.listen, api);
    const heard = listened(step, api);
    const ready = heard && !answered && (src ? true : !busy);
    const options = step.options.map(o => {
      const chosen = answered && String(r.answer) === String(o.id);
      const right = answered && String(step.answer) === String(o.id);
      return `<button class="v4-option ${chosen ? 'is-chosen' : ''} ${answered && right ? 'is-right' : ''}" data-prod="choose" data-value="${esc(o.id)}" aria-pressed="${chosen}" ${ready ? '' : 'disabled'}>${esc(o.label)}${answered && right ? '<small>правильна відповідь</small>' : chosen ? '<small>твій вибір</small>' : ''}</button>`;
    }).join('');
    const before = !answered && step.before ? step.before.map((a, i) => {
      const s = sourcesOf(a, api);
      if (s) return sourceButtons(`before:${i}.`, s, api, {disabled: !heard});
      return `<button class="secondary v4-aid" data-prod="before" data-value="${i}" ${busy || !heard ? 'disabled' : ''}>▶ ${esc(a.label)}</button>`;
    }).join('') : '';
    let listen;
    if (src) {
      const first = !src.parts.some((_, i) => api.heard(sourceName('listen:', i)));
      listen = `${first && !answered ? `<p class="v4-source-hint">${esc(step.listen.hint || 'Послухай кожен приклад — у будь-якому порядку і скільки потрібно.')}</p>` : ''}
        <div class="v4-sources" role="group" aria-label="Приклади для прослуховування">${sourceButtons('listen:', src, api)}</div>`;
    } else {
      const listenLabel = heard ? (step.listen.againLabel || 'Послухати ще раз') : step.listen.label;
      listen = `<button class="${heard ? 'secondary' : 'primary'} pilot-listen" data-prod="listen" ${busy ? 'disabled' : ''}>▶ ${esc(listenLabel)}</button>`;
    }
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label" aria-live="off">${busy ? 'Слухай' : ''}</span></div>
      ${listen}
      <div class="v4-options v4-options-${step.layout || 'row'}" role="group" aria-label="Відповідь">${options}</div>
      ${before ? `<div class="v4-aids">${before}</div>` : ''}`;
  },

  feedback(step, api) {
    const r = api.record;
    if (!r?.resolved) return '';
    const right = String(r.answer) === String(step.answer);
    const text = step.explain?.(api, r) ?? '';
    const after = (step.after || []).map((a, i) => {
      const s = sourcesOf(a, api);
      if (s) return sourceButtons(`after:${i}.`, s, api);
      return `<button class="secondary v4-aid" data-prod="after" data-value="${i}" ${api.busy() ? 'disabled' : ''}>▶ ${esc(a.label)}</button>`;
    }).join('');
    if (step.neutral) return `<div class="v4-feedback-row"><p class="pilot-feedback conclusion">${esc(text)}</p>${after}</div>`;
    return `<div class="v4-feedback-row"><p class="pilot-feedback ${right ? 'positive' : 'coral'}">${right ? '✓ ' : '✕ '}${esc(text)}</p>${after}</div>`;
  },

  graph(step, api, frame) {
    // A part of a split comparison is drawn on the timeline of the whole comparison.
    const part = api.local.part;
    if (frame && part && String(frame.name || '').startsWith(part.group + ':')) {
      const aid = part.group === 'listen' ? step.listen : (part.group === 'before' ? step.before : step.after)?.[part.aid];
      const whole = built(aid.build(api));
      frame = {...frame, name: part.group === 'listen' ? 'listen' : part.group + part.aid, time: frame.time < 0 ? -1 : frame.time + part.start, active: (frame.active || []).map(i => i + part.offset), events: whole.score.events, part: part.start};
    }
    return step.art(api, frame, {answered: Boolean(api.record?.resolved), record: api.record});
  },

  action(name, value, step, api) {
    if (name === 'listen') {
      const {score, marks} = built(step.listen.build(api));
      delete api.local.part;
      api.play(score, {name: 'listen', marks});
      return true;
    }
    if (name === 'source') {
      playSource(value, step, api);
      return true;
    }
    if (name === 'choose') {
      if (!listened(step, api) || api.record?.resolved) return true;
      const correct = String(value) === String(step.answer);
      api.stop();
      delete api.local.playing;
      if (api.graded) api.submit(correct, {answer: value});
      else api.resolve({answer: value, correct});
      api.render();
      return true;
    }
    if (name === 'before' || name === 'after') {
      const aid = (name === 'before' ? step.before : step.after)?.[Number(value)];
      if (!aid) return true;
      if (name === 'before' && aid.assisted) api.markAssisted();
      const {score, marks} = built(aid.build(api));
      delete api.local.part;
      api.play(score, {name: name + value, marks});
      return true;
    }
    return false;
  },

  done(step, api) {
    return Boolean(api.record?.resolved);
  }
};
