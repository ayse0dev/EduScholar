import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Plus, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getMyApplications } from '../../api/applications';
import { getWorkStudyJobs, getWorkStudyLogs, type WorkStudyLog } from '../../api/workStudy';
import { formatCurrency, formatDate } from '../../utils/cn';
import { HIRED_STATUSES, startOfWeek, TONE_CLASS } from './aidStatus';
import { LogHoursDialog, type HiredJob } from './LogHoursDialog';

interface AppRow {
  type?: string;
  status?: string;
  program_name?: string;
  title?: string;
  job_id?: number | string | null;
}

interface JobRow {
  id: number | string;
  title: string;
  hourly_rate?: number | string;
  max_hours_per_week?: number | string;
}

const logTone: Record<string, string> = {
  Approved: TONE_CLASS.ok,
  Rejected: TONE_CLASS.bad,
  'Pending Approval': TONE_CLASS.warn,
};

export function MyShifts() {
  const { user } = useAuth();
  const isStudent = user?.role === 'student';
  const [apps, setApps] = useState<AppRow[]>([]);
  const [logs, setLogs] = useState<WorkStudyLog[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    if (!isStudent) return;
    let alive = true;
    Promise.allSettled([getMyApplications({ type: 'Work-Study' }), getWorkStudyLogs(), getWorkStudyJobs()]).then(([a, l, j]) => {
      if (!alive) return;
      if (a.status === 'fulfilled' && Array.isArray(a.value.data)) setApps(a.value.data as unknown as AppRow[]);
      if (l.status === 'fulfilled' && Array.isArray(l.value)) setLogs(l.value as WorkStudyLog[]);
      if (j.status === 'fulfilled' && Array.isArray(j.value)) setJobs(j.value as JobRow[]);
    });
    return () => {
      alive = false;
    };
  }, [isStudent, attempt]);

  const hired: (HiredJob & { rate: number; cap: number })[] = useMemo(() => {
    const seen = new Set<string>();
    return apps
      .filter((a) => a.job_id != null && HIRED_STATUSES.includes(String(a.status).toLowerCase()))
      .flatMap((a) => {
        const id = String(a.job_id);
        if (seen.has(id)) return [];
        seen.add(id);
        const job = jobs.find((j) => String(j.id) === id);
        return [{ id, title: job?.title || a.program_name || a.title || 'Work-study job', rate: Number(job?.hourly_rate) || 0, cap: Number(job?.max_hours_per_week) || 0 }];
      });
  }, [apps, jobs]);

  if (!isStudent || hired.length === 0) return null;

  const weekStart = startOfWeek().getTime();
  const weekHours = logs
    .filter((l) => l.status !== 'Rejected' && new Date(l.work_date).getTime() >= weekStart)
    .reduce((s, l) => s + Number(l.hours_logged || 0), 0);
  const approved = logs.filter((l) => l.status === 'Approved');
  const approvedHours = approved.reduce((s, l) => s + Number(l.hours_logged || 0), 0);
  const earned = approved.reduce((s, l) => s + Number(l.hours_logged || 0) * Number(l.hourly_rate || hired.find((h) => h.id === String(l.job_id))?.rate || 0), 0);
  const pending = logs.filter((l) => l.status === 'Pending Approval').length;
  const cap = hired.reduce((s, h) => s + h.cap, 0);

  return (
    <section id="my-shifts" aria-labelledby="my-shifts-title" className="space-y-4 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="my-shifts-title" className="m-0 font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">
            My shifts
          </h2>
          <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
            You work as <strong className="text-[var(--ink)]">{hired.map((h) => h.title).join(', ')}</strong>. Log each shift after you work it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLogOpen(true)}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-[color:var(--on-brand)] text-sm font-bold hover:bg-[var(--brand-dark)] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" /> Log hours
        </button>
      </div>

      <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] p-5 space-y-4">
        <dl className="m-0 grid grid-cols-3 gap-3 text-center">
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">This week</dt>
            <dd className="m-0 mt-0.5 font-heading font-bold text-xl text-[var(--heading)]">
              {weekHours}
              {cap > 0 && <span className="text-xs font-semibold text-[var(--ink-soft)]"> / {cap} h</span>}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Approved</dt>
            <dd className="m-0 mt-0.5 font-heading font-bold text-xl text-[var(--heading)]">{approvedHours} h</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-soft)]">Earned</dt>
            <dd className="m-0 mt-0.5 font-heading font-bold text-xl text-[var(--ok)]">{formatCurrency(earned)}</dd>
          </div>
        </dl>
        {cap > 0 && weekHours > cap && <p className="m-0 text-xs font-semibold text-[var(--warn)]">You are over your weekly hour limit. Check with your supervisor.</p>}
        {logs.length > 0 ? (
          <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)] border-t border-[var(--line-soft)]">
            {logs.slice(0, 5).map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block text-[var(--ink)]">
                    {formatDate(l.work_date)} · {Number(l.hours_logged)} h
                  </span>
                  <span className="block text-xs text-[var(--ink-soft)] truncate">{l.tasks_completed}</span>
                </span>
                <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${logTone[l.status] ?? TONE_CLASS.info}`}>
                  {l.status === 'Approved' ? <CheckCircle2 className="h-3 w-3" /> : l.status === 'Rejected' ? <XCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                  {l.status === 'Pending Approval' ? 'Waiting' : l.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-[var(--ink-soft)] border-t border-[var(--line-soft)] pt-3">No shifts logged yet.</p>
        )}
        {pending > 0 && (
          <p className="m-0 text-xs text-[var(--ink-soft)]">
            {pending} {pending === 1 ? 'shift is' : 'shifts are'} waiting for your supervisor.
          </p>
        )}
      </div>

      {logOpen && <LogHoursDialog jobs={hired} onClose={() => setLogOpen(false)} onLogged={() => setAttempt((n) => n + 1)} />}
    </section>
  );
}
