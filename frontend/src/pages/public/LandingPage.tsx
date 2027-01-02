import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  BookOpen,
  CalendarCheck,
  ChevronRight,
  Compass,
  FolderLock,
  Globe,
  GraduationCap,
  Megaphone,
  MessageSquareText,
  Phone,
  Search,
  ShieldCheck,
  WalletCards,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { CountUp } from '../../components/ui/anim';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
import { CampusAidPreview } from '../../components/public/CampusAidPreview';
import { ProjectsShowcase } from '../../components/public/ProjectsShowcase';
import { ScholarshipHeroIllustration } from '../../components/public/ScholarshipHeroIllustration';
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
    to: '/campus-aid-hub',
    icon: Globe,
    title: 'QC Campus Aid Hub',
    body: 'Check official new applicant and renewal requirements, schedules, and disbursement information.',
    more: 'View requirements',
  },
  {
    href: 'tel:122',
    icon: Phone,
    title: 'Call Helpline 122',
    body: 'Talk to City Hall assistance officers about scholarship inquiries, follow-ups and urgent concerns.',
    more: 'Call 122',
  },
];

interface SearchItem {
  label: string;
  hint: string;
  to: string;
  keywords: string;
}

const SEARCH_DIRECTORY: SearchItem[] = [
  {
    label: 'QC Excel & Tertiary Scholarships',
    hint: 'College tuition grants up to ₱110,000 + ₱50,000 stipend',
    to: '/scholar-prog-available?category=tertiary',
    keywords: 'excel college tertiary university tuition academic economic athletic youth leaders',
  },
  {
    label: 'Senior High School (SHS) Scholarships',
    hint: 'Grades 11 & 12 academic, specialized, arts & youth tracks',
    to: '/scholar-prog-available?category=shs',
    keywords: 'shs senior high school grade 11 12 academic specialized',
  },
  {
    label: 'Postgraduate & Thesis Grants',
    hint: 'Masteral, doctorate, and thesis/dissertation aid',
    to: '/scholar-prog-available?category=postgrad',
    keywords: 'postgraduate masteral masters phd thesis dissertation',
  },
  {
    label: 'Vocational & Board Review Grants',
    hint: 'Short courses, TESDA, and bar/board exam support',
    to: '/scholar-prog-available?category=continuing-vocational',
    keywords: 'vocational tesda short course board bar review',
  },
  {
    label: 'Bursaries & Emergency Aid',
    hint: 'Need-based financial aid and emergency student assistance',
    to: '/bursary-programs',
    keywords: 'bursary bursaries emergency aid financial assistance indigent',
  },
  {
    label: 'Work-Study Campus Opportunities',
    hint: 'Paid part-time campus jobs for QC scholars',
    to: '/work-study-programs',
    keywords: 'work study job part time campus internship',
  },
  {
    label: 'Scholar E-Guide & Requirements',
    hint: 'Grant matrix, COR, COG, QCitizen ID, GWA & retention policies',
    to: '/scholar-eguide',
    keywords: 'eguide guide handbook requirements cor cog soa gwa qcitizen id renewal',
  },
  {
    label: 'E-SCHOLAR Hub & Renewal',
    hint: 'Apply online, renew your scholarship, or submit alumni tracer',
    to: '/e-scholar',
    keywords: 'escholar hub apply renewal status track alumni',
  },
  {
    label: 'Contact Scholarship Help Desk',
    hint: 'Message QCYDO staff or check announcements',
    to: '/contact',
    keywords: 'contact support help desk inquiry qcydo',
  },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const { isTagalog } = useLanguage();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLFormElement>(null);
  const [stats, setStats] = useState(FALLBACK_STATS);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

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
      gsap.fromTo('.landing-hero-gsap', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' });
    }, root);
    return () => {
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return SEARCH_DIRECTORY.filter((item) => {
      const hay = `${item.label} ${item.hint} ${item.keywords}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    }).slice(0, 5);
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    setSearchFocused(false);
    if (!cleaned) {
      navigate('/scholar-prog-available');
      return;
    }
    if (searchMatches.length > 0) {
      navigate(searchMatches[0].to);
      return;
    }
    navigate(`/scholar-prog-available?q=${encodeURIComponent(cleaned)}`);
  };

  const startHref = user ? '/dashboard' : '/signup';

  const dockItems = [
    {
      to: '/scholar-prog-available',
      icon: GraduationCap,
      tone: 'is-blue',
      title: L('Apply for scholarship', 'Mag-aplay ng iskolarship'),
      sub: L('Browse tracks & requirements', 'Tingnan ang mga programa'),
    },
    {
      to: user ? '/applications' : '/e-scholar',
      icon: BadgeCheck,
      tone: 'is-green',
      title: L('Track application', 'Subaybayan ang aplikasyon'),
      sub: L('Check review & payout status', 'Tingnan ang status at payout'),
    },
    {
      to: '/scholar-eguide',
      icon: BookOpen,
      tone: 'is-amber',
      title: L('Scholar e-guide', 'Gabay ng iskolar'),
      sub: L('Grants, GWA & guidelines', 'Grant, GWA at mga patakaran'),
    },
    {
      to: '/bursary-programs',
      icon: MessageSquareText,
      tone: 'is-indigo',
      title: L('Bursary & work-study', 'Bursary at work-study'),
      sub: L('Emergency aid & campus jobs', 'Tulong at trabaho sa kampus'),
    },
  ];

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
        <section className="landing-hero citizen-hero" data-scroll-skip>
          <div className="gs-container landing-hero-grid citizen-hero-grid">
            <div className="landing-hero-copy landing-hero-gsap">
              <span className="landing-kicker">
                <svg className="citizen-flag-icon" viewBox="0 0 24 16" aria-hidden="true">
                  <rect width="24" height="8" fill="#0038a8" />
                  <rect y="8" width="24" height="8" fill="#ce1126" />
                  <polygon points="0,0 11,8 0,16" fill="#ffffff" />
                  <circle cx="4.2" cy="8" r="1.9" fill="#fcd116" />
                </svg>
                {L('Quezon City Scholarship Program', 'Programa ng Iskolarship ng Lungsod Quezon')}
              </span>

              <h1>
                {L('Education & scholarship', 'Edukasyon at iskolarship')}{' '}
                <em>{L('within reach.', 'abot-kamay mo.')}</em>
              </h1>

              <p className="landing-hero-lead">
                {L(
                  'Find requirements, apply for scholarships or track your grant with Quezon City’s education & scholarship portal.',
                  'Hanapin ang mga kailangan, mag-aplay ng iskolarship o subaybayan ang iyong grant sa portal ng Edukasyon at Iskolarship ng Lungsod Quezon.',
                )}
              </p>

              <form
                ref={searchWrapRef}
                className="citizen-search-wrap"
                role="search"
                aria-label={L('Search scholarships and requirements', 'Maghanap ng iskolarship at requirements')}
                onSubmit={handleSearchSubmit}
              >
                <div className="citizen-search-box">
                  <Search size={18} className="citizen-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder={L('Search for a scholarship, bursary, or requirement', 'Maghanap ng iskolarship, bursary, o requirement')}
                    aria-label={L('Search for a scholarship, bursary, or requirement', 'Maghanap ng iskolarship, bursary, o requirement')}
                  />
                  <button type="submit" className="btn btn-primary citizen-search-btn">
                    <span>{L('Search', 'Hanapin')}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>

                {searchFocused && searchMatches.length > 0 && (
                  <div className="citizen-search-dropdown" role="listbox" aria-label={L('Suggested matches', 'Mga tugmang resulta')}>
                    {searchMatches.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="citizen-search-result"
                        onClick={() => setSearchFocused(false)}
                      >
                        <div>
                          <strong>{item.label}</strong>
                          <small>{item.hint}</small>
                        </div>
                        <ChevronRight size={15} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </form>

              <div className="citizen-popular-row">
                <span className="citizen-popular-label">{L('Popular:', 'Sikat:')}</span>
                <Link to="/scholar-prog-available?category=tertiary">QC Excel Scholarship</Link>
                <Link to="/e-scholar">E-SCHOLAR Hub</Link>
                <Link to="/bursary-programs">{L('Bursaries', 'Mga Bursary')}</Link>
                <Link to="/scholar-eguide">{L('Scholar E-Guide', 'Gabay ng Iskolar')}</Link>
              </div>

              <div className="landing-trust-row">
                <Link className="landing-trust-mark" to="/privacy">
                  <span className="landing-trust-dot" /> {L('Your data is protected under RA 10173', 'Protektado ang iyong datos sa ilalim ng RA 10173')}
                </Link>
                <span className="landing-trust-separator" />
                <span className="muted small">{L('For Quezon City residents', 'Para sa mga residente ng Lungsod Quezon')}</span>
              </div>
            </div>

            <div className="citizen-hero-visual landing-hero-gsap">
              <ScholarshipHeroIllustration />
            </div>
          </div>

          <div className="gs-container landing-hero-gsap">
            <nav className="citizen-dock" aria-label={L('Quick scholarship actions', 'Mabilis na aksyon sa iskolarship')}>
              {dockItems.map(({ to, icon: Icon, tone, title, sub }) => (
                <Link key={to} to={to} className="citizen-dock-item">
                  <span className={`citizen-dock-icon ${tone}`} aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <span className="citizen-dock-text">
                    <strong>{title}</strong>
                    <small>{sub}</small>
                  </span>
                  <ChevronRight size={16} className="citizen-dock-chevron" aria-hidden="true" />
                </Link>
              ))}
            </nav>
          </div>

          <div className="gs-container landing-stats landing-hero-gsap">
            {[
              { value: stats.totalScholars, label: L('Scholars supported since 2019', 'Mga iskolar na natulungan mula 2019') },
              { value: stats.maxGrant, label: L('Maximum annual grant per scholar', 'Pinakamataas na taunang grant') },
              { value: String(stats.activeProgramsCount), label: L('Active scholarship tracks', 'Mga aktibong track ng iskolarship') },
              { value: stats.digitalProcessing, label: L('Applications processed online', 'Aplikasyong pinoproseso online') },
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
              <span className="section-eyebrow">{L('Official QC scholarship hub', 'Opisyal na QC scholarship hub')}</span>
              <h2>{L('Education & scholarship services', 'Mga serbisyo sa edukasyon at iskolarship')}</h2>
              <p>{L('Choose a portal to explore programs, submit an application or read the official guidelines.', 'Pumili ng portal upang tuklasin ang mga programa, magsumite ng aplikasyon o basahin ang mga opisyal na gabay.')}</p>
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
              <span className="section-eyebrow">{L('More ways to fund your studies', 'Iba pang paraan para suportahan ang pag-aaral')}</span>
              <h2>{L('Bursaries & work-study', 'Mga bursary at work-study')}</h2>
              <p>{L('Need help now, or want to earn while you study? See what is open today.', 'Kailangan ng tulong ngayon, o gustong kumita habang nag-aaral? Tingnan ang bukas ngayon.')}</p>
            </div>
            <CampusAidPreview />
          </div>
        </section>

        <section className="landing-section landing-section-gsap">
          <div className="gs-container">
            <div className="landing-section-heading">
              <span className="section-eyebrow">{L('Built for students and the city', 'Ginawa para sa mga estudyante at lungsod')}</span>
              <h2>{L('Financial assistance, end to end', 'Kumpletong tulong-pinansyal mula umpisa hanggang dulo')}</h2>
              <p>{L('Designed for students, financial aid officers and school coordinators.', 'Idinisenyo para sa mga estudyante, scholarship officer at school coordinator.')}</p>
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
              <span className="section-eyebrow">{L('How to apply', 'Paano mag-aplay')}</span>
              <h2>{L('Three steps, all online', 'Tatlong hakbang, lahat online')}</h2>
              <p>{L('The whole application runs through the QC e-services website.', 'Ang buong aplikasyon ay tumatakbo sa website ng QC e-services.')}</p>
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
              <span className="section-eyebrow">{L('Stay updated', 'Manatiling updated')}</span>
              <h2>{L('Announcements and support', 'Mga anunsyo at suporta')}</h2>
              <p>{L('The latest on application periods, requirements and deadlines.', 'Pinakabagong balita sa petsa ng aplikasyon, mga kailangan at deadline.')}</p>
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
                  'Pumupunta kami sa mga kampus at event ng lungsod para ipaliwanag ang mga programa, tumulong sa requirements at sumagot ng tanong nang harapan, para walang kwalipikadong estudyanteng maiwan.',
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
                <span className="section-eyebrow section-eyebrow-light">{L('Ready when you are', 'Handa na anumang oras')}</span>
                <h2>{L('Start your scholarship application', 'Simulan ang iyong aplikasyon sa iskolarship')}</h2>
                <p>{L('Create an account with your email, then apply, upload documents and track every step online.', 'Gumawa ng account gamit ang email, mag-aplay, mag-upload ng dokumento at subaybayan ang bawat hakbang online.')}</p>
              </div>
              <div className="hero-actions">
                <Link className="btn btn-primary btn-lg" to={startHref}>
                  {user ? L('Open your portal', 'Buksan ang portal') : L('Create your account', 'Gumawa ng account')} <ArrowRight size={17} />
                </Link>
                {!user && (
                  <Link className="btn btn-ghost btn-lg" to="/login">
                    {L('Sign in', 'Mag-sign in')}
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
