import React from 'react';

/**
 * Flat-vector cartoon illustration aligned with Education & Scholarship Management,
 * styled after the GovServe Citizen arched daytime campus/cityscape motif.
 */
export const ScholarshipHeroIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`landing-cartoon-wrap ${className}`} role="img" aria-label="Illustration of a Quezon City scholarship campus building, graduation cap, books, and scholars under a sunny sky">
      <svg
        viewBox="0 0 640 460"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="landing-cartoon-svg"
      >
        <defs>
          {/* Arched sky gradient */}
          <linearGradient id="eduSkyGrad" x1="320" y1="24" x2="320" y2="410" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#86c5fb" />
            <stop offset="55%" stopColor="#c4e3ff" />
            <stop offset="100%" stopColor="#e8f4ff" />
          </linearGradient>

          {/* Soft bottom fade into hero dark navy canvas */}
          <linearGradient id="eduBottomFade" x1="0" y1="365" x2="0" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0b111d" stopOpacity="0" />
            <stop offset="55%" stopColor="#0b111d" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#0b111d" stopOpacity="1" />
          </linearGradient>

          {/* Subtle side vignette so edges melt smoothly */}
          <radialGradient id="eduAmbientGlow" cx="52%" cy="46%" r="52%">
            <stop offset="65%" stopColor="#0b111d" stopOpacity="0" />
            <stop offset="100%" stopColor="#0b111d" stopOpacity="0.45" />
          </radialGradient>

          {/* Arched window clip path matching GovServe's iconic arch */}
          <clipPath id="eduArchClip">
            <path d="M90 430 L90 230 C90 105 193 20 320 20 C447 20 550 105 550 230 L550 430 Z" />
          </clipPath>

          <linearGradient id="eduSunGrad" x1="425" y1="88" x2="495" y2="178" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id="eduRoofGrad" x1="320" y1="115" x2="320" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>

          <linearGradient id="eduFacadeGrad" x1="320" y1="190" x2="320" y2="375" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>

          <linearGradient id="eduBusGrad" x1="150" y1="362" x2="305" y2="412" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Subtle outer ambient halo */}
        <ellipse cx="320" cy="240" rx="255" ry="210" fill="#3b82f6" fillOpacity="0.12" />

        {/* Clipped Arched Scene */}
        <g clipPath="url(#eduArchClip)">
          {/* Sky */}
          <rect x="60" y="10" width="520" height="430" fill="url(#eduSkyGrad)" />

          {/* Sun & gentle rays */}
          <circle cx="460" cy="138" r="58" fill="#fef08a" fillOpacity="0.45" />
          <circle cx="460" cy="138" r="44" fill="url(#eduSunGrad)" />

          {/* City & University Skyline Silhouettes */}
          <g fill="#a4cbee" opacity="0.72">
            <rect x="95" y="218" width="28" height="150" rx="3" />
            <rect x="128" y="242" width="24" height="126" rx="3" />
            <rect x="157" y="198" width="32" height="170" rx="3" />
            <rect x="195" y="248" width="26" height="120" rx="3" />
            <rect x="424" y="232" width="28" height="136" rx="3" />
            <rect x="456" y="192" width="36" height="176" rx="3" />
            <rect x="498" y="226" width="34" height="142" rx="3" />
            {/* Tiny skyline windows */}
            <g fill="#d9ecff" opacity="0.8">
              <rect x="163" y="210" width="6" height="8" rx="1" />
              <rect x="175" y="210" width="6" height="8" rx="1" />
              <rect x="163" y="226" width="6" height="8" rx="1" />
              <rect x="175" y="226" width="6" height="8" rx="1" />
              <rect x="463" y="205" width="7" height="9" rx="1" />
              <rect x="477" y="205" width="7" height="9" rx="1" />
              <rect x="463" y="222" width="7" height="9" rx="1" />
              <rect x="477" y="222" width="7" height="9" rx="1" />
            </g>
          </g>

          {/* Fluffy Flat Clouds */}
          <g fill="#ffffff" fillOpacity="0.92">
            <path d="M128 164c0-10 8-18 18-18 3 0 6 .8 8.6 2.2C158.5 139 167.5 133 178 133c14 0 25.5 11 26 24.8 8.5 1.3 15 8.7 15 17.6 0 9.8-8 17.6-17.8 17.6H145c-9.4 0-17-7.6-17-17 0-4.6 1.8-8.8 4.8-11.8z" />
            <path d="M380 184c0-7.5 6-13.5 13.5-13.5 2.4 0 4.6.6 6.5 1.7 3-6.8 9.8-11.5 17.7-11.5 10.6 0 19.3 8.4 19.7 18.9 6.5 1 11.4 6.6 11.4 13.4 0 7.5-6.1 13.5-13.6 13.5h-41.7c-7.5 0-13.5-6-13.5-13.5z" />
            <path d="M236 108c0-6 5-11 11-11 2 0 3.9.5 5.4 1.4 2.4-5.4 7.8-9.2 14.1-9.2 8.4 0 15.3 6.7 15.7 15 5.2.8 9.2 5.3 9.2 10.8 0 6.1-4.9 11-11 11h-33.4c-6.1 0-11-4.9-11-11z" fillOpacity="0.72" />
          </g>

          {/* Flying Birds */}
          <g stroke="#1e3a5f" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.78">
            <path d="M204 114c4-5 9-5 13 0 4-5 9-5 13 0" />
            <path d="M226 92c3-4 7-4 10 0 3-4 7-4 10 0" />
            <path d="M470 96c3.5-4.5 8-4.5 11.5 0 3.5-4.5 8-4.5 11.5 0" />
          </g>

          {/* ===== CENTERPIECE: QUEZON CITY ACADEMIC & SCHOLARSHIP HALL ===== */}
          {/* Side Academic Wings */}
          <rect x="198" y="238" width="244" height="132" rx="4" fill="#cbd5e1" />
          <rect x="202" y="242" width="236" height="128" rx="3" fill="url(#eduFacadeGrad)" />
          {/* Wing Roof Trim */}
          <rect x="193" y="232" width="254" height="12" rx="4" fill="#1e3a8a" />

          {/* Wing Windows (Left & Right) */}
          <g fill="#60a5fa">
            <rect x="214" y="260" width="16" height="26" rx="8" />
            <rect x="238" y="260" width="16" height="26" rx="8" />
            <rect x="214" y="298" width="16" height="26" rx="8" />
            <rect x="238" y="298" width="16" height="26" rx="8" />

            <rect x="386" y="260" width="16" height="26" rx="8" />
            <rect x="410" y="260" width="16" height="26" rx="8" />
            <rect x="386" y="298" width="16" height="26" rx="8" />
            <rect x="410" y="298" width="16" height="26" rx="8" />
          </g>
          {/* Window Highlights */}
          <g fill="#bfdbfe" opacity="0.75">
            <rect x="217" y="264" width="5" height="18" rx="2.5" />
            <rect x="241" y="264" width="5" height="18" rx="2.5" />
            <rect x="389" y="264" width="5" height="18" rx="2.5" />
            <rect x="413" y="264" width="5" height="18" rx="2.5" />
          </g>

          {/* Central Clocktower / Academic Cupola */}
          <rect x="285" y="138" width="70" height="72" rx="4" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M278 140 L320 98 L362 140 Z" fill="url(#eduRoofGrad)" />
          {/* Golden Scholar Star / Finial on top of tower */}
          <rect x="318.5" y="74" width="3" height="26" fill="#f59e0b" />
          <circle cx="320" cy="72" r="7" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
          {/* Campus Clock Face */}
          <circle cx="320" cy="166" r="18" fill="#ffffff" stroke="#1e3a8a" strokeWidth="3.5" />
          <circle cx="320" cy="166" r="2.2" fill="#1e3a8a" />
          <path d="M320 166 L320 155 M320 166 L328 166" stroke="#1e3a8a" strokeWidth="2.2" strokeLinecap="round" />

          {/* Main Central Portico */}
          <rect x="256" y="204" width="128" height="166" fill="#f8fafc" />
          {/* Pediment (Triangular Roof) */}
          <path d="M244 206 L320 166 L396 206 Z" fill="#1e3a8a" />
          <path d="M258 202 L320 172 L382 202 Z" fill="#f8fafc" />
          {/* Graduation Cap Crest inside Pediment */}
          <g transform="translate(320, 191)">
            <path d="M-16 -2 L0 -8 L16 -2 L0 4 Z" fill="#f59e0b" />
            <path d="M-9 1 L-9 6 C-9 8 9 8 9 6 L9 1 L0 4.5 Z" fill="#d97706" />
            <path d="M13 -1 L13 6" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="13" cy="7" r="1.8" fill="#f59e0b" />
          </g>

          {/* Architectural Columns */}
          <g fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1">
            <rect x="266" y="210" width="12" height="148" rx="2" />
            <rect x="288" y="210" width="12" height="148" rx="2" />
            <rect x="340" y="210" width="12" height="148" rx="2" />
            <rect x="362" y="210" width="12" height="148" rx="2" />
          </g>
          {/* Column Capitals */}
          <g fill="#cbd5e1">
            <rect x="263" y="208" width="18" height="6" rx="1.5" />
            <rect x="285" y="208" width="18" height="6" rx="1.5" />
            <rect x="337" y="208" width="18" height="6" rx="1.5" />
            <rect x="359" y="208" width="18" height="6" rx="1.5" />
          </g>

          {/* Grand Arched Entrance */}
          <path d="M304 358 L304 316 C304 307 311 300 320 300 C329 300 336 307 336 316 L336 358 Z" fill="#1e293b" />
          <path d="M308 358 L308 318 C308 311 313.5 305 320 305 C326.5 305 332 311 332 318 L332 358 Z" fill="#3b82f6" fillOpacity="0.35" />

          {/* Philippine Flag Banner on Center Balcony (Echoing GovServe motif) */}
          <g transform="translate(309, 222)">
            <rect x="0" y="0" width="22" height="58" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            <rect x="1" y="1" width="10" height="56" fill="#1d4ed8" />
            <rect x="11" y="1" width="10" height="56" fill="#dc2626" />
            <path d="M1 1 L21 1 L11 21 Z" fill="#ffffff" />
            <circle cx="11" cy="9" r="3" fill="#facc15" />
          </g>

          {/* Campus Steps */}
          <rect x="252" y="356" width="136" height="7" rx="2" fill="#cbd5e1" />
          <rect x="244" y="363" width="152" height="8" rx="2" fill="#94a3b8" />

          {/* Lush Green Campus Trees & Foliage (Back Layer) */}
          <g fill="#15803d">
            <circle cx="122" cy="316" r="46" />
            <circle cx="164" cy="306" r="38" />
            <circle cx="195" cy="332" r="32" />
            <circle cx="448" cy="326" r="34" />
            <circle cx="482" cy="304" r="42" />
            <circle cx="520" cy="320" r="44" />
          </g>
          {/* Foliage Highlights (Mid Layer) */}
          <g fill="#22c55e">
            <circle cx="112" cy="308" r="28" />
            <circle cx="154" cy="302" r="24" />
            <circle cx="478" cy="298" r="26" />
            <circle cx="514" cy="312" r="26" />
          </g>
          {/* Darker Foreground Shrubs */}
          <g fill="#14532d">
            <circle cx="96" cy="356" r="34" />
            <circle cx="145" cy="354" r="28" />
            <circle cx="222" cy="358" r="22" />
            <circle cx="416" cy="358" r="22" />
            <circle cx="462" cy="354" r="30" />
            <circle cx="518" cy="356" r="38" />
          </g>

          {/* Campus Plaza Road & Sidewalk */}
          <rect x="60" y="368" width="520" height="12" fill="#334155" />
          <rect x="60" y="380" width="520" height="44" fill="#1e293b" />
          <path d="M90 402 H550" stroke="#64748b" strokeWidth="2.5" strokeDasharray="16 14" strokeLinecap="round" />

          {/* ===== EDUCATION & SCHOLARSHIP FOREGROUND STORYTELLING ===== */}
          {/* Left Foreground: QC Scholar Bus / Campus Shuttle (Echoing lively vehicle silhouette) */}
          <g transform="translate(152, 342)">
            {/* Shadow */}
            <ellipse cx="74" cy="66" rx="70" ry="6" fill="#090d16" fillOpacity="0.45" />
            {/* Bus Body */}
            <rect x="6" y="14" width="136" height="46" rx="12" fill="url(#eduBusGrad)" />
            {/* Roof & Civic Blue Stripe */}
            <rect x="14" y="9" width="118" height="9" rx="4.5" fill="#fef3c7" />
            <rect x="6" y="42" width="136" height="8" fill="#1d4ed8" />
            {/* Windows */}
            <g fill="#e0f2fe">
              <rect x="16" y="20" width="22" height="16" rx="4" />
              <rect x="43" y="20" width="22" height="16" rx="4" />
              <rect x="70" y="20" width="22" height="16" rx="4" />
              <rect x="97" y="20" width="22" height="16" rx="4" />
              <path d="M124 20 H134 C137 20 139 22.5 139 25.5 V36 H124 V20 Z" />
            </g>
            {/* Tiny Scholar Cap Emblem on Shuttle */}
            <g transform="translate(74, 4)">
              <path d="M-11 2 L0 -3 L11 2 L0 7 Z" fill="#1e3a8a" />
              <rect x="-5" y="4" width="10" height="4" rx="1" fill="#1d4ed8" />
            </g>
            {/* Headlight */}
            <rect x="137" y="46" width="6" height="6" rx="2" fill="#fef08a" />
            {/* Wheels */}
            <circle cx="36" cy="60" r="10" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
            <circle cx="36" cy="60" r="4" fill="#cbd5e1" />
            <circle cx="112" cy="60" r="10" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
            <circle cx="112" cy="60" r="4" fill="#cbd5e1" />
          </g>

          {/* Right Foreground: Stack of Textbooks, Diploma Scroll & Graduation Cap + Happy Scholars */}
          {/* Two Stylized Scholars Walking on Campus Plaza */}
          <g transform="translate(342, 316)">
            {/* Scholar 1 (with backpack & book) */}
            <ellipse cx="18" cy="70" rx="14" ry="4" fill="#090d16" fillOpacity="0.35" />
            {/* Legs */}
            <rect x="11" y="48" width="5" height="20" rx="2.5" fill="#1e3a8a" />
            <rect x="20" y="48" width="5" height="20" rx="2.5" fill="#1e3a8a" />
            {/* Torso */}
            <rect x="9" y="25" width="18" height="25" rx="6" fill="#38bdf8" />
            {/* Head */}
            <circle cx="18" cy="14" r="9" fill="#fed7aa" />
            <path d="M9 13 C9 6 27 6 27 13 C25 9 11 9 9 13 Z" fill="#1e293b" />
            {/* Graduation Cap */}
            <path d="M6 7 L18 2 L30 7 L18 12 Z" fill="#1e3a8a" />
            <path d="M28 8 V15" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
            {/* Rolled Scholarship Scroll in hand */}
            <rect x="25" y="31" width="14" height="5" rx="2.5" transform="rotate(-18 25 31)" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
            <rect x="30" y="30" width="3" height="6" transform="rotate(-18 30 30)" fill="#f59e0b" />
          </g>

          {/* Oversized Scholarship Motif (Books + Diploma + Gold Seal) on Right Edge */}
          <g transform="translate(394, 326)">
            <ellipse cx="52" cy="76" rx="48" ry="6" fill="#090d16" fillOpacity="0.45" />
            {/* Bottom Blue Book */}
            <rect x="10" y="50" width="84" height="16" rx="4" fill="#1d4ed8" />
            <rect x="16" y="53" width="70" height="10" rx="2" fill="#f8fafc" />
            <rect x="10" y="50" width="10" height="16" rx="3" fill="#1e3a8a" />
            {/* Middle Emerald Book */}
            <rect x="16" y="35" width="74" height="15" rx="4" fill="#059669" />
            <rect x="22" y="38" width="60" height="9" rx="2" fill="#ecfdf5" />
            <rect x="16" y="35" width="10" height="15" rx="3" fill="#065f46" />
            {/* Top Mortarboard Graduation Cap */}
            <g transform="translate(52, 20)">
              <path d="M-28 2 L0 -10 L28 2 L0 14 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
              <path d="M-15 8 V16 C-15 20 15 20 15 16 V8 L0 14 Z" fill="#1e293b" />
              <path d="M22 4 V19" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="22" cy="20" r="3" fill="#fbbf24" />
            </g>
            {/* Verified Scholarship Gold Seal */}
            <circle cx="84" cy="48" r="14" fill="#fbbf24" stroke="#ffffff" strokeWidth="2.5" />
            <path d="M78 48 L82.5 52.5 L91 44" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>

        {/* Bottom & edge fade overlay so illustration blends smoothly into the dark hero */}
        <rect x="60" y="350" width="520" height="110" fill="url(#eduBottomFade)" />
        <rect x="60" y="10" width="520" height="450" fill="url(#eduAmbientGlow)" pointerEvents="none" />
      </svg>
    </div>
  );
};
