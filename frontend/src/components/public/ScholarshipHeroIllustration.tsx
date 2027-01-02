import React from 'react';

/**
 * Large, open flat-vector Education & Scholarship illustration modeled after GovServe DRRM's
 * composition: tall landmark on the left, modern Scholarship Center with waving PH flag,
 * scholar shuttle, students receiving grants, and feathered horizon that tucks behind the dock.
 */
export const ScholarshipHeroIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`landing-cartoon-wrap ${className}`}
      role="img"
      aria-label="Illustration of the Quezon City Scholarship Center with Philippine flag, academic clock tower, campus shuttle, and students receiving scholarship awards"
    >
      <svg
        viewBox="0 0 760 470"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="landing-cartoon-svg"
      >
        <defs>
          {/* Large arched sky dome behind the center */}
          <radialGradient id="eduDomeSky" cx="52%" cy="62%" r="48%">
            <stop offset="0%" stopColor="#9ed0fc" stopOpacity="0.92" />
            <stop offset="68%" stopColor="#c9e5ff" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#e8f3ff" stopOpacity="0" />
          </radialGradient>

          {/* Horizontal edge feather mask so left/right edges dissolve smoothly into the hero */}
          <linearGradient id="eduEdgeFadeX" x1="0" y1="0" x2="760" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="8%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="92%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <mask id="eduHorizonMask">
            <rect x="0" y="0" width="760" height="470" fill="url(#eduEdgeFadeX)" />
          </mask>

          <linearGradient id="eduSunGrad" x1="510" y1="115" x2="600" y2="225" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id="eduLawnGrad" x1="380" y1="318" x2="380" y2="370" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a7d792" />
            <stop offset="100%" stopColor="#77be66" />
          </linearGradient>

          <linearGradient id="eduRoadGrad" x1="380" y1="364" x2="380" y2="418" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#52647a" />
            <stop offset="100%" stopColor="#3c4c60" />
          </linearGradient>

          <linearGradient id="eduShuttleGrad" x1="175" y1="318" x2="335" y2="384" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        <g mask="url(#eduHorizonMask)">
          {/* Soft Sky Dome */}
          <path d="M125 335 C125 170 245 78 395 78 C545 78 655 170 655 335 Z" fill="url(#eduDomeSky)" />

          {/* Big Warm Golden Sun peeking behind upper-right of the building */}
          <circle cx="536" cy="176" r="64" fill="url(#eduSunGrad)" />

          {/* Soft Skyline Silhouettes */}
          <g fill="#b4cce4" opacity="0.72">
            <rect x="148" y="216" width="32" height="118" rx="3" />
            <rect x="186" y="246" width="24" height="88" rx="3" />
            <rect x="216" y="198" width="36" height="136" rx="3" />
            <rect x="530" y="206" width="34" height="128" rx="3" />
            <rect x="570" y="178" width="40" height="156" rx="3" />
            <rect x="616" y="226" width="30" height="108" rx="3" />
          </g>
          {/* Skyline Window Grid */}
          <g fill="#e3effc" opacity="0.88">
            <rect x="223" y="210" width="7" height="9" rx="1" />
            <rect x="237" y="210" width="7" height="9" rx="1" />
            <rect x="223" y="226" width="7" height="9" rx="1" />
            <rect x="237" y="226" width="7" height="9" rx="1" />
            <rect x="578" y="192" width="8" height="10" rx="1" />
            <rect x="594" y="192" width="8" height="10" rx="1" />
            <rect x="578" y="210" width="8" height="10" rx="1" />
            <rect x="594" y="210" width="8" height="10" rx="1" />
            <rect x="578" y="228" width="8" height="10" rx="1" />
            <rect x="594" y="228" width="8" height="10" rx="1" />
          </g>

          {/* Fluffy Clouds */}
          <g fill="#ffffff" fillOpacity="0.95">
            <path d="M84 188c0-10 8-18 18-18 3.2 0 6.2.8 8.8 2.2C115 162 124 156 135 156c14 0 25.5 11 26 24.8 8.4 1.3 14.8 8.6 14.8 17.4 0 9.8-7.9 17.8-17.8 17.8H102c-9.9 0-18-8-18-18z" />
            <path d="M270 132c0-6.5 5.2-11.8 11.8-11.8 2.1 0 4 .5 5.8 1.5 2.7-6 8.8-10.2 15.8-10.2 9.4 0 17.2 7.4 17.6 16.8 5.8.9 10.2 5.9 10.2 12 0 6.7-5.4 12.2-12.2 12.2h-37c-6.6 0-12-5.4-12-12z" />
            <path d="M585 166c0-7.5 6-13.5 13.5-13.5 2.4 0 4.6.6 6.5 1.7 3-6.8 9.8-11.5 17.7-11.5 10.6 0 19.3 8.4 19.7 18.9 6.5 1 11.4 6.6 11.4 13.4 0 7.5-6.1 13.5-13.6 13.5h-41.7c-7.5 0-13.5-6-13.5-13.5z" />
          </g>

          {/* Flying Birds */}
          <g stroke="#1e3a5f" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.82">
            <path d="M276 96c4.5-5.5 10.5-5.5 15 0 4.5-5.5 10.5-5.5 15 0" />
            <path d="M322 108c4-4.5 9-4.5 13 0 4-4.5 9-4.5 13 0" />
            <path d="M612 96c4.5-5.5 10.5-5.5 15 0 4.5-5.5 10.5-5.5 15 0" />
          </g>

          {/* ===== LEFT LANDMARK: ACADEMIC CLOCK & BEACON TOWER (balances DRRM tower) ===== */}
          <g transform="translate(154, 114)">
            {/* Tower Beacon Waves (Digital E-Scholar Hub signal) */}
            <circle cx="38" cy="14" r="6" fill="#1870d5" />
            <path d="M23 4 C16 10 16 18 23 24" stroke="#1870d5" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M14 -3 C4 7 4 21 14 31" stroke="#3b82f6" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M53 4 C60 10 60 18 53 24" stroke="#1870d5" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M62 -3 C72 7 72 21 62 31" stroke="#3b82f6" strokeWidth="3.2" strokeLinecap="round" />
            {/* Tower Spire & Structure */}
            <path d="M38 22 L12 222 M38 22 L64 222" stroke="#0f2c59" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M32 64 H44 M27 98 H49 M22 136 H54 M17 176 H59 M13 214 H63" stroke="#1870d5" strokeWidth="3" strokeLinecap="round" />
            <path d="M32 64 L49 98 M44 64 L27 98 M27 98 L54 136 M49 98 L22 136 M22 136 L59 176 M54 136 L17 176 M17 176 L63 214 M59 176 L13 214" stroke="#1870d5" strokeWidth="2.4" />
            {/* Clock Emblem inside Tower */}
            <circle cx="38" cy="118" r="14" fill="#ffffff" stroke="#0f2c59" strokeWidth="3" />
            <path d="M38 118 V110 M38 118 L44 118" stroke="#1870d5" strokeWidth="2.2" strokeLinecap="round" />
          </g>

          {/* ===== CENTERPIECE: MODERN QC SCHOLARSHIP CENTER ===== */}
          {/* Flagpole & Waving Philippine Flag */}
          <rect x="424" y="82" width="4" height="92" rx="2" fill="#64748b" />
          <circle cx="426" cy="80" r="5.5" fill="#facc15" />
          <g transform="translate(428, 86)">
            <path d="M0 0 C22 -5 44 6 66 0 V42 C44 48 22 37 0 42 Z" fill="#ffffff" />
            <path d="M0 0 C22 -5 44 6 66 0 V21 C44 27 22 16 0 21 Z" fill="#1d4ed8" />
            <path d="M0 21 C22 16 44 27 66 21 V42 C44 48 22 37 0 42 Z" fill="#dc2626" />
            <polygon points="0,0 28,21 0,42" fill="#ffffff" />
            <circle cx="10" cy="21" r="4.5" fill="#facc15" />
          </g>

          {/* Upper Center Penthouse */}
          <rect x="352" y="172" width="152" height="62" rx="4" fill="#f8fafc" />
          <rect x="344" y="166" width="168" height="10" rx="3" fill="#1d4ed8" />
          {/* Penthouse Windows + Scholar Crest Shield */}
          <rect x="370" y="188" width="22" height="28" rx="3" fill="#60a5fa" />
          <rect x="464" y="188" width="22" height="28" rx="3" fill="#60a5fa" />
          <g transform="translate(428, 202)">
            <path d="M-16 -14 H16 V2 C16 14 0 22 0 22 C0 22 -16 14 -16 2 Z" fill="#1870d5" />
            {/* Graduation cap inside shield */}
            <path d="M-10 -2 L0 -7 L10 -2 L0 3 Z" fill="#ffffff" />
            <path d="M-5 1 V5 C-5 7 5 7 5 5 V1 L0 3.5 Z" fill="#dbeafe" />
          </g>

          {/* Main Scholarship Hall Body */}
          <rect x="292" y="232" width="272" height="114" rx="4" fill="#ffffff" />
          <rect x="282" y="226" width="292" height="11" rx="3" fill="#1d4ed8" />

          {/* Classroom / Office Windows */}
          <g fill="#7cb6fa">
            <rect x="312" y="248" width="22" height="26" rx="2" />
            <rect x="344" y="248" width="22" height="26" rx="2" />
            <rect x="312" y="284" width="22" height="26" rx="2" />
            <rect x="344" y="284" width="22" height="26" rx="2" />

            <rect x="490" y="248" width="22" height="26" rx="2" />
            <rect x="522" y="248" width="22" height="26" rx="2" />
            <rect x="490" y="284" width="22" height="26" rx="2" />
            <rect x="522" y="284" width="22" height="26" rx="2" />
          </g>
          {/* Window Highlights */}
          <g fill="#dbeafe" opacity="0.8">
            <rect x="316" y="252" width="6" height="18" rx="1" />
            <rect x="348" y="252" width="6" height="18" rx="1" />
            <rect x="494" y="252" width="6" height="18" rx="1" />
            <rect x="526" y="252" width="6" height="18" rx="1" />
          </g>

          {/* Warm Amber Entrance Awning & Glass Double Doors */}
          <path d="M376 266 L384 252 H472 L480 266 Z" fill="#f59e0b" />
          <rect x="390" y="266" width="76" height="72" fill="#0f2c59" />
          <rect x="396" y="272" width="30" height="66" rx="2" fill="#60a5fa" />
          <rect x="430" y="272" width="30" height="66" rx="2" fill="#60a5fa" />
          <rect x="380" y="338" width="96" height="8" rx="2" fill="#cbd5e1" />

          {/* Green Campus Lawn Strip */}
          <rect x="0" y="324" width="760" height="46" fill="url(#eduLawnGrad)" />

          {/* Campus Trees Left & Right */}
          <g>
            {/* Left Trees */}
            <rect x="92" y="294" width="6" height="42" fill="#78350f" />
            <circle cx="95" cy="274" r="30" fill="#4aa366" />
            <circle cx="88" cy="268" r="18" fill="#6bc484" />

            <rect x="136" y="302" width="5" height="36" fill="#78350f" />
            <circle cx="138" cy="288" r="24" fill="#3d8b56" />

            <rect x="174" y="306" width="5" height="32" fill="#78350f" />
            <circle cx="176" cy="296" r="20" fill="#5eb978" />

            {/* Right Trees */}
            <rect x="652" y="294" width="6" height="44" fill="#78350f" />
            <circle cx="655" cy="274" r="30" fill="#4aa366" />
            <circle cx="648" cy="268" r="18" fill="#6bc484" />

            <rect x="696" y="304" width="5" height="34" fill="#78350f" />
            <circle cx="698" cy="292" r="22" fill="#3d8b56" />
          </g>

          {/* Green Verified Scholar / Campus Signpost (echoing DRRM green badge sign) */}
          <g transform="translate(592, 246)">
            <rect x="20" y="38" width="5" height="58" fill="#475569" />
            <rect x="0" y="0" width="44" height="44" rx="8" fill="#15803d" stroke="#ffffff" strokeWidth="2.5" />
            {/* Graduation cap icon inside sign */}
            <path d="M9 20 L22 13 L35 20 L22 27 Z" fill="#ffffff" />
            <path d="M15 24 V30 C15 33 29 33 29 30 V24 L22 27.5 Z" fill="#dcfce7" />
            <path d="M32 21 V30" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Students & Scholarship Officer on Right Lawn */}
          <g transform="translate(486, 294)">
            {/* Officer / Coordinator with Gold Cap */}
            <rect x="8" y="36" width="6" height="18" rx="3" fill="#0f2c59" />
            <rect x="16" y="36" width="6" height="18" rx="3" fill="#0f2c59" />
            <rect x="6" y="16" width="18" height="22" rx="6" fill="#f97316" />
            <circle cx="15" cy="8" r="7.5" fill="#fed7aa" />
            <path d="M7 6 H23 L21 2 H9 Z" fill="#facc15" />

            {/* Stack of Scholarship Kits / Books */}
            <rect x="28" y="36" width="18" height="12" rx="2" fill="#d97706" />
            <rect x="48" y="36" width="18" height="12" rx="2" fill="#f59e0b" />
            <rect x="38" y="23" width="18" height="12" rx="2" fill="#fbbf24" />

            {/* Two Smiling Scholars */}
            <g transform="translate(76, 4)">
              <rect x="6" y="32" width="5" height="18" rx="2.5" fill="#1e293b" />
              <rect x="14" y="32" width="5" height="18" rx="2.5" fill="#1e293b" />
              <rect x="4" y="13" width="17" height="21" rx="6" fill="#6366f1" />
              <circle cx="12.5" cy="6" r="7" fill="#a16207" />
              {/* Tiny grad cap */}
              <path d="M4 1 L12.5 -3 L21 1 L12.5 5 Z" fill="#0f2c59" />
            </g>
            <g transform="translate(100, 14)">
              <rect x="4" y="24" width="4.5" height="14" rx="2.2" fill="#1e293b" />
              <rect x="11" y="24" width="4.5" height="14" rx="2.2" fill="#1e293b" />
              <rect x="3" y="10" width="14" height="16" rx="5" fill="#ec4899" />
              <circle cx="10" cy="4.5" r="5.5" fill="#a16207" />
            </g>
          </g>

          {/* Horizontal Campus Road */}
          <rect x="0" y="362" width="760" height="58" fill="url(#eduRoadGrad)" />
          <path d="M18 392 H742" stroke="#cbd5e1" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="24 22" strokeLinecap="round" />

          {/* Foreground Dark Green Ground & Decorative Leaves (tucks under dock) */}
          <rect x="0" y="414" width="760" height="56" fill="#14532d" />
          <g fill="#22c55e" opacity="0.68">
            <path d="M84 426 C68 408 58 392 70 384 C82 394 92 410 84 426 Z" />
            <path d="M92 426 C94 404 106 390 118 394 C112 408 104 420 92 426 Z" />
            <path d="M552 426 C538 408 532 392 544 386 C556 396 560 412 552 426 Z" />
            <path d="M564 426 C566 404 578 390 590 394 C584 408 576 420 564 426 Z" />
          </g>

          {/* Vibrant QC SCHOLAR Campus Shuttle on Road */}
          <g transform="translate(186, 314)">
            <ellipse cx="82" cy="70" rx="78" ry="6" fill="#0f172a" fillOpacity="0.28" />
            {/* Roof Light */}
            <rect x="108" y="4" width="22" height="8" rx="4" fill="#38bdf8" />
            {/* Body */}
            <path d="M10 20 C10 14 15 10 21 10 H122 C131 10 138 14 143 22 L156 44 C159 48 160 53 160 58 V62 C160 66 157 68 152 68 H16 C12 68 10 65 10 60 Z" fill="url(#eduShuttleGrad)" />
            {/* Civic Blue Stripe & Label */}
            <rect x="10" y="48" width="150" height="8" fill="#1870d5" />
            <text x="64" y="42" textAnchor="middle" fill="#ffffff" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="13" letterSpacing="1.2">
              SCHOLAR
            </text>
            {/* Windows */}
            <rect x="18" y="16" width="24" height="14" rx="3" fill="#e0f2fe" />
            <rect x="47" y="16" width="24" height="14" rx="3" fill="#e0f2fe" />
            <rect x="76" y="16" width="24" height="14" rx="3" fill="#e0f2fe" />
            <path d="M106 16 H125 L136 30 H106 Z" fill="#e0f2fe" />
            {/* Headlight */}
            <rect x="152" y="54" width="8" height="6" rx="2" fill="#fef08a" />
            {/* Wheels */}
            <circle cx="44" cy="68" r="12" fill="#0f172a" stroke="#e2e8f0" strokeWidth="3" />
            <circle cx="44" cy="68" r="4.5" fill="#cbd5e1" />
            <circle cx="126" cy="68" r="12" fill="#0f172a" stroke="#e2e8f0" strokeWidth="3" />
            <circle cx="126" cy="68" r="4.5" fill="#cbd5e1" />
          </g>
        </g>
      </svg>
    </div>
  );
};
