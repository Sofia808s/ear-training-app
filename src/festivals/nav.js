// Which temporary festival entry the navigation shows, if any.
// Only a festival with dates approved by the author (APPROVED_DATES) appears, while it is
// announced or running; or any festival in an explicit local preview (?festival-preview=…).
// The earlier calendar-driven «winter season» no longer gets a menu item (V5: no seasonal
// event is activated automatically); its saved practice records stay in the data and backups.
import {currentFestival} from './model.js';
import {christmas} from './christmas.js';
import {t} from '../i18n/index.js';
import {countdownBadge} from './journey.js';

export function festivalNavEntry(now = new Date(), {festivals = [christmas], approved, preview = null} = {}) {
  const found = currentFestival(festivals, approved, now, preview);
  if (found && (found.preview || ['announce', 'active'].includes(found.state.phase))) return {route: 'festival', label: t('nav.festival'), badge: countdownBadge(now)};
  return null;
}
