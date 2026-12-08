// Seven programmatic frames for «Різдвяна мандрівка» (V5 app/04, R19-1…R19-7 are not drawn yet).
// Each evening has its own composition: roofs and the first star, a snowy yard with windows,
// a street with the vertep box, a belfry, a festive table, the ocean and a concert hall,
// a gift card. A soft dusk palette, no people, no logos. State only adds what the learner
// already did (lit windows, footprints, stars after an answer): nothing hints at an answer.

const SKY = `<linearGradient id="ev-sky" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#5d4c8e"/><stop offset=".55" stop-color="#a48fcf"/><stop offset="1" stop-color="#f1d9c9"/></linearGradient>
  <linearGradient id="ev-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfaf4"/><stop offset="1" stop-color="#ece4f2"/></linearGradient>
  <radialGradient id="ev-glow"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient>
  <linearGradient id="ev-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3d58b"/><stop offset=".5" stop-color="#c9952f"/><stop offset="1" stop-color="#8f6420"/></linearGradient>
  <linearGradient id="ev-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8774a"/><stop offset="1" stop-color="#6f4a2b"/></linearGradient>`;

const W = 1200, H = 320;
const frame = (label, body) => `<svg class="lesson-svg festival-evening-art" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><defs>${SKY}</defs>
  <rect width="${W}" height="${H}" fill="url(#ev-sky)"/>${body}</svg>`;

const star = (x, y, r = 12, opacity = 1) => `<g opacity="${opacity}"><circle cx="${x}" cy="${y}" r="${r * 3}" fill="url(#ev-glow)"/>
  <path d="M${x} ${y - r} L${x + r * .3} ${y - r * .3} L${x + r} ${y} L${x + r * .3} ${y + r * .3} L${x} ${y + r} L${x - r * .3} ${y + r * .3} L${x - r} ${y} L${x - r * .3} ${y - r * .3}Z" fill="#fff3c4"/></g>`;
const snowGround = (top = 250) => `<path d="M0 ${top} Q300 ${top - 18} 600 ${top} T1200 ${top} V${H} H0Z" fill="url(#ev-snow)"/>`;
const flakes = n => Array.from({length: n}, (_, i) => `<circle cx="${(i * 97) % W}" cy="${(i * 53) % 220 + 10}" r="${i % 3 ? 1.6 : 2.4}" fill="#fff" opacity=".7"/>`).join('');

/** A Ukrainian house: white walls, a dark thatched roof, one window lit or dark. */
function hata(x, y, scale, lit) {
  const w = 220 * scale, h = 90 * scale;
  return `<g><path d="M${x - 20 * scale} ${y} L${x + w / 2} ${y - 70 * scale} L${x + w + 20 * scale} ${y}Z" fill="#6e5848"/>
    <path d="M${x - 20 * scale} ${y} L${x + w / 2} ${y - 70 * scale} L${x + w + 20 * scale} ${y}" fill="none" stroke="#fdfaf4" stroke-width="${8 * scale}" stroke-linejoin="round"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f7f1e6"/>
    ${lit ? `<circle cx="${x + w * .3}" cy="${y + h * .45}" r="${46 * scale}" fill="url(#ev-glow)"/>` : ''}
    <rect x="${x + w * .2}" y="${y + h * .25}" width="${w * .2}" height="${h * .4}" rx="3" fill="${lit ? '#ffd77d' : '#6f6390'}"/>
    <rect x="${x + w * .62}" y="${y + h * .3}" width="${w * .16}" height="${h * .7}" fill="#8a6a4c"/></g>`;
}

function evening1({stars = []} = {}) {
  const roofs = [[40, 210, 160], [230, 225, 120], [380, 205, 190], [610, 222, 140], [790, 200, 170], [990, 215, 180]]
    .map(([x, y, w]) => `<path d="M${x} ${y} L${x + w / 2} ${y - 46} L${x + w} ${y} V${H} H${x}Z" fill="#4d3f6f" opacity=".85"/><rect x="${x + w * .4}" y="${y + 20}" width="16" height="16" fill="#ffd77d" opacity=".9"/>`).join('');
  const heard = stars.map(([a, b], i) => {
    const x = 420 + i * 170, y = m => 150 - (m - 60) * 11;
    return star(x, y(a), 9) + star(x + 70, y(b), 9) + `<line x1="${x}" y1="${y(a)}" x2="${x + 70}" y2="${y(b)}" stroke="#fff3c4" stroke-width="2" stroke-dasharray="4 6" opacity=".7"/>`;
  }).join('');
  return frame('Святвечір: дахи, вікна й перша зірка', `${flakes(26)}${star(1040, 60, 16)}${heard}${roofs}${snowGround(268)}`);
}

