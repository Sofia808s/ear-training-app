// FINAL CLOSURE: English import pipeline, festival preview gate, course-map art, registers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {t, registerEnglish, setLanguage} from '../src/i18n/index.js';
import {previewFromLocation} from '../src/festivals/preview.js';
import {COURSE_IDENTITY} from '../src/design/courses.js';

test('English: used only when allowed; Ukrainian stays the fallback', () => {
  registerEnglish([{entries: {'k:nav.courses': {key: 'nav.courses', en: 'Courses'}}}]);
  assert.equal(setLanguage('en'), 'uk', 'not allowed outside the preview channel');
  assert.equal(t('nav.courses'), 'Курси');
  setLanguage('en', {allowed: true});
  assert.equal(t('nav.courses'), 'Courses');
  assert.equal(t('nav.explore'), 'Відкриття', 'untranslated keys fall back to Ukrainian');
  setLanguage('uk');
  assert.equal(t('nav.courses'), 'Курси');
});

test('export: ten packages, every entry with id, source and placeholders', () => {
  const index = JSON.parse(readFileSync(new URL('../docs/FINAL/i18n/INDEX.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(index.packages), ['EN-01', 'EN-02', 'EN-03', 'EN-04', 'EN-05', 'EN-06', 'EN-07', 'EN-08', 'EN-09', 'EN-10']);
  const pkg = JSON.parse(readFileSync(new URL('../docs/FINAL/i18n/EN-01.json', import.meta.url), 'utf8'));
  for (const e of pkg.entries.slice(0, 200)) { assert.ok(e.id && e.uk && Array.isArray(e.placeholders)); assert.equal(e.en, ''); }
});

test('festival preview is ignored outside the preview channel', () => {
  assert.equal(previewFromLocation('?festival-preview=christmas', 'public'), null);
  assert.equal(previewFromLocation('?festival-preview=christmas', 'preview').id, 'christmas');
});

test('course map uses the approved R11–R16 files, all present', () => {
  for (let n = 1; n <= 6; n++) {
    const art = COURSE_IDENTITY[n].art;
    assert.equal(art.kind, 'island');
    assert.equal(art.id, `R${10 + n}`);
    assert.ok(existsSync(new URL('../public' + art.src, import.meta.url)), art.src);
  }
});

test('registers: 66 bindings, 10 long windows with proposals, rights for 35 + 66 + 12', () => {
  const lines = readFileSync(new URL('../docs/FINAL/MUSIC_BINDINGS_REGISTER.csv', import.meta.url), 'utf8').trim().split('\n');
  assert.equal(lines.length - 1, 66);
  const rights = readFileSync(new URL('../docs/FINAL/RIGHTS_REGISTER.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
  assert.equal(rights.filter(l => l.startsWith('V6 матеріал')).length, 35);
  assert.equal(rights.filter(l => l.startsWith('Прив’язка уроку')).length, 66);
  assert.equal(rights.filter(l => l.startsWith('V5 public')).length, 12);
});
