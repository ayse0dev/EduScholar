import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, HandCoins, type LucideIcon } from 'lucide-react';
import { getMyApplications } from '../../api/applications';
import { formatCurrency, formatDate } from '../../utils/cn';
import { aidStage, HIRED_STATUSES, needsRevision, STEPS, TONE_CLASS, type AidKind } from './aidStatus';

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
  notes?: string;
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
      {needsRevision(app.status) && (
        <div className="rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,var(--line))] bg-[var(--danger-soft)] p-3">
          <p className="m-0 text-xs font-bold text-[var(--danger)]">What you need to fix</p>
          <p className="m-0 mt-1 text-sm text-[var(--ink)] leading-relaxed">{app.notes || 'The review office needs a corrected or missing document.'}</p>
          <Link to="/applications" className="inline-block mt-2 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
            Fix my application
          </Link>
        </div>
      )}
    </div>
  );
}

function Panel({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-4 border-b border-[var(--line-soft)]">
        <span className="portal-tab-icon shrink-0">
          <Icon size={18} />
        </span>
        <h3 className="m-0 font-heading font-bold text-base text-[var(--heading)]">{title}</h3>
      </header>
      <div className="flex-1 p-5">{children}</div>
    </section>
  );
}

export function CampusAidStatus() {
  const [apps, setApps] = useState<AppRow[]>([]);
  const [state, setState] = useState<Load>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    getMyApplications()
      .then((res) => {
        if (!alive) return;
        setApps((Array.isArray(res.data) ? res.data : []) as unknown as AppRow[]);
        setState('ready');
      })
      .catch(() => {
        if (alive) setState('error');
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const reload = () => setAttempt((n) => n + 1);

  const bursaryApps = apps.filter((a) => String(a.type).toLowerCase() === 'bursary');
  const jobApps = apps.filter((a) => String(a.type).toLowerCase() === 'work-study');
  const latestBursary = bursaryApps[0];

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

  if (!latestBursary && jobApps.length === 0) return null;

  return (
    <div className={`grid gap-5 ${latestBursary && jobApps.length > 0 ? 'lg:grid-cols-2' : ''}`}>
      {latestBursary && (
      <Panel icon={HandCoins} title="Bursary">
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
      </Panel>
      )}

      {jobApps.length > 0 && (
      <Panel icon={Briefcase} title="Work-study">
          <div className="space-y-5">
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
      </Panel>
      )}
    </div>
  );
}
