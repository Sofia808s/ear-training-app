// «Різдвяна мандрівка Україною», V10: the festival screen.
//   • a night splash with the festival art and the choice of role («Гість свята» / «Соліст»);
//   • the velvet-and-gold hero with the live countdown and the star of the journey;
//   • «Святкова скринька дня», a three-act daily performance with the week's constellation;
//   • three weeks of seven concerts (week 2 opens on 19 December, week 3 on 25 December;
//     ?dev=1 in the preview channel opens all), every concert with four musical parts;
//   • the trophy showcase with the festival trophy art.
// Every text is a {uk, en} pair; the root carries data-no-translate so the page-wide English
// layer never mixes words into it.
import {useEffect, useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import {artImage} from '../../design/art-v7.js';
import {recordActivity} from '../../personal/daily.js';
import {preloadCarols, carol} from '../../festivals/carols.js';
import FestivalStar from '../../components/FestivalStar.jsx';
import {tx, W, plural} from '../lang.js';
import {piece as pieceOf} from '../material.js';
import {WEEKS, concertsOf} from '../concerts.js';
import {weekOpen, partsDone, concertDone, finishPart, weekProgress, festivalProgress, festivalClock, festivalDay, boxOpen, sparksOfWeek, finishBoxAct, boxToday, ROLES} from '../progress.js';
import {useStage, Note} from './kit.jsx';
import {SameDiffPart, CadencePart, DialoguePart, MeterPart, ModePickPart, VoicesPart, ContourPart, StepsPart, ClimaxPart, ColourPart, FixPart} from './parts-listen.jsx';
import {EchoPart, PulsePart, CuePart, EntryPart, SilentPart, TempoPart, ModeFindPart, SoloPart, RebuildPart, AccompPart} from './parts-play.jsx';
import {BellRolePart, BellTunePart, BellFalsePart, BellComposePart} from './parts-bells.jsx';
import DailyBox, {Constellation} from './DailyBox.jsx';
import '../festival-v10.css';

const PARTS = {
  echo: EchoPart, entry: EntryPart, pulse: PulsePart, cue: CuePart, silent: SilentPart, tempo: TempoPart,
  modeFind: ModeFindPart, solo: SoloPart, rebuild: RebuildPart, accomp: AccompPart,
  sameDiff: SameDiffPart, cadence: CadencePart, dialogue: DialoguePart, meter: MeterPart, modePick: ModePickPart,
  voices: VoicesPart, contour: ContourPart, steps: StepsPart, climax: ClimaxPart, colour: ColourPart, fix: FixPart,
  bellRole: BellRolePart, bellTune: BellTunePart, bellFalse: BellFalsePart, bellCompose: BellComposePart
};
const TITLE = {uk: 'Різдвяна мандрівка Україною', en: 'A Christmas journey through Ukraine'};
const TROPHY = {uk: 'Золота Вифлеємська Зірка · сезон 2026–2027', en: 'The Golden Star of Bethlehem · season 2026–2027'};
const DATES = {uk: '11 грудня — 7 січня', en: '11 December – 7 January'};
const DAYS = [['день', 'дні', 'днів'], ['day', 'days']];
const OPENS = {w2: {uk: 'Відкриється 19 грудня', en: 'Opens on 19 December'}, w3: {uk: 'Відкриється 25 грудня', en: 'Opens on 25 December'}};

function countdown(now) {
  const c = festivalClock(now);
  if (c.before) return tx({uk: 'Фестиваль скоро · з 11 грудня', en: 'The festival is coming · from 11 December'});
  if (c.after) return tx({uk: 'Фестиваль завершився', en: 'The festival is over'});
  if (c.daysLeft === 0) return tx({uk: 'Фестиваль триває · останній день', en: 'The festival is on · the last day'});
  return tx({uk: 'Фестиваль триває · залишилось {d} (до 7 січня)', en: 'The festival is on · {d} left (until 7 January)'}, {d: plural(c.daysLeft, DAYS[0], DAYS[1])});
}

function Sky({count = 30}) {
  return <div className="f10-sky" aria-hidden="true">
    {Array.from({length: count}, (_, i) => <i key={i} style={{left: `${(i * 37 + 11) % 100}%`, top: `${(i * 23 + 7) % 86}%`, animationDelay: `${(i % 9) * 0.45}s`, '--s': 0.6 + (i % 4) * 0.3}}/>)}
  </div>;
}

function Splash({role, suggested, rays, now, onRole, onClose}) {
  useEffect(() => { document.querySelector('.f10-splash .f10-role')?.focus({preventScroll: true}); }, []);
  const hero = artImage('festival-hero', '100vw');
  return createPortal(<div className="f10-splash" role="dialog" aria-modal="true" aria-labelledby="f10-splash-title" data-no-translate>
    <img className="f10-splash-art" {...hero} alt="" decoding="async" fetchPriority="high"/>
    <Sky count={40}/>
    <div className="f10-splash-inner">
      <div className="f10-splash-star"><FestivalStar done={rays} total={8} size={88} id="f10s"/></div>
      <p className="f10-countdown">{countdown(now)}</p>
      <h1 id="f10-splash-title">{tx(TITLE)}</h1>
      <p className="f10-splash-lead">{tx({uk: 'Три тижні святкових концертів: від колядницької площі до сцени Карнеґі-холу. Обери, як мандруватимеш:', en: 'Three weeks of festive concerts, from the carollers’ square to the stage of Carnegie Hall. Choose how you travel:'})}</p>
      <div className="f10-roles">
        {Object.values(ROLES).map(r => <button key={r.id} type="button" className={`f10-role${role === r.id ? ' is-current' : ''}`} onClick={() => onRole(r.id)}>
          {!role && suggested === r.id && <em className="f10-role-badge">{tx({uk: 'Радимо для тебе', en: 'Suggested for you'})}</em>}
          <strong>{tx(r.title)}</strong><span>{tx(r.text)}</span>
        </button>)}
      </div>
      {role && <button type="button" className="f10-link" onClick={onClose}>{tx({uk: 'Залишити роль «{r}»', en: 'Keep the role “{r}”'}, {r: tx(ROLES[role].title)})}</button>}
    </div>
  </div>, document.body);
}

function BoxCard({journey, now, onOpen}) {
  const today = boxToday(journey, now);
  const sparks = sparksOfWeek(journey, now);
  const acts = Object.values(today.acts ?? {}).filter(Boolean).length;
  return <section className="f10-boxcard" aria-labelledby="f10-boxcard-title">
    <div className="f10-boxcard-lid" aria-hidden="true"><i/><b/></div>
    <div className="f10-boxcard-text">
      <span className="f10-eyebrow">{tx({uk: 'Щоденна святкова вистава · до 7 січня', en: 'A daily festive performance · until 7 January'})}</span>
      <h2 id="f10-boxcard-title">{tx({uk: 'Святкова скринька дня', en: 'The festive box of the day'})}</h2>
      <p>{tx({uk: 'Щодня нова колядка чи зимова мелодія у трьох актах: звукова листівка в трьох просторах, режисерський пульт ансамблю і фінальний акорд побажання.', en: 'Every day a new carol or winter tune in three acts: a sound postcard in three spaces, the ensemble’s director’s desk and the final chord of a wish.'})}</p>
      <p className="f10-boxcard-state">{tx(today.spark ? {uk: 'Іскру дня запалено ✓', en: 'Today’s spark is lit ✓'} : acts ? {uk: 'Зіграно актів: {n} із 3', en: 'Acts played: {n} of 3'} : {uk: 'Сьогоднішня вистава ще чекає', en: 'Today’s performance is still waiting'}, {n: acts})}</p>
    </div>
    <Constellation sparks={sparks}/>
    <button type="button" className="f10-primary" onClick={onOpen}>{tx(today.spark ? {uk: 'Зіграти виставу ще раз', en: 'Play the performance again'} : acts ? {uk: 'Продовжити виставу', en: 'Continue the performance'} : {uk: 'Відкрити скриньку', en: 'Open the box'})}</button>
  </section>;
}

function WeekSection({week, journey, open, onConcert}) {
  const img = artImage(week.art, '(max-width: 700px) 100vw, 1100px');
  const progress = weekProgress(journey, week.id);
  const concerts = concertsOf(week.id);
  return <section className={`f10-week${open ? '' : ' is-locked'}`} aria-labelledby={`f10-${week.id}`}>
    <figure className="f10-week-art">
      <img {...img} alt="" loading="lazy" decoding="async"/>
      <figcaption>
        <span className="f10-eyebrow">{tx({uk: 'Тиждень {n} · {d}', en: 'Week {n} · {d}'}, {n: week.number, d: tx(week.dates)})}</span>
        <h2 id={`f10-${week.id}`}>{tx(week.title)}</h2>
        <p>{tx(week.text)}</p>
        <span className="f10-week-state">{open ? tx({uk: 'Зіграно концертів: {d} із {t}', en: 'Concerts played: {d} of {t}'}, {d: progress.done, t: progress.total}) : <><span aria-hidden="true">🔒 </span>{tx(OPENS[week.id])}</>}</span>
      </figcaption>
    </figure>
    <ol className="f10-concerts">
      {concerts.map((c, i) => {
        const done = concertDone(journey, c.id), parts = partsDone(journey, c.id).length;
        return <li key={c.id} className={`f10-concert-card${done ? ' is-done' : ''}`}>
          <span className="f10-concert-no" aria-hidden="true">{done ? '✦' : i + 1}</span>
          <div>
            <h3>{tx(c.title)}</h3>
            <small>{tx({uk: 'Концерт {n} · {m} хв · 4 музичні дії', en: 'Concert {n} · {m} min · 4 musical parts'}, {n: i + 1, m: c.minutes})}{open && parts > 0 && !done ? tx({uk: ' · зіграно {p} із 4', en: ' · {p} of 4 played'}, {p: parts}) : ''}</small>
          </div>
          {open
            ? <button type="button" className={done ? 'f10-secondary' : 'f10-primary'} onClick={() => onConcert(c.id)} aria-label={`${tx(done ? {uk: 'Повторити', en: 'Replay'} : parts ? {uk: 'Продовжити', en: 'Continue'} : {uk: 'Слухати концерт', en: 'Play the concert'})}: ${tx(c.title)}`}>
              {tx(done ? {uk: 'Повторити', en: 'Replay'} : parts ? {uk: 'Продовжити', en: 'Continue'} : {uk: 'На сцену', en: 'On stage'})}
            </button>
            : <span className="f10-lock" aria-label={tx(OPENS[week.id])}>🔒</span>}
        </li>;
      })}
    </ol>
  </section>;
}

function ConcertView({concert, week, journey, role, audio, timelines, seed, onPart, onBack, onNext}) {
  const stage = useStage(audio);
  const done = partsDone(journey, concert.id);
  const first = concert.parts.findIndex((_, i) => !done.includes(i));
  const [index, setIndex] = useState(first < 0 ? 0 : first);
  const [finale, setFinale] = useState(false);
  const p = useMemo(() => pieceOf(concert.piece, timelines), [concert, timelines]);
  const img = artImage(week.art, '(max-width: 700px) 100vw, 1100px');
  const number = concertsOf(week.id).findIndex(c => c.id === concert.id) + 1;
  useEffect(() => { document.querySelector('.f10-concert h1')?.focus?.({preventScroll: false}); window.scrollTo?.(0, 0); }, [concert.id]);
  const partDef = concert.parts[index];
  const Part = PARTS[partDef.type];
  const finish = (result = {}) => {
    stage.stop();
    const next = onPart(concert.id, index, result);
    const open = concert.parts.findIndex((_, i) => i > index && !partsDone(next, concert.id).includes(i));
    const any = concert.parts.findIndex((_, i) => !partsDone(next, concert.id).includes(i));
    if (open >= 0) setIndex(open);
    else if (any >= 0) setIndex(any);
    else setFinale(true);
  };
  return <section className="f10-concert" aria-labelledby="f10-concert-title">
    <figure className="f10-banner"><img {...img} alt="" decoding="async"/><Sky count={16}/></figure>
    <header className="f10-concert-head">
      <button type="button" className="f10-back" onClick={() => { stage.stop(); onBack(); }}>{tx(W.back)}</button>
      <span className="f10-eyebrow">{tx({uk: 'Тиждень {w} · Концерт {n} · {m} хв · {r}', en: 'Week {w} · Concert {n} · {m} min · {r}'}, {w: week.number, n: number, m: concert.minutes, r: tx(ROLES[role].title)})}</span>
      <h1 id="f10-concert-title" tabIndex={-1}>{tx(concert.title)}</h1>
      <p className="f10-lead">{tx(concert.lead)}</p>
      <p className="f10-piece">{tx({uk: 'Звучить', en: 'Music'})}: <strong>{tx(p.title)}</strong></p>
      {p.own && <p className="f10-own">{tx(W.ownTune)}</p>}
    </header>
    <ol className="f10-programme" aria-label={tx({uk: 'Програма концерту', en: 'The concert programme'})}>
      {concert.parts.map((part, i) => {
        const isDone = done.includes(i);
        return <li key={i}><button type="button" aria-current={i === index && !finale ? 'step' : undefined} className={isDone ? 'is-done' : ''} onClick={() => { stage.stop(); setFinale(false); setIndex(i); }}>
          <span aria-hidden="true">{isDone ? '✓' : i + 1}</span>{tx(part.title)}{isDone && <span className="sr-only">{tx({uk: ' (зіграно)', en: ' (played)'})}</span>}
        </button></li>;
      })}
    </ol>
    {!finale && <article className="f10-part" key={`${concert.id}-${index}`}>
      <h2>{tx(partDef.title)}</h2>
      <p className="f10-part-text">{tx(partDef.text)}</p>
      {Part ? <Part stage={stage} piece={p} cfg={partDef} role={ROLES[role]} seed={seed + index * 7} timelines={timelines} onDone={finish}/> : null}
    </article>}
    {finale && <article className="f10-part f10-finale" role="status">
      <span className="f10-spark" aria-hidden="true">✦</span>
      <h2>{tx({uk: 'Концерт зіграно!', en: 'The concert is played!'})}</h2>
      <p>{tx({uk: 'Усі чотири музичні дії виконано. Зірка мандрівки стає яскравішою.', en: 'All four musical parts are done. The star of the journey shines brighter.'})}</p>
      <div className="f10-actions">
        {onNext && <button type="button" className="f10-primary" onClick={onNext}>{tx({uk: 'Наступний концерт', en: 'Next concert'})}</button>}
        <button type="button" className="f10-secondary" onClick={onBack}>{tx(W.back)}</button>
      </div>
    </article>}
  </section>;
}

function Trophy({progress}) {
  const img = artImage('festival-trophy', '(max-width: 700px) 100vw, 520px');
  return <section className={`f10-trophy${progress.complete ? ' is-won' : ''}`} aria-labelledby="f10-trophy-title">
    <figure><img {...img} alt={tx({uk: 'Золота восьмипроменева зірка на постаменті', en: 'A golden eight-pointed star on a pedestal'})} loading="lazy" decoding="async"/></figure>
    <div>
      <span className="f10-eyebrow">{tx({uk: 'Вітрина нагород', en: 'The trophy showcase'})}</span>
      <h2 id="f10-trophy-title">{tx(TROPHY)}</h2>
      <p>{tx(progress.complete
        ? {uk: 'Усі {t} концертів зіграно. Зірка сезону світить у твоєму профілі.', en: 'All {t} concerts are played. The star of the season shines in your profile.'}
        : {uk: 'Зіграно концертів: {d} із {t}. Кожні кілька концертів запалюють новий промінь зірки; коли зіграно всі, нагорода переходить у профіль.', en: 'Concerts played: {d} of {t}. Every few concerts light a new ray of the star; when all are played, the award goes to your profile.'}, {d: progress.done, t: progress.total})}</p>
    </div>
  </section>;
}

export default function FestivalV10({store, journeyId, services, now = new Date(), preview = false}) {
  const [version, setVersion] = useState(0);
  const journey = useMemo(() => store.journey(journeyId), [store, journeyId, version]);
  const [splash, setSplash] = useState(() => !journey.role && !document.querySelector('.tour-layer'));
  // The page becomes one night scene (#140D24) while the festival is open, in both themes.
  useEffect(() => {
    document.documentElement.setAttribute('data-festival-scene', '');
    return () => document.documentElement.removeAttribute('data-festival-scene');
  }, []);
  // Without a chosen role: a newcomer starts as a guest, an experienced musician as a soloist.
  const experience = services?.store?.profileState?.()?.experience;
  const suggested = ['experienced', 'learning'].includes(experience) ? 'soloist' : 'guest';
  const [view, setView] = useState({name: 'home'});
  const [loaded, setLoaded] = useState(false);
  const [seed] = useState(() => 1 + Math.floor(Math.random() * 100000));
  useEffect(() => { let live = true; preloadCarols().catch(() => {}).finally(() => { if (live) setLoaded(true); }); return () => { live = false; }; }, []);
  const timelines = useMemo(() => {
    if (!loaded) return {};
    const out = {};
    ['UA01', 'UA05', 'UA07', 'UA08'].forEach(id => { const tl = carol(id); if (tl) out[id] = tl; });
    return out;
  }, [loaded]);
  const update = change => { store.updateJourney(journeyId, change); setVersion(v => v + 1); return store.journey(journeyId); };
  const role = journey.role && ROLES[journey.role] ? journey.role : suggested;
  const progress = festivalProgress(journey);
  const go = next => { setView(next); window.scrollTo?.(0, 0); };
  const chooseRole = id => { update(j => ({...j, role: id})); setSplash(false); };
  const onPart = (concertId, index, result) => {
    const first = !partsDone(journey, concertId).includes(index);
    let saved = null;
    const next = update(j => {
      saved = finishPart(j, concertId, index, new Date());
      if (result.solo) saved = {...saved, lastSolo: result.solo, solo: result.solo};
      if (result.chime) saved = {...saved, chime: result.chime};
      return saved;
    });
    if (first) recordActivity('festival', {win: true});
    return next ?? saved;
  };
  const onBoxAct = (act, pieceId) => {
    const before = boxToday(journey, now);
    update(j => finishBoxAct(j, act, {now, piece: pieceId}));
    if (!before.acts?.[act]) recordActivity('festival', {win: true});
  };
  const hero = artImage('festival-hero', '(max-width: 700px) 100vw, 1400px');
  const concert = view.name === 'concert' ? WEEKS.flatMap(w => concertsOf(w.id)).find(c => c.id === view.id) : null;
  const week = concert ? WEEKS.find(w => w.id === concert.week) : null;
  const nextConcert = concert ? (() => {
    const list = concertsOf(concert.week);
    const i = list.findIndex(c => c.id === concert.id);
    return list[i + 1] ?? null;
  })() : null;
  return <section className="f10" data-no-translate lang={tx({uk: 'uk', en: 'en'})}>
    {splash && <Splash role={journey.role} suggested={suggested} rays={progress.rays} now={now} onRole={chooseRole} onClose={() => setSplash(false)}/>}
    {view.name !== 'home' && !loaded && <Note>{tx(W.tuning)}</Note>}
    {view.name === 'box' && loaded && <DailyBox audio={services?.audio} timelines={timelines} day={festivalDay(now)} role={ROLES[role]} seed={seed}
      today={boxToday(journey, now)} sparks={sparksOfWeek(journey, now)} onAct={onBoxAct} onBack={() => go({name: 'home'})}/>}
    {concert && loaded && <ConcertView key={concert.id} concert={concert} week={week} journey={journey} role={role} audio={services?.audio} timelines={timelines} seed={seed}
      onPart={onPart} onBack={() => go({name: 'home'})} onNext={nextConcert ? () => go({name: 'concert', id: nextConcert.id}) : null}/>}
    {view.name === 'home' && <>
      <header className="f10-hero">
        <img className="f10-hero-art" {...hero} alt="" decoding="async" fetchPriority="high"/>
        <Sky/>
        <div className="f10-hero-text">
          <p className="f10-countdown">{countdown(now)}</p>
          <h1>{tx(TITLE)}</h1>
          <p>{tx({uk: '{d} · три тижні, 21 концерт, щоденна святкова скринька.', en: '{d} · three weeks, 21 concerts, a festive box every day.'}, {d: tx(DATES)})}</p>
          <button type="button" className="f10-role-chip" onClick={() => setSplash(true)}>{tx({uk: 'Роль: {r} · змінити', en: 'Role: {r} · change'}, {r: tx(ROLES[role].title)})}</button>
        </div>
        <div className="f10-hero-star"><FestivalStar done={progress.rays} total={8} size={116} id="f10h"/><small>{tx({uk: 'Променів зірки: {n} із 8', en: 'Rays of the star: {n} of 8'}, {n: progress.rays})}</small></div>
      </header>
      {(boxOpen(now) || preview) && <BoxCard journey={journey} now={now} onOpen={() => go({name: 'box'})}/>}
      {WEEKS.map(w => <WeekSection key={w.id} week={w} journey={journey} open={weekOpen(w, now, {preview})} onConcert={id => go({name: 'concert', id})}/>)}
      <Trophy progress={progress}/>
      {preview && <p className="f10-preview-note">{tx({uk: 'Режим перегляду (?dev=1): усі три тижні відкриті. У публічній версії другий тиждень відкриється 19 грудня, третій — 25 грудня.', en: 'Preview mode (?dev=1): all three weeks are open. In the public version week 2 opens on 19 December and week 3 on 25 December.'})}</p>}
    </>}
  </section>;
}
