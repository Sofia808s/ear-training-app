// Which temporary festival entry the navigation shows, if any.
// A new festival (approved dates, announce or active) wins. Until one is approved,
// the earlier seasonal event stays reachable while its own season runs, so saved
// progress in it is never stranded. Nothing here activates anything.
import {currentFestival} from './model.js';
import {christmas} from './christmas.js';
import {festivalVisible} from '../course-map/model.js';
import {t} from '../i18n/index.js';

export function festivalNavEntry(now = new Date(), {festivals = [christmas], approved, legacyVisible = festivalVisible} = {}) {
  const found = currentFestival(festivals, approved, now);
  if (found && ['announce', 'active'].includes(found.state.phase)) return {route: 'festival', label: t('nav.festival')};
  if (legacyVisible(now)) return {route: 'events', label: t('nav.festival')};
  return null;
}
