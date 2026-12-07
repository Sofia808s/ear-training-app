// Development page: the practice art of every task of the five pilots in its revealed state,
// so pitch spelling, brackets and key signatures can be checked against the task data.
import '../lesson-art/ink.css';
import '../pilots-v1/pilots.css';
import {art, storyVisual} from '../pilots-v1/scenes.js';
import {freshState, makeStory} from '../pilots-v1/material.js';
import {guided, independent, missions, labTasks} from '../pilots-v1/tasks.js';

const id = new URLSearchParams(location.search).get('id') || 'thirds';
const phase = new URLSearchParams(location.search).get('phase') || 'all';
const s = freshState(id);
const groups = {lab: labTasks(id), guided: guided(id), independent: independent(id, s), mission: missions(id, s)};
const rows = [];
// ?story=intro|outro&at=1.5 renders every scene of a story at `at` seconds after its start.
const storyKind = new URLSearchParams(location.search).get('story');
if (storyKind) {
  const at = Number(new URLSearchParams(location.search).get('at') || 3);
  const st = makeStory(id, storyKind), draw = storyVisual(id, storyKind);
  st.parts.forEach(p => rows.push(`<section style="margin:10px 0"><h3 style="margin:0;font:600 15px system-ui">${storyKind} ${p.index + 1}: ${p.text} · ${p.detail || ''} · t=${at}s</h3>
    <div class="pilot-story-graph" style="height:420px;max-width:1100px">${draw(p, p.start + Math.min(at, p.end - p.start - .05), {sounding: true, motion: true})}</div></section>`));
}
for (const [name, list] of Object.entries(groups)) {
  if (storyKind || (phase !== 'all' && phase !== name)) continue;
  list.forEach((t, i) => {
    const events = t.score?.events || t.steps?.[0]?.score?.events || [];
    const notes = t.notes ? ` · ноти ${JSON.stringify(t.notes)}` : '';
    rows.push(`<section style="margin:10px 0"><h3 style="margin:0;font:600 15px system-ui">${name} ${i + 1}: ${t.title || ''}${notes} · відповідь ${t.answer ?? '—'}</h3>
      <div class="production-art" style="height:300px;max-width:1100px;margin:0">${art(id, {task: t, phase: name, scene: i, events, time: Infinity, showAll: true, notes: t.notes, motion: false})}</div></section>`);
  });
}
document.querySelector('#art').innerHTML = `<main class="production-pilot" style="padding:16px;font-family:system-ui"><h1 style="font-size:22px">${id} · графіка завдань (інструмент розробки)</h1>${rows.join('')}</main>`;
