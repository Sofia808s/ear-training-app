#!/usr/bin/env node
/**
 * Package 02.A / 02.A.2 browser pass of one template-A exploration (UA01, UA02, UA03) in
 * headless Chrome at one viewport: every step played for real, a screenshot of each moment
 * and what the page reported (positions, voices, heights, overflow, small targets).
 *
 *   node tools/music-v6/explore-pass.mjs <baseURL> <outDir> <width> <height> [mobile] [workId]
 *
 * Needs a dev server (channel 'preview'). Sound runs for real in Chrome; no listening verdict.
 */
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const [base = 'http://127.0.0.1:5230', out = 'verification/v6_2a/screens', w = '1440', h = '900', mobileFlag = '', work = 'UA02'] = process.argv.slice(2);
const width = Number(w), height = Number(h), mobile = mobileFlag === 'mobile';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 400);
mkdirSync(out, {recursive: true});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const profile = mkdtempSync(path.join(tmpdir(), 'v62a-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--hide-scrollbars', 'about:blank'], {stdio: 'ignore'});
let target = null;
for (let i = 0; i < 50 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* starting */ }
  if (!target) await wait(200);
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const logs = [];
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') logs.push(`exception: ${message.params.exceptionDetails.text} ${message.params.exceptionDetails.exception?.description || ''}`);
  if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) logs.push(`${message.params.type}: ${message.params.args.map(a => a.value ?? a.description).join(' ')}`);
  if (message.id && pending.has(message.id)) {
    const {resolve, reject} = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(Error(message.error.message)); else resolve(message.result);
  }
};
await new Promise(resolve => { socket.onopen = resolve; });
const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, {resolve, reject}); socket.send(JSON.stringify({id: n, method, params})); });
const evaluate = async expression => {
  const result = await send('Runtime.evaluate', {expression: `(async()=>{${expression}})()`, awaitPromise: true, returnByValue: true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};

const HELPERS = `
  const btn = text => [...document.querySelectorAll('button')].find(b => b.textContent.includes(text) && b.offsetParent);
  const main = () => document.querySelector('.ve-main');
  const tr = globalThis.__musicTransport;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
`;
const REPORT = `${HELPERS}
  const s = tr.getState(); const f = tr.frame();
  const scene = document.querySelector('.voice-exploration');
  const r = scene?.getBoundingClientRect();
  const lanes = document.querySelector('.ve-lanes-frame, .pulse-frame')?.getBoundingClientRect();
  const voices = document.querySelector('.ve-voices')?.getBoundingClientRect();
  return {
    step: document.querySelector('.ve-steps .is-current .ve-step-title')?.textContent || null,
    count: [...document.querySelectorAll('.ve-count > span')].find(el => getComputedStyle(el).display !== 'none')?.textContent || null,
    instruction: document.querySelector('.ve-instruction')?.textContent || null,
    status: s.status, kind: s.kind, workId: s.workId, beat: Math.round(f.positionBeat * 100) / 100,
    loop: s.loopRange && [Math.round(s.loopRange.startBeat * 100) / 100, Math.round(s.loopRange.endBeat * 100) / 100, s.loopRange.repeat],
    audible: Object.fromEntries(Object.entries(s.voices).map(([k, v]) => [k, v.audible])),
    activeIds: f.activeNoteIds.length, lit: document.querySelectorAll('.vn.on').length,
    discovery: document.querySelector('.ve-discovery p')?.textContent || null,
    statuses: [...document.querySelectorAll('.ve-steps li')].map(li => li.dataset.state),
    mainPlayers: document.querySelectorAll('.work-player').length,
    sceneHeight: r ? Math.round(r.height) : null,
    lanesToVoicesBottom: lanes && voices ? Math.round(voices.bottom - lanes.top) : null,
    lanesToTransportBottom: lanes ? Math.round(document.querySelector('.ve-transport-row').getBoundingClientRect().bottom - lanes.top) : null,
    titleWidth: Math.round(document.querySelector('.ve-head h2')?.getBoundingClientRect().width || 0),
    entries: [...document.querySelectorAll('.lane-entry')].map(m => m.dataset.beat + (m.classList.contains('is-reached') ? '✓' : '')).join(' '),
    fragments: [...document.querySelectorAll('.ve-ab-button')].map(b => b.textContent.trim()).join(' | '),
    tapPad: document.querySelector('.tap-pad-text')?.textContent || null,
    tapCount: document.querySelector('.tap-pad-count')?.textContent || null,
    pulseDots: document.querySelectorAll('.rp').length, taps: document.querySelectorAll('.r-tap').length,
    relation: document.querySelector('.ve-relation')?.textContent || null,
    formBlocks: [...document.querySelectorAll('.form-block')].map(b => b.textContent + (b.classList.contains('is-current') ? '*' : '')).join(' | '),
    pulseState: document.querySelector('.ve-pulse-state')?.textContent || null,
    voiceStates: [...document.querySelectorAll('.ve-voice .ve-voice-state')].map(s => s.textContent).join(','),
    badge: Boolean(document.querySelector('.build-badge')),
    overflowX: document.documentElement.scrollWidth > innerWidth,
    smallTargets: [...document.querySelectorAll('.voice-exploration button, .voice-exploration summary, .work-entry button')].filter(el => { const b = el.getBoundingClientRect(); return b.width && b.height && (b.height < 44 || b.width < 44); }).map(el => el.textContent.trim().slice(0, 24)),
    templates: /\\$\\{|undefined|explore\\.(work|library|exploration)\\./.test(document.body.innerText)
  };`;

const results = [];
async function shot(name, scrollSelector = '.voice-exploration') {
  await evaluate(`document.querySelector(${JSON.stringify(scrollSelector)})?.scrollIntoView({block: 'start'}); window.scrollBy(0, -8); await new Promise(r => setTimeout(r, 250));`);
  const report = await evaluate(REPORT);
  const image = await send('Page.captureScreenshot', {format: 'png'});
  const file = `${work}-${name}-${width}.png`;
  writeFileSync(path.join(out, file), Buffer.from(image.data, 'base64'));
  results.push({name, file, ...report});
  console.log(name, JSON.stringify(report));
}
const KINDS = {
  UA01: ['once', 'once', 'combine', 'free'], UA02: ['once', 'once', 'combine', 'free'], UA03: ['once', 'compare', 'combine', 'free'],
  UA10: ['once', 'once', 'combine', 'free-once'], W06: ['once', 'once', 'combine', 'free'], W12: ['once', 'once', 'combine', 'free'],
  W03: ['once', 'once-context', 'combine', 'free-context'],
  UA04: ['once', 'once', 'combine', 'free'], UA06: ['once', 'once', 'combine', 'free'],
  UA07: ['once', 'once', 'combine', 'free'], UA12: ['once', 'once', 'combine', 'free'],
  W08: ['once', 'pulse', 'pulse', 'free'], UA05: ['once', 'pulse', 'pulse', 'free'],
  UA09: ['once', 'pulse', 'pulse', 'free'], W07: ['once', 'pulse', 'pulse', 'free'],
  W01: ['once', 'compare', 'compare', 'free'], UA08: ['once', 'compare', 'compare', 'free'], UA11: ['once', 'compare', 'compare', 'free'],
  W02: ['once', 'compare', 'compare', 'free'], W05: ['once', 'compare', 'compare', 'free'], W10: ['once', 'compare', 'compare', 'free'],
  W04: ['once', 'once', 'compare', 'free'], W09: ['once', 'once', 'combine', 'free-once'], W11: ['once', 'once', 'combine', 'free-once']
};
const waitEnded = `${HELPERS} for (let i = 0; i < 80 && tr.getState().status !== 'ended'; i++) await sleep(500); await sleep(700); return tr.getState().status;`;

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 2, mobile});
  await send('Page.navigate', {url: `${base}/#explore/work:${work}`});
  await wait(3500);
  await evaluate(`localStorage.removeItem('ear-training-explore-v1');`);
  await send('Page.reload');
  await wait(3500);
  await shot('00-work-page-e03', '.work-page');
  // Excerpt position before entering: it must come back on exit.
  await evaluate(`${HELPERS} await tr.seek(3.5); return true;`);
  await evaluate(`${HELPERS} btn('Спробувати почути').click(); await sleep(2500); return true;`);
  results.push({name: 'no-autoplay-on-enter', status: await evaluate(`${HELPERS} return tr.getState().status;`)});

  for (const [index, kind] of KINDS[work].entries()) {
    const n = index + 1;
    await shot(`0${n}a-step${n}-ready`);
    if (kind === 'once' || kind === 'once-context') {
      const length = await evaluate(`${HELPERS} const s = tr.getState(); return s.loopRange.end - s.loopRange.start;`);
      await evaluate(`${HELPERS} main().click(); await sleep(${Math.round(Math.min(length * 0.55, 15) * 1000)}); return true;`);
      await shot(`0${n}b-step${n}-playing`);
      results.push({name: `step${n}-ended`, status: await evaluate(waitEnded)});
      await shot(`0${n}c-step${n}-discovery`);
      if (kind === 'once-context') {
        // The optional context: only by its own button; it must not change the step's status.
        await evaluate(`${HELPERS} document.querySelector('.ve-context').click(); await sleep(3500); return true;`);
        await shot(`0${n}d-step${n}-context`);
        results.push({name: `step${n}-context`, status: await evaluate(waitEnded)});
      }
    } else if (kind === 'pulse') {
      // Play (count-in in a guided step), then real taps by pointerdown on the tap field.
      await evaluate(`${HELPERS} main().click(); await sleep(250); return true;`);
      await shot(`0${n}b-step${n}-count-in`);
      await evaluate(`${HELPERS} for (let i = 0; i < 40 && document.querySelector('.tap-pad-text')?.textContent.startsWith('Відлік'); i++) await sleep(100);
        const pad = document.querySelector('.tap-pad');
        for (let i = 0; i < 4; i++) { pad.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, button: 0})); await sleep(600); }
        return true;`);
      await shot(`0${n}c-step${n}-tapping`);
      results.push({name: `step${n}-ended`, status: await evaluate(waitEnded)});
      await shot(`0${n}d-step${n}-discovery`);
    } else if (kind === 'compare') {
      await evaluate(`${HELPERS} document.querySelectorAll('.ve-ab-button')[0].click(); await sleep(2500); return true;`);
      await shot(`0${n}b-step${n}-fragment-a`);
      results.push({name: `step${n}-a-ended`, status: await evaluate(waitEnded)});
      await evaluate(`${HELPERS} await sleep(1500); return true;`);
      results.push({name: `step${n}-b-not-autostarted`, status: await evaluate(`${HELPERS} return tr.getState().status;`), heard: await evaluate(`return [...document.querySelectorAll('.ve-ab-button')].map(b => b.classList.contains('is-heard'));`)});
      await evaluate(`${HELPERS} document.querySelectorAll('.ve-ab-button')[1].click(); await sleep(3000); return true;`);
      await shot(`0${n}c-step${n}-fragment-b`);
      results.push({name: `step${n}-b-ended`, status: await evaluate(waitEnded)});
      await shot(`0${n}d-step${n}-discovery`);
    } else if (kind === 'combine') {
      await evaluate(`${HELPERS} main().click(); await sleep(2600); return true;`);
      const before = await evaluate(`${HELPERS} return tr.frame().positionBeat;`);
      await evaluate(`${HELPERS} main().click(); return true;`);
      const after = await evaluate(`${HELPERS} return tr.frame().positionBeat;`);
      results.push({name: 'combine-position', before, after, jump: Math.round((after - before) * 1000) / 1000});
      await evaluate(`${HELPERS} await sleep(900); return true;`);
      await shot(`0${n}b-step${n}-combined`);
      await evaluate(`${HELPERS} await sleep(2200); return true;`);
      await shot(`0${n}c-step${n}-discovery`);
      await evaluate(`${HELPERS} for (let i = 0; i < 60 && tr.getState().status === 'playing'; i++) await sleep(500); return true;`);
      results.push({name: `step${n}-loop-ended`, status: await evaluate(`${HELPERS} return tr.getState().status;`)});
    } else if (kind.startsWith('free')) {
      if (kind === 'free-once') {
        // UA10: the ending plays once; its observation appears after a real pass, no forced loop.
        await evaluate(`${HELPERS} main().click(); return true;`);
        results.push({name: `step${n}-ended`, status: await evaluate(waitEnded), repeat: await evaluate(`${HELPERS} return tr.getState().loopRange?.repeat;`)});
        await shot(`0${n}a2-step${n}-discovery`);
      }
      if (kind === 'free-context') {
        await evaluate(`${HELPERS} document.querySelector('.ve-context').click(); await sleep(3000); return true;`);
        await shot(`0${n}a3-step${n}-context`);
        await evaluate(`${HELPERS} main().click(); await sleep(400); return true;`);
      }
      if (await evaluate(`return Boolean(document.querySelector('button.form-block'));`)) {
        // Template D: picking a block of the local form must not start sound.
        await evaluate(`${HELPERS} const blocks = document.querySelectorAll('button.form-block'); blocks[blocks.length - 1].click(); await sleep(700); return true;`);
        results.push({name: `step${n}-block-picked`, status: await evaluate(`${HELPERS} return tr.getState().status;`), loop: await evaluate(`${HELPERS} const l = tr.getState().loopRange; return [l.startBeat, l.endBeat];`)});
        await shot(`0${n}a4-step${n}-block-picked`);
      }
      await evaluate(`${HELPERS} main().click(); await sleep(2200); const solos = [...document.querySelectorAll('.ve-voice-solo')]; solos[solos.length - 1]?.click(); await sleep(1600); return true;`);
      await shot(`0${n}b-step${n}-free-solo-bass`);
      await evaluate(`${HELPERS} const toggles = [...document.querySelectorAll('.ve-voice-toggle')]; toggles[toggles.length - 1]?.click(); await sleep(400); return true;`);
      results.push({name: 'last-voice-notice', notice: await evaluate(`return document.querySelector('.ve-notice')?.textContent || null;`)});
      await evaluate(`${HELPERS} document.querySelector('.ve-all')?.click(); [...document.querySelectorAll('.ve-voice-toggle')][1]?.click(); document.querySelector('.ve-transport .speed-more summary').click(); await sleep(300); return true;`);
      await shot(`0${n}c-step${n}-free-menu`);
      await evaluate(`${HELPERS} document.querySelector('.ve-info summary').click(); await sleep(300); return true;`);
      await shot(`0${n}d-step${n}-info`, '.ve-lanes, .pulse-picture');
      await evaluate(`${HELPERS} document.querySelector('.ve-info summary').click(); [...document.querySelectorAll('.ve-transport .speed-menu button')][0].click(); await sleep(1500); btn('Завершити дослідження').click(); await sleep(600); return true;`);
      await shot('05-completed');
      break;
    }
    await evaluate(`${HELPERS} btn('Далі').click(); await sleep(900); return true;`);
  }

  await evaluate(`${HELPERS} document.querySelector('.ve-exit').click(); await sleep(1500); return true;`);
  const restored = await evaluate(`${HELPERS} const s = tr.getState(); return {status: s.status, kind: s.kind, position: Math.round(s.positionSeconds * 100) / 100, players: document.querySelectorAll('.work-player').length, saved: JSON.parse(localStorage.getItem('ear-training-explore-v1')).explorations};`);
  results.push({name: 'exit-restored', ...restored});
  console.log('exit', JSON.stringify(restored));
  await evaluate(`${HELPERS} btn('Спробувати почути').click(); await sleep(2000); return true;`);
  results.push({name: 're-entry', status: await evaluate(`${HELPERS} return tr.getState().status;`), count: await evaluate(`return document.querySelector('.ve-count')?.textContent;`)});
  await evaluate(`${HELPERS} main()?.click(); await sleep(1500); location.hash = '#explore/music'; await sleep(1200); return true;`);
  results.push({name: 'route-cleanup', scenes: await evaluate(`return document.querySelectorAll('.voice-exploration').length;`), status: await evaluate(`${HELPERS} return tr?.getState().status ?? null;`)});
} catch (failure) {
  results.push({name: 'FAILED', error: String(failure?.stack || failure)});
  console.error(failure);
} finally {
  results.push({name: 'console', logs});
  writeFileSync(path.join(out, `pass-${work}-${width}.json`), JSON.stringify(results, null, 1));
  socket.close();
  chrome.kill();
}
