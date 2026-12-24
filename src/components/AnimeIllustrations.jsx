import React from 'react';

export function NotebookCoverArtwork({ motif = 'rooftop', accent = '#22d3ee' }) {
  return (
    <svg
      viewBox="0 0 240 300"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        opacity: 0.9,
      }}
    >
      {/* Stars */}
      <circle cx="38" cy="42" r="1.8" fill="#fff" opacity="0.8" />
      <circle cx="78" cy="28" r="1.2" fill="#fff" opacity="0.6" />
      <circle cx="156" cy="36" r="2" fill={accent} opacity="0.85" />
      <circle cx="204" cy="64" r="1.5" fill="#fff" opacity="0.7" />
      <circle cx="118" cy="70" r="1.3" fill="#fff" opacity="0.5" />

      {motif === 'rooftop' && (
        <>
          <circle cx="180" cy="68" r="22" fill={accent} opacity="0.22" />
          <path d="M184 50a18 18 0 1 0 12 31 15 15 0 0 1-12-31Z" fill="#fde68a" opacity="0.9" />
          <path d="M0 230h70v70H0zM65 205h55v95H65zM115 240h45v60h-45zM155 215h85v85h-85z" fill="rgba(7,11,22,0.55)" />
          <rect x="80" y="220" width="8" height="10" rx="1" fill={accent} opacity="0.6" />
          <rect x="96" y="220" width="8" height="10" rx="1" fill="#fde68a" opacity="0.7" />
          <rect x="172" y="232" width="10" height="12" rx="1" fill={accent} opacity="0.5" />
          <line x1="0" y1="205" x2="240" y2="205" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        </>
      )}

      {motif === 'torii' && (
        <>
          <circle cx="120" cy="135" r="46" fill="#fb923c" opacity="0.28" />
          <path d="M52 152h136v10H52zM64 170h112v8H64z" fill="rgba(15,8,20,0.72)" />
          <rect x="78" y="160" width="12" height="110" fill="rgba(15,8,20,0.72)" />
          <rect x="150" y="160" width="12" height="110" fill="rgba(15,8,20,0.72)" />
          <path d="M0 265Q120 245 240 265v35H0z" fill="rgba(15,8,20,0.6)" />
        </>
      )}

      {motif === 'moon' && (
        <>
          <circle cx="120" cy="108" r="44" fill={accent} opacity="0.16" />
          <circle cx="120" cy="108" r="28" fill="#fef3c7" opacity="0.88" />
          <path d="M25 220Q90 190 165 218T240 210v90H0z" fill="rgba(10,14,28,0.52)" />
        </>
      )}

      {motif === 'rain' && (
        <>
          {[32, 68, 108, 148, 188, 212].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1={35 + (idx % 3) * 20}
              x2={x - 14}
              y2={95 + (idx % 3) * 25}
              stroke={accent}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.45"
            />
          ))}
          <rect x="28" y="210" width="184" height="90" rx="6" fill="rgba(5,12,24,0.55)" />
          <circle cx="120" cy="245" r="18" fill={accent} opacity="0.25" />
        </>
      )}

      {motif === 'sakura' && (
        <>
          <path d="M0 70Q75 95 140 50" stroke="rgba(255,255,255,0.28)" strokeWidth="4" fill="none" />
          {[
            [64, 78],
            [102, 70],
            [134, 52],
            [176, 118],
            [82, 145],
            [154, 188],
          ].map(([cx, cy], i) => (
            <g key={i} transform={`translate(${cx},${cy}) rotate(${i * 28})`}>
              <ellipse cx="0" cy="-5" rx="4" ry="7" fill="#fbcfe8" opacity="0.85" />
              <ellipse cx="5" cy="2" rx="4" ry="7" transform="rotate(72)" fill="#f9a8d4" opacity="0.85" />
              <circle cx="0" cy="0" r="2" fill="#fef08a" />
            </g>
          ))}
        </>
      )}

      {motif === 'forest' && (
        <>
          <polygon points="45,260 80,150 115,260" fill="rgba(6,24,16,0.55)" />
          <polygon points="95,265 140,125 185,265" fill="rgba(6,24,16,0.68)" />
          <polygon points="150,265 190,165 230,265" fill="rgba(6,24,16,0.5)" />
          <circle cx="65" cy="115" r="3" fill={accent} opacity="0.7" />
          <circle cx="172" cy="95" r="2.5" fill={accent} opacity="0.6" />
        </>
      )}
    </svg>
  );
}

