// Explore → Experiments: the hub, four workshops and «Мої роботи» (V5 app/03 §3, EX11–EX16).
// Every workshop has a short guided intro, shown once and skippable, then free work.
// One audio channel per screen (usePlayer); live piano notes use the engine's voice registry.
// No scores, no XP: experiments are free creative space.

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {t, messages, formatDate} from '../i18n/index.js';
import {usePlayer} from '../explore/use-player.js';
import {artImage} from '../design/art-v7.js';
import {engrave} from '../lesson-art/engraver.js';
import {KEY_MAP} from '../lab/model.js';
import {TRANSFORMS, QUESTIONS} from '../explore/transform.js';
import {motifScore} from '../explore/games.js';
import Piano from './Piano.jsx';
import {
  PIANO_OCTAVES, pianoBase, noteWithOctave,
  RHYTHM_STEPS, RHYTHM_TEMPO, newRhythm, resizeRhythm, rhythmScore,
  MELODY_SLOTS, MELODY_KEYS, MELODY_DURATIONS, newMelody, placeNote, removeNote, melodyScore, pairScore, transformFits,
  CHORD_RANGE, CHORD_SIZE, nameChord, toggleChordNote, raiseBass, chordScore,
  workScore, workSummary, cleanName, legacyDraft
} from '../explore/workshops.js';

export const TOOLS = ['piano', 'rhythm', 'melody', 'chord'];
const DURATION_KEY = {.25: 'sixteenth', .5: 'eighth', 1: 'quarter', 2: 'half', 4: 'whole'};
const durationName = beats => t(`workshops.melody.durations.${DURATION_KEY[beats] || 'quarter'}`);
/** Compact value for a slot: 1/8, 1/4, 1/2 (the full name is in the accessible label). */
const DURATION_SHORT = {.25: '1/16', .5: '1/8', 1: '1/4', 2: '1/2', 4: '1'};
const capital = text => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * The existing «Власний музичний жест» activity (V5, src/personal/rewards.js) that the earlier
 * Laboratory recorded: three different piano sounds, a played melody of 3+ sounds, an own rhythm,
 * a chord of 3 sounds. Kept with the same conditions so nothing earned before becomes unreachable;
 * no new XP rule is introduced here.
 */
function useCreative(services, onState) {
  return useCallback((tool, signature) => {
    try { if (services.store?.recordCreativeSession?.(tool, signature)) onState?.(); } catch { /* storage full: the workshop stays usable */ }
  }, [services, onState]);
}

// ---------------------------------------------------------------- Hub

/** One switch for the whole «Музична майстерня»: instrument/mode on top, never a page of loose cards. */
export function ToolSwitch({current, go}) {
  return <div className="tool-switch" role="group" aria-label={t('workshops.title')}>
    {TOOLS.map(tool => <button key={tool} type="button" aria-pressed={current === tool} data-tool={tool} onClick={() => current !== tool && go(`lab:${tool}`)}>
      <span className="tool-switch-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html: toolIcon(tool)}}/>
      <span>{t(`workshops.tools.${tool}.title`)}</span>
    </button>)}
  </div>;
}

export function ExperimentsHub({explore, changed, services, go}) {
  const [tool, setTool] = useState('piano');
  return <>
    <figure className="section-banner" aria-hidden="true"><img {...artImage('workshop', '(max-width: 700px) 100vw, 1100px')} alt="" decoding="async"/></figure>
    <header className="explore-head compact">
      <span className="eyebrow">{t('workshops.eyebrow')}</span>
      <h1>Музична майстерня</h1>
      <p>Обери інструмент або режим і пробуй звуки без оцінок і XP. Ноти й роботи зберігаються.</p>
    </header>
    <div className="tool-switch" role="group" aria-label="Інструмент або режим">
      {TOOLS.map(id => <button key={id} type="button" aria-pressed={tool === id} data-tool={id} onClick={() => setTool(id)}>
        <span className="tool-switch-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html: toolIcon(id)}}/>
        <span>{t(`workshops.tools.${id}.title`)}</span>
      </button>)}
    </div>
    <section className="tool-panel" aria-live="polite">
      <span className="tool-panel-art" aria-hidden="true" dangerouslySetInnerHTML={{__html: toolIcon(tool)}}/>
      <div>
        <h2>{t(`workshops.tools.${tool}.title`)}</h2>
        <p>{t(`workshops.tools.${tool}.text`)}</p>
        <p className="tool-panel-hint">Що можна дослідити: послухай, зміни, збережи свою роботу — вона з’явиться нижче, у «Моїх роботах».</p>
        <button className="primary" onClick={() => go(`lab:${tool}`)}>{t('workshops.open')}</button>
      </div>
    </section>
    <WorksList explore={explore} audio={services.audio} changed={changed} onEdit={work => go(`lab:${work.type}.${work.id}`)}
      onLegacy={index => go(`lab:melody.legacy${index}`)} drafts={services.store?.labState?.().drafts} onDraft={type => go(`lab:${type}.draft`)}/>
  </>;
}

