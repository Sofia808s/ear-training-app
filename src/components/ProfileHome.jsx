// The two zones of the profile: a hero card and a showcase (medals + skill cards).
// Everything else (settings, statistics, works) opens as a sheet from here.
import {Flame, BookOpen, Sparkles, Settings as Gear, ChevronRight, Heart} from 'lucide-react';
import {PATREON_URL, supportAvailable} from '../core/support.js';
import {Avatar, AchievementArt} from './PersonalArt.jsx';

const RANKS = [[0, 'Новачок слуху'], [1, 'Слухач'], [6, 'Уважний слухач'], [16, 'Знавець інтервалів'], [31, 'Майстер слуху'], [51, 'Маестро']];
export const rankOf = lessons => RANKS.filter(([min]) => lessons >= min).at(-1)[1];

/** Tone of each skill card, with the app skills it summarises. */
const SKILL_CARDS = [
  {id: 'ear', title: 'Слух', tone: 'teal', parts: ['pitch', 'intervals', 'mode', 'memory'], hint: 'Висота, інтервали, лад'},
  {id: 'rhythm', title: 'Ритм', tone: 'coral', parts: ['rhythm'], hint: 'Пульс і тривалості'},
  {id: 'harmony', title: 'Гармонія', tone: 'gold', parts: ['harmony'], hint: 'Акорди й співзвуччя'}
];
export function skillPercent(stats, parts) {
  let correct = 0, total = 0;
  for (const id of parts) { const s = stats.skills?.[id]; if (s) { correct += s.correct; total += s.total; } }
  return total ? Math.round((correct / total) * 100) : null;
}

export function ProfileHero({profile, rank, stats, xp, onSettings}) {
  return <section className="profile-hero-card" aria-label="Мій профіль">
    <button type="button" className="profile-gear" onClick={onSettings} aria-label="Налаштування"><Gear size={26} aria-hidden="true"/><span>Налаштування</span></button>
    <div className="profile-hero-main">
      <span className="profile-hero-avatar"><Avatar kind={profile.avatar} size={96}/></span>
      <div className="profile-hero-text"><h1>{profile.name || 'Твій профіль'}</h1><p className="profile-rank">{rank}</p></div>
    </div>
    <ul className="profile-badges" aria-label="Мої цифри">
      <li><Flame size={22} aria-hidden="true"/><strong>{stats.streak?.current ?? 0}</strong><span>днів підряд</span></li>
      <li><BookOpen size={22} aria-hidden="true"/><strong>{stats.completed.length}<small>/{stats.available.length}</small></strong><span>уроків</span></li>
      <li><Sparkles size={22} aria-hidden="true"/><strong>{xp}</strong><span>XP</span></li>
    </ul>
  </section>;
}

export function ProfileShowcase({achievements, stats, onMore}) {
  const earned = achievements.filter(a => a.unlocked).length;
  // The screen shows earned medals first and the nearest locked ones; the full list with conditions lives in the sheet.
  const shelf = [...achievements].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || (b.value / b.target) - (a.value / a.target)).slice(0, 5);
  return <section className="profile-showcase-v2" aria-labelledby="showcase-title">
    <div className="showcase-head"><h2 id="showcase-title">Нагороди</h2><span>{earned} із {achievements.length}</span></div>
    <ul className="medal-shelf">
      {shelf.map(a => <li key={a.id} className={`medal ${a.unlocked ? 'is-earned' : 'is-locked'}`}>
        <span className="medal-disc"><AchievementArt id={a.id} unlocked={a.unlocked}/></span>
        <span className="medal-name">{a.title}</span>
        <span className="sr-only">{a.unlocked ? 'Отримано' : `Ще закрито: ${a.value} із ${a.target}`}</span>
      </li>)}
    </ul>
    <div className="showcase-head"><h2>Мої навички</h2></div>
    <ul className="skill-cards">
      {SKILL_CARDS.map(c => {
        const pct = skillPercent(stats, c.parts);
        return <li key={c.id} className={`skill-card tone-${c.tone}`}>
          <strong>{c.title}</strong><span className="skill-hint">{c.hint}</span>
          <div className="skill-meter" role="progressbar" aria-label={`${c.title}: точність`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct ?? 0}><i style={{width: `${pct ?? 0}%`}}/></div>
          <span className="skill-value">{pct === null ? 'Ще немає вправ' : `${pct}% правильно`}</span>
        </li>;
      })}
    </ul>
    <div className="showcase-more">
      <button type="button" className="profile-link" onClick={() => onMore('stats')}>Статистика<ChevronRight size={18} aria-hidden="true"/></button>
      <button type="button" className="profile-link" onClick={() => onMore('works')}>Роботи й обране<ChevronRight size={18} aria-hidden="true"/></button>
      <button type="button" className="profile-link" onClick={() => onMore('achievements')}>Усі досягнення<ChevronRight size={18} aria-hidden="true"/></button>
    </div>
  </section>;
}

/** Voluntary support: one calm card, no paywall and no pop-ups. */
export function SupportCard() {
  if (!supportAvailable()) return null;
  return <section className="support-card" aria-labelledby="support-card-title">
    <span className="support-card-icon" aria-hidden="true"><Heart size={26}/></span>
    <div><h2 id="support-card-title">Підтримати EarTrainingApp</h2><p>Застосунок безкоштовний і без реклами. Якщо він тобі корисний, допоможи йому рости.</p></div>
    <a className="support-card-link" href={PATREON_URL} target="_blank" rel="noopener noreferrer">Patreon<ChevronRight size={18} aria-hidden="true"/></a>
  </section>;
}
