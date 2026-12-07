// Temporary festival page. Shown only for an approved festival, or in an explicit dev preview
// (?festival-preview=christmas&festival-day=YYYY-MM-DD&festival-start=…&festival-end=…).
import {t} from '../i18n/index.js';
import {currentFestival} from '../festivals/model.js';
import {christmas} from '../festivals/christmas.js';
import {christmasScene} from '../festivals/scene.js';
import '../explore/explore.css';

const FESTIVALS = [christmas];
const MECHANIC_ROUTE = {'game:trail': ['explore', 'game:trail'], 'game:pulse': ['explore', 'game:pulse'], 'game:memory': ['explore', 'game:memory'],
  'game:detective': ['explore', 'game:detective'], experiments: ['explore', 'experiments'], dictation: ['lesson', 'melodic-dictation'], intervals: ['practice', 'quick-intervals']};

export function previewFromLocation(search = globalThis.location?.search || '') {
  const q = new URLSearchParams(search), id = q.get('festival-preview');
  if (!id) return null;
  const day = q.get('festival-day');
  return {id, dates: {start: q.get('festival-start') || '2026-12-20', end: q.get('festival-end') || '2027-01-02'}, now: day ? new Date(day + 'T12:00:00') : undefined};
}

export default function FestivalPage({navigate, now = new Date()}) {
  const found = currentFestival(FESTIVALS, undefined, now, previewFromLocation());
  if (!found) return <section className="explore festival"><header className="explore-head"><h1>{t('festival.none')}</h1><p>{t('festival.noneText')}</p></header></section>;
  const {festival: f, state, preview} = found;
  return <section className="explore festival">
    {preview && <p className="piece-warning" role="note">{t('festival.preview')}</p>}
    <header className="explore-head">
      <span className="eyebrow">{state.phase === 'announce' ? t('festival.soon', {days: state.daysToStart}) : state.phase === 'ended' ? t('festival.ended') : state.countdown ? t('festival.countdown', {days: state.daysLeft + 1}) : t('festival.day', {n: state.dayNumber, total: state.length})}</span>
      <h1>{f.title}</h1>
      <p>{state.phase === 'announce' ? f.teaser : f.subtitle}</p>
    </header>
    <div className="microscope-paper festival-art" dangerouslySetInnerHTML={{__html: christmasScene({openChapters: state.openChapters, total: f.chapters.length})}}/>
    {state.phase !== 'announce' && <>
      <section className="piece-section"><p>{f.intro.text}</p></section>
      <ol className="festival-chapters">{f.chapters.map((c, i) => {
        const open = i < state.openChapters, [route, id] = MECHANIC_ROUTE[c.mechanic] || ['explore', ''];
        return <li key={c.id} className={open ? 'is-open' : 'is-locked'}>
          <span className="chapter-number">{i + 1}</span>
          <div><h2>{c.title}</h2><p>{c.culture}</p>{open && <p className="section-note">{c.mission}</p>}</div>
          {open ? <button className="secondary" onClick={() => navigate(route, id)}>{t('festival.go')}</button> : <small>{t('festival.later')}</small>}
        </li>;
      })}</ol>
      <p className="section-note">{t('festival.catchUp')} {f.afterwards}</p>
    </>}
  </section>;
}
