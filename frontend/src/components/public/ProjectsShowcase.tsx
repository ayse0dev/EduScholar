import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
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

function PhotoCard({
  photo,
  large = false,
  openLabel,
  onOpen,
}: {
  photo: ProjectPhoto;
  large?: boolean;
  openLabel: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group relative block w-full overflow-hidden rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] text-left shadow-[var(--shadow-sm)] cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] ${
        large ? 'lg:h-full' : ''
      }`}
      aria-label={`${photo.title}. ${openLabel}`}
    >
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        className={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${large ? 'aspect-[4/3] lg:aspect-auto lg:h-full' : 'aspect-[4/3]'}`}
      />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-4 pt-14 text-white">
        <span className="block font-heading font-bold leading-snug text-base sm:text-lg">{photo.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-white/85">
          <span className="inline-flex items-center gap-1">
            <MapPin size={12} aria-hidden="true" /> {photo.place}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={12} aria-hidden="true" /> {photo.date}
          </span>
        </span>
        {large && <span className="mt-2 hidden text-sm leading-relaxed text-white/90 sm:block">{photo.body}</span>}
      </span>
    </button>
  );
}

export function ProjectsShowcase() {
  const { isTagalog } = useLanguage();
  const L: Lang = (en, tl) => (isTagalog ? tl : en);
  const PHOTOS = photos(L);
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open !== null && !dialog.open) dialog.showModal();
    if (open === null && dialog.open) dialog.close();
  }, [open]);

  const step = (delta: number) => setOpen((i) => (i === null ? i : (i + delta + PHOTOS.length) % PHOTOS.length));
  const current = open === null ? null : PHOTOS[open];
  const [featured, ...rest] = PHOTOS;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
        <div className="sm:col-span-2 lg:row-span-2">
          <PhotoCard photo={featured} large openLabel={L('Open photo', 'Buksan ang larawan')} onOpen={() => setOpen(0)} />
        </div>
        {rest.map((photo, i) => (
          <PhotoCard key={photo.src} photo={photo} openLabel={L('Open photo', 'Buksan ang larawan')} onOpen={() => setOpen(i + 1)} />
        ))}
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
        className="m-auto w-[min(1100px,calc(100vw-1.5rem))] max-h-[calc(100vh-1.5rem)] overflow-auto rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-2xl backdrop:bg-black/75"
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
                  {open! + 1} / {PHOTOS.length}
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
