import React from 'react';
import { CheckCircle2, ShieldCheck, HeartHandshake } from 'lucide-react';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { useLanguage } from '../../context/LanguageContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const RefundPolicyPage: React.FC = () => {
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
            {isTagalog ? 'Polisiya sa Bayad at Libreng Serbisyo' : 'Fee Disclosure & Refund Policy'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-soft)] font-medium">
            Official Municipal Statement | Quezon City Local Government Unit
          </p>
        </div>

        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-bold font-heading text-[var(--ok)] flex items-center gap-2">
              <HeartHandshake className="h-5 w-5" />
              1. Absolutely Zero Application Fees
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              The Quezon City Local Government Unit explicitly mandates that all educational aid programs, scholarship applications, evaluations, certificates, and student portal services provided through EduScholar are <strong>100% FREE OF CHARGE</strong> to all QCitizens.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--ok)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              2. Anti-Fixer & Anti-Extortion Protection
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Under RA 11032 (Ease of Doing Business and Efficient Government Service Delivery Act of 2018), soliciting, collecting, or accepting any processing fees, "assistance charges", or illegal payments by any employee, fixer, or third party is strictly prohibited. Report any extortion attempts immediately to QC Anti-Fixing Hotline 122.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--ok)] flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              3. Refund Non-Applicability Statement
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Because no monetary transactions or fees are ever collected from applicants or scholars, financial refunds are non-applicable. All grant disbursements released via Treasury are direct non-repayable municipal financial assistance.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default RefundPolicyPage;
