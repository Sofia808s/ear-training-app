// Resolves exploration configs against the real timelines and prints a short summary.
// Usage: node tools/music-v6/check-exploration.mjs <workId> [configPath] [derivedDir]
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {prepareTimeline} from '../../src/music/timeline.js';
import {resolveExploration} from '../../src/music/exploration.js';
import {studyTimelineFor} from '../../src/music/study-timeline.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const [id, configPath, derivedDir] = process.argv.slice(2);
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const config = read(configPath || path.join(ROOT, `src/music/explorations/${id}.json`));
const full = prepareTimeline(read(path.join(ROOT, `music/v6/package/content/${id}/timeline.json`)), 'full');
const study = await studyTimelineFor(config, full, {
  isAllowed: async () => true,
  loadDerived: async file => read(path.join(derivedDir || path.join(ROOT, 'src/music/explorations/derived'), file))
});
const r = resolveExploration(config, study);
console.log(id, study.kind, 'events', study.events.length, 'layers', study.layers.map(l => l.id).join(','));
for (const s of r.steps) {
  console.log(' ', s.id, s.window, `${s.windowRange.start.toFixed(2)}–${s.windowRange.end.toFixed(2)}s`, 'sounding', s.soundingSeconds.toFixed(2),
    s.entries.length ? 'entries ' + s.entries.map(e => `${e.key}@${e.beat}`).join(' ') : '',
    s.cycle ? `cycle ${s.cycle.count}×${s.cycle.notes}` : '', s.attackGroup ? `groups ${s.attackGroup.count}×${s.attackGroup.size}` : '',
    s.chordBeats.length ? `chords ${s.chordBeats.join(',')}` : '', s.context ? `context ${s.context.range.startBeat}-${s.context.range.endBeat}` : '');
}
console.log('  comparisons', r.comparisons.map(c => `${c.windows.join('/')}:${c.notes}`).join(' '));
