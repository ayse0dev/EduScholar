import { useEffect, useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { postImageSrc, type NewsroomPost } from '../../api/newsroom';
import { useLanguage } from '../../context/LanguageContext';
import { kindLabel, postBody, postDate, postTitle, type Lang } from './newsroomShared';

export function NewsroomViewer({
  posts,
  index,
  onChange,
}: {
  posts: NewsroomPost[];
  index: number | null;
  onChange: (index: number | null) => void;
}) {
  const { isTagalog } = useLanguage();
  const L: Lang = (en, tl) => (isTagalog ? tl : en);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = posts.length;
  const current = index === null ? null : posts[index] ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (current && !dialog.open) dialog.showModal();
    if (!current && dialog.open) dialog.close();
  }, [current]);

  const step = (delta: number) => {
    if (index === null || count < 2) return;
    onChange((index + delta + count) % count);
  };

  const src = current ? postImageSrc(current) : null;
  const date = current ? postDate(current, isTagalog) : null;

  return (
    <dialog
      ref={dialogRef}
      onClose={() => onChange(null)}
      onClick={(e) => {
        if (e.target === e.currentTarget) onChange(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
      aria-label={current ? postTitle(current, isTagalog) : undefined}
      className="m-auto w-[min(1100px,calc(100vw-1.5rem))] max-h-[calc(100vh-1.5rem)] overflow-auto rounded-none border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-2xl backdrop:bg-black/75"
    >
      {current && (
        <figure className="m-0">
          <div className={`relative ${src ? 'bg-black' : 'bg-[var(--surface-2)] min-h-[4rem]'}`}>
            {src && <img src={src} alt={current.image_alt || ''} className="mx-auto max-h-[70vh] w-auto object-contain" />}
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
              aria-label={L('Close', 'Isara')}
            >
              <X size={20} />
            </button>
            {count > 1 && src && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  aria-label={L('Previous', 'Nakaraan')}
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  aria-label={L('Next', 'Susunod')}
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </div>
          <figcaption className="p-5">
            <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-xs font-bold">{kindLabel(current.kind, L)}</span>
            <h3 className="m-0 mt-2 font-heading text-lg font-bold text-[var(--heading)]">{postTitle(current, isTagalog)}</h3>
            <p className="m-0 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ink-soft)]">
              {current.place && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} aria-hidden="true" /> {current.place}
                </span>
              )}
              {date && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} aria-hidden="true" /> {date}
                </span>
              )}
              {count > 1 && (
                <span>
                  {(index ?? 0) + 1} / {count}
                </span>
              )}
            </p>
            <p className="m-0 mt-3 text-sm leading-relaxed whitespace-pre-line">{postBody(current, isTagalog)}</p>
            {count > 1 && !src && (
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => step(-1)} className="text-sm font-bold text-[var(--brand)] cursor-pointer">
                  ← {L('Previous', 'Nakaraan')}
                </button>
                <button type="button" onClick={() => step(1)} className="text-sm font-bold text-[var(--brand)] cursor-pointer">
                  {L('Next', 'Susunod')} →
                </button>
              </div>
            )}
          </figcaption>
        </figure>
      )}
    </dialog>
  );
}
