// The one persistent navigation of the product: Курси · Відкриття · Профіль,
// plus a temporary festival entry only while a festival is announced or running.
// Desktop: a compact side rail. Phone: a bottom bar. Never rendered inside a lesson.
import {t} from '../i18n/index.js';
import {Avatar} from './PersonalArt.jsx';
import {festivalNavEntry} from '../festivals/nav.js';
import {previewFromLocation} from '../festivals/preview.js';
import '../theme/app-nav.css';

const COURSE_SCREENS = ['home', 'course'];

function Icon({name}) {
  const common = {width: 26, height: 26, viewBox: '0 0 26 26', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true};
  if (name === 'courses') return <svg {...common}><path d="M4 20c4-1 5-6 9-6s5 4 9 2"/><circle cx="5" cy="19.5" r="2"/><circle cx="13" cy="14" r="2"/><circle cx="21.5" cy="15.5" r="2"/><path d="M13 12V5l5-1v6"/></svg>;
  if (name === 'explore') return <svg {...common}><path d="M13 3l2.4 6.6L22 12l-6.6 2.4L13 21l-2.4-6.6L4 12l6.6-2.4z"/></svg>;
  return <svg {...common}><path d="M13 3l1.6 4.4L19 9l-4.4 1.6L13 15l-1.6-4.4L7 9l4.4-1.6zM6 17l.8 2.2L9 20l-2.2.8L6 23l-.8-2.2L3 20l2.2-.8zM19 16l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4L17 18l1.4-.6z"/></svg>;
}

export default function AppNav({screen, navigate, now, profile}) {
  const festival = festivalNavEntry(now, {preview: previewFromLocation()});
  const items = [
    {id: 'courses', route: 'home', label: t('nav.courses'), current: COURSE_SCREENS.includes(screen)},
    {id: 'explore', route: 'explore', label: t('nav.explore'), current: screen === 'explore'},
    festival && {id: 'festival', route: festival.route, label: festival.label, badge: festival.badge, current: screen === festival.route, temporary: true},
    {id: 'profile', route: 'profile', label: t('nav.profile'), current: screen === 'profile'}
  ].filter(Boolean);
  return <nav className="app-nav" aria-label={t('nav.label')}>
    <button className="app-nav-brand" onClick={() => navigate('home')} aria-label={t('nav.home')}>
      <img className="app-nav-mark" src="/icons/icon-96.png" alt="" width="40" height="40" aria-hidden="true"/>
    </button>
    <ul>
      {items.map(item => <li key={item.id}>
        <button className={`app-nav-item${item.temporary ? ' is-temporary' : ''}`} data-nav-id={item.id} aria-current={item.current ? 'page' : undefined} onClick={() => navigate(item.route)}>
          <span className="app-nav-icon">{item.id === 'profile' ? <Avatar kind={profile?.avatar} size={28}/> : <Icon name={item.id}/>}{item.badge && <span className="app-nav-badge" title="До завершення фестивалю"><span className="sr-only">Залишилось </span>{item.badge}</span>}</span>
          <span className="app-nav-label">{item.label}</span>
        </button>
      </li>)}
    </ul>
  </nav>;
}
