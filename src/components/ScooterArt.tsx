/**
 * Tatran S 125 z boku – vlastná perokresba v duchu ilustrácií z návodu na obsluhu (1965).
 * Proporcie podľa „Obr. 1“: dvojfarebná karoséria (tmavé zadné telo, svetlý predok),
 * dvojsedadlo s remeňom, štíhly predný stĺp, veľký predný blatník, vysoké plexi,
 * kolesá 14" s drôteným výpletom a dlhý tlmič výfuku.
 */

function Wheel({ cx, cy }: { cx: number; cy: number }) {
  const spokes = Array.from({ length: 36 }, (_, i) => {
    const a = (i * 10 * Math.PI) / 180;
    const b = a + ((i % 2 ? 1 : -1) * 22 * Math.PI) / 180;
    return (
      <line
        key={i}
        x1={cx + 27 * Math.cos(a)}
        y1={cy + 27 * Math.sin(a)}
        x2={cx + 90 * Math.cos(b)}
        y2={cy + 90 * Math.sin(b)}
      />
    );
  });
  return (
    <g>
      {/* pneumatika 3,00 × 14 */}
      <circle cx={cx} cy={cy} r={107} fill="none" stroke="var(--ink)" strokeWidth={20} />
      <circle cx={cx} cy={cy} r={114} fill="none" stroke="var(--paper-2)" strokeWidth={1} opacity={0.35} />
      {/* ráfik */}
      <circle cx={cx} cy={cy} r={95} fill="var(--paper-2)" stroke="var(--ink)" strokeWidth={3} />
      <circle cx={cx} cy={cy} r={90} fill="none" stroke="var(--ink)" strokeWidth={1.2} />
      <g stroke="var(--ink)" strokeWidth={1.3}>{spokes}</g>
      {/* náboj s bubnovou brzdou */}
      <circle cx={cx} cy={cy} r={30} fill="var(--paper-2)" stroke="var(--ink)" strokeWidth={3} />
      <circle cx={cx} cy={cy} r={22} fill="none" stroke="var(--ink)" strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={6} fill="var(--ink)" />
    </g>
  );
}

