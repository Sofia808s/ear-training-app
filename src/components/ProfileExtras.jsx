// Profile parts from V5 app/05: «Мої роботи й обране» (PR05–PR06), «Про застосунок» (S08)
// and «Скинути прогрес» (S06). Nothing plays by itself; deleting always asks once more.
import {MusicSources} from './MusicLibrary.jsx';
import {useEffect, useMemo, useState} from 'react';
import {createExploreStore} from '../explore/state.js';
import {createFestivalStore, FESTIVAL_KEY, FESTIVAL_PREVIEW_KEY} from '../festivals/store.js';
import {previewFromLocation} from '../festivals/preview.js';
import {PUBLISHED} from '../explore/catalog.js';
import {motifScore} from '../explore/games.js';
import {giftScore} from '../festivals/activities.js';
import {soloScore} from '../festivals/acts-music.js';
import {JOURNEY} from '../festivals/journey.js';
import {tx} from '../festival/lang.js';
import {usePlayer} from '../explore/use-player.js';
import {PATREON_URL, supportAvailable} from '../core/support.js';
import {offlineStatus, offlineText, OFFLINE_ABOUT} from '../personal/offline.js';
import {WorksList} from './Workshops.jsx';
import {PlayRecords, TrainerHistory} from './ProfileActivity.jsx';
import '../theme/onboarding.css';
import '../theme/about-sheet.css';

const NAMES = ['До', 'До♯', 'Ре', 'Мі♭', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Ля♭', 'Ля', 'Сі♭', 'Сі'];
const noteName = midi => NAMES[((midi % 12) + 12) % 12];
const melodyScore = melody => {
  const T = 60 / melody.bpm;
  let at = 0;
  const events = melody.notes.map(n => {
    const e = {at, duration: Math.max(.1, n.beats * T * .92), notes: [n.midi], velocity: .6};
    at += n.beats * T;
    return e;
  });
  return {events, duration: at + .3};
};

/** One explicit delete: the first press asks, the second deletes. */
function DeleteButton({label, onDelete}) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="quiet" onClick={() => setAsking(true)}>Видалити</button>;
  return <span className="profile-confirm-inline">
    <button type="button" className="secondary" onClick={() => { setAsking(false); onDelete(); }} aria-label={`Так, видалити: ${label}`}>Так, видалити</button>
    <button type="button" className="quiet" onClick={() => setAsking(false)}>Скасувати</button>
  </span>;
}

export function CollectionPanel({data, audio, navigate, practice = null}) {
  const explore = useMemo(() => createExploreStore(), []);
  const festival = useMemo(() => createFestivalStore(globalThis.localStorage, previewFromLocation() ? FESTIVAL_PREVIEW_KEY : FESTIVAL_KEY), []);
  const [, refresh] = useState(0);
  const player = usePlayer(audio);
  const [playingId, setPlayingId] = useState(null);
  const state = explore.read();
  const favourites = state.favorites.map(id => PUBLISHED.find(p => p.id === id)).filter(Boolean);
  const melodies = (data.creations?.melodies ?? []).slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const gift = festival.record('christmas').gift;
  const solo = festival.journey(JOURNEY.id).solo;

  async function play(id, score) {
    if (playingId === id && player.playing) { player.stop(); setPlayingId(null); return; }
    setPlayingId(id);
    await player.play(score);
    setPlayingId(current => current === id ? null : current);
  }
  const playLabel = id => playingId === id && player.playing ? '◼ Зупинити' : '▶ Послухати';

  return <section className="profile-collection">
    <WorksList explore={explore} audio={audio} changed={() => refresh(n => n + 1)}
      onEdit={work => navigate('explore', `lab:${work.type}.${work.id}`)}
      onLegacy={index => navigate('explore', `lab:melody.legacy${index}`)}
      drafts={data.creations?.drafts} onDraft={type => navigate('explore', `lab:${type}.draft`)}/>
    {(melodies.length > 0 || gift || solo) && <section className="piece-section">
      <h2>Мелодії з уроків і фестиваль</h2>
      <p className="section-note">Мелодії, складені в уроках, і фестивальний подарунок. Усе зберігається лише на цьому пристрої.</p>
      <ul className="profile-works">
        {melodies.map(m => <li key={'l' + m.id}>
          <div><strong>{m.name}</strong><small>Урок · {m.notes.length} звуків · {new Date(m.updatedAt).toLocaleDateString('uk-UA')}</small></div>
          <div className="profile-work-actions">
            <button type="button" className="secondary" onClick={() => play('l' + m.id, melodyScore(m))}>{playLabel('l' + m.id)}</button>
          </div>
        </li>)}
        {solo && <li data-no-translate>
          <div><strong>{tx({uk: 'Фестивальне соло · {n} звуків', en: 'Festival solo · {n} notes'}, {n: solo.notes.length})}</strong><small>{tx({uk: 'Різдвяна мандрівка Україною', en: 'A Christmas journey through Ukraine'})} · {new Date(solo.at).toLocaleDateString(tx({uk: 'uk-UA', en: 'en-GB'}))}</small></div>
          <div className="profile-work-actions">
            <button type="button" className="secondary" onClick={() => play('solo', soloScore(solo))}>{playingId === 'solo' && player.playing ? tx({uk: '◼ Зупинити', en: '◼ Stop'}) : tx({uk: '▶ Послухати', en: '▶ Listen'})}</button>
          </div>
        </li>}
        {gift && <li>
          <div><strong>Різдвяний подарунок · {gift.map(noteName).join(' · ')}</strong><small>Фестиваль</small></div>
          <div className="profile-work-actions">
            <button type="button" className="secondary" onClick={() => play('gift', giftScore(gift))}>{playLabel('gift')}</button>
          </div>
        </li>}
      </ul>
      {melodies.length > 0 && <p className="section-note">Мелодії з уроків звучать у фінальних історіях курсу 6, тому тут їх лише слухають. Переписати мелодію можна, пройшовши урок ще раз.</p>}
    </section>}
    <PlayRecords games={state.games} navigate={navigate}/>
    {practice && <TrainerHistory practice={practice} navigate={navigate}/>}
    <section className="piece-section">
      <h2>Обране</h2>
      {favourites.length
        ? <ul className="profile-favourites">{favourites.map(p => <li key={p.id}>
          <a href={`#explore/piece:${p.id}`}><strong>{p.title}</strong><small>{p.author}</small></a>
        </li>)}</ul>
        : <p>Познач твір сердечком на його сторінці у «Відкритті» → «Музика», і він з’явиться тут.</p>}
    </section>
  </section>;
}

