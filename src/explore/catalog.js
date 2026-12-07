// Explore → Music: the catalogue of 20 pieces and the four collections.
//
// Every piece has one canonical id (one page even when it belongs to several collections).
// `rights` records what is known about the composition and what still has to be checked.
// `excerpt` names verified excerpt data in src/lesson-art/repertoire.js; pieces without it
// are listed honestly as "у підготовці" and offer no listening or microscope yet.
//
// No Russian repertoire. No modern protected editions or recordings: audio is always the
// app's own sampled piano playing the app's own transcription.

import {REPERTOIRE, preludeBar} from '../lesson-art/repertoire.js';

export const COLLECTIONS = Object.freeze([
  {id: 'ukraine', title: 'Музика України', text: 'Народні пісні й твори українських композиторів.'},
  {id: 'classics', title: 'Світова класика', text: 'Твори, на яких виросла європейська музика.'},
  {id: 'motion', title: 'Музика в русі', text: 'Танці, марші й п\'єси, де головне — рух і пульс.'},
  {id: 'world', title: 'Мелодії світу', text: 'Народні мелодії різних країн.'}
]);

/** Rights status values. */
export const RIGHTS = Object.freeze({
  pd: 'Композиція у суспільному надбанні; потрібен власний запис нот за першоджерелом.',
  folk: 'Народна мелодія; потрібне звіряння варіанта з опублікованим першоджерелом.',
  check: 'Атрибуцію або назву треба звірити до публікації.'
});

const piece = (id, title, author, collections, rights, extra = {}) =>
  ({id, title, author, collections, rights, excerpt: null, lessons: [], ...extra});

export const PIECES = Object.freeze([
  piece('shchedryk', 'Щедрик', 'Микола Леонтович', ['ukraine', 'motion'], 'pd',
    {excerpt: 'shchedryk', lessons: ['feel-pulse'], listenFor: 'Чотиризвучний мотив повторюється, а пульс тримає його рівним.'}),
  piece('dudaryk', 'Дударик', 'українська народна пісня (обробка — звірити)', ['ukraine'], 'check'),
  piece('oi-khodyt-son', 'Ой ходить сон коло вікон', 'українська народна колискова', ['ukraine'], 'folk',
    {excerpt: 'lullaby', lessons: ['melodic-dictation'], listenFor: 'Мелодія тримається поруч і лише раз піднімається вище — угору й назад.',
      warning: 'Варіант потребує звіряння авторкою з першоджерелом.'}),
  piece('nova-radist', 'Нова радість стала', 'українська колядка', ['ukraine'], 'folk'),
  piece('vyshnevyi-sad', 'Ой у вишневому саду', 'українська народна пісня', ['ukraine'], 'folk'),
  piece('lysenko-elegy', 'Елегія', 'Микола Лисенко (номер опусу — звірити)', ['ukraine'], 'check'),
  piece('kosenko-doshchyk', 'Дощик', 'Віктор Косенко (назву й збірку — звірити)', ['ukraine'], 'check'),
  piece('kosenko-hutsulka', 'Гуцулка', 'Віктор Косенко (назву й збірку — звірити)', ['ukraine', 'motion'], 'check'),
  piece('fur-elise', 'До Елізи', 'Людвіг ван Бетховен, WoO 59', ['classics'], 'pd',
    {excerpt: 'furElise', lessons: ['thirds'], listenFor: 'Коливання двох сусідніх звуків, потім розклад акорду в лівій руці.'}),
  piece('bach-prelude', 'Прелюдія до мажор', 'Йоганн Себастьян Бах, BWV 846', ['classics'], 'pd',
    {excerpt: 'prelude', lessons: ['chord-inversions'], listenFor: 'Кожен такт — один акорд, розкладений однаковою фігурою.'}),
  piece('mozart-k265', 'Ah, vous dirai-je, maman (тема)', 'Вольфганг Амадей Моцарт, K. 265', ['classics'], 'pd',
    {excerpt: 'twinkle', lessons: ['tonic'], listenFor: 'Друге речення спускається сходинками й повертається до тоніки.'}),
  piece('ode-to-joy', 'Ода до радості', 'Людвіг ван Бетховен, Симфонія №9', ['classics'], 'pd',
    {excerpt: 'odeToJoy', listenFor: 'Тема ступає сусідніми звуками; два речення починаються однаково, а закінчуються по-різному.'}),
  piece('grieg-morning', 'Ранок', 'Едвард Гріг, «Пер Гюнт»', ['classics'], 'pd'),
  piece('schumann-rider', 'Сміливий вершник', 'Роберт Шуман, op. 68 №8', ['classics', 'motion'], 'pd'),
  piece('pachelbel-canon', 'Канон ре мажор', 'Йоганн Пахельбель', ['classics'], 'pd',
    {excerpt: 'pachelbelCanon', listenFor: 'Бас із восьми звуків повторюється без змін, а над ним вступає скрипка.'}),
  piece('chopin-waltz', 'Вальс ля мінор, B. 150', 'Фридерик Шопен', ['classics', 'motion'], 'pd'),
  piece('frere-jacques', 'Frère Jacques', 'французька народна пісня', ['world'], 'folk',
    {excerpt: 'frereJacques', listenFor: 'Другий голос співає ту саму мелодію, але вступає на два такти пізніше.'}),
  piece('greensleeves', 'Greensleeves', 'англійська народна мелодія', ['world'], 'folk'),
  piece('scarborough', 'Scarborough Fair', 'англійська народна балада', ['world'], 'folk'),
  piece('saints', 'When the Saints Go Marching In', 'американська народна мелодія', ['world', 'motion'], 'folk')
]);

export {ABOUT, QUESTIONS} from './piece-notes.js';

export const pieceById = id => PIECES.find(p => p.id === id) || null;

/** Search by title or author, case-insensitive, Ukrainian collation. */
export function searchPieces(query, {collection = 'all', favorites = null} = {}) {
  const q = query.trim().toLocaleLowerCase('uk');
  return PIECES.filter(p =>
    (collection === 'all' || (collection === 'favorites' ? favorites?.includes(p.id) : p.collections.includes(collection))) &&
    (!q || `${p.title} ${p.author}`.toLocaleLowerCase('uk').includes(q)));
}

/**
 * Staves of a piece's excerpt in quarter units, ready for engraving and toScore.
 * Layers are the staves themselves (right hand / left hand), never an automatic separation.
 */
export function excerptOf(pieceOrId) {
  const p = typeof pieceOrId === 'string' ? pieceById(pieceOrId) : pieceOrId;
  if (!p?.excerpt) return null;
  const data = REPERTOIRE[p.excerpt];
  if (p.excerpt === 'prelude') {
    const one = preludeBar(1), five = preludeBar(5);
    const shift = (list, by) => list.map(e => ({...e, at: e.at + by}));
    return {...data, pickup: 0, staves: {treble: [...one.upper, ...shift(five.upper, 4)], bass: [...one.lower, ...shift(five.lower, 4)]}, barLabels: ['т. 1', 'т. 5']};
  }
  return {...data, pickup: data.pickup || 0};
}

export const LAYER_NAMES = {treble: 'Права рука / мелодія', bass: 'Ліва рука / бас'};
