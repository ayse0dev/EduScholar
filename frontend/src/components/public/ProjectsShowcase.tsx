import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Expand, MapPin, Pause, Play, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Photos from EduScholar outreach activities. The originals are kept in the
// repository's "EduScholar Projects" folder; web-sized copies live in public/projects.
// To add a photo: resize it to about 1600px wide, put it in public/projects and add an entry here.
interface ProjectPhoto {
  src: string;
  alt: string;
  title: string;
  body: string;
  place: string;
  date: string;
}

type Lang = (en: string, tl: string) => string;

const SLIDE_MS = 5000;

const photos = (L: Lang): ProjectPhoto[] => [
  {
    src: '/projects/linggo-ng-kabataan-2026.jpg',
    alt: 'Young performers in blue costumes and youth volunteers posing under the Linggo ng Kabataan 2026 arch in front of Quezon City Hall',
    title: L('Linggo ng Kabataan 2026', 'Linggo ng Kabataan 2026'),
    body: L('We joined the city’s youth week at QC City Hall, meeting students and young performers and sharing how to apply for scholarships, bursaries and work-study.', 'Nakiisa kami sa linggo ng kabataan sa QC City Hall, nakilala ang mga estudyante at kabataang performer, at ibinahagi kung paano mag-apply sa scholarship, bursary at work-study.'),
    place: 'Quezon City Hall',
    date: L('2026', '2026'),
  },
  {
    src: '/projects/tip-qc-info-session.jpg',
    alt: 'A room full of students in school uniforms seated for an EduScholar information session at TIP Quezon City',
    title: L('Campus information session', 'Information session sa kampus'),
    body: L('A full room of students learned what programs are open, who qualifies and how to apply online through EduScholar.', 'Isang punong silid ng estudyante ang natuto kung anong mga programa ang bukas, sino ang kwalipikado at paano mag-apply online sa EduScholar.'),
    place: 'Technological Institute of the Philippines – Quezon City',
    date: L('August 25, 2026', 'Agosto 25, 2026'),
  },
  {
    src: '/projects/tip-qc-requirements-help.jpg',
    alt: 'A staff member going through application papers with two students',
    title: L('One-on-one help with requirements', 'Tulong sa requirements, isa-isa'),
    body: L('Staff checked students’ documents with them on the spot, so their applications are complete before they submit.', 'Sinuri ng staff ang mga dokumento ng estudyante kasama nila mismo, para kumpleto ang aplikasyon bago ipasa.'),
    place: 'Technological Institute of the Philippines – Quezon City',
    date: L('August 25, 2026', 'Agosto 25, 2026'),
  },
  {
    src: '/projects/tip-qc-qcydo-booth.jpg',
    alt: 'Students gathered around QCYDO banners, one scanning a QR code on a poster with a phone',
    title: L('QCYDO help desk booth', 'Help desk booth ng QCYDO'),
    body: L('Students scanned the QR code to open the portal and asked the Youth Development Office their questions in person.', 'Ini-scan ng mga estudyante ang QR code para buksan ang portal at personal na nagtanong sa Youth Development Office.'),
    place: 'Technological Institute of the Philippines – Quezon City',
    date: L('August 25, 2026', 'Agosto 25, 2026'),
  },
  {
    src: '/projects/youth-certificates.jpg',
    alt: 'Young people on a stage holding certificates of participation',
    title: L('Recognising young participants', 'Pagkilala sa mga kabataang kalahok'),
    body: L('Participants of a city youth program received certificates for completing their activities.', 'Tumanggap ng sertipiko ang mga kalahok ng isang youth program ng lungsod matapos ang kanilang mga aktibidad.'),
    place: 'Quezon City',
    date: L('2026', '2026'),
  },
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ProjectsShowcase() {
  const { isTagalog } = useLanguage();
  const L: Lang = (en, tl) => (isTagalog ? tl : en);
  const PHOTOS = photos(L);
  const count = PHOTOS.length;

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [hovering, setHovering] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const go = (i: number) => setIndex(((i % count) + count) % count);

  // Auto-advance. Waits while the pointer is over the slider, while the viewer is open,
  // or when the visitor paused it. Restarts the wait whenever the slide changes.
  useEffect(() => {
    if (!playing || hovering || open !== null) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [index, playing, hovering, open, count]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open !== null && !dialog.open) dialog.showModal();
    if (open === null && dialog.open) dialog.close();
  }, [open]);

  const step = (delta: number) => setOpen((i) => (i === null ? i : (i + delta + count) % count));
  const current = open === null ? null : PHOTOS[open];

  return (
    <>
      <div
        className="relative overflow-hidden border border-[var(--line)] bg-black shadow-[var(--shadow-sm)]"
        role="region"
        aria-roledescription="carousel"
        aria-label={L('EduScholar activity photos', 'Mga larawan ng aktibidad ng EduScholar')}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div
          className="flex h-[clamp(300px,58vw,680px)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {PHOTOS.map((photo, i) => (
            <div
              key={photo.src}
              className="relative h-full w-full shrink-0"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}: ${photo.title}`}
              inert={i !== index}
            >
              {/* Blurred copy fills the frame so the whole photo shows without black bars. */}
              <img src={photo.src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="group relative block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
                aria-label={`${photo.title}. ${L('Open photo', 'Buksan ang larawan')}`}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="h-full w-full object-contain"
                />
                <span className="absolute right-3 top-3 hidden h-9 w-9 place-items-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 sm:grid">
                  <Expand size={16} aria-hidden="true" />
                </span>
              </button>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-5 pb-12 pt-20 text-white sm:px-8 sm:pb-14">
                <p className="m-0 font-heading text-xl font-bold leading-snug sm:text-3xl">{photo.title}</p>
                <p className="m-0 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-white/85 sm:text-sm">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} aria-hidden="true" /> {photo.place}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={14} aria-hidden="true" /> {photo.date}
                  </span>
                </p>
                <p className="m-0 mt-2 hidden max-w-3xl text-sm leading-relaxed text-white/90 sm:block sm:text-base">{photo.body}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => go(index - 1)}
          className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/75 cursor-pointer"
          aria-label={L('Previous photo', 'Nakaraang larawan')}
        >
          <ChevronLeft size={24} />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm hover:bg-black/75 cursor-pointer"
          aria-label={L('Next photo', 'Susunod na larawan')}
        >
          <ChevronRight size={24} />
        </button>

        <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
          {PHOTOS.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => go(i)}
              className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${i === index ? 'w-8 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'}`}
              aria-label={`${L('Show photo', 'Ipakita ang larawan')} ${i + 1}: ${photo.title}`}
              aria-current={i === index}
            />
          ))}
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="ml-2 grid h-7 w-7 place-items-center rounded-full bg-black/50 text-white hover:bg-black/75 cursor-pointer"
            aria-label={playing ? L('Pause slideshow', 'I-pause ang slideshow') : L('Play slideshow', 'I-play ang slideshow')}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
        aria-label={current ? current.title : undefined}
        className="m-auto w-[min(1100px,calc(100vw-1.5rem))] max-h-[calc(100vh-1.5rem)] overflow-auto rounded-none border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-2xl backdrop:bg-black/75"
      >
        {current && (
          <figure className="m-0">
            <div className="relative bg-black">
              <img src={current.src} alt={current.alt} className="mx-auto max-h-[70vh] w-auto object-contain" />
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                aria-label={L('Close', 'Isara')}
              >
                <X size={20} />
              </button>
              <button
                type="button"
                onClick={() => step(-1)}
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                aria-label={L('Previous photo', 'Nakaraang larawan')}
              >
                <ChevronLeft size={22} />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                aria-label={L('Next photo', 'Susunod na larawan')}
              >
                <ChevronRight size={22} />
              </button>
            </div>
            <figcaption className="p-5">
              <h3 className="m-0 font-heading text-lg font-bold text-[var(--heading)]">{current.title}</h3>
              <p className="m-0 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ink-soft)]">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} aria-hidden="true" /> {current.place}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} aria-hidden="true" /> {current.date}
                </span>
                <span>
                  {open! + 1} / {count}
                </span>
              </p>
              <p className="m-0 mt-3 text-sm leading-relaxed">{current.body}</p>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
