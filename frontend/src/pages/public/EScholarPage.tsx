import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  RotateCw,
  Sparkles,
  ArrowRight,
  LayoutDashboard,
  Users,
  X,
  AlertTriangle,
  Lock,
  LogIn,
  UserPlus,
  FileSearch,
  BookOpen,
  LifeBuoy,
  ClipboardCheck,
  type LucideIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { QCSPAlumniModal } from '../../components/public/QCSPAlumniModal';
import { useAuth } from '../../context/AuthContext';
import {
  saveActiveStudentApplication,
  clearActiveStudentApplication,
} from '../../utils/scholarshipPrograms';
import { getMyApplications } from '../../api/applications';
import { needsRevision } from '../../components/student/aidStatus';
import { useWebSocket } from '../../context/WebSocketContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';

type AppLike = {
  id?: number | string;
  type?: string;
  status?: string;
  notes?: string;
  title?: string;
  program_name?: string;
  reference_id?: string;
  application_code?: string;
  submission_date?: string;
};

const isActiveScholarship = (a: AppLike) =>
  String(a.type || 'Scholarship').toLowerCase() === 'scholarship' && !['rejected', 'cancelled'].includes(String(a.status || '').toLowerCase());

const toUnified = (a: AppLike) => ({
  id: a.reference_id || a.application_code || a.id,
  program_name: a.program_name || a.title,
  scholarshipTitle: a.program_name || a.title,
  status: a.status,
  submissionDate: a.submission_date,
  notes: a.notes,
  type: a.type || 'Scholarship',
});

const CARD = 'rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]';
const PRIMARY_BTN = 'w-full font-bold text-sm text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)] cursor-pointer disabled:opacity-70';