/** Small coded drawings for the cards (the raster set R11–R16 is not delivered yet). */
function toolIcon(tool) {
  const frame = body => `<svg viewBox="0 0 120 72" role="presentation">${body}</svg>`;
  if (tool === 'piano') {
    const whites = Array.from({length: 8}, (_, i) => `<rect x="${8 + i * 13}" y="10" width="12" height="52" rx="2" fill="#FFFDF9" stroke="#B9A3D8"/>`).join('');
    const blacks = [0, 1, 3, 4, 5].map(i => `<rect x="${16 + i * 13}" y="10" width="8" height="32" rx="1.5" fill="#2F2343"/>`).join('');
    return frame(whites + blacks);
  }
  if (tool === 'rhythm') {
    const on = [1, 0, 1, 0, 1, 1, 1, 0];
    return frame(on.map((v, i) => `<rect x="${6 + i * 14}" y="24" width="12" height="24" rx="4" fill="${v ? '#8950DB' : '#EFE6FB'}" stroke="#B9A3D8"/>`).join(''));
  }
  if (tool === 'melody') {
    const lines = [0, 1, 2, 3, 4].map(i => `<path d="M6 ${18 + i * 9}H114" stroke="#B9A3D8" stroke-width="1.2"/>`).join('');
    const heads = [[30, 54], [50, 49], [70, 40], [90, 45]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="4" transform="rotate(-20 ${x} ${y})" fill="#2F2343"/><path d="M${x + 5} ${y}V${y - 26}" stroke="#2F2343" stroke-width="1.4"/>`).join('');
    return frame(lines + heads);
  }
  const lines = [0, 1, 2, 3, 4].map(i => `<path d="M30 ${18 + i * 9}H90" stroke="#B9A3D8" stroke-width="1.2"/>`).join('');
  const heads = [54, 45, 36].map(y => `<ellipse cx="60" cy="${y}" rx="5.5" ry="4" transform="rotate(-20 60 ${y})" fill="#8950DB"/>`).join('');
  return frame(lines + heads + '<path d="M65 36V62" stroke="#8950DB" stroke-width="1.4"/>');
}

// ---------------------------------------------------------------- Workshop frame

export function Workshop({tool, param, explore, changed, services, go, onState}) {
  const host = useRef(null);
  const guideId = `lab-${tool}`;
  const [guide, setGuide] = useState(() => explore.seen(guideId) ? null : 0);
  const steps = messages.workshops.guide[tool];

  const closeGuide = useCallback(() => { explore.markSeen(guideId); setGuide(null); changed(); }, [explore, guideId, changed]);

  // The guide lights the element its step talks about (data-guide="<step>").
  useEffect(() => {
    const root = host.current;
    if (!root) return undefined;
    root.querySelectorAll('.is-guided').forEach(el => el.classList.remove('is-guided'));
    if (guide === null) return undefined;
    const target = root.querySelector(`[data-guide="${guide}"]`);
    target?.classList.add('is-guided');
    return () => target?.classList.remove('is-guided');
  }, [guide, tool]);

  const draftOf = param === 'draft' ? legacyDraft(tool, services.store?.labState?.().drafts?.[tool]) : null;
  const work = param && !param.startsWith('legacy') && param !== 'draft' ? explore.work(param)
    : draftOf?.ok ? {data: draftOf.value, name: draftOf.name || null, draft: true} : null;
  const legacy = param?.startsWith('legacy') ? explore.read().motifs[Number(param.slice(6))] : null;
  const props = {explore, changed, services, work, legacy, go, onState};

  return <div className="workshop" data-tool={tool} ref={host}>
    <header className="explore-head compact workshop-head">
      <span className="eyebrow">{t('workshops.eyebrow')}</span>
      <h1>{t(`workshops.tools.${tool}.title`)}</h1>
      <p>{t(`workshops.tools.${tool}.text`)}</p>
      {guide === null && <button className="quiet" onClick={() => setGuide(0)}>{t('workshops.guide.open')}</button>}
    </header>
    {guide !== null && <aside className="workshop-guide" aria-live="polite" aria-label={t('workshops.guide.open')}>
      <span className="eyebrow">{t('workshops.guide.step', {n: guide + 1, total: steps.length})}</span>
      <p>{steps[guide]}</p>
      <div className="workshop-actions">
        {guide < steps.length - 1
          ? <button className="primary" onClick={() => setGuide(guide + 1)}>{t('workshops.guide.next')}</button>
          : <button className="primary" onClick={closeGuide}>{t('workshops.guide.done')}</button>}
        {guide < steps.length - 1 && <button className="quiet" onClick={closeGuide}>{t('workshops.guide.skip')}</button>}
      </div>
    </aside>}
    {tool === 'piano' && <PianoLab {...props}/>}
    {tool === 'rhythm' && <RhythmLab key={param || 'new'} {...props}/>}
    {tool === 'melody' && <MelodyLab key={param || 'new'} {...props}/>}
    {tool === 'chord' && <ChordLab key={param || 'new'} {...props}/>}
  </div>;
}

/** Name field and save buttons; a reopened (or just saved) work can be updated or saved as a new one. */
function SaveBar({type, data, work, explore, changed, disabled}) {
  const [current, setCurrent] = useState(work?.id ? work : null);
  const [name, setName] = useState(work?.name || t(`workshops.${type}.defaultName`));
  const [message, setMessage] = useState('');
  const save = asNew => {
    const stored = explore.saveWork({id: asNew ? null : current?.id, type, name: cleanName(name, t(`workshops.${type}.defaultName`)), data});
    if (!stored) { setMessage(t('workshops.saveFailed')); return; }
    setCurrent(stored);
    setName(stored.name);
    setMessage(t('workshops.saved', {name: stored.name}));
    changed();
  };
  return <div className="workshop-save" data-guide="2">
    {current && <p className="section-note">{t('workshops.editing', {name: current.name})}</p>}
    <label>{t('workshops.name')}
      <input value={name} maxLength={40} onChange={e => setName(e.target.value)}/>
    </label>
    <div className="workshop-actions">
      <button className="primary" disabled={disabled} onClick={() => save(false)}>{current ? t('workshops.saveChanges') : t('workshops.save')}</button>
      {current && <button className="secondary" disabled={disabled} onClick={() => save(true)}>{t('workshops.saveAsNew')}</button>}
    </div>
    {message && <p className="explore-message" role="status">{message}</p>}
  </div>;
}

/** Undo history for a workshop value (kept outside state updaters, so it is never doubled). */
function useHistory(initial) {
  const [value, setValue] = useState(initial);
  const current = useRef(value);
  const past = useRef([]);
  const set = useCallback(next => {
    const resolved = typeof next === 'function' ? next(current.current) : next;
    if (resolved === current.current) return;
    past.current = [...past.current.slice(-30), current.current];
    current.current = resolved;
    setValue(resolved);
  }, []);
  const undo = useCallback(() => {
    if (!past.current.length) return;
    current.current = past.current.pop();
    setValue(current.current);
  }, []);
  return [value, set, undo, () => past.current.length > 0];
}

// ---------------------------------------------------------------- Piano (EX11)

function PianoLab({services, onState}) {
  const {audio} = services;
  const creative = useCreative(services, onState);
  const touched = useRef(new Set());
  const [octave, setOctave] = useState(4);
  const [voices, setVoices] = useState(() => new Map());
  const held = useRef(new Set());
  const base = pianoBase(octave);

  const press = useCallback(async (midi, id, options = {}) => {
    try {
      const ok = await audio.noteOn(midi, id, {...options, onEnded: () => setVoices(old => { const next = new Map(old); next.delete(id); return next; })});
      if (ok) {
        setVoices(old => new Map(old).set(id, midi));
        touched.current.add(midi);
        if (touched.current.size === 3) creative('piano', [...touched.current].sort((a, b) => a - b).join(','));
      }
    } catch { /* a refused note leaves the keyboard usable */ }
  }, [audio, creative]);
  const release = useCallback(id => { audio.noteOff(id); setVoices(old => { const next = new Map(old); next.delete(id); return next; }); }, [audio]);
  const stopAll = useCallback(() => { audio.stop(); held.current.clear(); setVoices(new Map()); }, [audio]);

  // Leaving the window or the tab silences everything (EX11: stop all on blur).
  useEffect(() => {
    const hide = () => { if (document.hidden) stopAll(); };
    globalThis.addEventListener('blur', stopAll);
    document.addEventListener('visibilitychange', hide);
    return () => { globalThis.removeEventListener('blur', stopAll); document.removeEventListener('visibilitychange', hide); stopAll(); };
  }, [stopAll]);

  // Computer keyboard: A W S E D F T G Y H U J K = one octave from До.
  useEffect(() => {
    const down = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const lower = e.key.toLowerCase();
      // Z / X: one octave down / up (the keyboard keeps its key size; OC-22).
      if ((lower === 'z' || lower === 'x') && !e.repeat) {
        const next = PIANO_OCTAVES[PIANO_OCTAVES.indexOf(octave) + (lower === 'z' ? -1 : 1)];
        if (next) { e.preventDefault(); stopAll(); setOctave(next); }
        return;
      }
      const offset = KEY_MAP[lower];
      if (offset === undefined || e.repeat) return;
      e.preventDefault();
      const id = `key:${e.key.toLowerCase()}`;
      if (held.current.has(id)) return;
      held.current.add(id);
      press(base + offset, id);
    };
    const up = e => { const id = `key:${e.key.toLowerCase()}`; if (held.current.delete(id)) release(id); };
    document.addEventListener('keydown', down);
    document.addEventListener('keyup', up);
    return () => { document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); };
  }, [base, octave, press, release, stopAll]);

  const sounding = [...new Set(voices.values())].sort((a, b) => a - b);
  return <section className="piece-section workshop-panel">
    <div className="workshop-row" data-guide="1">
      <span className="workshop-label">{t('workshops.piano.octave')}</span>
      <div className="explore-tabs" role="group" aria-label={t('workshops.piano.octave')}>
        {PIANO_OCTAVES.map(n => <button key={n} aria-pressed={octave === n} onClick={() => { stopAll(); setOctave(n); }}>{t('workshops.piano.octaveValue', {n})}</button>)}
      </div>
    </div>
    <div data-guide="0">
      <Piano base={base} octaves={1} active={sounding} onPress={press} onRelease={release} unit={64} label={t('workshops.tools.piano.title')}/>
      <p className="section-note piano-hint">{t('workshops.chord.scrollHint')}</p>
    </div>
    <p className="workshop-sounding" role="status" data-guide="2">{sounding.length ? t('workshops.piano.sounding', {notes: sounding.map(noteWithOctave).join(' · ')}) : t('workshops.piano.silent')}</p>
    <p className="section-note">{t('workshops.piano.keysHint')}</p>
  </section>;
}

// ---------------------------------------------------------------- Rhythm studio (EX12)

function RhythmLab({services, work, explore, changed, onState}) {
  const {play, stop, playing} = usePlayer(services.audio);
  const creative = useCreative(services, onState);
  const [rhythm, setRhythm, undo, canUndo] = useHistory(() => work?.data ? structuredClone(work.data) : newRhythm());
  const [cleared, setCleared] = useState(null);
  const [loop, setLoop] = useState(false);
  const [step, setStep] = useState(-1);
  const [message, setMessage] = useState('');

  // Any edit stops the sound first (EX12), so what plays is always what is shown.
  const edit = change => {
    if (playing) { stop(); setStep(-1); setMessage(t('workshops.rhythm.stoppedForEdit')); } else setMessage('');
    setRhythm(change);
  };
  const toggle = i => edit(r => ({...r, cells: r.cells.map((c, j) => j === i ? !c : c)}));
  const listen = () => {
    if (playing) { stop(); setStep(-1); return; }
    if (!rhythm.cells.some(Boolean)) { setMessage(t('workshops.rhythm.empty')); return; }
    setMessage('');
    const score = rhythmScore(rhythm);
    const own = rhythm.cells.filter(Boolean).length >= 2 && JSON.stringify(rhythm.cells) !== JSON.stringify(newRhythm().cells);
    let recorded = false;
    const record = () => { if (own && !recorded) { recorded = true; creative('rhythm', JSON.stringify(rhythm)); } };
    play(loop ? {...score, loop: true} : score, frame => {
      if (frame.cycle >= 1) record();
      const cell = (frame.active || []).map(i => score.events[i]?.step).find(s => Number.isInteger(s));
      setStep(frame.done ? -1 : cell ?? -1);
    }).then(finished => { if (finished && !loop) record(); });
  };

  return <section className="piece-section workshop-panel">
    <div className="rhythm-grid" role="group" aria-label={t('workshops.rhythm.grid')} data-guide="0" style={{'--steps': rhythm.steps}}>
      {rhythm.cells.map((on, i) => {
        const beat = Math.floor(i / 2) % 4 + 1;
        return <button key={i} className={`rhythm-cell${on ? ' is-on' : ''}${step === i ? ' is-now' : ''}${i % 2 ? '' : ' is-beat'}${i % 8 === 0 ? ' is-bar' : ''}`}
          aria-pressed={on} onClick={() => toggle(i)}
          aria-label={t('workshops.rhythm.cell', {n: i + 1, beat, half: i % 2 ? t('workshops.rhythm.half') : ''})}>
          <span aria-hidden="true">{i % 2 ? '+' : beat}</span>
          <small>{on ? t('workshops.rhythm.on') : t('workshops.rhythm.off')}</small>
        </button>;
      })}
    </div>
    <div className="workshop-controls" data-guide="1">
      <label>{t('workshops.rhythm.bars')}
        <select value={rhythm.steps} onChange={e => edit(r => resizeRhythm(r, Number(e.target.value)))}>
          {RHYTHM_STEPS.map(n => <option key={n} value={n}>{t(`workshops.rhythm.bars${n}`)}</option>)}
        </select>
      </label>
      <label>{t('workshops.rhythm.tempo', {bpm: rhythm.bpm})}
        <input type="range" min={RHYTHM_TEMPO.min} max={RHYTHM_TEMPO.max} step="2" value={rhythm.bpm}
          onChange={e => edit(r => ({...r, bpm: Number(e.target.value)}))}/>
      </label>
      <label className="check-label"><input type="checkbox" checked={rhythm.pulse} onChange={e => edit(r => ({...r, pulse: e.target.checked}))}/>{t('workshops.rhythm.pulse')}</label>
      <label className="check-label"><input type="checkbox" checked={loop} onChange={e => { if (playing) { stop(); setStep(-1); } setLoop(e.target.checked); }}/>{t('workshops.rhythm.loop')}</label>
    </div>
    <div className="workshop-actions">
      <button className="primary" onClick={listen}>{playing ? t('workshops.stop') : t('workshops.play')}</button>
      <button className="secondary" onClick={() => { if (playing) stop(); undo(); }} disabled={!canUndo()}>{t('workshops.undo')}</button>
      {cleared
        ? <button className="secondary" onClick={() => { edit(cleared); setCleared(null); }}>{t('workshops.restore')}</button>
        : <button className="secondary" disabled={!rhythm.cells.some(Boolean)} onClick={() => { setCleared(rhythm); edit(r => ({...r, cells: r.cells.map(() => false)})); }}>{t('workshops.clear')}</button>}
    </div>
    {message && <p className="explore-message" role="status">{message}</p>}
    <SaveBar type="rhythm" data={rhythm} work={work} explore={explore} changed={changed} disabled={!rhythm.cells.some(Boolean)}/>
  </section>;
}

// ---------------------------------------------------------------- Melody workshop (EX13–EX14)

/** Notebook notation of a melody: one staff, the chosen and the sounding slot are marked. */
function NotesStaff({notes, rhythm, label, selected = null, active = null}) {
  const html = useMemo(() => {
    if (!notes.length) {
      const blank = engrave({events: [], meter: [4, 4], x: 10, y: 34, width: 320, space: 11, bars: 1, showRests: false, finalBar: false});
      return `<svg class="lesson-svg" viewBox="0 0 340 120">${blank.svg}</svg>`;
    }
    // A note that crosses a barline is written as two tied notes (4/4 notebook notation).
    const events = [], first = [], ties = [];
    let at = 0;
    notes.forEach((midi, i) => {
      let left = rhythm[i];
      first[i] = events.length;
      while (left > 1e-6) {
        const piece = Math.min(left, (Math.floor(at / 4 + 1e-6) + 1) * 4 - at);
        if (left - piece > 1e-6) ties.push(events.length);
        events.push({at, duration: piece, notes: [midi]});
        at += piece; left -= piece;
      }
    });
    const total = Math.max(4, Math.ceil(at / 4 - 1e-6) * 4);
    const width = Math.max(320, 70 * total);
    const out = engrave({events, meter: [4, 4], x: 10, y: 34, width, space: 11, bars: total / 4, showRests: true});
    const mark = (slot, cls) => {
      const p = slot === null ? null : out.positions[first[slot]];
      return p ? `<rect class="${cls}" x="${p.x - 15}" y="8" width="30" height="104" rx="10"/>` : '';
    };
    const arcs = ties.map(i => {
      const a = out.positions[i], b = out.positions[i + 1];
      if (!a || !b) return '';
      const y = a.ys[0] + (a.up === false ? -9 : 9), bend = a.up === false ? -8 : 8;
      return `<path class="staff-tie" d="M${a.x + 7} ${y} Q${(a.x + b.x) / 2} ${y + bend} ${b.x - 7} ${y}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`;
    }).join('');
    return `<svg class="lesson-svg" viewBox="0 0 ${width + 20} 120">${mark(selected, 'staff-selected')}${mark(active, 'staff-active')}${out.svg}<g class="ink">${arcs}</g></svg>`;
  }, [notes, rhythm, selected, active]);
  return <div className={`motif-staff${notes.length ? '' : ' empty'}`} role="img" aria-label={label} dangerouslySetInnerHTML={{__html: html}}/>;
}

