import React from 'react';

/**
 * Open, borderless flat-vector cartoon illustration aligned with Education & Scholarship Management.
 * Uses soft radial sky and feathered ground gradients so it sits directly on the hero background
 * without a hard card frame or clipped box edges.
 */
export const ScholarshipHeroIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`landing-cartoon-wrap ${className}`}
      role="img"
      aria-label="Illustration of a Quezon City scholarship campus building, graduation cap, books, and scholars under a sunny sky"
    >
      <svg
        viewBox="28 24 584 394"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="landing-cartoon-svg"
      >
        <defs>
          {/* Soft feathered sky halo that dissolves naturally into the page background */}
          <radialGradient id="eduSkyAura" cx="50%" cy="46%" r="48%">
            <stop offset="0%" stopColor="#8dc9fc" stopOpacity="0.88" />
            <stop offset="56%" stopColor="#bfe2ff" stopOpacity="0.62" />
            <stop offset="82%" stopColor="#e3f2ff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#e3f2ff" stopOpacity="0" />
          </radialGradient>

          {/* Soft golden sun glow */}
          <radialGradient id="eduSunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.55" />
            <stop offset="65%" stopColor="#fef08a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="eduSunGrad" x1="425" y1="80" x2="495" y2="164" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id="eduRoofGrad" x1="320" y1="104" x2="320" y2="195" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f2c59" />
            <stop offset="100%" stopColor="#1870d5" />
          </linearGradient>

          <linearGradient id="eduFacadeGrad" x1="320" y1="185" x2="320" y2="360" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e6edf6" />
          </linearGradient>

          <linearGradient id="eduBusGrad" x1="145" y1="336" x2="290" y2="388" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Feathered horizontal & bottom mask for skyline + campus road so edges never look boxy */}
          <linearGradient id="eduSidewalkGrad" x1="40" y1="358" x2="600" y2="358" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0" />
            <stop offset="14%" stopColor="#94a3b8" stopOpacity="0.72" />
            <stop offset="86%" stopColor="#94a3b8" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="eduRoadGrad" x1="32" y1="370" x2="608" y2="370" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" stopOpacity="0" />
            <stop offset="13%" stopColor="#475569" stopOpacity="0.88" />
            <stop offset="87%" stopColor="#475569" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#475569" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="eduRoadBottomSoft" x1="320" y1="370" x2="320" y2="416" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" stopOpacity="0.9" />
            <stop offset="68%" stopColor="#334155" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#334155" stopOpacity="0" />
          </linearGradient>

          <mask id="eduRoadMask">
            <rect x="30" y="366" width="580" height="52" fill="url(#eduRoadGrad)" />
          </mask>

          <linearGradient id="eduSkylineFade" x1="320" y1="184" x2="320" y2="358" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9ec5eb" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#9ec5eb" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* Soft feathered daytime sky halo (no hard arch border) */}
        <ellipse cx="320" cy="212" rx="286" ry="200" fill="url(#eduSkyAura)" />

        {/* Sun & gentle feathered glow */}
        <circle cx="462" cy="126" r="76" fill="url(#eduSunGlow)" />
        <circle cx="462" cy="126" r="40" fill="url(#eduSunGrad)" />

        {/* Soft City & University Skyline Silhouettes */}
        <g fill="url(#eduSkylineFade)">
          <rect x="92" y="242" width="24" height="114" rx="4" opacity="0.48" />
          <rect x="122" y="216" width="28" height="140" rx="4" opacity="0.72" />
          <rect x="156" y="190" width="32" height="166" rx="4" opacity="0.85" />
          <rect x="194" y="236" width="26" height="120" rx="4" opacity="0.75" />

          <rect x="424" y="224" width="28" height="132" rx="4" opacity="0.75" />
          <rect x="458" y="186" width="36" height="170" rx="4" opacity="0.85" />
          <rect x="500" y="216" width="30" height="140" rx="4" opacity="0.65" />
          <rect x="536" y="248" width="22" height="108" rx="4" opacity="0.42" />
        </g>

        {/* Subtle Skyline Windows */}
        <g fill="#e6f2ff" opacity="0.78">
          <rect x="163" y="203" width="6" height="8" rx="1.5" />
          <rect x="175" y="203" width="6" height="8" rx="1.5" />
          <rect x="163" y="219" width="6" height="8" rx="1.5" />
          <rect x="175" y="219" width="6" height="8" rx="1.5" />
          <rect x="466" y="199" width="7" height="9" rx="1.5" />
          <rect x="480" y="199" width="7" height="9" rx="1.5" />
          <rect x="466" y="216" width="7" height="9" rx="1.5" />
          <rect x="480" y="216" width="7" height="9" rx="1.5" />
        </g>

        {/* Fluffy Flat Clouds */}
        <g fill="#ffffff" fillOpacity="0.94">
          <path d="M126 154c0-10 8-18 18-18 3 0 6 .8 8.6 2.2C156.5 129 165.5 123 176 123c14 0 25.5 11 26 24.8 8.5 1.3 15 8.7 15 17.6 0 9.8-8 17.6-17.8 17.6H143c-9.4 0-17-7.6-17-17 0-4.6 1.8-8.8 4.8-11.8z" />
          <path d="M382 174c0-7.5 6-13.5 13.5-13.5 2.4 0 4.6.6 6.5 1.7 3-6.8 9.8-11.5 17.7-11.5 10.6 0 19.3 8.4 19.7 18.9 6.5 1 11.4 6.6 11.4 13.4 0 7.5-6.1 13.5-13.6 13.5h-41.7c-7.5 0-13.5-6-13.5-13.5z" />
          <path d="M234 98c0-6 5-11 11-11 2 0 3.9.5 5.4 1.4 2.4-5.4 7.8-9.2 14.1-9.2 8.4 0 15.3 6.7 15.7 15 5.2.8 9.2 5.3 9.2 10.8 0 6.1-4.9 11-11 11h-33.4c-6.1 0-11-4.9-11-11z" fillOpacity="0.76" />
        </g>

        {/* Flying Birds */}
        <g stroke="#0f2c59" strokeWidth="2.1" strokeLinecap="round" fill="none" opacity="0.68">
          <path d="M202 106c4-5 9-5 13 0 4-5 9-5 13 0" />
          <path d="M224 84c3-4 7-4 10 0 3-4 7-4 10 0" />
          <path d="M474 88c3.5-4.5 8-4.5 11.5 0 3.5-4.5 8-4.5 11.5 0" />
        </g>

        {/* ===== CENTERPIECE: QUEZON CITY ACADEMIC & SCHOLARSHIP HALL ===== */}
        <rect x="198" y="230" width="244" height="130" rx="4" fill="#cbd5e1" />
        <rect x="202" y="234" width="236" height="126" rx="3" fill="url(#eduFacadeGrad)" />
        <rect x="193" y="224" width="254" height="12" rx="4" fill="#0f2c59" />

        {/* Wing Windows */}
        <g fill="#3b82f6">
          <rect x="214" y="252" width="16" height="26" rx="8" />
          <rect x="238" y="252" width="16" height="26" rx="8" />
          <rect x="214" y="290" width="16" height="26" rx="8" />
          <rect x="238" y="290" width="16" height="26" rx="8" />

          <rect x="386" y="252" width="16" height="26" rx="8" />
          <rect x="410" y="252" width="16" height="26" rx="8" />
          <rect x="386" y="290" width="16" height="26" rx="8" />
          <rect x="410" y="290" width="16" height="26" rx="8" />
        </g>
        <g fill="#bfdbfe" opacity="0.82">
          <rect x="217" y="256" width="5" height="18" rx="2.5" />
          <rect x="241" y="256" width="5" height="18" rx="2.5" />
          <rect x="389" y="256" width="5" height="18" rx="2.5" />
          <rect x="413" y="256" width="5" height="18" rx="2.5" />
        </g>

        {/* Central Clocktower / Academic Cupola */}
        <rect x="285" y="130" width="70" height="72" rx="4" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M278 132 L320 90 L362 132 Z" fill="url(#eduRoofGrad)" />
        <rect x="318.5" y="66" width="3" height="26" fill="#f59e0b" />
        <circle cx="320" cy="64" r="7" fill="#f1c40f" stroke="#d97706" strokeWidth="1.5" />
        <circle cx="320" cy="158" r="18" fill="#ffffff" stroke="#0f2c59" strokeWidth="3.5" />
        <circle cx="320" cy="158" r="2.2" fill="#0f2c59" />
        <path d="M320 158 L320 147 M320 158 L328 158" stroke="#0f2c59" strokeWidth="2.2" strokeLinecap="round" />

        {/* Main Central Portico */}
        <rect x="256" y="196" width="128" height="164" fill="#f8fafc" />
        <path d="M244 198 L320 158 L396 198 Z" fill="#0f2c59" />
        <path d="M258 194 L320 164 L382 194 Z" fill="#f8fafc" />
        <g transform="translate(320, 183)">
          <path d="M-16 -2 L0 -8 L16 -2 L0 4 Z" fill="#f59e0b" />
          <path d="M-9 1 L-9 6 C-9 8 9 8 9 6 L9 1 L0 4.5 Z" fill="#d97706" />
          <path d="M13 -1 L13 6" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="13" cy="7" r="1.8" fill="#f59e0b" />
        </g>

        {/* Columns */}
        <g fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1">
          <rect x="266" y="202" width="12" height="148" rx="2" />
          <rect x="288" y="202" width="12" height="148" rx="2" />
          <rect x="340" y="202" width="12" height="148" rx="2" />
          <rect x="362" y="202" width="12" height="148" rx="2" />
        </g>
        <g fill="#cbd5e1">
          <rect x="263" y="200" width="18" height="6" rx="1.5" />
          <rect x="285" y="200" width="18" height="6" rx="1.5" />
          <rect x="337" y="200" width="18" height="6" rx="1.5" />
          <rect x="359" y="200" width="18" height="6" rx="1.5" />
        </g>

        {/* Grand Entrance */}
        <path d="M304 350 L304 308 C304 299 311 292 320 292 C329 292 336 299 336 308 L336 350 Z" fill="#0f2c59" />
        <path d="M308 350 L308 310 C308 303 313.5 297 320 297 C326.5 297 332 303 332 310 L332 350 Z" fill="#3b82f6" fillOpacity="0.45" />

        {/* Philippine Flag Banner */}
        <g transform="translate(309, 214)">
          <rect x="0" y="0" width="22" height="58" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="1" y="1" width="10" height="56" fill="#1d4ed8" />
          <rect x="11" y="1" width="10" height="56" fill="#dc2626" />
          <path d="M1 1 L21 1 L11 21 Z" fill="#ffffff" />
          <circle cx="11" cy="9" r="3" fill="#facc15" />
        </g>

        {/* Campus Steps */}
        <rect x="252" y="348" width="136" height="7" rx="2" fill="#cbd5e1" />
        <rect x="244" y="355" width="152" height="7" rx="2" fill="#94a3b8" />

        {/* Organic Unclipped Green Campus Trees Tapering Naturally at Both Sides */}
        <g fill="#15803d">
          <circle cx="106" cy="332" r="24" />
          <circle cx="136" cy="310" r="36" />
          <circle cx="172" cy="306" r="34" />
          <circle cx="198" cy="328" r="26" />

          <circle cx="442" cy="324" r="28" />
          <circle cx="472" cy="302" r="38" />
          <circle cx="510" cy="316" r="34" />
          <circle cx="538" cy="336" r="22" />
        </g>
        <g fill="#22c55e">
          <circle cx="128" cy="304" r="22" />
          <circle cx="164" cy="298" r="22" />
          <circle cx="468" cy="296" r="24" />
          <circle cx="506" cy="308" r="22" />
        </g>
        <g fill="#14532d">
          <circle cx="96" cy="348" r="18" />
          <circle cx="128" cy="344" r="24" />
          <circle cx="166" cy="346" r="22" />
          <circle cx="218" cy="350" r="18" />

          <circle cx="422" cy="350" r="18" />
          <circle cx="462" cy="344" r="24" />
          <circle cx="504" cy="346" r="24" />
          <circle cx="542" cy="350" r="16" />
        </g>

        {/* Feathered Campus Plaza & Road (fades out softly left, right, and bottom) */}
        <rect x="40" y="358" width="560" height="10" fill="url(#eduSidewalkGrad)" />
        <g mask="url(#eduRoadMask)">
          <rect x="30" y="368" width="580" height="48" fill="url(#eduRoadBottomSoft)" />
          <path d="M88 388 H552" stroke="#cbd5e1" strokeOpacity="0.65" strokeWidth="2.4" strokeDasharray="16 14" strokeLinecap="round" />
        </g>

        {/* QC Scholar Campus Shuttle */}
        <g transform="translate(148, 332)">
          <ellipse cx="74" cy="64" rx="70" ry="6" fill="#0f172a" fillOpacity="0.22" />
          <rect x="6" y="14" width="136" height="46" rx="12" fill="url(#eduBusGrad)" />
          <rect x="14" y="9" width="118" height="9" rx="4.5" fill="#fef3c7" />
          <rect x="6" y="42" width="136" height="8" fill="#1870d5" />
          <g fill="#e0f2fe">
            <rect x="16" y="20" width="22" height="16" rx="4" />
            <rect x="43" y="20" width="22" height="16" rx="4" />
            <rect x="70" y="20" width="22" height="16" rx="4" />
            <rect x="97" y="20" width="22" height="16" rx="4" />
            <path d="M124 20 H134 C137 20 139 22.5 139 25.5 V36 H124 V20 Z" />
          </g>
          <g transform="translate(74, 4)">
            <path d="M-11 2 L0 -3 L11 2 L0 7 Z" fill="#0f2c59" />
            <rect x="-5" y="4" width="10" height="4" rx="1" fill="#1870d5" />
          </g>
          <rect x="137" y="46" width="6" height="6" rx="2" fill="#fef08a" />
          <circle cx="36" cy="60" r="10" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2.5" />
          <circle cx="36" cy="60" r="4" fill="#cbd5e1" />
          <circle cx="112" cy="60" r="10" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2.5" />
          <circle cx="112" cy="60" r="4" fill="#cbd5e1" />
        </g>

        {/* Scholar with Grad Cap & Scroll */}
        <g transform="translate(342, 306)">
          <ellipse cx="18" cy="70" rx="14" ry="4" fill="#0f172a" fillOpacity="0.2" />
          <rect x="11" y="48" width="5" height="20" rx="2.5" fill="#0f2c59" />
          <rect x="20" y="48" width="5" height="20" rx="2.5" fill="#0f2c59" />
          <rect x="9" y="25" width="18" height="25" rx="6" fill="#1870d5" />
          <circle cx="18" cy="14" r="9" fill="#fed7aa" />
          <path d="M9 13 C9 6 27 6 27 13 C25 9 11 9 9 13 Z" fill="#1e293b" />
          <path d="M6 7 L18 2 L30 7 L18 12 Z" fill="#0f2c59" />
          <path d="M28 8 V15" stroke="#f1c40f" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="25" y="31" width="14" height="5" rx="2.5" transform="rotate(-18 25 31)" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
          <rect x="30" y="30" width="3" height="6" transform="rotate(-18 30 30)" fill="#f59e0b" />
        </g>

        {/* Stack of Books, Mortarboard & Verified Gold Seal */}
        <g transform="translate(394, 316)">
          <ellipse cx="52" cy="76" rx="46" ry="5" fill="#0f172a" fillOpacity="0.24" />
          <rect x="10" y="50" width="84" height="16" rx="4" fill="#1870d5" />
          <rect x="16" y="53" width="70" height="10" rx="2" fill="#f8fafc" />
          <rect x="10" y="50" width="10" height="16" rx="3" fill="#0f2c59" />
          <rect x="16" y="35" width="74" height="15" rx="4" fill="#067647" />
          <rect x="22" y="38" width="60" height="9" rx="2" fill="#ecfdf3" />
          <rect x="16" y="35" width="10" height="15" rx="3" fill="#054e2f" />
          <g transform="translate(52, 20)">
            <path d="M-28 2 L0 -10 L28 2 L0 14 Z" fill="#0f2c59" stroke="#93c5fd" strokeWidth="1.5" />
            <path d="M-15 8 V16 C-15 20 15 20 15 16 V8 L0 14 Z" fill="#1e3a8a" />
            <path d="M22 4 V19" stroke="#f1c40f" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="22" cy="20" r="3" fill="#f1c40f" />
          </g>
          <circle cx="84" cy="48" r="14" fill="#f1c40f" stroke="#ffffff" strokeWidth="2.5" />
          <path d="M78 48 L82.5 52.5 L91 44" stroke="#0f2c59" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
};
