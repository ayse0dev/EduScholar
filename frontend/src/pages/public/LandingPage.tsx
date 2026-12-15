import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarCheck,
  Compass,
  FileText,
  FolderLock,
  Globe,
  GraduationCap,
  Megaphone,
  Phone,
  ShieldCheck,
  Sparkles,
  WalletCards,
  Smartphone,
} from 'lucide-react';
import { MOBILE_APP_URL } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { CountUp, Magnetic, RotatingText } from '../../components/ui/anim';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
import { CampusAidPreview } from '../../components/public/CampusAidPreview';
import { ProjectsShowcase } from '../../components/public/ProjectsShowcase';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';

const FALLBACK_STATS = { totalScholars: '50,000+', maxGrant: '₱160,000', digitalProcessing: '100%', activeProgramsCount: 12 };

const GATEWAYS = [
  {
    to: '/e-scholar',
    icon: GraduationCap,
    title: 'E-SCHOLAR Hub',
    body: 'Start a new application, submit your semestral renewal, record the alumni tracer sheet or open the QCU student portal.',
    more: 'Open E-SCHOLAR Hub',
  },
  {
    to: '/scholar-prog-available',
    icon: BookOpen,
    title: 'Available programs',
    body: 'Browse Senior High School, Tertiary, Postgraduate and Vocational scholarship tracks with their requirements.',
    more: 'Explore programs',
  },
  {
    to: '/scholar-eguide',
    icon: ShieldCheck,
    title: 'Scholar e-guide',
    body: 'Grant amounts, semestral stipends, GWA qualifications and the Screening Committee guidelines in one handbook.',
    more: 'Read the handbook',
  },
];

const FEATURES = [
  {
    icon: WalletCards,
    title: 'Support beyond tuition',
    body: 'Tuition grants plus regular stipends for living costs, supplies and transport. Specialized tracks reach up to ₱160,000 a year.',
  },
  {
    icon: Award,
    title: 'Recognition for every excellence',
    body: 'Tracks for academic achievers, artists, athletes, youth leaders and literature enthusiasts.',
  },
  {
    icon: CalendarCheck,
    title: 'Real-time status tracking',
    body: 'Follow each milestone of your application, from digital submission to electronic payout.',
  },
  {
    icon: FolderLock,
    title: 'Secure document vault',
    body: 'Keep your COR, tax affidavit, certificate of indigency and transcripts ready for every renewal cycle.',
  },
];

const STEPS = [
  { icon: Compass, title: 'Explore & check eligibility', body: 'Find the grants that match your course, GWA and residency.' },
  { icon: FolderLock, title: 'Upload your documents', body: 'Add your university COR, QCitizen ID and income forms to your document vault.' },
  { icon: WalletCards, title: 'Get approved & paid', body: 'Get notified at each milestone; approved grants are paid out through GCash or Landbank.' },
];

