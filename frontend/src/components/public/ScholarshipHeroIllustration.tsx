import React from 'react';

/**
 * Flat-vector cartoon illustration aligned with Education & Scholarship Management,
 * framed in a clean arched/rounded badge that sits naturally on both light and dark surfaces.
 */
export const ScholarshipHeroIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      className={`landing-cartoon-wrap ${className}`}
      role="img"
      aria-label="Illustration of a Quezon City scholarship campus building, graduation cap, books, and scholars under a sunny sky"
    >
      <svg
        viewBox="0 0 600 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="landing-cartoon-svg"
      >
        <defs>
          <linearGradient id="eduSkyGrad" x1="300" y1="20" x2="300" y2="395" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8ec9fc" />
            <stop offset="58%" stopColor="#cbe6ff" />
            <stop offset="100%" stopColor="#eef6ff" />
          </linearGradient>

          {/* Clean arched card silhouette with rounded bottom corners so it works on both light and dark themes */}
          <clipPath id="eduArchClip">
            <path d="M56 392 C56 410 70 422 88 422 L512 422 C530 422 544 410 544 392 L544 218 C544 96 435 16 300 16 C165 16 56 96 56 218 Z" />
          </clipPath>

          <linearGradient id="eduSunGrad" x1="410" y1="82" x2="478" y2="168" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>

          <linearGradient id="eduRoofGrad" x1="300" y1="108" x2="300" y2="195" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f2c59" />
            <stop offset="100%" stopColor="#1870d5" />
          </linearGradient>

          <linearGradient id="eduFacadeGrad" x1="300" y1="185" x2="300" y2="365" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>

          <linearGradient id="eduBusGrad" x1="120" y1="340" x2="265" y2="392" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Soft outer frame border */}
        <path
          d="M56 392 C56 410 70 422 88 422 L512 422 C530 422 544 410 544 392 L544 218 C544 96 435 16 300 16 C165 16 56 96 56 218 Z"
          className="landing-cartoon-frame"
        />

        {/* Clipped Arched Scene */}
        <g clipPath="url(#eduArchClip)">
          {/* Daytime Sky */}
          <rect x="40" y="10" width="520" height="420" fill="url(#eduSkyGrad)" />

          {/* Sun & Halo */}
          <circle cx="440" cy="130" r="56" fill="#fef08a" fillOpacity="0.48" />
          <circle cx="440" cy="130" r="41" fill="url(#eduSunGrad)" />

          {/* City & University Skyline Silhouettes */}
          <g fill="#a4cbee" opacity="0.72">
            <rect x="76" y="212" width="28" height="150" rx="3" />
            <rect x="110" y="236" width="24" height="126" rx="3" />
            <rect x="139" y="192" width="32" height="170" rx="3" />
            <rect x="177" y="242" width="26" height="120" rx="3" />
            <rect x="406" y="226" width="28" height="136" rx="3" />
            <rect x="438" y="186" width="36" height="176" rx="3" />
            <rect x="480" y="220" width="34" height="142" rx="3" />
            <g fill="#d9ecff" opacity="0.85">
              <rect x="145" y="204" width="6" height="8" rx="1" />
              <rect x="157" y="204" width="6" height="8" rx="1" />
              <rect x="145" y="220" width="6" height="8" rx="1" />
              <rect x="157" y="220" width="6" height="8" rx="1" />
              <rect x="445" y="199" width="7" height="9" rx="1" />
              <rect x="459" y="199" width="7" height="9" rx="1" />
              <rect x="445" y="216" width="7" height="9" rx="1" />
              <rect x="459" y="216" width="7" height="9" rx="1" />
            </g>
          </g>

          {/* Fluffy Flat Clouds */}
          <g fill="#ffffff" fillOpacity="0.92">
            <path d="M108 158c0-10 8-18 18-18 3 0 6 .8 8.6 2.2C138.5 133 147.5 127 158 127c14 0 25.5 11 26 24.8 8.5 1.3 15 8.7 15 17.6 0 9.8-8 17.6-17.8 17.6H125c-9.4 0-17-7.6-17-17 0-4.6 1.8-8.8 4.8-11.8z" />
            <path d="M362 178c0-7.5 6-13.5 13.5-13.5 2.4 0 4.6.6 6.5 1.7 3-6.8 9.8-11.5 17.7-11.5 10.6 0 19.3 8.4 19.7 18.9 6.5 1 11.4 6.6 11.4 13.4 0 7.5-6.1 13.5-13.6 13.5h-41.7c-7.5 0-13.5-6-13.5-13.5z" />
            <path d="M216 102c0-6 5-11 11-11 2 0 3.9.5 5.4 1.4 2.4-5.4 7.8-9.2 14.1-9.2 8.4 0 15.3 6.7 15.7 15 5.2.8 9.2 5.3 9.2 10.8 0 6.1-4.9 11-11 11h-33.4c-6.1 0-11-4.9-11-11z" fillOpacity="0.72" />
          </g>

          {/* Flying Birds */}
          <g stroke="#0f2c59" strokeWidth="2.1" strokeLinecap="round" fill="none" opacity="0.72">
            <path d="M184 108c4-5 9-5 13 0 4-5 9-5 13 0" />
            <path d="M206 86c3-4 7-4 10 0 3-4 7-4 10 0" />
            <path d="M452 90c3.5-4.5 8-4.5 11.5 0 3.5-4.5 8-4.5 11.5 0" />
          </g>

          {/* ===== CENTERPIECE: QUEZON CITY ACADEMIC & SCHOLARSHIP HALL ===== */}
          <rect x="178" y="232" width="244" height="132" rx="4" fill="#cbd5e1" />
          <rect x="182" y="236" width="236" height="128" rx="3" fill="url(#eduFacadeGrad)" />
          <rect x="173" y="226" width="254" height="12" rx="4" fill="#0f2c59" />

          {/* Wing Windows */}
          <g fill="#3b82f6">
            <rect x="194" y="254" width="16" height="26" rx="8" />
            <rect x="218" y="254" width="16" height="26" rx="8" />
            <rect x="194" y="292" width="16" height="26" rx="8" />
            <rect x="218" y="292" width="16" height="26" rx="8" />

            <rect x="366" y="254" width="16" height="26" rx="8" />
            <rect x="390" y="254" width="16" height="26" rx="8" />
            <rect x="366" y="292" width="16" height="26" rx="8" />
            <rect x="390" y="292" width="16" height="26" rx="8" />
          </g>
          <g fill="#bfdbfe" opacity="0.8">
            <rect x="197" y="258" width="5" height="18" rx="2.5" />
            <rect x="221" y="258" width="5" height="18" rx="2.5" />
            <rect x="369" y="258" width="5" height="18" rx="2.5" />
            <rect x="393" y="258" width="5" height="18" rx="2.5" />
          </g>

          {/* Central Clocktower / Academic Cupola */}
          <rect x="265" y="132" width="70" height="72" rx="4" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M258 134 L300 92 L342 134 Z" fill="url(#eduRoofGrad)" />
          <rect x="298.5" y="68" width="3" height="26" fill="#f59e0b" />
          <circle cx="300" cy="66" r="7" fill="#f1c40f" stroke="#d97706" strokeWidth="1.5" />
          <circle cx="300" cy="160" r="18" fill="#ffffff" stroke="#0f2c59" strokeWidth="3.5" />
          <circle cx="300" cy="160" r="2.2" fill="#0f2c59" />
          <path d="M300 160 L300 149 M300 160 L308 160" stroke="#0f2c59" strokeWidth="2.2" strokeLinecap="round" />

          {/* Main Central Portico */}
          <rect x="236" y="198" width="128" height="166" fill="#f8fafc" />
          <path d="M224 200 L300 160 L376 200 Z" fill="#0f2c59" />
          <path d="M238 196 L300 166 L362 196 Z" fill="#f8fafc" />
          <g transform="translate(300, 185)">
            <path d="M-16 -2 L0 -8 L16 -2 L0 4 Z" fill="#f59e0b" />
            <path d="M-9 1 L-9 6 C-9 8 9 8 9 6 L9 1 L0 4.5 Z" fill="#d97706" />
            <path d="M13 -1 L13 6" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="13" cy="7" r="1.8" fill="#f59e0b" />
          </g>

          {/* Columns */}
          <g fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1">
            <rect x="246" y="204" width="12" height="148" rx="2" />
            <rect x="268" y="204" width="12" height="148" rx="2" />
            <rect x="320" y="204" width="12" height="148" rx="2" />
            <rect x="342" y="204" width="12" height="148" rx="2" />
          </g>
          <g fill="#cbd5e1">
            <rect x="243" y="202" width="18" height="6" rx="1.5" />
            <rect x="265" y="202" width="18" height="6" rx="1.5" />
            <rect x="317" y="202" width="18" height="6" rx="1.5" />
            <rect x="339" y="202" width="18" height="6" rx="1.5" />
          </g>

          {/* Grand Entrance */}
          <path d="M284 352 L284 310 C284 301 291 294 300 294 C309 294 316 301 316 310 L316 352 Z" fill="#0f2c59" />
          <path d="M288 352 L288 312 C288 305 293.5 299 300 299 C306.5 299 312 305 312 312 L312 352 Z" fill="#3b82f6" fillOpacity="0.45" />

          {/* Philippine Flag Banner */}
          <g transform="translate(289, 216)">
            <rect x="0" y="0" width="22" height="58" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            <rect x="1" y="1" width="10" height="56" fill="#1d4ed8" />
            <rect x="11" y="1" width="10" height="56" fill="#dc2626" />
            <path d="M1 1 L21 1 L11 21 Z" fill="#ffffff" />
            <circle cx="11" cy="9" r="3" fill="#facc15" />
          </g>

          {/* Campus Steps */}
          <rect x="232" y="350" width="136" height="7" rx="2" fill="#cbd5e1" />
          <rect x="224" y="357" width="152" height="8" rx="2" fill="#94a3b8" />

          {/* Lush Green Campus Trees */}
          <g fill="#15803d">
            <circle cx="102" cy="310" r="46" />
            <circle cx="144" cy="300" r="38" />
            <circle cx="175" cy="326" r="32" />
            <circle cx="428" cy="320" r="34" />
            <circle cx="462" cy="298" r="42" />
            <circle cx="500" cy="314" r="44" />
          </g>
          <g fill="#22c55e">
            <circle cx="92" cy="302" r="28" />
            <circle cx="134" cy="296" r="24" />
            <circle cx="458" cy="292" r="26" />
            <circle cx="494" cy="306" r="26" />
          </g>
          <g fill="#14532d">
            <circle cx="76" cy="350" r="34" />
            <circle cx="125" cy="348" r="28" />
            <circle cx="202" cy="352" r="22" />
            <circle cx="396" cy="352" r="22" />
            <circle cx="442" cy="348" r="30" />
            <circle cx="498" cy="350" r="38" />
          </g>

          {/* Clean Paved Campus Plaza & Road */}
          <rect x="40" y="362" width="520" height="12" fill="#64748b" />
          <rect x="40" y="374" width="520" height="54" fill="#334155" />
          <path d="M70 398 H530" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="16 14" strokeLinecap="round" />

          {/* QC Scholar Campus Shuttle */}
          <g transform="translate(128, 336)">
            <ellipse cx="74" cy="66" rx="70" ry="6" fill="#0f172a" fillOpacity="0.35" />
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
          <g transform="translate(322, 310)">
            <ellipse cx="18" cy="70" rx="14" ry="4" fill="#0f172a" fillOpacity="0.28" />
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
          <g transform="translate(376, 320)">
            <ellipse cx="52" cy="76" rx="48" ry="6" fill="#0f172a" fillOpacity="0.35" />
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
        </g>

        {/* Clean outline ring around arch */}
        <path
          d="M56 392 C56 410 70 422 88 422 L512 422 C530 422 544 410 544 392 L544 218 C544 96 435 16 300 16 C165 16 56 96 56 218 Z"
          className="landing-cartoon-stroke"
        />
      </svg>
    </div>
  );
};
