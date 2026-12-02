import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, HandCoins, type LucideIcon } from 'lucide-react';
import { getBursaries } from '../../api/scholarships';
import { getWorkStudyJobs } from '../../api/workStudy';
import { formatCurrency, formatDate } from '../../utils/cn';

interface Row {
  id: string;
  title: string;
  meta: string;
  badge: { text: string; tone: 'ok' | 'muted' | 'warn' };
}

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; rows: Row[]; total: number };

const LIMIT = 3;

function pastDeadline(date?: string | null) {
  if (!date) return false;
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end.getTime() < Date.now();
}

function Column({
  icon: Icon,
  title,
  body,
  load,
  emptyText,
  to,
  allLabel,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  load: Load;
  emptyText: string;
  to: string;
  allLabel: string;
}) {
  const tone = {
    ok: 'bg-[var(--ok-soft)] text-[var(--ok)]',
    warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
    muted: 'bg-[var(--surface-3)] text-[var(--ink-soft)]',
  };
  return (
    <article className="flex flex-col rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
      <header className="flex items-start gap-3 p-5 border-b border-[var(--line-soft)]">
        <span className="portal-tab-icon shrink-0">
          <Icon size={20} />
        </span>
        <div className="min-w-0">
          <h3 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">{title}</h3>
          <p className="m-0 mt-1 text-sm text-[var(--ink-soft)] leading-relaxed">{body}</p>
        </div>
      </header>

      <div className="flex-1">
        {load.state === 'loading' && (
          <ul className="m-0 p-0 list-none" aria-label="Loading">
            {[0, 1, 2].map((i) => (
              <li key={i} className="px-5 py-4 border-b border-[var(--line-soft)] last:border-b-0">
                <div className="h-4 w-2/3 rounded bg-[var(--surface-3)] animate-pulse" />
                <div className="mt-2 h-3 w-1/2 rounded bg-[var(--surface-3)] animate-pulse" />
              </li>
            ))}
          </ul>
        )}
        {load.state === 'error' && <p className="m-0 px-5 py-8 text-sm text-center text-[var(--ink-soft)]">The list could not be loaded right now.</p>}
        {load.state === 'ready' && load.rows.length === 0 && <p className="m-0 px-5 py-8 text-sm text-center text-[var(--ink-soft)]">{emptyText}</p>}
        {load.state === 'ready' && load.rows.length > 0 && (
          <ul className="m-0 p-0 list-none">
            {load.rows.map((r) => (
              <li key={r.id} className="border-b border-[var(--line-soft)] last:border-b-0">
                <Link to={to} className="flex items-center gap-3 px-5 py-4 no-underline text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[0.95rem] text-[var(--heading)] leading-snug">{r.title}</span>
                    <span className="block mt-0.5 text-xs text-[var(--ink-soft)]">{r.meta}</span>
                  </span>
                  <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold ${tone[r.badge.tone]}`}>{r.badge.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link to={to} className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-[var(--line)] bg-[var(--surface-2)] no-underline text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
        <span>
          {allLabel}
          {load.state === 'ready' && load.total > 0 ? ` (${load.total})` : ''}
        </span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}

export function CampusAidPreview() {
  const [bursaries, setBursaries] = useState<Load>({ state: 'loading' });
  const [jobs, setJobs] = useState<Load>({ state: 'loading' });

  useEffect(() => {
    let alive = true;
    getBursaries()
      .then((res) => {
        if (!alive) return;
        const list = (Array.isArray(res.data) ? res.data : []) as unknown as {
          id: number | string;
          title: string;
          amount: number | string;
          deadline?: string | null;
          status?: string | null;
        }[];
        const rows = list
          .map((b) => {
            const closed = pastDeadline(b.deadline);
            const upcoming = b.status === 'Upcoming';
            return {
              order: closed ? 2 : upcoming ? 1 : 0,
              row: {
                id: String(b.id),
                title: b.title,
                meta: `${formatCurrency(b.amount)} · ${b.deadline ? `Deadline ${formatDate(b.deadline)}` : 'Rolling deadline'}`,
                badge: closed
                  ? { text: 'Deadline passed', tone: 'muted' as const }
                  : upcoming
                  ? { text: 'Opens soon', tone: 'warn' as const }
                  : { text: 'Open now', tone: 'ok' as const },
              },
            };
          })
          .sort((a, b) => a.order - b.order)
          .slice(0, LIMIT)
          .map((x) => x.row);
        setBursaries({ state: 'ready', rows, total: list.length });
      })
      .catch(() => {
        if (alive) setBursaries({ state: 'error' });
      });

    getWorkStudyJobs()
      .then((data) => {
        if (!alive) return;
        const list = (Array.isArray(data) ? data : []) as {
          id: number | string;
          title: string;
          department?: string | null;
          hourly_rate?: number | string | null;
          slots_available?: number | string | null;
          slots_filled?: number | string | null;
          status?: string | null;
        }[];
        const rows = list
          .map((j) => {
            const open = Math.max(0, (Number(j.slots_available) || 0) - (Number(j.slots_filled) || 0));
            const hiring = j.status === 'Open' && open > 0;
            return {
              order: hiring ? 0 : 1,
              row: {
                id: String(j.id),
                title: j.title,
                meta: [`₱${Number(j.hourly_rate) || 0} per hour`, j.department].filter(Boolean).join(' · '),
                badge: hiring
                  ? { text: `${open} ${open === 1 ? 'slot' : 'slots'} open`, tone: 'ok' as const }
                  : { text: 'Filled', tone: 'muted' as const },
              },
            };
          })
          .sort((a, b) => a.order - b.order)
          .slice(0, LIMIT)
          .map((x) => x.row);
        setJobs({ state: 'ready', rows, total: list.length });
      })
      .catch(() => {
        if (alive) setJobs({ state: 'error' });
      });

    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Column
        icon={HandCoins}
        title="Bursaries & emergency aid"
        body="One-time, need-based help for students facing hardship, emergencies or special circumstances."
        load={bursaries}
        emptyText="No open bursaries right now. Check back soon."
        to="/bursary-programs"
        allLabel="See all bursaries"
      />
      <Column
        icon={Briefcase}
        title="Work-study opportunities"
        body="Paid part-time jobs in campus offices and city programs, with hours that fit around your classes."
        load={jobs}
        emptyText="No open positions right now. Check back soon."
        to="/work-study-programs"
        allLabel="See all work-study jobs"
      />
    </div>
  );
}
