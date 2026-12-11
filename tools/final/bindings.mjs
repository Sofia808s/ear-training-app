// FINAL.2: technical check of the 66 V6 lesson bindings and proposals for the 10 long windows.
// A proposal ends at a phrase boundary found in the note data (a held top note of ≥ 1.5 beats
// or a silence, followed by a new onset), the earliest such point between 12 and 30 s.
// Proposals are for owner listening; lessons keep their V5 examples until then.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
const root = new URL('../../', import.meta.url);
const csv = readFileSync(new URL('docs/V6_1/V6_1_LESSON_BINDINGS.csv', root), 'utf8');
const parse = line => { const out = []; let cur = '', q = false; for (const c of line) { if (c === '"') q = !q; else if (c === ',' && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const [head, ...lines] = csv.trim().split('\n');
const cols = parse(head);
const rows = lines.map(l => Object.fromEntries(parse(l).map((v, i) => [cols[i], v])));
const registry = JSON.parse(readFileSync(new URL('music/v6/registry.json', root), 'utf8'));
const works = new Map((registry.works || Object.values(registry)).map(w => [w.id, w]));
const RU = /чайковськ|рахманінов|глінк|мусоргськ|прокоф|шостакович|tchaikovsky|rachmaninov|glinka|mussorgsky|prokofiev|shostakovich/i;
const timelines = {};
function timeline(id) {
  if (timelines[id]) return timelines[id];
  const f = new URL(`music/v6/package/content/${id}/timeline.json`, root);
  return (timelines[id] = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
}
function phraseEnd(t) {
  const bpm = t.tempo?.[0]?.bpm || 100, sec = b => b * 60 / bpm;
  const notes = [...t.notes].sort((a, b) => a.startBeat - b.startBeat);
  const onsets = [...new Set(notes.map(n => +n.startBeat.toFixed(3)))].sort((a, b) => a - b);
  for (let i = 1; i < onsets.length; i++) {
    const at = onsets[i], s = sec(at);
    if (s < 12) continue; if (s > 30) break;
    const before = notes.filter(n => n.startBeat < at);
    const top = before.filter(n => n.startBeat >= onsets[i - 1] - 1e-3).sort((a, b) => b.pitch - a.pitch)[0];
    const silent = !before.some(n => n.startBeat + n.durationBeat > at - .05);
    if (silent || (top && top.durationBeat >= 1.5)) return {beat: +at.toFixed(3), seconds: +s.toFixed(2), why: silent ? 'пауза в усіх голосах' : 'витриманий верхній звук'};
  }
  return null;
}
const out = [];
for (const r of rows) {
  const w = works.get(r.workId), checks = [];
  if (!w) checks.push('workId missing');
  if (w && RU.test(`${w.title} ${w.composer}`)) checks.push('Russian repertoire');
  const t = w ? timeline(r.workId) : null;
  if (w && !t) checks.push('no timeline');
  let proposal = '';
  if (t && r.longWindows) { const p = phraseEnd(t); proposal = p ? `0–${p.beat} долі (${p.seconds} с): ${p.why}` : 'межу фрази не знайдено автоматично'; }
  out.push({lesson: r.lesson, lessonId: r.lessonId, workId: r.workId, workTitle: r.workTitle, edition: w?.edition || '', notesInWork: t?.notes?.length ?? '', windows: r.windows,
    technical: checks.length ? checks.join('; ') : 'pass', semanticVerified: r.semanticVerified, rights: r.rights, publicRelease: r.publicRelease,
    longWindowProposal: proposal, finalDecision: 'keep-v5-example', note: r.lesson === '6.3' || /BWV 772|op\.28/.test(r.currentV5Source) ? 'BWV 772 / Chopin op.28 №20 залишено' : ''});
}
const esc = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
const keys = Object.keys(out[0]);
writeFileSync(new URL('docs/FINAL/COURSE_60_MUSIC_BINDINGS.csv', root), [keys.join(','), ...out.map(o => keys.map(k => esc(o[k])).join(','))].join('\n') + '\n');
console.log(out.length, 'bindings;', out.filter(o => o.technical === 'pass').length, 'technical pass');
for (const o of out.filter(o => o.longWindowProposal || o.technical !== 'pass')) console.log(o.lesson, o.workId, o.technical, o.longWindowProposal);