function KeyRow({onKey, sounding = []}) {
  return <div className="explore-keys" role="group" aria-label={t('workshops.melody.keys')}>
    {MELODY_KEYS.map(m => <button key={m} className={sounding.includes(m) ? 'is-sounding' : ''} onClick={() => onKey(m)}>{noteWithOctave(m)}</button>)}
  </div>;
}

function MelodyLab({services, work, legacy, explore, changed, go, onState}) {
  const [tab, setTab] = useState('melody');
  return <>
    <div className="explore-tabs workshop-tabs" role="group" aria-label={t('workshops.tools.melody.title')}>
      {['melody', 'dialogue'].map(id => <button key={id} aria-pressed={tab === id} onClick={() => { services.audio.stop(); setTab(id); }}>
        {t(`workshops.melody.${id === 'melody' ? 'tabMelody' : 'tabDialogue'}`)}
      </button>)}
    </div>
    <MelodyEditor hidden={tab !== 'melody'} services={services} work={work} legacy={legacy} explore={explore} changed={changed} onState={onState}/>
    {tab === 'dialogue' && <Dialogue services={services} go={go}/>}
  </>;
}

function MelodyEditor({hidden, services, work, legacy, explore, changed, onState}) {
  const {play, stop, playing} = usePlayer(services.audio);
  const creative = useCreative(services, onState);
  const initial = () => work?.data ? structuredClone(work.data)
    : legacy ? {...newMelody(), notes: legacy.notes.slice(0, MELODY_SLOTS), rhythm: legacy.rhythm.slice(0, MELODY_SLOTS)} : newMelody();
  const [melody, setMelody, undo, canUndo] = useHistory(initial);
  const [selected, setSelected] = useState(null);
  const [duration, setDuration] = useState(1);
  const [active, setActive] = useState(null);
  const [transform, setTransform] = useState(null);
  const [message, setMessage] = useState('');
  const chosen = TRANSFORMS.find(x => x.id === transform);
  const preview = chosen && melody.notes.length ? chosen.apply(melody) : null;
  const fits = preview ? transformFits(preview) : false;

  const quiet = () => { if (playing) stop(); setActive(null); };
  const tap = midi => {
    quiet();
    play(motifScore({notes: [midi], rhythm: [1]}));
    if (selected === null && melody.notes.length >= MELODY_SLOTS) { setMessage(t('workshops.melody.full')); return; }
    setMessage('');
    setMelody(m => placeNote(m, selected, midi, duration));
    if (selected !== null) setSelected(null);
  };
  const pickDuration = d => {
    setDuration(d);
    if (selected !== null && selected < melody.notes.length) { quiet(); setMelody(m => ({...m, rhythm: m.rhythm.map((r, i) => i === selected ? d : r)})); }
  };
  const listen = (value = melody) => {
    if (playing) { quiet(); return; }
    if (value.notes.length < 2) { setMessage(t('workshops.melody.needNotes')); return; }
    setMessage('');
    const score = melodyScore(value);
    play(score, frame => setActive(frame.done ? null : score.events[frame.active?.[0]]?.slot ?? null))
      .then(finished => { if (finished && value.notes.length >= 3) creative('melody', JSON.stringify(value)); });
  };
  const compare = () => {
    if (playing) { quiet(); return; }
    play(pairScore(melody, preview));
  };
  const apply = () => { quiet(); setMelody({...melody, notes: preview.notes, rhythm: preview.rhythm}); setTransform(null); setMessage(t('workshops.melody.applied')); };

  const describe = melody.notes.map((n, i) => `${noteWithOctave(n)} ${durationName(melody.rhythm[i]).toLowerCase()}`).join(', ');
  return <div hidden={hidden}>
    <section className="piece-section workshop-panel">
      <NotesStaff notes={melody.notes} rhythm={melody.rhythm} selected={selected} active={active}
        label={melody.notes.length ? t('workshops.melody.staffLabel', {notes: describe}) : t('workshops.melody.staffEmpty')}/>
      <ol className="melody-slots" aria-label={t('workshops.melody.slots')} data-guide="1">
        {Array.from({length: MELODY_SLOTS}, (_, i) => {
          const midi = melody.notes[i];
          const filled = midi !== undefined;
          return <li key={i}><button disabled={!filled} aria-pressed={selected === i} className={`${filled ? 'is-filled' : ''}${active === i ? ' is-now' : ''}`}
            onClick={() => setSelected(selected === i ? null : i)}
            aria-label={filled ? t('workshops.melody.slot', {n: i + 1, note: noteWithOctave(midi), duration: durationName(melody.rhythm[i])}) : t('workshops.melody.slotEmpty', {n: i + 1})}>
            <strong>{filled ? noteWithOctave(midi) : i + 1}</strong>
            {filled && <small aria-hidden="true">{DURATION_SHORT[melody.rhythm[i]] ?? melody.rhythm[i]}</small>}
          </button></li>;
        })}
      </ol>
      <p className="section-note" role="status">{selected !== null ? t('workshops.melody.selectHint', {n: selected + 1}) : melody.notes.length >= MELODY_SLOTS ? t('workshops.melody.full') : t('workshops.melody.appendHint')}</p>
      <div data-guide="0"><KeyRow onKey={tap}/></div>
      <div className="workshop-row">
        <span className="workshop-label">{t('workshops.melody.duration')}</span>
        <div className="explore-tabs" role="group" aria-label={t('workshops.melody.duration')}>
          {MELODY_DURATIONS.map(d => <button key={d} aria-pressed={duration === d} onClick={() => pickDuration(d)}>{durationName(d)}</button>)}
        </div>
      </div>
      <div className="workshop-actions">
        <button className="primary" onClick={() => listen()}>{playing ? t('workshops.stop') : t('workshops.play')}</button>
        <button className="secondary" disabled={selected === null} onClick={() => { quiet(); setMelody(m => removeNote(m, selected)); setSelected(null); }}>{t('workshops.melody.remove')}</button>
        <button className="secondary" disabled={!canUndo()} onClick={() => { quiet(); undo(); setSelected(null); }}>{t('workshops.undo')}</button>
        <button className="secondary" disabled={!melody.notes.length} onClick={() => { quiet(); setMelody(m => ({...m, notes: [], rhythm: []})); setSelected(null); }}>{t('workshops.clear')}</button>
      </div>
      {message && <p className="explore-message" role="status">{message}</p>}
    </section>

    <section className="piece-section workshop-panel" data-guide="2">
      <h2>{t('workshops.melody.transforms')}</h2>
      <p className="section-note">{t('workshops.melody.transformsNote')}</p>
      <div className="explore-tabs" role="group" aria-label={t('workshops.melody.transforms')}>
        {TRANSFORMS.map(x => <button key={x.id} aria-pressed={transform === x.id} disabled={melody.notes.length < 2} onClick={() => { quiet(); setTransform(transform === x.id ? null : x.id); }}>{x.label}</button>)}
      </div>
      {chosen && preview && <div className="transform-preview">
        <p className="section-note">{chosen.explain}</p>
        <NotesStaff notes={preview.notes} rhythm={preview.rhythm} label={`${t('workshops.melody.preview')}: ${preview.notes.map(noteWithOctave).join(', ')}`}/>
        {!fits && <p className="explore-message" role="status">{t('workshops.melody.unfit')}</p>}
        <div className="workshop-actions">
          <button className="secondary" onClick={compare}>{playing ? t('workshops.stop') : t('workshops.melody.compare')}</button>
          <button className="primary" disabled={!fits} onClick={apply}>{t('workshops.melody.apply')}</button>
          <button className="quiet" onClick={() => { quiet(); setTransform(null); }}>{t('workshops.melody.cancel')}</button>
        </div>
      </div>}
    </section>

    <section className="piece-section workshop-panel">
      <SaveBar type="melody" data={melody} work={work} explore={explore} changed={changed} disabled={melody.notes.length < 2}/>
    </section>
  </div>;
}

