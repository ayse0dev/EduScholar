import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { getMyApplications, updateApplicationStatus } from '../../api/applications';
import { Button } from '../ui/Button';
import { formatCurrency, formatDate } from '../../utils/cn';
import { availabilityLine, parseFormData, readWorkStudyAnswers, NOT_SELECTED_NOTE_JOB, WAITLIST_NOTE_BURSARY } from '../../utils/workStudyApplication';

type Kind = 'Bursary' | 'Work-Study';
type Bucket = 'review' | 'awarded' | 'waitlisted' | 'declined' | 'all';

export interface ApplicantFocus {
  id: string;
  label: string;
}

interface Row {
  id: number;
  status?: string;
  program_id?: string;
  program_name?: string;
  title?: string;
  job_id?: number | string | null;
  amount?: number | string;
  applicant_name?: string;
  applicant_email?: string;
  student_id?: string;
  submission_date?: string;
  created_at?: string;
  notes?: string;
  form_data?: unknown;
}

const AWARDED = ['approved', 'granted', 'awarded', 'paid', 'disbursed', 'released'];
const DECLINED = ['rejected', 'disapproved', 'denied', 'cancelled'];

const bucketOf = (status?: string): Exclude<Bucket, 'all'> => {
  const s = String(status || '').toLowerCase();
  if (AWARDED.includes(s)) return 'awarded';
  if (DECLINED.includes(s)) return 'declined';
  if (s === 'waitlisted') return 'waitlisted';
  return 'review';
};

const formOf = (r: Row): Record<string, unknown> => parseFormData(r.form_data);

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

const TONE: Record<Exclude<Bucket, 'all'>, string> = {
  review: 'bg-[var(--brand-soft)] text-[var(--brand-dark)]',
  awarded: 'bg-[var(--ok-soft)] text-[var(--ok)]',
  waitlisted: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  declined: 'bg-[var(--danger-soft)] text-[var(--danger)]',
};

