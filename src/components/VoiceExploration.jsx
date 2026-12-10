// Template A — guided voice exploration (pilot: UA02 «Дударик», «Рух і звукова опора»).
// One learning surface: title, step progress, one instruction, voice lanes, compact voices,
// transport right under the scene, a short discovery and the way on. The work page's main
// player is hidden meanwhile: there is one transport and one playback interface.

import {useEffect, useMemo, useRef, useState} from 'react';
import {t} from '../i18n/index.js';
import {loadExploration} from '../music/explorations/index.js';
import {resolveExploration, createVoiceExploration, STEP_STATUS} from '../music/exploration.js';
import {voiceLanes} from '../music/voice-lanes.js';
import {SPEEDS} from '../music/transport.js';

const clock = seconds => {
  const s = Math.max(0, Math.floor(seconds + 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const speedText = value => String(value).replace('.', ',');
const MAIN_SPEEDS = [1, 0.75];

function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const host = ref.current;
    if (!host) return undefined;
    const measure = () => setWidth(Math.round(host.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export function VoiceExploration({work, transport, registry, explore, onExit}) {
  const [setup, setSetup] = useState({status: 'loading', resolved: null, exploration: null});
  const [state, setState] = useState(null);

  // Config + full score → validated exploration on the page's single transport.
  useEffect(() => {
    let alive = true;
    let created = null;
    (async () => {
      try {
        const [config, full] = await Promise.all([loadExploration(work.id), registry.timeline(work.id, 'full')]);
        if (!alive) return;
        const resolved = resolveExploration(config, full);
        transport.load({workId: work.id, kind: 'full', timeline: full});
        const store = {
          read: () => explore.readExploration?.(config.id) || null,
          write: value => {
            explore.saveExploration?.(config.id, value);
            if (value.finished) explore.discover?.(work.id, 'voice-exploration');
          }
        };
        created = createVoiceExploration({transport, resolved, store});
        await created.enter();
        if (!alive) { created.dispose(); return; }
        setSetup({status: 'ready', resolved, exploration: created, timeline: full});
      } catch (failure) {
        if (alive) setSetup({status: 'error', error: failure?.message || ''});
      }
    })();
    return () => {
      alive = false;
      created?.dispose();
    };
  }, [work.id, transport, registry, explore]);

  useEffect(() => setup.exploration?.subscribe(setState), [setup.exploration]);

  if (setup.status === 'loading' || (setup.status === 'ready' && !state)) {
    return <section className="voice-exploration is-loading"><p className="music-status" role="status">{t('explore.exploration.loading')}</p></section>;
  }
  if (setup.status === 'error') {
    return <section className="voice-exploration" role="alert">
      <p className="music-status is-error">{t('explore.exploration.error')}</p>
      <button className="secondary" onClick={onExit}>{t('explore.exploration.exit')}</button>
    </section>;
  }
  return <Scene setup={setup} state={state} transport={transport} onExit={onExit}/>;
}

function Scene({setup, state, transport, onExit}) {
  const {resolved, exploration, timeline} = setup;
  const config = resolved.config;
  const step = resolved.steps[state.stepIndex];
  const free = step.action === 'free-exploration';
  const playing = state.transport.status === 'playing';
  const preparing = state.transport.status === 'preparing';
  const heading = useRef(null);

  // Keyboard: Space listens or pauses (not while a button or input has focus).
  useEffect(() => {
    const onKey = event => {
      const tag = event.target?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'SUMMARY'].includes(tag) || event.target?.isContentEditable) return;
      if (event.code !== 'Space') return;
      event.preventDefault();
      if (playing || preparing) exploration.pause(); else exploration.listen();
    };
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, [exploration, playing, preparing]);

  useEffect(() => { heading.current?.focus({preventScroll: false}); }, []);

  if (state.phase === 'completed') {
    return <section className="voice-exploration" aria-labelledby="ve-title">
      <SceneHead config={config} state={state} heading={heading} onExit={onExit}/>
      <div className="ve-complete">
        <h3>{t('explore.exploration.completedTitle')}</h3>
        <p>{t('explore.exploration.completedText')}</p>
        <ul className="ve-summary">
          {resolved.steps.map(s => <li key={s.id} data-state={state.statuses[s.id]}>
            {t('explore.exploration.summary', {title: s.title, state: t(`explore.exploration.stepState.${state.statuses[s.id]}`)})}
          </li>)}
        </ul>
        <div className="ve-nav">
          <button className="primary" onClick={onExit}>{t('explore.exploration.exit')}</button>
          <button className="secondary" onClick={() => exploration.restartExploration()}>{t('explore.exploration.restart')}</button>
        </div>
      </div>
    </section>;
  }

  return <section className="voice-exploration" aria-labelledby="ve-title">
    <SceneHead config={config} state={state} heading={heading} onExit={onExit}/>
    <StepProgress steps={resolved.steps} state={state} onPick={index => exploration.goTo(index)}/>

    <div className="ve-stage" key={step.id}>
      <p className="ve-instruction" aria-live="polite"><strong>{step.title}.</strong> {step.instruction}</p>
      <Lanes timeline={timeline} step={step} resolved={resolved} state={state} transport={transport} exploration={exploration}/>
      <Voices resolved={resolved} state={state} free={free} exploration={exploration}/>
      <TransportBar step={step} state={state} free={free} transport={transport} exploration={exploration}/>

      {state.notice && <p className="ve-notice" role="status">{state.notice === 'last-voice' ? t('explore.exploration.lastVoice') : t('explore.exploration.startFirst')}</p>}

      {state.phase === 'discovery' && <div className="ve-discovery" role="status">
        <h3>{t('explore.exploration.discoveryTitle')}</h3>
        <p>{step.discovery}</p>
      </div>}

      <div className="ve-nav">
        {state.stepIndex > 0 && <button className="quiet" onClick={() => exploration.back()}>← {t('explore.exploration.back')}</button>}
        <span className="ve-nav-space"/>
        {free
          ? <button className="secondary" onClick={() => exploration.finish()}>{t('explore.exploration.finish')}</button>
          : state.phase === 'discovery'
            ? <button className="primary" onClick={() => exploration.next()}>{t('explore.exploration.next')} →</button>
            : <button className="quiet" onClick={() => exploration.skip()}>{t('explore.exploration.skip')}</button>}
      </div>
    </div>
  </section>;
}

function SceneHead({config, state, heading, onExit}) {
  return <div className="ve-head">
    <div>
      <p className="ve-tag">{t('explore.exploration.tag')} · {t('explore.exploration.step', {n: state.stepIndex + 1, total: state.stepCount})}</p>
      <h2 id="ve-title" ref={heading} tabIndex={-1}>{config.title}</h2>
    </div>
    <button className="quiet ve-exit" onClick={onExit} aria-label={config.exit?.label || t('explore.exploration.exit')}>
      ← <span className="ve-exit-long">{config.exit?.label || t('explore.exploration.exit')}</span><span className="ve-exit-short">{t('explore.exploration.exitShort')}</span>
    </button>
  </div>;
}

function StepProgress({steps, state, onPick}) {
  return <ol className="ve-steps" aria-label={t('explore.exploration.stepNav')}>
    {steps.map((s, index) => {
      const status = state.statuses[s.id];
      const current = index === state.stepIndex;
      const label = current ? t('explore.exploration.stepState.current') : t(`explore.exploration.stepState.${status}`);
      return <li key={s.id} data-state={status} className={current ? 'is-current' : ''}>
        <button onClick={() => onPick(index)} aria-current={current ? 'step' : undefined} aria-label={`${index + 1}. ${s.title} — ${label}`}>
          <span className="ve-step-mark" aria-hidden="true">{status === STEP_STATUS.completed ? '✓' : index + 1}</span>
          <span className="ve-step-title">{s.title}</span>
          {status === STEP_STATUS.skipped && !current && <span className="ve-step-skip">{t('explore.exploration.stepState.skipped')}</span>}
        </button>
      </li>;
    })}
  </ol>;
}

function Lanes({timeline, step, resolved, state, transport, exploration}) {
  const host = useRef(null);
  const svgHost = useRef(null);
  const playhead = useRef(null);
  const width = useWidth(host);
  const narrow = width > 0 && width < 560;
  const range = step.windowRange;

  const picture = useMemo(() => width && voiceLanes(timeline, {
    startBeat: range.startBeat,
    endBeat: range.endBeat,
    voices: resolved.voices,
    width,
    laneHeight: narrow ? 46 : 60,
    title: t('explore.exploration.lanes')
  }), [timeline, range, resolved.voices, width, narrow]);

  // One rAF loop: the exploration counts heard time, the picture follows the audio clock.
  useEffect(() => {
    if (!picture) return undefined;
    let frame = 0;
    let lit = new Set();
    const svg = () => svgHost.current;
    const note = id => svg()?.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const draw = () => {
      exploration.tick();
      const f = transport.frame();
      const now = new Set(f.activeNoteIds);
      for (const id of lit) if (!now.has(id)) note(id)?.classList.remove('on');
      for (const id of now) note(id)?.classList.add('on');
      lit = now;
      const beat = Math.min(Math.max(f.positionBeat, range.startBeat), range.endBeat);
      playhead.current?.style.setProperty('--x', `${picture.xOf(beat)}px`);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [picture, transport, exploration, range]);

  // Silent voices stay visible but fade (shape + text in the panel say it too).
  useEffect(() => {
    const root = svgHost.current;
    if (!root) return;
    for (const v of state.voices) {
      root.querySelectorAll(`.lane[data-layer="${CSS.escape(v.layerId)}"]`).forEach(el => el.classList.toggle('is-silent', !v.audible));
    }
  }, [state.voices, picture]);

  const laneHeight = narrow ? 46 : 60;
  return <figure className="ve-lanes">
    <div className="ve-lanes-frame" ref={host}>
      <div ref={svgHost} dangerouslySetInnerHTML={{__html: picture?.svg || ''}}/>
      {picture && resolved.voices.map((v, index) => {
        const audible = state.voices[index]?.audible;
        return <span key={v.key} className={`ve-lane-label${audible ? '' : ' is-silent'}`} style={{top: `${20 + index * laneHeight + 2}px`, '--voice': v.color}}>{v.label}</span>;
      })}
      <span className="ve-playhead" ref={playhead} aria-hidden="true"/>
    </div>
    <figcaption><strong>{t('explore.exploration.lanes')}.</strong> {t('explore.exploration.lanesNote')}</figcaption>
  </figure>;
}

function Voices({resolved, state, free, exploration}) {
  return <div className={`ve-voices${free ? ' is-free' : ''}`} role="group" aria-label={t('explore.exploration.voicesTitle')}>
    <ul>
      {state.voices.map(v => {
        const status = v.audible ? t('explore.exploration.voiceSounds') : t('explore.exploration.voiceQuiet');
        if (!free) {
          return <li key={v.key} className={`ve-voice${v.audible ? '' : ' is-silent'}`} style={{'--voice': v.color}}>
            <span className="ve-voice-name"><i aria-hidden="true"/>{v.label}</span>
            <span className="ve-voice-state">{status}</span>
          </li>;
        }
        const action = v.audible ? t('explore.exploration.actionMute') : t('explore.exploration.actionUnmute');
        return <li key={v.key} className={`ve-voice${v.audible ? '' : ' is-silent'}`} style={{'--voice': v.color}}>
          <button className="ve-voice-toggle" aria-pressed={v.audible}
            aria-label={t('explore.exploration.voiceToggle', {voice: v.label, state: status, action})}
            onClick={() => exploration.toggleVoice(v.key)}>
            <i aria-hidden="true"/><span className="ve-voice-name">{v.label}</span><span className="ve-voice-state">{status}</span>
          </button>
          <button className="ve-voice-solo" aria-pressed={state.soloKey === v.key}
            aria-label={t('explore.exploration.soloLabel', {voice: v.label})}
            onClick={() => exploration.soloVoice(v.key)}>{t('explore.exploration.solo')}</button>
        </li>;
      })}
    </ul>
    {free && <button className="quiet ve-all" onClick={() => exploration.allVoices()}
      disabled={state.voices.every(v => v.audible) && !state.soloKey}>{t('explore.exploration.allVoices')}</button>}
  </div>;
}

function TransportBar({step, state, free, transport, exploration}) {
  const range = step.windowRange;
  const timeText = useRef(null);
  const meter = useRef(null);
  const slider = useRef(null);
  const dragging = useRef(false);
  const playing = state.transport.status === 'playing';
  const preparing = state.transport.status === 'preparing';
  const active = playing || preparing;
  const length = range.end - range.start;

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const f = transport.frame();
      const inside = Math.min(Math.max(f.positionSeconds - range.start, 0), length);
      if (timeText.current) timeText.current.textContent = t('explore.exploration.time', {current: clock(inside), total: clock(length)});
      meter.current?.style.setProperty('--done', `${(inside / length) * 100}%`);
      if (slider.current && !dragging.current) slider.current.value = String(f.positionSeconds);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [transport, range, length]);

  const combineStep = step.action === 'enable-voice-group';
  const discovered = state.phase === 'discovery';
  let main;
  if (combineStep && playing && !state.combined) {
    main = <button className="primary ve-main" onClick={() => exploration.combine()}>{step.actionLabel}</button>;
  } else if (active) {
    main = <button className={combineStep && !discovered ? 'secondary ve-main' : 'primary ve-main'} onClick={() => exploration.pause()}>
      <span aria-hidden="true">❚❚</span> {preparing ? t('explore.exploration.preparing') : discovered && combineStep ? t('explore.exploration.finishLoop') : t('explore.exploration.pause')}
    </button>;
  } else if (discovered) {
    main = <button className="secondary ve-main" onClick={() => exploration.again()}><span aria-hidden="true">↺</span> {t('explore.exploration.heardAgain')}</button>;
  } else {
    main = <button className="primary ve-main" onClick={() => exploration.listen()}>
      <span aria-hidden="true">▶</span> {free ? t('explore.work.play') : combineStep ? t('explore.exploration.startGroup', {voices: state.voices.filter(v => step.audibleKeys.includes(v.key)).map(v => v.label.toLocaleLowerCase('uk')).join(' і ')}) : step.actionLabel}
    </button>;
  }

  return <div className="ve-transport">
    <div className="ve-transport-row">
      {main}
      {combineStep && playing && !state.combined && <button className="secondary" onClick={() => exploration.pause()}><span aria-hidden="true">❚❚</span> {t('explore.exploration.pause')}</button>}
      {combineStep && state.combined && !discovered && playing && <span className="ve-hint" role="status">{t('explore.exploration.combinedHint')}</span>}
      {!active && !discovered && state.phase === 'paused' && !free && <button className="quiet" onClick={() => exploration.again()}><span aria-hidden="true">↺</span> {t('explore.exploration.again')}</button>}
      <span className="ve-time" ref={timeText}/>
    </div>
    {free
      ? <>
        <input ref={slider} className="progress" type="range" min={range.start} max={range.end} step="0.05" defaultValue={range.start}
          aria-label={t('explore.exploration.position')}
          onPointerDown={() => { dragging.current = true; }}
          onPointerUp={() => { dragging.current = false; }}
          onChange={event => transport.seek(Number(event.target.value))}/>
        <div className="ve-free-row">
          <button className="ve-repeat" aria-pressed={Boolean(state.transport.loopRange?.repeat)}
            onClick={() => exploration.setRepeat(!state.transport.loopRange?.repeat)}>↻ {t('explore.exploration.repeat')}</button>
          <SpeedChoice speed={state.transport.speed} onPick={value => transport.setSpeed(value)}/>
        </div>
      </>
      : <div className="ve-meter" ref={meter} aria-hidden="true"><span/></div>}
  </div>;
}

/** 1× and 0.75× at hand; 0.5× and 1.25× in a small menu. */
export function SpeedChoice({speed, onPick}) {
  const others = SPEEDS.filter(v => !MAIN_SPEEDS.includes(v));
  const label = value => t('explore.work.speed', {value: speedText(value)});
  return <div className="speed-choice" role="group" aria-label={t('explore.work.tempo')}>
    <span className="speed-title">{t('explore.work.tempo')}</span>
    {MAIN_SPEEDS.map(value => <button key={value} aria-pressed={speed === value}
      aria-label={t('explore.work.speedLabel', {value: speedText(value)})} onClick={() => onPick(value)}>{label(value)}</button>)}
    <details className="speed-more">
      <summary aria-label={t('explore.work.moreSpeeds')}>{others.includes(speed) ? label(speed) : '…'}</summary>
      <div className="speed-menu">
        {others.map(value => <button key={value} aria-pressed={speed === value}
          aria-label={t('explore.work.speedLabel', {value: speedText(value)})}
          onClick={event => { onPick(value); event.currentTarget.closest('details').open = false; }}>{label(value)}</button>)}
      </div>
    </details>
  </div>;
}
