import test from 'node:test';
import assert from 'node:assert/strict';
import {translate} from '../src/i18n/en-dom.js';
import {EN_EXACT} from '../src/i18n/en-ui.js';

const CYR = /[А-Яа-яЇїІіЄєҐґ]/;

test('English layer: every dictionary entry is plain English without keys or placeholders', () => {
  for (const [uk, en] of Object.entries(EN_EXACT)) {
    if (uk === 'Українська') continue; // the language's own name stays native
    assert.ok(en && !CYR.test(en.replace('시읽어주는 남자', '')), `${uk} → ${en}`);
    assert.ok(!/\$\{|undefined|\bnav\.|\.label\b/.test(en), en);
  }
});

test('English layer: navigation, onboarding, festival, profile and lesson chrome translate', () => {
  const cases = {
    'Курси': 'Courses', 'Відкриття': 'Explore', 'Фестиваль': 'Festival', 'Профіль': 'Profile',
    'Що хочеш розвинути?': 'What would you like to develop?', 'Щоденна святкова репетиція': 'Daily festive rehearsal',
    'Прем\'єра 2-го тижня · 19 грудня': 'Premiere of week 2 · 19 December', 'Скарбничка знань': 'Knowledge chest',
    'Відкриття 1 із 3': 'Discovery 1 of 3', 'Етап 2 · Лабораторія': 'Stage 2 · Laboratory', 'Твій хід': 'Your turn',
    '+1 правило у Скарбничці знань': '+1 rule in the Knowledge chest', '1.2. Відчуй пульс. Продовжити.': '1.2. Feel the pulse. Continue.',
    'Курс 1. Відкриваємо музику. 0 із 12 уроків. Зараз тут.': 'Course 1. Discovering music. 0 of 12 lessons. You are here.',
    'Мета дня: 3 / 5 хв': 'Daily goal: 3 / 5 min', 'Темп: 84 уд./хв': 'Tempo: 84 bpm'
  };
  for (const [uk, en] of Object.entries(cases)) assert.equal(translate(uk), en, uk);
});

test('English layer: solfège note names become letters; unknown text is left untouched', () => {
  assert.equal(translate('До4 (C), клавіша A'), 'C4, key A');
  assert.equal(translate('До → Ре♭'), 'C → D♭');
  assert.equal(translate('  Соль  '), '  G  ');
  assert.equal(translate('Невідомий авторський текст історії'), null);
  assert.equal(translate('Already English'), null);
});
