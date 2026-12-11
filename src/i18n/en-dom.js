// English layer (FINAL V8). The interface is written in Ukrainian across many components; when the
// learner chooses English, this layer translates the rendered interface text, aria labels,
// placeholders, titles and alt texts with the dictionary in en-ui.js and a set of patterns for
// numbers and composed labels. Text it does not know stays Ukrainian (lesson stories and task
// texts, which need the author's review) — it never shows keys or empty strings.
import {EN_EXACT, NOTE_NAMES} from './en-ui.js';

export const LANGUAGE_KEY = 'ear-training-language-v1';
const CYR = /[А-Яа-яЇїІіЄєҐґ]/;
const exact = new Map(Object.entries(EN_EXACT));
const extra = {
  'Серія:': 'Streak:', 'Мета дня:': 'Daily goal:', 'виконано!': 'done!', '· Мета дня:': '· Daily goal:', 'Перемог сьогодні:': 'Wins today:',
  'Етап': 'Stage', 'Знайомство': 'Getting started'
};
for (const [k, v] of Object.entries(extra)) if (!exact.has(k)) exact.set(k, v);

const plural = (n, one, many) => `${n} ${Number(n) === 1 ? one : many}`;
const tr = s => translate(s) ?? s;
const NOTE_RE = /(До|Ре|Мі|Фа|Соль|Ля|Сі)(?=[♯♭\d\s(),.→–\-:/]|$)/g;

/** Strings that are only note names, octave numbers, arrows and key letters: «До4 (C), клавіша A» → «C4, key A». */
function notes(s) {
  const stripped = s.replace(NOTE_RE, '').replace(/клавіша/g, '').replace(/Стисни:?/g, '');
  if (CYR.test(stripped)) return null;
  return s.replace(/(До|Ре|Мі|Фа|Соль|Ля|Сі)([♯♭]?)(\d?) \(([A-G][♯♭]?)\)/g, (m, n, acc, oct) => NOTE_NAMES[n] + acc + oct)
    .replace(NOTE_RE, n => NOTE_NAMES[n]).replace(/клавіша/g, 'key').replace(/Стисни:?/g, 'Squeeze:');
}

