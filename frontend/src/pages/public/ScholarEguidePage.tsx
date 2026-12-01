import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  FileText,
  CheckCircle2,
  Layers,
  RefreshCw,
  Scale,
  Sparkles,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../context/LanguageContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
export const ScholarEguidePage: React.FC = () => {
  const { t } = useLanguage();
  const [eservicesOpen, setEservicesOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'matrix' | 'procedures' | 'governance' | 'policies'>('matrix');

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (eservicesOpen && !target.closest('.eguide-eservices-dropdown')) {
        setEservicesOpen(false);
      }
      if (userDropdownOpen && !target.closest('.eguide-user-dropdown')) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [eservicesOpen, userDropdownOpen]);

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 flex flex-col justify-between gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/education-scholarship', label: t('nav.eduScholarTitle') }}
        current={t('eguide.breadcrumb')}
        title={t('eguide.heroTitle')}
        description={t('eguide.heroSubtitle')}
      />

      <main className="max-w-7xl mx-auto space-y-8 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-300 pb-16 flex-1 w-full">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 border-b border-[var(--line)] pb-3.5">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-2.5 rounded-[var(--gs-radius-sm)] text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
 activeTab === 'matrix'
                ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/25'
                : 'bg-[var(--surface)]  text-[var(--ink)]  hover:bg-[var(--surface-2)]  border border-[var(--line)]  shadow-xs hover:shadow-sm'
            }`}
          >
            <DollarSign className="h-4 w-4 text-current shrink-0" />
            <span>{t('eguide.tabMatrix')}</span>
          </button>

          <button
            onClick={() => setActiveTab('procedures')}
            className={`px-4 py-2.5 rounded-[var(--gs-radius-sm)] text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
 activeTab === 'procedures'
                ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/25'
                : 'bg-[var(--surface)]  text-[var(--ink)]  hover:bg-[var(--surface-2)]  border border-[var(--line)]  shadow-xs hover:shadow-sm'
            }`}
          >
            <RefreshCw className="h-4 w-4 text-current shrink-0" />
            <span>{t('eguide.tabProcedures')}</span>
          </button>

          <button
            onClick={() => setActiveTab('governance')}
            className={`px-4 py-2.5 rounded-[var(--gs-radius-sm)] text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
 activeTab === 'governance'
                ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/25'
                : 'bg-[var(--surface)]  text-[var(--ink)]  hover:bg-[var(--surface-2)]  border border-[var(--line)]  shadow-xs hover:shadow-sm'
            }`}
          >
            <Scale className="h-4 w-4 text-current shrink-0" />
            <span>{t('eguide.tabGovernance')}</span>
          </button>

          <button
            onClick={() => setActiveTab('policies')}
            className={`px-4 py-2.5 rounded-[var(--gs-radius-sm)] text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
 activeTab === 'policies'
                ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/25'
                : 'bg-[var(--surface)]  text-[var(--ink)]  hover:bg-[var(--surface-2)]  border border-[var(--line)]  shadow-xs hover:shadow-sm'
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-current shrink-0" />
            <span>{t('eguide.tabPolicies')}</span>
          </button>
        </div>

        {activeTab === 'matrix' && (
          <section className="space-y-4 animate-in fade-in duration-200">
            <div>
              <h2 className="font-heading font-bold text-xl text-[var(--ink)] ">
                Official Benefits & Grant Matrix
              </h2>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Complete schedule of maximum tuition fee grants and living stipends per school year authorized under QC Ordinance No. SP-3283, S-2024.
              </p>
            </div>

            <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-sm)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--surface-2)] text-[var(--ink)] font-bold border-b border-[var(--line)] ">
                      <th className="p-4 pl-6">Scholarship Category</th>
                      <th className="p-4">Sub-Category / Track</th>
                      <th className="p-4">Tuition Fee Grant / Year (Max)</th>
                      <th className="p-4 pr-6">Stipend Per School Year</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-soft)] text-[var(--ink)] ">
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td rowSpan={4} className="p-4 pl-6 font-bold text-[var(--ink)] align-top border-r border-[var(--line-soft)] bg-[var(--surface-2)] ">
                        Scholarship for Senior High School Students
                      </td>
                      <td className="p-4 font-semibold">Academic Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 20,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 10,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Specialized Track Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 20,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 10,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Athletic and Arts Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 20,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 10,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Youth Leaders Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 20,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 10,000</td>
                    </tr>

                    <tr className="hover:bg-[var(--surface-2)] border-t-2 border-[var(--line)] ">
                      <td rowSpan={5} className="p-4 pl-6 font-bold text-[var(--ink)] align-top border-r border-[var(--line-soft)] bg-[var(--surface-2)] ">
                        Scholarship for Tertiary (College) Students
                      </td>
                      <td className="p-4 font-semibold">QC Excel Scholarship*</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 110,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 50,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Academic Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 80,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 25,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Athletic and Arts Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 55,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 25,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Youth Leaders Scholarship</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 55,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 25,000</td>
                    </tr>
                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 font-semibold">Economic Scholarship (Need-Based)</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 5,000 / sem <span className="text-[11px] font-normal block text-[var(--ink-soft)]">(PHP 10,000 / yr)</span></td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 5,000 / sem <span className="text-[11px] font-normal block text-[var(--ink-soft)]">(PHP 10,000 / yr)</span></td>
                    </tr>

                    <tr className="hover:bg-[var(--surface-2)] border-t-2 border-[var(--line)] ">
                      <td className="p-4 pl-6 font-bold text-[var(--ink)] ">
                        Scholarship for Postgraduate Students**
                      </td>
                      <td className="p-4 font-semibold">Postgraduate / Thesis Grant</td>
                      <td className="p-4 font-bold text-[var(--brand)] ">PHP 55,000</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 50,000**</td>
                    </tr>

                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 pl-6 font-bold text-[var(--ink)] ">
                        Continuing Education / Vocational Courses
                      </td>
                      <td className="p-4 font-semibold">Short Courses & Board/Bar Review</td>
                      <td className="p-4 text-[var(--ink-soft)] font-medium">—</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">PHP 10,000</td>
                    </tr>

                    <tr className="hover:bg-[var(--surface-2)] ">
                      <td className="p-4 pl-6 font-bold text-[var(--ink)] ">
                        Filipino Language & Creative Writing
                      </td>
                      <td className="p-4 font-semibold">Creative Writing and Literary Grant</td>
                      <td className="p-4 text-[var(--ink-soft)] font-medium">—</td>
                      <td className="p-4 pr-6 font-bold text-[var(--ok)] ">
                        ₱10,000 (Fixed) + ₱30,000 (Pub. Aid)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="p-5 bg-[var(--surface-2)] border-t border-[var(--line)] text-xs text-[var(--ink-soft)] space-y-1.5 leading-relaxed">
                <p>
                  <strong>*QC Excel Scholarship:</strong> Requires Top 10 High School GWA or Top 5% in University, subject to enrollment in priority CHED/LGU identified programs.
                </p>
                <p>
                  <strong>**Postgraduate Grant Note:</strong> Base financial stipend is ₱20,000. An additional ₱30,000 is released upon formal approval and submission of Thesis/Dissertation defense proposals.
                </p>
                <p>
                  <strong>Disbursement Frequency:</strong> Tuition fee grants are credited directly to partner schools upon SOA submission; living stipends are disbursed semestrally (or annually for SHS) to the scholar's registered digital cash account.
                </p>
              </div>
            </Card>
          </section>
        )}

        {activeTab === 'procedures' && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="font-heading font-bold text-xl text-[var(--ink)] ">
                Step-by-Step Application & Renewal Procedures
              </h2>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Official guide for onboarding new QC scholars and renewing active scholarship accounts each term.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b border-[var(--line-soft)] ">
                  <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-[var(--ink)] ">
                      Procedure for New Applicants
                    </h3>
                    <span className="text-xs text-[var(--brand)] font-bold">10-Step Digital Onboarding</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-[var(--ink)] ">
                  {[
                    { step: '01', title: 'QCitizen ID Registration', desc: 'Secure an active QCitizen ID through the QC eServices Portal.' },
                    { step: '02', title: 'Portal Sign-in', desc: 'Log in to QC eServices website using your verified QCitizen ID credentials.' },
                    { step: '03', title: 'Form & General Requirements', desc: 'Fill out online application form and upload certified GWA grades, Certificate of Registration (COR), and Enrollment Proof.' },
                    { step: '04', title: 'Evaluator Interview', desc: 'Undergo online or in-person evaluation interview with QCYDO scholarship officers.' },
                    { step: '05', title: 'Track Document Submission', desc: 'Upload track-specific documents (e.g., coach endorsement for athletic, barangay need cert for economic).' },
                    { step: '06', title: 'Approval Notification', desc: 'Receive official eligibility and committee approval notice via SMS and portal inbox.' },
                    { step: '07', title: 'Certificate of Scholarship', desc: 'Download your official digital Certificate of Scholarship directly from the portal.' },
                    { step: '08', title: 'Sworn Attestation & Contract', desc: 'Claim and sign the Sworn Attestation and Scholarship Agreement at the QCYDO office.' },
                    { step: '09', title: 'Statement of Account (SOA)', desc: 'Upload certified Statement of Account (SOA) issued by your educational institution.' },
                    { step: '10', title: 'Electronic Disbursement', desc: 'Receive stipend and tuition electronic release notice via registered GCash / QCitizen Cash Card.' }
                  ].map((item) => (
                    <div key={item.step} className="flex items-start gap-3 p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line-soft)] ">
                      <span className="h-6 w-6 rounded-lg bg-[var(--brand)] text-white font-bold text-[0.72rem] flex items-center justify-center shrink-0">
                        {item.step}
                      </span>
                      <div>
                        <p className="font-bold text-[var(--ink)] text-xs">{item.title}</p>
                        <p className="text-[11px] text-[var(--ink-soft)] mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b border-[var(--line-soft)] ">
                  <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center font-bold">
                    <RefreshCw className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-[var(--ink)] ">
                      Scholarship Renewal (Existing Scholars)
                    </h3>
                    <span className="text-xs text-[var(--ok)] font-bold">6-Step Term Validation</span>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-[var(--ink)] ">
                  {[
                    { step: '01', title: 'Portal Login', desc: 'Log in to QC eServices using registered QCitizen email account during the announced renewal window.' },
                    { step: '02', title: 'Upload Academic Credentials', desc: 'Submit previous term Transcript of Records (TOR) or Form 137/138 and current semester Certificate of Registration (COR).' },
                    { step: '03', title: 'Special Case Documents (If applicable)', desc: 'Attach Appeal Form if GWA is slightly below threshold due to valid medical/family reason, or submit LOA notice if deferring.' },
                    { step: '04', title: 'Automated Evaluation Check', desc: 'QCYDO automated system checks grade threshold and verifies school standing for continued eligibility.' },
                    { step: '05', title: 'Upload New Statement of Account (SOA)', desc: 'Submit updated school billing statement for the new academic semester.' },
                    { step: '06', title: 'Stipend Release & Confirmation', desc: 'Receive electronic stipend and tuition remittance confirmation via QCitizen Cash Card.' }
                  ].map((item) => (
                    <div key={item.step} className="flex items-start gap-3 p-3 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line-soft)] ">
                      <span className="h-6 w-6 rounded-lg bg-[var(--ok)] text-white font-bold text-[0.72rem] flex items-center justify-center shrink-0">
                        {item.step}
                      </span>
                      <div>
                        <p className="font-bold text-[var(--ink)] text-xs">{item.title}</p>
                        <p className="text-[11px] text-[var(--ink-soft)] mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] text-[11px] text-[var(--ink)] ">
                  <strong>Important Renewal Schedule:</strong> Senior High School scholars renew annually at the end of each school year. Tertiary and Postgraduate scholars renew every semester.
                </div>
              </Card>
            </div>
          </section>
        )}

        {activeTab === 'governance' && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="font-heading font-bold text-xl text-[var(--ink)] ">
                Scholarship Screening Committee (SSC) Governance
              </h2>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Statutory functions, committee representation, and oversight mandates under Quezon City Ordinance No. SP-3283, S-2024.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-[var(--ink)] ">
                      Key SSC Mandates & Powers
                    </h3>
                    <span className="text-xs text-[var(--ink-soft)] font-semibold">City-Wide Scholarship Oversight</span>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--ink)] leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="text-[var(--brand)] font-bold">✓</span>
                    <span><strong>Policy & Ordinance Execution:</strong> Directs and supervises city-wide implementation of Ordinance SP-3283 across all 6 districts.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[var(--brand)] font-bold">✓</span>
                    <span><strong>Rules & Regulation Formulation:</strong> Standardizes application procedures, eligibility guidelines, and termination protocols.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[var(--brand)] font-bold">✓</span>
                    <span><strong>Roster of Scholars Approval:</strong> Reviews and formally adopts the certified Roster of Scholars formulated by QCYDO.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[var(--brand)] font-bold">✓</span>
                    <span><strong>Appeals & Special Cases:</strong> Adjudicates scholar appeal petitions regarding GWA exemptions, grade retention, and leave of absence requests.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-[var(--brand)] font-bold">✓</span>
                    <span><strong>Fund Allocation Advisory:</strong> Recommends scholarship budget appropriations to the City Council and Local Finance Committee.</span>
                  </li>
                </ul>
              </Card>

              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-[var(--ink)] ">
                      Committee Composition
                    </h3>
                    <span className="text-xs text-[var(--ink-soft)] font-semibold">Representation & Voting Members</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[var(--ink)] ">
                  <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line-soft)] ">
                    <strong className="text-[var(--ink)] block">Head of Committee:</strong>
                    <span className="text-[var(--ink-soft)] ">City Mayor of Quezon City</span>
                  </div>

                  <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line-soft)] ">
                    <strong className="text-[var(--ink)] block">Chairperson:</strong>
                    <span className="text-[var(--ink-soft)] ">City Administrator</span>
                  </div>

                  <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line-soft)] ">
                    <strong className="text-[var(--ink)] block">Institutional Members:</strong>
                    <p className="text-[var(--ink-soft)] text-[11px] mt-0.5 leading-relaxed">
                      Sangguniang Panlungsod Chairperson on Education • Head, Quezon City Youth Development Office (QCYDO) • Schools Division Superintendent, DepEd QC • President, Quezon City University (QCU) • SK Federation President • City Treasurer • City Budget Officer • Head, Social Services Development Department (SSDD).
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </section>
        )}

        {activeTab === 'policies' && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="font-heading font-bold text-xl text-[var(--ink)] ">
                General Eligibility & Retention Policies
              </h2>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Core academic, residency, and civic participation guidelines for maintaining active scholarship status.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-3">
                <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                  Residency & Identity
                </h3>
                <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
                  Applicants must be bona fide residents of Quezon City for at least 1 to 3 years (depending on category) with a registered, verified QCitizen ID card.
                </p>
              </Card>

              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-3">
                <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center font-bold">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                  Grade Retention Threshold
                </h3>
                <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
                  Scholars must maintain the minimum General Weighted Average (GWA) required per track (85% to 90% for Academic/Excel; passing for Need-Based) with no unexcused failing grades.
                </p>
              </Card>

              <Card className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 shadow-[var(--shadow-sm)] space-y-3">
                <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center font-bold">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                  Community & Civic Service
                </h3>
                <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
                  Scholars are encouraged to actively participate in QCYDO youth engagement programs, civic initiatives, and community service activities across Quezon City.
                </p>
              </Card>
            </div>
          </section>
        )}

        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-8 text-center space-y-4 shadow-[var(--shadow-sm)]">
          <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold mx-auto border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h3 className="font-heading font-bold text-2xl text-[var(--ink)] ">
            Ready to View Tracks or Apply?
          </h3>
          <p className="text-xs sm:text-sm text-[var(--ink-soft)] max-w-md mx-auto">
            Explore the available scholarship tracks and documentary requirements, or sign in to submit your scholarship application.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/scholar-prog-available">
              <Button variant="primary" size="md" className="font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/30">
                Explore Available Programs →
              </Button>
            </Link>
            <Link to="/scholar-prog-available">
              <Button variant="outline" size="md" className="font-bold border-[var(--line)] ">
                Start Scholarship Application
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default ScholarEguidePage;
