#!/usr/bin/env node
/**
 * English localisation, step 2: import one translated package.
 *   node tools/i18n/import.mjs docs/FINAL/i18n/EN-01.json [--dry]
 * Checks each translated entry against the current export (same id, same Ukrainian source,
 * every placeholder kept, no Cyrillic left) and merges it into src/i18n/en/<package>.json.
 * Untranslated entries (en: "") are skipped. Nothing else in the code base changes.
 * At runtime t() uses an English dictionary key only when the language is English
 * (preview channel); inline entries wait until their package wires them to t().
 */
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);
const [file, flag] = process.argv.slice(2);
if (!file) { console.error('usage: node tools/i18n/import.mjs <EN-xx.json> [--dry]'); process.exit(2); }
const incoming = JSON.parse(readFileSync(path.resolve(file), 'utf8'));
if (incoming.schema !== 'eartraining.i18n.package.v1' || !/^EN-\d\d$/.test(incoming.package)) throw Error('Not an EarTrainingApp i18n package.');
// Fresh export to compare against (the source text may have changed since translation).
execFileSync('node', [path.join(ROOT, 'tools/i18n/export.mjs')], {stdio: 'ignore'});
const current = JSON.parse(readFileSync(path.join(ROOT, 'docs/FINAL/i18n', incoming.package + '.json'), 'utf8'));
const byId = new Map(current.entries.map(e => [e.id, e]));
const CYR = /[А-Яа-яІіЇїЄєҐґ]/;
const problems = [], accepted = {};
for (const e of incoming.entries) {
  if (!e.en) continue;
  const now = byId.get(e.id);
  if (!now) { problems.push(`${e.id}: no longer exists`); continue; }
  if (now.uk !== e.uk) { problems.push(`${e.id}: Ukrainian source changed — translate again`); continue; }
  const lost = now.placeholders.filter(p => !e.en.includes(p));
  if (lost.length) { problems.push(`${e.id}: placeholders lost ${lost.join(' ')}`); continue; }
  if (CYR.test(e.en.replace(/\$\{[^}]*\}/g, ''))) { problems.push(`${e.id}: Cyrillic left in the translation`); continue; }
  accepted[e.id] = {en: e.en, uk: e.uk, ...(now.key ? {key: now.key} : {file: now.file})};
}
const target = path.join(ROOT, 'src/i18n/en', incoming.package + '.json');
const before = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {package: incoming.package, entries: {}};
const merged = {package: incoming.package, entries: {...before.entries, ...accepted}};
console.log(`${incoming.package}: ${Object.keys(accepted).length} accepted, ${problems.length} rejected, ${current.entries.length - Object.keys(merged.entries).length} still untranslated`);
problems.slice(0, 40).forEach(p => console.log('  ' + p));
if (flag !== '--dry') { mkdirSync(path.dirname(target), {recursive: true}); writeFileSync(target, JSON.stringify(merged, null, 1) + '\n'); }
process.exit(problems.length ? 1 : 0);
