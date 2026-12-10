#!/usr/bin/env node
/**
 * V6.1 browser QA screenshots through headless Chrome (DevTools protocol, no dependency).
 *
 *   node tools/music-v6/screens.mjs <baseURL> <outDir>
 *
 * Needs a running dev server (channel 'preview'). Each shot: viewport, route, optional
 * script run in the page (for example start playback and wait), then a PNG at 2× density.
 * Writes <outDir>/screens.json with what every page reported. Not a listening verdict.
 */
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const [base = 'http://127.0.0.1:5230', out = 'verification/v6_1/screens'] = process.argv.slice(2);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
mkdirSync(out, {recursive: true});

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function launch() {
  const profile = mkdtempSync(path.join(tmpdir(), 'v61-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`,
    '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--hide-scrollbars', 'about:blank'], {stdio: 'ignore'});
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
      const page = list.find(t => t.type === 'page');
      if (page) return {chrome, url: page.webSocketDebuggerUrl};
    } catch { /* not up yet */ }
    await wait(200);
  }
  throw Error('Chrome did not start');
}

function connect(url) {
  const socket = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const {resolve, reject} = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(Error(message.error.message)); else resolve(message.result);
    }
  };
  const ready = new Promise(resolve => { socket.onopen = resolve; });
  const send = (method, params = {}) => ready.then(() => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, {resolve, reject});
    socket.send(JSON.stringify({id: n, method, params}));
  }));
  return {send, close: () => socket.close()};
}

const SHOTS = [
  {name: 'library-desktop-1440', width: 1440, height: 900, route: '#explore/music'},
  {name: 'library-tablet-768', width: 768, height: 1024, route: '#explore/music'},
  {name: 'library-mobile-375', width: 375, height: 812, route: '#explore/music', mobile: true},
  {name: 'library-mobile-320', width: 320, height: 568, route: '#explore/music', mobile: true},
  {name: 'library-empty-search-375', width: 375, height: 812, route: '#explore/music', mobile: true,
    script: `const i=document.querySelector('.explore-search input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'zzz');i.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,300));document.querySelector('.music-empty').scrollIntoView({block:'center'});`},
  {name: 'player-dudaryk-desktop-1440', width: 1440, height: 900, route: '#explore/work:UA02'},
  {name: 'player-dudaryk-playing-1440', width: 1440, height: 900, route: '#explore/work:UA02',
    script: `await __musicTransport.play();await new Promise(r=>setTimeout(r,7000));document.querySelector('.work-player').scrollIntoView({block:'start'});window.scrollBy(0,-12);await new Promise(r=>setTimeout(r,200));`},
  {name: 'voices-dudaryk-solo-1440', width: 1440, height: 900, route: '#explore/work:UA02',
    script: `document.querySelector('.work-voices').open=true;__musicTransport.setSolo('3',true);__musicTransport.setSolo('4',true);await __musicTransport.seek(9);await __musicTransport.play();await new Promise(r=>setTimeout(r,2500));document.querySelector('.work-player').scrollIntoView({block:'start'});window.scrollBy(0,-12);await new Promise(r=>setTimeout(r,200));`},
  {name: 'player-dudaryk-mobile-375', width: 375, height: 812, route: '#explore/work:UA02', mobile: true,
    script: `await __musicTransport.play();await new Promise(r=>setTimeout(r,4000));document.querySelector('.work-player').scrollIntoView({block:'start'});await new Promise(r=>setTimeout(r,200));`},
  {name: 'voices-dudaryk-mobile-375', width: 375, height: 812, route: '#explore/work:UA02', mobile: true,
    script: `document.querySelector('.work-voices').open=true;__musicTransport.setMuted('2',true);await __musicTransport.play();await new Promise(r=>setTimeout(r,2500));document.querySelector('.work-voices').scrollIntoView({block:'start'});await new Promise(r=>setTimeout(r,200));`},
  {name: 'player-shchedryk-playing-1440', width: 1440, height: 900, route: '#explore/work:UA01',
    script: `await __musicTransport.seek(20);await __musicTransport.play();await new Promise(r=>setTimeout(r,3000));`},
  {name: 'player-vyshnevyi-sad-r8-768', width: 768, height: 1024, route: '#explore/work:UA10',
    script: `await __musicTransport.play();await new Promise(r=>setTimeout(r,5000));`},
  {name: 'player-zaichyk-same-pitch-1440', width: 1440, height: 900, route: '#explore/work:UA03',
    script: `await __musicTransport.seekBeat(26.8);await __musicTransport.play();await new Promise(r=>setTimeout(r,400));document.querySelector('.work-player').scrollIntoView({block:'start'});`},
  {name: 'detail-dudaryk-window-1440', width: 1440, height: 900, route: '#explore/work:UA02',
    script: `document.querySelector('.work-detail button').click();await new Promise(r=>setTimeout(r,3000));document.querySelector('.work-player').scrollIntoView({block:'start'});window.scrollBy(0,-12);`},
  {name: 'player-world-small-cover-320', width: 320, height: 568, route: '#explore/work:W07', mobile: true},
  {name: 'sources-1440', width: 1440, height: 900, route: '#explore/sources'}
];

const REPORT = `(() => {
  const tr = globalThis.__musicTransport;
  const s = tr?.getState?.();
  const f = tr?.frame?.();
  return {
    url: location.hash,
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    cards: document.querySelectorAll('.work-card').length,
    status: s?.status ?? null,
    workId: s?.workId ?? null,
    kind: s?.kind ?? null,
    position: f ? Math.round(f.positionSeconds * 100) / 100 : null,
    beat: f ? Math.round(f.positionBeat * 100) / 100 : null,
    measure: f?.currentMeasure ?? null,
    active: f?.activeNoteIds?.length ?? 0,
    lit: document.querySelectorAll('.cn.on').length,
    visibleTemplates: /\\$\\{|undefined|explore\\.(work|library|sources)\\./.test(document.body.innerText),
    smallTargets: [...document.querySelectorAll('main button, main input, main summary, main a')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && (r.height < 44 && !el.matches('a, input[type=range]'));
    }).map(el => (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30))
  };
})()`;

const {chrome, url} = await launch();
const cdp = connect(url);
const results = [];
try {
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  for (const shot of SHOTS) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {width: shot.width, height: shot.height, deviceScaleFactor: 2, mobile: Boolean(shot.mobile)});
    await cdp.send('Page.navigate', {url: 'about:blank'});
    await wait(200);
    await cdp.send('Page.navigate', {url: `${base}/${shot.route}`});
    await wait(3500);
    if (shot.script) {
      await cdp.send('Runtime.evaluate', {expression: `(async()=>{${shot.script}})()`, awaitPromise: true});
    }
    const report = (await cdp.send('Runtime.evaluate', {expression: REPORT, returnByValue: true})).result.value;
    const image = await cdp.send('Page.captureScreenshot', {format: 'png'});
    writeFileSync(path.join(out, `${shot.name}.png`), Buffer.from(image.data, 'base64'));
    await cdp.send('Runtime.evaluate', {expression: 'globalThis.__musicTransport?.pause?.()'});
    results.push({name: shot.name, width: shot.width, height: shot.height, ...report});
    console.log(shot.name, JSON.stringify(report));
  }
} finally {
  writeFileSync(path.join(out, 'screens.json'), JSON.stringify(results, null, 1));
  cdp.close();
  chrome.kill();
}