function evening2({done = 0} = {}) {
  return frame('Засніжене подвір’я, хати з вікнами, що засвічуються', `${flakes(22)}${star(160, 50, 10, .9)}
    ${hata(120, 180, 1, done >= 1)}${hata(470, 170, 1.1, done >= 2)}${hata(860, 185, .95, done >= 3)}
    ${snowGround(262)}${Array.from({length: 9}, (_, i) => `<ellipse cx="${300 + i * 70}" cy="${290 - (i % 2) * 8}" rx="9" ry="4" fill="#d9cfe6"/>`).join('')}`);
}

function evening3({steps = 0} = {}) {
  const box = `<g transform="translate(520 92)">
    <rect x="0" y="40" width="160" height="70" fill="url(#ev-wood)"/><rect x="10" y="50" width="140" height="50" fill="#f3e3c4"/>
    <rect x="0" y="110" width="160" height="60" fill="url(#ev-wood)"/><rect x="10" y="120" width="140" height="40" fill="#e8d3ad"/>
    <path d="M-10 40 L80 -10 L170 40Z" fill="#8a5a33"/>${star(80, -22, 10)}
    <rect x="-20" y="172" width="200" height="10" rx="5" fill="#7a5638"/><path d="M-20 182 q-10 10 4 14 h190" fill="none" stroke="#7a5638" stroke-width="6"/></g>`;
  const prints = Array.from({length: 8}, (_, i) => `<ellipse cx="${180 + i * 110}" cy="${296 - (i % 2) * 14}" rx="12" ry="6" fill="${i < steps ? '#bda9d8' : '#e9e1f1'}"/>`).join('');
  return frame('Зимова вулиця з дерев’яною вертепною скринькою на санчатах', `${flakes(24)}
    ${hata(40, 190, .8, true)}${hata(940, 195, .8, true)}${snowGround(270)}${box}${prints}`);
}

function evening4() {
  const bell = (x, y, s) => `<g><path d="M${x - 34 * s} ${y + 60 * s} Q${x - 30 * s} ${y} ${x} ${y - 8 * s} Q${x + 30 * s} ${y} ${x + 34 * s} ${y + 60 * s}Z" fill="url(#ev-brass)"/>
    <rect x="${x - 40 * s}" y="${y + 58 * s}" width="${80 * s}" height="${8 * s}" rx="${4 * s}" fill="#b07f2a"/><circle cx="${x}" cy="${y + 70 * s}" r="${7 * s}" fill="#8f6420"/></g>`;
  return frame('Дерев’яна дзвіниця з двома латунними дзвонами', `${flakes(20)}${star(200, 60, 10, .8)}
    <path d="M470 270 V110 L600 40 L730 110 V270Z" fill="#7a5638"/><path d="M450 112 L600 30 L750 112" fill="none" stroke="#fdfaf4" stroke-width="10"/>
    <rect x="495" y="120" width="210" height="110" fill="#f6ead2"/><line x1="495" y1="128" x2="705" y2="128" stroke="#6f4a2b" stroke-width="6"/>
    ${bell(555, 140, 1.05)}${bell(648, 146, .85)}${snowGround(268)}`);
}