const PATTERNS = [
  [/^(\d+) із (\d+)$/, (m, a, b) => `${a} of ${b}`],
  [/^(\d+) із (\d+) уроків$/, (m, a, b) => `${a} of ${b} lessons`],
  [/^(\d+) із (\d+) завершено$/, (m, a, b) => `${a} of ${b} completed`],
  [/^(\d+) із (\d+) секунд$/, (m, a, b) => `${a} of ${b} seconds`],
  [/^(\d+) \/ (\d+) хв$/, (m, a, b) => `${a} / ${b} min`],
  [/^(\d+) \/ (\d+) с$/, (m, a, b) => `${a} / ${b} s`],
  [/^(\d+):(\d\d) з (\d+):(\d\d)$/, (m, a, b, c, d) => `${a}:${b} of ${c}:${d}`],
  [/^(\d+) (?:правило|правила|правил) відкрито$/, (m, n) => plural(n, 'rule opened', 'rules opened')],
  [/^\+(\d+) (?:правило|правила|правил)$/, (m, n) => `+${plural(n, 'rule', 'rules')}`],
  [/^\+(\d+) (?:правило|правила|правил) у Скарбничці знань$/, (m, n) => `+${plural(n, 'rule', 'rules')} in the Knowledge chest`],
  [/^(\d+) дн\.$/, (m, n) => `${n} d`],
  [/^Серія: (\d+) дн\.$/, (m, n) => `Streak: ${n} d`],
  [/^Серія: (\d+) дн\. Один урок або гра — і вона триває\.$/, (m, n) => `Streak: ${n} d. One lesson or game keeps it going.`],
  [/^(Відкриття|Завдання|Раунд|Крок|Загадка|Діалог|Приклад|Вечір) (\d+) із (\d+)$/, (m, w, a, b) => `${{Відкриття: 'Discovery', Завдання: 'Task', Раунд: 'Round', Крок: 'Step', Загадка: 'Riddle', Діалог: 'Dialogue', Приклад: 'Example', Вечір: 'Evening'}[w]} ${a} of ${b}`],
  [/^▶ Загадка (\d+) із (\d+)$/, (m, a, b) => `▶ Riddle ${a} of ${b}`],
  [/^Етап (\d+) із (\d+)$/, (m, a, b) => `Stage ${a} of ${b}`],
  [/^Етап (\d+) · (.+)$/, (m, a, rest) => `Stage ${a} · ${tr(rest)}`],
  [/^Знайомство · (\d+) \/ (\d+)$/, (m, a, b) => `Getting started · ${a} / ${b}`],
  [/^(\d+(?:\.\d+)?)\. (.+?)\. (Закрито|Рекомендовано|Відкрито|Завершено|Зараз тут|Наступний|Продовжити|Пройдено|Почати)\.$/, (m, n, t, st) => `${n}. ${tr(t)}. ${tr(st)}.`],
  [/^Курс (\d+)\. (.+?)\. (\d+) із (\d+) уроків\.( Зараз тут\.)?$/, (m, n, t, a, b, here) => `Course ${n}. ${tr(t)}. ${a} of ${b} lessons.${here ? ' You are here.' : ''}`],
  [/^Курс (\d+)$/, (m, n) => `Course ${n}`],
  [/^Курс (\d+)\. (.+)$/, (m, n, rest) => `Course ${n}. ${tr(rest)}`],
  [/^(?:КУРС|Курс) (\d+) · (.+)$/, (m, n, rest) => `Course ${n} · ${tr(rest)}`],
  [/^Курс (\d+): перший урок$/, (m, n) => `Course ${n}: first lesson`],
  [/^Курс (\d+) завершено$/, (m, n) => `Course ${n} completed`],
  [/^(Звук|Картка|Перехід|Голос|Варіант|Такт) (\d+)$/, (m, w, n) => `${{Звук: 'Note', Картка: 'Card', Перехід: 'Step', Голос: 'Voice', Варіант: 'Option', Такт: 'Bar'}[w]} ${n}`],
  [/^▶ Варіант (\d+)$/, (m, n) => `▶ Option ${n}`],
  [/^Комірка (\d+): порожня$/, (m, n) => `Cell ${n}: empty`],
  [/^Перехід (\d+): порожньо\. Натисни, щоб змінити$/, (m, n) => `Step ${n}: empty. Press to change`],
  [/^Вісімка (\d+), доля (\d+)(, друга половина)?$/, (m, a, b, half) => `Eighth ${a}, beat ${b}${half ? ', second half' : ''}`],
  [/^Доля (\d+)(, друга половина)?: (звук|тиша)$/, (m, a, half, w) => `Beat ${a}${half ? ', second half' : ''}: ${w === 'звук' ? 'sound' : 'silence'}`],
  [/^(Відкрити твір|Додати до обраного|Прибрати з обраного|Поступ досягнення|Потренувати цю навичку|Почати|Відкрити|Слухати): (.+)$/, (m, w, rest) => `${{'Відкрити твір': 'Open the work', 'Додати до обраного': 'Add to favourites', 'Прибрати з обраного': 'Remove from favourites', 'Поступ досягнення': 'Achievement progress', 'Потренувати цю навичку': 'Train this skill', Почати: 'Start', Відкрити: 'Open', Слухати: 'Listen'}[w]}: ${tr(rest)}`],
  [/^Ще закрито: (\d+) із (\d+)$/, (m, a, b) => `Still locked: ${a} of ${b}`],
  [/^Творів: (\d+)$/, (m, n) => `Works: ${n}`],
  [/^Ходів: (\d+) · пар знайдено: (\d+) із (\d+)$/, (m, a, b, c) => `Moves: ${a} · pairs found: ${b} of ${c}`],
  [/^Фестиваль триває · Залишилось (\d+) (?:день|дні|днів) \(до 7 січня\)(.*)$/, (m, n, rest) => `The festival is on · ${plural(n, 'day', 'days')} left (until 7 January)${rest ? '. ' + tr(rest.replace(/^\.\s*/, '')) : ''}`],
  [/^Зіграно дій: (\d+) із (\d+)$/, (m, a, b) => `Acts played: ${a} of ${b}`],
  [/^Останній день \(7 січня\)$/, () => 'The last day (7 January)'],
  [/^Фестиваль завершився$/, () => 'The festival has ended'],
  [/^Фестиваль скоро · з (.+)$/, (m, d) => `The festival is coming · from ${d}`],
  [/^Зірка мандрівки: променів (\d+) із 8$/, (m, n) => `Journey star: ${n} of 8 rays`],
  [/^Променів: (\d+) із 8$/, (m, n) => `Rays: ${n} of 8`],
  [/^Різдвяна зірка: засвічено променів (\d+) із 8$/, (m, n) => `Christmas star: ${n} of 8 rays lit`],
  [/^Роль: (.+) · змінити$/, (m, r) => `Role: ${tr(r)} · change`],
  [/^Сцена (\d+)$/, (m, n) => `Scene ${n}`],
  [/^Сцена (\d+) · (\d+) із (\d+)$/, (m, n, a, b) => `Scene ${n} · ${a} of ${b}`],
  [/^Сцена (\d+) · (.+)$/, (m, n, r) => `Scene ${n} · ${tr(r)}`],
  [/^Днів репетицій: (\d+)$/, (m, n) => `Rehearsal days: ${n}`],
  [/^Щоденна святкова репетиція · виклик (\d+)(?: · зіграно сьогодні: (\d+))?$/, (m, a, b) => `Daily festive rehearsal · challenge ${a}${b ? ` · played today: ${b}` : ''}`],
  [/^Засвічено дій: (\d+) із (\d+)\. (.+)$/, (m, a, b) => `Acts lit: ${a} of ${b}. Every act you play lights a ray of the star; after the final encore the award moves to your profile.`],
  [/^Мета дня: (\d+) \/ (\d+) хв$/, (m, a, b) => `Daily goal: ${a} / ${b} min`],
  [/^(.+) · Мета дня: (.+)$/, (m, g, rest) => `${tr(g)} · Daily goal: ${tr(rest)}`],
  [/^(\d+) \/ 5 хв$/, (m, a) => `${a} / 5 min`],
  [/^Перемог сьогодні: (\d+)$/, (m, n) => `Wins today: ${n}`],
  [/^(Уроки|Ігри|Тренажер|Фестиваль) · (<1|\d+) хв$/, (m, w, n) => `${tr(w)} · ${n} min`],
  [/^Рівень: (.+)$/, (m, r) => `Level: ${tr(r)}`],
  [/^Темп: (\d+) уд\.\/хв$/, (m, n) => `Tempo: ${n} bpm`],
  [/^Залишити роль «(.+)»$/, (m, r) => `Keep the role “${tr(r)}”`],
  [/^Пропущено ударів: (\d+)\. $/, (m, n) => `Missed strikes: ${n}. `],
  [/^Зайвих ударів: (\d+)\. $/, (m, n) => `Extra strikes: ${n}. `],
  [/^Кожен завершений урок залишає медальйон із власною нотною прикметою\. Зібрано (\d+) із (\d+)\.$/, (m, a, b) => `Every completed lesson leaves a medallion with its own musical sign. Collected: ${a} of ${b}.`],
  [/^(\d+) (?:правило|правила|правил)$/, (m, n) => plural(n, 'rule', 'rules')],
  [/^Потренувати цю навичку$/, () => 'Train this skill'],
  [/^(\d+) хв$/, (m, n) => `${n} min`],
  [/^(\d+) (уроків|уроки|урок)$/, (m, n) => plural(n, 'lesson', 'lessons')]
];

