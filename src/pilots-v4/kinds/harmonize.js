/**
 * Build a chord sequence from function cards T / S / D (V5 lessons 4.7, 4.8:
 * «склади прогресію з карток», «закінчи п'єсу», «гармонізуй мелодію»).
 * A creative step, never a test: nothing is right or wrong, the explanation
 * describes what the learner built (where it ends, what it sounds like).
 *
 * 1. every slot is a column of cards; one tap puts a card into the slot and
 *    plays that chord (with its melody note, when the step has a melody);
 *    another tap changes it; nothing else moves;
 * 2. «▶ Послухати мою послідовність» appears when every slot is filled and
 *    plays the whole; after it the explanation appears under the rail;
 * 3. cards can still be changed and the result heard again; the step resolves
 *    after the first full listening.
 *
 * step: {
 *   kind: 'harmonize', title, lead, hint,
 *   cards: {id: {label, sub}},
 *   slots: [{label, cards: [id], fixed?: id}],
 *   melody?: {label, build(api) → score},   — heard before the cards (optional)
 *   preview(api, slotIndex, cardId) → score, build(api, picks) → score,
 *   explain(api, picks) → text,
 *   picture(api, frame, {picks, listened, playing}) → svg
 * }
 */
import {esc} from '../html.js';

function state(api, step) {
  const l = api.local;
  l.picks ??= step.slots.map(s => s.fixed ?? null);
  return l;
}

const filled = l => l.picks.every(p => p !== null && p !== undefined);
const melodyHeard = (step, api) => !step.melody || api.heard('melody');

export default {
  view(step, api) {
    const l = state(api, step), busy = api.busy();
    const dis = busy ? 'disabled' : '';
    const ready = melodyHeard(step, api);
    const melody = step.melody
      ? `<div class="v5-actions"><button class="${ready ? 'secondary' : 'primary'} v4-source ${busy && l.playing === 'melody' ? 'is-playing' : ''}" data-prod="harm-melody" ${dis}>▶ ${esc(step.melody.label ?? 'Послухати мелодію')}</button></div>`
      : '';
    const slots = step.slots.map((s, i) => {
      const cards = s.cards.map(id => {
        const c = step.cards[id];
        const on = l.picks[i] === id;
        const locked = s.fixed !== undefined || !ready;
        return `<button class="v4-option v5-harm-card ${on ? 'is-chosen' : ''}" data-prod="harm-pick" data-value="${esc(i + '|' + id)}" aria-pressed="${on}" ${locked || busy ? 'disabled' : ''}>${esc(c.label)}${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</button>`;
      }).join('');
      return `<div class="v5-harm-slot ${l.picks[i] !== null ? 'is-filled' : ''}" role="group" aria-label="${esc(s.label)}"><span class="v5-harm-label">${esc(s.label)}</span><div class="v5-harm-cards">${cards}</div></div>`;
    }).join('');
    const all = filled(l);
    const heardAll = l.heard?.join() === l.picks.join();
    return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label">${busy ? 'Слухай' : ''}</span></div>
      ${melody}
      <div class="v5-harm">${slots}</div>
      <div class="v5-actions"><button class="${all && !heardAll ? 'primary' : 'secondary'}" data-prod="harm-play" ${all && !busy ? '' : 'disabled'}>▶ ${heardAll ? 'Послухати ще раз' : 'Послухати мою послідовність'}</button></div>`;
  },

  feedback(step, api) {
    const l = state(api, step);
    if (!melodyHeard(step, api)) return `<p class="pilot-feedback conclusion">${esc(step.melody.hint ?? 'Спершу послухай мелодію.')}</p>`;
    if (!api.record?.resolved) return `<p class="pilot-feedback conclusion">${esc(step.hint ?? 'Обери картку для кожного місця. Кожна картка звучить одразу.')}</p>`;
    if (l.heard?.join() !== l.picks.join()) return '<p class="pilot-feedback conclusion">Послідовність змінилася. Послухай її повністю.</p>';
    return `<p class="pilot-feedback conclusion">${esc(step.explain(api, l.heard))}</p>`;
  },

  graph(step, api, frame) {
    const l = state(api, step);
    // A single previewed chord does not move the picture; the melody and the whole sequence do.
    const playing = api.busy() ? l.playing : null;
    return step.picture(api, playing === 'pick' ? null : frame, {picks: l.picks, listened: Boolean(api.record?.resolved), playing});
  },

  action(name, value, step, api) {
    const l = state(api, step);
    if (name === 'harm-melody') {
      if (!step.melody) return true;
      l.playing = 'melody';
      api.play(step.melody.build(api), {name: 'melody'});
      return true;
    }
    if (name === 'harm-pick') {
      const [i, id] = String(value).split('|');
      const slot = step.slots[Number(i)];
      if (!slot || slot.fixed !== undefined || !slot.cards.includes(id) || !melodyHeard(step, api)) return true;
      l.picks[Number(i)] = id;
      l.playing = 'pick';
      api.save();
      api.play(step.preview(api, Number(i), id), {name: 'pick', count: false});
      return true;
    }
    if (name === 'harm-play') {
      if (!filled(l)) return true;
      l.playing = 'result';
      const picks = [...l.picks];
      api.play(step.build(api, picks), {name: 'result', onDone() {
        l.heard = picks;
        api.resolve({created: true, picks: [...l.picks]});
      }});
      return true;
    }
    return false;
  },

  done(step, api) {
    return Boolean(api.record?.resolved);
  }
};
