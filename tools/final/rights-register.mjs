// FINAL CLOSURE addendum §4: one rights register for the 35 V6 materials (with the HOLD ones),
// the 66 lesson bindings and the 12 V5 works now in the public library (OC-03).
// Reads existing records only; nothing is unblocked. Writes docs/FINAL/RIGHTS_REGISTER.csv.
import {readFileSync, writeFileSync} from 'node:fs';
const root = new URL('../../', import.meta.url);
const registry = JSON.parse(readFileSync(new URL('music/v6/registry.json', root), 'utf8'));
const {PUBLISHED, RIGHTS} = await import('../../src/explore/catalog.js');
const notBefore = registry.releasePolicy?.releaseNotBefore || {};

function use(status, id) {
  const hold = /^HOLD/.test(status), lysenko = notBefore[id];
  const shareAlike = /ShareAlike/.test(status), attribution = /attribution|атрибуц/i.test(status);
  return {
    preview: 'так, лише локально (preview-канал)',
    public: 'ні: releaseReady=false, rightsClearedForPublicRelease=false',
    video: hold ? 'ні (HOLD)' : lysenko ? `ні до ${lysenko}` : shareAlike ? 'ні без рішення авторки (ShareAlike може поширитися на відео)'
      : attribution ? 'кандидат: лише з атрибуцією в титрах, після підтвердження авторки' : 'кандидат: після звірки джерела й підтвердження авторки'
  };
}
const rows = [];
for (const w of registry.works) {
  const r = w.rights || {};
  const u = use(r.status || '', w.id);
  rows.push({group: 'V6 матеріал', id: w.id, title: w.title, author: w.composer || '', status: r.status || '', hold: r.hold ? 'HOLD' : '', license: r.r5?.license || '',
    conditions: [r.r5?.conditions, notBefore[w.id] ? `реліз не раніше ${notBefore[w.id]}` : ''].filter(Boolean).join(' '), evidence: r.evidenceUrl || w.sourceUrl || '', ...u});
}
for (const b of registry.bindings) {
  const u = use(b.rights, b.workId);
  rows.push({group: 'Прив’язка уроку', id: `${b.lesson} → ${b.workId}`, title: `${b.lessonTitle} → ${b.workTitle}`, author: '', status: b.rights, hold: /^HOLD/.test(b.rights) ? 'HOLD' : '', license: '',
    conditions: 'semanticVerified=false; урок зберігає приклад V5', evidence: '', ...u, preview: 'так: лише сторінка прослуховування #explore/audition'});
}
for (const p of PUBLISHED) {
  rows.push({group: 'V5 public (OC-03)', id: p.id, title: p.title, author: p.author, status: RIGHTS[p.rights] || p.rights, hold: '', license: '', conditions: 'OC-03: звірити з R5/V6 (редакція, цифровий набір, ліцензія)', evidence: '',
    preview: 'так', public: 'зараз у public-збірці V5; остаточно після OC-03', video: 'кандидат: після закриття OC-03'});
}
const keys = ['group', 'id', 'title', 'author', 'status', 'hold', 'license', 'conditions', 'evidence', 'preview', 'public', 'video'];
const esc = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
writeFileSync(new URL('docs/FINAL/RIGHTS_REGISTER.csv', root), [keys.join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n') + '\n');
const count = g => rows.filter(r => r.group === g).length;
console.log('V6', count('V6 матеріал'), 'HOLD', rows.filter(r => r.group === 'V6 матеріал' && r.hold).length, 'bindings', count('Прив’язка уроку'), 'V5', count('V5 public (OC-03)'));
console.log(rows.filter(r => r.group === 'V6 матеріал').map(r => `${r.id}: ${r.video}`).join('\n'));
