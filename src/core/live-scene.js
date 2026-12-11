/**
 * Live lesson scenes: pure functions of the audio clock.
 *
 * Every function takes the same sounding events the audio engine plays
 * ({at, duration, notes:[midi]}) and the current audio time, and returns an SVG string.
 * Nothing here owns a timer: whoever owns the clock calls these on every frame, so
 * pause, seek and replay stay in step with the sound.
 *
 * Scenes: keys (piano that presses with the sound), wave (a light line that rises and
 * falls with pitch), pendulum (a swinging metronome and beat pulses), staff (the
 * sounding note lit on a treble staff).
 */
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const NAMES = ['До', 'Ре', 'Мі', 'Фа', 'Соль', 'Ля', 'Сі'];
const isWhite = midi => WHITE.includes(((midi % 12) + 12) % 12);
const pitchesOf = e => (Array.isArray(e.notes) ? e.notes : Number.isFinite(e.midi) ? [e.midi] : []);
const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Notes sounding at `time` (empty when time is unknown, e.g. before the clock starts). */
export function soundingNow(events, time) {
  if (!Number.isFinite(time) || time < 0) return [];
  return events.filter(e => time >= e.at && time < e.at + e.duration).flatMap(pitchesOf);
}

/** Events already started at `time`; with an unknown time every event counts as started. */
const startedBy = (events, time) => (Number.isFinite(time) && time >= 0 ? events.filter(e => time >= e.at) : events);

function range(events, minSpan = 12) {
  const all = events.flatMap(pitchesOf);
  let low = all.length ? Math.min(...all) : 60;
  let high = all.length ? Math.max(...all) : 72;
  while (!isWhite(low)) low--;
  while (!isWhite(high)) high++;
  low = Math.max(36, low - 1); while (!isWhite(low)) low--;
  high = Math.min(96, high + 1); while (!isWhite(high)) high++;
  while (high - low < minSpan) { high += 2; while (!isWhite(high)) high++; }
  return [low, high];
}

/** Piano keys that press and glow exactly while their note sounds; a bracket joins the last two notes. */
export function liveKeys({events, time, label = null, id = 'lk'}) {
  const [low, high] = range(events);
  const whites = []; for (let m = low; m <= high; m++) if (isWhite(m)) whites.push(m);
  const kw = Math.min(64, 760 / whites.length), W = whites.length * kw, H = 230, top = 70;
  const on = new Set(soundingNow(events, time));
  const x = m => { const i = whites.indexOf(m); if (i >= 0) return i * kw + kw / 2; const l = whites.indexOf(m - 1); return (l + 1) * kw; };
  let svg = `<svg class="live-scene live-keys" viewBox="-20 0 ${W + 40} ${H + top + 10}" role="img" aria-label="Клавіші піаніно: звучна нота підсвічується">`;
  svg += `<defs><linearGradient id="${id}-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf9"/><stop offset="1" stop-color="#ece3f7"/></linearGradient><linearGradient id="${id}-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d9ff"/><stop offset="1" stop-color="#b08af7"/></linearGradient><linearGradient id="${id}-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2850"/><stop offset="1" stop-color="#1c1030"/></linearGradient></defs>`;
  svg += `<rect x="-14" y="${top - 12}" width="${W + 28}" height="${H + 18}" rx="14" fill="#4a2f6e"/>`;
  whites.forEach((m, i) => {
    const down = on.has(m);
    svg += `<g class="live-key${down ? ' is-down' : ''}" data-midi="${m}"><rect x="${i * kw + 1.5}" y="${top + (down ? 4 : 0)}" width="${kw - 3}" height="${H - (down ? 4 : 0)}" rx="6" fill="url(#${id}-${down ? 'p' : 'w'})" stroke="#c9b6e6"/>`;
    if (m % 12 === 0 || down) svg += `<text x="${i * kw + kw / 2}" y="${top + H - 14}" text-anchor="middle" class="live-key-name">${NAMES[WHITE.indexOf(((m % 12) + 12) % 12)]}${Math.floor(m / 12) - 1}</text>`;
    svg += '</g>';
  });
  for (let m = low; m < high; m++) {
    if (isWhite(m) || isWhite(m + 1) === false) continue;
    const down = on.has(m), cx = x(m), bw = kw * 0.58;
    svg += `<rect class="live-key black${down ? ' is-down' : ''}" data-midi="${m}" x="${cx - bw / 2}" y="${top + (down ? 3 : 0)}" width="${bw}" height="${H * 0.6}" rx="4" fill="url(#${id}-${down ? 'p' : 'b'})"/>`;
  }
  if (down(on)) svg += glowOf(on, x, top);
  const seen = startedBy(events, time).flatMap(pitchesOf);
  if (seen.length >= 2) {
    const a = seen.at(-2), b = seen.at(-1), xa = x(a), xb = x(b), y = top - 24;
    const text = label ? label(a, b) : '';
    svg += `<g class="live-bracket"><path d="M${xa},${y + 14} V${y} H${xb} V${y + 14}" fill="none" stroke="#e5b85c" stroke-width="3" stroke-linecap="round"/>`;
    if (text) svg += `<text x="${(xa + xb) / 2}" y="${y - 8}" text-anchor="middle" class="live-label">${text}</text>`;
    svg += '</g>';
  }
  return svg + '</svg>';
}
const down = on => on.size > 0;
const glowOf = (on, x, top) => [...on].map(m => `<ellipse class="live-glow" cx="${x(m)}" cy="${top - 4}" rx="22" ry="9" fill="#e5b85c" opacity=".55"/>`).join('');

