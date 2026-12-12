// Festival texts in both languages, written side by side (V10).
//
// The festival does not rely on the page-wide English layer: every text here is a pair
// {uk, en} and the screen picks the language chosen in the switch. The festival root carries
// data-no-translate, so no automatic word replacement ever touches it.
import {currentLanguage} from '../i18n/index.js';

export const lang = () => (currentLanguage() === 'en' ? 'en' : 'uk');

/** A text pair or a plain string → the text of the current language. `{name}` placeholders are filled. */
export function tx(value, vars = {}) {
  const text = value && typeof value === 'object' ? (value[lang()] ?? value.uk) : String(value ?? '');
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** A {uk, en} pair with the placeholders filled in both languages. */
export function fill(pair, vars = {}) {
  const put = text => String(text ?? '').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return {uk: put(pair.uk), en: put(pair.en ?? pair.uk)};
}

/** Plural forms: uk [one, few, many], en [one, other]. */
export function plural(n, uk, en) {
  if (lang() === 'en') return `${n} ${n === 1 ? en[0] : en[1]}`;
  const m10 = n % 10, m100 = n % 100;
  const form = m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
  return `${n} ${uk[form]}`;
}

const NOTE_UK = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Сі♭', 'Сі'];
const NOTE_EN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
/** Note name in the current language; `sharpKey` spells black keys as flats or sharps for the key. */
export function noteName(midi, {flats = null} = {}) {
  const pc = ((midi % 12) + 12) % 12;
  const black = [1, 3, 6, 8, 10].includes(pc);
  if (black && flats !== null) {
    const flat = {1: ['Ре♭', 'D♭'], 3: ['Мі♭', 'E♭'], 6: ['Соль♭', 'G♭'], 8: ['Ля♭', 'A♭'], 10: ['Сі♭', 'B♭']}[pc];
    const sharp = {1: ['До♯', 'C♯'], 3: ['Ре♯', 'D♯'], 6: ['Фа♯', 'F♯'], 8: ['Соль♯', 'G♯'], 10: ['Ля♯', 'A♯']}[pc];
    return (flats ? flat : sharp)[lang() === 'en' ? 1 : 0];
  }
  return (lang() === 'en' ? NOTE_EN : NOTE_UK)[pc];
}

/** Common words of the festival screens. */
export const W = Object.freeze({
  back: {uk: '← До програми фестивалю', en: '← Back to the festival programme'},
  next: {uk: 'Далі', en: 'Next'},
  again: {uk: 'Ще раз', en: 'Once more'},
  listen: {uk: 'Слухати', en: 'Listen'},
  listenAgain: {uk: 'Послухати ще раз', en: 'Listen again'},
  start: {uk: 'Почати', en: 'Start'},
  stop: {uk: 'Зупинити', en: 'Stop'},
  help: {uk: 'Підказка', en: 'Hint'},
  close: {uk: 'Закрити', en: 'Close'},
  keys: {uk: 'Клавіші', en: 'Keys'},
  movement: {uk: 'Дія', en: 'Part'},
  of: {uk: 'із', en: 'of'},
  round: {uk: 'Раунд', en: 'Round'},
  done: {uk: 'Готово', en: 'Done'},
  tuning: {uk: 'Музиканти налаштовуються…', en: 'The musicians are tuning…'},
  ownTune: {uk: 'Звучить мелодія, написана для застосунку: фондовий запис цього твору ще чекає на приймання нот.', en: 'You hear a tune written for the app: the fund recording of this work is still waiting for its notation to be accepted.'},
  arrangement: {uk: 'Мелодія з нот твору; бас і дзвіночки дописано для застосунку.', en: 'The melody comes from the score; the bass and the bells were added for the app.'}
});
