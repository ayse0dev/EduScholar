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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { CountUp, Magnetic, RotatingText } from '../../components/ui/anim';
import api from '../../services/api';

/** Published figures used until the live endpoint answers (same fallbacks as before). */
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
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState(FALLBACK_STATS);

  // Live figures from the database (published fallbacks until it answers).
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

  // Staff go straight to their dashboard (unchanged behaviour).
  useEffect(() => {
    if (user && user.role !== 'student') navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  // GSAP entrance + scroll reveals (GOVSERVE HomePage). Nothing is hidden unless JS runs and motion is allowed.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.classList.add('js-reveal');
    const ctx = gsap.context(() => {
      gsap.fromTo('.landing-hero-gsap', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.09, ease: 'power2.out', clearProps: 'transform' });
    }, root);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const cards = entry.target.querySelectorAll('.landing-feature-card, .step-card');
          gsap.fromTo(entry.target, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', clearProps: 'transform' });
          if (cards.length) gsap.fromTo(cards, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, ease: 'power2.out', delay: 0.1, clearProps: 'transform,opacity' });
        });
      },
      { threshold: 0.12 }
    );
    root.querySelectorAll('.landing-section-gsap').forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      ctx.revert();
      root.classList.remove('js-reveal');
    };
  }, []);

  const startHref = user ? '/dashboard' : '/signup';

  return (
    <div ref={rootRef} className="gs landing-root">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <PublicHeader />

      <main id="main">
        {/* Hero */}
        <section className="landing-hero">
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
                  <Link to={user ? '/applications' : '/login'}>
                    <span className="landing-preview-number">02</span>
                    <span>Track your application</span>
                    <ArrowRight size={15} />
                  </Link>
                  <Link to="/e-scholar">
                    <span className="landing-preview-number">03</span>
                    <span>Renew or find work-study</span>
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

        {/* Gateways */}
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

        {/* Features */}
        <section className="landing-section landing-section-alt landing-section-gsap">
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

        {/* How it works */}
        <section className="landing-section landing-section-gsap">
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

        {/* Stay updated */}
        <section className="landing-section landing-section-alt landing-section-gsap">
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

        {/* CTA */}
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
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
