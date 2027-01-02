import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Building2, ChevronDown, Globe, Moon, Smartphone, Sun } from 'lucide-react';
import UserMenu from '../navigation/UserMenu';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { HUB_URL } from '../../config/site';
import { ProgramsMenu } from './ProgramsMenu';
import { programLinks } from './programLinks';

interface PublicHeaderProps {
  variant?: 'default' | 'citizen';
}

export function PublicHeader({ variant = 'default' }: PublicHeaderProps) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isTagalog } = useLanguage();
  const { pathname } = useLocation();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);
  const barRef = useRef<HTMLDivElement>(null);

  const [moreOpenOn, setMoreOpenOn] = useState<string | null>(null);
  const moreOpen = moreOpenOn === pathname;
  const [morePos, setMorePos] = useState({ top: 0, left: 0, width: 256 });
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const morePanelRef = useRef<HTMLDivElement>(null);
  const moreMenuId = useId();

  const closeMore = useCallback((restoreFocus = false) => {
    setMoreOpenOn(null);
    if (restoreFocus) moreBtnRef.current?.focus();
  }, []);

  const openMore = () => {
    const rect = moreBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(264, window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setMorePos({ top: rect.bottom + 8, left, width });
    setMoreOpenOn(pathname);
  };

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (morePanelRef.current?.contains(target) || moreBtnRef.current?.contains(target)) return;
      setMoreOpenOn(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') closeMore(true);
    };
    const onMove = () => setMoreOpenOn(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [moreOpen, closeMore]);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const nav = bar?.querySelector<HTMLElement>('.nav-pills');
    if (!bar || !nav) return;
    const fit = () => {
      bar.classList.remove('nav-stacked');
      bar.classList.toggle('nav-stacked', nav.scrollWidth > nav.clientWidth + 1);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    nav.querySelectorAll('.nav-pill').forEach((pill) => observer.observe(pill));
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [isTagalog]);

  const NAV: { to: string; label: string; end?: boolean }[] = [
    { to: '/e-scholar', label: 'E-SCHOLAR Hub' },
    { to: '/scholar-eguide', label: L('Guide', 'Gabay') },
    { to: '/newsroom', label: L('Announcements', 'Mga Anunsyo') },
    { to: '/contact', label: L('Contact', 'Kontak') },
  ];

  const isCitizen = variant === 'citizen';
  const moreActive = pathname === '/mobile-app' || pathname === '/campus-aid-hub';

  return (
    <header className={`gs site-header${isCitizen ? ' is-citizen-header' : ''}`}>
      <div ref={barRef} className="gs-container header-bar">
        <Link to="/" className="brand" aria-label="GOVSERVE Quezon City home">
          <span className="system-brand">
            <img className="brand-logo" src="/logo-system.webp" alt="" aria-hidden="true" />
            <span>
              <strong className="landing-brand-name">GOVSERVE</strong>
              <small>{L('Education & Scholarship', 'Edukasyon at Iskolarship')}</small>
            </span>
          </span>
        </Link>

        <nav className="nav-pills" aria-label={L('Main', 'Pangunahin')}>
          <ProgramsMenu label={L('Programs', 'Mga Programa')} links={programLinks(L)} />
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-pill">
              {n.label}
            </NavLink>
          ))}
          <button
            ref={moreBtnRef}
            type="button"
            className={`nav-pill programs-menu-trigger${moreActive ? ' active' : ''}`}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-controls={moreOpen ? moreMenuId : undefined}
            onClick={() => (moreOpen ? closeMore() : openMore())}
          >
            {L('More', 'Iba pa')}
            <ChevronDown size={14} aria-hidden="true" className={`programs-menu-caret${moreOpen ? ' is-open' : ''}`} />
          </button>
          {moreOpen &&
            createPortal(
              <div
                ref={morePanelRef}
                id={moreMenuId}
                role="menu"
                aria-label={L('More options', 'Iba pang opsyon')}
                className="programs-menu-panel"
                style={{ top: morePos.top, left: morePos.left, width: morePos.width }}
              >
                <Link
                  to="/mobile-app"
                  role="menuitem"
                  className={`programs-menu-item${pathname === '/mobile-app' ? ' is-current' : ''}`}
                  onClick={() => setMoreOpenOn(null)}
                >
                  <span className="programs-menu-icon">
                    <Smartphone size={18} aria-hidden="true" />
                  </span>
                  <span className="programs-menu-text">
                    <strong>{L('Mobile App', 'Mobile App')}</strong>
                    <small>{L('Student app for Android', 'Student app para sa Android')}</small>
                  </span>
                </Link>
                <Link
                  to="/campus-aid-hub"
                  role="menuitem"
                  className={`programs-menu-item${pathname === '/campus-aid-hub' ? ' is-current' : ''}`}
                  onClick={() => setMoreOpenOn(null)}
                >
                  <span className="programs-menu-icon">
                    <Building2 size={18} aria-hidden="true" />
                  </span>
                  <span className="programs-menu-text">
                    <strong>{L('Campus Aid Hub', 'Campus Aid Hub')}</strong>
                    <small>{L('Requirements & portal overview', 'Mga kailangan at overview ng portal')}</small>
                  </span>
                </Link>
                {HUB_URL && (
                  <a
                    href={HUB_URL}
                    role="menuitem"
                    className="programs-menu-item"
                    onClick={() => setMoreOpenOn(null)}
                  >
                    <span className="programs-menu-icon">
                      <Globe size={18} aria-hidden="true" />
                    </span>
                    <span className="programs-menu-text">
                      <strong>QC eServices</strong>
                      <small>{L('Return to main city hub', 'Bumalik sa pangunahing hub')}</small>
                    </span>
                  </a>
                )}
              </div>,
              document.body,
            )}
        </nav>

        <div className="header-actions">
          <LanguageSwitcher variant="segmented" />
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {user ? (
            <UserMenu dashboardLink />
          ) : (
            <Link className={isCitizen ? 'btn citizen-signin-btn btn-sm' : 'btn btn-primary btn-sm'} to="/login">
              {L('Sign In', 'Mag-sign In')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
