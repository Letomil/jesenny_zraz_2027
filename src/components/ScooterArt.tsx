/** Ilustrácia skútra v štýle starých farebných návodov na obsluhu (s očíslovanými popiskami). */
export function ScooterArt({ className }: { className?: string }) {
  const ink = 'var(--ink)';
  return (
    <svg className={className} viewBox="0 0 340 210" role="img" aria-label="Ilustrácia historického skútra">
      {/* zem */}
      <line x1="20" y1="189" x2="320" y2="189" stroke={ink} strokeWidth="2" strokeDasharray="6 5" />
      {/* zadné koleso */}
      <circle cx="85" cy="160" r="29" fill={ink} />
      <circle cx="85" cy="160" r="14" fill="var(--paper)" stroke={ink} strokeWidth="3" />
      <circle cx="85" cy="160" r="4" fill={ink} />
      {/* predné koleso */}
      <circle cx="258" cy="160" r="29" fill={ink} />
      <circle cx="258" cy="160" r="14" fill="var(--paper)" stroke={ink} strokeWidth="3" />
      <circle cx="258" cy="160" r="4" fill={ink} />
      {/* zadný kryt motora */}
      <path d="M38 152 C38 118 58 96 98 92 L158 90 C172 100 182 122 182 152 Z" fill="var(--red)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M52 128 C70 112 110 108 166 110" fill="none" stroke="var(--mustard)" strokeWidth="6" />
      {/* vetracie štrbiny */}
      <path d="M60 140 h22 M60 147 h22" stroke={ink} strokeWidth="3" />
      {/* podlaha */}
      <rect x="170" y="140" width="62" height="12" fill={ink} />
      {/* štít */}
      <path d="M222 152 L210 74 C212 64 222 60 230 62 L246 148 Z" fill="var(--red)" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      {/* riadenie */}
      <line x1="232" y1="58" x2="256" y2="150" stroke={ink} strokeWidth="7" strokeLinecap="round" />
      {/* predný blatník */}
      <path d="M226 150 A32 32 0 0 1 290 150 Z" fill="var(--mustard)" stroke={ink} strokeWidth="3" />
      {/* riadidlá a svetlo */}
      <line x1="206" y1="44" x2="262" y2="44" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      <rect x="222" y="40" width="26" height="16" rx="4" fill="var(--blue)" stroke={ink} strokeWidth="3" />
      <circle cx="250" cy="58" r="9" fill="var(--mustard)" stroke={ink} strokeWidth="3" />
      {/* sedadlo */}
      <path d="M74 92 C100 74 140 74 160 86 L158 96 C130 88 100 88 76 100 Z" fill={ink} />
      {/* popisky ako v návode */}
      <g fontFamily="var(--font-head)" fontWeight="700" fontSize="13" textAnchor="middle">
        <line x1="250" y1="58" x2="300" y2="30" stroke={ink} strokeWidth="1.5" />
        <circle cx="306" cy="26" r="11" fill="var(--paper)" stroke={ink} strokeWidth="2" />
        <text x="306" y="31" fill={ink}>1</text>
        <line x1="118" y1="84" x2="118" y2="40" stroke={ink} strokeWidth="1.5" />
        <circle cx="118" cy="32" r="11" fill="var(--paper)" stroke={ink} strokeWidth="2" />
        <text x="118" y="37" fill={ink}>2</text>
        <line x1="85" y1="160" x2="30" y2="196" stroke={ink} strokeWidth="1.5" />
        <circle cx="24" cy="200" r="9" fill="var(--paper)" stroke={ink} strokeWidth="2" />
        <text x="24" y="204.5" fill={ink} fontSize="11">3</text>
      </g>
    </svg>
  );
}