export function ProgramApplicants({
  kind,
  focus,
  onClearFocus,
  onChanged,
  loader,
  readOnly,
  waitingNote,
}: {
  kind: Kind;
  focus: ApplicantFocus | null;
  onClearFocus: () => void;
  onChanged: () => void;
  loader?: () => Promise<unknown[]>;
  readOnly?: boolean;
  waitingNote?: (row: { job_id?: number | string | null }) => string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [picked, setBucket] = useState<Bucket | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const work = kind === 'Work-Study';
  const words = work
    ? { award: 'Hire', awarded: 'Hired', decline: 'Not selected', declined: 'Not selected' }
    : { award: 'Approve', awarded: 'Approved', decline: 'Reject', declined: 'Rejected' };

  useEffect(() => {
    let alive = true;
    (loader ? loader() : getMyApplications({ type: kind }).then((res) => (Array.isArray(res.data) ? res.data : []) as unknown[]))
      .then((list) => {
        if (!alive) return;
        setRows(list as Row[]);
        setState('ready');
      })
      .catch(() => {
        if (alive) setState('error');
      });
    return () => {
      alive = false;
    };
  }, [kind, attempt, loader]);

  const inFocus = (r: Row) => {
    if (!focus) return true;
    return work ? String(r.job_id) === focus.id : String(r.program_id || '').replace(/^bursary-/, '') === focus.id;
  };
  const scoped = rows.filter(inFocus);
  const count = (b: Bucket) => (b === 'all' ? scoped.length : scoped.filter((r) => bucketOf(r.status) === b).length);
  const fallback: Bucket = count('review') > 0 ? 'review' : (['waitlisted', 'awarded', 'declined'] as Bucket[]).find((b) => count(b) > 0) || 'review';
  const bucket: Bucket = picked ?? fallback;
  const shown = bucket === 'all' ? scoped : scoped.filter((r) => bucketOf(r.status) === bucket);

  const decide = async (r: Row, status: 'Approved' | 'Waitlisted' | 'Rejected') => {
    let note: string | undefined;
    if (status === 'Rejected') {
      const reason = window.prompt(`Reason for "${words.decline}" (the student will see it):`);
      if (reason === null) return;
      note = reason.trim() || (work ? NOT_SELECTED_NOTE_JOB : undefined);
    }
    if (status === 'Waitlisted') {
      note = work ? undefined : WAITLIST_NOTE_BURSARY;
    }
    setBusy(r.id);
    try {
      await updateApplicationStatus(r.id, status, note, note);
      const label = status === 'Approved' ? words.awarded : status === 'Rejected' ? words.declined : 'Waitlisted';
      toast.success(`${r.applicant_name || 'Applicant'}: ${label}.`);
      setAttempt((n) => n + 1);
      onChanged();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not update this application.', { duration: 8000 });
    } finally {
      setBusy(null);
    }
  };

  const chips: [Bucket, string][] = [
    ['review', 'To review'],
    ['awarded', words.awarded],
    ['waitlisted', 'Waitlisted'],
    ['declined', words.declined],
    ['all', 'All'],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {chips.map(([b, label]) => (
          <button
            key={b}
            type="button"
            aria-pressed={bucket === b}
            onClick={() => setBucket(b)}
            className={`h-8 px-3 rounded-full text-xs font-bold border cursor-pointer ${
              bucket === b ? 'bg-[var(--brand)] border-[var(--brand)] text-[color:var(--on-brand)]' : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--brand)]'
            }`}
          >
            {label} ({count(b)})
          </button>
        ))}
        {focus && (
          <span className="inline-flex items-center gap-1.5 h-8 pl-3 pr-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink)]">
            {focus.label}
            <button type="button" onClick={onClearFocus} aria-label="Show applicants for every program" className="p-0.5 rounded-full hover:bg-[var(--surface-3)] cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
      </div>

      {state === 'loading' && <div className="text-sm text-[var(--ink-soft)] py-8 text-center">Loading applicants…</div>}
      {state === 'error' && (
        <div className="text-sm text-[var(--ink-soft)] py-8 text-center">
          Applicants could not be loaded.{' '}
          <button type="button" className="font-bold text-[var(--brand)] cursor-pointer" onClick={() => { setState('loading'); setAttempt((n) => n + 1); }}>
            Try again
          </button>
        </div>
      )}
      {state === 'ready' && shown.length === 0 && (
        <div className="text-sm text-[var(--ink-soft)] py-8 text-center">No applicants in this list.</div>
      )}

      {state === 'ready' && shown.length > 0 && (
        <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)]">
          {shown.map((r) => {
            const f = formOf(r);
            const b = bucketOf(r.status);
            const statement = typeof f.statement === 'string' ? f.statement : '';
            const income = Number(f.householdMonthlyIncome);
            const open = b === 'review' || b === 'waitlisted';
            const avail = work ? availabilityLine(readWorkStudyAnswers(r.form_data)) : '';
            return (
              <li key={r.id} className="py-4 flex flex-col lg:flex-row lg:items-start gap-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--heading)]">{r.applicant_name || 'Student'}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[0.72rem] font-bold ${TONE[b]}`}>
                      {b === 'awarded' ? words.awarded : b === 'declined' ? words.declined : r.status || 'Under Review'}
                    </span>
                  </div>
                  <p className="m-0 text-xs text-[var(--ink-soft)]">
                    {[r.student_id, r.applicant_email, `Filed ${formatDate(r.submission_date || r.created_at || '')}`].filter(Boolean).join(' · ')}
                  </p>
                  <p className="m-0 text-xs text-[var(--ink)]">
                    Applied for <strong>{r.program_name || r.title}</strong>
                    {!work && Number(r.amount) > 0 && <> · {formatCurrency(Number(r.amount))}</>}
                    {!work && Number.isFinite(income) && income > 0 && <> · Household income {formatCurrency(income)}/month</>}
                  </p>
                  {work && (
                    <p className="m-0 text-xs text-[var(--ink)]">
                      <span className="font-bold">Available:</span> {avail || <span className="text-[var(--ink-soft)]">not given</span>}
                    </p>
                  )}
                  {statement ? (
                    <p className="m-0 text-sm text-[var(--ink)] whitespace-pre-line bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] p-3">{statement}</p>
                  ) : (
                    <p className="m-0 text-xs italic text-[var(--ink-soft)]">{work ? 'No note to the supervisor.' : 'No statement given.'}</p>
                  )}
                  {!open && r.notes && <p className="m-0 text-xs text-[var(--ink-soft)]">Note sent: {r.notes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 lg:justify-end shrink-0">
                  {work && (
                    <Link
                      to={`/work-study/applicants/${r.id}`}
                      className="inline-flex items-center h-8 px-3 rounded-[var(--gs-radius-sm)] border border-[var(--brand)] text-xs font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
                    >
                      Review
                    </Link>
                  )}
                  {readOnly ? (
                    <span className="text-xs text-[var(--ink-soft)] text-right max-w-[16rem]">
                      {open ? (waitingNote ? waitingNote(r) : 'Waiting for the supervisor') : 'Decided by the supervisor'}
                    </span>
                  ) : open ? (
                    <>
                      <Button size="sm" variant="primary" disabled={busy === r.id} onClick={() => decide(r, 'Approved')}>{words.award}</Button>
                      {b !== 'waitlisted' && (
                        <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => decide(r, 'Waitlisted')}>Waitlist</Button>
                      )}
                      <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => decide(r, 'Rejected')}>{words.decline}</Button>
                    </>
                  ) : (
                    <span className="text-xs text-[var(--ink-soft)]">Decided</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
