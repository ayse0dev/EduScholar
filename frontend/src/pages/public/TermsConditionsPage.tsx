import React from 'react';
import { ShieldAlert, CheckCircle2, Building2 } from 'lucide-react';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { useLanguage } from '../../context/LanguageContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const TermsConditionsPage: React.FC = () => {
  const { isTagalog } = useLanguage();

  return (
    <div className={`min-h-screen font-sans transition-colors duration-200 bg-[var(--surface-2)] text-[var(--ink)] gs-particle-page`}>
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">
            {isTagalog ? 'Mga Alituntunin at Kondisyon' : 'Terms & Conditions of Service'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-soft)] font-medium">
            Last Updated: September 11, 2026 | Quezon City Local Government Unit
          </p>
        </div>

        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              1. Acceptance & Authorization
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              By registering an account, submitting documents, or accessing services on EduScholar (`eduscholar-app.vercel.app`), you explicitly agree to comply with and be bound by these Terms and Conditions. This portal is maintained by the Local Government Unit of Quezon City for qualified resident applicants.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              2. Applicant Eligibility & Accuracy Declaration
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Applicants must be bona fide residents of Quezon City possessing a valid QCitizen ID or verified residency proof. All uploaded documents (COG, COR, SOA, ID credentials) must be authentic. Submitting falsified documents constitutes fraud punishable under Revised Penal Code Art. 172 and leads to immediate disqualification and grant recovery.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] flex items-center gap-2">
              <ShieldAlert className="h-5 w-5" />
              3. Account Security & OTP Credentials
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Users are responsible for maintaining the confidentiality of their 2FA One-Time Passwords (OTP) and login credentials. Any activity conducted under your registered email account will be attributed to you.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] ">
              4. Termination & Disqualification
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              The QC LGU Education Secretariat reserves the right to suspend or revoke scholarship grants upon failure to meet semestral grade retention requirements (GWA standards), failure to submit periodic COG renewals, or violation of municipal codes.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default TermsConditionsPage;
