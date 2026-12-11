// «Різдвяна мандрівка Україною» (11 грудня 2026 — 7 січня 2027): three concert scenes with
// three musical acts each, a role chosen at the entrance and a trophy at the end.
//
// The scenes open by the Kyiv calendar in the public build. In the preview channel, and when the
// preview switch «Відкрити всі уроки для перегляду» is on, all three are open at once.
// Progress is stored in the festival store (record.journey), never in course XP.

import {kyivDay} from './model.js';
import {daysWord} from './season.js';

const DAY = 86400000;
const dayIndex = iso => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);
const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const dateLabel = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };

export const ROLES = Object.freeze({
  guest: {id: 'guest', title: 'Гість свята', text: 'Спокійніший темп, фрази з трьох звуків, перша клавіша підсвічена.', tempo: 0.82, phrase: 3, hintFirst: true, options: 2},
  soloist: {id: 'soloist', title: 'Соліст', text: 'Оригінальний темп, фрази з чотирьох-п\'яти звуків, усе на слух.', tempo: 1, phrase: 5, hintFirst: false, options: 3}
});

export const JOURNEY = Object.freeze({
  id: 'christmas',
  title: 'Різдвяна мандрівка Україною',
  start: '2026-12-11',
  end: '2027-01-07',
  trophy: {title: 'Золота Вифлеємська Зірка', season: 'Сезону 2026–2027'},
  scenes: Object.freeze([
    {id: 'square', number: 1, opens: '2026-12-11', premiere: 'Тиждень 1 · 11–18 грудня', art: 'festival-scene-1', title: 'Колядницька площа під зорями',
      text: 'Вісім концертних номерів на засніженій площі: зірка над містом, колядники під вікном, вертеп, дзвони, лісова луна, спів громади, репетиція й великий БІС.',
      works: ['UA08', 'UA07'],
      acts: [
        {id: 'star', title: 'Перша зірка над містом', text: 'Зірка Вифлеєму летить за висотою звуку. Почуй, куди вона рушає, і чи це вузький крок, чи широкий святковий стрибок. П\'ять етапів, щоразу тонше.'},
        {id: 'echo', title: 'Колядники під вікном', text: 'Колядники співають «Добрий вечір тобі» й лишають тобі місце. Відповідай тією самою фразою на дерев\'яно-золотих клавішах: з кожним етапом фраза довша.'},
        {id: 'procession', title: 'Хода з вертепом', text: 'Спершу ти диригент: дай вступ «Нова радість стала» точно на сильну долю. Потім тримай рівний пульс на святковому бубні, поки ліхтарі гаснуть.'},
        {id: 'bells', title: 'Передзвін трьох дзвонів', text: 'Три дзвони дзвонять світлим мажором або таємничим мінором. Почуй барву, а потім збудуй власний святковий тризвук.'},
        {id: 'forest', title: 'Луна в зимовому лісі', text: 'Дзвони кличуть у лісі мотивом із 4–6 звуків, а на небі лишається слід. Поверни луну: заграй мотив з пам\'яті.'},
        {id: 'choir', title: 'Двоголосий спів громади', text: 'Громада співає двома голосами: мелодія вгорі, опора внизу. Щойно один голос замовкне чи вступить знову, назви його.'},
        {id: 'rehearsal', title: 'Репетиція святкового ансамблю', text: 'В одній ноті колядки закралася помилка. Знайди її на стрічці під час гри й постав правильну ноту.'},
        {id: 'encore', title: 'Великий вечірній БІС площі!', text: 'Святковий супровід грає, а клавіші налаштовані на лад колядки. Імпровізуй без помилок і збережи власну мелодію.'}
      ]},
    {id: 'salon', number: 2, opens: '2026-12-19', premiere: 'Тиждень 2 · з 19 грудня', art: 'festival-scene-2', title: 'Зимовий салон при свічках',
      text: 'Вечір у домашньому салоні, де грали й слухали Лисенка та Стеценка. Звучить Баркарола Миколи Лисенка.',
      works: ['UA05'],
      acts: [
        {id: 'mode', title: 'Світло і таємниця ладу', text: 'Мелодія звучить, а ти перемикаєш супровід між мажором і мінором просто під час гри.'},
        {id: 'dialogue', title: 'Фортепіанний діалог', text: 'Піаніст ставить ліричне запитання. Обери на слух мотив, що завершує розмову.'},
        {id: 'candles', title: 'Свічковий ансамбль', text: 'Один голос Баркароли замовк. Почуй, котрий, і поверни його свічкою.'}
      ]},
    {id: 'carnegie', number: 3, opens: '2026-12-25', premiere: 'Тиждень 3 · Різдвяна прем\'єра 25 грудня', art: 'festival-scene-3', title: 'Велика сцена Карнеґі-холу · Тріумф «Щедрика»',
      text: '5 жовтня 1922 року хор Олександра Кошиця заспівав «Щедрик» Миколи Леонтовича в Карнеґі-холі в Нью-Йорку.',
      works: ['UA01'],
      acts: [
        {id: 'voices', title: 'Народження поліфонії Леонтовича', text: 'Мотив із чотирьох звуків починає один голос, потім вступають інші. Торкайся кнопки, щойно чуєш новий голос.'},
        {id: 'rehearsal', title: 'Генеральна репетиція перед прем\'єрою', text: 'В одній партії хору закралася неправильна нота. Знайди її на стрічці й поверни ноту Леонтовича.'},
        {id: 'encore', title: 'Святковий БІС!', text: 'Святковий супровід «Щедрика» грає, а всі клавіші підібрані так, що кожен звук у часі звучить гарно. Імпровізуй!'}
      ]}
  ])
});

