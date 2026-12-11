// «Мета дня: 5 хв музики» and the streak, on the course map and in the profile.
// Time comes from real music activity (lessons, games, trainer, festival); see use-music-time.js.
import {useEffect, useState} from 'react';
import {dailyState, readDaily, GOAL_SECONDS} from '../personal/daily.js';
import '../course-map/daily-plate.css';

const SOURCE_NAMES = {lesson: 'Уроки', game: 'Ігри', trainer: 'Тренажер', festival: 'Фестиваль'};
const minutes = s => Math.floor(s / 60);

export function useDaily(now) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    const changed = () => setVersion(v => v + 1);
    window.addEventListener('ear-daily-changed', changed);
    window.addEventListener('storage', changed);
    return () => { window.removeEventListener('ear-daily-changed', changed); window.removeEventListener('storage', changed); };
  }, []);
  return dailyState(now ?? new Date(), readDaily());
}

function Flame({lit}) {
  return <svg className={`daily-flame${lit ? ' is-lit' : ''}`} viewBox="0 0 32 40" aria-hidden="true">
    <defs><radialGradient id="daily-flame-g" cx="50%" cy="70%" r="65%"><stop offset="0" stopColor="#fff6c8"/><stop offset=".45" stopColor="#ffc24a"/><stop offset="1" stopColor="#f07a1e"/></radialGradient></defs>
    <path d="M16 2c2 7 10 11 10 22a10 10 0 0 1-20 0c0-6 3-9 5-12 0 4 2 6 4 6-1-6 0-11 1-16z" fill={lit ? 'url(#daily-flame-g)' : '#e3d6f3'} stroke={lit ? '#d9822b' : '#c9b5e6'} strokeWidth="1.5"/>
    <path d="M16 22c2 3 5 5 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z" fill={lit ? '#fffbe6' : '#f4eefc'}/>
  </svg>;
}

export default function DailyPlate({now, navigate, variant = 'map'}) {
  const d = useDaily(now);
  const [open, setOpen] = useState(false);
  const m = minutes(d.seconds), goal = minutes(GOAL_SECONDS);
  const sources = Object.entries(d.sources ?? {}).filter(([, s]) => s >= 30);
  return <section className={`daily-plate is-${variant}${d.done ? ' is-done' : ''}`} aria-label="Щоденна музика">
    <button type="button" className="daily-plate-main" aria-expanded={open} onClick={() => setOpen(o => !o)}>
      <span className="daily-greeting">{d.greeting}</span>
      <span className="daily-streak"><Flame lit={d.done || d.streak > 0}/><strong>Серія: {d.streak} дн.</strong></span>
      <span className="daily-goal">
        <span className="daily-goal-label">Мета дня: 5 хв музики <b>{d.done ? 'виконано!' : `${Math.min(m, goal)} / ${goal} хв`}</b></span>
        <span className="daily-bar" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(m, goal)} aria-label="Мета дня"><i style={{width: `${Math.round(d.ratio * 100)}%`}}/></span>
      </span>
    </button>
    {open && <div className="daily-details">
      <p>{d.done ? 'Сьогоднішню норму виконано — серія продовжується.' : 'Хвилини додаються самі, коли ти займаєшся: уроки, ігри, тренажер і фестиваль.'}</p>
      {sources.length > 0 && <ul>{sources.map(([k, s]) => <li key={k}>{SOURCE_NAMES[k]} · {minutes(s) || '<1'} хв</li>)}</ul>}
      {d.wins > 0 && <p>Перемог сьогодні: {d.wins}</p>}
      {navigate && <button type="button" className="quiet" onClick={() => navigate('profile', 'settings')}>Щоденні нагадування</button>}
    </div>}
  </section>;
}

/** Gentle in-app reminder: shown on return after the chosen time when the goal is not done yet. */
export function ReminderToast({onStart, onLater}) {
  const d = useDaily();
  return <div className="reminder-toast" role="status" aria-live="polite">
    <Flame lit={d.streak > 0}/>
    <strong>Час на 5 хвилин музики</strong>
    <p>{d.streak > 0 ? `Серія: ${d.streak} дн. Один урок або гра — і вона триває.` : 'Один урок або гра — і почнеться твоя серія.'}</p>
    <div className="reminder-toast-actions">
      <button type="button" className="quiet" onClick={onLater}>Пізніше</button>
      <button type="button" className="primary" onClick={onStart}>Почати</button>
    </div>
  </div>;
}
