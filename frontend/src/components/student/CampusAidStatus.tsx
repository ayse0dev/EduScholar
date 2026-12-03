import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CheckCircle2, Clock, HandCoins, Plus, XCircle, type LucideIcon } from 'lucide-react';
import { getMyApplications } from '../../api/applications';
import { getWorkStudyJobs, getWorkStudyLogs, type WorkStudyLog } from '../../api/workStudy';
import { formatCurrency, formatDate } from '../../utils/cn';
import { aidStage, HIRED_STATUSES, startOfWeek, STEPS, TONE_CLASS, type AidKind } from './aidStatus';
import { LogHoursDialog, type HiredJob } from './LogHoursDialog';

interface AppRow {
  id: number | string;
  type?: string;
  status?: string;
  program_name?: string;
  title?: string;
  reference_id?: string;
  application_code?: string;
  submission_date?: string;
  created_at?: string;
  job_id?: number | string | null;
  amount?: number | string;
}

interface JobRow {
  id: number | string;
  title: string;
  hourly_rate?: number | string;
  max_hours_per_week?: number | string;
}

type Load = 'loading' | 'ready' | 'error';

function Stepper({ kind, status }: { kind: AidKind; status?: string }) {
  const stage = aidStage(status, kind);
  const steps = STEPS[kind];
  return (
    <ol className="m-0 p-0 list-none flex items-start gap-1" aria-label="Application progress">
      {steps.map((name, i) => {
        const n = i + 1;
        const reached = n < stage.step || (n === stage.step && (stage.tone === 'ok' || stage.rejected));
        const current = n === stage.step && !reached;
        const failed = stage.rejected && n === stage.step;
        return (
          <li key={name} className="flex-1 min-w-0" aria-current={n === stage.step ? 'step' : undefined}>
            <span
              className={`block h-1.5 rounded-full ${
                failed ? 'bg-[var(--danger)]' : reached ? 'bg-[var(--ok)]' : current ? 'bg-[var(--warn)]' : 'bg-[var(--surface-3)]'
              }`}
            />
            <span className={`block mt-1.5 text-[0.7rem] leading-tight ${n <= stage.step ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-soft)]'}`}>
              {failed ? stage.label : name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function AppSummary({ app, kind }: { app: AppRow; kind: AidKind }) {
  const stage = aidStage(app.status, kind);
  const filed = app.submission_date || app.created_at;
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 font-semibold text-[var(--heading)] leading-snug">{app.program_name || app.title}</p>
          <p className="m-0 mt-0.5 text-xs text-[var(--ink-soft)]">
            {[app.reference_id || app.application_code, filed ? `Filed ${formatDate(filed)}` : null].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold ${TONE_CLASS[stage.tone]}`}>{stage.label}</span>
      </div>
      <Stepper kind={kind} status={app.status} />
    </div>
  );
}

function Panel({
  icon: Icon,
  title,
  children,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-4 border-b border-[var(--line-soft)]">
        <span className="portal-tab-icon shrink-0">
          <Icon size={18} />
        </span>
        <h3 className="m-0 font-heading font-bold text-base text-[var(--heading)]">{title}</h3>
      </header>
      <div className="flex-1 p-5">{children}</div>
      {footer && <div className="px-5 py-3 border-t border-[var(--line-soft)] bg-[var(--surface-2)]">{footer}</div>}
    </section>
  );
}

function Empty({ text, to, cta }: { text: string; to: string; cta: string }) {
  return (
    <div className="text-center py-4">
      <p className="m-0 text-sm text-[var(--ink-soft)]">{text}</p>
      <Link to={to} className="inline-flex items-center gap-1.5 mt-3 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] no-underline">
        {cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

const logTone: Record<string, string> = {
  Approved: TONE_CLASS.ok,
  Rejected: TONE_CLASS.bad,
  'Pending Approval': TONE_CLASS.warn,
};

export function CampusAidStatus() {
  const [apps, setApps] = useState<AppRow[]>([]);
  const [logs, setLogs] = useState<WorkStudyLog[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [state, setState] = useState<Load>('loading');
  const [attempt, setAttempt] = useState(0);
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([getMyApplications(), getWorkStudyLogs(), getWorkStudyJobs()]).then(([a, l, j]) => {
      if (!alive) return;
      if (a.status !== 'fulfilled') {
        setState('error');
        return;
      }
      setApps((Array.isArray(a.value.data) ? a.value.data : []) as unknown as AppRow[]);
      if (l.status === 'fulfilled' && Array.isArray(l.value)) setLogs(l.value as WorkStudyLog[]);
      if (j.status === 'fulfilled' && Array.isArray(j.value)) setJobs(j.value as JobRow[]);
      setState('ready');
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const reload = () => setAttempt((n) => n + 1);

  const bursaryApps = apps.filter((a) => String(a.type).toLowerCase() === 'bursary');
  const jobApps = apps.filter((a) => String(a.type).toLowerCase() === 'work-study');
  const latestBursary = bursaryApps[0];

  const hired: (HiredJob & { rate: number; cap: number })[] = useMemo(() => {
    const seen = new Set<string>();
    return jobApps
      .filter((a) => a.job_id != null && HIRED_STATUSES.includes(String(a.status).toLowerCase()))
      .flatMap((a) => {
        const id = String(a.job_id);
        if (seen.has(id)) return [];
        seen.add(id);
        const job = jobs.find((j) => String(j.id) === id);
        return [{ id, title: job?.title || a.program_name || a.title || 'Work-study job', rate: Number(job?.hourly_rate) || 0, cap: Number(job?.max_hours_per_week) || 0 }];
      });
  }, [jobApps, jobs]);

  const weekStart = startOfWeek().getTime();
  const counted = logs.filter((l) => l.status !== 'Rejected');
  const weekHours = counted.filter((l) => new Date(l.work_date).getTime() >= weekStart).reduce((s, l) => s + Number(l.hours_logged || 0), 0);
  const approved = logs.filter((l) => l.status === 'Approved');
  const approvedHours = approved.reduce((s, l) => s + Number(l.hours_logged || 0), 0);
  const earned = approved.reduce((s, l) => s + Number(l.hours_logged || 0) * Number(l.hourly_rate || hired.find((h) => h.id === String(l.job_id))?.rate || 0), 0);
  const pending = logs.filter((l) => l.status === 'Pending Approval').length;
  const cap = hired.reduce((s, h) => s + h.cap, 0);

  if (state === 'loading') {
    return (
      <div className="grid gap-5 lg:grid-cols-2" aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className="h-48 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] animate-pulse" />
        ))}
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-6 text-center">
        <p className="m-0 text-sm text-[var(--ink-soft)]">Your bursary and work-study status could not be loaded.</p>
        <button type="button" onClick={reload} className="mt-3 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] cursor-pointer">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel
        icon={HandCoins}
        title="Bursary"
        footer={
          latestBursary && (
            <Link to="/bursary-programs" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] no-underline">
              Browse bursaries <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )
        }
      >
        {latestBursary ? (
          <div className="space-y-4">
            <AppSummary app={latestBursary} kind="Bursary" />
            {HIRED_STATUSES.includes(String(latestBursary.status).toLowerCase()) && Number(latestBursary.amount) > 0 && (
              <p className="m-0 text-sm text-[var(--ink)]">
                Award: <strong>{formatCurrency(latestBursary.amount ?? 0)}</strong>
              </p>
            )}
            {bursaryApps.length > 1 && (
              <p className="m-0 text-xs text-[var(--ink-soft)]">
                {bursaryApps.length - 1} earlier {bursaryApps.length - 1 === 1 ? 'application' : 'applications'} in{' '}
                <Link to="/applications" className="font-semibold text-[var(--brand)]">
                  My applications
                </Link>
                .
              </p>
            )}
          </div>
        ) : (
          <Empty text="You have not applied for a bursary yet." to="/bursary-programs" cta="Browse bursaries" />
        )}
      </Panel>

      <Panel
        icon={Briefcase}
        title="Work-study"
        footer={
          jobApps.length > 0 && (
            <Link to="/work-study-programs" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] no-underline">
              Browse work-study jobs <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )
        }
      >
        {jobApps.length === 0 ? (
          <Empty text="You have not applied for a work-study job yet." to="/work-study-programs" cta="Browse work-study jobs" />
        ) : (
          <div className="space-y-5">
            {hired.length > 0 && (
              <div className="rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="m-0 text-sm text-[var(--ink)]">
                    You work as <strong>{hired.map((h) => h.title).join(', ')}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => setLogOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-[color:var(--on-brand)] text-sm font-bold hover:bg-[var(--brand-dark)] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" /> Log hours
                  </button>
                </div>
                <dl className="m-0 grid grid-cols-3 gap-3 text-center">
                  <div>
                    <dt className="text-xs text-[var(--ink-soft)]">This week</dt>
                    <dd className="m-0 mt-0.5 font-heading font-bold text-lg text-[var(--heading)]">
                      {weekHours}
                      {cap > 0 && <span className="text-xs font-semibold text-[var(--ink-soft)]"> / {cap} h</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-soft)]">Approved</dt>
                    <dd className="m-0 mt-0.5 font-heading font-bold text-lg text-[var(--heading)]">{approvedHours} h</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-soft)]">Earned</dt>
                    <dd className="m-0 mt-0.5 font-heading font-bold text-lg text-[var(--ok)]">{formatCurrency(earned)}</dd>
                  </div>
                </dl>
                {cap > 0 && weekHours > cap && <p className="m-0 text-xs font-semibold text-[var(--warn)]">You are over your weekly hour limit. Check with your supervisor.</p>}
                {logs.length > 0 ? (
                  <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)]">
                    {logs.slice(0, 3).map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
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
                  <p className="m-0 text-xs text-[var(--ink-soft)]">No shifts logged yet. Log each shift after you work it.</p>
                )}
                {pending > 0 && (
                  <p className="m-0 text-xs text-[var(--ink-soft)]">
                    {pending} {pending === 1 ? 'shift is' : 'shifts are'} waiting for your supervisor.
                  </p>
                )}
              </div>
            )}
            <ul className="m-0 p-0 list-none space-y-5">
              {jobApps.slice(0, 3).map((a) => (
                <li key={a.id}>
                  <AppSummary app={a} kind="Work-Study" />
                </li>
              ))}
            </ul>
            {jobApps.length > 3 && (
              <p className="m-0 text-xs text-[var(--ink-soft)]">
                See all {jobApps.length} in{' '}
                <Link to="/applications" className="font-semibold text-[var(--brand)]">
                  My applications
                </Link>
                .
              </p>
            )}
          </div>
        )}
      </Panel>

      {logOpen && <LogHoursDialog jobs={hired} onClose={() => setLogOpen(false)} onLogged={reload} />}
    </div>
  );
}
