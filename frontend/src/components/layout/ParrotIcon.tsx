export function ParrotIcon({ className, alive = false, talking = false }: { className?: string; alive?: boolean; talking?: boolean }) {
  return (
    <svg viewBox="10 5 48 59" className={`${alive ? 'parrot-alive ' : ''}${talking ? 'parrot-talking ' : ''}${className ?? ''}`} aria-hidden="true" focusable="false" overflow="visible">
      <g className="parrot-bird">
        <g className="parrot-tail">
          <path d="M24 44 L13 60 L21 58.5 L26.5 50 Z" fill="#2563eb" />
          <path d="M28 46 L22.5 62 L30 58.5 L31 50 Z" fill="#facc15" />
        </g>
        <path d="M20 32 C19.5 22 27 16.5 35.5 18 C44.5 19.5 47.5 29 44 39.5 C41 48 32 52.5 25.5 49 C21 46.5 20.3 39.5 20 32 Z" fill="#22c55e" />
        <g className="parrot-wing">
          <path d="M23.5 31 C28.5 28.5 37 32.5 37 41 C35 47.5 28.5 49.5 24.5 47.5 C22.5 41.5 22 35.5 23.5 31 Z" fill="#15803d" />
          <path d="M26 41.5 C29 42.5 32 44.5 33.2 47.2" stroke="#facc15" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M25.5 36 C28.5 36.5 31.5 38 33 40.5" stroke="#2563eb" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
        <g className="parrot-head">
          <circle cx="37.5" cy="18.5" r="11.5" fill="#ef4444" />
          <path d="M29 13 C30 9.5 33.5 7.5 37 8 C34.5 9.5 33 11.5 32.8 14 Z" fill="#dc2626" />
          <g className="parrot-eye">
            <circle cx="41" cy="17.5" r="5.2" fill="#ffffff" />
            <circle cx="42" cy="17.5" r="2.4" fill="#111827" />
            <circle cx="42.8" cy="16.6" r="0.8" fill="#ffffff" />
          </g>
          <g className="parrot-beak-lower">
            <path d="M46 23.6 C48.4 23.6 50.4 24.6 51 26.8 C48.8 26.9 47.1 26.2 46 25 Z" fill="#374151" />
          </g>
          <g className="parrot-beak-upper">
            <path d="M46.5 16 C53.5 15.5 56.5 21.5 52.8 28 C51.8 24.8 49.5 23.6 46 23.6 Z" fill="#f59e0b" />
          </g>
        </g>
      </g>
      <path d="M28.5 50 V54.5 M33.5 49 V53.5" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
