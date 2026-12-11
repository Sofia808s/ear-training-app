#!/usr/bin/env node
/**
 * PACKAGE 06 browser pass: games, trainer, workshops and profile works in headless Chrome
 * (DevTools protocol, no dependency). Real clicks through the page, real audio scheduling.
 *
 *   node tools/p06/explore-pass.mjs <baseURL> <outDir>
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

const [base = 'http://127.0.0.1:5230', out = 'verification/p06/screens'] = process.argv.slice(2);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
mkdirSync(out, {recursive: true});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const profile = mkdtempSync(path.join(tmpdir(), 'p06-chrome-'));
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
  return {overflowX: document.documentElement.scrollWidth > innerWidth + 1, small, placeholders: /\\$\\{|undefined|\\{[a-z]+\\}|explore\\.|workshops\\.|trainer\\./.test(text)};
`;

// Scenes: [name, width, height, hash, script returning a report]. Data made in one scene is
// used by later ones (works saved in a workshop appear in the profile).
const SCENES = [
  ['explore-hub', '#explore', ''],
  ['games', '#explore/games', ''],
  ['game-detective', '#explore/game:detective', `
    await click(btn('Нова гра') ? 'Нова гра' : 'Почати', 400);
    const ab = [...document.querySelectorAll('.detective-ab button')];
    ab[0]?.click(); await sleep(2600); ab[1]?.click(); await sleep(2600);
    const pos = [...document.querySelectorAll('main button')].find(x => /^Звук 2\b/.test(x.textContent.trim()) && !x.disabled); pos?.click(); await sleep(400);
    const text = document.querySelector('main').innerText;
    return {explanation: (text.match(/Змінився.*/) || [null])[0]};`],
  ['trainer', '#explore/trainer', ''],
  ['practice-settings', '#practice', ''],
  ['experiments', '#explore/experiments', ''],
  ['lab-piano-guide', '#explore/lab:piano', `return {guide: document.querySelector('.workshop-guide p')?.textContent, guided: !!document.querySelector('.is-guided')};`],
  ['lab-rhythm', '#explore/lab:rhythm', `
    await skipGuide();
    const cells = [...document.querySelectorAll('.rhythm-cell')]; cells[1].click(); await sleep(80); cells[7].click(); await sleep(80);
    await click('▶ Послухати', 100);
    let now = 0; for (let i = 0; i < 20 && !now; i++) { await sleep(100); now = document.querySelectorAll('.rhythm-cell.is-now').length; }
    await click('◼ Зупинити', 100);
    await click('Зберегти', 200);
    return {on: cells.map(c => c.getAttribute('aria-pressed') === 'true' ? 1 : 0).join(''), playheadSeen: now, saved: document.querySelector('.workshop-save .explore-message')?.textContent};`],
  ['lab-melody', '#explore/lab:melody', `
    await skipGuide();
    const key = n => [...document.querySelectorAll('.explore-keys button')].find(b => b.textContent === n);
    for (const n of ['Соль4', 'Ля4', 'Соль4', 'Мі4', 'Фа4', 'Ре4', 'До4']) { key(n).click(); await sleep(90); }
    document.querySelectorAll('.melody-slots button')[1].click(); await sleep(100);
    await click('Половинна', 120);
    await click('Від кінця', 200);
    const preview = document.querySelector('.transform-preview .motif-staff')?.getAttribute('aria-label');
    await click('Зберегти', 200);
    return {slots: [...document.querySelectorAll('.melody-slots .is-filled strong')].map(s => s.textContent).join(' '), preview, ties: document.querySelectorAll('.staff-tie').length};`],
  ['lab-chord', '#explore/lab:chord', `
    await skipGuide();
    for (const m of [64, 67, 72]) { document.querySelector('.studio-piano [data-note="' + m + '"]').click(); await sleep(100); }
    const first = document.querySelector('.chord-name').innerText;
    await click('▶ Розкласти', 700);
    await click('Зберегти', 200);
    return {name: first};`],
  ['profile-works', '#profile/works', `
    return {works: [...document.querySelectorAll('.works-list .profile-works strong')].map(s => s.textContent), sections: [...document.querySelectorAll('.profile-collection h2')].map(h => h.textContent)};`]
];
const SIZES = [[375, 812, 'mobile'], [1440, 900, 'desktop']];
const DENSE = ['lab-rhythm', 'lab-melody', 'lab-chord'];

const report = [];
for (const [width, height, kind] of [...SIZES, [320, 640, 'mobile']]) {
  for (const [name, hash, script] of SCENES) {
    if (width === 320 && !DENSE.includes(name)) continue;
    errors = [];
    await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 2, mobile: kind === 'mobile'});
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
