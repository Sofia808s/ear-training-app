// Owner's listening of the 66 lesson ↔ V6 candidates, one after another, without going
// through the lessons (FINAL CLOSURE §1). Preview channel only (#explore/audition).
// Plays each candidate window from the full score; for the 10 long windows also the proposed
// shorter one. Decisions stay on this device (own key) and can be exported as JSON.
import {useEffect, useMemo, useState} from 'react';
import {auditionText} from '../i18n/uk-final.js';

// The page's own texts (kept out of the shared dictionary so the public bundle never carries them).
function t(path, values = {}) {
  const value = path.replace(/^audition\./, '').split('.').reduce((o, k) => o?.[k], auditionText);
  if (typeof value !== 'string') throw Error(`Missing translation: ${path}`);
  return value.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
}
import {AUDITION} from '../music/audition-data.js';
import {musicRegistry} from '../music/registry.js';
import {useMusicTransport} from '../music/use-music-transport.js';
import {piecePage} from '../pilots-v4/summary.js';

const KEY = 'ear-training-audition-v1';
const VERDICTS = ['fits', 'notFits', 'otherBounds'];

function readDecisions() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '{}');
    return value && typeof value === 'object' && value.version === 1 ? value.items || {} : {};
  } catch { return {}; }
}

const rowKey = row => `${row.lesson}:${row.workId}`;

export default function BindingAudition({services}) {
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState(readDecisions);
  const [timeline, setTimeline] = useState(null);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(null);
  const [transport, state] = useMusicTransport(services.audio);
  const registry = useMemo(() => musicRegistry(), []);
  const row = AUDITION[index];
  const decision = decisions[rowKey(row)] || {};

  useEffect(() => {
    let live = true;
    setTimeline(null); setError(''); setPlaying(null);
    transport?.stop();
    registry.timeline(row.workId, 'full')
      .then(full => { if (!live) return; transport?.load({workId: row.workId, kind: 'full', timeline: full}); setTimeline(full); })
      .catch(e => { if (live) setError(e?.message || t('audition.loadError')); });
    return () => { live = false; };
  }, [row, registry, transport]);

  useEffect(() => { if (state?.status === 'ended' || state?.status === 'idle') setPlaying(null); }, [state?.status]);

  async function play(label, startBeat, endBeat) {
    if (!transport || !timeline) return;
    if (playing === label) { transport.stop(); setPlaying(null); return; }
    transport.stop();
    const toSec = timeline.map.beatToSeconds;
    await transport.setLoop({start: toSec(startBeat), end: toSec(endBeat), repeat: false});
    setPlaying(label);
    const ok = await transport.play();
    if (!ok) setPlaying(null);
  }

  function decide(patch) {
    const next = {...decisions, [rowKey(row)]: {...decision, ...patch, at: new Date().toISOString()}};
    setDecisions(next);
    try { localStorage.setItem(KEY, JSON.stringify({version: 1, items: next})); } catch { setError(t('audition.saveError')); }
  }

  function exportJSON() {
    const items = AUDITION.map(r => ({lesson: r.lesson, lessonId: r.lessonId, workId: r.workId, ...decisions[rowKey(r)]}));
    const blob = new Blob([JSON.stringify({version: 1, exportedAt: new Date().toISOString(), items}, null, 2)], {type: 'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'binding-audition.json';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const go = step => { transport?.stop(); setIndex(i => Math.min(AUDITION.length - 1, Math.max(0, i + step))); };
  const done = AUDITION.filter(r => decisions[rowKey(r)]?.verdict).length;
  const v5Page = piecePage(row.v5Example.split(' (')[0], 'public');

  return <section className="audition">
    <header className="explore-head compact">
      <h1>{t('audition.title')}</h1>
      <p>{t('audition.intro')}</p>
      <p className="audition-progress">{t('audition.progress', {done, total: AUDITION.length})}</p>
    </header>
    <nav className="audition-nav" aria-label={t('audition.navLabel')}>
      <button type="button" className="secondary" onClick={() => go(-1)} disabled={index === 0}>{t('audition.prev')}</button>
      <label>
        <span className="sr">{t('audition.pick')}</span>
        <select value={index} onChange={e => { transport?.stop(); setIndex(Number(e.target.value)); }}>
          {AUDITION.map((r, i) => <option key={rowKey(r)} value={i}>{`${r.lesson} · ${r.workTitle}${decisions[rowKey(r)]?.verdict ? ' ✓' : ''}`}</option>)}
        </select>
      </label>
      <button type="button" className="secondary" onClick={() => go(1)} disabled={index === AUDITION.length - 1}>{t('audition.next')}</button>
    </nav>
    <article className="audition-card">
      <p className="eyebrow">{t('audition.lesson', {number: row.lesson})}</p>
      <h2>{row.lessonTitle}</h2>
      <dl>
        <dt>{t('audition.goal')}</dt><dd>{row.goal || '—'}</dd>
        <dt>{t('audition.v5')}</dt><dd>{row.v5Example}{v5Page && <> · <a href={v5Page}>{t('audition.openV5')}</a></>}</dd>
        <dt>{t('audition.v6')}</dt><dd><strong>{row.workTitle}</strong>{row.composer ? ` · ${row.composer}` : ''} ({row.workId})</dd>
        <dt>{t('audition.phenomenon')}</dt><dd>{row.phenomenon}</dd>
        <dt>{t('audition.rights')}</dt><dd>{row.rights}</dd>
      </dl>
      {error && <p className="piece-warning" role="alert">{error}</p>}
      <div className="audition-windows">
        {row.windows.map(w => <button key={w.id} type="button" className={playing === w.id ? 'primary' : 'secondary'} disabled={!timeline}
          onClick={() => play(w.id, w.startBeat, w.endBeat)} aria-pressed={playing === w.id}>
          {playing === w.id ? t('audition.stop') : t(row.longWindow ? 'audition.playOld' : 'audition.play', {id: w.id, start: w.startBeat, end: Math.round(w.endBeat * 100) / 100, seconds: w.seconds})}
        </button>)}
        {row.proposedEnd && <button type="button" className={playing === 'proposed' ? 'primary' : 'secondary'} disabled={!timeline}
          onClick={() => play('proposed', 0, row.proposedEnd.endBeat)} aria-pressed={playing === 'proposed'}>
          {playing === 'proposed' ? t('audition.stop') : t('audition.playNew', {end: row.proposedEnd.endBeat, seconds: row.proposedEnd.seconds})}
        </button>}
      </div>
      <fieldset className="audition-verdict">
        <legend>{t('audition.verdict')}</legend>
        {VERDICTS.map(v => <button key={v} type="button" className={decision.verdict === v ? 'primary' : 'secondary'} aria-pressed={decision.verdict === v} onClick={() => decide({verdict: v})}>{t(`audition.verdicts.${v}`)}</button>)}
      </fieldset>
      <label className="audition-note">
        <span>{t('audition.note')}</span>
        <textarea rows="2" value={decision.note || ''} onChange={e => decide({note: e.target.value.slice(0, 500)})}/>
      </label>
    </article>
    <p><button type="button" className="secondary" onClick={exportJSON}>{t('audition.export')}</button></p>
  </section>;
}
