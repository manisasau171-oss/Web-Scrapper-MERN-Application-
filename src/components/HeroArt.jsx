// Decorative illustration: browser window with a globe and a code badge.
export default function HeroArt() {
  return (
    <svg
      className="hero-art"
      viewBox="0 0 420 260"
      role="img"
      aria-label="Browser window with globe and code icon"
    >
      {/* dashed arc */}
      <path
        d="M292 28 Q320 8 352 24"
        fill="none"
        stroke="#e07a5f"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="4 9"
      />
      {/* base */}
      <rect x="22" y="212" width="332" height="10" rx="5" fill="#f2cc8f" />
      {/* window */}
      <rect x="46" y="44" width="270" height="170" rx="14" fill="#fff" stroke="#3d405b" strokeWidth="4" />
      <path d="M46 58 a14 14 0 0 1 14 -14 h242 a14 14 0 0 1 14 14 v16 h-270z" fill="#3d405b" />
      <circle cx="66" cy="59" r="5" fill="#f4f1de" />
      <circle cx="84" cy="59" r="5" fill="#f2cc8f" />
      {/* globe */}
      <g transform="translate(181 142)" stroke="#3d405b" strokeWidth="4" fill="none">
        <circle r="46" fill="#dcebe3" />
        <ellipse rx="19" ry="46" />
        <line x1="-46" y1="0" x2="46" y2="0" />
        <path d="M-40 -22 H40 M-40 22 H40" strokeWidth="3" />
      </g>
      {/* swoosh */}
      <path d="M72 205 C56 180 62 150 92 130" fill="none" stroke="#81b29a" strokeWidth="7" strokeLinecap="round" />
      <path d="M88 206 C76 186 80 164 100 148" fill="none" stroke="#e07a5f" strokeWidth="5" strokeLinecap="round" />
      {/* code badge */}
      <rect x="298" y="100" width="94" height="62" rx="13" fill="#e07a5f" />
      <text
        x="345"
        y="140"
        textAnchor="middle"
        fontSize="30"
        fontWeight="700"
        fill="#fff"
        fontFamily="Inter, Segoe UI, sans-serif"
      >
        {"</>"}
      </text>
    </svg>
  );
}
