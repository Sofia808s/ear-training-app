// Explore → Trainer (V5 app/03 §2 TR01–TR04).
// One screen: a recommendation from real independent answers, «Почати 10 завдань», skill presets
// with a level, the last session with its main confusion and the next training, and the
// per-skill bars. Sessions run in Practice with the shared, tested course controllers.

import {useMemo, useState} from 'react';
import {t} from '../i18n/index.js';
import {statistics} from '../personal/statistics.js';
import {PRESETS, DIFFICULTIES, recommendation, quickIntent, nextTraining} from '../practice/trainer.js';
import {PRACTICE_CATEGORIES} from '../practice/settings.js';

const wrap = body => `<svg viewBox="0 0 120 72" role="presentation">${body}</svg>`;
const staff = [0, 1, 2, 3, 4].map(i => `<path d="M8 ${16 + i * 9}H112" stroke="#B9A3D8" stroke-width="1.2"/>`).join('');
const head = (x, y, fill = '#2F2343') => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.4" transform="rotate(-20 ${x} ${y})" fill="${fill}"/>`;
const QUICK_CARDS = [
  {id: 'intervals', title: 'Інтервали', text: 'Відстань між двома звуками.', art: wrap(staff + head(34, 52) + head(80, 34, '#8950DB') + '<path d="M34 52 L80 34" stroke="#8950DB" stroke-width="1.6" stroke-dasharray="4 4"/>')},
  {id: 'chords', title: 'Акорди', text: 'Мажор, мінор та інші співзвуччя.', art: wrap(staff + head(60, 52) + head(60, 38, '#8950DB') + head(60, 24) + '<path d="M66 24V52" stroke="#2F2343" stroke-width="1.6"/>')},
  {id: 'rhythm', title: 'Ритм', text: 'Пульс і довгі та короткі звуки.', art: wrap([0, 1, 2, 3, 4, 5].map(i => `<rect x="${12 + i * 17}" y="${i % 2 ? 30 : 22}" width="12" height="${i % 2 ? 20 : 36}" rx="5" fill="${i % 3 ? '#8950DB' : '#E5B85C'}"/>`).join(''))},
  {id: 'memory', title: 'Мелодія', text: 'Запам’ятати й упізнати мотив.', art: wrap(staff + head(26, 50) + head(50, 42, '#8950DB') + head(74, 30) + head(98, 38, '#8950DB'))}
];