function Dialogue({services, go}) {
  const {play, stop, playing} = usePlayer(services.audio);
  const [question, setQuestion] = useState(0);
  const [answer, setAnswer] = useState({notes: [], rhythm: []});
  const q = QUESTIONS[question];
  const asMelody = value => ({...value, bpm: 96});
  const listen = () => {
    if (playing) { stop(); return; }
    play(answer.notes.length >= 2 ? pairScore(asMelody(q), asMelody(answer)) : melodyScore(asMelody(q)));
  };
  const add = midi => {
    if (playing) stop();
    play(motifScore({notes: [midi], rhythm: [1]}));
    if (answer.notes.length < MELODY_SLOTS) setAnswer({notes: [...answer.notes, midi], rhythm: [...answer.rhythm, 1]});
  };
  return <section className="piece-section workshop-panel">
    <p className="section-note">{t('workshops.melody.dialogueText')}</p>
    <p>{q.text}</p>
    <NotesStaff notes={q.notes} rhythm={q.rhythm} label={`${t('workshops.melody.questionStaff')}: ${q.notes.map(noteWithOctave).join(', ')}`}/>
    <h3>{t('workshops.melody.answerStaff')}</h3>
    <NotesStaff notes={answer.notes} rhythm={answer.rhythm} label={answer.notes.length ? `${t('workshops.melody.answerStaff')}: ${answer.notes.map(noteWithOctave).join(', ')}` : t('workshops.melody.staffEmpty')}/>
    <KeyRow onKey={add}/>
    <p className="section-note">{t('workshops.melody.dialogueHint')}</p>
    <div className="workshop-actions">
      <button className="primary" onClick={listen}>{playing ? t('workshops.stop') : answer.notes.length >= 2 ? t('workshops.melody.questionAnswer') : t('workshops.melody.question')}</button>
      <button className="secondary" disabled={!answer.notes.length} onClick={() => setAnswer({notes: answer.notes.slice(0, -1), rhythm: answer.rhythm.slice(0, -1)})}>{t('workshops.undo')}</button>
      <button className="secondary" onClick={() => { stop(); setQuestion((question + 1) % QUESTIONS.length); setAnswer({notes: [], rhythm: []}); }}>{t('workshops.melody.nextQuestion')}</button>
    </div>
  </section>;
}