export function ScooterArt({ className, rings = true }: { className?: string; rings?: boolean }) {
  const ink = 'var(--ink)';
  const paper = 'var(--paper-2)';
  return (
    <svg className={className} viewBox="40 150 940 770" role="img" aria-label="Skúter Tatran S 125 z boku">
      <defs>
        {/* bodkovaná textúra – sedadlo a motor */}
        <pattern id="stip" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill={ink} />
          <circle cx="2" cy="2" r=".9" fill={paper} opacity=".55" />
          <circle cx="5.5" cy="5" r=".7" fill={paper} opacity=".4" />
        </pattern>
        {/* šrafovanie tieňov na svetlých dieloch */}
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
          <line x1="0" y1="0" x2="0" y2="6" stroke={ink} strokeWidth="1.3" />
        </pattern>
      </defs>

      {/* sústredné elipsy ako na obálke návodu */}
      {rings && (
        <g fill="none" stroke="var(--cream)" opacity=".75">
          <ellipse cx="560" cy="560" rx="420" ry="300" strokeWidth="34" />
          <ellipse cx="560" cy="560" rx="320" ry="225" strokeWidth="22" />
          <ellipse cx="560" cy="560" rx="225" ry="155" strokeWidth="14" />
          <ellipse cx="560" cy="560" rx="135" ry="90" strokeWidth="9" />
        </g>
      )}

      {/* tieň na zemi */}
      <ellipse cx="530" cy="900" rx="440" ry="12" fill={ink} opacity=".18" />

      {/* zadné koleso (z väčšej časti skryté pod karosériou) */}
      <Wheel cx={228} cy={782} />

      {/* motor a skriňa prevodovky pod karosériou */}
      <path d="M150 760 L330 760 L338 800 C300 812 200 812 160 806 Z" fill="url(#stip)" stroke={ink} strokeWidth="2" />

      {/* výfuk: koleno a dlhý tlmič */}
      <path d="M572 784 C520 790 420 800 340 808" fill="none" stroke={ink} strokeWidth="11" strokeLinecap="round" />
      <path d="M572 784 C520 790 420 800 340 808" fill="none" stroke={paper} strokeWidth="2" opacity=".7" />
      <path d="M118 824 L138 808 L338 803 C348 806 348 838 338 841 L138 842 Z" fill={ink} />
      <path d="M140 814 L334 810" stroke={paper} strokeWidth="2.5" opacity=".8" />
      <path d="M140 834 L334 833" stroke={paper} strokeWidth="1" opacity=".5" />
      <path d="M300 804 L300 842 M310 804 L310 842" stroke={paper} strokeWidth="1" opacity=".5" />

      {/* stredový stojan */}
      <path d="M548 768 L536 822 M536 822 L560 822" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />

      {/* nosič batožiny */}
      <path d="M212 604 L80 604 C62 604 62 626 80 626 L210 630" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      <path d="M210 604 L82 605" fill="none" stroke={paper} strokeWidth="1.3" opacity=".8" />
      <path d="M120 626 L132 650 M180 628 L188 650" stroke={ink} strokeWidth="4" strokeLinecap="round" />

      {/* zadné telo karosérie */}
      <path
        d="M522 762 C530 700 530 640 518 590 L122 592 C98 594 86 614 88 648 L86 694 C78 716 88 752 106 764 Z"
        fill={ink}
        stroke={ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* lesk na hornej hrane */}
      <path d="M120 602 L505 600" stroke={paper} strokeWidth="2.5" opacity=".55" strokeLinecap="round" />
      <path d="M512 610 C520 660 520 700 514 750" fill="none" stroke={paper} strokeWidth="1.5" opacity=".45" />
      {/* lisovaný prelis s drážkami */}
      <path d="M262 614 L470 612 C494 616 494 646 470 650 L262 652 C246 646 246 620 262 614 Z" fill="none" stroke={paper} strokeWidth="2" opacity=".85" />
      <g stroke={paper} strokeWidth="1.2" opacity=".6">
        <line x1="270" y1="622" x2="470" y2="621" />
        <line x1="266" y1="631" x2="478" y2="631" />
        <line x1="270" y1="641" x2="470" y2="641" />
      </g>
      {/* ozdobná lišta s koncovým svetlom */}
      <path d="M92 704 C140 672 220 666 330 662 L330 712 C230 712 140 714 92 714 Z" fill="none" stroke={paper} strokeWidth="2.2" />
      <path d="M80 709 C80 700 92 697 102 700 L102 718 C92 721 80 718 80 709 Z" fill="var(--red)" stroke={paper} strokeWidth="2" />
      <text x="150" y="702" fill={paper} fontFamily="var(--font-script)" fontSize="34" transform="rotate(-4 150 702)">
        tatran 125
      </text>
      {/* svetlý štítok na boku */}
      <path d="M336 660 L460 656 C478 657 478 708 460 710 L336 712 Z" fill={paper} stroke={ink} strokeWidth="2" />
      <path d="M346 676 L458 674 M346 694 L458 693" stroke={ink} strokeWidth="1" opacity=".35" />
      {/* vetracie štrbiny */}
      <g stroke={paper} strokeWidth="3" strokeLinecap="round">
        <line x1="482" y1="664" x2="482" y2="682" />
        <line x1="492" y1="664" x2="492" y2="684" />
        <line x1="502" y1="666" x2="502" y2="686" />
      </g>
      {/* okrúhla mriežka chladenia */}
      <circle cx="440" cy="742" r="27" fill={paper} stroke={ink} strokeWidth="2" />
      <g stroke={ink} strokeWidth="2.4">
        {[-18, -11, -4, 3, 10, 17].map((d) => {
          const w = Math.sqrt(26 * 26 - d * d);
          return <line key={d} x1={440 - w + 3} y1={742 + d} x2={440 + w - 3} y2={742 + d} />;
        })}
      </g>

      {/* dvojsedadlo s remeňom */}
      <path
        d="M206 592 L202 562 C200 542 212 532 234 532 L488 532 C508 532 514 546 512 562 L508 592 Z"
        fill="url(#stip)"
        stroke={ink}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M206 566 L510 566" stroke={paper} strokeWidth="1.5" opacity=".6" />
      <path d="M214 540 C300 536 420 536 500 540" fill="none" stroke={paper} strokeWidth="2" opacity=".45" />
      <rect x="326" y="530" width="15" height="62" fill={ink} stroke={paper} strokeWidth="1" />
      <rect x="323" y="558" width="21" height="13" fill={ink} stroke={paper} strokeWidth="1.5" />

      {/* podlaha s gumovými rebrami */}
      <path d="M518 740 L640 740 L660 764 L518 766 Z" fill={ink} />
      <g stroke={paper} strokeWidth="1" opacity=".55">
        <line x1="530" y1="748" x2="642" y2="748" />
        <line x1="530" y1="756" x2="650" y2="756" />
      </g>
      {/* pedál zadnej brzdy */}
      <path d="M596 740 L590 722" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <circle cx="589" cy="719" r="7" fill={ink} />

      {/* predné koleso */}
      <Wheel cx={836} cy={778} />

      {/* kyvná vidlica */}
      <path d="M800 652 L838 776" stroke={ink} strokeWidth="12" strokeLinecap="round" />
      <path d="M802 660 L834 764" stroke={paper} strokeWidth="2" opacity=".7" />
      <path d="M836 778 L770 772" stroke={ink} strokeWidth="7" strokeLinecap="round" />

      {/* predný stĺp riadenia a veľký blatník – svetlá farba karosérie */}
      <path
        d="M600 762 C616 700 610 640 626 590 C640 540 664 502 690 478 L716 470
           C722 520 724 560 748 588 C800 592 880 594 922 612 C936 618 934 640 916 643
           C870 641 802 641 766 652 C736 666 716 722 692 792 L640 792 C624 792 604 782 600 762 Z"
        fill={paper}
        stroke={ink}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* tieň na ľavej hrane stĺpa a na spodku blatníka */}
      <path
        d="M606 760 C620 700 616 640 630 592 C642 548 662 512 686 486 L692 500 C670 530 652 570 644 610 C636 660 640 720 628 790 L612 790 Z"
        fill="url(#hatch)"
        opacity=".8"
      />
      <path d="M766 652 C802 641 870 641 916 643 C900 652 860 652 820 656 C795 660 776 668 760 682 Z" fill="url(#hatch)" />
      <path d="M708 482 C712 530 720 566 744 594 L734 600 C712 572 702 530 700 484 Z" fill={ink} />
      {/* svetlý panel na boku stĺpa (schránka) */}
      <path d="M628 604 C632 588 658 586 664 602 L668 668 C666 690 634 692 628 674 Z" fill={paper} stroke={ink} strokeWidth="2.5" />
      <path d="M636 612 C640 600 654 600 657 610 L660 664 C658 678 640 680 636 668 Z" fill="none" stroke={ink} strokeWidth="1.2" />
      {/* lišta na blatníku */}
      <path d="M760 604 C820 606 880 610 912 622" fill="none" stroke={ink} strokeWidth="1.5" />

      {/* hlava riadenia s reflektorom */}
      <path d="M712 470 L774 464 C790 470 792 540 780 548 L738 552 C726 530 720 500 712 470 Z" fill={ink} stroke={ink} strokeWidth="2" />
      <ellipse cx="784" cy="506" rx="9" ry="38" fill={paper} stroke={ink} strokeWidth="2.5" />
      <path d="M724 478 L770 474" stroke={paper} strokeWidth="1.5" opacity=".6" />

      {/* riadidlá s rukoväťou a pákou */}
      <path d="M712 470 L646 462" stroke={ink} strokeWidth="9" strokeLinecap="round" />
      <path d="M648 462 L606 460" stroke={ink} strokeWidth="13" strokeLinecap="round" />
      <g stroke={paper} strokeWidth="1.2" opacity=".7">
        <line x1="612" y1="455" x2="612" y2="466" />
        <line x1="620" y1="455" x2="620" y2="466" />
        <line x1="628" y1="455" x2="628" y2="466" />
        <line x1="636" y1="455" x2="636" y2="466" />
      </g>
      <path d="M664 466 C650 476 630 482 614 480" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />

      {/* vysoké plexi */}
      <path
        d="M694 474 C672 420 650 340 622 214 C620 204 630 202 632 210 C652 300 690 402 730 452 L716 470 Z"
        fill={paper}
        fillOpacity=".35"
        stroke={ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M636 250 C652 320 672 380 700 430" fill="none" stroke={paper} strokeWidth="3" strokeLinecap="round" opacity=".9" />
      <path d="M662 372 C668 364 676 366 676 376 L670 392" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