export default function TrainerSpace({store, catalog, navigate}) {
  const stats = useMemo(() => { try { return statistics(store.read(), catalog); } catch { return null; } }, [store, catalog]);
  const advice = recommendation(stats?.skills);
  const practice = store.practiceState();
  const sessions = practice.sessions.filter(s => !s.settings?.diagnostic && !s.settings?.eventId);
  const last = sessions.at(-1);
  const skills = stats ? Object.values(stats.skills).filter(s => s.total > 0) : [];
  const [level, setLevel] = useState('beginner');

  const start = intent => navigate('practice', intent);
  const quick = advice.kind === 'general' || !advice.category ? quickIntent() : quickIntent(advice.category);

  return <>
    <header className="explore-head compact trainer-head">
      <div>
        <span className="eyebrow">{t('trainer.eyebrow')}</span>
        <h1>{t('trainer.title')}</h1>
        <p>{t('trainer.intro')}</p>
      </div>
      {/* R18 tuning fork, static: the delivered file has no separate tines layer, so nothing
          vibrates (docs/FINAL/ART_INTAKE.json). Decorative here; no learning mechanic depends on it. */}
      <span className="trainer-hero trainer-hero-art" role="img" aria-label={t('trainer.heroLabel')}>
        <img src="/art/objects/r18-tuning-fork-static.webp" alt="" width="500" height="750" decoding="async"/>
      </span>
    </header>

    <section className="piece-section trainer-card">
      <h2>{t('trainer.recommendation')}</h2>
      <p>{advice.kind === 'weak' ? t('trainer.weak', {skill: advice.skill.label, percent: advice.percent, total: advice.skill.total})
        : advice.kind === 'steady' ? t('trainer.steady', {skill: advice.skill.label})
          : advice.kind === 'preliminary' ? t('trainer.preliminary', {skill: advice.skill.label, total: advice.skill.total})
          : t('trainer.general')}</p>
      <div className="trainer-actions">
        <button className="primary" onClick={() => start(quick)}>
          {advice.kind === 'general' ? t('trainer.quick') : t('trainer.quickFor', {skill: advice.skill.label})}
        </button>
        <button className="secondary" onClick={() => navigate('practice')}>{t('trainer.configure')}</button>
      </div>
    </section>

    {last && <LastSession last={last} start={start}/>}

    <section className="piece-section">
      <h2>Швидкий старт</h2>
      <div className="trainer-level" role="group" aria-label={t('trainer.level')}>
        {DIFFICULTIES.map(d => <button key={d} type="button" aria-pressed={level === d} onClick={() => setLevel(d)}>{t(`trainer.levels.${d}`)}</button>)}
      </div>
      <ul className="trainer-quick-cards">
        {QUICK_CARDS.map(card => {
          const preset = PRESETS.find(p => p.id === card.id);
          return <li key={card.id}><button type="button" className="trainer-quick-card" data-card={card.id} onClick={() => start(quickIntent(card.id, level))}
            aria-label={`${t('trainer.startPreset')}: ${card.title}, ${t(`trainer.levels.${level}`)}`}>
            <span className="trainer-quick-art" aria-hidden="true" dangerouslySetInnerHTML={{__html: card.art}}/>
            <strong>{card.title}</strong>
            <span>{preset?.description || card.text}</span>
          </button></li>;
        })}
      </ul>
      <button className="quiet trainer-manual" onClick={() => navigate('practice')}>{t('trainer.configure')}</button>
    </section>

    <section className="piece-section">
      <h2>{t('trainer.exercises')}</h2>
      <div className="explore-subentries">
        {[['echo', 'game:echo'], ['rhythm-game', 'game:rhythm-game']].map(([intent, key]) =>
          <button key={intent} className="subentry" onClick={() => start(intent)}>
            <strong>{t(`trainer.${intent === 'echo' ? 'echo' : 'rhythm'}`)}</strong>
            <span>{t(`trainer.${intent === 'echo' ? 'echoText' : 'rhythmText'}`)}</span>
            {practice.eventCheckpoints?.[key] && <small className="is-ready">{t('trainer.resume')}</small>}
          </button>)}
      </div>
    </section>

    {skills.length > 0 && <section className="piece-section">
      <h2>{t('trainer.skills')}</h2>
      <p className="section-note">{t('trainer.skillsNote')}</p>
      <ul className="skill-bars">{skills.map(s => <li key={s.id}>
        <span>{s.label}</span><meter min="0" max={s.total} value={s.correct}/><small>{s.correct} / {s.total}</small>
      </li>)}</ul>
      <p className="section-note">{t('trainer.historyCount', {n: sessions.length})}</p>
    </section>}
  </>;
}

function LastSession({last, start}) {
  const title = PRACTICE_CATEGORIES.find(c => c.id === last.settings?.category)?.title || t('trainer.title');
  const percent = last.total ? Math.round(last.correct / last.total * 100) : 0;
  const top = last.confusions?.[0];
  const next = last.settings ? nextTraining(last.settings, last) : null;
  return <section className="piece-section trainer-last">
    <h2>{t('trainer.lastTitle')}</h2>
    <p>{t('trainer.last', {title, correct: last.correct, total: last.total, percent})}</p>
    {top && <p>{t('trainer.lastConfusion', top)}</p>}
    {next && <>
      <p><strong>{t('trainer.nextTitle')}.</strong> {t(`trainer.summary.next.${next.key}`, next.values)}</p>
      <button className="secondary" onClick={() => start(next.intent)}>{t('trainer.startNext')}</button>
    </>}
  </section>;
}
