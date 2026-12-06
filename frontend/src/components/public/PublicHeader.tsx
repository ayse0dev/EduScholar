import { Fragment, useLayoutEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { HUB_URL } from '../../config/site';
import { ProgramsMenu } from './ProgramsMenu';
import { programLinks } from './programLinks';

export function PublicHeader() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, isTagalog } = useLanguage();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);
  const barRef = useRef<HTMLDivElement>(null);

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
    { to: '/', label: 'Home', end: true },
    { to: '/scholar-eguide', label: L('Scholar e-guide', 'Gabay ng iskolar') },
    { to: '/announcements', label: L('Announcements', 'Mga anunsyo') },
    { to: '/e-scholar', label: 'E-SCHOLAR Hub' },
    { to: '/contact', label: L('Contact', 'Kontak') },
  ];

  return (
    <header className="gs site-header">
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
          {HUB_URL && (
            <a href={HUB_URL} className="nav-pill">
              {L('QC eServices', 'QC eServices')}
            </a>
          )}
          {NAV.map((n, i) => (
            <Fragment key={n.to}>
              <NavLink to={n.to} end={n.end} className="nav-pill">
                {n.label}
              </NavLink>
              {i === 0 && <ProgramsMenu label={L('Programs', 'Mga programa')} links={programLinks(L)} />}
            </Fragment>
          ))}
        </nav>
        <div className="header-actions">
          <LanguageSwitcher />
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {user ? (
            <Link className="btn btn-primary btn-sm" to="/dashboard">
              {L('Open portal', 'Buksan ang portal')} <ArrowRight size={15} />
            </Link>
          ) : (
            <Link className="btn btn-primary btn-sm" to="/login">
              {t('nav.signin')}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
