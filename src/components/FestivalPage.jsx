// «Різдвяна мандрівка Україною»: the festival page. A night splash with the eight-ray star and the
// choice of role, then a panorama with a live countdown, three concert scenes that open by date
// (all open in preview), their nine acts, and the trophy showcase with the endless «Святковий Джем».
//
// Shown only for an approved festival or in the preview channel (currentFestival).
import {useEffect, useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import {currentFestival} from '../festivals/model.js';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {christmas} from '../festivals/christmas.js';
import {previewFromLocation} from '../festivals/preview.js';
import {preloadCarols, carol} from '../festivals/carols.js';
import {JOURNEY, ACT_IDS, ROLES, countdownText, sceneOpen, opensLabel, journeyProgress, sceneProgress, jamOpen, rehearsalOpen, rehearsalDays} from '../festivals/journey.js';
import {kyivDay} from '../festivals/model.js';
import {unlockAll} from '../course-map/unlock.js';
import {artImage} from '../design/art-v7.js';
import {recordActivity} from '../personal/daily.js';
import FestivalStar from './FestivalStar.jsx';
import {ACTS as LATER_ACTS, EncoreAct} from './festival/Acts.jsx';
import {WEEK_ONE_ACTS, FestiveBox} from './festival/WeekOne.jsx';

const ACTS = {...LATER_ACTS, ...WEEK_ONE_ACTS};
import '../explore/explore.css';
import '../festivals/festival-v7.css';

export {previewFromLocation};
const FESTIVALS = [christmas];
const BELLS = {duration: 5, events: [[67, 0], [74, .35], [79, .7], [71, 1.1], [86, 1.6]].map(([m, at]) => ({at, duration: 3, notes: [m], velocity: .32}))};

function Sparkles({count = 34}) {
  return <div className="fest-sky" aria-hidden="true">
    {Array.from({length: count}, (_, i) => <i key={i} style={{left: `${(i * 37 + 11) % 100}%`, top: `${(i * 23 + 7) % 82}%`, animationDelay: `${(i % 9) * .45}s`, '--s': 0.6 + (i % 4) * 0.35}}/>)}
  </div>;
}

function Splash({journey, onRole, onClose, rays, now}) {
  useEffect(() => { document.querySelector('.fest-splash .fest-role')?.focus({preventScroll: true}); }, []);
  const hero = artImage('festival-hero', '100vw');
  return createPortal(<div className="fest-splash" role="dialog" aria-modal="true" aria-labelledby="fest-splash-title">
    <img className="fest-splash-art" {...hero} alt="" decoding="async" fetchPriority="high"/>
    <Sparkles count={44}/>
    <div className="fest-splash-inner">
      <div className="fest-splash-star"><FestivalStar done={rays} total={8} size={92} id="fsp"/><small>Зірка мандрівки: променів {rays} із 8</small></div>
      <p className="fest-countdown">{countdownText(now)}</p>
      <h1 id="fest-splash-title">{JOURNEY.title}</h1>
      <p className="fest-splash-lead">Три тижні святкових концертів: від колядницької площі до сцени Карнеґі-холу. Обери, як мандруватимеш:</p>
      <div className="fest-roles">
        {Object.values(ROLES).map(r => <button key={r.id} type="button" className={`fest-role${journey.role === r.id ? ' is-current' : ''}`} onClick={() => onRole(r.id)}>
          <strong>{r.title}</strong><span>{r.text}</span>
        </button>)}
      </div>
      {journey.role && <button type="button" className="fest-link" onClick={onClose}>Залишити роль «{ROLES[journey.role].title}»</button>}
    </div>
  </div>, document.body);
}

function SceneCard({scene, open, progress, onOpen}) {
  const img = artImage(scene.art, '(max-width: 700px) 100vw, 420px');
  return <li className={`fest-scene-card${open ? '' : ' is-locked'}${progress.complete ? ' is-done' : ''}`}>
    <figure><img {...img} alt="" loading="lazy" decoding="async"/>{!open && <figcaption className="fest-lock"><span aria-hidden="true">🔒</span>{opensLabel(scene)}</figcaption>}</figure>
    <div className="fest-scene-text">
      <span className="fest-premiere">{scene.premiere}</span>
      <span className="fest-eyebrow">Сцена {scene.number}{open ? ` · ${progress.done} із ${progress.total}` : ''}</span>
      <h2>{scene.title}</h2>
      <p>{scene.text}</p>
      {!open && <ul className="fest-teaser" aria-label="У програмі">{scene.acts.map(a => <li key={a.id}>{a.title}</li>)}</ul>}
      {open && <button type="button" className={progress.complete ? 'secondary' : 'primary'} onClick={onOpen}>{progress.complete ? 'Повернутися на сцену' : progress.done ? 'Продовжити концерт' : 'Вийти на сцену'}</button>}
    </div>
  </li>;
}

function SceneView({scene, journey, role, audio, timelines, onBack, onAct, seed}) {
  const first = scene.acts.findIndex(a => !journey.acts[`${scene.id}.${a.id}`]?.done);
  const [current, setCurrent] = useState(first < 0 ? 0 : first);
  const act = scene.acts[current], key = `${scene.id}.${act.id}`;
  const Act = ACTS[key];
  const img = artImage(scene.art, '(max-width: 700px) 100vw, 1100px');
  const finish = result => {
    onAct(key, result);
    const next = scene.acts.findIndex((a, i) => i > current && !journey.acts[`${scene.id}.${a.id}`]?.done);
    if (next >= 0) setCurrent(next);
  };
  return <section className="fest-scene" aria-labelledby="fest-scene-title">
    <figure className="fest-scene-banner"><img {...img} alt="" decoding="async"/><Sparkles count={18}/></figure>
    <div className="fest-scene-head">
      <button type="button" className="quiet" onClick={onBack}>← До програми фестивалю</button>
      <span className="fest-eyebrow">Сцена {scene.number} · {ROLES[role].title}</span>
      <h1 id="fest-scene-title">{scene.title}</h1>
    </div>
    <ol className="fest-act-tabs">
      {scene.acts.map((a, i) => {
        const done = journey.acts[`${scene.id}.${a.id}`]?.done;
        return <li key={a.id}><button type="button" aria-current={i === current ? 'step' : undefined} className={done ? 'is-done' : ''} onClick={() => setCurrent(i)}>
          <span aria-hidden="true">{done ? '✓' : i + 1}</span>{a.title}{done && <span className="sr-only"> (пройдено)</span>}
        </button></li>;
      })}
    </ol>
    <article className="fest-act" key={key}>
      <h2>{act.title}</h2>
      <p className="fest-act-text">{act.text}</p>
      {'UA08' in timelines ? <Act audio={audio} timelines={timelines} role={ROLES[role]} seed={seed + current * 7} onDone={finish}/> : <p className="fest-status is-info" role="status">Музиканти налаштовуються…</p>}
    </article>
  </section>;
}

/** «Святкова скринька дня»: quick mini-challenges on the carols, fresh on every visit. */
function BoxCard({journey, now, preview, onStart}) {
  if (!rehearsalOpen(now) && !preview) return null;
  const doneToday = Boolean(journey.rehearsals?.[kyivDay(now)]);
  const days = rehearsalDays(journey);
  return <section className="fest-rehearsal fest-box-card" aria-labelledby="fest-rehearsal-title">
    <span className="fest-box-icon" aria-hidden="true"><i/><b/></span>
    <div>
      <span className="fest-eyebrow">Щоденна святкова репетиція · до 7 січня</span>
      <h2 id="fest-rehearsal-title">Святкова скринька дня</h2>
      <p>Швидкі виклики на колядках: вгадай колядку за першими нотами, злови темп дзвіночків, виправ ноту. Щоразу новий.</p>
      <p className="fest-rehearsal-days">{doneToday ? 'Сьогоднішню скриньку відкрито ✓' : 'Сьогодні скринька ще чекає'} · Днів репетицій: {days}</p>
    </div>
    <button type="button" className="primary" onClick={onStart}>{doneToday ? 'Ще один виклик' : 'Відкрити скриньку'}</button>
  </section>;
}

function BoxView({now, audio, timelines, onDone, onBack}) {
  const day = Math.floor((Date.parse(kyivDay(now) + 'T00:00:00Z') - Date.parse(JOURNEY.start + 'T00:00:00Z')) / 86400000);
  return <section className="fest-scene" aria-labelledby="fest-box-title">
    <div className="fest-scene-head">
      <button type="button" className="quiet" onClick={onBack}>← До програми фестивалю</button>
      <span className="fest-eyebrow">Щоденна святкова репетиція</span>
      <h1 id="fest-box-title">Святкова скринька дня</h1>
    </div>
    <article className="fest-act">{'UA08' in timelines && <FestiveBox day={day} audio={audio} timelines={timelines} onWin={onDone}/>}</article>
  </section>;
}

function Trophy({progress, journey, onJam, canJam, onSaveSolo, soloSaved}) {
  const img = artImage('festival-trophy', '(max-width: 700px) 100vw, 520px');
  return <section className={`fest-trophy${progress.complete ? ' is-won' : ''}`} aria-labelledby="fest-trophy-title">
    <figure><img {...img} alt="Золота восьмипроменева зірка на постаменті" loading="lazy" decoding="async"/></figure>
    <div>
      <span className="fest-eyebrow">Вітрина нагород</span>
      <h2 id="fest-trophy-title">{JOURNEY.trophy.title} {JOURNEY.trophy.season}</h2>
      {progress.complete
        ? <p>Усі {progress.total} номерів зіграно. Зірка сезону світить у твоєму профілі.</p>
        : <p>Зіграно номерів: {progress.done} із {progress.total}. Кожен зіграний номер запалює зірку мандрівки; коли зіграно всі, нагорода переходить у профіль.</p>}
      {progress.complete && <div className="fest-actions">
        {journey.lastSolo && <button type="button" className="secondary" onClick={onSaveSolo} disabled={soloSaved}>{soloSaved ? 'Соло збережено в профілі' : 'Зберегти соло в профіль'}</button>}
        {canJam && <button type="button" className="primary" onClick={onJam}>Святковий Джем</button>}
      </div>}
    </div>
  </section>;
}

export default function FestivalPage({services, now = new Date()}) {
  const found = currentFestival(FESTIVALS, undefined, now, previewFromLocation());
  const isPreview = Boolean(found?.preview);
  const preview = isPreview || unlockAll();
  const store = useMemo(() => createFestivalStore(globalThis.localStorage, isPreview ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY), [isPreview]);
  const [version, setVersion] = useState(0);
  const journey = useMemo(() => store.journey(JOURNEY.id), [store, version]);
  const [splash, setSplash] = useState(() => !journey.role && !document.querySelector('.tour-layer'));
  const [sceneId, setSceneId] = useState(null);
  const [jam, setJam] = useState(false);
  const [rehearsal, setRehearsal] = useState(false);
  const [showcase, setShowcase] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [seed] = useState(() => 1 + Math.floor(Math.random() * 100000));
  useEffect(() => { preloadCarols().then(() => setLoaded(true)); }, []);
  if (!found) return <section className="explore festival"><header className="explore-head"><h1>Фестивалю зараз немає</h1><p>Наступний фестиваль з'явиться тут, щойно його оголосять.</p></header></section>;
  const timelines = loaded ? {UA01: carol('UA01'), UA05: carol('UA05'), UA07: carol('UA07'), UA08: carol('UA08')} : {};
  const progress = journeyProgress(journey);
  const update = change => { store.updateJourney(JOURNEY.id, change); setVersion(v => v + 1); };
  const chooseRole = id => {
    update(j => ({...j, role: id}));
    try { services?.audio?.playScore({...BELLS, events: BELLS.events.map(e => ({...e}))}).catch(() => {}); } catch { /* sound is optional */ }
    setSplash(false);
  };
  const onAct = (key, result = {}) => {
    const first = !journey.acts[key]?.done;
    const wasComplete = journeyProgress(journey).complete;
    update(j => {
      const acts = {...j.acts, [key]: {done: true, at: new Date().toISOString(), tries: (j.acts[key]?.tries ?? 0) + 1}};
      const next = {...j, acts, lastSolo: result.solo ?? j.lastSolo ?? null};
      if (journeyProgress(next).complete && !next.trophyAt) next.trophyAt = new Date().toISOString();
      return next;
    });
    if (first) recordActivity('festival', {win: true});
    if (!wasComplete && journeyProgress(store.journey(JOURNEY.id)).complete) setShowcase(true);
  };
  const scene = JOURNEY.scenes.find(s => s.id === sceneId);
  const role = journey.role ?? 'guest';
  const hero = artImage('festival-hero', '(max-width: 700px) 100vw, 1400px');
  const sceneOpenNow = s => sceneOpen(s, now, {preview});
  return <section className="festival-v7">
    {showcase && createPortal(<div className="fest-splash fest-showcase" role="dialog" aria-modal="true" aria-labelledby="fest-trophy-title">
      <Sparkles count={50}/>
      <div className="fest-splash-inner">
        <Trophy progress={progress} journey={journey} canJam onJam={() => { setShowcase(false); setSceneId(null); setJam(true); }}
          soloSaved={Boolean(journey.solo && journey.lastSolo && journey.solo.at === journey.lastSolo.at)} onSaveSolo={() => update(j => ({...j, solo: j.lastSolo}))}/>
        <button type="button" className="fest-link" onClick={() => { setShowcase(false); setSceneId(null); }}>До програми фестивалю</button>
      </div>
    </div>, document.body)}
    {splash && <Splash journey={journey} rays={progress.rays} now={now} onRole={chooseRole} onClose={() => setSplash(false)}/>}
    {jam && <section className="fest-scene">
      <div className="fest-scene-head"><button type="button" className="quiet" onClick={() => setJam(false)}>← До програми фестивалю</button>
        <span className="fest-eyebrow">До 7 січня</span><h1>Святковий Джем</h1></div>
      <article className="fest-act"><p className="fest-act-text">Безкінечний супровід «Щедрика»: усі клавіші звучать злагоджено, грай у будь-який момент.</p>
        <EncoreAct jam audio={services?.audio} timelines={timelines} role={ROLES[role]} onDone={r => update(j => ({...j, lastSolo: r.solo}))}/></article>
    </section>}
    {rehearsal && !jam && <BoxView now={now} audio={services?.audio} timelines={timelines}
      onBack={() => setRehearsal(false)}
      onDone={() => {
        const day = kyivDay(now), first = !journey.rehearsals?.[day];
        update(j => ({...j, rehearsals: {...(j.rehearsals ?? {}), [day]: true}}));
        recordActivity('festival', {win: true});
        if (first) setVersion(v => v + 1);
      }}/>}
    {!jam && !rehearsal && scene && <SceneView scene={scene} journey={journey} role={role} audio={services?.audio} timelines={timelines} seed={seed} onAct={onAct} onBack={() => setSceneId(null)}/>}
    {!jam && !rehearsal && !scene && <>
      <header className="fest-hero">
        <img className="fest-hero-art" {...hero} alt="" decoding="async" fetchPriority="high"/>
        <Sparkles/>
        <div className="fest-hero-text">
          <p className="fest-countdown">{countdownText(now)}</p>
          <h1>{JOURNEY.title}</h1>
          <p>11 грудня — 7 січня · три тижні концертів, {ACT_IDS.length} музичних номерів.</p>
          <button type="button" className="fest-role-chip" onClick={() => setSplash(true)}>Роль: {ROLES[role].title} · змінити</button>
        </div>
        <div className="fest-hero-star"><FestivalStar done={progress.rays} total={8} size={120} id="fhs"/><small>Променів: {progress.rays} із 8</small></div>
      </header>
      <BoxCard journey={journey} now={now} preview={preview} onStart={() => { setSceneId(null); setRehearsal(true); window.scrollTo(0, 0); }}/>
      <ol className="fest-scenes">
        {JOURNEY.scenes.map(s => <SceneCard key={s.id} scene={s} open={sceneOpenNow(s)} progress={sceneProgress(s, journey)} onOpen={() => setSceneId(s.id)}/>)}
      </ol>
      <Trophy progress={progress} journey={journey} canJam={jamOpen(journey, now) || (preview && progress.complete)} onJam={() => setJam(true)}
        soloSaved={Boolean(journey.solo && journey.lastSolo && journey.solo.at === journey.lastSolo.at)} onSaveSolo={() => update(j => ({...j, solo: j.lastSolo}))}/>
      {preview && <p className="fest-preview-note">Режим перегляду (?dev=1): усі три тижні відкриті. У публічній версії другий тиждень відкриється 19 грудня, третій — 25 грудня.</p>}
    </>}
  </section>;
}