// ---------------------------------------------------------------- Chord builder (EX15)

function ChordLab({services, work, explore, changed, onState}) {
  const {play, stop, playing} = usePlayer(services.audio);
  const creative = useCreative(services, onState);
  const [notes, setNotes, undo, canUndo] = useHistory(() => work?.data ? [...work.data.notes] : []);
  const [sounding, setSounding] = useState([]);
  const [message, setMessage] = useState('');
  const name = nameChord(notes);
  const raised = raiseBass(notes);

  const quiet = () => { if (playing) stop(); setSounding([]); };
  const select = midi => {
    quiet();
    if (!notes.includes(midi) && notes.length >= CHORD_SIZE) { setMessage(t('workshops.chord.tooMany')); return; }
    setMessage('');
    setNotes(list => toggleChordNote(list, midi));
  };
  const listen = arpeggio => {
    if (playing) { quiet(); return; }
    const score = chordScore(notes, arpeggio);
    play(score, frame => setSounding(frame.done ? [] : (frame.active || []).flatMap(i => score.events[i]?.notes || [])))
      .then(finished => { if (finished && notes.length >= CHORD_SIZE) creative('chord', notes.join(',')); });
  };

  let title, detail;
  if (notes.length < CHORD_SIZE) { title = t('workshops.chord.needThree'); detail = ''; }
  else if (name.kind === 'triad' && name.root === null) {
    title = t('workshops.chord.augmented');
    detail = t('workshops.chord.augmentedText', {bass: noteWithOctave(name.bass)});
  } else if (name.kind === 'triad') {
    title = capital(t('workshops.chord.triad', {type: name.typeName, root: name.rootName}));
    detail = capital(t('workshops.chord.position', {position: name.positionName, bass: noteWithOctave(name.bass)}));
  } else {
    title = t('workshops.chord.other');
    detail = new Set(notes.map(n => n % 12)).size < CHORD_SIZE ? t('workshops.chord.sameClass') : t('workshops.chord.otherText');
  }

  return <section className="piece-section workshop-panel">
    <div data-guide="0">
      <Piano base={CHORD_RANGE.low} octaves={2} selected={notes} active={sounding} onSelect={select} unit={64} label={t('workshops.chord.keyboard')}/>
      <p className="section-note piano-hint">{t('workshops.chord.scrollHint')}</p>
    </div>
    <p className="workshop-sounding" role="status">{notes.length ? t('workshops.chord.chosen', {notes: notes.map(noteWithOctave).join(' · ')}) : t('workshops.chord.none')}</p>
    <div className="chord-name" aria-live="polite" data-guide="2">
      <strong>{title}</strong>
      {detail && <span>{detail}</span>}
    </div>
    <div className="workshop-actions" data-guide="1">
      <button className="primary" disabled={!notes.length} onClick={() => listen(false)}>{playing ? t('workshops.stop') : t('workshops.chord.together')}</button>
      <button className="secondary" disabled={notes.length < 2} onClick={() => listen(true)}>{t('workshops.chord.arpeggio')}</button>
      <button className="secondary" disabled={!raised} onClick={() => { quiet(); setNotes(raised); }}>{t('workshops.chord.raise')}</button>
      <button className="secondary" disabled={!canUndo()} onClick={() => { quiet(); undo(); }}>{t('workshops.undo')}</button>
      <button className="quiet" disabled={!notes.length} onClick={() => { quiet(); setNotes([]); }}>{t('workshops.chord.clear')}</button>
    </div>
    {notes.length === CHORD_SIZE && !raised && <p className="section-note">{t('workshops.chord.raiseNo')}</p>}
    {message && <p className="explore-message" role="status">{message}</p>}
    <SaveBar type="chord" data={{notes}} work={work} explore={explore} changed={changed} disabled={notes.length < CHORD_SIZE}/>
  </section>;
}

