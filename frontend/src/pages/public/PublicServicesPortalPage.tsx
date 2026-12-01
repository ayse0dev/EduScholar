import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  ChevronUp,
  BookOpen,
  FileText,
  BadgeCheck,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const PublicServicesPortalPage: React.FC = () => {
  const [eservicesOpen, setEservicesOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (eservicesOpen && !target.closest('.public-eservices-dropdown')) {
        setEservicesOpen(false);
      }
      if (userDropdownOpen && !target.closest('.public-user-dropdown')) {
        setUserDropdownOpen(false);
      }
    };

    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 250);
    };

    document.addEventListener('mousedown', handleClick);
    window.addEventListener('scroll', handleScroll);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [eservicesOpen, userDropdownOpen]);

  const scrollToEscholarBtn = () => {
    const heroBtn = document.getElementById('e-scholar-hero-section');
    if (heroBtn) {
      heroBtn.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const newRequirements = [
    { code: 'COG', title: 'Certificate of Grades', description: 'Latest school year or semester official grade transcript' },
    { code: 'SOA', title: 'Statement of Account', description: 'Official tuition breakdown / assessment sheet from university' },
    { code: 'COR', title: 'Certificate of Registration', description: 'Current semester officially enrolled subject matrix' },
    { code: 'QC ID (verified)', title: 'Verified QCitizen ID', description: 'Verified QCitizen digital or physical card copy' },
    { code: 'Video Presentation', title: '3-Minute Video Presentation', description: '3-minute self-recorded video explaining why you deserve the scholarship' },
  ];

  const renewalRequirements = [
    { code: 'SOA', title: 'Statement of Account', description: 'Official semestral tuition fee breakdown' },
    { code: 'COG', title: 'Certificate of Grades', description: 'Previous semester passing grade report' },
    { code: 'COR', title: 'Certificate of Registration', description: 'Newly enrolled term subject list' },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-blue-600/20 transition-colors duration-200 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/e-scholar', label: <><Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="font-bold bg-[var(--warn)] hover:bg-[var(--warn)] text-[var(--ink)] shadow-[var(--shadow)] shadow-amber-500/30 text-sm px-6 py-3 rounded-[var(--gs-radius)] cursor-pointer"
              >
                E-Scholar Portal
              </Button></> }}
        title={<>QC Campus Aid Hub – LGU Scholarship Program</>}
        description={<>Official Quezon City Local Government Unit scholarship assistance portal. Empowering Quezon City youth through direct tertiary financial grants, enrollment support, and semestral aid distribution.</>}
      />

      <main className="w-full space-y-0 animate-in fade-in duration-300">
        <section className="w-full bg-[var(--surface)] py-12 sm:py-14 border-b border-[var(--line)] transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[var(--ink)] flex items-center gap-3">
                <BookOpen className="h-7 w-7 text-[var(--brand)] " />
                About the Program
              </h2>
              <p className="text-sm text-[var(--ink-soft)] font-semibold mt-1">QC Campus Aid Hub – Quezon City LGU Scholarship Program Overview</p>
            </div>
            <div className="p-6 sm:p-8 bg-[var(--brand-soft)] border-l-4 border-[var(--brand)] rounded-r-3xl text-[var(--ink)] space-y-4">
              <p className="text-base sm:text-lg leading-relaxed text-[var(--heading)] font-medium">
                The <strong className="text-[var(--heading)] ">QC Campus Aid Hub - LGU Scholarship Program</strong> is a limited-time opportunity for qualified students of Quezon City to receive financial support for their education. Applications are accepted only from <strong className="text-[var(--brand-dark)] ">July 27 to 31, 2026</strong>, so make sure to prepare your requirements early. Don't miss this chance to continue your academic journey with the help of the Quezon City local government!
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
              <div className="p-6 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] space-y-2">
                <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center justify-center font-bold text-lg">📅</div>
                <span className="text-xs font-bold text-[var(--ink-soft)] uppercase tracking-wider block">Application Dates</span>
                <p className="font-bold text-[var(--brand-dark)] text-xl">July 27 – 31, 2026</p>
                <p className="text-xs text-[var(--ink-soft)] font-medium">Strict 5-day filing window enforced by QCYDO</p>
              </div>
              <div className="p-6 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] space-y-2">
                <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center font-bold text-lg">🎓</div>
                <span className="text-xs font-bold text-[var(--ink-soft)] uppercase tracking-wider block">Target Beneficiaries</span>
                <p className="font-bold text-[var(--ok)] text-xl">Quezon City Students</p>
                <p className="text-xs text-[var(--ink-soft)] font-medium">Resident tertiary & vocational students</p>
              </div>
              <div className="p-6 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] space-y-2">
                <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center justify-center font-bold text-lg">💳</div>
                <span className="text-xs font-bold text-[var(--ink-soft)] uppercase tracking-wider block">Disbursement Method</span>
                <p className="font-bold text-[var(--brand-dark)] text-xl">Direct E-Wallet / GCash</p>
                <p className="text-xs text-[var(--ink-soft)] font-medium">Automated electronic stipend payouts</p>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full bg-[var(--surface)] py-12 sm:py-14 border-b border-[var(--line)] transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[var(--ink)] flex items-center gap-3">
                <FileText className="h-7 w-7 text-[var(--brand)] " />
                Requirements for New Applicants
              </h2>
              <p className="text-sm text-[var(--ink-soft)] font-semibold mt-1">Mandatory document submission checklist for fresh applicant verification</p>
            </div>
            <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[var(--surface-2)] border-b border-[var(--line)] text-[var(--ink-soft)] font-bold uppercase text-[11px] tracking-wider">
                    <tr>
                      <th className="p-4 pl-6 sm:pl-8">Requirement</th>
                      <th className="p-4">Document Title</th>
                      <th className="p-4">Specific Description & Guidelines</th>
                      <th className="p-4 text-right pr-6 sm:pr-8">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 font-medium text-[var(--ink)] ">
                    {newRequirements.map((req, i) => (
                      <tr key={i} className="hover:bg-[var(--surface-2)] transition-colors">
                        <td className="p-4 pl-6 sm:pl-8"><span className="font-bold text-[var(--brand-dark)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs inline-block shadow-2xs">{req.code}</span></td>
                        <td className="p-4 font-bold text-[var(--ink)] ">{req.title}</td>
                        <td className="p-4 text-[var(--ink-soft)] leading-relaxed">{req.description}</td>
                        <td className="p-4 text-right pr-6 sm:pr-8"><Badge variant="info" size="md" className="font-bold bg-[var(--brand)] text-white">Required</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full bg-[var(--surface)] py-12 sm:py-14 border-b border-[var(--line)] transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[var(--ink)] flex items-center gap-3">
                <BadgeCheck className="h-7 w-7 text-[var(--ok)] " />
                Requirements for Renewal
              </h2>
              <p className="text-sm text-[var(--ink-soft)] font-semibold mt-1">Semestral continuation requirements for existing QC scholars</p>
            </div>
            <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[var(--surface-2)] border-b border-[var(--line)] text-[var(--ink-soft)] font-bold uppercase text-[11px] tracking-wider">
                    <tr>
                      <th className="p-4 pl-6 sm:pl-8">Requirement</th>
                      <th className="p-4">Document Title</th>
                      <th className="p-4">Specific Description & Guidelines</th>
                      <th className="p-4 text-right pr-6 sm:pr-8">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 font-medium text-[var(--ink)] ">
                    {renewalRequirements.map((req, i) => (
                      <tr key={i} className="hover:bg-[var(--surface-2)] transition-colors">
                        <td className="p-4 pl-6 sm:pl-8"><span className="font-bold text-[var(--ok)] bg-[var(--ok-soft)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs inline-block shadow-2xs">{req.code}</span></td>
                        <td className="p-4 font-bold text-[var(--ink)] ">{req.title}</td>
                        <td className="p-4 text-[var(--ink-soft)] leading-relaxed">{req.description}</td>
                        <td className="p-4 text-right pr-6 sm:pr-8"><Badge variant="success" size="md" className="font-bold bg-[var(--ok)] text-white">Renewal</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full bg-[linear-gradient(120deg,var(--brand-dark),var(--navy))] text-white py-16 sm:py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-3xl">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-300 block">Stay Connected</span>
              <h3 className="font-heading font-bold text-2xl sm:text-4xl text-white leading-tight">Follow QC Campus Aid Hub on Facebook</h3>
              <p className="text-blue-100 text-sm sm:text-base leading-relaxed">Follow the QC Campus Aid Hub on Facebook for updates, announcements, status release schedules, and batch disbursement notices.</p>
            </div>
            <a href="https://www.facebook.com/share/1AibfJmCmh/" target="_blank" rel="noopener noreferrer" className="shrink-0">
              <Button variant="primary" size="lg" rightIcon={<ExternalLink className="h-5 w-5" />} className="font-bold bg-[var(--surface)] text-[var(--heading)] hover:bg-[var(--brand-soft)] shadow-[var(--shadow)] text-base px-8 py-4 rounded-[var(--gs-radius)]">👉 Visit Official Facebook Page</Button>
            </a>
          </div>
        </section>
      </main>

      <PublicFooter />

      {showScrollTop && (
        <button
          onClick={scrollToEscholarBtn}
          title="Scroll up to E-Scholar Portal"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-[var(--ink)] px-4 py-3 rounded-full font-bold shadow-[var(--shadow-lg)] shadow-amber-500/50 border border-amber-300/60 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 cursor-pointer group"
        >
          <ChevronUp className="h-5 w-5 text-[var(--ink)] group-hover:-translate-y-0.5 transition-transform" />
          <span className="text-xs font-bold tracking-wide uppercase">E-Scholar Portal ↑</span>
        </button>
      )}
    </div>
  );
};

export default PublicServicesPortalPage;
