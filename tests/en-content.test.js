import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// The English layer works on the rendered page; here it is loaded with its content files and
// asked directly, the way the page asks it for each text node.
globalThis.localStorage ??= {getItem: () => 'en', setItem() {}};
globalThis.location ??= {search: '?lang=en'};
const dir = new URL('../src/i18n/en-content/', import.meta.url);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
const entries = files.flatMap(f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')));
const {addContent, translate} = await import('../src/i18n/en-dom.js');
addContent(entries);
const CYR = /[А-Яа-яЇїІіЄєҐґ]/;

test('every English content entry is a pair with no Ukrainian left in the English', () => {
  assert.ok(entries.length > 5000);
  for (const pair of entries) {
    assert.equal(pair.length, 2);
    assert.ok(CYR.test(pair[0]), pair[0]);
    assert.ok(!CYR.test(pair[1]), pair[1]);
  }
});

test('template placeholders in English never point past the Ukrainian ones', () => {
  for (const [uk, en] of entries) {
    const used = [...en.matchAll(/\{(\d)\}/g)].map(m => Number(m[1]));
    if (!used.length) continue;
    const slots = (uk.match(/\$\{/g) || []).length;
    assert.ok(Math.max(...used) <= slots, `${uk} → ${en}`);
  }
});

test('composed lesson and exploration texts are translated part by part', () => {
  const cases = {
    'Сі♭ мажор · Терція: акорд 2 мажорний чи мінорний?': 'B♭ major · Third: is chord 2 major or minor?',
    'Тепер у Соль мажорі.': 'Now in G major.',
    'Клітинка 9, доля 5: тиша': 'Cell 9, beat 5: silence',
    'Стеж за верхнім голосом': 'Follow the upper voice',
    'До мажор: C4, E4, G4': 'C major: C4, E4, G4',
  };
  for (const [uk, en] of Object.entries(cases)) assert.equal(translate(uk), en);
  // A sentence only partly known stays Ukrainian rather than becoming a mixture.
  assert.equal(translate('Мелодичне відлуння невідомого слова'), null);
});

test('a template does not swallow a word it cannot translate', () => {
  const v = translate('Мелодичне відлуння');
  assert.ok(v === null || !CYR.test(v));
});
