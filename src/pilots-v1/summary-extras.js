// Lesson summary additions for the five pilots: what the learner can now hear, the real piece
// of the lesson (opens its page in «Відкриття»), and the lesson medallion as a collectible.
// No new scoring: XP stays +40/+10/+0 and is computed elsewhere; nothing here claims mastery.

import {lessonMedallion} from '../design/medallions.js';
import {COURSE} from '../design/tokens.js';
import {objectFamily} from '../stage03/themes.js';
import {PIECES} from '../explore/catalog.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export const TAKEAWAYS = Object.freeze({
  'feel-pulse': [
    'Пульс — рівні долі, на які спирається музика.',
    'Темп — це тривалість однієї долі: що швидший темп, то коротша доля.',
    'Ритм змінюється, а пульс під ним залишається рівним.'
  ],
  thirds: [
    'Терція — відстань між двома конкретними звуками через один ступінь.',
    'Велика терція на півтон ширша за малу: слухай саме відстань між звуками.',
    'Якість терції не залежить від висоти й від того, звучать звуки по черзі чи разом.'
  ],
  tonic: [
    'Тоніка — найстійкіший звук тональності, до якого повертається фраза.',
    'Тоніка — не обов’язково остання чи найнижча нота: її визначає музичний контекст.',
    'У новій тональності тоніка інша, а відчуття повернення — те саме.'
  ],
  'chord-inversions': [
    'Обернення — той самий акорд з іншим звуком у басі.',
    'Основний вигляд звучить найстійкіше, секстакорд — легше й рухливіше, квартсекстакорд — найменш стійко.',
    'Бас — найнижчий реальний звук, а не завжди основний тон акорду.'
  ],
  'melodic-dictation': [
    'Спершу слухай фразу цілком, потім її напрямок, потім кожен звук від попереднього.',
    'Відома перша нота — опора для всіх наступних.',
    'Перевіряй запис: програй його й порівняй із почутою мелодією.'
  ]
});

export function lessonPiece(id) {
  return PIECES.find(p => p.excerpt && p.lessons.includes(id)) || null;
}

/** HTML block placed in the summary between the result and the actions. */
export function summaryExtras(lesson) {
  const id = lesson.id, takeaways = TAKEAWAYS[id] || [], piece = lessonPiece(id);
  const colors = COURSE[lesson.level] || COURSE[1];
  const medal = lessonMedallion(objectFamily(lesson), 'reward-' + id, colors, id);
  const pieceLink = piece
    ? `<a class="summary-piece" href="#explore/${encodeURIComponent('piece:' + piece.id)}"><small>Музика уроку</small><strong>${esc(piece.title)}</strong><span>${esc(piece.author)} · послухати в «Відкритті»</span></a>`
    : '';
  return `<section class="summary-extras" aria-label="Що ти тепер чуєш">
    <div class="summary-reward"><div class="summary-medal">${medal}</div><p><strong>Медальйон уроку</strong><span>Він тепер у твоїй колекції в профілі.</span></p></div>
    ${takeaways.length ? `<div class="summary-takeaways"><h2>Що ти тепер чуєш</h2><ul>${takeaways.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${pieceLink}
  </section>`;
}
