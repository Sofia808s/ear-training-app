/**
 * V4 lesson engine: one runtime for the pilot lessons and, after their
 * acceptance, the standard for the remaining 54 (docs/HANDOVER/22_LESSON_STANDARD.md).
 *
 * A lesson is a scenario (src/pilots-v4/scenarios/*) that lists concrete steps
 * for each phase. Each step has a kind (src/pilots-v4/kinds/*) that draws its
 * controls and reacts to actions. The engine owns everything shared:
 * phases and transitions, one playback transport with a token, tap input,
 * help, pause, records (first answer immutable, help before the answer marks
 * it assisted), checkpoints, stories and the summary.
 */
import {livePulse} from '../core/live-scene.js';
import {PHASES, STAGE_NAMES, freshState, validState, submitFirst, VERSION} from './state.js';
import {KINDS} from './kinds/index.js';
import {summaryView, resultOf} from './summary.js';
import {esc} from './html.js';
import {eventTime} from '../core/rhythm.js';
import {PLAYBACK_TEXT} from '../core/playback-status.js';
import {patchHTML, resetPatch} from '../core/dom-patch.js';
import {scoreTaps} from '../core/tap-scoring.js';
import {mountStory} from '../pitch-pilot/story-player.js';
import {createAdvanceGate} from '../pitch-pilot/advance.js';
import {pauseMenu, icon} from '../pitch-pilot/learning-ux.js';
import {saveResult, loadProgress} from '../core/progress.js';
import {lessonAwardDelta} from '../stage03/controller.js';
import {rewards} from '../personal/rewards.js';
import * as Catalog from '../core/catalog.js';
import {COURSE_SKILLS} from '../design/courses.js';

const PRACTICE = ['lab', 'guided', 'independent', 'mission'];
/** *word* in a story text becomes the accent word (V5 §2: one key word highlighted, like 1.1). */
const accent = html => html.replace(/\*([^*]+)\*/g, '<em class="story-accent">$1</em>');
const TRANSITION_MS = 1250;
/** The «Твій хід» plate of practice tasks (guided, independent, mission): what the learner does now. */
const TURN_VERBS = {
  choice: 'Послухай і обери', listen: 'Послухай уважно', explore: 'Послухай і спробуй', tap: 'Послухай і відтапай',
  pattern: 'Послухай і повтори', record: 'Послухай і запиши', order: 'Послухай і впорядкуй',
  compose: 'Створи й послухай', rhythm: 'Послухай і склади ритм', voicing: 'Послухай і збери акорд',
  echo: 'Послухай і повтори', mark: 'Послухай і познач', sketch: 'Створи й послухай', sort: 'Послухай і розклади', harmonize: 'Послухай і гармонізуй'
};

