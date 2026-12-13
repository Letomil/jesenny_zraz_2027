/**
 * Vlastná ilustrácia skútra v duchu letákov Mototechny (1962–63):
 * tušová kontúra, pastelová mentolová výplň, jeden farebný akcent a rýchlostné pruhy.
 * Tvar pripomína Tatran S 125 – dlhé zadné telo, štít a vysoké plexi.
 */
export function ScooterArt({ className }: { className?: string }) {
  const ink = 'var(--ink)';
  const brush = { stroke: ink, strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg className={className} viewBox="0 0 420 250" role="img" aria-label="Kresba historického skútra Tatran">
      {/* rýchlostné pruhy */}
      <g strokeLinecap="round">
        <line x1="0" y1="214" x2="420" y2="214" stroke="var(--stripe-gray)" strokeWidth="9" />
        <line x1="0" y1="232" x2="300" y2="232" stroke="var(--stripe-yellow)" strokeWidth="7" />
        <line x1="0" y1="138" x2="70" y2="138" stroke="var(--stripe-yellow)" strokeWidth="5" />
        <line x1="350" y1="150" x2="420" y2="150" stroke="var(--stripe-yellow)" strokeWidth="5" />
      </g>

      {/* výfuk */}
      <line x1="58" y1="203" x2="160" y2="201" {...brush} strokeWidth={7} />

      {/* zadné koleso */}
      <circle cx="118" cy="196" r="31" fill={ink} />
      <circle cx="118" cy="196" r="15" fill="var(--cream)" {...brush} strokeWidth={2.5} />
      {/* predné koleso so špicami */}
      <circle cx="322" cy="196" r="31" fill="none" {...brush} strokeWidth={7} />
      <g stroke={ink} strokeWidth="1.2">
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return <line key={i} x1={322} y1={196} x2={322 + 26 * Math.cos(a)} y2={196 + 26 * Math.sin(a)} />;
        })}
      </g>
      <circle cx="322" cy="196" r="5" fill={ink} />

      {/* nosič batožiny */}
      <path d="M30 118 L84 116 M38 118 L42 132 M74 116 L76 130" fill="none" {...brush} strokeWidth={3} />

      {/* dlhé zadné telo */}
      <path d="M40 186 C30 160 38 134 66 128 L208 120 C226 126 232 156 230 186 Z" fill="var(--mint)" {...brush} />
      {/* svetlejší odlesk a ozdobná lišta */}
      <path d="M58 140 C90 134 150 131 214 130" fill="none" stroke="var(--cream)" strokeWidth="5" strokeLinecap="round" />
      <path d="M62 160 C110 156 170 154 224 154" fill="none" stroke="var(--accent-pop)" strokeWidth="4" strokeLinecap="round" />
      {/* vetracia mriežka */}
      <ellipse cx="96" cy="172" rx="17" ry="9" fill="none" {...brush} strokeWidth={2.5} />
      <path d="M84 172 h24 M86 167 h20 M86 177 h20" stroke={ink} strokeWidth="1.5" />
      {/* zadné svetlo */}
      <rect x="31" y="146" width="9" height="14" rx="3" fill="var(--red)" stroke={ink} strokeWidth="2" />

      {/* sedadlo */}
      <path d="M76 126 C78 106 198 100 212 118 L208 126 C170 120 120 122 80 132 Z" fill={ink} />

      {/* podlaha */}
      <path d="M226 180 L282 180" {...brush} strokeWidth={10} />

      {/* štít */}
      <path d="M272 186 L256 98 C258 86 272 82 282 88 L300 184 Z" fill="var(--mint)" {...brush} />
      {/* riadenie */}
      <line x1="282" y1="88" x2="322" y2="194" {...brush} strokeWidth={7} />
      {/* predný blatník */}
      <path d="M286 192 C290 160 352 158 360 192 Z" fill="var(--mint)" {...brush} />
      <path d="M296 176 C310 166 340 166 350 178" fill="none" stroke="var(--accent-pop)" strokeWidth="3.5" strokeLinecap="round" />

      {/* plexi štít */}
      <path d="M268 74 L250 10 C254 2 266 2 272 8 L296 70 Z" fill="rgba(255,255,255,.45)" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      <path d="M258 16 L272 62" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
      {/* riadidlá a reflektor */}
      <path d="M248 76 C262 70 292 68 312 70" fill="none" {...brush} strokeWidth={5} />
      <path d="M266 70 C270 62 300 60 304 70 L302 86 C290 92 274 90 266 84 Z" fill="var(--mint)" {...brush} strokeWidth={3} />
      <circle cx="304" cy="80" r="10" fill="var(--cream)" {...brush} strokeWidth={3} />

      {/* voľné ťahy štetca – „ručná“ kresba */}
      <g fill="none" stroke={ink} strokeLinecap="round" opacity=".55">
        <path d="M36 190 C60 194 160 194 232 190" strokeWidth="2" />
        <path d="M252 96 C246 110 250 140 262 170" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