const CHANNELS = [
  {
    href: 'https://www.facebook.com/share/1AibfJmCmh/',
    external: true,
    icon: Megaphone,
    title: 'QC Campus Aid Hub on Facebook',
    body: 'Official announcements, application opening dates and community live Q&A sessions.',
    more: 'Follow the page',
  },
  {
    to: '/',
    icon: Globe,
    title: 'GOVSERVE Quezon City',
    body: 'One portal for permits, city registries and citizen programs across Quezon City.',
    more: 'Visit GOVSERVE',
  },
  {
    href: 'tel:122',
    icon: Phone,
    title: 'Call Helpline 122',
    body: 'Talk to City Hall assistance officers about scholarship inquiries, follow-ups and urgent concerns.',
    more: 'Call 122',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const { isTagalog } = useLanguage();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState(FALLBACK_STATS);

  useEffect(() => {
    let alive = true;
    api
      .get('/scholarships/public-stats')
      .then((res) => {
        if (alive && res.data?.success) {
          setStats({
            totalScholars: res.data.totalScholars || FALLBACK_STATS.totalScholars,
            maxGrant: res.data.maxGrant || FALLBACK_STATS.maxGrant,
            digitalProcessing: res.data.digitalProcessing || FALLBACK_STATS.digitalProcessing,
            activeProgramsCount: res.data.activeProgramsCount || FALLBACK_STATS.activeProgramsCount,
          });
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (user && user.role !== 'student') navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.landing-hero-gsap', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.09, ease: 'power2.out', clearProps: 'transform' });
    }, root);
    return () => {
      ctx.revert();
    };
  }, []);

  const startHref = user ? '/dashboard' : '/signup';

  return (
    <div ref={rootRef} className="gs landing-root gs-particle-page">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <main id="main">
        <section className="landing-hero" data-scroll-skip>
          <div className="gs-container landing-hero-grid">
            <div className="landing-hero-copy landing-hero-gsap">
              <span className="landing-kicker">
                <Sparkles size={14} /> Quezon City Scholarship Program
              </span>
              <h1>
                Education &amp; scholarship for{' '}
                <em>
                  <RotatingText words={['every scholar.', 'every dream.', 'every future.']} />
                </em>
              </h1>
              <p className="landing-hero-lead">
                Education is the great equalizer, and Quezon City makes sure every young QCitizen has a fair shot at their
                future: scholarships, bursaries and work-study, applied for and tracked in one place.
              </p>
              <div className="hero-actions landing-actions">
                <Magnetic>
                  <Link className="btn btn-primary btn-lg" to={startHref}>
                    {user ? 'Open your portal' : 'Create your account'} <ArrowRight size={18} />
                  </Link>
                </Magnetic>
                <Link className="btn btn-outline btn-lg" to="/scholar-prog-available">
                  Browse programs
                </Link>
              </div>
              <div className="landing-trust-row">
                <Link className="landing-trust-mark" to="/privacy">
                  <span className="landing-trust-dot" /> Your data is protected under RA 10173
                </Link>
                <span className="landing-trust-separator" />
                <span className="muted small">For Quezon City residents</span>
              </div>
            </div>

            <div className="landing-hero-visual landing-hero-gsap" role="img" aria-label="Scholarship desk preview">
              <div className="landing-orb landing-orb-one" />
              <div className="landing-orb landing-orb-two" />
              <div className="landing-preview-card">
                <div className="landing-preview-topline">
                  <span className="landing-preview-status">
                    <span /> Open
                  </span>
                  <span className="landing-preview-caption">Scholarship desk</span>
                </div>
                <div className="landing-preview-title">
                  <span className="portal-tab-icon">
                    <FileText size={20} />
                  </span>
                  <div>
                    <span className="small muted">Campus Aid Hub</span>
                    <strong>What would you like to do today?</strong>
                  </div>
                </div>
                <div className="landing-preview-list">
                  <Link to="/scholar-prog-available">
                    <span className="landing-preview-number">01</span>
                    <span>Apply for a scholarship</span>
                    <ArrowRight size={15} />
                  </Link>
                  <a href="#campus-aid">
                    <span className="landing-preview-number">02</span>
                    <span>Find a bursary or work-study</span>
                    <ArrowRight size={15} />
                  </a>
                  <Link to={user ? '/applications' : '/login'}>
                    <span className="landing-preview-number">03</span>
                    <span>Track your application</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
                <div className="landing-preview-footer">
                  <span>Quezon City Youth Development Office</span>
                  <span className="landing-preview-seal">QC</span>
                </div>
              </div>
              <div className="landing-float-card landing-float-card-top">
                <span className="landing-float-icon">
                  <CalendarCheck size={16} />
                </span>
                <span>
                  <strong>Real-time tracking</strong>
                  <small>From submission to payout</small>
                </span>
              </div>
              <div className="landing-float-card landing-float-card-bottom">
                <span className="landing-float-icon is-gold">
                  <WalletCards size={16} />
                </span>
                <span>
                  <strong>GCash or Landbank</strong>
                  <small>Electronic payouts</small>
                </span>
              </div>
            </div>
          </div>

          <div className="gs-container landing-stats landing-hero-gsap">
            {[
              { value: stats.totalScholars, label: 'Scholars supported since 2019' },
              { value: stats.maxGrant, label: 'Maximum annual grant per scholar' },
              { value: String(stats.activeProgramsCount), label: 'Active scholarship tracks' },
              { value: stats.digitalProcessing, label: 'Applications processed online' },
            ].map((s, i) => (
              <div className="landing-stat" key={s.label}>
                <span className="landing-stat-index">0{i + 1}</span>
                <strong>
                  <CountUp value={s.value} />
                </strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="landing-section landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">Official QC scholarship hub</span>
              <h2>Education &amp; scholarship services</h2>
              <p>Choose a portal to explore programs, submit an application or read the official guidelines.</p>
            </div>
            <div className="landing-feature-grid">
              {GATEWAYS.map(({ to, icon: Icon, title, body, more }, i) => (
                <Link className="landing-feature-card" to={to} key={to}>
                  <div className="landing-feature-top">
                    <span className="landing-feature-number">0{i + 1}</span>
                    <span className="portal-tab-icon">
                      <Icon size={20} />
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <span className="landing-feature-more">
                    {more} <ArrowRight size={15} />
                  </span>
                  <span className="landing-feature-line" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="campus-aid" className="landing-section landing-section-alt landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">More ways to fund your studies</span>
              <h2>Bursaries &amp; work-study</h2>
              <p>Need help now, or want to earn while you study? See what is open today.</p>
            </div>
            <CampusAidPreview />
          </div>
        </section>

        <section className="landing-section landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">Built for students and the city</span>
              <h2>Financial assistance, end to end</h2>
              <p>Designed for students, financial aid officers and school coordinators.</p>
            </div>
            <div className="landing-feature-grid">
              {FEATURES.map(({ icon: Icon, title, body }, i) => (
                <article className="landing-feature-card is-interactive" key={title}>
                  <div className="landing-feature-top">
                    <span className="landing-feature-number">0{i + 1}</span>
                    <span className="portal-tab-icon">
                      <Icon size={20} />
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  <span className="landing-feature-line" />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-section-alt landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">How to apply</span>
              <h2>Three steps, all online</h2>
              <p>The whole application runs through the QC e-services website.</p>
            </div>
            <div className="landing-steps">
              {STEPS.map(({ icon: Icon, title, body }, i) => (
                <div className="card step-card" key={title}>
                  <div className="landing-feature-top">
                    <span className="step-index">{i + 1}</span>
                    <Icon size={18} className="text-[var(--brand)]" />
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">Stay updated</span>
              <h2>Announcements and support</h2>
              <p>The latest on application periods, requirements and deadlines.</p>
            </div>
            <div className="landing-feature-grid">
              {CHANNELS.map(({ to, href, external, icon: Icon, title, body, more }, i) => {
                const inner = (
                  <>
                    <div className="landing-feature-top">
                      <span className="landing-feature-number">0{i + 1}</span>
                      <span className="portal-tab-icon">
                        <Icon size={20} />
                      </span>
                    </div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                    <span className="landing-feature-more">
                      {more} <ArrowUpRight size={15} />
                    </span>
                    <span className="landing-feature-line" />
                  </>
                );
                return to ? (
                  <Link className="landing-feature-card" to={to} key={title}>
                    {inner}
                  </Link>
                ) : (
                  <a
                    className="landing-feature-card"
                    href={href}
                    key={title}
                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    {inner}
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        <section id="projects" className="landing-section landing-section-alt landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">{L('EduScholar in action', 'EduScholar sa aksyon')}</span>
              <h2>{L('Out in the community, for students', 'Nasa komunidad, para sa mga estudyante')}</h2>
              <p>
                {L(
                  'We go to campuses and city events to explain the programs, help with requirements and answer questions face to face, so no qualified student misses out.',
                  'Pumupunta kami sa mga kampus at event ng lungsod para ipaliwanag ang mga programa, tumulong sa requirements at sumagot ng tanong nang harapan, para walang kwalipikadong estudyanteng maiwan.'
                )}
              </p>
            </div>
            <ProjectsShowcase />
            <p className="mt-5 text-center text-sm text-[var(--ink-soft)]">
              {L('Want us at your school or barangay event?', 'Gusto mo ba kaming imbitahan sa event ng paaralan o barangay ninyo?')}{' '}
              <Link to="/contact" className="font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
                {L('Send us a request', 'Magpadala ng request')}
              </Link>
              {' · '}
              <Link to="/newsroom?tab=projects" className="font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
                {L('See more in the Newsroom', 'Tingnan pa sa Newsroom')}
              </Link>
            </p>
          </div>
        </section>

        <section className="landing-section landing-section-gsap">
          <div className="gs-container">
            <div className="cta-band landing-cta">
              <div>
                <span className="section-eyebrow section-eyebrow-light">Ready when you are</span>
                <h2>Start your scholarship application</h2>
                <p>Create an account with your email, then apply, upload documents and track every step online.</p>
              </div>
              <div className="hero-actions">
                <Link className="btn btn-primary btn-lg" to={startHref}>
                  {user ? 'Open your portal' : 'Create your account'} <ArrowRight size={17} />
                </Link>
                {!user && (
                  <Link className="btn btn-ghost btn-lg" to="/login">
                    Sign in
                  </Link>
                )}
                <a className="btn btn-ghost btn-lg" href={MOBILE_APP_URL} target="_blank" rel="noopener noreferrer">
                  <Smartphone size={17} aria-hidden="true" /> Get the Android app
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