export function createLessonEngine({host, live, engine, store, lesson, panels, onExit, onNext, onState, transitionClock, scenario, legacy = null}) {
  const id = lesson.id;
  const prior = loadProgress(store.adapter(id));
  const saved = store.lesson(id).checkpoint;
  const legacyAttempt = legacy && saved && legacy.isCheckpoint(saved) ? saved : null;

  let s = validState(saved, scenario) ? structuredClone(saved) : freshState(scenario, {skipIntro: storyKnown()});
  let dead = false, busy = false, paused = false, epoch = 0, player = null, review = null, error = '';
  let tapRun = null, quietClose = false, offerLegacy = Boolean(legacyAttempt);
  let baseline = new Set(rewards(store.read(), Catalog).awards.map(a => a.id));
  const gate = createAdvanceGate({allowed: () => !dead && !busy && !paused && !panels.isOpen() && !document.hidden, advance: commitTransition, ...transitionClock});

  host.classList.add('pilot-lesson', 'production-pilot', 'v4-lesson', id + '-pilot');

  /* ---------- state helpers ---------- */

  function storyKnown() {
    try { return JSON.parse(store.adapter(id).getItem('pilotV1'))?.introComplete === true && Boolean(prior?.completed); }
    catch { return false; }
  }
  const steps = () => PRACTICE.includes(s.phase) ? scenario.steps(s.phase, s.plan) : [];
  const step = () => steps()[s.index];
  const key = () => s.phase + ':' + s.index;
  const rows = () => s.records[s.phase];
  const record = () => rows()?.[s.index] ?? null;
  const local = () => (s.local[key()] ??= {});
  // Independent steps are graded, except creative ones (6.7: an improvised answer has no right or wrong).
  const graded = st => (s.phase === 'independent' && !st?.creative) || Boolean(st?.graded);

  function save() {
    // While the old attempt is offered, its checkpoint stays untouched.
    if (dead || offerLegacy) return;
    s.updatedAt = new Date().toISOString();
    if (s.phase !== 'summary' || s.transition || error) store.checkpoint(id, structuredClone(s));
    onState?.();
  }

  /** The step API handed to kinds. */
  function api() {
    const st = step();
    return {
      lessonId: id, phase: s.phase, index: s.index, step: st, plan: s.plan, seed: s.seed,
      graded: graded(st), busy: () => busy, local: local(), record: record(),
      heard: name => s.heard.includes(key() + ':' + name),
      play, stop, render, save, announce,
      submit(correct, details = {}) {
        if (graded(st) && s.phase === 'independent') observe(correct, details);
        rows()[s.index] = submitFirst(record(), {correct, assisted: Boolean(record()?.assisted), details});
        save();
      },
      resolve(details = {}) {
        rows()[s.index] = {...record(), ...details, resolved: true};
        save();
      },
      markAssisted() {
        if (graded(st) && !record()?.first) rows()[s.index] = {...record(), assisted: true};
      },
      /** Creative work (6.7, 6.8): the learner's melody goes to «Мої мелодії» (Explore → Experiments). */
      saveMelody(value) { return store.saveMelody ? store.saveMelody(value) : false; },
      melodies() { return store.labState ? store.labState().melodies : []; }
    };
  }

  function announce(text) {
    if (live) live.textContent = text;
  }

  function observe(correct, details) {
    if (record()?.first) return;
    store.observeLearning?.({
      id: id + ':' + s.seed + ':' + s.index, lessonId: id, kind: scenario.kind,
      expected: JSON.stringify(step()?.answer ?? null), actual: JSON.stringify(details.answer ?? details.input ?? details.taps ?? correct),
      correct, independentCorrect: correct && !record()?.assisted, assisted: Boolean(record()?.assisted),
      hints: record()?.assisted ? 1 : 0, replays: s.replays
    });
  }

  /* ---------- playback (one transport, one token) ---------- */

  function stop(hold = false) {
    epoch++;
    busy = false;
    tapRun = null;
    if (hold) gate.hold(); else gate.clear();
    engine.stop();
    host.querySelectorAll('.is-sounding').forEach(n => n.classList.remove('is-sounding'));
    host.classList.remove('v4-playing');
  }

  /**
   * Plays a score for the current step. The step's picture for the new
   * context is drawn before scheduling, so a new example is never heard under
   * an old picture; frames of a cancelled playback are dropped by the token.
   */
  async function play(score, {name = 'example', marks = null, preview = false, tap = null, lead = null, onDone = null, count = true, keys = true} = {}) {
    stop();
    const ticket = epoch;
    const st = step(), kind = KINDS[st?.kind];
    paused = false;
    host.classList.remove('pilot-paused');
    busy = !preview;
    // While an example sounds, the task card breathes with it (FINAL V8: «активна пульсація звуку»).
    host.classList.toggle('v4-playing', !preview);
    error = '';
    if (!preview) render();
    const stamps = [];
    if (tap) tapRun = {ticket, start: null, stamps, ...tap};
    const graph = () => host.querySelector('[data-production-graph]');
    // A picture that does not follow the clock gets the listening ribbon beneath it, so every
    // sounding step has graphics on the audio time. Hidden where the sound itself is the answer
    // to write down (keys: false, rhythm cells) and in tap tasks, which keep their own pulse.
    let still = null, follows = false;
    const ribbon = !preview && keys !== false && !tap && st?.kind !== 'pattern';
    const draw = frame => {
      const g = graph();
      let html = null;
      if (g && kind?.graph) { html = kind.graph(st, api(), {...frame, events: score.events, name, marks, stamps}); patchHTML(g, html); }
      if (still === null) still = html; else if (html !== still) follows = true;
      const strip = host.querySelector('[data-live-strip]');
      if (strip) strip.innerHTML = ribbon && !follows && frame.time >= 0 ? livePulse({events: score.events, time: frame.time}) : '';
    };
    draw({time: -1, active: [], label: marks?.[0]?.label ?? ''});
    try {
      const ok = await engine.playScore(score, f => {
        if (dead || ticket !== epoch) return;
        if (tap && f.gap > 1000) { interrupt(); return; }
        const label = marks ? labelAt(marks, f.elapsed) : '';
        draw({time: f.elapsed, active: f.active || [], label});
        if (marks) {
          const status = host.querySelector('[data-listen-label]');
          if (status && status.textContent !== label) status.textContent = label;
        }
        // A melody to be written down never lights the keys of its answer (keys: false).
        if (keys) host.querySelectorAll('[data-key-midi]').forEach(b => {
          const midi = Number(b.dataset.keyMidi);
          b.classList.toggle('is-sounding', (f.active || []).some(i => score.events[i]?.notes.includes(midi)));
        });
        if (tap) tapFrame(f.elapsed, stamps, tap);
      }, schedule => {
        if (ticket !== epoch) return;
        if (tapRun) tapRun.start = schedule.startPerformanceTime;
      }, lead ? {leadSeconds: lead} : preview ? {leadSeconds: 0.005} : undefined);
      if (dead || ticket !== epoch) return;
      busy = false;
      host.classList.remove('v4-playing');
      tapRun = null;
      if (!ok) { error = PLAYBACK_TEXT.interrupted; render(); return; }
      const heardKey = key() + ':' + name;
      if (!preview && count) {
        if (s.heard.includes(heardKey)) s.replays++;
        else s.heard.push(heardKey);
      }
      if (tap) onDone?.((tap.scorer || scoreTaps)(stamps, tap.targets, tap.T));
      else onDone?.();
      save();
      if (!preview) render();
    } catch (e) {
      if (dead || ticket !== epoch) return;
      busy = false;
      host.classList.remove('v4-playing');
      tapRun = null;
      error = e?.message || 'Не вдалося відтворити звук.';
      render();
    }
  }

  function interrupt() {
    stop();
    error = PLAYBACK_TEXT.interrupted;
    render();
  }

  function labelAt(marks, time) {
    let current = marks[0]?.label ?? '';
    for (const m of marks) if (time >= m.start) current = m.label;
    return current;
  }

  function tapFrame(elapsed, stamps, tap) {
    const first = tap.targets[0], beat = Math.floor(elapsed / tap.T);
    const counting = elapsed < first - 0.4 * tap.T;
    const status = host.querySelector('[data-tap-status]');
    const text = elapsed < 0 ? 'Слухай…' : counting ? 'Слухай: ' + Array.from({length: Math.max(1, Math.min(tap.countIn, beat + 1))}, (_, i) => i + 1).join(' · ') : 'Твоя черга';
    if (status && status.textContent !== text) status.textContent = text;
    const pad = host.querySelector('[data-prod="tap"]');
    if (pad) {
      pad.dataset.beat = String(tap.T);
      pad.disabled = counting;
      pad.classList.toggle('is-active', !counting);
      pad.classList.toggle('is-sounding', stamps.length > 0 && elapsed - stamps.at(-1) < 0.12);
    }
  }

  function tap(e) {
    if (!tapRun || tapRun.start === null || tapRun.ticket !== epoch || paused || panels.isOpen()) return;
    const time = (eventTime(e.timeStamp, performance.now()) - tapRun.start) / 1000;
    const first = tapRun.targets[0], last = tapRun.targets.at(-1), T = tapRun.T;
    // Active from just before the first target until one beat after the last (later taps are extras).
    // Repeats under 40 ms (key repeat, click after pointerdown) are ignored.
    if (time < first - 0.4 * T || time > last + T) return;
    if (tapRun.stamps.length && time - tapRun.stamps.at(-1) < 0.04) return;
    tapRun.stamps.push(time);
    host.querySelector('[data-prod="tap"]')?.classList.add('is-sounding');
  }

  /* ---------- navigation ---------- */

  function stage(phase) {
    stop();
    // A phase without steps (a creative lesson has no independent practice) is skipped.
    while (['lab', 'guided', 'independent', 'mission'].includes(phase) && !scenario.steps(phase, s.plan).length) phase = PHASES[PHASES.indexOf(phase) + 1];
    s.phase = phase;
    s.index = 0;
    s.transition = true;
    if (phase === 'outro') {
      s.story.outro.reached = true;
      try { store.adapter(id).setItem('storyAccess', JSON.stringify({outro: true})); }
      catch { error = 'Не вдалося зберегти доступ до історії.'; }
    }
    render();
  }

  function commitTransition() {
    if (dead || paused || panels.isOpen() || !s.transition) return;
    delete s.transition;
    if (s.phase === 'summary') finish();
    else render();
  }

  function stepDone() {
    const st = step();
    return Boolean(st && KINDS[st.kind]?.done(st, api()));
  }

  function next() {
    if (busy || paused || panels.isOpen() || s.transition || !stepDone()) return;
    stop();
    if (++s.index >= steps().length) { stage(PHASES[PHASES.indexOf(s.phase) + 1]); return; }
    render();
  }

  function outroAvailable() {
    let reached = false;
    try { reached = JSON.parse(store.adapter(id).getItem('storyAccess'))?.outro; } catch { /* none */ }
    return Boolean(prior?.completed || reached || s.story.outro.reached);
  }

  /* ---------- panels ---------- */

  function close() { quietClose = true; panels.close(); quietClose = false; }

  function resume() {
    if (dead || quietClose) return;
    paused = false;
    host.classList.remove('pilot-paused');
    if (player) player.resume(); else gate.resume();
    host.querySelector('[data-prod="pause"]')?.focus({preventScroll: true});
  }

  function pause() {
    paused = true;
    host.classList.add('pilot-paused');
    player?.pause();
    stop(true);
    save();
    panels.open({
      kind: 'pilot-pause', title: 'Пауза',
      body: pauseMenu(outroAvailable()).replaceAll('data-pilot', 'data-prod').replace('Невидима траєкторія звуку', 'Початкова історія').replace('Музика зблизька', 'Музика зблизька'),
      onClick: click, onClose: resume
    });
  }

  function restartDialog() {
    close();
    panels.open({
      kind: 'pilot-restart', title: 'Почати урок спочатку?',
      body: '<p>Незавершена спроба почнеться заново з новими прикладами. Попередні результати й досягнення залишаться.</p><div class="restart-actions"><button class="primary" data-prod="restart-confirm">Почати спочатку</button><button class="secondary" data-prod="restart-cancel">Залишити проходження</button></div>',
      onClick: click, onClose: resume
    });
  }

  function help() {
    const st = step();
    player?.pause();
    stop(true);
    // Help opened before the first answer marks a graded item as assisted.
    api().markAssisted();
    s.hints++;
    save();
    const text = st?.help || scenario.help[s.phase] || scenario.help.default;
    panels.open({
      kind: 'pilot-help', title: 'Потрібна допомога?',
      body: `<p>${esc(text)}</p>`,
      onClick: click,
      onClose() {
        if (quietClose) return;
        // Never play anything on close; the same task stays as it was.
        stop();
        render();
        host.querySelector('[data-prod="help"]')?.focus({preventScroll: true});
      }
    });
  }

  /* ---------- result ---------- */

  function finish() {
    stop();
    s.result ??= resultOf(scenario, s);
    const outcome = saveResult(store.adapter(id), s.result);
    error = outcome.ok ? '' : outcome.error;
    if (outcome.ok) store.clearCheckpoint(id);
    render();
  }

  /* ---------- drawing ---------- */

  function toolbar() {
    return `<header class="pilot-toolbar"><button data-prod="pause" aria-label="Пауза уроку">${icon('pause')}</button><span>${esc(lesson.title)}</span></header>`;
  }

  function progress() {
    let total = steps().length, current = s.index, done = s.index;
    // A single laboratory object with a chain of actions shows the actions as its progress.
    const st = step(), chain = total === 1 ? KINDS[st?.kind]?.progress?.(st, api()) : null;
    if (chain) ({total, index: current, done} = chain);
    const phaseIndex = PHASES.indexOf(s.phase);
    return `<div class="pilot-task-progress"><span class="task-stage">Етап ${phaseIndex + 1} · ${STAGE_NAMES[phaseIndex]}</span>
      <div class="task-position"><strong>${s.phase === 'lab' ? 'Відкриття' : 'Завдання'} ${current + 1} із ${total}</strong></div>
      <div class="task-segments" role="progressbar" aria-label="Виконано" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}">${Array.from({length: total}, (_, i) => `<i class="${i < done ? 'segment-done' : ''} ${i === current ? 'segment-current' : ''}"></i>`).join('')}</div></div>`;
  }

  function exercise() {
    const st = step(), kind = KINDS[st.kind], a = api();
    const lead = typeof st.lead === 'function' ? st.lead(a) : st.lead;
    const title = typeof st.title === 'function' ? st.title(a) : st.title;
    const done = stepDone();
    const nextLabel = s.phase === 'mission' && s.index === steps().length - 1 ? 'Завершити місію' : s.phase === 'lab' && s.index === steps().length - 1 ? 'Далі →' : 'Далі';
    const turn = s.phase === 'lab' ? '' : `<p class="v4-turn"><span>Твій хід</span> · ${esc(TURN_VERBS[st.kind] ?? 'Послухай і дій')}</p>`;
    return `<section class="pilot-exercise v4-step v4-${st.kind}${turn ? ' is-turn' : ''}">
      ${turn}
      <h1>${esc(title)}</h1>
      ${lead ? `<p class="production-instruction v4-lead">${esc(lead)}</p>` : ''}
      ${kind.graph ? `<div data-production-graph class="production-art v4-graph">${kind.graph(st, a, null)}</div>` : ''}
      <div data-live-strip class="v4-live-strip" aria-hidden="true"></div>
      <div class="v4-controls">${kind.view(st, a)}</div>
      <div class="v4-feedback" role="status" aria-live="polite">${kind.feedback?.(st, a) ?? ''}</div>
      <aside class="pilot-support v4-rail"><button class="quiet" data-prod="help">? Потрібна допомога?</button>${done ? `<button class="primary pilot-next" data-prod="next" ${busy ? 'disabled' : ''}>${nextLabel}</button>` : ''}</aside>
    </section>`;
  }

  function legacyOffer() {
    return `<section class="pilot-exercise v4-legacy"><h1>Урок оновлено</h1>
      <p class="production-instruction">У цьому уроці тепер нові вправи. Твоя незавершена спроба зі старої версії збережена.</p>
      <div class="v4-legacy-actions"><button class="primary" data-prod="legacy-new">Почати оновлений урок</button><button class="secondary" data-prod="legacy-continue">Продовжити стару спробу</button></div></section>`;
  }

  /**
   * Draws the current state. Practice screens are morphed in place (patchHTML):
   * unchanged buttons, feedback and pictures keep their nodes, so nothing
   * flickers or re-animates and focus stays where it was. Stories mount their
   * own player into a fresh container.
   */
  let lastView = '';
  let lastFeedback = '';
  /**
   * When an explanation appears and the page is taller than the screen, the
   * window scrolls just enough to show it above the fixed rail (once per new
   * explanation; nothing moves inside the page).
   */
  function revealFeedback(moved) {
    const fb = host.querySelector('.v4-feedback');
    const text = fb?.textContent.trim() ?? '';
    const fresh = text && text !== lastFeedback && !moved;
    lastFeedback = text;
    if (!fresh || typeof window === 'undefined') return;
    const rail = host.querySelector('.v4-rail')?.getBoundingClientRect().top ?? window.innerHeight;
    const over = fb.getBoundingClientRect().bottom - rail + 12;
    if (over > 0) window.scrollBy({top: over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  /** After the last lesson of a course: was the whole course (or the programme) completed? */
  function courseEnding() {
    const own = Catalog.lessons.filter(l => l.level === lesson.level);
    if (own.at(-1)?.id !== id) return null;
    const done = l => Boolean(loadProgress(store.adapter(l.id))?.completed) || (l.id === id && s.result?.completed);
    if (!own.every(done)) return null;
    return {level: lesson.level, programme: Catalog.lessons.every(done), skills: COURSE_SKILLS[lesson.level] || []};
  }

  function render() {
    if (dead) return;
    player?.dispose();
    player = null;
    const shell = body => toolbar() + `<div class="pilot-body" tabindex="-1">${body}</div><p class="pilot-error" role="alert">${esc(error)}</p>`;
    const view = offerLegacy ? 'legacy' : s.transition && !review ? 'stage:' + s.phase : review ? 'review:' + review : s.phase + ':' + s.index;
    const moved = view !== lastView;
    lastView = view;
    if (!offerLegacy && !(s.transition && !review) && (['intro', 'outro'].includes(s.phase) || review)) {
      host.innerHTML = shell('');
      resetPatch(host);
      mountStoryPhase(host.querySelector('.pilot-body'));
      save();
      return;
    }
    let body;
    if (offerLegacy) body = legacyOffer();
    else if (s.transition && !review) {
      const i = PHASES.indexOf(s.phase);
      body = `<section class="pilot-boundary"><span>Етап ${i + 1} із 7</span><h1>${STAGE_NAMES[i]}</h1>${scenario.goals?.[s.phase] ? `<p>${esc(scenario.goals[s.phase])}</p>` : ''}<div class="boundary-line" aria-hidden="true"></div></section>`;
    } else if (s.phase === 'summary') {
      const xp = lessonAwardDelta(baseline, rewards(store.read(), Catalog), id);
      const nextLesson = Catalog.lessons[Catalog.lessons.findIndex(l => l.id === id) + 1];
      body = summaryView(scenario, s.result ?? resultOf(scenario, s), {lesson, xp: error ? 0 : xp, nextLesson, error, ending: courseEnding(), rules: (lesson.ruleIds ?? []).map(r => Catalog.rules?.[r]?.title).filter(Boolean)});
    } else {
      body = progress() + exercise();
    }
    // A new screen replaces the old one; a state change of the same screen morphs it.
    if (moved) { host.innerHTML = shell(body); resetPatch(host); } else patchHTML(host, shell(body));
    revealFeedback(moved);
    // Completion: the medallion shines (CSS) and a short major chord rings once, started by the last tap.
    if (moved && s.phase === 'summary' && !review && !error && !offerLegacy) celebrate();
    if (offerLegacy) return;
    if (s.transition && !review) gate.request('stage:' + s.phase, TRANSITION_MS);
    save();
    if (moved) host.querySelector('.pilot-body')?.focus({preventScroll: true});
  }

  const VICTORY = {duration: 3, events: [[0, [60, 64, 67], .4], [.18, [72], .36], [.36, [76], .32], [.54, [79], .3]].map(([at, notes, velocity]) => ({at, duration: 2.3 - at, notes, velocity}))};
  function celebrate() { try { Promise.resolve(engine.playScore({...VICTORY, events: VICTORY.events.map(e => ({...e}))})).catch(() => {}); } catch { /* sound is optional */ } }

  function mountStoryPhase(root) {
    const kind = review || s.phase;
    const story = scenario.story(kind);
    player = mountStory({
      root, engine, kind, name: kind === 'intro' ? lesson.title : 'Музика зблизька',
      definition: story.definition, renderScene: story.scene, renderText: p => accent(esc(p.text)),
      saved: review ? {position: 0, heard: [], done: true, timing: 2} : s.story[kind],
      autoplay: true, review: Boolean(review),
      canAdvance: () => !dead && !paused && !panels.isOpen() && !document.hidden,
      onResume() { paused = false; },
      onSave(v) { if (!review) { s.story[kind] = {...s.story[kind], ...v}; save(); } },
      onDone() {
        if (review) { review = null; render(); return; }
        s.story[kind].done = true;
        if (kind === 'intro') {
          try { store.adapter(id).setItem('pilotV1', JSON.stringify({introComplete: true})); }
          catch { error = 'Не вдалося зберегти проходження історії.'; }
          lesson.ruleIds?.forEach(rule => store.unlockRule(rule));
          scenario.onIntroDone?.(engine);
          stage('lab');
        } else stage('summary');
      }
    });
  }

  /* ---------- input ---------- */

  async function click(e) {
    const b = e.target.closest('[data-prod]');
    if (!b || b.disabled) return;
    const action = b.dataset.prod, value = b.dataset.value;
    switch (action) {
      case 'pause': return pause();
      case 'resume': return panels.close();
      case 'restart': return restartDialog();
      case 'restart-cancel': close(); return pause();
      case 'restart-confirm':
        close(); player?.pause(); stop();
        s = freshState(scenario, {previousSeed: s.seed});
        review = null; paused = false;
        baseline = new Set(rewards(store.read(), Catalog).awards.map(a => a.id));
        return render();
      case 'exit': close(); player?.pause(); stop(); save(); return onExit();
      case 'next-lesson': {
        stop();
        const n = Catalog.lessons[Catalog.lessons.findIndex(l => l.id === id) + 1];
        if (n) onNext?.(n.id);
        return;
      }
      case 'practice': close(); stop(); save(); location.hash = b.dataset.value ? `#practice/quick-${b.dataset.value}` : '#explore/trainer'; return;
      case 'music': if (/^#explore\/(work|piece):[\w-]+$/.test(b.dataset.value || '')) { close(); stop(); save(); location.hash = b.dataset.value; } return;
      case 'review-story':
        if (!['intro', 'outro'].includes(b.dataset.storyKind) || (b.dataset.storyKind === 'outro' && !outroAvailable())) return;
        close(); player?.pause(); stop(); review = b.dataset.storyKind; paused = false;
        return render();
      case 'help': return help();
      case 'next': return next();
      case 'save-result': return finish();
      case 'legacy-new':
        offerLegacy = false;
        if (!validState(s, scenario)) s = freshState(scenario, {skipIntro: storyKnown()});
        return render();
      case 'legacy-continue': return legacy?.continue();
      default: {
        const st = step();
        if (!st) return;
        if (KINDS[st.kind].action(action, value, st, api(), b)) return;
      }
    }
  }

  function pointer(e) {
    if (e.target.closest('[data-prod="tap"]')) { e.preventDefault(); tap(e); }
  }

  function keydown(e) {
    if (e.key === 'Escape' && !panels.isOpen()) { e.preventDefault(); pause(); return; }
    if ((e.code === 'Space' || e.key === ' ') && !e.repeat && tapRun && !panels.isOpen() && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      tap(e);
    }
  }

  function input(e) {
    const field = e.target.closest?.('[data-prod-input]');
    const st = step();
    if (!field || !st || !KINDS[st.kind]?.input) return;
    KINDS[st.kind].input(field.dataset.prodInput, field.value, st, api());
  }

  function visibility() {
    if (document.hidden) { paused = true; player?.pause(); stop(true); save(); }
    else if (paused && !panels.isOpen()) pause();
  }

  host.addEventListener('click', click);
  host.addEventListener('pointerdown', pointer);
  // Text fields of a kind (a work's name in 6.8): kept in the step's local state, so a re-render never loses them.
  host.addEventListener('input', input);
  document.addEventListener('keydown', keydown);
  document.addEventListener('visibilitychange', visibility);

  return {
    start: render,
    snapshot: () => structuredClone(s),
    stop() { player?.pause(); stop(true); save(); },
    destroy() {
      player?.pause(); save(); dead = true; gate.dispose(); player?.dispose(); stop();
      host.removeEventListener('click', click);
      host.removeEventListener('pointerdown', pointer);
      host.removeEventListener('input', input);
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('visibilitychange', visibility);
    }
  };
}

export {VERSION};
