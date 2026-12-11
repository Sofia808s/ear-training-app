// Temporary festival page. Shown only for an approved festival, or in an explicit dev preview
// (?festival-preview=christmas&festival-day=YYYY-MM-DD&festival-start=…&festival-end=…).
import {t} from '../i18n/index.js';
import {useMemo, useState} from 'react';
import {currentFestival, festivalProgress} from '../festivals/model.js';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import FestivalChapter from './FestivalChapter.jsx';
import {christmas} from '../festivals/christmas.js';
import {christmasScene} from '../festivals/scene.js';
import '../explore/explore.css';
import FestivalStar from './FestivalStar.jsx';
import FestivalIntro, {introSeen} from './FestivalIntro.jsx';
import {seasonState} from '../festivals/season.js';
import {APPROVED_DATES} from '../festivals/model.js';
import {previewFromLocation} from '../festivals/preview.js';

const FESTIVALS = [christmas];
const MECHANIC_ROUTE = {'game:trail': ['explore', 'game:trail'], 'game:pulse': ['explore', 'game:pulse'], 'game:memory': ['explore', 'game:memory'],
  'game:detective': ['explore', 'game:detective'], experiments: ['explore', 'experiments'], dictation: ['lesson', 'melodic-dictation'], intervals: ['practice', 'quick-intervals']};

export {previewFromLocation};

export default function FestivalPage({navigate, services, now = new Date()}) {
  const found = currentFestival(FESTIVALS, undefined, now, previewFromLocation());
  const isPreview = Boolean(found?.preview);
  const store = useMemo(() => createFestivalStore(globalThis.localStorage, isPreview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY), [isPreview]);
  const [openId, setOpenId] = useState(null);
  const [intro, setIntro] = useState(() => found ? !introSeen(found.festival.id) && !document.querySelector('.tour-layer') : false);
  const [, setVersion] = useState(0);
  const changed = () => setVersion(v => v + 1);
  if (!found) return <section className="explore festival"><header className="explore-head"><h1>{t('festival.none')}</h1><p>{t('festival.noneText')}</p></header></section>;
  const {festival: f, state, preview} = found;
  const record = store.record(f.id), progress = festivalProgress(f, record);
  const opened = f.chapters.findIndex(c => c.id === openId);
  if (opened >= 0 && opened < state.openChapters && services?.audio)
    return <FestivalChapter key={f.chapters[opened].id} festival={f} chapter={f.chapters[opened]} number={opened + 1} store={store} audio={services.audio}
      onClose={() => { setOpenId(null); changed(); }} onChanged={changed}
      onNext={opened + 1 < state.openChapters ? () => { setOpenId(f.chapters[opened + 1].id); changed(); } : null}/>;
  return <section className="explore festival">
    {intro && <FestivalIntro festival={f} audio={services?.audio} onDone={() => setIntro(false)}/>}
    <header className="explore-head">
      <span className="eyebrow">{state.phase === 'active' || preview ? `Фестиваль триває · ${seasonState(preview ? previewFromLocation().dates : APPROVED_DATES[f.id]).range}` : state.phase === 'announce' ? t('festival.soon', {days: state.daysToStart}) : state.phase === 'ended' ? t('festival.ended') : state.countdown ? t('festival.countdown', {days: state.daysLeft + 1}) : t('festival.day', {n: state.dayNumber, total: state.length})}</span>
      <h1>{f.title}</h1>
      <div className="festival-page-star"><FestivalStar done={progress.done} total={f.chapters.length} size={96} id="fp"/></div>
      <p>{state.phase === 'announce' ? f.teaser : f.subtitle}</p>
    </header>
    <div className="microscope-paper festival-art" dangerouslySetInnerHTML={{__html: christmasScene({openChapters: state.openChapters, total: f.chapters.length, done: progress.done})}}/>
    {state.phase !== 'announce' && <>
      <section className="piece-section"><p>{f.intro.text}</p>
        <p className="festival-progress">{t('festival.progress', {done: progress.done, total: progress.total})}</p></section>
      {progress.completed && <section className="piece-section festival-reward" role="status">
        <svg viewBox="0 0 80 80" aria-hidden="true" className="reward-star"><circle cx="40" cy="40" r="36" fill="#fff6dc" stroke="#d8ae4f" strokeWidth="3"/><path d="M40 14 l7 17 18 2 -14 12 5 18 -16 -10 -16 10 5 -18 -14 -12 18 -2z" fill="#f2c45a" stroke="#b88a2a" strokeWidth="1.5"/></svg>
        <div><h2>{f.reward.title}</h2><p>{f.finale}</p></div>
      </section>}
      <ol className="festival-chapters">{f.chapters.map((c, i) => {
        const open = i < state.openChapters, done = Boolean(record.chapters[c.id]?.completed);
        const started = !done && record.chapters[c.id]?.answers?.length > 0;
        const go = () => { if (c.mechanic === 'festival') setOpenId(c.id); else { const [route, id] = MECHANIC_ROUTE[c.mechanic] || ['explore', '']; navigate(route, id); } };
        return <li key={c.id} className={(open ? 'is-open' : 'is-locked') + (done ? ' is-done' : '')}>
          <span className="chapter-number" aria-label={done ? t('festival.chapterDoneShort') : undefined}>{done ? '✓' : i + 1}</span>
          <div><h2>{c.title}</h2><p>{c.culture}</p>{open && <p className="section-note">{c.mission}</p>}</div>
          {open ? <button className={done ? 'quiet' : 'secondary'} onClick={go}>{done ? t('festival.replay') : started ? t('festival.resume') : t('festival.go')}</button> : <small>{t('festival.later')}</small>}
        </li>;
      })}</ol>
      <p className="section-note">{t('festival.catchUp')} {f.afterwards}</p>
    </>}
  </section>;
}