/**
 * «Про застосунок, права та ліцензії» (V14): the brand card, four cards (sound, music, offline,
 * privacy), a gold support card, and the music sources as cards, in the Ear to Ear lavender and gold.
 */
export function AboutPanel() {
  const [offline, setOffline] = useState('');
  useEffect(() => { let live = true; offlineStatus().then(s => { if (live) setOffline(offlineText(s)); }); return () => { live = false; }; }, []);
  return <section className="profile-about about14">
    <header className="about14-hero">
      <img className="about14-icon" src="/icons/icon-192.png" alt="" width="72" height="72"/>
      <div>
        <p className="about14-eyebrow">Ear to Ear · Слухай. Відкривай. Створюй.</p>
        <h2>Про застосунок та музичні джерела</h2>
        <p className="about14-lead"><strong>Ear to Ear</strong> — застосунок для розвитку музичного слуху: шість курсів, шістдесят уроків, «Відкриття» з музикою, іграми й тренажером. Створено в Україні.</p>
      </div>
    </header>
    <div className="about14-grid">
      <article className="about14-card">
        <h3><span aria-hidden="true">♪</span>Звук</h3>
        <p>Фортепіано: семпли Salamander Grand Piano (Yamaha C5) і VCSL (Steinway B).</p>
        <p><a href="/audio-credits.html">Фортепіано · джерела та ліцензії</a></p>
      </article>
      <article className="about14-card">
        <h3><span aria-hidden="true">𝄞</span>Музика</h3>
        <p>Фрагменти творів записано нотами для застосунку за першоджерелами у суспільному надбанні. Народні мелодії подано у звірених варіантах; де варіант ще звіряється, на сторінці твору є примітка. Сучасних захищених редакцій і фонограм немає.</p>
      </article>
      <article className="about14-card">
        <h3><span aria-hidden="true">☁</span>Без інтернету</h3>
        <p>{OFFLINE_ABOUT}</p>
        <p className="about14-status" role="status">{offline || 'Перевіряємо, що збережено на пристрої…'}</p>
      </article>
      <article className="about14-card">
        <h3><span aria-hidden="true">🔒</span>Приватність</h3>
        <p>Облікового запису немає. Прогрес, налаштування, роботи й обране зберігаються лише в цьому браузері на цьому пристрої. Застосунок не використовує мікрофон, рекламу чи аналітику. Дані можна експортувати або видалити тут, у налаштуваннях. Якщо ти надсилаєш пропозицію твору, її назву й автора отримує авторка проєкту через сервіс Formspree.</p>
      </article>
    </div>
    {supportAvailable() && <section className="about14-support" aria-labelledby="support-title">
      <div>
        <h3 id="support-title">Підтримати Ear to Ear</h3>
        <p>Якщо тобі подобається застосунок, ти можеш добровільно підтримати його розвиток.</p>
      </div>
      <a className="about14-support-link" href={PATREON_URL} target="_blank" rel="noopener noreferrer">Patreon</a>
    </section>}
    <details className="about-sources about14-sources">
      <summary>Автори, партитури, видання й ліцензії</summary>
      <p className="note">Усі відомості про авторів, джерела нот (зокрема IMSLP), видання та ліцензії зібрано тут, в одному місці.</p>
      <MusicSources/>
    </details>
  </section>;
}

export function ResetPanel({store, onDone}) {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  function reset() {
    const result = store.resetProgress({confirmed});
    if (result.ok) { setOpen(false); setConfirmed(false); onDone(); }
    else setMessage(result.error);
  }
  return <section className="profile-reset piece-section">
    <h2>Скинути прогрес</h2>
    {!open && <><p>Почати навчання з нуля на цьому пристрої. Перед цим варто зберегти резервну копію.</p>
      <button type="button" className="secondary" onClick={() => setOpen(true)}>Скинути прогрес…</button></>}
    {open && <div className="profile-reset-box" role="group" aria-label="Підтвердження скидання">
      <p><strong>Буде видалено:</strong> проходження всіх уроків і незавершені спроби, XP, досягнення, скарбничку, історію практики й результати тренажера.</p>
      <p><strong>Залишиться:</strong> ім’я, налаштування, мелодії з уроків, обране, роботи з «Експериментів», рекорди ігор і поступ фестивалю.</p>
      <label className="check-label"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>Розумію, що прогрес не можна буде повернути без резервної копії.</label>
      <div className="actions">
        <button type="button" className="primary" disabled={!confirmed} onClick={reset}>Скинути прогрес</button>
        <button type="button" className="quiet" onClick={() => { setOpen(false); setConfirmed(false); }}>Скасувати</button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>}
  </section>;
}