function evening5() {
  return frame('Святковий стіл зі свічкою біля зимового вікна, ледь помітна ластівка', `
    <rect x="0" y="0" width="${W}" height="${H}" fill="#f5eee6"/>
    <rect x="660" y="30" width="360" height="190" rx="8" fill="url(#ev-sky)"/><rect x="650" y="20" width="380" height="210" rx="10" fill="none" stroke="#efe3d1" stroke-width="18"/>
    <line x1="840" y1="30" x2="840" y2="220" stroke="#efe3d1" stroke-width="12"/>
    <path d="M760 110 q20 -16 40 0 q-14 -4 -20 8 q-6 -12 -20 -8z M780 112 l-14 16 M780 112 l14 16" fill="#3e3460" stroke="#3e3460" stroke-width="3" opacity=".35"/>
    <rect x="0" y="240" width="${W}" height="80" fill="#e9dccb"/><rect x="0" y="236" width="${W}" height="8" fill="#d8c7b2"/>
    <rect x="330" y="160" width="30" height="80" rx="5" fill="#f6ead2"/><path d="M345 128 q12 16 0 30 q-12 -14 0 -30z" fill="#ffc45a"/><circle cx="345" cy="148" r="60" fill="url(#ev-glow)"/>
    <ellipse cx="520" cy="236" rx="90" ry="14" fill="#d9c09a"/><ellipse cx="520" cy="228" rx="70" ry="18" fill="#c58d4a"/>`);
}

function evening6() {
  const waves = Array.from({length: 5}, (_, i) => `<path d="M0 ${200 + i * 16} Q150 ${192 + i * 16} 300 ${200 + i * 16} T600 ${200 + i * 16}" fill="none" stroke="#fdfaf4" stroke-width="2" opacity="${.5 - i * .07}"/>`).join('');
  const hall = `<g transform="translate(720 70)"><path d="M0 70 L190 10 L380 70Z" fill="#efe3d1"/>
    <rect x="10" y="70" width="360" height="170" fill="#f8f1e6"/>${Array.from({length: 6}, (_, i) => `<rect x="${30 + i * 60}" y="84" width="18" height="146" fill="#e6d8c6"/>`).join('')}
    ${Array.from({length: 5}, (_, i) => `<rect x="${58 + i * 60}" y="120" width="26" height="60" rx="13" fill="#ffd77d" opacity=".85"/>`).join('')}</g>`;
  return frame('Океанський обрій переходить у світлу концертну залу', `${star(140, 60, 9, .9)}
    <rect x="0" y="190" width="660" height="${H - 190}" fill="#7b8fc4"/>${waves}<path d="M600 ${H} L700 190 H${W} V${H}Z" fill="#efe7f4"/>${hall}`);
}

function evening7({filled = 0} = {}) {
  const slots = Array.from({length: 6}, (_, i) => `<circle cx="${510 + i * 36}" cy="168" r="9" fill="${i < filled ? '#8950db' : 'none'}" stroke="#b08af7" stroke-width="2"/>`).join('');
  return frame('Святкова листівка на столі біля вікна з гостинцями', `
    <rect x="0" y="0" width="${W}" height="${H}" fill="#f5eee6"/>
    <rect x="80" y="30" width="300" height="170" rx="8" fill="url(#ev-sky)"/><rect x="70" y="20" width="320" height="190" rx="10" fill="none" stroke="#efe3d1" stroke-width="16"/>
    <rect x="0" y="240" width="${W}" height="80" fill="#e9dccb"/>
    <g transform="rotate(-3 600 170)"><rect x="440" y="96" width="320" height="150" rx="8" fill="#fffaf0" stroke="#e3d3bc"/>
    ${[0, 1, 2, 3, 4].map(k => `<line x1="470" x2="730" y1="${150 + k * 9}" y2="${150 + k * 9}" stroke="#cdbbe6" stroke-width="1.4"/>`).join('')}${slots}
    <path d="M470 118 h60 M680 118 h50" stroke="#c9952f" stroke-width="3"/><circle cx="600" cy="118" r="8" fill="#c9952f"/></g>
    <g transform="translate(900 180)"><rect x="0" y="0" width="90" height="62" rx="6" fill="#b08af7"/><rect x="40" y="0" width="10" height="62" fill="#f3d58b"/><rect x="0" y="26" width="90" height="10" fill="#f3d58b"/></g>`);
}

const ART = {star: evening1, koliadka: evening2, vertep: evening3, bells: evening4, shchedryk: evening5, 'carol-of-bells': evening6, gift: evening7};

export function eveningArt(chapterId, state = {}) {
  return (ART[chapterId] || evening1)(state);
}
