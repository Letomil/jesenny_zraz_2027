/** Dobové značky: krúžkové logo Manet a horský štítok v štýle letákov Mototechny. */

export function ManetLogo({ size = 48, color = 'currentColor', className }: { size?: number; color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label="Logo Manet">
      <circle cx="50" cy="50" r="46" fill="none" stroke={color} strokeWidth="5" />
      <circle cx="50" cy="50" r="37" fill="none" stroke={color} strokeWidth="2.5" />
      <path
        d="M33 25 Q50 38 67 25 Q75 25 75 33 Q62 50 75 67 Q75 75 67 75 Q50 62 33 75 Q25 75 25 67 Q38 50 25 33 Q25 25 33 25 Z"
        fill="none"
        stroke={color}
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Červený štítok so siluetou hôr (Tatry) a nápisom – ako na letákoch z rokov 1962–63. */
export function MountainBadge({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mountain-badge">
      <svg viewBox="0 0 200 46" preserveAspectRatio="none" aria-hidden="true">
        <polyline
          points="4,44 30,16 44,30 70,4 96,32 112,18 130,34 152,10 176,32 196,44"
          fill="none"
          stroke="var(--cream)"
          strokeWidth="4"
          strokeLinejoin="miter"
        />
      </svg>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  );
}

/** Tri rýchlostné čiary z obálky návodu. */
export function SpeedLines({ className }: { className?: string }) {
  return (
    <span className={'speed-lines ' + (className ?? '')} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
