/**
 * Sort fragments into groups (V5 missions such as 3.5 «розсортуй фрази за
 * ладом»). Every fragment is its own stable listening button; next to it two
 * (or three) group buttons. One tap places the fragment into a group, a tap on
 * another group moves it; nothing sounds on placing. The placement is an
 * editable record, so the check is explicit: «Перевірити» appears when every
 * fragment was heard and placed. The first check is the graded answer; after
 * it every row shows ✓ or × and the explanation; listening stays possible.
 *
 * step: {
 *   kind: 'sort', title, lead,
 *   items: [{id, label, build(api) → score}],
 *   groups: [{id, label}],
 *   answer: {itemId: groupId},
 *   explain(api, result) → text,
 *   picture(api, frame, {placed, result, playing}) → svg
 * }
 */
import {esc} from '../html.js';

function state(api) {
  const l = api.local;
  l.placed ??= {};
  return l;
}

const heardAll = (step, api) => step.items.every(it => api.heard('item:' + it.id));
const placedAll = (step, l) => step.items.every(it => l.placed[it.id]);

export default {
  view(step, api) {
    const l = state(api), busy = api.busy();
    const result = l.result ?? null;
    const rows = step.items.map(it => {
      const on = busy && l.playing === it.id;
      const mark = result ? (result.rows[it.id] ? 'is-right' : 'is-wrong') : '';
      const groups = step.groups.map(g => {
        const chosen = l.placed[it.id] === g.id;
        return `<button class="secondary v5-sort-group ${chosen ? 'is-selected' : ''}" data-prod="sort-place" data-value="${esc(it.id + '|' + g.id)}" aria-pressed="${chosen}" ${result || !api.heard('item:' + it.id) ? 'disabled' : ''}>${esc(g.label)}</button>`;
      }).join('');
      const verdict = result ? `<span class="v5-sort-mark" aria-label="${result.rows[it.id] ? 'правильно' : 'неправильно'}">${result.rows[it.id] ? '✓' : '×'}</span>` : '';
      return `<div class="v5-sort-row ${mark}" role="group" aria-label="${esc(it.label)}">
        <button class="secondary v4-source ${on ? 'is-playing' : ''} ${api.heard('item:' + it.id) ? 'is-heard' : ''}" data-prod="sort-listen" data-value="${esc(it.id)}" aria-pressed="${on}">▶ ${esc(it.label)}</button>
        <div class="v5-sort-groups">${groups}</div>${verdict}</div>`;
    }).join('');
    const canCheck = !result && heardAll(step, api) && placedAll(step, l);
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
      <div class="v5-sort">${rows}</div>
      ${result ? '' : `<div class="v5-actions"><button class="${canCheck ? 'primary' : 'secondary'}" data-prod="sort-check" ${canCheck ? '' : 'disabled'}>Перевірити</button></div>`}`;
  },

  feedback(step, api) {
    const l = state(api);
    if (!l.result) {
      if (!heardAll(step, api)) return `<p class="pilot-feedback conclusion">${esc(step.hint ?? 'Послухай кожен фрагмент, потім розклади їх по групах.')}</p>`;
      return '';
    }
    const text = step.explain?.(api, l.result) ?? (l.result.correct ? 'Усе розкладено правильно.' : `Правильно ${l.result.right} із ${l.result.total}.`);
    return `<p class="pilot-feedback ${l.result.correct ? 'positive' : 'coral'}">${l.result.correct ? '✓ ' : ''}${esc(text)}</p>`;
  },

  graph(step, api, frame) {
    const l = state(api);
    return step.picture ? step.picture(api, frame, {placed: l.placed, result: l.result ?? null, playing: api.busy() ? l.playing : null}) : '';
  },

  action(name, value, step, api) {
    const l = state(api);
    if (name === 'sort-listen') {
      const it = step.items.find(x => x.id === value);
      if (!it) return true;
      l.playing = it.id;
      api.play(it.build(api), {name: 'item:' + it.id, onDone() { api.render(); }});
      return true;
    }
    if (name === 'sort-place') {
      if (l.result) return true;
      const [id, group] = String(value).split('|');
      if (!api.heard('item:' + id)) return true;
      l.placed[id] = group;
      api.save();
      api.render();
      return true;
    }
    if (name === 'sort-check') {
      if (l.result || !heardAll(step, api) || !placedAll(step, l)) return true;
      api.stop();
      const rows = Object.fromEntries(step.items.map(it => [it.id, l.placed[it.id] === step.answer[it.id]]));
      const right = Object.values(rows).filter(Boolean).length;
      l.result = {rows, right, total: step.items.length, correct: right === step.items.length};
      const answer = step.items.map(it => `${it.id}:${l.placed[it.id]}`).join(',');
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
