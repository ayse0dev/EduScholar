import React, { useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  FileText,
  GraduationCap,
  Info,
  Landmark,
  Layers,
  PenLine,
  RefreshCw,
  Scale,
  School,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Wrench,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../context/LanguageContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';

type SectionId = 'matrix' | 'procedures' | 'governance' | 'policies';

interface MatrixRow {
  track: string;
  tuition?: string;
  tuitionNote?: string;
  stipend: string;
  stipendNote?: string;
}

interface MatrixGroup {
  category: string;
  icon: LucideIcon;
  rows: MatrixRow[];
}

const MATRIX: MatrixGroup[] = [
  {
    category: 'Scholarship for Senior High School Students',
    icon: School,
    rows: [
      { track: 'Academic Scholarship', tuition: 'PHP 20,000', stipend: 'PHP 10,000' },
      { track: 'Specialized Track Scholarship', tuition: 'PHP 20,000', stipend: 'PHP 10,000' },
      { track: 'Athletic and Arts Scholarship', tuition: 'PHP 20,000', stipend: 'PHP 10,000' },
      { track: 'Youth Leaders Scholarship', tuition: 'PHP 20,000', stipend: 'PHP 10,000' },
    ],
  },
  {
    category: 'Scholarship for Tertiary (College) Students',
    icon: GraduationCap,
    rows: [
      { track: 'QC Excel Scholarship*', tuition: 'PHP 110,000', stipend: 'PHP 50,000' },
      { track: 'Academic Scholarship', tuition: 'PHP 80,000', stipend: 'PHP 25,000' },
      { track: 'Athletic and Arts Scholarship', tuition: 'PHP 55,000', stipend: 'PHP 25,000' },
      { track: 'Youth Leaders Scholarship', tuition: 'PHP 55,000', stipend: 'PHP 25,000' },
      {
        track: 'Economic Scholarship (Need-Based)',
        tuition: 'PHP 5,000 / sem',
        tuitionNote: '(PHP 10,000 / yr)',
        stipend: 'PHP 5,000 / sem',
        stipendNote: '(PHP 10,000 / yr)',
      },
    ],
  },
  {
    category: 'Scholarship for Postgraduate Students**',
    icon: Award,
    rows: [{ track: 'Postgraduate / Thesis Grant', tuition: 'PHP 55,000', stipend: 'PHP 50,000**' }],
  },
  {
    category: 'Continuing Education / Vocational Courses',
    icon: Wrench,
    rows: [{ track: 'Short Courses & Board/Bar Review', stipend: 'PHP 10,000' }],
  },
  {
    category: 'Filipino Language & Creative Writing',
    icon: PenLine,
    rows: [{ track: 'Creative Writing and Literary Grant', stipend: '₱10,000 (Fixed) + ₱30,000 (Pub. Aid)' }],
  },
];

const MATRIX_NOTES: [string, string][] = [
  ['*QC Excel Scholarship:', 'Requires Top 10 High School GWA or Top 5% in University, subject to enrollment in priority CHED/LGU identified programs.'],
  ['**Postgraduate Grant Note:', 'Base financial stipend is ₱20,000. An additional ₱30,000 is released upon formal approval and submission of Thesis/Dissertation defense proposals.'],
  ['Disbursement Frequency:', "Tuition fee grants are credited directly to partner schools upon SOA submission; living stipends are disbursed semestrally (or annually for SHS) to the scholar's registered digital cash account."],
];

const NEW_STEPS = [
  { title: 'QCitizen ID Registration', desc: 'Secure an active QCitizen ID through the QC eServices Portal.' },
  { title: 'Portal Sign-in', desc: 'Log in to QC eServices website using your verified QCitizen ID credentials.' },
  { title: 'Form & General Requirements', desc: 'Fill out online application form and upload certified GWA grades, Certificate of Registration (COR), and Enrollment Proof.' },
  { title: 'Evaluator Interview', desc: 'Undergo online or in-person evaluation interview with QCYDO scholarship officers.' },
  { title: 'Track Document Submission', desc: 'Upload track-specific documents (e.g., coach endorsement for athletic, barangay need cert for economic).' },
  { title: 'Approval Notification', desc: 'Receive official eligibility and committee approval notice via SMS and portal inbox.' },
  { title: 'Certificate of Scholarship', desc: 'Download your official digital Certificate of Scholarship directly from the portal.' },
  { title: 'Sworn Attestation & Contract', desc: 'Claim and sign the Sworn Attestation and Scholarship Agreement at the QCYDO office.' },
  { title: 'Statement of Account (SOA)', desc: 'Upload certified Statement of Account (SOA) issued by your educational institution.' },
  { title: 'Electronic Disbursement', desc: 'Receive stipend and tuition electronic release notice via registered GCash / QCitizen Cash Card.' },
];

const RENEWAL_STEPS = [
  { title: 'Portal Login', desc: 'Log in to QC eServices using registered QCitizen email account during the announced renewal window.' },
  { title: 'Upload Academic Credentials', desc: 'Submit previous term Transcript of Records (TOR) or Form 137/138 and current semester Certificate of Registration (COR).' },
  { title: 'Special Case Documents (If applicable)', desc: 'Attach Appeal Form if GWA is slightly below threshold due to valid medical/family reason, or submit LOA notice if deferring.' },
  { title: 'Automated Evaluation Check', desc: 'QCYDO automated system checks grade threshold and verifies school standing for continued eligibility.' },
  { title: 'Upload New Statement of Account (SOA)', desc: 'Submit updated school billing statement for the new academic semester.' },
  { title: 'Stipend Release & Confirmation', desc: 'Receive electronic stipend and tuition remittance confirmation via QCitizen Cash Card.' },
];

const MANDATES: { title: string; desc: string; icon: LucideIcon }[] = [
  { title: 'Policy & Ordinance Execution', desc: 'Directs and supervises city-wide implementation of Ordinance SP-3283 across all 6 districts.', icon: Landmark },
  { title: 'Rules & Regulation Formulation', desc: 'Standardizes application procedures, eligibility guidelines, and termination protocols.', icon: FileText },
  { title: 'Roster of Scholars Approval', desc: 'Reviews and formally adopts the certified Roster of Scholars formulated by QCYDO.', icon: CheckCircle2 },
  { title: 'Appeals & Special Cases', desc: 'Adjudicates scholar appeal petitions regarding GWA exemptions, grade retention, and leave of absence requests.', icon: Scale },
  { title: 'Fund Allocation Advisory', desc: 'Recommends scholarship budget appropriations to the City Council and Local Finance Committee.', icon: Wallet },
];

const MEMBERS = [
  'Sangguniang Panlungsod Chairperson on Education',
  'Head, Quezon City Youth Development Office (QCYDO)',
  'Schools Division Superintendent, DepEd QC',
  'President, Quezon City University (QCU)',
  'SK Federation President',
  'City Treasurer',
  'City Budget Officer',
  'Head, Social Services Development Department (SSDD)',
];

const POLICIES: { title: string; desc: string; icon: LucideIcon; tone: 'brand' | 'ok' | 'warn' }[] = [
  {
    title: 'Residency & Identity',
    desc: 'Applicants must be bona fide residents of Quezon City for at least 1 to 3 years (depending on category) with a registered, verified QCitizen ID card.',
    icon: ShieldCheck,
    tone: 'brand',
  },
  {
    title: 'Grade Retention Threshold',
    desc: 'Scholars must maintain the minimum General Weighted Average (GWA) required per track (85% to 90% for Academic/Excel; passing for Need-Based) with no unexcused failing grades.',
    icon: CheckCircle2,
    tone: 'ok',
  },
  {
    title: 'Community & Civic Service',
    desc: 'Scholars are encouraged to actively participate in QCYDO youth engagement programs, civic initiatives, and community service activities across Quezon City.',
    icon: Sparkles,
    tone: 'warn',
  },
];

const TONE_ICON = {
  brand: 'bg-[var(--brand-soft)] text-[var(--brand)]',
  ok: 'bg-[var(--ok-soft)] text-[var(--ok)]',
  warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
};

const CARD = 'rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]';

function SectionHeading({ title, desc }: { title: string; desc: string }) {
  return (
    <div>
      <h2 className="font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">{title}</h2>
      <p className="text-sm text-[var(--ink-soft)] mt-1 leading-relaxed max-w-3xl">{desc}</p>
    </div>
  );
}

function Timeline({ steps, tone }: { steps: { title: string; desc: string }[]; tone: 'brand' | 'ok' }) {
  const dot = tone === 'brand' ? 'bg-[var(--brand)]' : 'bg-[var(--ok)]';
  return (
    <ol className="relative m-0 p-0 list-none">
      {steps.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && (
            <span aria-hidden="true" className="absolute left-[17px] top-10 bottom-1 w-0.5 rounded-full bg-[var(--line)]" />
          )}
          <span
            className={`relative z-[1] h-9 w-9 shrink-0 rounded-full ${dot} text-[color:var(--on-brand)] font-bold text-sm flex items-center justify-center shadow-[var(--shadow-sm)]`}
          >
            {i + 1}
          </span>
          <div className="pt-1.5 min-w-0">
            <p className="m-0 font-bold text-[0.95rem] text-[var(--heading)] leading-snug">{s.title}</p>
            <p className="m-0 mt-1 text-sm text-[var(--ink-soft)] leading-relaxed">{s.desc}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export const ScholarEguidePage: React.FC = () => {
  const { t } = useLanguage();
  const [active, setActive] = useState<SectionId>('matrix');
  const [procedure, setProcedure] = useState<'new' | 'renewal'>('new');
  const contentRef = useRef<HTMLDivElement>(null);

  const sections: { id: SectionId; label: string; hint: string; icon: LucideIcon }[] = [
    { id: 'matrix', label: t('eguide.tabMatrix'), hint: 'Grants and stipends per track', icon: Wallet },
    { id: 'procedures', label: t('eguide.tabProcedures'), hint: 'How to apply and how to renew', icon: RefreshCw },
    { id: 'governance', label: t('eguide.tabGovernance'), hint: 'Who reviews and approves', icon: Scale },
    { id: 'policies', label: t('eguide.tabPolicies'), hint: 'Rules to keep your scholarship', icon: ShieldCheck },
  ];

  const select = (id: SectionId) => {
    setActive(id);
    const top = contentRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 flex flex-col justify-between gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/education-scholarship', label: t('nav.eduScholarTitle') }}
        current={t('eguide.breadcrumb')}
        title={t('eguide.heroTitle')}
        description={t('eguide.heroSubtitle')}
      />

      <main className="max-w-7xl mx-auto space-y-10 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-16 flex-1 w-full">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] items-start">
          <nav
            aria-label="E-Guide sections"
            className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 snap-x lg:sticky lg:top-24"
          >
            {sections.map((s) => {
              const Icon = s.icon;
              const selected = s.id === active;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={selected}
                  aria-controls="eguide-content"
                  onClick={() => select(s.id)}
                  className={`snap-start shrink-0 lg:shrink w-[230px] lg:w-full flex items-center gap-3 p-3 rounded-[var(--gs-radius)] border text-left transition-all cursor-pointer ${
                    selected
                      ? 'text-[color:var(--on-brand)] bg-[var(--brand)] border-[var(--brand)] shadow-[var(--shadow)]'
                      : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[color-mix(in_srgb,var(--brand)_40%,var(--line))] hover:bg-[var(--brand-soft)]'
                  }`}
                >
                  <span
                    className={`h-10 w-10 rounded-[var(--gs-radius-sm)] flex items-center justify-center shrink-0 ${
                      selected ? 'bg-white/20' : 'bg-[var(--brand-soft)] text-[var(--brand)]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-sm leading-snug">{s.label}</span>
                    <span className={`block text-xs mt-0.5 ${selected ? 'opacity-85' : 'text-[var(--ink-soft)]'}`}>{s.hint}</span>
                  </span>
                  <ChevronRight className={`h-4 w-4 shrink-0 hidden lg:block ${selected ? '' : 'text-[var(--ink-soft)]'}`} aria-hidden="true" />
                </button>
              );
            })}
          </nav>

          <div id="eguide-content" ref={contentRef} key={active} className="min-w-0 space-y-5 scroll-mt-24 animate-in fade-in duration-300">
            {active === 'matrix' && (
              <>
                <SectionHeading
                  title="Official Benefits & Grant Matrix"
                  desc="Complete schedule of maximum tuition fee grants and living stipends per school year authorized under QC Ordinance No. SP-3283, S-2024."
                />

                {MATRIX.map((group) => {
                  const Icon = group.icon;
                  return (
                    <section key={group.category} className={`${CARD} overflow-hidden`}>
                      <header className="flex items-center gap-3 px-5 py-4 border-b border-[var(--line)] bg-[var(--surface-2)]">
                        <span className="h-9 w-9 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="m-0 font-heading font-bold text-base text-[var(--heading)] leading-snug flex-1">{group.category}</h3>
                        <span className="text-xs font-semibold text-[var(--ink-soft)] shrink-0">
                          {group.rows.length} {group.rows.length === 1 ? 'track' : 'tracks'}
                        </span>
                      </header>
                      <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_180px_200px] gap-4 px-5 pt-3 pb-1 text-[0.72rem] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
                        <span>Track</span>
                        <span>Tuition grant / year (max)</span>
                        <span>Stipend per school year</span>
                      </div>
                      <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)]">
                        {group.rows.map((row) => (
                          <li key={row.track} className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_180px_200px] gap-x-4 gap-y-1.5 px-5 py-3.5 hover:bg-[var(--surface-2)] transition-colors">
                            <span className="col-span-2 sm:col-span-1 font-semibold text-sm text-[var(--ink)]">{row.track}</span>
                            <span className="text-sm">
                              <span className="sm:hidden block text-[0.7rem] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">Tuition</span>
                              {row.tuition ? (
                                <span className="font-bold text-[var(--brand-dark)]">
                                  {row.tuition}
                                  {row.tuitionNote && <span className="block text-xs font-normal text-[var(--ink-soft)]">{row.tuitionNote}</span>}
                                </span>
                              ) : (
                                <span className="text-[var(--ink-soft)]">No tuition grant</span>
                              )}
                            </span>
                            <span className="text-sm">
                              <span className="sm:hidden block text-[0.7rem] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">Stipend</span>
                              <span className="font-bold text-[var(--ok)]">
                                {row.stipend}
                                {row.stipendNote && <span className="block text-xs font-normal text-[var(--ink-soft)]">{row.stipendNote}</span>}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}

                <aside className="rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--brand-soft)] p-5">
                  <p className="m-0 flex items-center gap-2 font-bold text-sm text-[var(--brand-dark)]">
                    <Info className="h-4 w-4" aria-hidden="true" /> Good to know
                  </p>
                  <ul className="m-0 mt-3 p-0 list-none space-y-2.5 text-sm text-[var(--ink)] leading-relaxed">
                    {MATRIX_NOTES.map(([label, text]) => (
                      <li key={label}>
                        <strong>{label}</strong> {text}
                      </li>
                    ))}
                  </ul>
                </aside>
              </>
            )}

            {active === 'procedures' && (
              <>
                <SectionHeading
                  title="Step-by-Step Application & Renewal Procedures"
                  desc="Official guide for onboarding new QC scholars and renewing active scholarship accounts each term."
                />

                <div role="group" aria-label="Choose a procedure" className="inline-flex flex-wrap gap-1 p-1 rounded-[var(--gs-radius)] bg-[var(--surface-3)] border border-[var(--line)]">
                  {[
                    { id: 'new' as const, label: 'New applicants', count: NEW_STEPS.length, icon: FileText },
                    { id: 'renewal' as const, label: 'Renewing scholars', count: RENEWAL_STEPS.length, icon: RefreshCw },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const on = procedure === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setProcedure(opt.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold transition-all cursor-pointer ${
                          on ? 'bg-[var(--surface)] text-[var(--brand-dark)] shadow-[var(--shadow-sm)]' : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        {opt.label}
                        <span className={`text-xs font-semibold ${on ? 'text-[var(--brand)]' : ''}`}>{opt.count} steps</span>
                      </button>
                    );
                  })}
                </div>

                {procedure === 'new' ? (
                  <section className={`${CARD} p-5 sm:p-7`}>
                    <header className="flex items-center gap-3 pb-5 mb-6 border-b border-[var(--line-soft)]">
                      <span className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                        <FileText className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">Procedure for New Applicants</h3>
                        <p className="m-0 text-sm font-semibold text-[var(--brand)]">10-Step Digital Onboarding</p>
                      </div>
                    </header>
                    <Timeline steps={NEW_STEPS} tone="brand" />
                  </section>
                ) : (
                  <section className={`${CARD} p-5 sm:p-7`}>
                    <header className="flex items-center gap-3 pb-5 mb-6 border-b border-[var(--line-soft)]">
                      <span className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0">
                        <RefreshCw className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">Scholarship Renewal (Existing Scholars)</h3>
                        <p className="m-0 text-sm font-semibold text-[var(--ok)]">6-Step Term Validation</p>
                      </div>
                    </header>
                    <Timeline steps={RENEWAL_STEPS} tone="ok" />
                    <div className="mt-6 p-4 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] text-sm text-[var(--ink)] leading-relaxed">
                      <strong>Important Renewal Schedule:</strong> Senior High School scholars renew annually at the end of each school year. Tertiary and Postgraduate scholars renew every semester.
                    </div>
                  </section>
                )}
              </>
            )}

            {active === 'governance' && (
              <>
                <SectionHeading
                  title="Scholarship Screening Committee (SSC) Governance"
                  desc="Statutory functions, committee representation, and oversight mandates under Quezon City Ordinance No. SP-3283, S-2024."
                />

                <section className={`${CARD} p-5 sm:p-6`}>
                  <header className="flex items-center gap-3 mb-5">
                    <span className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                      <Layers className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="m-0 font-heading font-bold text-base text-[var(--heading)]">Committee Composition</h3>
                      <p className="m-0 text-sm text-[var(--ink-soft)]">Representation & Voting Members</p>
                    </div>
                  </header>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      ['Head of Committee', 'City Mayor of Quezon City'],
                      ['Chairperson', 'City Administrator'],
                    ].map(([role, who]) => (
                      <div key={role} className="p-4 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_25%,var(--line))]">
                        <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--brand-dark)]">{role}</p>
                        <p className="m-0 mt-1 font-bold text-[var(--heading)]">{who}</p>
                      </div>
                    ))}
                  </div>
                  <p className="m-0 mt-5 mb-2.5 flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                    <Users className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" /> Institutional Members
                  </p>
                  <ul className="m-0 p-0 list-none flex flex-wrap gap-2">
                    {MEMBERS.map((m) => (
                      <li key={m} className="px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--ink)]">
                        {m}
                      </li>
                    ))}
                  </ul>
                </section>

                <div>
                  <h3 className="m-0 mb-3 font-heading font-bold text-base text-[var(--heading)]">Key SSC Mandates & Powers</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {MANDATES.map((m) => {
                      const Icon = m.icon;
                      return (
                        <article key={m.title} className={`${CARD} p-5 flex gap-4`}>
                          <span className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <h4 className="m-0 font-bold text-[0.95rem] text-[var(--heading)]">{m.title}</h4>
                            <p className="m-0 mt-1 text-sm text-[var(--ink-soft)] leading-relaxed">{m.desc}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {active === 'policies' && (
              <>
                <SectionHeading
                  title="General Eligibility & Retention Policies"
                  desc="Core academic, residency, and civic participation guidelines for maintaining active scholarship status."
                />
                <div className="grid md:grid-cols-3 gap-4">
                  {POLICIES.map((p) => {
                    const Icon = p.icon;
                    return (
                      <article key={p.title} className={`${CARD} p-6`}>
                        <span className={`h-11 w-11 rounded-[var(--gs-radius)] flex items-center justify-center ${TONE_ICON[p.tone]}`}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <h3 className="m-0 mt-4 font-heading font-bold text-base text-[var(--heading)]">{p.title}</h3>
                        <p className="m-0 mt-2 text-sm text-[var(--ink-soft)] leading-relaxed">{p.desc}</p>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <section className={`${CARD} p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-6`}>
          <span className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <h3 className="m-0 font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">Ready to View Tracks or Apply?</h3>
            <p className="m-0 mt-1.5 text-sm text-[var(--ink-soft)] max-w-xl leading-relaxed">
              Explore the available scholarship tracks and documentary requirements, or sign in to submit your scholarship application.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/scholar-prog-available" className="no-underline">
              <Button variant="primary" size="md" className="text-[color:var(--on-brand)] font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)]">
                Explore Available Programs <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link to="/scholar-prog-available" className="no-underline">
              <Button variant="outline" size="md" className="font-bold">
                Start Scholarship Application
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default ScholarEguidePage;
