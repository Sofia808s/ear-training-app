// «Різдвяна мандрівка Україною»: the festival page (V10, src/festival/ui/FestivalV10.jsx).
// Shown only for an approved festival or in the preview channel (currentFestival).
// Earlier versions of the acts (components/festival/) are kept in the repository but no longer shown.
import {useMemo} from 'react';
import {currentFestival} from '../festivals/model.js';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import {JOURNEY} from '../festivals/journey.js';
import {unlockAll} from '../course-map/unlock.js';
import {tx} from '../festival/lang.js';
import FestivalV10 from '../festival/ui/FestivalV10.jsx';
import '../explore/explore.css';

export {previewFromLocation};
const FESTIVALS = [christmas];

export default function FestivalPage({services, now = new Date()}) {
  const found = currentFestival(FESTIVALS, undefined, now, previewFromLocation());
  const isPreview = Boolean(found?.preview);
  const store = useMemo(() => createFestivalStore(globalThis.localStorage, isPreview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY), [isPreview]);
  if (!found) return <section className="explore festival" data-no-translate><header className="explore-head">
    <h1>{tx({uk: 'Фестивалю зараз немає', en: 'There is no festival right now'})}</h1>
    <p>{tx({uk: 'Наступний фестиваль з’явиться тут, щойно його оголосять.', en: 'The next festival will appear here as soon as it is announced.'})}</p>
  </header></section>;
  return <FestivalV10 store={store} journeyId={JOURNEY.id} services={services} now={now} preview={isPreview || unlockAll()}/>;
}
