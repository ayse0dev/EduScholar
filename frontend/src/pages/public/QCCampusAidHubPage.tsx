import React, { } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Calendar, BookOpen } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const QCCampusAidHubPage: React.FC = () => {

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] flex flex-col font-sans transition-colors duration-200 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <main className="flex-1 pb-16">
        <PublicPageHero
          back={{ to: '/education-scholarship', label: 'Education and Scholarship' }}
          current="QC Campus Aid Hub"
          eyebrow="Quezon City Official LGU Program"
          title="QC Campus Aid Hub - LGU Scholarship Program"
          description="Official guidelines, documentary requirements, application dates, and updates for Quezon City Tertiary Scholars."
        >
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--warn-soft)] px-3 py-1 text-xs font-bold text-[var(--warn)]">
              <Calendar className="h-3.5 w-3.5" /> Applications: July 27 to 31, 2026
            </span>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/e-scholar">
              <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Access E-SCHOLAR Portal
              </Button>
            </Link>
            <Link to="/scholar-prog-available">
              <Button variant="outline" size="md">
                Available Programs & Apply
              </Button>
            </Link>
          </div>
        </PublicPageHero>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <Card className="border border-[var(--line)] shadow-[var(--shadow-sm)] bg-[var(--surface)] ">
            <CardHeader className="border-b border-[var(--line-soft)] pb-4">
              <CardTitle className="text-xl font-bold text-[var(--ink)] flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-[var(--brand)] " /> About LGU QC Scholarship Program
              </CardTitle>
              <CardDescription className="text-xs text-[var(--ink-soft)] font-medium">
                Essential program details, ₱5,000 educational grant + ₱5,000 stipend allowance coverage
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-6">
              <p className="text-sm sm:text-base text-[var(--ink)] leading-relaxed font-normal">
                The <strong className="text-[var(--ink)] font-bold">QC Campus Aid Hub - LGU Scholarship Program</strong> is a limited-time opportunity for qualified students of Quezon City to receive financial support for their education. Applications are accepted only from <strong className="text-[var(--brand-dark)] font-bold">July 27 to 31, 2026</strong>, so make sure to prepare your requirements early. Don't miss this chance to continue your academic journey with the help of the Quezon City local government!
              </p>

              <div className="p-4 bg-[var(--warn-soft)] rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] flex items-start gap-3 text-xs sm:text-sm text-[var(--ink)] ">
                <Calendar className="h-5 w-5 text-[var(--warn)] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Important Deadline Notice:</span>
                  Official application filing period runs strictly from <strong>July 27 to July 31, 2026</strong>. Late submissions or incomplete documentary attachments will not be processed.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                <div className="p-5 rounded-[var(--gs-radius)] bg-[var(--surface-2)] border border-[var(--line)] space-y-2 hover:border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] transition-all">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center justify-center font-bold text-xl shrink-0">
                    🎓
                  </div>
                  <h4 className="font-bold text-sm text-[var(--ink)] ">LGU QC Educational Grant</h4>
                  <p className="text-xs leading-relaxed text-[var(--ink-soft)] font-medium">
                    ₱5,000 semestral financial support covering tuition, book allowances, and university project fees.
                  </p>
                </div>

                <div className="p-5 rounded-[var(--gs-radius)] bg-[var(--surface-2)] border border-[var(--line)] space-y-2 hover:border-[color-mix(in_srgb,var(--ok)_30%,transparent)] transition-all">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center font-bold text-xl shrink-0">
                    💵
                  </div>
                  <h4 className="font-bold text-sm text-[var(--ink)] ">Direct Scholar Stipend</h4>
                  <p className="text-xs leading-relaxed text-[var(--ink-soft)] font-medium">
                    ₱5,000 direct semestral stipend remitted directly to scholar Landbank / electronic wallets.
                  </p>
                </div>

                <div className="p-5 rounded-[var(--gs-radius)] bg-[var(--surface-2)] border border-[var(--line)] space-y-2 hover:border-indigo-300 transition-all">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center justify-center font-bold text-xl shrink-0">
                    📄
                  </div>
                  <h4 className="font-bold text-sm text-[var(--ink)] ">One-Click Semestral Renewal</h4>
                  <p className="text-xs leading-relaxed text-[var(--ink-soft)] font-medium">
                    Instant renewal for continuous scholars maintaining a 2.50 GWA minimum passing standard.
                  </p>
                </div>

                <div className="p-5 rounded-[var(--gs-radius)] bg-[var(--surface-2)] border border-[var(--line)] space-y-2 hover:border-purple-300 transition-all">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center justify-center font-bold text-xl shrink-0">
                    🏛️
                  </div>
                  <h4 className="font-bold text-sm text-[var(--ink)] ">QCU Direct Integration</h4>
                  <p className="text-xs leading-relaxed text-[var(--ink-soft)] font-medium">
                    Automated grades sync and certificate verification for Quezon City University scholars.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-[var(--line)] shadow-[var(--shadow-sm)] bg-[var(--surface)] ">
            <CardHeader className="border-b border-[var(--line-soft)] pb-4">
              <CardTitle className="text-xl font-bold text-[var(--ink)] flex items-center gap-2">
                <span className="text-xl">📋</span> Requirements for New Applicants
              </CardTitle>
              <CardDescription className="text-xs text-[var(--ink-soft)] font-medium">
                Mandatory document packet for first-time Quezon City scholarship applicants
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="divide-y divide-[var(--line-soft)] ">
                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold text-xs flex items-center justify-center shrink-0">1</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Certificate of Grades (COG)</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Official semestral transcript with minimum General Weighted Average (GWA) of 2.50 or better.</p>
                  </div>
                </div>

                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold text-xs flex items-center justify-center shrink-0">2</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Statement of Account (SOA)</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Official tuition and miscellaneous fee assessment issued by your accredited HEI.</p>
                  </div>
                </div>

                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold text-xs flex items-center justify-center shrink-0">3</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Certificate of Registration (COR)</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Valid proof of active semestral enrollment carrying at least 15 academic units.</p>
                  </div>
                </div>

                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold text-xs flex items-center justify-center shrink-0">4</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">QC Citizen ID & Barangay Certificate of Residency</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Verified QCitizen ID card confirming at least 3 years residency in Quezon City.</p>
                  </div>
                </div>

                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold text-xs flex items-center justify-center shrink-0">5</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">1-Minute Applicant Video Presentation</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Short intro video outlining your career goals, community advocacy, and QC roots.</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link to="/scholar-prog-available">
                  <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />} className="font-bold">
                    Browse Programs & Apply
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-[var(--line)] shadow-[var(--shadow-sm)] bg-[var(--surface)] ">
            <CardHeader className="border-b border-[var(--line-soft)] pb-4">
              <CardTitle className="text-xl font-bold text-[var(--ink)] flex items-center gap-2">
                <span className="text-xl">🔄</span> Requirements for Existing Scholar Renewal
              </CardTitle>
              <CardDescription className="text-xs text-[var(--ink-soft)] font-medium">
                Streamlined semestral renewal process for active QC scholarship beneficiaries
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="divide-y divide-[var(--line-soft)] ">
                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] font-bold text-xs flex items-center justify-center shrink-0">1</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Statement of Account (SOA)</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Updated breakdown of current academic term fees.</p>
                  </div>
                </div>

                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] font-bold text-xs flex items-center justify-center shrink-0">2</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Certificate of Grades (COG)</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Previous term grade slip confirming no failing or incomplete grades.</p>
                  </div>
                </div>

                <div className="py-3 flex items-start gap-3">
                  <span className="h-7 w-7 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] font-bold text-xs flex items-center justify-center shrink-0">3</span>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Certificate of Registration (COR)</h4>
                    <p className="text-xs text-[var(--ink-soft)] ">Officially stamped registration form for the active semester.</p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link to="/renewal">
                  <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />} className="font-bold bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white">
                    Submit Semestral Renewal
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-[var(--line)] shadow-[var(--shadow-sm)] bg-[var(--surface)] ">
            <CardHeader className="border-b border-[var(--line-soft)] pb-4">
              <CardTitle className="text-xl font-bold text-[var(--ink)] flex items-center gap-2">
                <span className="text-xl">📱</span> Stay Connected
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed font-medium">
                Follow the QC Campus Aid Hub on Facebook for updates, live status announcements, and scholarship news:
              </p>

              <div className="p-4 bg-[var(--brand-soft)] rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-white flex items-center justify-center shrink-0 shadow-[var(--shadow-sm)]">
                    <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">QC Campus Aid Hub Official Facebook Page</h4>
                    <p className="text-xs text-[var(--brand-dark)] font-mono">@QCCampusAidHub</p>
                  </div>
                </div>

                <a
                  href="https://www.facebook.com/share/1AibfJmCmh/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0"
                >
                  <Button variant="primary" size="sm" rightIcon={<ExternalLink className="h-4 w-4" />} className="font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white">
                    Visit Facebook Page
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default QCCampusAidHubPage;