/** A light line that climbs and falls with pitch, drawn up to the audio time. */
export function liveWave({events, time}) {
  const W = 800, H = 380, pad = 60;
  const list = events.filter(e => pitchesOf(e).length).sort((a, b) => a.at - b.at);
  const all = list.flatMap(pitchesOf);
  const lo = Math.min(...(all.length ? all : [60])) - 2, hi = Math.max(...(all.length ? all : [72])) + 2;
  const t0 = list.length ? list[0].at : 0, t1 = list.length ? list.at(-1).at + list.at(-1).duration : 1;
  const px = t => pad + (W - pad * 2) * ((t - t0) / Math.max(0.001, t1 - t0));
  const py = m => H - pad - (H - pad * 2) * ((m - lo) / Math.max(1, hi - lo));
  const now = Number.isFinite(time) && time >= 0 ? time : Infinity;
  const pts = list.filter(e => now >= e.at).map(e => ({x: px(e.at + Math.min(e.duration, 0.3) / 2), y: py(pitchesOf(e)[0]), e}));
  let d = ''; pts.forEach((p, i) => { if (!i) d = `M${p.x},${p.y}`; else { const q = pts[i - 1], mx = (q.x + p.x) / 2; d += ` C${mx},${q.y} ${mx},${p.y} ${p.x},${p.y}`; } });
  let svg = `<svg class="live-scene live-wave" viewBox="0 0 ${W} ${H}" role="img" aria-label="Світлова лінія піднімається й опускається разом із висотою звуку">`;
  for (let i = 0; i < 5; i++) svg += `<line x1="${pad / 2}" x2="${W - pad / 2}" y1="${pad + i * (H - pad * 2) / 4}" y2="${pad + i * (H - pad * 2) / 4}" class="live-grid"/>`;
  if (d) svg += `<path d="${d}" class="live-trail-glow"/><path d="${d}" class="live-trail"/>`;
  const sounding = list.filter(e => now >= e.at && now < e.at + e.duration);
  pts.forEach(p => {
    const active = sounding.includes(p.e), age = now - p.e.at;
    svg += `<circle class="live-dot${active ? ' is-sounding' : ''}" cx="${p.x}" cy="${p.y}" r="${active ? 13 + 5 * Math.sin(Math.min(1, age / p.e.duration) * Math.PI) : 8}"/>`;
    if (active) svg += `<circle class="live-ring" cx="${p.x}" cy="${p.y}" r="${18 + 30 * ease(age / p.e.duration)}" opacity="${(1 - ease(age / p.e.duration)).toFixed(2)}"/>`;
  });
  return svg + '</svg>';
}