// ───────── Content dictionary (FINAL V9): lessons, works, festival, onboarding ─────────
// Entries are [Ukrainian, English]. A Ukrainian key may hold `${…}` places (as written in the
// source); its English uses {1}, {2}… in the order of those places, and each captured piece is
// translated again. Numbers never need their own entries: «Етап 3 із 5» finds «Етап # із #».
const content = new Map();
const numeric = new Map();
const templates = [];
const squash = s => s.replace(/\s+/g, ' ').trim();
const NUM = /\d+(?:[.,]\d+)?/g;
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function addContent(entries) {
  for (const [ukRaw, en] of entries) {
    const uk = squash(ukRaw);
    if (!uk || typeof en !== 'string') continue;
    if (uk.includes('${')) {
      const parts = uk.split(/\$\{[^}]*\}/);
      if (parts.length < 2) continue;
      const re = new RegExp('^' + parts.map(p => escapeRe(p).replace(/ /g, '\\s*')).join('(.+?)') + '$', 's');
      templates.push({re, en, weight: parts.join('').length});
      continue;
    }
    if (!content.has(uk)) content.set(uk, en);
    if (NUM.test(uk)) { NUM.lastIndex = 0; numeric.set(uk.replace(NUM, '#'), en); }
    NUM.lastIndex = 0;
  }
  templates.sort((a, b) => b.weight - a.weight);
}
function fromContent(s) {
  if (content.has(s)) return content.get(s);
  const nums = s.match(NUM);
  if (nums) {
    const en = numeric.get(s.replace(NUM, '#'));
    if (en) { let k = 0; return en.replace(NUM, () => nums[k++] ?? ''); }
  }
  for (const t of templates) {
    const m = s.match(t.re);
    if (!m) continue;
    return t.en.replace(/\{(\d)\}/g, (x, i) => { const v = m[Number(i)] ?? ''; return translate(v)?.trim() ?? v; });
  }
  return null;
}

