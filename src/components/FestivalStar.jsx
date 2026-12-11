// The brass star of «Різдвяна мандрівка»: seven rays, one per evening. A ray lights up when
// its evening is completed (progress comes from the festival store, never from course XP).
export default function FestivalStar({done = 0, total = 7, size = 110, id = 'fs'}) {
  const rays = Array.from({length: total}, (_, i) => {
    const angle = -90 + (360 / total) * i, lit = i < done;
    return <g key={i} transform={`rotate(${angle + 90} 60 60)`}>
      <path d="M60 4 L66 30 L54 30 Z" fill={lit ? '#ffe08a' : '#cdbfdc'} stroke={lit ? '#c99a3b' : '#b9a8cf'} strokeWidth="1.5" strokeLinejoin="round" opacity={lit ? 1 : .6}
        style={lit ? {filter: 'drop-shadow(0 0 5px #ffd05a)'} : undefined}/>
    </g>;
  });
  return <svg className="festival-star" width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Різдвяна зірка: засвічено променів ${done} із ${total}`}>
    <defs>
      <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffe9a8" stopOpacity={.35 + .65 * done / total}/><stop offset="1" stopColor="#ffe9a8" stopOpacity="0"/></radialGradient>
      <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3d27a"/><stop offset=".55" stopColor="#c99a3b"/><stop offset="1" stopColor="#8f6420"/></linearGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill={`url(#${id}-glow)`}/>
    {rays}
    <circle cx="60" cy="60" r="18" fill={`url(#${id}-brass)`} stroke="#8f6420" strokeWidth="2"/>
    <circle cx="55" cy="54" r="5" fill="#fff4cf" opacity=".6"/>
  </svg>;
}
