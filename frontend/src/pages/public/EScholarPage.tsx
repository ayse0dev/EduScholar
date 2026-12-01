import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  RotateCw,
  Sparkles,
  ArrowRight,
  LayoutDashboard,
  Users,
  X,
  AlertTriangle
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { QCSPAlumniModal } from '../../components/public/QCSPAlumniModal';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  saveActiveStudentApplication,
  clearActiveStudentApplication,
} from '../../utils/scholarshipPrograms';
import { getMyApplications } from '../../api/applications';
import { useWebSocket } from '../../context/WebSocketContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
export const EScholarPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { subscribeToTable } = useWebSocket();
  const location = useLocation();
  const [isAlumniModalOpen, setIsAlumniModalOpen] = useState(false);
  const [eservicesOpen, setEservicesOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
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
      const active = apps.find((a: any) => {
        const s = String(a.status || '').toLowerCase();
        return s !== 'rejected' && s !== 'cancelled';
      });

      if (active) {
        const unified = {
          id: active.reference_id || active.application_code || active.id,
          program_name: active.program_name || active.title,
          scholarshipTitle: active.program_name || active.title,
          status: active.status,
          submissionDate: active.submission_date,
        };
        saveActiveStudentApplication(unified);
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
      const res = await getMyApplications();
      const apps = Array.isArray(res.data) ? res.data : [];
      const active = apps.find((a: any) => {
        const s = String(a.status || '').toLowerCase();
        return s !== 'rejected' && s !== 'cancelled';
      });

      if (active) {
        const unified = {
          id: active.reference_id || active.application_code || active.id,
          program_name: active.program_name || active.title,
          scholarshipTitle: active.program_name || active.title,
          status: active.status,
          submissionDate: active.submission_date,
        };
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
      if (activeApp) {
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

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (eservicesOpen && !target.closest('.escholar-eservices-dropdown')) {
        setEservicesOpen(false);
      }
      if (userDropdownOpen && !target.closest('.escholar-user-dropdown')) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [eservicesOpen, userDropdownOpen]);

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

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/education-scholarship', label: t('nav.eduScholarTitle') }}
        current={<>E-SCHOLAR Hub</>}
        title={<>E-SCHOLAR: Education & Scholarship Services</>}
        description={<>The Quezon City Local Government Unit (LGU QC) Scholarship Program provides ₱5,000 educational fund grant along with ₱5,000 semestral stipend allowance for eligible Quezon City resident scholars.</>}
      />

      <main className="max-w-7xl mx-auto space-y-8 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-300 pb-16">
        <section className="space-y-6 pt-4">
          <div>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[var(--ink)] flex items-center gap-3">
              E-SCHOLAR Core Services & Applications
            </h2>
            <p className="text-sm text-[var(--ink-soft)] font-medium mt-1">
              Select a service to start your scholarship journey, submit tracer forms, or link university accounts
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card hoverEffect className="bg-[color-mix(in_srgb,var(--brand)_7%,var(--surface))] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] shadow-[var(--shadow-sm)] flex flex-col justify-between p-2 rounded-[var(--gs-radius)]">
              <CardHeader className="space-y-3 p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand)] text-white flex items-center justify-center font-bold shadow-[var(--shadow-sm)] shrink-0">
                    <LayoutDashboard className="h-6 w-6" />
                  </div>
                  <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] font-bold px-3 py-1 text-xs">Scholar Portal</Badge>
                </div>
                <CardTitle className="text-xl font-bold">Scholar Dashboard</CardTitle>
                <CardDescription className="text-xs sm:text-sm leading-relaxed font-medium">
                  Access your personal scholar dashboard to track application status, view disbursement schedules, and manage student profile.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-6 pb-6 pt-0">
                <Link to="/dashboard">
                  <Button
                    variant="primary"
                    size="lg"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="w-full font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/20 py-3 text-sm cursor-pointer"
                  >
                    Go to Scholar Dashboard →
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {!activeApp && (
              <Card hoverEffect className="bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] flex flex-col justify-between p-2 rounded-[var(--gs-radius)]">
                <CardHeader className="space-y-3 p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand)] text-white flex items-center justify-center font-bold shadow-[var(--shadow-sm)] shrink-0">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] font-bold px-3 py-1 text-xs">First-Time Applicants</Badge>
                  </div>
                  <CardTitle className="text-xl font-bold">New Application</CardTitle>
                  <CardDescription className="text-xs sm:text-sm leading-relaxed font-medium">
                    Start a fresh scholarship application for Academic Year 2026-2027. Fill out personal details and COR.
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-6 pb-6 pt-0">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleStartNewApplication}
                    disabled={isCheckingApp}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="w-full font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/20 py-3 text-sm cursor-pointer disabled:opacity-70"
                  >
                    {isCheckingApp ? 'Verifying Records...' : 'Start New Application'}
                  </Button>
                  <div className="text-center pt-2">
                    <Link
                      to="/scholar-prog-available"
                      className="text-xs font-bold text-[var(--brand)] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Need to choose a track? Browse Available Programs</span>
                      <span>→</span>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

            {isRenewalWindowOpen && (
              <Card hoverEffect className="bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] flex flex-col justify-between p-2 rounded-[var(--gs-radius)]">
                <CardHeader className="space-y-3 p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand)] text-white flex items-center justify-center font-bold shadow-[var(--shadow-sm)] shrink-0">
                      <RotateCw className="h-6 w-6" />
                    </div>
                    <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] font-bold px-3 py-1 text-xs">Existing Scholars</Badge>
                  </div>
                  <CardTitle className="text-xl font-bold">Renewal Application</CardTitle>
                  <CardDescription className="text-xs sm:text-sm leading-relaxed font-medium">
                    One-click semestral renewal for existing QCSP scholars. Submit latest GWA transcript and enrollment COR.
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-6 pb-6 pt-0">
                  <Link to="/renewal">
                    <Button variant="primary" size="lg" leftIcon={<RotateCw className="h-4 w-4" />} className="w-full font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/20 py-3 text-sm cursor-pointer">
                      Submit Renewal Application
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {isConfirmedGraduate && (
              <Card hoverEffect className="bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] flex flex-col justify-between p-2 rounded-[var(--gs-radius)]">
                <CardHeader className="space-y-3 p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand)] text-white flex items-center justify-center font-bold shadow-[var(--shadow-sm)] shrink-0">
                      <Users className="h-6 w-6" />
                    </div>
                    <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] font-bold px-3 py-1 text-xs">Graduates & Alumni</Badge>
                  </div>
                  <CardTitle className="text-xl font-bold">QCSP Alumni Info Sheet</CardTitle>
                  <CardDescription className="text-xs sm:text-sm leading-relaxed font-medium">
                    Official graduate tracer sheet for QCSP alumni to record current employment, career updates, and testimonials.
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-6 pb-6 pt-0">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => setIsAlumniModalOpen(true)}
                    leftIcon={<UserCheck className="h-4 w-4" />}
                    className="w-full font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/20 py-3 text-sm cursor-pointer"
                  >
                    Fill Out Alumni Info Sheet
                  </Button>
                </CardContent>
              </Card>
            )}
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
                className="font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)]"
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
