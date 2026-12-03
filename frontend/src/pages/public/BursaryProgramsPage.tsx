import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  FolderUp,
  HandCoins,
  HeartHandshake,
  LayoutGrid,
  LifeBuoy,
  PenLine,
  UserRound,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import { getBursaries } from '../../api/scholarships';
import { getOpportunities } from '../../api/opportunities';
import { formatCurrency, formatDate } from '../../utils/cn';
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
import { BursaryApplyDialog } from '../../components/programs/BursaryApplyDialog';

interface PublicBursary {
  id: number | string;
  title: string;
  type?: string | null;
  amount: number | string;
  deadline?: string | null;
  eligibility?: string | null;
  description?: string | null;
  requirement_notes?: string | null;
  status?: string | null;
  income_tier?: string | null;
  required_documents?: string[] | string | null;
}

interface PartnerBursary {
  id: number | string;
  title: string;
  provider_name?: string | null;
  funding_type?: string | null;
  amount?: number | string | null;
  deadline?: string | null;
  eligibility_badge?: string | null;
  external_url?: string | null;
  location?: string | null;
  status?: string | null;
}

const ALL = 'all';

function iconForType(type: string): LucideIcon {
  const t = type.toLowerCase();
  if (t.includes('emergency') || t.includes('calamity') || t.includes('crisis')) return LifeBuoy;
  if (t.includes('sector') || t.includes('solo') || t.includes('pwd')) return HeartHandshake;
  if (t.includes('hardship')) return HandCoins;
  return WalletCards;
}

function documentsOf(b: PublicBursary): string[] {
  if (Array.isArray(b.required_documents)) return b.required_documents.filter(Boolean);
  if (typeof b.required_documents === 'string' && b.required_documents.trim()) {
    return b.required_documents.split(/[,;\n]/).map((d) => d.trim()).filter(Boolean);
  }
  return [];
}

function isPast(date?: string | null): boolean {
  if (!date) return false;
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end.getTime() < Date.now();
}

function safeUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export const BursaryProgramsPage: React.FC = () => {
  const apply = useStudentApply();
  const { user } = useAuth();
  const { applied, markApplied } = useMyApplied('Bursary');
  const [searchParams, setSearchParams] = useSearchParams();
  const wantedRef = useRef(searchParams.get('apply'));
  const [applying, setApplying] = useState<PublicBursary | null>(null);
  const [bursaries, setBursaries] = useState<PublicBursary[]>([]);
  const [partners, setPartners] = useState<PartnerBursary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [category, setCategory] = useState(ALL);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([getBursaries(), getOpportunities({ category: 'Bursary' })]).then(([own, external]) => {
      if (!alive) return;
      if (own.status === 'fulfilled') {
        const list = (Array.isArray(own.value.data) ? own.value.data : []) as unknown as PublicBursary[];
        setBursaries(list);
        setState('ready');
        const wanted = wantedRef.current;
        const match = wanted && user?.role === 'student' ? list.find((b) => String(b.id) === wanted) : undefined;
        if (match) {
          wantedRef.current = null;
          if (match.status !== 'Upcoming' && !isPast(match.deadline)) setApplying(match);
        }
      } else {
        setState('error');
      }
      if (external.status === 'fulfilled') {
        const rows = (Array.isArray(external.value.data) ? external.value.data : []) as unknown as PartnerBursary[];
        setPartners(rows.filter((p) => String(p.status || '').toLowerCase() !== 'closed'));
      }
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

  const categories: CategoryOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    bursaries.forEach((b) => {
      const type = b.type || 'General bursary';
      counts.set(type, (counts.get(type) || 0) + 1);
    });
    const plural = (n: number) => `${n} ${n === 1 ? 'bursary' : 'bursaries'}`;
    return [
      { id: ALL, label: 'All bursaries', detail: plural(bursaries.length), icon: LayoutGrid },
      ...[...counts.entries()].map(([type, n]) => ({ id: type, label: type, detail: plural(n), icon: iconForType(type) })),
    ];
  }, [bursaries]);

  const activeCategory = categories.some((c) => c.id === category) ? category : ALL;
  const shown = activeCategory === ALL ? bursaries : bursaries.filter((b) => (b.type || 'General bursary') === activeCategory);
  const activeLabel = categories.find((c) => c.id === activeCategory)?.label ?? 'All bursaries';

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans transition-colors duration-200 flex flex-col justify-between gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/', label: 'Home' }}
        current="Bursary programs"
        eyebrow="Need-based financial aid"
        title="Bursaries & emergency aid"
        description="One-time financial help for Quezon City students facing hardship, emergencies or special circumstances. Unlike scholarships, bursaries are based on need, not grades."
      />

      <main className="max-w-7xl mx-auto space-y-10 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-16 flex-1 w-full">
        <section className="space-y-5" aria-labelledby="bursary-list-title">
          <div>
            <h2 id="bursary-list-title" className="font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">
              Bursaries offered
            </h2>
            <p className="text-sm text-[var(--ink-soft)] mt-1">Pick a type to see who can apply, the award and what to prepare.</p>
          </div>

          {state !== 'ready' || bursaries.length === 0 ? (
            <ListState
              state={state === 'ready' ? 'empty' : state}
              emptyTitle="No open bursaries right now"
              emptyBody="New bursaries are announced here and in the portal. Check back soon."
              onRetry={retry}
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)] items-start">
              <CategoryNav label="Bursary types" controls="bursary-cards" options={categories} value={activeCategory} onChange={setCategory} />

              <div id="bursary-cards" key={activeCategory} className="space-y-4 min-w-0 animate-in fade-in duration-300">
                <p className="m-0 text-sm font-semibold text-[var(--ink-soft)]">
                  {activeLabel} · {shown.length} {shown.length === 1 ? 'bursary' : 'bursaries'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {shown.map((b) => {
                    const docs = documentsOf(b);
                    const upcoming = b.status === 'Upcoming';
                    const closed = isPast(b.deadline);
                    const appliedStatus = applied[String(b.id)];
                    const canApply = !upcoming && !closed && !appliedStatus;
                    return (
                      <article
                        key={b.id}
                        className="flex flex-col p-5 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow)] hover:border-[color-mix(in_srgb,var(--brand)_35%,var(--line))] transition-all"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-xs font-bold">
                            {b.type || 'General bursary'}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                              closed
                                ? 'bg-[var(--surface-3)] text-[var(--ink-soft)]'
                                : upcoming
                                ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                                : 'bg-[var(--ok-soft)] text-[var(--ok)]'
                            }`}
                          >
                            {closed ? 'Deadline passed' : upcoming ? 'Opens soon' : 'Open now'}
                          </span>
                        </div>
                        <h3 className="mt-3 font-heading font-bold text-base text-[var(--heading)] leading-snug">{b.title}</h3>
                        {b.description && <p className="mt-1.5 text-sm text-[var(--ink-soft)] leading-relaxed">{b.description}</p>}

                        <p className="mt-3 text-[0.72rem] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">Award</p>
                        <p className="text-lg font-bold text-[var(--brand-dark)] leading-tight">{formatCurrency(b.amount)}</p>

                        <dl className="grid grid-cols-2 gap-2 mt-4 text-xs">
                          <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)]">
                            <dt className="text-[var(--ink-soft)] font-semibold">Deadline</dt>
                            <dd className="m-0 mt-0.5 font-bold text-[var(--ink)]">{b.deadline ? formatDate(b.deadline) : 'Rolling'}</dd>
                          </div>
                          <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)]">
                            <dt className="text-[var(--ink-soft)] font-semibold">Household income</dt>
                            <dd className="m-0 mt-0.5 font-bold text-[var(--ink)]">{b.income_tier || 'Any, need-based'}</dd>
                          </div>
                        </dl>

                        <div className="mt-4 mb-5 divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
                          <details className="group py-2.5">
                            <summary className="flex items-center justify-between gap-2 cursor-pointer list-none text-sm font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden">
                              <span className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" /> Who can apply
                              </span>
                              <ChevronDown className="h-4 w-4 text-[var(--ink-soft)] transition-transform group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink)] leading-relaxed">
                              <li className="flex items-start gap-2">
                                <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden="true" />
                                <span>{b.eligibility || 'Enrolled Quezon City resident students with a documented financial need.'}</span>
                              </li>
                              {b.requirement_notes && (
                                <li className="flex items-start gap-2">
                                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden="true" />
                                  <span>{b.requirement_notes}</span>
                                </li>
                              )}
                            </ul>
                          </details>
                          <details className="group py-2.5">
                            <summary className="flex items-center justify-between gap-2 cursor-pointer list-none text-sm font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden">
                              <span className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-[var(--warn)]" aria-hidden="true" /> Documents to prepare
                                {docs.length > 0 && <span className="text-xs font-medium text-[var(--ink-soft)]">({docs.length})</span>}
                              </span>
                              <ChevronDown className="h-4 w-4 text-[var(--ink-soft)] transition-transform group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            {docs.length ? (
                              <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink-soft)] leading-relaxed">
                                {docs.map((d) => (
                                  <li key={d} className="flex items-start gap-2">
                                    <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--ink-soft)]" aria-hidden="true" />
                                    <span>{d}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-2.5 mb-0 text-xs text-[var(--ink-soft)] leading-relaxed">
                                The scholarship office will tell you which documents to send after you apply.
                              </p>
                            )}
                          </details>
                        </div>

                        <button
                          type="button"
                          disabled={!canApply}
                          onClick={() => apply(`/bursary-programs?apply=${encodeURIComponent(String(b.id))}`, () => setApplying(b))}
                          className="mt-auto w-full inline-flex items-center justify-center gap-2 h-10 rounded-[var(--gs-radius-sm)] text-sm font-bold bg-[var(--brand)] text-[color:var(--on-brand)] hover:bg-[var(--brand-dark)] disabled:bg-[var(--surface-3)] disabled:text-[var(--ink-soft)] disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          {appliedStatus ? `Applied · ${appliedStatus}` : closed ? 'Applications closed' : upcoming ? 'Opens soon' : 'Apply for this bursary'}
                          {canApply && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {partners.length > 0 && (
          <section className="space-y-5" aria-labelledby="partner-bursaries-title">
            <div>
              <h2 id="partner-bursaries-title" className="font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">
                Bursaries from partner agencies
              </h2>
              <p className="text-sm text-[var(--ink-soft)] mt-1">
                Offered by other government offices and partners. Apply on the provider's own website.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {partners.map((p) => {
                const url = safeUrl(p.external_url);
                return (
                  <article key={p.id} className="flex flex-col p-5 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
                    <p className="m-0 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">{p.provider_name || 'Partner agency'}</p>
                    <h3 className="mt-1.5 font-heading font-bold text-base text-[var(--heading)] leading-snug">{p.title}</h3>
                    <dl className="mt-3 space-y-1 text-xs text-[var(--ink-soft)]">
                      {p.amount !== null && p.amount !== undefined && Number(p.amount) > 0 && (
                        <div className="flex justify-between gap-2"><dt>Award</dt><dd className="m-0 font-bold text-[var(--ink)]">{formatCurrency(p.amount)}</dd></div>
                      )}
                      {p.funding_type && <div className="flex justify-between gap-2"><dt>Type</dt><dd className="m-0 font-semibold text-[var(--ink)]">{p.funding_type}</dd></div>}
                      {p.eligibility_badge && <div className="flex justify-between gap-2"><dt>For</dt><dd className="m-0 font-semibold text-[var(--ink)] text-right">{p.eligibility_badge}</dd></div>}
                      <div className="flex justify-between gap-2">
                        <dt>Deadline</dt>
                        <dd className="m-0 font-semibold text-[var(--ink)]">
                          {p.deadline ? `${formatDate(p.deadline)}${isPast(p.deadline) ? ' (passed)' : ''}` : 'See provider'}
                        </dd>
                      </div>
                    </dl>
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] no-underline"
                      >
                        Visit provider site <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <StepsSection
          title="How to apply for a bursary"
          subtitle="Everything happens online through your EduScholar student account."
          steps={[
            { icon: UserRound, title: 'Sign in as a student', body: 'Create a free account or sign in. Bursaries are open to Quezon City resident students.' },
            { icon: PenLine, title: 'Tell us your need', body: 'Choose a bursary, write a short statement of your situation and enter your monthly household income.' },
            { icon: FolderUp, title: 'Send your documents', body: 'Upload the documents listed for the bursary, such as your Certificate of Indigency, when the office asks for them.' },
            { icon: Bell, title: 'Get the decision', body: 'The scholarship office reviews your request. You get a notification in the portal when it moves to the next step.' },
          ]}
        />

        <GoodToKnow
          items={[
            'You can have one active bursary application at a time. Wait for the decision before applying for another.',
            'A bursary can be held together with a scholarship or a work-study job. Reviewers check for overlapping aid when both are approved.',
            'Your household income and statement are used only to assess your need and are protected under the Data Privacy Act (RA 10173).',
          ]}
        />

        <SeeAlso
          links={[
            { to: '/scholar-prog-available', title: 'Scholarship programs', body: 'Grants for academic, athletic, arts and leadership achievers, plus a need-based track.' },
            { to: '/work-study-programs', title: 'Work-study opportunities', body: 'Paid part-time campus and city jobs that fit around your classes.' },
          ]}
        />
      </main>

      <PublicFooter />

      {applying && <BursaryApplyDialog bursary={applying} onClose={() => setApplying(null)} onApplied={markApplied} />}
    </div>
  );
};

export default BursaryProgramsPage;
