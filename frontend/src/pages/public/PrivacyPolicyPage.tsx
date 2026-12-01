import React from 'react';
import { Lock, Eye, FileText, Building2, Mail, Phone } from 'lucide-react';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { useLanguage } from '../../context/LanguageContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const PrivacyPolicyPage: React.FC = () => {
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
            {isTagalog ? 'Kebatasang Patakaran sa Pribasya' : 'Privacy Policy & Data Notice'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-soft)] font-medium">
            Effective Date: September 11, 2026 | Quezon City Local Government Unit (LGU) Education & Scholarship Secretariat
          </p>
        </div>

        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-bold font-heading flex items-center gap-2 text-[var(--brand)] ">
              <Lock className="h-5 w-5" />
              1. Declaration of Data Policy & Legal Mandate
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              The Quezon City Local Government Unit (QCLGU), through the EduScholar Platform, is fully committed to protecting your personal data in accordance with Republic Act No. 10173, otherwise known as the <strong>Data Privacy Act of 2012 (DPA)</strong> of the Philippines, its Implementing Rules and Regulations (IRR), and relevant National Privacy Commission (NPC) issuances.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading flex items-center gap-2 text-[var(--brand)] ">
              <Eye className="h-5 w-5" />
              2. Personal Data Collected
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              To evaluate scholarship eligibility, process disbursements, and conduct academic verification, EduScholar collects the following information:
            </p>
            <ul className="list-disc list-inside text-sm space-y-1 text-[var(--ink-soft)] pl-2">
              <li><strong>Applicant Profile Data:</strong> Full name, date of birth, residential address in Quezon City, email address, mobile number, QCitizen ID number.</li>
              <li><strong>Academic Records:</strong> School name, course/degree program, general weighted average (GWA), Certificate of Grades (COG), Certificate of Enrollment (COR), Statement of Account (SOA).</li>
              <li><strong>Financial & Household Information:</strong> Household income bracket, tax status disclosures, indigent classification (if applicable).</li>
              <li><strong>System Logs:</strong> IP address, browser metadata, timestamped action logs for security auditing.</li>
            </ul>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading flex items-center gap-2 text-[var(--brand)] ">
              <FileText className="h-5 w-5" />
              3. Purpose of Processing
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Your personal data is collected and processed exclusively for legitimate educational assistance purposes:
            </p>
            <ol className="list-decimal list-inside text-sm space-y-1 text-[var(--ink-soft)] pl-2">
              <li>Verification of residency, QCitizen status, and academic standing with partner educational institutions.</li>
              <li>Scoring and ranking scholarship applications against official municipal selection criteria.</li>
              <li>Treasury authorization, allowance payroll distribution, and audit reporting.</li>
              <li>Direct communications regarding application updates, document re-submission, or renewal schedules.</li>
            </ol>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] ">
              4. Data Retention & Erasure
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Personal records of active scholars are retained for the duration of the grant plus five (5) years for statutory municipal auditing. Non-qualifying applicant profiles are securely purged after two (2) years unless requested earlier under your Right to Erasure under RA 10173.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] ">
              5. Data Privacy Rights of Applicants
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Under RA 10173, as a data subject you possess the following rights:
            </p>
            <ul className="list-disc list-inside text-sm space-y-1 text-[var(--ink-soft)] pl-2">
              <li>Right to be informed of how your data is processed.</li>
              <li>Right to access your stored personal information.</li>
              <li>Right to object to unauthorized processing.</li>
              <li>Right to rectification of incorrect or outdated records.</li>
              <li>Right to data portability and right to file complaints before the National Privacy Commission (NPC).</li>
            </ul>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--brand)] ">
              6. Data Protection Officer (DPO) Contact Details
            </h2>
            <div className={`p-4 rounded-[var(--gs-radius)] border text-sm space-y-2 bg-[var(--surface-2)] border-[var(--line)]`}>
              <p className="font-bold text-[var(--ink)] ">Quezon City Government Data Privacy Office</p>
              <div className="flex items-center gap-2 text-[var(--ink-soft)] text-xs">
                <Building2 className="h-4 w-4 text-[var(--brand)] shrink-0" />
                <span>Quezon City Hall Complex, Elliptical Road, Diliman, Quezon City, Metro Manila</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--ink-soft)] text-xs">
                <Mail className="h-4 w-4 text-[var(--brand)] shrink-0" />
                <span>dpo@quezoncity.gov.ph | support.edu2026@gmail.com</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--ink-soft)] text-xs">
                <Phone className="h-4 w-4 text-[var(--brand)] shrink-0" />
                <span>QC Helpline 122 / (02) 8988-4242</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PrivacyPolicyPage;