export function translate(raw) {
  if (typeof raw !== 'string' || !CYR.test(raw)) return null;
  const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0], s = squash(raw);
  const wrap = v => lead + v + tail;
  if (exact.has(s)) return wrap(exact.get(s));
  const c = fromContent(s);
  if (c !== null) return wrap(c);
  for (const [re, fn] of PATTERNS) {
    const m = s.match(re);
    if (m) return wrap(fn(...m));
  }
  const n = notes(s);
  if (n !== null) return wrap(n);
  if (s.includes(' · ')) {
    const parts = s.split(' · ');
    const out = parts.map(p => (exact.has(p) ? exact.get(p) : translate(p)?.trim() ?? null));
    if (out.every(Boolean)) return wrap(out.join(' · '));
  }
  // A text of several sentences that is not known whole is translated sentence by sentence.
  const sentences = s.match(/[^.!?…]+[.!?…]+["»”]?|[^.!?…]+$/g);
  if (sentences && sentences.length > 1) {
    const out = sentences.map(x => { const t = x.trim(); return CYR.test(t) ? (exact.get(t) ?? fromContent(t)) : t; });
    if (out.every(x => x !== null && x !== undefined)) return wrap(out.join(' '));
  }
  if (/^[▶↺←→✓] /.test(s)) { const t = translate(s.slice(2)); if (t) return wrap(s.slice(0, 2) + t.trim()); }
  if (/^« ?(.+?) ?»$/.test(s)) { const t = translate(s.slice(1, -1)); if (t) return wrap('“' + t.trim() + '”'); }
  const colon = s.match(/^([^:]{2,60}): (.+)$/);
  if (colon) { const a = translate(colon[1]), b = translate(colon[2]); if (a && b) return wrap(`${a.trim()}: ${b.trim()}`); }
  return null;
}

const ATTRS = ['aria-label', 'placeholder', 'title', 'alt', 'aria-valuetext'];

// What the layer wrote into a text node, and the Ukrainian it came from: when the app changes the
// node again, the new value is the source; when the value is still ours, the source is remembered.
const written = new WeakMap();
const source = new WeakMap();
function sourceOf(node) {
  if (written.get(node) === node.nodeValue && source.has(node)) return source.get(node);
  source.set(node, node.nodeValue);
  return node.nodeValue;
}
function write(node, value, from) {
  source.set(node, from);
  written.set(node, value);
  if (node.nodeValue !== value) node.nodeValue = value;
}

/**
 * React renders «Фраза з {n} звуків» as three text nodes. When an element holds only text nodes
 * and they are not all translated one by one, the joined sentence is translated and written into
 * the first node (the others are emptied); the sources stay remembered for the next update.
 */
function translateJoined(el) {
  if (!el || el.nodeType !== 1 || el.childNodes.length < 2 || el.closest('script,style,[data-no-translate]')) return false;
  const nodes = [...el.childNodes];
  if (!nodes.every(n => n.nodeType === 3)) return false;
  const parts = nodes.map(sourceOf);
  const joined = parts.join('');
  if (!CYR.test(joined)) return false;
  const v = translate(joined);
  if (v === null) return false;
  nodes.forEach((n, i) => write(n, i === 0 ? v : '', parts[i]));
  return true;
}

function translateText(node) {
  const p = node.parentElement;
  if (!p || p.closest('script,style,[data-no-translate]')) return;
  if (p.childNodes.length > 1 && translateJoined(p)) return;
  const from = sourceOf(node);
  const v = translate(from);
  if (v !== null) write(node, v, from);
}

function translateNode(node) {
  if (node.nodeType === 3) { translateText(node); return; }
  if (node.nodeType !== 1 || node.closest?.('[data-no-translate]')) return;
  for (const a of ATTRS) {
    const value = node.getAttribute(a);
    if (value) { const v = translate(value); if (v !== null && v !== value) node.setAttribute(a, v); }
  }
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n;
  while ((n = walker.nextNode())) {
    if (n.nodeType === 3) translateText(n);
    else for (const a of ATTRS) { const value = n.getAttribute(a); if (value && CYR.test(value)) { const v = translate(value); if (v !== null && v !== value) n.setAttribute(a, v); } }
  }
}

let observer = null;
/** Starts the English layer on the whole document (once). */
export function startEnglish(root = document.body) {
  if (observer || typeof MutationObserver === 'undefined') return;
  document.documentElement.lang = 'en';
  translateNode(root);
  const title = translate(document.title); if (title) document.title = title;
  observer = new MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'characterData') translateNode(r.target);
      else if (r.type === 'attributes') translateNode(r.target);
      else r.addedNodes.forEach(translateNode);
    }
  });
  observer.observe(root, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS});
}

/** Runs the layer over the whole page again (after the content dictionary has arrived). */
export function retranslate(root = document.body) { if (observer) translateNode(root); }

export function storedLanguage() {
  try { return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'uk'; } catch { return 'uk'; }
}

/** Changes the language and reloads, so every screen is drawn in it from the start. */
export function chooseLanguage(lang) {
  try { localStorage.setItem(LANGUAGE_KEY, lang === 'en' ? 'en' : 'uk'); } catch { /* private mode */ }
  location.reload();
}