export const ACT_IDS = JOURNEY.scenes.flatMap(s => s.acts.map(a => `${s.id}.${a.id}`));
/** Acts of week 1 before V9 that the eight numbers replaced; a finished old act still counts for its new number. */
export const LEGACY_ACTS = Object.freeze({'square.enter': 'square.procession'});
const doneAct = (acts, id) => Boolean(acts?.[id]?.done || Object.entries(LEGACY_ACTS).some(([old, now]) => now === id && acts?.[old]?.done));

/** Day of the festival on the Kyiv calendar. */
export function journeyDay(now = new Date()) {
  const today = dayIndex(kyivDay(now));
  const start = dayIndex(JOURNEY.start), end = dayIndex(JOURNEY.end);
  return {today, before: today < start, after: today > end, daysLeft: Math.max(0, end - today)};
}

/** «Фестиваль триває · Залишилось 27 днів (до 7 січня)». */
export function countdownText(now = new Date()) {
  const d = journeyDay(now);
  if (d.before) return `Фестиваль скоро · з ${dateLabel(JOURNEY.start)}`;
  if (d.after) return 'Фестиваль завершився';
  if (d.daysLeft === 0) return `Фестиваль триває · Останній день (${dateLabel(JOURNEY.end)})`;
  return `Фестиваль триває · Залишилось ${d.daysLeft} ${daysWord(d.daysLeft)} (до ${dateLabel(JOURNEY.end)})`;
}
/** Short badge for the side menu: «27 дн.». */
export function countdownBadge(now = new Date()) {
  const d = journeyDay(now);
  return d.before || d.after ? '' : d.daysLeft === 0 ? 'сьогодні' : `${d.daysLeft} дн.`;
}

/** Is a scene open today? In preview (channel or switch) every scene is open. */
export function sceneOpen(scene, now = new Date(), {preview = false} = {}) {
  if (preview) return true;
  return dayIndex(kyivDay(now)) >= dayIndex(scene.opens);
}
export const opensLabel = scene => scene.number === 3 ? `Відкриється ${dateLabel(scene.opens)} (на Різдво)` : `Відкриється ${dateLabel(scene.opens)}`;

/** Journey progress from the stored record (additive part of the festival record). */
export function journeyProgress(journey = {}) {
  const acts = journey.acts ?? {};
  const done = ACT_IDS.filter(id => doneAct(acts, id)).length;
  return {done, total: ACT_IDS.length, rays: Math.floor(done * 8 / ACT_IDS.length), complete: done === ACT_IDS.length, trophy: Boolean(journey.trophyAt)};
}
export function sceneProgress(scene, journey = {}) {
  const done = scene.acts.filter(a => doneAct(journey.acts, `${scene.id}.${a.id}`)).length;
  return {done, total: scene.acts.length, complete: done === scene.acts.length};
}
/** The endless «Святковий Джем» stays open until the last festival day once the trophy is won. */
export const jamOpen = (journey = {}, now = new Date()) => Boolean(journey.trophyAt) && !journeyDay(now).after;

/**
 * «Щоденна святкова репетиція» (FINAL V8): every day until 7 January one act of the open scenes is
 * the challenge of the day; after it, the next ones follow without end. A day counts once.
 */
const DAY_MS = 86400000;
export function rehearsalActs(now = new Date(), {preview = false} = {}) {
  return JOURNEY.scenes.filter(sc => sceneOpen(sc, now, {preview})).flatMap(sc => sc.acts.map(a => ({scene: sc, act: a, key: `${sc.id}.${a.id}`})));
}
export function rehearsalOfDay(now = new Date(), offset = 0, options = {}) {
  const acts = rehearsalActs(now, options);
  if (!acts.length) return null;
  const day = Math.floor((Date.parse(kyivDay(now) + 'T00:00:00Z') - Date.parse(JOURNEY.start + 'T00:00:00Z')) / DAY_MS);
  // Each new day moves on to the next act; «ще один виклик» (offset) moves on within the day.
  const n = acts.length;
  const index = ((day + offset) % n + n) % n;
  return acts[index];
}
export function rehearsalOpen(now = new Date()) {
  const day = kyivDay(now);
  return day >= JOURNEY.start && day <= JOURNEY.end;
}
export const rehearsalDays = journey => Object.keys(journey?.rehearsals ?? {}).length;
