// Control scenes for Stage 04.7: one page, five lesson scenes, real sampled piano.
// Dev-only review page (not part of the production build): /control-scenes/
import './scenes.css';
import {createAppAudio} from '../audio/app-audio.js';
import {CONFIG} from '../core/music.js';
import pulse from './scenes/pulse.js';
import thirds from './scenes/thirds.js';
import tonic from './scenes/tonic.js';
import inversions from './scenes/inversions.js';
import dictation from './scenes/dictation.js';

const SCENES = [pulse, thirds, tonic, inversions, dictation];
const root = document.getElementById('control-scenes');
const audio = createAppAudio(CONFIG);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

let current = SCENES[0];
let state = current.initial();
let view = {time: null, active: [], playing: false};
let token = 0;           // playback token: stale callbacks are ignored
let startAt = null;      // performance time of audio t=0 for the current playback
let animation = null;    // running visual transition {start, duration, step, done}

function frame() {
  const narrow = window.innerWidth < 760;
  return narrow ? {W: 720, H: 980, narrow} : {W: 1200, H: 720, narrow};
}

const api = {
  /** Plays one score; visuals follow the audio clock through `view.time`. Resolves true when it finished. */
  async play(score, {onFrame} = {}) {
    const ticket = ++token;
    view = {time: 0, active: [], playing: true};
    renderControls();
    try {
      const ok = await audio.playScore(score, f => {
        if (ticket !== token) return;
        view = {time: f.elapsed, active: f.active, playing: true};
        onFrame?.(f);
        renderStage();
      }, schedule => { if (ticket === token) startAt = schedule.startPerformanceTime; });
      if (ticket !== token) return false;
      view = {time: null, active: [], playing: false};
      startAt = null;
      renderAll();
      return ok;
    } catch (error) {
      if (ticket === token) { view = {time: null, active: [], playing: false}; state.error = error.message; renderAll(); }
      return false;
    }
  },
  stop() {
    token++;
    audio.stop();
    startAt = null;
    view = {time: null, active: [], playing: false};
  },
  /** Audio-clock time of the current playback (for taps), or null. */
  clock(eventTimeStamp = performance.now()) {
    return startAt === null ? null : (eventTimeStamp - startAt) / 1000;
  },
  /** A visual transition that is not tied to sound (e.g. a key moving). Reduced motion jumps to the end. */
  animate(duration, step) {
    return new Promise(resolve => {
      if (reducedMotion()) { step(1); renderAll(); resolve(); return; }
      const ticket = token;
      animation = {start: performance.now(), duration, step, done: resolve, ticket};
      requestAnimationFrame(tickAnimation);
    });
  },
  render: () => renderAll(),
  get state() { return state; }
};

function tickAnimation(now) {
  if (!animation) return;
  if (animation.ticket !== token) { const a = animation; animation = null; a.step(1); a.done(); return; }
  const progress = Math.min(1, (now - animation.start) / animation.duration);
  animation.step(progress);
  renderStage();
  if (progress < 1) requestAnimationFrame(tickAnimation);
  else { const a = animation; animation = null; renderAll(); a.done(); }
}

function selectScene(scene) {
  api.stop();
  animation = null;
  current = scene;
  state = scene.initial();
  history.replaceState(null, '', '#' + scene.id);
  renderAll(true);
  root.querySelector('.scene-stage')?.focus({preventScroll: true});
}

function renderStage() {
  const stage = root.querySelector('.scene-stage');
  if (!stage) return;
  const f = frame();
  stage.innerHTML = `<svg viewBox="0 0 ${f.W} ${f.H}" role="img" aria-label="${esc(current.title)}">${current.render(state, view, f)}</svg>`;
  const caption = root.querySelector('.scene-caption');
  const text = current.caption(state, view);
  if (caption && caption.textContent !== text) caption.textContent = text;
}

function renderControls() {
  const bar = root.querySelector('.scene-controls');
  if (!bar) return;
  bar.innerHTML = current.controls(state, view).map(c =>
    `<button class="${c.kind || 'secondary'}" data-act="${esc(c.id)}" ${c.disabled ? 'disabled' : ''} ${c.pressed !== undefined ? `aria-pressed="${c.pressed}"` : ''}>${esc(c.label)}</button>`
  ).join('');
}

function explanation(scene) {
  const e = scene.explanation;
  const rows = [['Чого навчає', e.teaches], ['Що чути', e.hear], ['Що видно', e.see], ['Куди спрямована увага', e.attention], ['Яке явище пояснює графіка', e.phenomenon]];
  return `<h2>Пояснення сцени</h2>
    <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <h3>Що означає кожен елемент</h3>
    <ul>${e.elements.map(([name, meaning]) => `<li><strong>${esc(name)}</strong> — ${esc(meaning)}</li>`).join('')}</ul>
    <h3>Звідки матеріал</h3><p>${esc(e.source)}</p>`;
}

function renderAll(full = false) {
  if (full || !root.querySelector('.scene-shell')) {
    root.innerHTML = `<div class="scene-shell">
      <header class="scene-header">
        <div><span class="eyebrow">Stage 04.7 · контрольні сцени для погодження стилю</span><h1>Музика зблизька: п'ять уроків</h1></div>
        <nav class="scene-tabs" aria-label="Сцени">${SCENES.map(s => `<button data-scene="${s.id}" aria-current="${s === current}">${s.number}. ${esc(s.lesson)}</button>`).join('')}</nav>
      </header>
      <main class="scene-main">
        <section class="scene-panel" aria-labelledby="scene-title">
          <h2 id="scene-title">${esc(current.title)}</h2>
          <p class="scene-lede">${esc(current.lede)}</p>
          <div class="scene-stage" tabindex="-1"></div>
          <p class="scene-caption" role="status" aria-live="polite"></p>
          <div class="scene-controls"></div>
          <p class="scene-error" role="alert"></p>
        </section>
        <aside class="scene-explanation">${explanation(current)}</aside>
      </main>
      <footer class="scene-footer">Звук: семпли Yamaha C5 (Salamander) через аудіорушій застосунку. Графіка й звук беруть ті самі події {midi, start, duration, velocity}.</footer>
    </div>`;
  }
  renderStage();
  renderControls();
  root.querySelector('.scene-error').textContent = state.error || '';
}

root.addEventListener('click', async e => {
  const tab = e.target.closest('[data-scene]');
  if (tab) { selectScene(SCENES.find(s => s.id === tab.dataset.scene)); return; }
  const act = e.target.closest('[data-act]');
  if (!act || act.disabled || act.dataset.act === 'tap') return;
  state.error = '';
  await current.action(act.dataset.act, state, api);
  renderAll();
});
// Taps use pointerdown and the event time stamp, measured on the same clock as the audio.
root.addEventListener('pointerdown', e => {
  const zone = e.target.closest('[data-act="tap"]');
  if (!zone || !current.tap) return;
  e.preventDefault();
  current.tap(state, api.clock(e.timeStamp), api);
  renderStage();
});
document.addEventListener('keydown', e => {
  if ((e.code === 'Space' || e.key === ' ') && !e.repeat && current.tap && view.playing) {
    e.preventDefault();
    current.tap(state, api.clock(e.timeStamp), api);
    renderStage();
  }
  if (e.key === 'Escape') { api.stop(); renderAll(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { api.stop(); renderAll(); } });
let resizeTimer = null;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderStage, 120); });

const initial = SCENES.find(s => '#' + s.id === location.hash);
if (initial) { current = initial; state = initial.initial(); }
renderAll(true);
