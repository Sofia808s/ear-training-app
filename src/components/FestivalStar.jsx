// The brass Christmas star of «Різдвяна мандрівка»: eight faceted rays. Seven rays belong to the
// seven evenings and light up one by one as each evening is completed; the top ray is the crown,
// it lights when every evening is done. Progress comes from the festival store, never from XP.
const POINTS = 8;
// Long cardinal rays and shorter diagonal rays, each a two-faced (lit / shaded) bipyramid.
const rayShape = i => ({len: i % 2 === 0 ? 52 : 38, half: i % 2 === 0 ? 11 : 9});

import {tx} from '../festival/lang.js';

export default function FestivalStar({done = 0, total = 7, size = 110, id = 'fs'}) {
  const crown = done >= total;
  const rays = Array.from({length: POINTS}, (_, i) => {
    const lit = i === 0 ? crown : i <= done;
    const {len, half} = rayShape(i);
    const angle = (360 / POINTS) * i;
    const tip = 60 - len, base = 60 - 8;
    return <g key={i} transform={`rotate(${angle} 60 60)`} style={lit ? {filter: 'drop-shadow(0 0 6px #ffd05a)'} : undefined}>
      <path d={`M60 ${tip} L${60 - half} ${base} L60 60 Z`} fill={lit ? `url(#${id}-lit)` : '#d8cbe6'} stroke={lit ? '#a9741d' : '#b9a8cf'} strokeWidth="1.2" strokeLinejoin="round" opacity={lit ? 1 : .65}/>
      <path d={`M60 ${tip} L${60 + half} ${base} L60 60 Z`} fill={lit ? `url(#${id}-shade)` : '#c2b2d6'} stroke={lit ? '#a9741d' : '#b9a8cf'} strokeWidth="1.2" strokeLinejoin="round" opacity={lit ? 1 : .65}/>
    </g>;
  });
  return <svg className="festival-star" width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={tx({uk: 'Різдвяна зірка: засвічено променів {n} із {t}{c}', en: 'Christmas star: {n} of {t} rays lit{c}'}, {n: Math.min(done, total), t: total, c: crown ? tx({uk: ', вінець засвітився', en: ', the crown is lit'}) : ''})}>
    <defs>
      <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffe9a8" stopOpacity={.3 + .7 * Math.min(done, total) / total}/><stop offset="1" stopColor="#ffe9a8" stopOpacity="0"/></radialGradient>
      <linearGradient id={`${id}-lit`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2b8"/><stop offset="1" stopColor="#f0c04e"/></linearGradient>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3a93a"/><stop offset="1" stopColor="#9a6a1c"/></linearGradient>
      <radialGradient id={`${id}-core`} cx="38%" cy="34%" r="70%"><stop offset="0" stopColor="#fff4cf"/><stop offset=".5" stopColor="#d9a63f"/><stop offset="1" stopColor="#8f6420"/></radialGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill={`url(#${id}-glow)`}/>
    {rays}
    <circle cx="60" cy="60" r="15" fill={`url(#${id}-core)`} stroke="#8f6420" strokeWidth="1.6"/>
    <circle cx="55" cy="55" r="4" fill="#fff9e3" opacity=".75"/>
  </svg>;
}
