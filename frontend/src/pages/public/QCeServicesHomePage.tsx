import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  Sun,
  Moon,
  ChevronDown,
  Menu
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { LanguageSwitcher } from '../../components/ui/LanguageSwitcher';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { toast } from 'sonner';
import { PublicFooter } from '../../components/layout/PublicFooter';

import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const QCeServicesHomePage: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, isTagalog } = useLanguage();
  const navigate = useNavigate();
  const [eservicesOpen, setEservicesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (eservicesOpen && !target.closest('.home-eservices-dropdown')) {
        setEservicesOpen(false);
      }
      if (userDropdownOpen && !target.closest('.home-user-dropdown')) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [eservicesOpen, userDropdownOpen]);

  const handleCardClick = (title: string, path?: string, externalUrl?: string) => {
    if (externalUrl) {
      window.open(externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (path) {
      if (!user && (path === '/education-scholarship' || path === '/dashboard' || path.startsWith('/admin') || path.startsWith('/supervisor'))) {
        navigate(`/login?redirect=${encodeURIComponent(path)}`);
      } else {
        navigate(path);
      }
    } else {
      toast.info(
        isTagalog
          ? `Ang ${title} ay nakatakda para sa susunod na bersyon. I-access ang Pamamahala ng Edukasyon at Iskolarship para sa mga aktibong serbisyo.`
          : `${title} is scheduled for next release. Access Education & Scholarship Management for active services.`
      );
    }
  };

  const serviceCards = [
    {
      title: t('service.edu.title'),
      description: t('service.edu.desc'),
      path: '/education-scholarship',
      active: true,
      featured: true,
      bgImage: '/ScholarHat.webp',
      fallbackImage: '/ScholarHat.png',
      kicker: 'Quezon City Campus Aid',
      subText: isTagalog ? 'Mag-aplay & Sumangguni' : 'Student Grants & Aid',
      actionText: isTagalog ? 'Buksan ang Portal' : 'Access Portal',
      themeColor: 'blue',
    },
    {
      title: t('service.drrm.title'),
      description: t('service.drrm.desc'),
      active: true,
      featured: true,
      externalUrl: 'https://govservedrrm.up.railway.app/',
      bgImage: '/DRRM.png',
      fallbackImage: '/DRRM.jpg',
      kicker: 'Quezon City Disaster Risk Reduction',
      subText: isTagalog ? 'Opisyal na DRRM Hub' : 'Emergency & Disaster Hub',
      actionText: isTagalog ? 'Buksan ang Live Portal' : 'Live DRRM Portal',
      themeColor: 'amber',
    },
    {
      title: t('service.citizen.title'),
      description: t('service.citizen.desc'),
      active: true,
      featured: true,
      externalUrl: 'https://govservecitizen.eprovider.site/',
      bgImage: '/Citizen.png',
      fallbackImage: '/Citizen.jpg',
      kicker: 'Quezon City Citizen Engagement',
      subText: isTagalog ? 'Opisyal na Citizen Portal' : 'Community & Feedback Hub',
      actionText: isTagalog ? 'Buksan ang Live Portal' : 'Live Citizen Portal',
      themeColor: 'rose',
    },
    {
      title: t('service.permits.title'),
      description: t('service.permits.desc'),
      active: true,
      featured: true,
      externalUrl: 'https://govserve.up.railway.app/',
      bgImage: '/Permits.png',
      fallbackImage: '/Permits.jpg',
      kicker: 'Quezon City Permits & Licensing',
      subText: isTagalog ? 'Opisyal na Licensing Portal' : 'Clearance & Licensing Hub',
      actionText: isTagalog ? 'Buksan ang Live Portal' : 'Live Licensing Portal',
      themeColor: 'indigo',
    },
    {
      title: t('service.social.title'),
      description: t('service.social.desc'),
      active: false,
      featured: true,
      bgImage: '/Social.png',
      fallbackImage: '/Social.jpg',
      kicker: 'Quezon City Social Welfare',
      subText: isTagalog ? 'Kagalingang Panlipunan' : 'Community & Family Aid',
      actionText: isTagalog ? 'Nakatakdang Ilabas' : 'Coming Soon',
      themeColor: 'rose',
    },
    {
      title: t('service.health.title'),
      description: t('service.health.desc'),
      active: false,
      featured: true,
      bgImage: '/Health.png',
      fallbackImage: '/Health.jpg',
      kicker: 'Quezon City Health & Sanitation',
      subText: isTagalog ? 'Kalusugan at Sanitasyon' : 'Clinical & Sanitation Network',
      actionText: isTagalog ? 'Nakatakdang Ilabas' : 'Coming Soon',
      themeColor: 'emerald',
    },
    {
      title: t('service.urban.title'),
      description: t('service.urban.desc'),
      active: false,
      featured: true,
      bgImage: '/Urban.png',
      fallbackImage: '/Urban.jpg',
      kicker: 'Quezon City Urban Planning & Housing',
      subText: isTagalog ? 'Pagpaplanong Panglungsod' : 'Zoning, Housing & Masterplan',
      actionText: isTagalog ? 'Nakatakdang Ilabas' : 'Coming Soon',
      themeColor: 'sky',
    },
    {
      title: t('service.treasury.title'),
      description: t('service.treasury.desc'),
      active: false,
      featured: true,
      bgImage: '/Treasury.png',
      fallbackImage: '/Treasury.jpg',
      kicker: 'Quezon City Treasury & Revenue',
      subText: isTagalog ? 'Koleksyon ng Buwis at Ingat-yaman' : 'Tax Assessment & Treasury',
      actionText: isTagalog ? 'Nakatakdang Ilabas' : 'Coming Soon',
      themeColor: 'emerald',
    },
    {
      title: t('service.transport.title'),
      description: t('service.transport.desc'),
      active: false,
      featured: true,
      bgImage: '/Transport.png',
      fallbackImage: '/Transport.jpg',
      kicker: 'Quezon City Transport & Mobility',
      subText: isTagalog ? 'Transportasyon at Mobilidad' : 'Traffic Network & Smart Transit',
      actionText: isTagalog ? 'Nakatakdang Ilabas' : 'Coming Soon',
      themeColor: 'violet',
    },
    {
      title: t('service.assets.title'),
      description: t('service.assets.desc'),
      active: false,
      featured: true,
      bgImage: '/Assets.png',
      fallbackImage: '/Assets.jpg',
      kicker: 'Quezon City Public Assets & Facilities',
      subText: isTagalog ? 'Ari-arian at Pasilidad' : 'Infrastructure, Facilities & Assets',
      actionText: isTagalog ? 'Nakatakdang Ilabas' : 'Coming Soon',
      themeColor: 'cyan',
    },
  ];

  return (
    <div className={`min-h-screen font-sans selection:bg-primary/20 transition-colors duration-300 bg-[var(--surface)] text-[var(--ink)] gs-particle-page`}>
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <header className={`w-full shadow-[var(--shadow)] relative z-30 transition-colors duration-300 bg-[var(--surface)]`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 sm:gap-6 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-3)] transition-all cursor-pointer"
              title="Toggle Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <img src="/logo-system.webp" alt="GovServe Logo" className={`h-9 w-9 object-contain p-1 rounded-full shadow-sm shrink-0 bg-[var(--brand-soft)]`} />
              <div className="min-w-0">
                <span className={`font-heading font-bold text-base sm:text-lg leading-none block truncate text-[var(--ink)]`}>GovServe</span>
                <span className={`text-[0.72rem] font-semibold truncate block text-[var(--ink-soft)]`}>QC eServices Hub</span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1 sm:gap-2">
              <Link
                to="/"
                className={`flex items-center px-3 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold shadow-sm transition-all bg-[var(--brand-soft)] text-[var(--brand)]`}
              >
                <span>{t('nav.home')}</span>
              </Link>

              {!user && (
                <div className="relative home-eservices-dropdown">
                  <button
                    onClick={() => setEservicesOpen(!eservicesOpen)}
                    className={`flex items-center gap-1 px-3 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all cursor-pointer text-[var(--ink)] hover:text-[var(--brand)] hover:bg-[var(--surface-3)]`}
                  >
                    <span>{t('nav.eservices')}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-soft)]" />
                  </button>

                  {eservicesOpen && (
                    <div className={`absolute left-0 top-11 w-80 rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] overflow-hidden z-50 p-2 animate-in fade-in duration-150 border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]`}>
                      <div className={`px-3 py-2 rounded-[var(--gs-radius-sm)] mb-1 bg-[var(--surface-2)]`}>
                        <p className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--ink-soft)]">{t('nav.available')}</p>
                      </div>

                      <Link
                        to="/login?redirect=%2Feducation-scholarship"
                        onClick={() => setEservicesOpen(false)}
                        className={`block p-2.5 rounded-[var(--gs-radius-sm)] shadow-sm transition-all group bg-[var(--brand-soft)] hover:bg-[var(--brand-soft)]`}
                      >
                        <div className="flex items-center gap-1.5">
                          <p className={`text-xs font-bold group-hover:text-[var(--brand)] text-[var(--heading)]`}>{t('nav.eduScholarTitle')}</p>
                          <span className="bg-[var(--brand)] text-white text-[0.7rem] font-bold px-1.5 py-0.2 rounded-full">{t('nav.primary')}</span>
                        </div>
                        <p className={`text-[0.72rem] font-medium mt-0.5 text-[var(--ink-soft)]`}>{t('nav.eduScholarDesc')}</p>
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <a
                href="/citizens_charter.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center px-3 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all cursor-pointer text-[var(--ink)] hover:text-[var(--brand)] hover:bg-[var(--surface-3)]`}
              >
                <span className="hidden md:inline">{t('nav.charter')}</span>
                <span className="md:hidden">{isTagalog ? 'KARTA' : 'CHARTER'}</span>
              </a>

              <Link
                to="/contact"
                className={`flex items-center px-3 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all cursor-pointer text-[var(--ink)] hover:text-[var(--brand)] hover:bg-[var(--surface-3)]`}
              >
                <span className="hidden md:inline">{t('nav.contact')}</span>
                <span className="md:hidden">{isTagalog ? 'KONTAK' : 'CONTACT'}</span>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />

            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`rounded-[var(--gs-radius-sm)] p-2.5 shadow-[var(--shadow-sm)] transition-all cursor-pointer bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-2)]`}
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[var(--ink-soft)]" />}
            </button>

            {user ? (
              <div className="relative home-user-dropdown">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 rounded-[var(--gs-radius)] p-1.5 pl-2.5 pr-2 transition-all cursor-pointer hover:bg-[var(--surface-2)] border border-transparent hover:border-[var(--line)] group"
                >
                  <div className="text-right hidden md:block leading-tight">
                    <p className="text-xs font-bold tracking-tight text-[var(--ink)] uppercase font-heading">
                      {user.name || 'PIA MARIE FANER'}
                    </p>
                    <p className="text-[0.72rem] font-semibold text-[var(--ink-soft)] font-mono mt-0.5">
                      {user.role === 'student'
                        ? (user.application_code || user.reference_id || user.applicationId || user.application_id || (user.id ? `APP-2026-${String(user.id).padStart(4, '0')}` : 'APP-2026-0001'))
                        : (user.role ? user.role.replace('_', ' ') : 'Administrator')}
                    </p>
                  </div>

                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)] font-bold text-xs text-white shadow-xs ring-2 ring-blue-600/20 shrink-0">
                    {user.name ? (user.name.split(/\s+/).filter(w => !w.endsWith('.')).length >= 2 ? (user.name.split(/\s+/).filter(w => !w.endsWith('.'))[0][0] + user.name.split(/\s+/).filter(w => !w.endsWith('.'))[1][0]).toUpperCase() : user.name.substring(0, 2).toUpperCase()) : 'PM'}
                  </div>

                  <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-soft)] group-hover:text-[var(--ink-soft)] transition-colors shrink-0" />
                </button>
                {userDropdownOpen && (
                  <div className={`absolute right-0 top-12 w-56 rounded-[var(--gs-radius)] border shadow-[var(--shadow)] z-50 p-2 animate-in fade-in duration-150 ${
 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]'
                  }`}>
                    <div className="px-3 py-2 border-b border-[var(--line-soft)] mb-1">
                      <p className="text-xs font-bold uppercase truncate">{user.name}</p>
                      <p className="text-[0.72rem] text-[var(--ink-soft)] font-semibold font-mono">
                        {user.role === 'student'
                          ? `Application ID: ${user.application_code || user.reference_id || user.applicationId || user.application_id || (user.id ? `APP-2026-${String(user.id).padStart(4, '0')}` : 'APP-2026-0001')}`
                          : user.role.replace('_', ' ')}
                      </p>
                      {user.email && (
                        <p className="text-[0.72rem] text-[var(--ink-soft)] truncate mt-0.5">{user.email}</p>
                      )}
                    </div>
                    <Link
                      to="/education-scholarship"
                      onClick={() => setUserDropdownOpen(false)}
                      className={`w-full flex items-center gap-2 rounded-[var(--gs-radius-sm)] px-3 py-2 text-left text-xs font-semibold transition-colors ${
 'hover:bg-[var(--surface-3)] text-[var(--ink)]'
                      }`}
                    >
                      <span>{t('nav.eduScholarTitle')}</span>
                    </Link>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 rounded-[var(--gs-radius-sm)] px-3 py-2 text-left text-xs font-bold text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer border-t border-[var(--line-soft)] mt-1 pt-2"
                    >
                      <span>{t('nav.signout')}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/signup" className="hidden sm:inline-flex">
                  <Button variant="outline" size="sm" className="font-bold border-[var(--line)] ">
                    {t('nav.signup')}
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="primary" size="sm" className="font-bold shadow-[var(--shadow)] shadow-blue-600/30">
                    {t('nav.signin')}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[var(--line)] bg-[var(--surface)] px-4 py-4 space-y-3 animate-in slide-in-from-top-2 duration-150 shadow-[var(--shadow)]">
            <div className="flex flex-col space-y-1">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold text-[var(--brand)] bg-[var(--brand-soft)] "
              >
                {t('nav.home')}
              </Link>
              {!user && (
                <Link
                  to="/login?redirect=%2Feducation-scholarship"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-3)] flex items-center justify-between"
                >
                  <span>{t('nav.eduScholarTitle')}</span>
                  <span className="bg-[var(--brand)] text-white text-[0.7rem] font-bold px-1.5 py-0.5 rounded-full">{t('nav.primary')}</span>
                </Link>
              )}
              <a
                href="/citizens_charter.pdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-3)] "
              >
                {t('nav.charter')}
              </a>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold text-[var(--ink)] hover:bg-[var(--surface-3)] "
              >
                {t('nav.contact')}
              </Link>
            </div>

            {!user && (
              <div className="pt-2 border-t border-[var(--line-soft)] flex gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <Button variant="primary" size="sm" className="w-full font-bold">
                    {t('nav.signin')}
                  </Button>
                </Link>
                <Link to="/signup" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full font-bold border-[var(--line)] ">
                    {t('nav.signup')}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <section
        className="w-full relative overflow-hidden bg-center bg-cover bg-no-repeat shadow-[var(--shadow-lg)] py-16 sm:py-24 text-center transition-all duration-500 animate-fade-in-up"
        style={{
          backgroundImage: isDark ? "url('/gabi.webp')" : "url('/umaga.webp')",
        }}
      >
        <div className={`absolute inset-0 pointer-events-none transition-opacity duration-300 bg-slate-950/20`} />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <h1 className="font-heading font-bold text-4xl sm:text-6xl tracking-tight text-white leading-tight max-w-4xl mx-auto drop-shadow-md animate-scale-in">
            {t('home.heroTitle')}
          </h1>
          <p className="text-slate-100 text-base sm:text-xl font-semibold max-w-3xl mx-auto leading-relaxed italic drop-shadow-sm">
            {t('home.heroSubtitle')}
          </p>
        </div>
      </section>

      <section className={`w-full py-12 px-4 sm:px-6 relative z-10 shadow-[var(--shadow)] transition-colors duration-300 bg-[var(--surface)] text-[var(--ink)]`}>
        <div className="max-w-7xl mx-auto space-y-4">
          <div className={`font-bold text-xs uppercase tracking-widest text-[var(--brand)]`}>
            {t('home.aboutTag')}
          </div>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl">
            {t('home.aboutTitle')}
          </h2>
          <p className={`text-sm sm:text-base leading-relaxed font-medium max-w-5xl text-[var(--ink)]`}>
            {t('home.aboutBody')}
          </p>
        </div>
      </section>

      <section className={`py-16 px-4 sm:px-6 max-w-7xl mx-auto space-y-8 transition-colors duration-300 bg-[var(--surface)]`}>
        <div className="text-center space-y-2">
          <Badge variant="primary" size="sm" className={`font-bold shadow-[var(--shadow-sm)] bg-slate-900 text-amber-300`}>{t('home.dirTag')}</Badge>
          <h2 className={`font-heading font-bold text-2xl sm:text-4xl text-[var(--ink)]`}>{t('home.dirTitle')}</h2>
          <p className={`text-xs sm:text-sm max-w-2xl mx-auto text-[var(--ink-soft)]`}>{t('home.dirSubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {serviceCards.map((card, idx) => {
            const IconComponent = (card as any).icon;
            const isExternal = !!(card as any).externalUrl;
            const isFeatured = (card as any).featured;

            if (isFeatured) {
              const theme = (card as any).themeColor || 'blue';
              const isAmber = theme === 'amber';
              const isRose = theme === 'rose';
              const isIndigo = theme === 'indigo';
              const isEmerald = theme === 'emerald';
              const isSky = theme === 'sky';
              const isViolet = theme === 'violet';
              const isCyan = theme === 'cyan';

              const borderHoverClass = isRose
                ? 'border-[color-mix(in_srgb,var(--danger)_30%,transparent)]  hover:shadow-rose-500/25 hover:ring-2 hover:ring-rose-500'
                : isAmber
                ? 'border-[color-mix(in_srgb,var(--warn)_30%,transparent)]  hover:shadow-amber-500/25 hover:ring-2 hover:ring-amber-500'
                : isIndigo
                ? 'border-[color-mix(in_srgb,var(--brand)_30%,transparent)]  hover:shadow-indigo-500/25 hover:ring-2 hover:ring-indigo-500'
                : isEmerald
                ? 'border-[color-mix(in_srgb,var(--ok)_30%,transparent)]  hover:shadow-emerald-500/25 hover:ring-2 hover:ring-emerald-500'
                : isSky
                ? 'border-[color-mix(in_srgb,var(--brand)_30%,transparent)]  hover:shadow-sky-500/25 hover:ring-2 hover:ring-sky-500'
                : isViolet
                ? 'border-[color-mix(in_srgb,var(--brand)_30%,transparent)]  hover:shadow-violet-500/25 hover:ring-2 hover:ring-violet-500'
                : isCyan
                ? 'border-[color-mix(in_srgb,var(--brand)_30%,transparent)]  hover:shadow-cyan-500/25 hover:ring-2 hover:ring-cyan-500'
                : 'border-[color-mix(in_srgb,var(--brand)_30%,transparent)]  hover:shadow-blue-500/25 hover:ring-2 hover:ring-blue-500';

              const kickerColorClass = isRose
                ? 'text-[var(--danger)] '
                : isAmber
                ? 'text-[var(--warn)] '
                : isIndigo
                ? 'text-[var(--brand)] '
                : isEmerald
                ? 'text-[var(--ok)] '
                : isSky
                ? 'text-[var(--brand)] '
                : isViolet
                ? 'text-[var(--brand)] '
                : isCyan
                ? 'text-[var(--brand)] '
                : 'text-[var(--brand)] ';

              const pulseDotClass = isRose
                ? 'bg-rose-500'
                : isAmber
                ? 'bg-[var(--warn)]'
                : isIndigo
                ? 'bg-[var(--brand)]'
                : isEmerald
                ? 'bg-[var(--ok)]'
                : isSky
                ? 'bg-sky-500'
                : isViolet
                ? 'bg-violet-500'
                : isCyan
                ? 'bg-cyan-500'
                : 'bg-[var(--brand)]';

              const titleHoverColor = isDark
                ? (isRose ? 'group-hover:text-rose-400' : isAmber ? 'group-hover:text-amber-400' : isIndigo ? 'group-hover:text-indigo-400' : isEmerald ? 'group-hover:text-emerald-400' : isSky ? 'group-hover:text-sky-400' : isViolet ? 'group-hover:text-violet-400' : isCyan ? 'group-hover:text-cyan-400' : 'group-hover:text-blue-400')
                : (isRose ? 'group-hover:text-[var(--danger)]' : isAmber ? 'group-hover:text-[var(--warn)]' : isIndigo ? 'group-hover:text-[var(--brand)]' : isEmerald ? 'group-hover:text-[var(--ok)]' : isSky ? 'group-hover:text-[var(--brand)]' : isViolet ? 'group-hover:text-[var(--brand)]' : isCyan ? 'group-hover:text-[var(--brand)]' : 'group-hover:text-[var(--brand)]');

              return (
                <div
                  key={idx}
                  onClick={() => handleCardClick(card.title, card.path, (card as any).externalUrl)}
                  className={`group relative overflow-hidden rounded-[var(--gs-radius)] cursor-pointer shadow-[var(--shadow)] transition-all duration-300 p-6 flex flex-col justify-between border ${borderHoverClass} ${
 'bg-[var(--surface)] text-[var(--ink)]'
                  } hover:shadow-[var(--shadow-lg)] hover:scale-[1.02] min-h-[230px]`}
                >
                  <div className="absolute inset-0 pointer-events-none overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 ">
                    <img
                      src={(card as any).bgImage}
                      alt={card.title}
                      onError={(e) => {
                        const target = e.currentTarget;
                        const fallback = (card as any).fallbackImage;
                        if (fallback && target.src.includes((card as any).bgImage)) {
                          target.src = fallback;
                        } else {
                          target.style.display = 'none';
                        }
                      }}
                      className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                    />
                    <div
                      className={`absolute inset-0 transition-all duration-300 ${
 'bg-gradient-to-br from-white/80 via-white/60 to-white/20 backdrop-blur-[0.5px]'
                      }`}
                    />
                  </div>

                  <div className="space-y-2 relative z-10">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[0.72rem] font-bold uppercase tracking-widest ${kickerColorClass}`}
                      >
                        {(card as any).kicker}
                      </span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
 card.active ? `animate-pulse ${pulseDotClass}` : 'bg-slate-400 '
                        }`}
                      />
                    </div>
                    <h3
                      className={`text-lg sm:text-xl font-heading font-bold tracking-tight leading-snug transition-colors ${
 'text-[var(--ink)]'
                      } ${titleHoverColor}`}
                    >
                      {card.title}
                    </h3>
                    <p
                      className={`text-xs leading-relaxed font-semibold ${
 'text-[var(--ink)]'
                      }`}
                    >
                      {card.description}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={idx}
                onClick={() => handleCardClick(card.title, card.path, (card as any).externalUrl)}
                className={`group p-6 rounded-[var(--gs-radius)] transition-all duration-300 cursor-pointer shadow-[var(--shadow)] flex flex-col justify-between border border-[var(--line)] ${
 'bg-[var(--surface)] text-[var(--ink)]'
                } ${
                  isExternal
                    ? 'hover:shadow-[var(--shadow-lg)] hover:shadow-amber-500/20 hover:ring-2 hover:ring-amber-500 hover:scale-[1.02]'
                    : card.active
                    ? 'hover:shadow-[var(--shadow-lg)] hover:shadow-blue-500/20 hover:ring-2 hover:ring-blue-500 hover:scale-[1.02]'
                    : 'hover:shadow-[var(--shadow-lg)] hover:scale-[1.01]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`h-12 w-12 rounded-[var(--gs-radius)] flex items-center justify-center font-bold shrink-0 shadow-[var(--shadow-sm)] ${
 card.active ? (isExternal ? 'bg-[var(--warn)] text-white shadow-[var(--shadow)] shadow-amber-500/30' : 'bg-[var(--brand)] text-white shadow-[var(--shadow)]') : (card as any).color
                      }`}
                    >
                      {IconComponent && <IconComponent className="h-6 w-6" />}
                    </div>
                    {isExternal ? (
                      <Badge variant="primary" size="sm" className="bg-[var(--warn)] hover:bg-[var(--warn)] text-white font-bold text-[0.72rem] px-2.5 py-1 shadow-[var(--shadow-sm)] flex items-center gap-1">
                        <span>Live DRRM Portal</span>
                        <ExternalLink className="h-3 w-3" />
                      </Badge>
                    ) : card.active ? (
                      <Badge variant="primary" size="sm" className="bg-[var(--brand)] text-white font-bold text-[0.72rem] px-2.5 py-1 shadow-[var(--shadow-sm)]">
                        {t('home.activePortal')}
                      </Badge>
                    ) : (
                      <span className={`text-[0.72rem] font-bold px-2 py-0.5 rounded-full shadow-xs bg-[var(--surface-3)] text-[var(--ink-soft)]`}>
                        {t('home.qcService')}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className={`text-base font-bold transition-colors flex items-center gap-1.5 text-[var(--ink)] group-hover:text-[var(--brand)]`}>
                      <span>{card.title}</span>
                      {isExternal && <ExternalLink className="h-4 w-4 opacity-75 group-hover:opacity-100 text-[var(--warn)] shrink-0" />}
                    </h3>
                    <p className={`text-xs leading-relaxed mt-2 font-medium text-[var(--ink-soft)]`}>
                      {card.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="w-full bg-[linear-gradient(120deg,var(--brand-dark),var(--navy))] text-white py-16 sm:py-20 shadow-[var(--shadow-lg)] relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300 block">
              {isTagalog ? 'Manatiling Konektado' : 'Stay Connected'}
            </span>
            <h3 className="font-heading font-bold text-2xl sm:text-4xl text-white leading-tight">
              {isTagalog ? 'Sundan ang QC eServices sa Social Media' : 'Follow QC eServices on Social Media'}
            </h3>
            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
              {isTagalog
                ? 'Sundan ang QC eServices sa social media para sa pinakabagong balita at anunsyo:'
                : 'Follow the QC eServices on social media for the latest updates and announcements:'}
            </p>
          </div>
          <a
            href="https://www.facebook.com/share/1AibfJmCmh/"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ExternalLink className="h-5 w-5" />}
              className="font-bold bg-[var(--surface)] text-[var(--heading)] hover:bg-[var(--brand-soft)] shadow-[var(--shadow)] text-base px-8 py-4 rounded-[var(--gs-radius)]"
            >
              📱 Facebook: QC eServices Page
            </Button>
          </a>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default QCeServicesHomePage;
