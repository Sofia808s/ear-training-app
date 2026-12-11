#!/usr/bin/env node
/**
 * FINAL.7 browser pass: the main screens at 375 and 1440 px in headless Chrome
 * (DevTools protocol, no dependency). Real clicks through the page, real audio scheduling.
 *
 *   node tools/final/main-pass.mjs <baseURL> <outDir>
 *
 * Each scene: viewport, route, a script that acts in the page and returns what it saw,
 * then a PNG (deviceScaleFactor 2 for the screens the owner looks at). Writes pass.json:
 * per scene the page report, horizontal overflow, controls under 44 px, console errors.
 * Not a listening or art verdict.
 */
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const [base = 'http://127.0.0.1:5230', out = 'verification/final/screens'] = process.argv.slice(2);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
mkdirSync(out, {recursive: true});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const profile = mkdtempSync(path.join(tmpdir(), 'final-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--hide-scrollbars', 'about:blank'], {stdio: 'ignore'});
let target = null;
for (let i = 0; i < 60 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* starting */ }
  if (!target) await wait(200);
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
let errors = [];
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', {accept: true});
  if (message.method === 'Runtime.exceptionThrown') errors.push(`exception: ${message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text}`);
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(`error: ${message.params.args.map(a => a.value ?? a.description).join(' ')}`);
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
await send('Runtime.enable');
await send('Page.enable');

const HELPERS = `
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const btn = text => [...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(text) && b.offsetParent && !b.disabled);
  const click = async (text, ms = 250) => { const b = btn(text); if (!b) throw Error('no button: ' + text); b.click(); await sleep(ms); };
  const skipGuide = async () => { const b = btn('Пропустити'); if (b) { b.click(); await sleep(150); } };
`;
const CHECK = `
  const small = [...document.querySelectorAll('main button, main input, main select, main a')].filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden')
    .map(e => { const box = ['checkbox', 'radio'].includes(e.type) && e.closest('label') ? e.closest('label') : e; const r = box.getBoundingClientRect(); return (r.height < 43.5 || r.width < 43.5) && !e.closest('.piano-scroll, .motif-staff') ? (e.textContent || e.type || e.tagName).trim().slice(0, 24) + ' ' + Math.round(r.width) + '×' + Math.round(r.height) : null; })
    .filter(Boolean);
  const text = document.querySelector('main')?.innerText || '';
  return {overflowX: document.documentElement.scrollWidth > innerWidth + 1, small, placeholders: /\\$\\{|undefined|\\{[a-z]+\\}|explore\\.|workshops\\.|trainer\\.|festival\\.|settings\\.|NaN/.test(text)};
`;

// Scenes: [name, width, height, hash, script returning a report]. Data made in one scene is
// used by later ones (works saved in a workshop appear in the profile).
const SCENES = [
  ['first-run', '#', `await sleep(400); return document.querySelector('main, .onboarding')?.innerText.slice(0, 80);`],
  ['onboarding-skip', '#', `const b = [...document.querySelectorAll('button')].find(b => /Почати/.test(b.textContent)); b?.click(); await sleep(300);
    const skip = [...document.querySelectorAll('button')].find(b => /Пропустити|Почну з початку|Почати з першого/.test(b.textContent)); return skip ? skip.textContent : 'no skip';`],
  ['course-map', '#home', null],
  ['course-1', '#course/1', null],
  ['theory-story', '#lesson/thirds', `await sleep(800); const c = [...document.querySelectorAll('button')].find(b => /Продовжити|Почати урок/.test(b.textContent)); c?.click(); await sleep(1500); return document.querySelector('[data-time]')?.textContent;`],
  ['explore', '#explore', null],
  ['music', '#explore/music', null],
  ['work', '#explore/work:UA02', null],
  ['games', '#explore/games', null],
  ['trainer', '#explore/trainer', null],
  ['experiments', '#explore/experiments', null],
  ['profile', '#profile', null],
  ['profile-collection', '#profile/collection', null],
  ['settings', '#settings', null],
  ['festival-preview', '?festival-preview=christmas&festival-day=2026-12-28#festival', null]
];
const SIZES = [[375, 812, 'mobile'], [1440, 900, 'desktop']];
const DENSE = ['lab-rhythm', 'lab-melody', 'lab-chord'];

const report = [];
for (const [width, height, kind] of SIZES) {
  for (const [name, hash, script] of SCENES) {
    if (width === 320 && !DENSE.includes(name)) continue;
    errors = [];
    await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: kind === 'mobile'});
    await send('Page.navigate', {url: `${base}/${hash}`});
    await wait(1600);
    let result = null, failure = null;
    try { result = script ? await evaluate(HELPERS + script) : null; } catch (error) { failure = error.message; }
    await wait(300);
    const check = await evaluate(CHECK);
    await evaluate(`window.scrollTo(0, 0)`);
    const shot = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
    const file = `${name}-${width}.png`;
    writeFileSync(path.join(out, file), Buffer.from(shot.data, 'base64'));
    report.push({name, width, hash, result, failure, ...check, errors: [...errors], file});
    console.log(`${name} @${width}: ${failure ? 'FAIL ' + failure : 'ok'} overflow=${check.overflowX} small=${check.small.length} errors=${errors.length}`);
  }
}
writeFileSync(path.join(out, 'pass.json'), JSON.stringify(report, null, 2));
socket.close();
chrome.kill();
