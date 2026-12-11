#!/usr/bin/env node
/**
 * English localisation, step 1 (FINAL CLOSURE §3): machine-readable export of every
 * user-facing Ukrainian text, split into the owner's production packages EN-01…EN-10.
 *   node tools/i18n/export.mjs   → docs/FINAL/i18n/EN-xx.json + INDEX.json
 * Two kinds of entries:
 *   - dict:   a key of the i18n dictionaries (src/i18n/uk*.js) — imported directly;
 *   - inline: a Ukrainian literal inside code, found by a lexer (file, line, column, the
 *             surrounding code as context). Its id is stable while the text and file stay.
 *             Importing stores the translation; wiring the literal to t() is the package's work.
 * Placeholders ({name}, ${expr}) are listed and must survive translation.
 * Not exported: tests, dev-only Audio Lab (src/audio/lab.js), control scenes, CSS.
 */
import {readFileSync, readdirSync, statSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);
const OUT = path.join(ROOT, 'docs/FINAL/i18n');
const CYR = /[А-Яа-яІіЇїЄєҐґ]/;
const SKIP = [/^src\/audio\/lab\.js$/, /^src\/control-scenes\//, /\.css$/, /^src\/music\/audition-data\.js$/, /^src\/components\/BindingAudition\.jsx$/, /^src\/i18n\/uk-final\.js$/];

export const PACKAGES = {
  'EN-01': 'Оболонка, навігація, профіль, налаштування',
  'EN-02': 'Music і 24 дослідження',
  'EN-03': 'Ігри, тренажер, експерименти',
  'EN-04': 'Онбординг і фестиваль',
  'EN-05': 'Курс 1 + спільний рушій уроків',
  'EN-06': 'Курс 2', 'EN-07': 'Курс 3', 'EN-08': 'Курс 4', 'EN-09': 'Курс 5', 'EN-10': 'Курс 6'
};
// Lesson id → course, from the catalogue.
const CATALOG = JSON.parse(readFileSync(path.join(ROOT, 'EarTraining_V5_FINAL/CATALOG.json'), 'utf8'));
const COURSE_OF = Object.fromEntries(CATALOG.map(l => [l.id, Number(l.number.split('.')[0])]));
const courseFile = (file, base) => { const c = COURSE_OF[base]; return c ? `EN-${String(4 + c).padStart(2, '0')}` : null; };

function packageOf(file) {
  const base = path.basename(file).replace(/\.(jsx?|json)$/, '');
  let m = file.match(/^src\/lessons-v5\/course(\d)\//);
  if (m) return `EN-${String(4 + Number(m[1])).padStart(2, '0')}`;
  if (/^src\/(pilots-v4\/(scenarios|stories)|lessons)\//.test(file)) return courseFile(file, base === 'pulse' ? 'feel-pulse' : base === 'tonic' ? 'tonic' : base === 'inversions' ? 'chord-inversions' : base === 'dictation' ? 'melodic-dictation' : base === 'thirds' ? 'thirds' : base === 'common' ? null : base) || 'EN-05';
  if (/^src\/(pilots-v4|pilots-v1|pitch-pilot|lessons-v5|stage03|learning|course|pedagogy|lesson-art)\//.test(file)) return 'EN-05';
  if (/^src\/components\/(LessonHost|Course|CourseRoute|CourseIslands|MentorPanel|KnowledgePanel|help|lesson-ui|panels|summary|PulseScene)\b/.test(file)) return 'EN-05';
  if (/^src\/(music|explore\/(catalog|score-view|music)|components\/(MusicLibrary|FormScene|VoiceExploration|ExperienceSpaces))/.test(file)) return 'EN-02';
  if (/^src\/(practice|explore\/workshops|components\/(ExploreGames|TrainerSpace|Practice|Workshops|Laboratory|ProfileActivity)|i18n\/uk-p06)/.test(file)) return 'EN-03';
  if (/^src\/(festivals|components\/(Onboarding|Tour|FestivalPage|FestivalChapter))/.test(file)) return 'EN-04';
  if (/^src\/i18n\/uk-explore/.test(file)) return 'EN-02';
  return 'EN-01';
}
// Dictionary sections that belong to other packages than their file.
const DICT_PACKAGE = {festival: 'EN-04', trainer: 'EN-03', workshops: 'EN-03', profileActivity: 'EN-01', pilot: 'EN-05', mentor: 'EN-05', explore: 'EN-02'};

const id = (...parts) => createHash('sha1').update(parts.join('\u0000')).digest('hex').slice(0, 12);
const placeholders = text => [...new Set([...(text.match(/\{\w+\}/g) || []), ...(text.match(/\$\{[^}]*\}/g) || [])])];

// ---- dictionaries
const entries = [];
const {uk} = await import(path.join(ROOT, 'src/i18n/uk.js'));
(function walk(node, trail) {
  if (typeof node === 'string') {
    if (!CYR.test(node)) return;
    const key = trail.join('.');
    entries.push({id: 'k:' + key, package: DICT_PACKAGE[trail[0]] || 'EN-01', kind: 'dict', key, uk: node, placeholders: placeholders(node), context: `dictionary ${trail[0]}`, en: ''});
  } else if (Array.isArray(node)) node.forEach((v, i) => walk(v, [...trail, String(i)]));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, [...trail, k]);
})(uk, []);

// ---- inline literals
function files(dir) {
  return readdirSync(dir).flatMap(f => { const p = path.join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
}
function literals(src) {
  const found = [];
  let i = 0, line = 1, col = 0;
  const lineAt = []; // offset → line
  const push = (text, at) => { if (CYR.test(text)) found.push({text, at}); };
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); i = i < 0 ? src.length : i + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const start = i; let text = ''; i++;
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\') { text += src[i + 1] === 'n' ? '\n' : src[i + 1]; i += 2; continue; }
        if (c === '`' && src[i] === '$' && src[i + 1] === '{') { let depth = 0, j = i; do { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++; } while (j < src.length && depth > 0); text += src.slice(i, j); i = j; continue; }
        if (c !== '`' && src[i] === '\n') break;
        text += src[i]; i++;
      }
      i++; push(text, start); continue;
    }
    if (c === '>' ) { // JSX text: > … <
      const end = src.indexOf('<', i + 1); const text = end > 0 ? src.slice(i + 1, end) : '';
      if (end > 0 && CYR.test(text) && !/[;=]|\breturn\b|=>/.test(text) && !text.includes('{') ) { push(text.trim(), i + 1); i = end; continue; }
    }
    i++;
  }
  return found;
}
for (const abs of files(path.join(ROOT, 'src'))) {
  const file = path.relative(ROOT, abs).split(path.sep).join('/');
  if (!/\.(jsx?)$/.test(file) || SKIP.some(r => r.test(file)) || /^src\/i18n\/uk(-explore|-p06)?\.js$/.test(file)) continue;
  const src = readFileSync(abs, 'utf8');
  const starts = [0]; for (let k = 0; k < src.length; k++) if (src[k] === '\n') starts.push(k + 1);
  const lineOf = at => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; } return lo; };
  const seen = new Map();
  for (const {text, at} of literals(src)) {
    const ln = lineOf(at), n = (seen.get(text) || 0) + 1; seen.set(text, n);
    const context = src.slice(starts[ln], starts[ln + 1] ?? src.length).trim().slice(0, 160);
    entries.push({id: 'i:' + id(file, text, String(n)), package: packageOf(file), kind: 'inline', file, line: ln + 1, uk: text, placeholders: placeholders(text), context, en: ''});
  }
}
mkdirSync(OUT, {recursive: true});
const index = {};
for (const [pkg, title] of Object.entries(PACKAGES)) {
  const list = entries.filter(e => e.package === pkg);
  const chars = list.reduce((s, e) => s + e.uk.length, 0);
  index[pkg] = {title, entries: list.length, dict: list.filter(e => e.kind === 'dict').length, inline: list.filter(e => e.kind === 'inline').length, chars};
  writeFileSync(path.join(OUT, `${pkg}.json`), JSON.stringify({schema: 'eartraining.i18n.package.v1', package: pkg, title, sourceLanguage: 'uk', targetLanguage: 'en', glossary: 'docs/FINAL/i18n/GLOSSARY.csv', entries: list}, null, 1));
}
writeFileSync(path.join(OUT, 'INDEX.json'), JSON.stringify({schema: 'eartraining.i18n.index.v1', generatedAt: new Date().toISOString().slice(0, 10), total: entries.length, chars: entries.reduce((s, e) => s + e.uk.length, 0), packages: index}, null, 1));
console.table(index);