// ---------------------------------------------------------------- My works (EX16)

/** The list of saved works; used in Experiments and in the profile. */
export function WorksList({explore, audio, changed, onEdit, onLegacy, drafts = null, onDraft = null, heading = 'h2'}) {
  const {play, stop, playing} = usePlayer(audio);
  const [playingId, setPlayingId] = useState(null);
  const [asking, setAsking] = useState(null);
  const [message, setMessage] = useState('');
  const works = explore.works();
  const legacy = explore.read().motifs;
  const Heading = heading;

  const listen = async (id, score) => {
    if (playingId === id && playing) { stop(); setPlayingId(null); return; }
    setPlayingId(id);
    await play(score);
    setPlayingId(current => current === id ? null : current);
  };
  const playText = id => playingId === id && playing ? t('workshops.stop') : t('workshops.play');

  return <section className="piece-section works-list">
    <Heading>{t('workshops.works.title')}</Heading>
    <p className="section-note">{t('workshops.works.note')}</p>
    {!works.length && <p>{t('workshops.works.empty')}</p>}
    {works.length > 0 && <ul className="profile-works">
      {works.map(work => {
        const summary = workSummary(work);
        const values = summary.key === 'chord' ? {...summary.values, type: capital(summary.values.type)} : summary.values;
        return <li key={work.id}>
          <div>
            <strong>{work.name}</strong>
            <small>{t('workshops.works.meta', {type: t(`workshops.works.types.${work.type}`), date: formatDate(work.updatedAt, {day: 'numeric', month: 'long', year: 'numeric'})})}</small>
            <small>{t(`workshops.works.${summary.key}`, values)}</small>
          </div>
          <div className="profile-work-actions">
            <button type="button" className="secondary" onClick={() => listen(work.id, workScore(work))} aria-label={`${playText(work.id)}: ${work.name}`}>{playText(work.id)}</button>
            <button type="button" className="secondary" onClick={() => { stop(); onEdit(work); }}>{t('workshops.works.edit')}</button>
            <button type="button" className="quiet" onClick={() => {
              const copy = explore.duplicateWork(work.id, t('workshops.works.copySuffix'));
              setMessage(copy ? t('workshops.works.duplicated', {name: copy.name}) : t('workshops.saveFailed'));
              changed();
            }}>{t('workshops.works.duplicate')}</button>
            {asking === work.id
              ? <span className="profile-confirm-inline">
                <button type="button" className="secondary" aria-label={`${t('workshops.works.confirm')}: ${work.name}`} onClick={() => {
                  if (playingId === work.id) stop();
                  explore.removeWork(work.id); setAsking(null); setMessage(t('workshops.works.removed', {name: work.name})); changed();
                }}>{t('workshops.works.confirm')}</button>
                <button type="button" className="quiet" onClick={() => setAsking(null)}>{t('workshops.works.cancel')}</button>
              </span>
              : <button type="button" className="quiet" onClick={() => setAsking(work.id)}>{t('workshops.works.remove')}</button>}
          </div>
        </li>;
      })}
    </ul>}
    {message && <p className="explore-message" role="status">{message}</p>}
    <LegacyDrafts drafts={drafts} onDraft={onDraft}/>
    {legacy.length > 0 && onLegacy && <>
      <h3>{t('workshops.works.legacy')}</h3>
      <p className="section-note">{t('workshops.works.legacyNote')}</p>
      <ul className="profile-works">{legacy.map((m, i) => <li key={m.at}>
        <div><strong>{m.notes.map(noteWithOctave).join(' · ')}</strong><small>{formatDate(m.at, {day: 'numeric', month: 'long', year: 'numeric'})}</small></div>
        <div className="profile-work-actions">
          <button type="button" className="secondary" onClick={() => listen(m.at, motifScore(m))}>{playText(m.at)}</button>
          <button type="button" className="quiet" onClick={() => onLegacy(i)}>{t('workshops.works.openLegacy')}</button>
        </div>
      </li>)}</ul>
    </>}
  </section>;
}

/** Rhythm and melody drafts of the earlier Laboratory: kept, opened when they fit (decision 8). */
function LegacyDrafts({drafts, onDraft}) {
  const rows = ['rhythm', 'melody'].filter(type => drafts?.[type]).map(type => ({type, check: legacyDraft(type, drafts[type])}))
    .filter(row => row.check.reason !== 'empty');
  if (!rows.length || !onDraft) return null;
  return <>
    <h3>{t('workshops.works.drafts')}</h3>
    <p className="section-note">{t('workshops.works.draftsNote')}</p>
    <ul className="profile-works">{rows.map(({type, check}) => <li key={type}>
      <div>
        <strong>{t(`workshops.works.types.${type}`)}</strong>
        <small>{check.ok ? t('workshops.works.draftReady') : t(`workshops.works.draftReason.${check.reason}`)}</small>
      </div>
      {check.ok && <div className="profile-work-actions">
        <button type="button" className="secondary" onClick={() => onDraft(type)}>{t('workshops.works.openLegacy')}</button>
      </div>}
    </li>)}</ul>
  </>;
}
