// Profile → «Роботи й обране»: game records and the trainer history (PACKAGE 06.6).
// Read-only views of what is already stored; they never change course results or XP.

import {t, formatDate} from '../i18n/index.js';
import {LEVELS} from '../explore/games.js';
import {GAMES, RECORD, recordKey} from './ExploreGames.jsx';
import {PRACTICE_CATEGORIES} from '../practice/settings.js';

export function PlayRecords({games = {}, navigate}) {
  const rows = GAMES.flatMap(id => LEVELS.flatMap(level => {
    const record = games[id]?.records?.[recordKey(level.id)];
    return record ? [{id, level, record}] : [];
  }));
  return <section className="piece-section profile-records">
    <h2>{t('profileActivity.records')}</h2>
    <p className="section-note">{t('profileActivity.recordsNote')}</p>
    {!rows.length && <p>{t('profileActivity.noRecords')}</p>}
    {rows.length > 0 && <ul className="profile-works">{rows.map(({id, level, record}) => <li key={id + level.id}>
      <div>
        <strong>{t(`explore.games.${id}.title`)} · {level.label}</strong>
        <small>{RECORD[id].show(record)}{record.at ? ` · ${formatDate(record.at, {day: 'numeric', month: 'long'})}` : ''}</small>
      </div>
      <div className="profile-work-actions">
        <button type="button" className="quiet" onClick={() => navigate('explore', `game:${id}`)}>{t('profileActivity.play')}</button>
      </div>
    </li>)}</ul>}
  </section>;
}

export function TrainerHistory({practice, navigate}) {
  const sessions = (practice?.sessions || []).filter(s => !s.settings?.diagnostic && !s.settings?.eventId).slice(-8).reverse();
  return <section className="piece-section profile-trainer">
    <h2>{t('profileActivity.trainer')}</h2>
    <p className="section-note">{t('profileActivity.trainerNote')}</p>
    {!sessions.length && <p>{t('profileActivity.noTrainer')}</p>}
    {sessions.length > 0 && <ul className="profile-works">{sessions.map(s => {
      const title = PRACTICE_CATEGORIES.find(c => c.id === s.settings?.category)?.title || t('trainer.title');
      const top = s.confusions?.[0];
      return <li key={s.id}>
        <div>
          <strong>{title} · {t('profileActivity.score', {correct: s.correct, total: s.total})}</strong>
          <small>{formatDate(s.lastAttemptAt, {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})}</small>
          {top && <small>{t('trainer.lastConfusion', top)}</small>}
        </div>
      </li>;
    })}</ul>}
    <button type="button" className="secondary" onClick={() => navigate('explore', 'trainer')}>{t('profileActivity.toTrainer')}</button>
  </section>;
}
