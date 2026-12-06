import { useEffect, useState } from 'react';
import { Briefcase, GraduationCap, HandCoins, Megaphone, type LucideIcon } from 'lucide-react';
import { getAnnouncements, type AnnouncementItem, type AnnouncementProgram } from '../../api/communication';
import { formatDate } from '../../utils/cn';

type Filter = 'All' | AnnouncementProgram;

const PROGRAM: Record<AnnouncementProgram, { label: string; image: string; icon: LucideIcon }> = {
  General: { label: 'General', image: '/announcements/general.jpg', icon: Megaphone },
  Scholarship: { label: 'Scholarships', image: '/announcements/scholarship.jpg', icon: GraduationCap },
  Bursary: { label: 'Bursaries', image: '/announcements/bursary.jpg', icon: HandCoins },
  'Work-Study': { label: 'Work-study', image: '/announcements/work-study.jpg', icon: Briefcase },
};

const FILTERS: Filter[] = ['All', 'Scholarship', 'Bursary', 'Work-Study', 'General'];
const PAGE = 6;

function programOf(a: AnnouncementItem): AnnouncementProgram {
  return a.program && a.program in PROGRAM ? a.program : 'General';
}

function Cover({ program }: { program: AnnouncementProgram }) {
  const [failed, setFailed] = useState(false);
  const meta = PROGRAM[program];
  const Icon = meta.icon;
  return (
    <div className="relative aspect-[16/9] overflow-hidden bg-[color-mix(in_srgb,var(--brand)_14%,var(--surface-2))]">
      {!failed ? (
        <img src={meta.image} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <div className="h-full w-full flex items-center justify-center text-[var(--brand)]">
          <Icon className="h-10 w-10 opacity-70" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

function Card({ a }: { a: AnnouncementItem }) {
  const [open, setOpen] = useState(false);
  const program = programOf(a);
  const long = a.message.length > 110 || a.message.split('\n').length > 3;
  return (
    <article className="flex flex-col rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
      <Cover program={program} />
      <div className="flex-1 flex flex-col p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold">{PROGRAM[program].label}</span>
          {a.priority === 'urgent' && <span className="px-2 py-0.5 rounded-full bg-[var(--danger-soft)] text-[var(--danger)] font-bold">Urgent</span>}
          {a.priority === 'high' && <span className="px-2 py-0.5 rounded-full bg-[var(--warn-soft)] text-[var(--warn)] font-bold">Important</span>}
          <time dateTime={a.created_at} className="text-[var(--ink-soft)]">
            {formatDate(a.created_at)}
          </time>
        </div>
        <h3 className="m-0 mt-2.5 font-heading font-bold text-base text-[var(--heading)] leading-snug">{a.title}</h3>
        <p className={`m-0 mt-1.5 text-sm text-[var(--ink-soft)] leading-relaxed whitespace-pre-line ${open ? '' : 'line-clamp-3'}`}>{a.message}</p>
        {long && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="self-start mt-2 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] cursor-pointer" aria-expanded={open}>
            {open ? 'Show less' : 'Read more'}
          </button>
        )}
        {a.sent_by && <p className="m-0 mt-auto pt-3 text-xs text-[var(--ink-soft)]">From {a.sent_by}</p>}
      </div>
    </article>
  );
}

export function ProgramAnnouncements({
  heading = 'Announcements',
  description = 'News from the scholarship office about your programs.',
}: { heading?: string; description?: string } = {}) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<Filter>('All');
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    let alive = true;
    getAnnouncements()
      .then((res) => {
        if (!alive) return;
        setItems(Array.isArray(res.data?.data) ? res.data.data : []);
        setState('ready');
      })
      .catch(() => {
        if (alive) setState('error');
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const shown = filter === 'All' ? items : items.filter((a) => programOf(a) === filter);
  const count = (f: Filter) => (f === 'All' ? items.length : items.filter((a) => programOf(a) === f).length);

  return (
    <section id="announcements" aria-labelledby="announcements-title" className="space-y-4 scroll-mt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="announcements-title" className="m-0 font-heading font-bold text-lg text-[var(--heading)]">
            {heading}
          </h2>
          <p className="m-0 mt-0.5 text-sm text-[var(--ink-soft)]">{description}</p>
        </div>
        {state === 'ready' && items.length > 0 && (
          <div role="group" aria-label="Filter announcements" className="flex flex-wrap gap-1.5">
            {FILTERS.filter((f) => f === 'All' || count(f) > 0).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => {
                  setFilter(f);
                  setLimit(PAGE);
                }}
                className={`h-8 px-3 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  filter === f
                    ? 'bg-[var(--brand)] border-[var(--brand)] text-[color:var(--on-brand)]'
                    : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--brand)]'
                }`}
              >
                {f === 'All' ? 'All' : PROGRAM[f].label} ({count(f)})
              </button>
            ))}
          </div>
        )}
      </div>

      {state === 'loading' && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] animate-pulse" />
          ))}
        </div>
      )}

      {state === 'error' && (
        <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-6 text-center">
          <p className="m-0 text-sm text-[var(--ink-soft)]">Announcements could not be loaded.</p>
          <button
            type="button"
            onClick={() => {
              setState('loading');
              setAttempt((n) => n + 1);
            }}
            className="mt-3 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}

      {state === 'ready' && items.length === 0 && (
        <div className="rounded-[var(--gs-radius)] border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center">
          <Megaphone className="h-8 w-8 mx-auto text-[var(--ink-soft)]" aria-hidden="true" />
          <p className="m-0 mt-2 text-sm text-[var(--ink-soft)]">No announcements yet. Updates about scholarships, bursaries and work-study will show here.</p>
        </div>
      )}

      {state === 'ready' && shown.length > 0 && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.slice(0, limit).map((a) => (
              <Card key={a.id} a={a} />
            ))}
          </div>
          {shown.length > limit && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE)}
                className="h-10 px-5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] text-sm font-bold text-[var(--ink)] hover:border-[var(--brand)] cursor-pointer"
              >
                Show more announcements
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
