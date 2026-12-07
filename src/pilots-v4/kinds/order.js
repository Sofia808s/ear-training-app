/**
 * Put the parts of a melody in order (guided 5.6 D12).
 *
 * 1. «Послухати мелодію» — the whole phrase;
 * 2. each card is listened to on its own («▶ Частина А», «▶ Частина Б»);
 * 3. two taps put the cards into the first and the second place; a tap on a
 *    placed card takes it back; the notes stay hidden, so the choice is made
 *    by ear, not by reading;
 * 4. «Перевірити порядок» shows the notes of both parts in the right order
 *    and offers to hear the phrase assembled from the learner's order.
 *
 * step: {kind: 'order', title, lead, cards: [{label, notes}], answer: [cardIndex, cardIndex], beats}
 */
import {esc} from '../html.js';
import {makeScore, VELOCITY, GATE, DICTATION} from '../music.js';
import {cardsPicture} from '../art/dictation.js';

const T = 60 / DICTATION.bpm;

/** The cards in the given order; each event knows its card and note. */
function cardsScore(cards, order) {
  let at = 0;
  const events = [];
  order.forEach((c, k) => {
    cards[c].notes.forEach((midi, i) => {
      const last = k === order.length - 1 && i === cards[c].notes.length - 1;
      const beats = last ? 2 : 1;
      events.push({at, duration: beats * T * GATE, notes: [midi], velocity: VELOCITY.melody, card: c, index: i});
      at += beats * T;
    });
  });
  return makeScore(events, at + 0.25);
}

function state(api) {
  const l = api.local;
  l.order ??= [];
  return l;
}

export default {
  view(step, api) {
    const l = state(api), busy = api.busy(), checked = Boolean(api.record?.resolved);
    const heardAll = api.heard('whole') && step.cards.every((_, i) => api.heard('card' + i));
    const listen = `<div class="v4-transport">
      <button class="${api.heard('whole') ? 'secondary' : 'primary'}" data-prod="order-whole" ${busy ? 'disabled' : ''}>▶ ${api.heard('whole') ? 'Уся мелодія ще раз' : 'Послухати мелодію'}</button>
      ${api.heard('whole') ? step.cards.map((c, i) => `<button class="${api.heard('card' + i) ? 'secondary' : 'primary'}" data-prod="order-card" data-value="${i}" ${busy ? 'disabled' : ''}>▶ Частина ${esc(c.label)}</button>`).join('') : ''}</div>`;
    if (!heardAll) return `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label" aria-live="off">${busy ? 'Слухай' : ''}</span></div>` + listen;
    const ask = l.order.length === 0 ? 'Що звучить першим?' : l.order.length === 1 ? 'Що звучить далі?' : 'Порядок складено — перевір його.';
    const choose = step.cards.map((c, i) => `<button class="v4-option" data-prod="order-put" data-value="${i}" ${busy || l.order.includes(i) ? 'disabled' : ''}>Частина ${esc(c.label)}${l.order.includes(i) ? `<small>${l.order.indexOf(i) + 1}-а</small>` : ''}</button>`).join('');
    const status = `<div class="v4-listen-status"><span data-listen-label class="v4-listen-label" aria-live="off">${busy ? 'Слухай' : ''}</span></div>`;
    if (checked) return `${status}${listen}<div class="v4-compose-tools"><button class="secondary" data-prod="order-mine" ${busy ? 'disabled' : ''}>▶ Послухати ${api.record.correct ? 'зібрану мелодію' : 'свій порядок'}</button></div>`;
    // The order itself is shown in the picture (first and second place); here are only the choices.
    return `${status}${listen}
      <p class="v4-ask">${ask}</p>
      <div class="v4-options" role="group" aria-label="Частини">${choose}</div>
      <div class="v4-compose-tools"><button class="secondary" data-prod="order-take" data-value="0" ${busy || !l.order.length ? 'disabled' : ''}>Скасувати</button><button class="${l.order.length === 2 ? 'primary' : 'secondary'}" data-prod="order-check" ${busy || l.order.length < 2 ? 'disabled' : ''}>Перевірити порядок</button></div>`;
  },

  feedback(step, api) {
    const r = api.record;
    if (!r?.resolved) return '';
    const [a, b] = step.answer.map(i => step.cards[i].label);
    return r.correct
      ? `<p class="pilot-feedback positive">✓ Спершу частина ${esc(a)}, потім ${esc(b)}. Тепер видно ноти обох частин.</p>`
      : `<p class="pilot-feedback conclusion">Мелодія починається з частини ${esc(a)}, потім звучить ${esc(b)}. Послухай свій порядок — фраза в ньому звучить інакше.</p>`;
  },

  graph(step, api, frame) {
    const l = state(api), checked = Boolean(api.record?.resolved);
    // Before the check the learner's order is shown (labels only); after it, the right order with notes.
    return cardsPicture({cards: step.cards, order: checked ? step.answer : l.order, frame: frame?.name === 'whole' ? null : frame, revealed: checked});
  },

  action(name, value, step, api) {
    const l = state(api);
    if (name === 'order-whole') {
      api.play(cardsScore(step.cards, step.answer), {name: 'whole', keys: false});
      return true;
    }
    if (name === 'order-card') {
      api.play(cardsScore(step.cards, [Number(value)]), {name: 'card' + value, keys: false});
      return true;
    }
    if (name === 'order-put') {
      const i = Number(value);
      if (l.order.length < 2 && !l.order.includes(i)) l.order.push(i);
      api.save();
      api.render();
      return true;
    }
    if (name === 'order-take') {
      l.order = l.order.slice(0, -1);
      api.save();
      api.render();
      return true;
    }
    if (name === 'order-check') {
      if (l.order.length < 2) return true;
      const correct = l.order.every((c, k) => c === step.answer[k]);
      api.resolve({answer: [...l.order], correct});
      api.render();
      return true;
    }
    if (name === 'order-mine') {
      api.play(cardsScore(step.cards, l.order), {name: 'mine', keys: false});
      return true;
    }
    return false;
  },

  done(step, api) {
    return Boolean(api.record?.resolved);
  }
};
