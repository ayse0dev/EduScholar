import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  LayoutGrid,
  MapPin,
  Monitor,
  PenLine,
  Timer,
  UserCheck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { getWorkStudyJobs } from '../../api/workStudy';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
import {
  CategoryNav,
  GoodToKnow,
  ListState,
  SeeAlso,
  StepsSection,
  type CategoryOption,
} from '../../components/public/ProgramPageParts';
import { useStudentApply } from '../../hooks/useStudentApply';
import { useMyApplied } from '../../hooks/useMyApplied';
import { useAuth } from '../../context/AuthContext';
import { WorkStudyApplyDialog } from '../../components/programs/WorkStudyApplyDialog';
import { MyShifts } from '../../components/student/MyShifts';

interface PublicJob {
  id: number | string;
  title: string;
  department?: string | null;
  location?: string | null;
  schedule?: string | null;
  employer_type?: string | null;
  hourly_rate?: number | string | null;
  max_hours_per_week?: number | string | null;
  slots_available?: number | string | null;
  slots_filled?: number | string | null;
  supervisor_name?: string | null;
  supervisor?: string | null;
  description?: string | null;
  requirements?: string[] | string | null;
  status?: string | null;
  job_code?: string | null;
}

const ALL = 'all';
const peso = (n: number) => `₱${n.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;

function iconForDepartment(dept: string): LucideIcon {
  const d = dept.toLowerCase();
  if (d.includes('library')) return BookOpen;
  if (d.includes('tech') || d.includes(' it') || d.startsWith('it') || d.includes('computer')) return Monitor;
  if (d.includes('youth') || d.includes('community') || d.includes('program')) return Users;
  return Briefcase;
}

function requirementsOf(job: PublicJob): string[] {
  if (Array.isArray(job.requirements)) return job.requirements.map(String).filter(Boolean);
  if (typeof job.requirements === 'string' && job.requirements.trim()) {
    try {
      const parsed = JSON.parse(job.requirements);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      return job.requirements.split(/[;\n]/).map((r) => r.trim()).filter(Boolean);
    }
  }
  return [];
}

export const WorkStudyProgramsPage: React.FC = () => {
  const apply = useStudentApply();
  const { user } = useAuth();
  const { applied, markApplied } = useMyApplied('Work-Study');
  const [searchParams, setSearchParams] = useSearchParams();
  const wantedRef = useRef(searchParams.get('apply'));
  const [applying, setApplying] = useState<PublicJob | null>(null);
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [department, setDepartment] = useState(ALL);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    getWorkStudyJobs()
      .then((data) => {
        if (!alive) return;
        const list = (Array.isArray(data) ? data : []) as PublicJob[];
        setJobs(list);
        setState('ready');
        const wanted = wantedRef.current;
        const match = wanted && user?.role === 'student' ? list.find((j) => String(j.id) === wanted) : undefined;
        if (match) {
          wantedRef.current = null;
          if (match.status === 'Open' && (Number(match.slots_available) || 0) > (Number(match.slots_filled) || 0)) setApplying(match);
        }
      })
      .catch(() => {
        if (alive) setState('error');
      });
    return () => {
      alive = false;
    };
  }, [attempt, user?.role]);

  useEffect(() => {
    if (!searchParams.has('apply')) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('apply');
        return next;
      },
      { replace: true }
    );
  }, [searchParams, setSearchParams]);

  const retry = () => {
    setState('loading');
    setAttempt((n) => n + 1);
  };

  const departments: CategoryOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    jobs.forEach((j) => {
      const dept = j.department || 'Other offices';
      counts.set(dept, (counts.get(dept) || 0) + 1);
    });
    const plural = (n: number) => `${n} ${n === 1 ? 'position' : 'positions'}`;
    return [
      { id: ALL, label: 'All positions', detail: plural(jobs.length), icon: LayoutGrid },
      ...[...counts.entries()].map(([dept, n]) => ({ id: dept, label: dept, detail: plural(n), icon: iconForDepartment(dept) })),
    ];
  }, [jobs]);

  const active = departments.some((d) => d.id === department) ? department : ALL;
  const shown = active === ALL ? jobs : jobs.filter((j) => (j.department || 'Other offices') === active);
  const activeLabel = departments.find((d) => d.id === active)?.label ?? 'All positions';

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans transition-colors duration-200 flex flex-col justify-between gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/', label: 'Home' }}
        current="Work-study programs"
        eyebrow="Earn while you study"
        title="Work-study opportunities"
        description="Paid part-time jobs in campus offices and city programs, with hours capped so they fit around your classes. Log your hours online and get paid for the time your supervisor approves."
      />

      <main className="max-w-7xl mx-auto space-y-10 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-16 flex-1 w-full">
        <MyShifts />

        <section className="space-y-5" aria-labelledby="job-list-title">
          <div>
            <h2 id="job-list-title" className="font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">
              Open positions
            </h2>
            <p className="text-sm text-[var(--ink-soft)] mt-1">Browse by office to see the pay, schedule and what each job needs.</p>
          </div>

          {state !== 'ready' || jobs.length === 0 ? (
            <ListState
              state={state === 'ready' ? 'empty' : state}
              emptyTitle="No open positions right now"
              emptyBody="New work-study jobs are posted here and in the portal. Check back soon."
              onRetry={retry}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)] items-start">
              <CategoryNav label="Offices" controls="job-cards" options={departments} value={active} onChange={setDepartment} />

              <div id="job-cards" key={active} className="space-y-4 min-w-0 animate-in fade-in duration-300">
                <p className="m-0 text-sm font-semibold text-[var(--ink-soft)]">
                  {activeLabel} · {shown.length} {shown.length === 1 ? 'position' : 'positions'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {shown.map((job) => {
                    const rate = Number(job.hourly_rate) || 0;
                    const hours = Number(job.max_hours_per_week) || 0;
                    const total = Math.max(0, Number(job.slots_available) || 0);
                    const filled = Math.max(0, Number(job.slots_filled) || 0);
                    const open = Math.max(0, total - filled);
                    const share = total > 0 ? Math.round((open / total) * 100) : 0;
                    const full = open === 0 || job.status !== 'Open';
                    const reqs = requirementsOf(job);
                    const supervisor = job.supervisor_name || job.supervisor;
                    return (
                      <article
                        key={job.id}
                        className="flex flex-col p-5 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow)] hover:border-[color-mix(in_srgb,var(--brand)_35%,var(--line))] transition-all"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-xs font-bold">
                            {job.employer_type || 'Work-study'}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                              full ? 'bg-[var(--surface-3)] text-[var(--ink-soft)]' : 'bg-[var(--ok-soft)] text-[var(--ok)]'
                            }`}
                          >
                            {full ? 'Filled' : 'Hiring'}
                          </span>
                        </div>
                        <h3 className="mt-3 font-heading font-bold text-base text-[var(--heading)] leading-snug">{job.title}</h3>
                        {job.department && <p className="m-0 mt-0.5 text-xs font-semibold text-[var(--ink-soft)]">{job.department}</p>}
                        {job.description && <p className="mt-2 mb-0 text-sm text-[var(--ink-soft)] leading-relaxed">{job.description}</p>}

                        <p className="mt-3 text-[0.72rem] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">Pay</p>
                        <p className="m-0 text-lg font-bold text-[var(--brand-dark)] leading-tight">
                          {peso(rate)} <span className="text-sm font-semibold text-[var(--ink-soft)]">per hour</span>
                        </p>
                        {rate > 0 && hours > 0 && (
                          <p className="m-0 mt-0.5 text-xs text-[var(--ink-soft)]">Up to {peso(rate * hours)} a week</p>
                        )}

                        <dl className="mt-4 space-y-2 text-xs">
                          {hours > 0 && (
                            <div className="flex items-start gap-2">
                              <dt className="sr-only">Hours</dt>
                              <Timer className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                              <dd className="m-0 text-[var(--ink)]">Up to {hours} hours a week</dd>
                            </div>
                          )}
                          {job.schedule && (
                            <div className="flex items-start gap-2">
                              <dt className="sr-only">Schedule</dt>
                              <CalendarClock className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                              <dd className="m-0 text-[var(--ink)]">{job.schedule}</dd>
                            </div>
                          )}
                          {job.location && (
                            <div className="flex items-start gap-2">
                              <dt className="sr-only">Location</dt>
                              <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                              <dd className="m-0 text-[var(--ink)]">{job.location}</dd>
                            </div>
                          )}
                          {supervisor && (
                            <div className="flex items-start gap-2">
                              <dt className="sr-only">Supervisor</dt>
                              <UserCheck className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                              <dd className="m-0 text-[var(--ink)]">Supervisor: {supervisor}</dd>
                            </div>
                          )}
                        </dl>

                        {total > 0 && (
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[var(--ink-soft)]">Slots open</span>
                              <span className={`font-bold ${share <= 25 ? 'text-[var(--warn)]' : 'text-[var(--ok)]'}`}>
                                {open} of {total}
                              </span>
                            </div>
                            <div
                              className="mt-1.5 h-2 rounded-full bg-[var(--surface-3)] overflow-hidden"
                              role="meter"
                              aria-label="Slots open"
                              aria-valuemin={0}
                              aria-valuemax={total}
                              aria-valuenow={open}
                            >
                              <div className={`h-full rounded-full ${share <= 25 ? 'bg-[var(--warn)]' : 'bg-[var(--ok)]'}`} style={{ width: `${share}%` }} />
                            </div>
                          </div>
                        )}

                        <div className="mt-4 mb-5 border-y border-[var(--line-soft)]">
                          <details className="group py-2.5">
                            <summary className="flex items-center justify-between gap-2 cursor-pointer list-none text-sm font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden">
                              <span className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" /> What you need
                                {reqs.length > 0 && <span className="text-xs font-medium text-[var(--ink-soft)]">({reqs.length})</span>}
                              </span>
                              <ChevronDown className="h-4 w-4 text-[var(--ink-soft)] transition-transform group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            {reqs.length ? (
                              <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink)] leading-relaxed">
                                {reqs.map((r) => (
                                  <li key={r} className="flex items-start gap-2">
                                    <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden="true" />
                                    <span>{r}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-2.5 mb-0 text-xs text-[var(--ink-soft)] leading-relaxed">
                                Open to enrolled Quezon City students. The supervisor will share any other requirements after you apply.
                              </p>
                            )}
                          </details>
                        </div>

                        <button
                          type="button"
                          disabled={full || !!applied[String(job.id)]}
                          onClick={() => apply(`/work-study-programs?apply=${encodeURIComponent(String(job.id))}`, () => setApplying(job))}
                          className="mt-auto w-full inline-flex items-center justify-center gap-2 h-10 rounded-[var(--gs-radius-sm)] text-sm font-bold bg-[var(--brand)] text-[color:var(--on-brand)] hover:bg-[var(--brand-dark)] disabled:bg-[var(--surface-3)] disabled:text-[var(--ink-soft)] disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          {applied[String(job.id)] ? `Applied · ${applied[String(job.id)]}` : full ? 'Position filled' : 'Apply for this job'}
                          {!full && !applied[String(job.id)] && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        <StepsSection
          title="How work-study works"
          subtitle="From applying to getting paid, it all runs through your EduScholar student account."
          steps={[
            { icon: UserRound, title: 'Sign in as a student', body: 'Create a free account or sign in, then pick a position that fits your schedule.' },
            { icon: PenLine, title: 'Apply with your schedule', body: 'Pick the days and times you are free and add any skills. The supervisor reviews your application and lets you know.' },
            { icon: Clock, title: 'Log your hours', body: 'After you start, record each shift in the portal with your time in, time out and tasks done.' },
            { icon: CheckCircle2, title: 'Get paid for approved hours', body: 'Your supervisor approves your logs, and approved hours are paid at the job’s hourly rate.' },
          ]}
        />

        <GoodToKnow
          items={[
            'You can have one active work-study application at a time.',
            'Weekly hours are capped for every job so work never gets in the way of your classes.',
            'Work-study can be held together with a scholarship or a bursary.',
          ]}
        />

        <SeeAlso
          links={[
            { to: '/scholar-prog-available', title: 'Scholarship programs', body: 'Grants for academic, athletic, arts and leadership achievers, plus a need-based track.' },
            { to: '/bursary-programs', title: 'Bursaries & emergency aid', body: 'One-time need-based help for students facing hardship or emergencies.' },
          ]}
        />
      </main>

      <PublicFooter />

      {applying && <WorkStudyApplyDialog job={applying} onClose={() => setApplying(null)} onApplied={markApplied} />}
    </div>
  );
};

export default WorkStudyProgramsPage;