function ServiceCard({
  icon: Icon,
  audience,
  title,
  desc,
  locked,
  children,
}: {
  icon: LucideIcon;
  audience: string;
  title: string;
  desc: string;
  locked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article
      className={`${CARD} flex flex-col p-6 transition-all ${
        locked ? '' : 'hover:shadow-[var(--shadow)] hover:border-[color-mix(in_srgb,var(--brand)_35%,var(--line))]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`h-12 w-12 rounded-[var(--gs-radius)] flex items-center justify-center shrink-0 ${
            locked ? 'bg-[var(--surface-3)] text-[var(--ink-soft)]' : 'bg-[var(--brand-soft)] text-[var(--brand)]'
          }`}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="px-2.5 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink-soft)]">
          {audience}
        </span>
      </div>
      <h3 className="m-0 mt-4 font-heading font-bold text-lg text-[var(--heading)]">{title}</h3>
      <p className="m-0 mt-1.5 mb-5 text-sm text-[var(--ink-soft)] leading-relaxed">{desc}</p>
      <div className="mt-auto">{children}</div>
    </article>
  );
}

function LockedNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 flex items-start gap-2 p-3 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line-soft)] text-sm text-[var(--ink-soft)]">
      <Lock className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export const EScholarPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscribeToTable } = useWebSocket();
  const location = useLocation();
  const [isAlumniModalOpen, setIsAlumniModalOpen] = useState(false);
  const [blockedModalOpen, setBlockedModalOpen] = useState(false);
  const [showPopup, setShowPopup] = useState(true);

  const [activeApp, setActiveApp] = useState<any | null>(null);
  const [isCheckingApp, setIsCheckingApp] = useState(false);

  const syncApplicationFromDb = React.useCallback(async () => {
    if (!user) {
      setActiveApp(null);
      return;
    }
    try {
      const res = await getMyApplications();
      const apps = Array.isArray(res.data) ? res.data : [];
      const active = apps.find((a: any) => needsRevision(a.status)) || apps.find(isActiveScholarship);

      if (active) {
        const unified = toUnified(active);
        if (isActiveScholarship(active)) saveActiveStudentApplication(unified);
        setActiveApp(unified);
      } else {
        clearActiveStudentApplication(user.email);
        setActiveApp(null);
      }
    } catch (err) {
      console.warn('[EScholarPage] Error querying applications from database:', err);
    }
  }, [user]);

  useEffect(() => {
    syncApplicationFromDb();
  }, [syncApplicationFromDb]);

  useEffect(() => {
    const unsub = subscribeToTable('applications', () => {
      syncApplicationFromDb();
    });
    return () => unsub();
  }, [subscribeToTable, syncApplicationFromDb]);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('eduscholar_app_sync');
      channel.onmessage = (e) => {
        if (e.data?.type === 'APPLICATION_UPDATED') {
          syncApplicationFromDb();
        }
      };
      return () => channel.close();
    }
  }, [syncApplicationFromDb]);

  const handleStartNewApplication = async () => {
    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent('/scholar-prog-available'));
      return;
    }

    setIsCheckingApp(true);
    try {
      const res = await getMyApplications({ type: 'Scholarship' });
      const apps = Array.isArray(res.data) ? res.data : [];
      const active = apps.find(isActiveScholarship);

      if (active) {
        const unified = toUnified(active);
        saveActiveStudentApplication(unified);
        setActiveApp(unified);
        setBlockedModalOpen(true);
        return;
      }

      clearActiveStudentApplication(user.email);
      setActiveApp(null);
      navigate('/scholar-prog-available');
    } catch (err) {
      console.warn('[EScholarPage] Network check error, checking cached state:', err);
      if (activeApp && isActiveScholarship(activeApp)) {
        setBlockedModalOpen(true);
      } else {
        navigate('/scholar-prog-available');
      }
    } finally {
      setIsCheckingApp(false);
    }
  };

  useEffect(() => {
    if (location.state?.openPopup) {
      setShowPopup(true);
    }
  }, [location]);

  const isRenewalWindowOpen = Boolean(
    user &&
      (user.status === 'Active Renewal' ||
        user.status === 'Renewal Open' ||
        (user as any).isRenewalTerm === true ||
        (user as any).is_renewal_term === true)
  );

  const isConfirmedGraduate = Boolean(
    user &&
      (user.status === 'Graduated' ||
        (user as any).isGraduated === true ||
        (user as any).is_graduated === true ||
        (user.department && user.department.toLowerCase().includes('alumni')))
  );

  const firstName = user?.name ? String(user.name).trim().split(/\s+/)[0] : '';

  const guides: { to: string; title: string; desc: string; icon: LucideIcon }[] = [
    { to: '/scholar-prog-available', title: 'Browse programs', desc: 'Compare tracks, grant amounts and requirements.', icon: FileSearch },
    { to: '/scholar-eguide', title: 'Read the E-Guide', desc: 'Grant matrix, step-by-step procedures and policies.', icon: BookOpen },
    { to: '/contact', title: 'Get help', desc: 'Raise a ticket with the scholarship help desk.', icon: LifeBuoy },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/', label: 'Home' }}
        current={<>E-SCHOLAR Hub</>}
        title={<>E-SCHOLAR: Education & Scholarship Services</>}
        description={<>The Quezon City Local Government Unit (LGU QC) Scholarship Program provides ₱5,000 educational fund grant along with ₱5,000 semestral stipend allowance for eligible Quezon City resident scholars.</>}
      />

      <main className="max-w-6xl mx-auto space-y-10 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-16">
        {!user ? (
          <section className={`${CARD} p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5`}>
            <span className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
              <LogIn className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">Sign in to use the E-SCHOLAR services</h2>
              <p className="m-0 mt-1 text-sm text-[var(--ink-soft)] leading-relaxed">
                Your account lets you apply, track your application, renew each term and receive payout updates.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/login?redirect=%2Fe-scholar" className="no-underline">
                <Button variant="primary" size="md" className="font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]" leftIcon={<LogIn className="h-4 w-4" />}>
                  Sign in
                </Button>
              </Link>
              <Link to="/signup" className="no-underline">
                <Button variant="outline" size="md" className="font-bold" leftIcon={<UserPlus className="h-4 w-4" />}>
                  Create account
                </Button>
              </Link>
            </div>
          </section>
        ) : activeApp && needsRevision(activeApp.status) ? (
          <section className={`${CARD} p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5 border-[color-mix(in_srgb,var(--danger)_35%,var(--line))]`}>
            <span className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="m-0 text-sm font-bold text-[var(--danger)]">{firstName ? `${firstName}, your application needs a fix` : 'Your application needs a fix'}</p>
              <h2 className="m-0 mt-0.5 font-heading font-bold text-lg text-[var(--heading)] leading-snug">
                {activeApp.program_name || activeApp.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
              </h2>
              <p className="m-0 mt-2 text-sm text-[var(--ink)] leading-relaxed">
                {activeApp.notes || 'The review office needs a corrected or missing document. Open your application to see the details.'}
              </p>
              {activeApp.id && <p className="m-0 mt-1.5 text-xs text-[var(--ink-soft)]">Reference {activeApp.id}</p>}
            </div>
            <Link to="/applications" className="no-underline shrink-0">
              <Button variant="primary" size="md" className="font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Fix my application
              </Button>
            </Link>
          </section>
        ) : activeApp ? (
          <section className={`${CARD} p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5 border-[color-mix(in_srgb,var(--brand)_30%,var(--line))]`}>
            <span className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
              <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="m-0 text-sm text-[var(--ink-soft)]">{firstName ? `Hi ${firstName}, your application is in progress` : 'Your application is in progress'}</p>
              <h2 className="m-0 mt-0.5 font-heading font-bold text-lg text-[var(--heading)] leading-snug">
                {activeApp.program_name || activeApp.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
              </h2>
              <p className="m-0 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold capitalize">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" aria-hidden="true" />
                  {activeApp.status || 'Under Review'}
                </span>
                {activeApp.id && <span className="text-[var(--ink-soft)]">Reference {activeApp.id}</span>}
              </p>
            </div>
            <Link to="/dashboard" className="no-underline shrink-0">
              <Button variant="primary" size="md" className="font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Track my application
              </Button>
            </Link>
          </section>
        ) : (
          <section className={`${CARD} p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5`}>
            <span className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">{firstName ? `Welcome, ${firstName}` : 'Welcome'}</h2>
              <p className="m-0 mt-1 text-sm text-[var(--ink-soft)] leading-relaxed">
                You have no active application yet. Pick a program to start your application for Academic Year 2026-2027.
              </p>
            </div>
          </section>
        )}

        <section className="space-y-5">
          <div>
            <h2 className="m-0 font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">E-SCHOLAR Core Services & Applications</h2>
            <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
              Select a service to start your scholarship journey, submit tracer forms, or link university accounts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <ServiceCard
              icon={Sparkles}
              audience="First-Time Applicants"
              title="New Application"
              desc="Start a fresh scholarship application for Academic Year 2026-2027. Fill out personal details and COR."
            >
              {activeApp && isActiveScholarship(activeApp) ? (
                <LockedNote>
                  You already have an active application. Only one application can be in process at a time.
                </LockedNote>
              ) : (
                <div className="space-y-3">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleStartNewApplication}
                    disabled={isCheckingApp}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className={PRIMARY_BTN}
                  >
                    {isCheckingApp ? 'Verifying Records...' : user ? 'Start New Application' : 'Sign in to apply'}
                  </Button>
                  <Link to="/scholar-prog-available" className="block text-center text-sm font-bold text-[var(--brand)] hover:underline">
                    Need to choose a track? Browse Available Programs
                  </Link>
                </div>
              )}
            </ServiceCard>

            <ServiceCard
              icon={LayoutDashboard}
              audience="Scholar Portal"
              title="Scholar Dashboard"
              desc="Access your personal scholar dashboard to track application status, view disbursement schedules, and manage student profile."
            >
              <Link to="/dashboard" className="no-underline block">
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />} className={PRIMARY_BTN}>
                  Go to Scholar Dashboard
                </Button>
              </Link>
            </ServiceCard>

            <ServiceCard
              icon={RotateCw}
              audience="Existing Scholars"
              title="Renewal Application"
              desc="One-click semestral renewal for existing QCSP scholars. Submit latest GWA transcript and enrollment COR."
              locked={!isRenewalWindowOpen}
            >
              {isRenewalWindowOpen ? (
                <Link to="/renewal" className="no-underline block">
                  <Button variant="primary" size="md" leftIcon={<RotateCw className="h-4 w-4" />} className={PRIMARY_BTN}>
                    Submit Renewal Application
                  </Button>
                </Link>
              ) : (
                <LockedNote>Opens for active scholars during the announced renewal window each term.</LockedNote>
              )}
            </ServiceCard>

            <ServiceCard
              icon={Users}
              audience="Graduates & Alumni"
              title="QCSP Alumni Info Sheet"
              desc="Official graduate tracer sheet for QCSP alumni to record current employment, career updates, and testimonials."
              locked={!isConfirmedGraduate}
            >
              {isConfirmedGraduate ? (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setIsAlumniModalOpen(true)}
                  leftIcon={<UserCheck className="h-4 w-4" />}
                  className={PRIMARY_BTN}
                >
                  Fill Out Alumni Info Sheet
                </Button>
              ) : (
                <LockedNote>Available once your account is confirmed as a QCSP graduate.</LockedNote>
              )}
            </ServiceCard>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">Helpful guides</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {guides.map((g) => {
              const Icon = g.icon;
              return (
                <Link
                  key={g.to}
                  to={g.to}
                  className={`${CARD} group flex items-start gap-3 p-4 no-underline hover:border-[color-mix(in_srgb,var(--brand)_35%,var(--line))] hover:shadow-[var(--shadow)] transition-all`}
                >
                  <span className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 font-bold text-sm text-[var(--heading)]">
                      {g.title}
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--brand)] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                    <span className="block mt-0.5 text-sm text-[var(--ink-soft)] leading-snug">{g.desc}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <PublicFooter />

      {showPopup && (
        <div
          onClick={() => setShowPopup(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-lg animate-fade-in-backdrop cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[92vh] flex items-center justify-center cursor-default animate-popup-slide-in transform transition-all"
          >
            <button
              onClick={() => setShowPopup(false)}
              className="absolute -top-4 -right-4 z-20 p-3 rounded-full bg-slate-900/90 text-white hover:bg-[var(--danger)] border-2 border-white shadow-[var(--shadow-lg)] transition-all duration-300 cursor-pointer transform hover:scale-115 hover:rotate-90 animate-scale-in"
              title="Close Announcement"
              aria-label="Close announcement"
            >
              <X className="h-5 w-5" />
            </button>

            <img
              src="/pop-up.webp"
              alt="QCSP Scholarship Announcement"
              className="max-w-full max-h-[88vh] w-auto h-auto object-contain rounded-[var(--gs-radius)] shadow-[0_25px_60px_-15px_rgba(37,99,235,0.5)] border-2 border-white/20 transition-transform duration-300 hover:scale-[1.03] cursor-pointer"
            />
          </div>
        </div>
      )}

      <QCSPAlumniModal
        isOpen={isAlumniModalOpen}
        onClose={() => setIsAlumniModalOpen(false)}
      />

      {blockedModalOpen && activeApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-lg animate-in fade-in duration-150">
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 sm:p-8 max-w-lg w-full shadow-[var(--shadow-lg)] space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center font-bold shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] ">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] leading-snug">
                    Active Scholarship Application Detected
                  </h3>
                  <p className="text-xs text-[var(--ink-soft)] font-medium">
                    Quezon City Scholarship Program (QCSP) Policy
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlockedModalOpen(false)}
                aria-label="Close"
                className="p-2 rounded-[var(--gs-radius-sm)] text-[var(--ink-soft)] hover:text-[var(--ink-soft)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] space-y-2 text-xs text-[var(--ink)] leading-relaxed">
              <p className="font-bold">
                You currently have an active submitted application on record:
              </p>
              <div className="bg-[var(--surface)] p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] space-y-1">
                <p className="font-bold text-[var(--ink)] text-xs">
                  {activeApp.program_name || activeApp.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-[var(--ink-soft)] ">
                  <span>Status:</span>
                  <span className="font-bold text-[var(--brand)] capitalize">
                    {activeApp.status || 'Under Review'}
                  </span>
                  <span>•</span>
                  <span>ID: {activeApp.id || activeApp.scholarshipId || 'QCSP-2026-REF'}</span>
                </div>
              </div>
              <p className="text-[11px] text-[var(--warn)] ">
                *In accordance with QCSP Committee Governance, applicants may only hold <strong>one (1) active scholarship program application</strong> at a time. Duplicate submissions to other programs are disabled while this application is in process.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBlockedModalOpen(false)}
                className="font-bold"
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)] shadow-[var(--shadow-sm)]"
              >
                Track My Application →
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EScholarPage;
