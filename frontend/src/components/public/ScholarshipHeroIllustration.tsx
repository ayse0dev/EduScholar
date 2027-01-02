import React from 'react';

/**
 * Editorial flat-vector Education & Scholarship illustration inspired by the GovServe
 * Quezon City landmark aesthetic: crisp arched sky dome, distant hills & campus skyline,
 * towering faceted Scholarship Monument crowned with golden academic torches & PH flag,
 * shaded trees, pointed foreground leaves, and a stylized QC Scholar Shuttle + scholars.
 */
export const ScholarshipHeroIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`landing-cartoon-wrap ${className}`}
      role="img"
      aria-label="Editorial vector illustration of a monumental Quezon City Education and Scholarship Hall with golden academic torches, Philippine flag, campus trees, and scholar shuttle"
    >
      <svg
        viewBox="0 0 820 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="landing-cartoon-svg"
      >
        <defs>
          {/* Crisp editorial sky dome gradient */}
          <linearGradient id="edSkyDome" x1="410" y1="68" x2="410" y2="395" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8cc4fa" />
            <stop offset="55%" stopColor="#b9dcfa" />
            <stop offset="100%" stopColor="#dff0fe" />
          </linearGradient>

          {/* Subtle horizontal feather only at far outer edges so the dome stays crisp */}
          <linearGradient id="edFadeX" x1="0" y1="0" x2="820" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="6%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="94%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id="edOuterMask">
            <rect x="0" y="0" width="820" height="500" fill="url(#edFadeX)" />
          </mask>

          <linearGradient id="edSun" x1="560" y1="110" x2="640" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffe066" />
            <stop offset="100%" stopColor="#f7b731" />
          </linearGradient>

          <linearGradient id="edLawn" x1="410" y1="366" x2="410" y2="412" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8cd470" />
            <stop offset="100%" stopColor="#58ab54" />
          </linearGradient>

          <linearGradient id="edRoad" x1="410" y1="406" x2="410" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b5e82" />
            <stop offset="100%" stopColor="#264563" />
          </linearGradient>

          <linearGradient id="edStoneLight" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fffdf7" />
            <stop offset="100%" stopColor="#ede7da" />
          </linearGradient>

          <linearGradient id="edGoldTorch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          <linearGradient id="edShuttleBody" x1="210" y1="358" x2="385" y2="420" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>

        <g mask="url(#edOuterMask)">
          {/* ===== SEMI-CIRCULAR SKY DOME ===== */}
          <path d="M136 408 C136 205 262 72 430 72 C598 72 724 205 724 408 Z" fill="url(#edSkyDome)" />

          {/* Distant Soft Mountain / Ridge Silhouette inside dome */}
          <path
            d="M148 366 L265 288 L358 334 L506 238 L675 338 L718 366 Z"
            fill="#a7d0f4"
            opacity="0.55"
          />

          {/* Big Golden Sun behind right towers */}
          <circle cx="578" cy="178" r="68" fill="url(#edSun)" />

          {/* Flat-Bottomed Editorial Clouds (left extends cleanly past the dome edge) */}
          <g>
            {/* Left overlapping cloud */}
            <path
              d="M66 218 H222 C222 204 210 194 196 194 C191 194 186 195.5 182 198 C176 181 160 169 141 169 C119 169 101 185 98 206 C81 206 66 211 66 218 Z"
              fill="#ffffff"
            />
            <path d="M66 218 H222 C220 222 214 224 206 224 H80 C72 224 67 221 66 218 Z" fill="#dbeafe" opacity="0.85" />

            {/* Lower-left small cloud */}
            <path
              d="M136 266 H244 C244 256 235 248 224 248 C220 248 216 249.5 213 251.5 C208 239 196 230 182 230 C166 230 153 242 151 257 C142 257 136 261 136 266 Z"
              fill="#ffffff"
              opacity="0.92"
            />

            {/* Right cloud cutting across lower sun */}
            <path
              d="M524 234 H696 C696 220 684 210 670 210 C665 210 660 211.5 656 214 C649 194 630 180 607 180 C582 180 562 198 559 221 C540 221 524 226 524 234 Z"
              fill="#ffffff"
            />
          </g>

          {/* Stylized Editorial Campus & City Skyline */}
          <g fill="#95bfe7" opacity="0.72">
            {/* Left cluster */}
            <rect x="172" y="290" width="32" height="82" rx="2" />
            <rect x="210" y="254" width="36" height="118" rx="2" />
            <rect x="252" y="276" width="26" height="96" rx="2" />
            <rect x="284" y="242" width="34" height="130" rx="2" />
            {/* Right cluster */}
            <rect x="536" y="264" width="32" height="108" rx="2" />
            <rect x="574" y="236" width="38" height="136" rx="2" />
            <rect x="618" y="270" width="32" height="102" rx="2" />
            <rect x="656" y="298" width="26" height="74" rx="2" />
          </g>
          {/* Crisp Skyline Windows */}
          <g fill="#dbeafe" opacity="0.85">
            <rect x="218" y="264" width="6" height="8" rx="1" />
            <rect x="231" y="264" width="6" height="8" rx="1" />
            <rect x="218" y="280" width="6" height="8" rx="1" />
            <rect x="231" y="280" width="6" height="8" rx="1" />
            <rect x="292" y="252" width="6" height="8" rx="1" />
            <rect x="305" y="252" width="6" height="8" rx="1" />
            <rect x="292" y="268" width="6" height="8" rx="1" />
            <rect x="305" y="268" width="6" height="8" rx="1" />

            <rect x="583" y="248" width="7" height="9" rx="1" />
            <rect x="598" y="248" width="7" height="9" rx="1" />
            <rect x="583" y="266" width="7" height="9" rx="1" />
            <rect x="598" y="266" width="7" height="9" rx="1" />
            <rect x="583" y="284" width="7" height="9" rx="1" />
            <rect x="598" y="284" width="7" height="9" rx="1" />
          </g>

          {/* Crisp Flying V-Birds */}
          <g stroke="#244a6e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M276 142 C281 136 286 138 289 144 C293 137 299 135 305 140" />
            <path d="M312 118 C316 113 320 115 322 120 C325 114 330 112 335 116" />
            <path d="M318 156 C321 152 325 153 327 157 C330 152 334 151 338 154" />
            <path d="M582 96 C587 90 593 92 596 98 C600 91 607 89 613 94" />
          </g>

          {/* ===== CENTERPIECE: MONUMENTAL QC EDUCATION & SCHOLARSHIP HALL (3-Pylon Landmark Vibe) ===== */}
          <g>
            {/* Left Academic Pylon */}
            <g transform="translate(332, 92)">
              {/* Golden Winged Wisdom / Scholar Torch Finial */}
              <path d="M18 0 L24 22 L30 0 L38 6 L34 32 H14 L10 6 Z" fill="url(#edGoldTorch)" />
              <circle cx="24" cy="10" r="5" fill="#fde047" />
              {/* Tapered Cream Stone Shaft */}
              <polygon points="8,32 40,32 46,232 2,232" fill="url(#edStoneLight)" />
              <polygon points="24,32 40,32 46,232 24,232" fill="#e5dfd2" />
              {/* Vertical Architectural Flutes */}
              <path d="M15 44 V224 M24 44 V224 M33 44 V224" stroke="#cfc7b8" strokeWidth="1.8" />
              {/* Horizontal Stone Bands */}
              <rect x="6" y="88" width="36" height="5" fill="#d8d1c3" />
              <rect x="5" y="138" width="38" height="5" fill="#d8d1c3" />
            </g>

            {/* Right Academic Pylon */}
            <g transform="translate(466, 92)">
              <path d="M18 0 L24 22 L30 0 L38 6 L34 32 H14 L10 6 Z" fill="url(#edGoldTorch)" />
              <circle cx="24" cy="10" r="5" fill="#fde047" />
              <polygon points="8,32 40,32 46,232 2,232" fill="url(#edStoneLight)" />
              <polygon points="24,32 40,32 46,232 24,232" fill="#e5dfd2" />
              <path d="M15 44 V224 M24 44 V224 M33 44 V224" stroke="#cfc7b8" strokeWidth="1.8" />
              <rect x="6" y="88" width="36" height="5" fill="#d8d1c3" />
              <rect x="5" y="138" width="38" height="5" fill="#d8d1c3" />
            </g>

            {/* Center Tallest Academic Pylon (with Graduation Cap Emblem + PH Flag) */}
            <g transform="translate(396, 68)">
              {/* Tall Golden Scholar Crest & Laurel Finial */}
              <path d="M21 0 L27 24 L33 0 L43 8 L38 36 H16 L11 8 Z" fill="url(#edGoldTorch)" />
              <circle cx="27" cy="11" r="6" fill="#fde047" />
              {/* Tapered Cream Stone Shaft */}
              <polygon points="8,36 46,36 53,248 1,248" fill="#fffdf8" />
              <polygon points="27,36 46,36 53,248 27,248" fill="#ebe5d8" />
              <path d="M17 48 V240 M27 48 V240 M37 48 V240" stroke="#d5cdbf" strokeWidth="1.8" />
              <rect x="6" y="96" width="42" height="5" fill="#d8d1c3" />
              <rect x="4" y="148" width="46" height="5" fill="#d8d1c3" />

              {/* Iconic Graduation Cap Crest Above Flag */}
              <g transform="translate(27, 68)">
                <path d="M-16 0 L0 -8 L16 0 L0 8 Z" fill="#0f2c59" />
                <path d="M-8 4 V9 C-8 12 8 12 8 9 V4 L0 8 Z" fill="#1870d5" />
                <path d="M13 1 V11" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="13" cy="12" r="2" fill="#f59e0b" />
              </g>

              {/* Vertical Philippine Flag Banner Centered on Monument */}
              <g transform="translate(13, 108)">
                <polygon points="0,0 28,0 28,96 14,82 0,96" fill="#ffffff" />
                <polygon points="0,0 14,0 14,82 0,96" fill="#1d4ed8" />
                <polygon points="14,0 28,0 28,96 14,82" fill="#dc2626" />
                <polygon points="0,0 28,0 14,32" fill="#ffffff" />
                <circle cx="14" cy="14" r="4.5" fill="#facc15" />
              </g>
            </g>

            {/* Monumental Stepped Campus Base & Portico */}
            {/* Curved Side Academic Wings */}
            <path d="M294 316 L350 300 V356 H294 Z" fill="#4f6d8f" />
            <path d="M552 316 L496 300 V356 H552 Z" fill="#3a5678" />
            <path d="M294 316 L350 300 V308 L294 324 Z" fill="#9fb7d0" />
            <path d="M552 316 L496 300 V308 L552 324 Z" fill="#829ebb" />

            {/* Central Stone Portico & Grand Entrance */}
            <polygon points="354,288 492,288 504,358 342,358" fill="#efe9dc" />
            <polygon points="423,288 492,288 504,358 423,358" fill="#dfd7c6" />
            {/* Inner Archway Frame */}
            <rect x="378" y="302" width="90" height="56" rx="2" fill="#f8f4eb" stroke="#c8bfae" strokeWidth="2" />
            <rect x="394" y="314" width="58" height="44" fill="#143258" />
            {/* Steps */}
            <rect x="330" y="356" width="186" height="7" fill="#e5dfd2" />
            <rect x="316" y="363" width="214" height="8" fill="#cbc3b4" />
          </g>

          {/* ===== GRASS LAWN & SHADED MULTI-TONE TREES ===== */}
          <rect x="44" y="368" width="732" height="42" fill="url(#edLawn)" />

          {/* Left Trees (Darker back canopy + brighter front highlight + slim dark trunks) */}
          <g>
            {/* Far left */}
            <rect x="148" y="330" width="6" height="44" fill="#1e463a" />
            <circle cx="151" cy="306" r="34" fill="#2d7a55" />
            <circle cx="144" cy="298" r="22" fill="#59b874" />

            {/* Mid left 1 */}
            <rect x="206" y="318" width="7" height="58" fill="#1e463a" />
            <circle cx="209" cy="294" r="38" fill="#3a9262" />
            <circle cx="200" cy="286" r="25" fill="#6ac77d" />

            {/* Mid left 2 */}
            <rect x="266" y="328" width="6" height="46" fill="#1e463a" />
            <circle cx="269" cy="308" r="30" fill="#2d7a55" />
            <circle cx="262" cy="302" r="19" fill="#59b874" />

            {/* Right Trees */}
            <rect x="572" y="326" width="6" height="48" fill="#1e463a" />
            <circle cx="575" cy="304" r="32" fill="#2d7a55" />
            <circle cx="568" cy="298" r="20" fill="#59b874" />

            <rect x="630" y="314" width="7" height="62" fill="#1e463a" />
            <circle cx="633" cy="290" r="40" fill="#3a9262" />
            <circle cx="624" cy="282" r="26" fill="#6ac77d" />

            <rect x="688" y="332" width="6" height="42" fill="#1e463a" />
            <circle cx="691" cy="312" r="30" fill="#26684a" />
          </g>

          {/* ===== CAMPUS ROAD ===== */}
          <rect x="40" y="406" width="740" height="52" fill="url(#edRoad)" />
          <path d="M56 432 H764" stroke="#85a8ca" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="34 26" strokeLinecap="round" />

          {/* ===== FOREGROUND SCHOLAR SHUTTLE & SCHOLARS WITH BOOKS/GRAD CAPS ===== */}
          {/* Stylized Editorial QC Scholar Shuttle (matching the jeepney energy & crisp proportions) */}
          <g transform="translate(238, 352)">
            <ellipse cx="86" cy="70" rx="82" ry="6" fill="#12273c" fillOpacity="0.35" />
            {/* Roof Rack + Tiny Mortarboard Crest */}
            <rect x="14" y="6" width="114" height="7" rx="3.5" fill="#fef3c7" />
            <g transform="translate(68, 2)">
              <path d="M-12 2 L0 -3 L12 2 L0 7 Z" fill="#0f2c59" />
              <rect x="-6" y="4" width="12" height="4" rx="1" fill="#1870d5" />
            </g>
            {/* Main Cab & Body */}
            <path
              d="M8 20 C8 14 13 11 19 11 H134 C142 11 148 15 152 22 L166 44 C170 49 172 54 172 59 V63 C172 67 169 69 164 69 H14 C10 69 8 66 8 61 Z"
              fill="url(#edShuttleBody)"
            />
            {/* Yellow & White Signature Stripes */}
            <rect x="8" y="47" width="164" height="6" fill="#fbbf24" />
            <rect x="8" y="55" width="164" height="4" fill="#fef08a" />
            {/* Passenger Windows */}
            <g fill="#dff0fe">
              <rect x="16" y="18" width="18" height="17" rx="2" />
              <rect x="38" y="18" width="18" height="17" rx="2" />
              <rect x="60" y="18" width="18" height="17" rx="2" />
              <rect x="82" y="18" width="18" height="17" rx="2" />
              <rect x="104" y="18" width="18" height="17" rx="2" />
              <path d="M126 18 H141 L151 35 H126 Z" />
            </g>
            {/* Front Bumper & Headlight */}
            <rect x="164" y="51" width="9" height="6" rx="2" fill="#fef08a" />
            <rect x="158" y="62" width="16" height="5" rx="2.5" fill="#e2e8f0" />
            {/* Wheels */}
            <circle cx="42" cy="68" r="12" fill="#182436" stroke="#f8fafc" strokeWidth="3" />
            <circle cx="42" cy="68" r="5" fill="#94a3b8" />
            <circle cx="136" cy="68" r="12" fill="#182436" stroke="#f8fafc" strokeWidth="3" />
            <circle cx="136" cy="68" r="5" fill="#94a3b8" />
          </g>

          {/* Right Plaza: Two Scholars Holding Diploma Scroll + Books & Oversized Scholarship Crest */}
          <g transform="translate(466, 336)">
            <ellipse cx="44" cy="70" rx="40" ry="5" fill="#12273c" fillOpacity="0.25" />
            {/* Scholar 1 (Graduating student in blue toga/sash) */}
            <rect x="10" y="42" width="6" height="24" rx="3" fill="#0f2c59" />
            <rect x="20" y="42" width="6" height="24" rx="3" fill="#0f2c59" />
            <rect x="7" y="18" width="22" height="26" rx="7" fill="#1870d5" />
            <path d="M11 19 L25 41" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="18" cy="10" r="8" fill="#fed7aa" />
            <path d="M7 4 L18 -1 L29 4 L18 9 Z" fill="#0f2c59" />
            <path d="M27 5 V12" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
            {/* Diploma scroll */}
            <rect x="28" y="24" width="16" height="5" rx="2.5" transform="rotate(-22 28 24)" fill="#ffffff" />
            <rect x="34" y="23" width="3" height="6" transform="rotate(-22 34 23)" fill="#f59e0b" />

            {/* Stack of Books + Gold Verified Scholar Seal */}
            <g transform="translate(52, 26)">
              <rect x="0" y="28" width="52" height="11" rx="3" fill="#1d4ed8" />
              <rect x="5" y="30" width="42" height="7" rx="1.5" fill="#eff6ff" />
              <rect x="4" y="17" width="46" height="11" rx="3" fill="#059669" />
              <rect x="9" y="19" width="36" height="7" rx="1.5" fill="#ecfdf5" />
              <circle cx="48" cy="24" r="10" fill="#fbbf24" stroke="#ffffff" strokeWidth="2" />
              <path d="M44 24 L47 27 L52.5 21.5" stroke="#0f2c59" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>

          {/* ===== FOREGROUND DEEP EMERALD BUSHES & SHARP BOTANICAL LEAVES (Tucks behind dock) ===== */}
          <g>
            {/* Left bush cluster */}
            <path d="M46 472 C52 424 94 398 144 406 C174 374 226 382 248 418 C272 412 296 428 300 472 Z" fill="#174d44" />
            <path d="M72 472 C84 438 118 424 152 436 C172 412 214 418 228 450 L248 472 Z" fill="#206357" />
            {/* Right bush cluster */}
            <path d="M490 472 C504 426 544 412 574 426 C600 382 658 372 692 406 C734 396 768 424 776 472 Z" fill="#174d44" />
            <path d="M524 472 C540 438 574 432 602 444 C626 410 676 414 700 448 L724 472 Z" fill="#206357" />

            {/* Crisp Pointed Green Leaf Clusters */}
            <g fill="#5cb86d">
              {/* Left leaves */}
              <path d="M188 458 C174 436 164 416 178 408 C190 420 198 440 188 458 Z" />
              <path d="M196 458 C198 432 212 412 226 418 C218 436 208 450 196 458 Z" />
              <path d="M174 462 C152 448 140 434 152 424 C166 432 178 446 174 462 Z" />

              {/* Right leaves */}
              <path d="M542 456 C528 434 518 414 532 406 C544 418 552 438 542 456 Z" />
              <path d="M550 456 C552 430 566 410 580 416 C572 434 562 448 550 456 Z" />
              <path d="M562 458 C578 444 592 432 600 442 C588 454 574 460 562 458 Z" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