/** Beat times → pendulum angle in degrees (full swing between beats). */
export function pendulumAt(beatTimes, time) {
  if (!beatTimes.length || !Number.isFinite(time) || time < beatTimes[0]) return 0;
  let i = 0; while (i + 1 < beatTimes.length && beatTimes[i + 1] <= time) i++;
  const next = beatTimes[i + 1] ?? beatTimes[i] + (beatTimes[i] - (beatTimes[i - 1] ?? beatTimes[i] - 1));
  const phase = (time - beatTimes[i]) / Math.max(0.001, next - beatTimes[i]);
  const side = i % 2 ? -1 : 1;
  return side * 24 * Math.cos(Math.PI * Math.min(1, phase));
}

/** A swinging metronome and pulses on every beat, exactly in the tempo of the sound. */
export function livePendulum({beatTimes, time}) {
  const W = 520, H = 300, cx = 150, base = 270;
  const angle = pendulumAt(beatTimes, time);
  const now = Number.isFinite(time) ? time : -1;
  const lastBeat = [...beatTimes].reverse().find(t => t <= now);
  const pulse = lastBeat === undefined ? 0 : Math.max(0, 1 - (now - lastBeat) / 0.45);
  let svg = `<svg class="live-scene live-pendulum" viewBox="0 0 ${W} ${H}" role="img" aria-label="Маятник гойдається в темпі пульсу">`;
  svg += `<path d="M${cx - 62},${base} L${cx - 26},${base - 220} H${cx + 26} L${cx + 62},${base} Z" fill="#a9733f" stroke="#7a4f27" stroke-width="3"/><rect x="${cx - 70}" y="${base}" width="140" height="12" rx="6" fill="#7a4f27"/>`;
  svg += `<g transform="rotate(${angle.toFixed(2)} ${cx} ${base - 20})"><line x1="${cx}" y1="${base - 20}" x2="${cx}" y2="${base - 205}" stroke="#e5b85c" stroke-width="5" stroke-linecap="round"/><rect x="${cx - 14}" y="${base - 150}" width="28" height="30" rx="5" fill="#f1d38a" stroke="#b9892e" stroke-width="2"/></g>`;
  const upcoming = beatTimes.filter(t => t >= now - 0.5).slice(0, 8);
  svg += `<g class="live-beats">` + upcoming.map((t, i) => {
    const hit = Math.abs(t - now) < 0.12;
    return `<circle cx="${290 + i * 28}" cy="150" r="${hit ? 12 : 8}" class="live-beat${hit ? ' is-hit' : ''}${t < now ? ' is-past' : ''}"/>`;
  }).join('') + '</g>';
  svg += `<circle cx="${cx}" cy="${base - 20}" r="${10 + 16 * pulse}" fill="#e5b85c" opacity="${(0.15 + pulse * 0.5).toFixed(2)}"/>`;
  return svg + '</svg>';
}

const STEP = {0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 5, 10: 5, 11: 6};
const SHARP = new Set([1, 3, 6, 8, 10]);
/** Diatonic step from E4 (0 = bottom line of the treble staff). */
export function staffStep(midi) {
  const rel = Math.floor(midi / 12) * 7 + STEP[((midi % 12) + 12) % 12];
  return rel - (5 * 7 + 2); // E4 = octave 5 (midi 64): 5*7+2
}

