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
  [/^(\d+:\d\d) \/ (\d+:\d\d) · ще (\d+) с$/, (m, a, b, n) => `${a} / ${b} · ${n} s left`],
  [/^Готово до роботи без інтернету: інтерфейс і всі (\d+) звуків фортепіано збережено\.$/, (m, n) => `Ready to work offline: the interface and all ${n} piano sounds are saved.`],
  [/^Інтерфейс збережено для роботи без інтернету\. Звуків фортепіано в пам’яті: (\d+) із (\d+); решта збережеться, коли прозвучить уперше\.$/, (m, a, b) => `The interface is saved for offline use. Piano sounds in memory: ${a} of ${b}; the rest are saved the first time they play.`],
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
// Labels lower-cased in code («сопрано і альт») are found through their capitalised entries.
const lowered = new Map();
const squash = s => s.replace(/\s+/g, ' ').trim();
const NUM = /\d+(?:[.,]\d+)?/g;
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// «${f(x, {octave: false})} мажор»: a placeholder may hold its own braces, so they are counted.
function templateParts(uk) {
  const parts = []; let cur = '', i = 0;
  while (i < uk.length) {
    if (uk[i] === '$' && uk[i + 1] === '{') {
      let level = 1, j = i + 2;
      while (j < uk.length && level) { if (uk[j] === '{') level++; else if (uk[j] === '}') level--; j++; }
      parts.push(cur); cur = ''; i = j; continue;
    }
    cur += uk[i++];
  }
  parts.push(cur);
  return parts;
}
export function addContent(entries) {
  for (const [ukRaw, en] of entries) {
    const uk = squash(ukRaw);
    if (!uk || typeof en !== 'string') continue;
    if (uk.includes('${')) {
      const parts = templateParts(uk);
      // A template must carry its own words: «${a} ${b}» would match any text at all.
      if (parts.length < 2 || !CYR.test(parts.join(''))) continue;
      const re = new RegExp('^' + parts.map(p => escapeRe(p).replace(/ /g, '\\s+')).join('(.+?)') + '$', 's');
      // A greedy twin for neighbouring placeholders: «${назва} ${напрям}» splits «мала терція вгору» right.
      const greedy = new RegExp('^' + parts.map(p => escapeRe(p).replace(/ /g, '\\s+')).join('(.+)') + '$', 's');
      templates.push({re, greedy, en, weight: parts.join('').length});
      continue;
    }
    if (!content.has(uk)) content.set(uk, en);
    const low = uk.toLocaleLowerCase('uk');
    if (!lowered.has(low)) lowered.set(low, en);
    addNumeric(uk, en);
  }
  templates.sort((a, b) => b.weight - a.weight);
}
// «Нагадувати про 5 хвилин музики» also serves 10 and 15: the numbers are put back in order. Only
// pairs with the same count of numbers on both sides qualify, so a number never lands in a wrong place.
function addNumeric(uk, en) {
  const a = uk.match(NUM), b = en.match(NUM);
  if (a && b && a.length === b.length && !numeric.has(uk.replace(NUM, '#'))) numeric.set(uk.replace(NUM, '#'), en);
}
for (const [uk, en] of exact) addNumeric(squash(uk), en);
let depth = 0;
function fromContent(s) {
  if (content.has(s)) return content.get(s);
  if (s[0] !== s[0].toLocaleUpperCase('uk') && lowered.has(s)) {
    const en = lowered.get(s);
    return /^[A-Z][a-z]/.test(en) ? en[0].toLowerCase() + en.slice(1) : en;
  }
  const low = s.toLocaleLowerCase('uk');
  if (low !== s && lowered.has(low)) { const en = lowered.get(low); return en[0].toUpperCase() + en.slice(1); }
  const nums = s.match(NUM);
  if (nums) {
    const en = numeric.get(s.replace(NUM, '#'));
    if (en) { let k = 0; return en.replace(NUM, () => nums[k++] ?? ''); }
  }
  // A template counts only when every Ukrainian piece it captured can itself be translated:
  // «${a} від ${b}» must not swallow «Мелодичне відлуння».
  for (const t of templates) {
    if (depth > 4) break;
    for (const re of [t.re, t.greedy]) {
      const m = s.match(re);
      if (!m) break;
      depth++;
      try {
        const caps = m.slice(1).map(v => (v === s ? null : CYR.test(v) ? translate(v)?.trim() ?? null : v));
        if (!caps.some(v => v === null)) return t.en.replace(/\{(\d)\}/g, (x, i) => caps[Number(i) - 1] ?? '');
      } finally { depth--; }
      if (m.length < 3) break;
    }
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
    const out = parts.map(p => (!CYR.test(p) ? p : exact.has(p) ? exact.get(p) : translate(p)?.trim() ?? null));
    if (out.every(Boolean)) return wrap(out.join(' · '));
  }
  // A text of several sentences that is not known whole: a known head and a known rest
  // («До мажор.» + «Каденція, зворот 1–3–5–8, потім звук. Сходинки видно.»).
  const sentences = s.match(/[^.!?…]+[.!?…]+["»”]?|[^.!?…]+$/g);
  if (sentences && sentences.length > 1 && depth < 4) {
    depth++;
    try {
      for (let k = 1; k < sentences.length; k++) {
        const head = sentences.slice(0, k).join('').trim(), rest = sentences.slice(k).join('').trim();
        const a = CYR.test(head) ? translate(head)?.trim() : head;
        if (!a) continue;
        const b = CYR.test(rest) ? translate(rest)?.trim() : rest;
        if (b) return wrap(a + ' ' + b);
      }
    } finally { depth--; }
  }
  // A known phrase with its final full stop or question mark: «До мажор.»
  const end = s.match(/^(.+?)([.?!:])$/);
  if (end && sentences?.length === 1 && depth < 6) {
    depth++;
    try { const t = translate(end[1]); if (t) return wrap(t.trim().replace(/[.?!:]$/, '') + end[2]); } finally { depth--; }
  }
  // Separators in front of a phrase: «· Послухай і спробуй», «+ Додати звук».
  const lead2 = s.match(/^([·+] )(.+)$/);
  if (lead2) { const t = translate(lead2[2]); if (t) return wrap(lead2[1] + t.trim()); }
  if (/^[▶↺←→✓] /.test(s)) { const t = translate(s.slice(2)); if (t) return wrap(s.slice(0, 2) + t.trim()); }
  if (/^« ?(.+?) ?»$/.test(s)) { const t = translate(s.slice(1, -1)); if (t) return wrap('“' + t.trim() + '”'); }
  const colon = s.match(/^([^:]{2,60}): (.+)$/);
  if (colon) {
    // A part without Ukrainian (note names such as «C4, E4, G4») stays as it is.
    const side = x => (CYR.test(x) ? translate(x)?.trim() ?? null : x);
    const a = side(colon[1]), b = side(colon[2]);
    if (a && b) return wrap(`${a}: ${b}`);
  }
  // A numbered label («2. Почуй нові голоси — зараз») keeps its number.
  const numbered = s.match(/^(\d+)\. (.+)$/);
  if (numbered) { const t = translate(numbered[2]); if (t) return wrap(`${numbered[1]}. ${t.trim()}`); }
  // Parts joined by a dash or by «і» are translated part by part when each one is known.
  for (const [sep, enSep] of [[' — ', ' — '], [' і ', ' and ']]) {
    if (!s.includes(sep) || depth >= 4) continue;
    const out = s.split(sep).map(x => (CYR.test(x) ? translate(x)?.trim() ?? null : x));
    if (out.every(x => x !== null)) return wrap(out.join(enSep));
  }
  // A list joined by commas («порожнє місце, Мі4, …») is translated item by item.
  if (s.includes(', ') && depth < 4) {
    const items = s.split(', ');
    const out = items.map(x => (CYR.test(x) ? translate(x)?.trim() ?? null : x));
    if (out.every(x => x !== null)) return wrap(out.join(', '));
  }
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
function translateJoined(el, node) {
  if (!el || el.nodeType !== 1 || el.childNodes.length < 2 || el.closest('script,style,[data-no-translate]')) return false;
  // React splits «Мета дня: {goal} хв музики <b>…</b>» into neighbouring text nodes; the run of
  // text nodes around this one is translated as one phrase, the elements beside it on their own.
  const all = [...el.childNodes];
  let from = all.indexOf(node), to = from;
  if (from < 0) { if (!all.every(n => n.nodeType === 3)) return false; from = 0; to = all.length - 1; }
  while (from > 0 && all[from - 1].nodeType === 3) from--;
  while (to < all.length - 1 && all[to + 1].nodeType === 3) to++;
  const nodes = all.slice(from, to + 1);
  if (nodes.length < 2) return false;
  const parts = nodes.map(sourceOf);
  const joined = parts.join('');
  if (!CYR.test(joined)) return false;
  const v = translate(joined);
  if (v === null) {
    // No translation for the whole phrase. Its pieces are translated one by one only when every
    // Ukrainian piece has its own translation; otherwise the run keeps its own text, so the page
    // never shows a half-English phrase or an earlier English version next to a new number («…music10»).
    const each = parts.map(p => (CYR.test(p) ? translate(p) : p));
    const whole = each.every(x => x !== null);
    nodes.forEach((n, i) => write(n, whole ? each[i] : parts[i], parts[i]));
  } else nodes.forEach((n, i) => write(n, i === 0 ? v : '', parts[i]));
  return true;
}

// Syllables of a sung rhyme keep their rhythm: one syllable per cell, so they are spelled in
// Latin letters (the Ukrainian national transliteration) instead of being translated.
const LATIN = {а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', '’': '', "'": ''};
export function transliterate(text) {
  return text.replace(/[А-Яа-яЇїІіЄєҐґ’']/g, ch => {
    const low = ch.toLocaleLowerCase('uk'), v = LATIN[low] ?? ch;
    return ch !== low && v ? v[0].toUpperCase() + v.slice(1) : v;
  });
}
function translateText(node) {
  const p = node.parentElement;
  if (p?.closest?.('.v5-syllable')) { const from = sourceOf(node); if (CYR.test(from)) write(node, transliterate(from), from); return; }
  if (!p || p.closest('script,style,[data-no-translate]')) return;
  if (p.childNodes.length > 1 && translateJoined(p, node)) return;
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
  // A ?lang= left in the address would choose the language again on reload and win over the
  // button (the «stuck in English» bug), so the reload goes to the address without it.
  // The same address with a #hash would be only a jump inside the page, not a reload.
  const target = addressWithoutLang();
  if (target === location.pathname + location.search + location.hash) location.reload();
  else location.replace(target);
}
/** The current address without the one-time ?lang= choice. */
export function addressWithoutLang(href = location.href) {
  const url = new URL(href);
  url.searchParams.delete('lang');
  return url.pathname + url.search + url.hash;
}