export function StickerSvg({ svgId, size = 56 }) {
  const common = { width: size, height: size, viewBox: '0 0 64 64' };

  switch (svgId) {
    case 'ramen':
      return (
        <svg {...common}>
          <path d="M10 30h44c0 14-9 24-22 24S10 44 10 30Z" fill="#ef4444" stroke="#fff" strokeWidth="2.5" />
          <path d="M14 30c4-6 32-6 36 0" fill="#fde68a" />
          <line x1="20" y1="12" x2="46" y2="22" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
          <line x1="24" y1="8" x2="48" y2="18" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="28" r="4" fill="#fff" />
          <circle cx="24" cy="28" r="2" fill="#f97316" />
        </svg>
      );
    case 'lantern':
      return (
        <svg {...common}>
          <line x1="32" y1="4" x2="32" y2="12" stroke="#fde047" strokeWidth="2.5" />
          <rect x="18" y="14" width="28" height="36" rx="14" fill="#fb7185" stroke="#fff" strokeWidth="2" />
          <rect x="23" y="11" width="18" height="5" rx="2" fill="#1e293b" />
          <rect x="23" y="48" width="18" height="5" rx="2" fill="#1e293b" />
          <line x1="20" y1="26" x2="44" y2="26" stroke="#fecdd3" strokeWidth="1.5" />
          <line x1="20" y1="38" x2="44" y2="38" stroke="#fecdd3" strokeWidth="1.5" />
        </svg>
      );
    case 'headphones':
      return (
        <svg {...common}>
          <path d="M14 36v-4a18 18 0 0 1 36 0v4" fill="none" stroke="#a78bfa" strokeWidth="5" strokeLinecap="round" />
          <rect x="10" y="32" width="10" height="18" rx="5" fill="#22d3ee" stroke="#fff" strokeWidth="2" />
          <rect x="44" y="32" width="10" height="18" rx="5" fill="#22d3ee" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case 'torii':
      return (
        <svg {...common}>
          <path d="M8 16h48v6H8z" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
          <path d="M14 26h36v5H14z" fill="#dc2626" />
          <rect x="18" y="22" width="6" height="34" fill="#ef4444" />
          <rect x="40" y="22" width="6" height="34" fill="#ef4444" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...common}>
          <path d="M32 6l6 20 20 6-20 6-6 20-6-20-20-6 20-6z" fill="#fde047" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case 'ticket':
      return (
        <svg {...common}>
          <rect x="8" y="18" width="48" height="28" rx="6" fill="#38bdf8" stroke="#fff" strokeWidth="2" />
          <line x1="22" y1="18" x2="22" y2="46" stroke="#fff" strokeDasharray="3 3" strokeWidth="2" />
          <circle cx="40" cy="32" r="5" fill="#fde047" />
        </svg>
      );
    case 'paw':
      return (
        <svg {...common}>
          <circle cx="20" cy="22" r="5" fill="#f472b6" />
          <circle cx="32" cy="17" r="5" fill="#f472b6" />
          <circle cx="44" cy="22" r="5" fill="#f472b6" />
          <path d="M20 38c0-7 24-7 24 0 0 8-6 13-12 13s-12-5-12-13Z" fill="#f472b6" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M38 12A20 20 0 1 0 50 44 16 16 0 0 1 38 12Z" fill="#fde047" stroke="#fff" strokeWidth="2" />
          <circle cx="46" cy="20" r="2.5" fill="#fff" />
        </svg>
      );
    case 'stars':
      return (
        <svg {...common}>
          <path d="M24 10l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#c4b5fd" />
          <path d="M44 26l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="#22d3ee" />
          <circle cx="20" cy="44" r="3" fill="#fde047" />
        </svg>
      );
    case 'cloud':
      return (
        <svg {...common}>
          <path d="M16 44h32a10 10 0 0 0 2-19.8A14 14 0 0 0 22 20a11 11 0 0 0-6 24Z" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" />
        </svg>
      );
    case 'blossom':
      return (
        <svg {...common}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="18"
              rx="7"
              ry="12"
              fill="#f9a8d4"
              stroke="#fff"
              strokeWidth="1.5"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="6" fill="#fef08a" />
        </svg>
      );
    case 'boba':
      return (
        <svg {...common}>
          <line x1="36" y1="8" x2="32" y2="20" stroke="#a855f7" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 20h24l-3 32H23z" fill="#fde68a" stroke="#fff" strokeWidth="2" />
          <rect x="18" y="18" width="28" height="5" rx="2.5" fill="#f472b6" />
          <circle cx="28" cy="44" r="2.5" fill="#3b271c" />
          <circle cx="35" cy="46" r="2.5" fill="#3b271c" />
          <circle cx="32" cy="40" r="2.5" fill="#3b271c" />
        </svg>
      );
    case 'shootingstar':
      return (
        <svg {...common}>
          <path d="M10 46L38 22" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="4 4" />
          <path d="M16 52L42 30" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 10l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fde047" stroke="#fff" strokeWidth="1.5" />
        </svg>
      );
    case 'daruma':
      return (
        <svg {...common}>
          <circle cx="32" cy="34" r="21" fill="#ef4444" stroke="#fff" strokeWidth="2" />
          <ellipse cx="32" cy="27" rx="13" ry="9" fill="#fef3c7" />
          <circle cx="27" cy="26" r="2.5" fill="#1e293b" />
          <circle cx="37" cy="26" r="2.5" fill="#fff" stroke="#1e293b" strokeWidth="1.2" />
          <path d="M24 44h16" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'origami':
      return (
        <svg {...common}>
          <polygon points="10,36 32,26 54,18 38,38" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
          <polygon points="32,26 26,48 38,38" fill="#818cf8" stroke="#fff" strokeWidth="1.5" />
          <polygon points="54,18 58,22 50,24" fill="#fde047" />
        </svg>
      );
    case 'vinyl':
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="22" fill="#1e293b" stroke="#a78bfa" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="7" fill="#22d3ee" />
          <circle cx="32" cy="32" r="2.5" fill="#0f172a" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg {...common}>
          <path d="M12 32a20 20 0 0 1 40 0z" fill="#6366f1" stroke="#fff" strokeWidth="2" />
          <path d="M32 32v17a4 4 0 0 1-8 0" fill="none" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'tea':
      return (
        <svg {...common}>
          <path d="M16 28h32v14a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14V28z" fill="#34d399" stroke="#fff" strokeWidth="2" />
          <path d="M24 18c0-4 4-4 4-8M36 18c0-4 4-4 4-8" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export function EmptyStateIllustration({ variant = 'habits', size = 84 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="40" fill="var(--accent-soft)" />
      <circle cx="72" cy="22" r="2" fill="var(--star-color)" />
      <circle cx="24" cy="28" r="1.5" fill="var(--accent-secondary)" />
      {variant === 'habits' && (
        <>
          <path d="M54 22a18 18 0 1 0 16 28 14 14 0 0 1-16-28Z" fill="var(--accent-primary)" opacity="0.85" />
          <path d="M30 66c6-10 18-14 36-8" stroke="var(--accent-secondary)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="48" cy="54" r="5" fill="#fde047" />
        </>
      )}
      {variant === 'tasks' && (
        <>
          <rect x="26" y="24" width="44" height="50" rx="10" fill="var(--bg-surface-solid)" stroke="var(--border-strong)" strokeWidth="2.5" />
          <path d="M36 44l6 6 16-16" stroke="var(--success)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="36" y1="60" x2="58" y2="60" stroke="var(--border-strong)" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function DashboardSkyAccent() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 260 120"
      style={{
        position: 'absolute',
        right: 12,
        bottom: 0,
        width: 240,
        height: 110,
        pointerEvents: 'none',
        opacity: 0.18,
      }}
    >
      <circle cx="195" cy="36" r="22" fill="var(--accent-secondary)" opacity="0.35" />
      <path d="M198 20a15 15 0 1 0 10 26 12 12 0 0 1-10-26Z" fill="#fde68a" />
      <path d="M10 120V82h34v38M52 120V64h40v56M100 120V88h32v32M140 120V72h46v48M194 120V92h56v28" fill="var(--text-primary)" />
    </svg>
  );
}
