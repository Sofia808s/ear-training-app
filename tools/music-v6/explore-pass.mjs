#!/usr/bin/env node
/**
 * Package 02.A browser pass: the four steps of «Рух і звукова опора» (UA02) in headless Chrome
 * at one viewport, with a screenshot of every step and what the page reported.
 *
 *   node tools/music-v6/explore-pass.mjs <baseURL> <outDir> <width> <height> [mobile]
 *
 * Needs a dev server (channel 'preview'). Sound runs for real in Chrome; no listening verdict.
 */
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const [base = 'http://127.0.0.1:5230', out = 'verification/v6_2a/screens', w = '1440', h = '900', mobileFlag = ''] = process.argv.slice(2);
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
  const tr = globalThis.__musicTransport;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
`;
const REPORT = `${HELPERS}
  const s = tr.getState(); const f = tr.frame();
  const scene = document.querySelector('.voice-exploration');
  const r = scene?.getBoundingClientRect();
  const lanes = document.querySelector('.ve-lanes-frame')?.getBoundingClientRect();
  const voices = document.querySelector('.ve-voices')?.getBoundingClientRect();
  return {
    step: document.querySelector('.ve-steps .is-current .ve-step-title')?.textContent || null,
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
    overflowX: document.documentElement.scrollWidth > innerWidth,
    smallTargets: [...document.querySelectorAll('.voice-exploration button, .voice-exploration summary, .work-entry button')].filter(el => { const b = el.getBoundingClientRect(); return b.width && b.height && (b.height < 44 || b.width < 44); }).map(el => el.textContent.trim().slice(0, 24)),
    templates: /\\$\\{|undefined|explore\\.(work|library|exploration)\\./.test(document.body.innerText)
  };`;

const results = [];
async function shot(name, scrollSelector = '.voice-exploration') {
  await evaluate(`document.querySelector(${JSON.stringify(scrollSelector)})?.scrollIntoView({block: 'start'}); window.scrollBy(0, -8); await new Promise(r => setTimeout(r, 250));`);
  const report = await evaluate(REPORT);
  const image = await send('Page.captureScreenshot', {format: 'png'});
  const file = `${name}-${width}.png`;
  writeFileSync(path.join(out, file), Buffer.from(image.data, 'base64'));
  results.push({name, file, ...report});
  console.log(name, JSON.stringify(report));
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 2, mobile});
  await send('Page.navigate', {url: `${base}/#explore/work:UA02`});
  await wait(3500);
  await evaluate(`localStorage.removeItem('ear-training-explore-v1');`);
  await send('Page.reload');
  await wait(3500);
  await evaluate(`${HELPERS} document.querySelector('.work-e03-grid').scrollIntoView(); return true;`);
  await shot('00-work-page-e03', '.work-page');
  await evaluate(`${HELPERS} document.querySelector('.work-entry').scrollIntoView({block: 'center'}); await sleep(200); return true;`);
  await shot('01-entry', '.work-entry');
  // Excerpt plays a little, then the exploration is entered: its position must come back on exit.
  await evaluate(`${HELPERS} await tr.seek(7.5); return true;`);
  await evaluate(`${HELPERS} btn('Спробувати почути').click(); await sleep(2500); return true;`);
  await shot('02-step1-ready');
  await evaluate(`${HELPERS} btn('Почути опору').click(); await sleep(5200); return true;`);
  await shot('03-step1-playing');
  await evaluate(`${HELPERS} for (let i = 0; i < 40 && tr.getState().status !== 'ended'; i++) await sleep(500); await sleep(600); return true;`);
  await shot('04-step1-discovery');
  await evaluate(`${HELPERS} btn('Далі').click(); await sleep(800); btn('Почути рух').click(); await sleep(4200); return true;`);
  await shot('05-step2-playing');
  await evaluate(`${HELPERS} for (let i = 0; i < 40 && tr.getState().status !== 'ended'; i++) await sleep(500); await sleep(600); btn('Далі').click(); await sleep(800); return true;`);
  await shot('06-step3-ready');
  await evaluate(`${HELPERS} btn('Почути:').click(); await sleep(3000); return true;`);
  const before = await evaluate(`${HELPERS} return {beat: tr.frame().positionBeat, version: null};`);
  await evaluate(`${HELPERS} btn('Поєднати голоси').click(); return true;`);
  const after = await evaluate(`${HELPERS} return {beat: tr.frame().positionBeat};`);
  results.push({name: 'combine-position', before: before.beat, after: after.beat, jump: Math.round((after.beat - before.beat) * 1000) / 1000});
  await evaluate(`${HELPERS} await sleep(900); return true;`);
  await shot('07-step3-combined');
  await evaluate(`${HELPERS} await sleep(2200); return true;`);
  await shot('08-step3-discovery');
  await evaluate(`${HELPERS} for (let i = 0; i < 40 && tr.getState().status === 'playing'; i++) await sleep(500); return true;`);
  results.push({name: 'step3-loop-ended', status: await evaluate(`${HELPERS} return tr.getState().status;`)});
  await evaluate(`${HELPERS} btn('Далі').click(); await sleep(800); btn('Слухати').click(); await sleep(2500); btn('Лише', ) ; [...document.querySelectorAll('.ve-voice-solo')][3].click(); await sleep(1800); return true;`);
  await shot('09-step4-free-solo-bass');
  await evaluate(`${HELPERS} [...document.querySelectorAll('.ve-voice-toggle')][3].click(); await sleep(400); return true;`);
  results.push({name: 'last-voice-notice', notice: await evaluate(`return document.querySelector('.ve-notice')?.textContent || null;`)});
  await evaluate(`${HELPERS} btn('Усі голоси').click(); [...document.querySelectorAll('.ve-voice-toggle')][1].click(); document.querySelector('.speed-more summary').click(); await sleep(300); return true;`);
  await shot('10-step4-free-menu');
  await evaluate(`${HELPERS} [...document.querySelectorAll('.speed-menu button')][0].click(); await sleep(1500); btn('Завершити дослідження').click(); await sleep(600); return true;`);
  await shot('11-completed');
  await evaluate(`${HELPERS} btn('Повернутися до твору').click(); await sleep(1500); return true;`);
  const restored = await evaluate(`${HELPERS} const s = tr.getState(); return {status: s.status, kind: s.kind, position: Math.round(s.positionSeconds * 100) / 100, players: document.querySelectorAll('.work-player').length, saved: JSON.parse(localStorage.getItem('ear-training-explore-v1')).explorations};`);
  results.push({name: 'exit-restored', ...restored});
  console.log('exit', JSON.stringify(restored));
  // Re-entry resumes without sound.
  await evaluate(`${HELPERS} btn('Спробувати почути').click(); await sleep(2000); return true;`);
  results.push({name: 're-entry', status: await evaluate(`${HELPERS} return tr.getState().status;`), step: await evaluate(`return document.querySelector('.ve-steps .is-current .ve-step-title')?.textContent;`)});
  // Route change while the exploration plays: sound must stop.
  await evaluate(`${HELPERS} btn('Слухати')?.click(); await sleep(1500); location.hash = '#explore/music'; await sleep(1200); return true;`);
  results.push({name: 'route-cleanup', audioVersionIdle: await evaluate(`return document.querySelectorAll('.voice-exploration').length;`)});
} catch (failure) {
  results.push({name: 'FAILED', error: String(failure?.stack || failure)});
  console.error(failure);
} finally {
  results.push({name: 'console', logs});
  writeFileSync(path.join(out, `pass-${width}.json`), JSON.stringify(results, null, 1));
  socket.close();
  chrome.kill();
}
