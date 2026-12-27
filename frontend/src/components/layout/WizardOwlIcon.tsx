export function WizardOwlIcon({
  className,
  alive = false,
  talking = false,
}: {
  className?: string;
  alive?: boolean;
  talking?: boolean;
}) {
  return (
    <svg
      viewBox="4 1 56 60"
      className={`owl-icon ${alive ? 'owl-alive ' : ''}${talking ? 'owl-talking ' : ''}${className ?? ''}`}
      aria-hidden="true"
      focusable="false"
      overflow="visible"
    >
      <g className="owl-bird">
        <g className="owl-tail">
          <path d="M23 45 L14 54.5 L20 53.5 L25 48.5 Z" fill="var(--owl-deep)" />
          <path d="M25.5 47 L18 56.5 L24 54.5 L27.5 49.5 Z" fill="var(--owl-mid)" />
        </g>

        <path
          d="M20 33 C19.5 26 24.5 22 32 22 C39.5 22 44.5 26 44 34 C44 44.5 39.5 52.5 32 52.5 C24.5 52.5 20.5 44.5 20 33 Z"
          fill="var(--owl-brand)"
        />
        <ellipse cx="32.5" cy="41.5" rx="8.2" ry="9.2" fill="var(--owl-light)" />
        <path
          d="M28.5 38.5 Q30 40.5 31.5 38.5 M33.5 38.5 Q35 40.5 36.5 38.5 M30.5 42.5 Q32.5 44.8 34.5 42.5 M28.5 46 Q30.2 48 32 46 M33 46 Q34.8 48 36.5 46"
          fill="none"
          stroke="var(--owl-marking)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        <path
          d="M19.8 31.5 C23 28.5 27.5 27.8 32 27.8 C36.5 27.8 41 28.5 44.2 31.5 C43.5 35.2 38.8 36.5 32 34.2 C25.2 36.5 20.5 35.2 19.8 31.5 Z"
          fill="var(--owl-deep)"
        />
        <path
          d="M20.2 32.5 C24 35.5 28.5 35.5 32 33.8 C35.5 35.5 40 35.5 43.8 32.5"
          fill="none"
          stroke="var(--owl-gold)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="32.2" r="2.1" fill="var(--owl-gold)" stroke="var(--owl-deep)" strokeWidth="0.8" />

        <g className="owl-wing-left">
          <path
            d="M21 32 C16.5 34.5 15.5 42.5 19 47 C21.5 48.2 24 45.5 24 40.5 C24 36.5 23 33 21 32 Z"
            fill="var(--owl-mid)"
          />
          <path
            d="M19.5 37.5 C18.5 40 19 42.5 20.5 44.5"
            fill="none"
            stroke="var(--owl-light)"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>

        <g className="owl-wing">
          <path
            d="M42.8 32 C47 34 48.5 40.5 46 45 C43.8 46.5 41 44.2 40.8 39.5 C40.6 36 41.2 33 42.8 32 Z"
            fill="var(--owl-mid)"
          />
          <line
            x1="45.2"
            y1="40.2"
            x2="54.5"
            y2="25.2"
            stroke="var(--owl-deep)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <line
            x1="45.2"
            y1="40.2"
            x2="54.5"
            y2="25.2"
            stroke="var(--owl-gold)"
            strokeWidth="0.7"
            strokeLinecap="round"
            strokeDasharray="2 3"
            opacity="0.75"
          />
          <g className="owl-sparkle">
            <path
              d="M54.5 20.5 L55.8 23.7 L59 25 L55.8 26.3 L54.5 29.5 L53.2 26.3 L50 25 L53.2 23.7 Z"
              fill="var(--owl-gold)"
            />
            <circle cx="51" cy="19.5" r="0.9" fill="var(--owl-gold)" />
            <circle cx="58.2" cy="21" r="0.7" fill="var(--owl-gold)" />
          </g>
        </g>

        <g className="owl-head">
          <path d="M21 17 L16.5 11.5 L24 14.5 Z" fill="var(--owl-deep)" />
          <path d="M43 17 L47.5 11.5 L40 14.5 Z" fill="var(--owl-deep)" />
          <ellipse cx="32" cy="21.5" rx="11.8" ry="9.5" fill="var(--owl-brand)" />

          <circle cx="27.2" cy="21.8" r="5.6" fill="var(--owl-face)" />
          <circle cx="36.8" cy="21.8" r="5.6" fill="var(--owl-face)" />
          <path
            d="M21.5 18.2 Q27.2 15.8 32 19.2 Q36.8 15.8 42.5 18.2"
            fill="none"
            stroke="var(--owl-deep)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          <g className="owl-eye">
            <circle cx="27.2" cy="21.8" r="4.1" fill="var(--owl-deep)" />
            <circle cx="27.2" cy="21.8" r="3.5" fill="#ffffff" />
            <circle cx="27.2" cy="21.8" r="2.7" fill="var(--owl-gold)" opacity="0.45" />
            <circle cx="27.5" cy="21.8" r="2.2" fill="#0f172a" />
            <circle cx="28.3" cy="20.9" r="0.85" fill="#ffffff" />
            <circle cx="26.6" cy="22.7" r="0.4" fill="#ffffff" />

            <circle cx="36.8" cy="21.8" r="4.1" fill="var(--owl-deep)" />
            <circle cx="36.8" cy="21.8" r="3.5" fill="#ffffff" />
            <circle cx="36.8" cy="21.8" r="2.7" fill="var(--owl-gold)" opacity="0.45" />
            <circle cx="37.1" cy="21.8" r="2.2" fill="#0f172a" />
            <circle cx="37.9" cy="20.9" r="0.85" fill="#ffffff" />
            <circle cx="36.2" cy="22.7" r="0.4" fill="#ffffff" />
          </g>

          <g className="owl-beak-lower">
            <path d="M30.5 25.4 L33.5 25.4 L32 28.2 Z" fill="var(--owl-beak-dark)" />
          </g>
          <g className="owl-beak-upper">
            <path d="M29.8 23.6 Q32 22.8 34.2 23.6 L32 27.4 Z" fill="var(--owl-beak)" />
          </g>

          <g className="owl-hat">
            <path
              d="M21.8 15.5 C23.2 10 25.4 5.2 27.5 2.2 C30 4.5 36.5 8.4 42.2 15.5 Z"
              fill="var(--owl-brand)"
            />
            <path
              d="M21.8 15.5 C23.2 10 25.4 5.2 27.5 2.2 C27 6.8 26.8 11.4 27.2 15.5 Z"
              fill="var(--owl-deep)"
              opacity="0.42"
            />
            <path
              d="M21.9 15.3 Q32 13.5 42.1 15.3 L41.4 13.5 Q32 11.9 22.6 13.5 Z"
              fill="var(--owl-gold)"
            />
            <path
              d="M15.5 16.4 Q32 13.6 48.5 16.4 Q32 18.8 15.5 16.4 Z"
              fill="var(--owl-deep)"
            />
            <path
              d="M32.5 7.2 L33.3 9.1 L35.2 9.9 L33.3 10.7 L32.5 12.6 L31.7 10.7 L29.8 9.9 L31.7 9.1 Z"
              fill="var(--owl-gold)"
            />
            <circle cx="28.7" cy="7.4" r="0.8" fill="var(--owl-gold)" />
          </g>
        </g>
      </g>

      <path
        d="M26 51.5 V55 M26 54.5 L23.5 56.5 M26 54.5 V57 M26 54.5 L28.5 56.5 M38 51.5 V55 M38 54.5 L35.5 56.5 M38 54.5 V57 M38 54.5 L40.5 56.5"
        stroke="var(--owl-beak)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