/** The sounding note lit on a treble staff; earlier notes stay as pale heads. */
export function liveStaff({events, time}) {
  const W = 800, H = 240, left = 110, right = W - 40, gap = 16, y0 = 170;
  const list = events.filter(e => pitchesOf(e).length).sort((a, b) => a.at - b.at);
  const px = i => left + 30 + (right - left - 60) * (list.length > 1 ? i / (list.length - 1) : 0.5);
  const py = m => y0 - staffStep(m) * (gap / 2);
  const now = Number.isFinite(time) && time >= 0 ? time : Infinity;
  let svg = `<svg class="live-scene live-staff" viewBox="0 0 ${W} ${H}" role="img" aria-label="Нотний стан: звучна нота підсвічується">`;
  for (let i = 0; i < 5; i++) svg += `<line x1="40" x2="${right}" y1="${y0 - i * gap}" y2="${y0 - i * gap}" class="live-staff-line"/>`;
  svg += `<text x="48" y="${y0 + 8}" class="live-clef">𝄞</text>`;
  list.forEach((e, i) => {
    const m = pitchesOf(e)[0], y = py(m), x = px(i), active = now >= e.at && now < e.at + e.duration, seen = now >= e.at;
    if (!seen) { svg += `<ellipse class="live-note is-future" cx="${x}" cy="${y}" rx="9" ry="6.5" transform="rotate(-18 ${x} ${y})"/>`; }
    else {
      if (staffStep(m) <= -2 && staffStep(m) % 2 === 0) for (let s = -2; s >= staffStep(m); s -= 2) svg += `<line x1="${x - 15}" x2="${x + 15}" y1="${y0 - s * gap / 2}" y2="${y0 - s * gap / 2}" class="live-staff-line"/>`;
      svg += `<ellipse class="live-note${active ? ' is-sounding' : ''}" cx="${x}" cy="${y}" rx="${active ? 11 : 9}" ry="${active ? 8 : 6.5}" transform="rotate(-18 ${x} ${y})"/><line x1="${x + (staffStep(m) < 4 ? 9 : -9)}" x2="${x + (staffStep(m) < 4 ? 9 : -9)}" y1="${y}" y2="${y + (staffStep(m) < 4 ? -42 : 42)}" class="live-stem"/>`;
      if (SHARP.has(((m % 12) + 12) % 12)) svg += `<text x="${x - 26}" y="${y + 6}" class="live-accidental">♯</text>`;
      if (active) svg += `<circle class="live-ring" cx="${x}" cy="${y}" r="22" opacity=".5"/>`;
    }
  });
  return svg + '</svg>';
}

/** One call for the player: kinds is a name or a list (stacked in one view). */
/**
 * A listening ribbon: a golden light runs along the score with the audio clock and swells
 * while something sounds. It shows *when* sound happens, never which pitch, so it may stay
 * on screen during an independent answer without giving the answer away.
 */
export function livePulse({events, time}) {
  const W = 800, H = 96, pad = 24, mid = H / 2;
  const list = events.filter(e => Number.isFinite(e.at) && Number.isFinite(e.duration));
  const end = Math.max(0.5, ...list.map(e => e.at + e.duration));
  const now = Number.isFinite(time) && time >= 0 ? Math.min(time, end) : 0;
  const px = t => pad + (W - pad * 2) * (t / end);
  const level = t => list.reduce((sum, e) => {
    if (t < e.at || t > e.at + e.duration) return sum;
    const k = (t - e.at) / Math.max(0.05, e.duration);
    return Math.max(sum, Math.min(1, k * 8) * (1 - k * 0.55));
  }, 0);
  const steps = 120;
  let top = '', bottom = '';
  for (let i = 0; i <= steps; i++) {
    const t = end * i / steps;
    if (t > now) break;
    const a = 6 + 26 * level(t) * (0.82 + 0.18 * Math.sin(t * 22));
    top += `${i ? 'L' : 'M'}${px(t).toFixed(1)},${(mid - a).toFixed(1)}`;
    bottom = `L${px(t).toFixed(1)},${(mid + a).toFixed(1)}` + bottom;
  }
  let svg = `<svg class="live-scene live-pulse" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
  svg += `<rect x="4" y="${mid - 3}" width="${W - 8}" height="6" rx="3" class="live-pulse-track"/>`;
  if (top) svg += `<path d="${top}${bottom}Z" class="live-pulse-ribbon"/>`;
  list.filter(e => e.at <= now).forEach(e => { svg += `<circle cx="${px(e.at).toFixed(1)}" cy="${mid}" r="${now < e.at + e.duration ? 7 : 4}" class="live-pulse-onset${now < e.at + e.duration ? ' is-sounding' : ''}"/>`; });
  const on = level(now);
  svg += `<circle cx="${px(now).toFixed(1)}" cy="${mid}" r="${(10 + 10 * on).toFixed(1)}" class="live-pulse-head"/>`;
  return svg + '</svg>';
}

export function liveScene(kinds, {events, time, beatTimes = null, label = null}) {
  const list = Array.isArray(kinds) ? kinds : [kinds];
  const make = k => k === 'keys' ? liveKeys({events, time, label}) : k === 'wave' ? liveWave({events, time})
    : k === 'pendulum' ? livePendulum({beatTimes: beatTimes ?? events.map(e => e.at), time}) : k === 'staff' ? liveStaff({events, time}) : k === 'pulse' ? livePulse({events, time}) : '';
  return `<div class="live-stack">${list.map(make).join('')}</div>`;
}
