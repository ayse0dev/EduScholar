import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

/**
 * Public site header in the GOVSERVE standard (layouts/PublicLayout.tsx): brand on the left, nav pills in the
 * middle (they wrap or scroll for longer Filipino labels), language, theme and Sign in on the right.
 * A signed-in visitor sees "Open portal" instead of "Sign in".
 */
export function PublicHeader() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t, isTagalog } = useLanguage();
  const L = (en: string, tl: string) => (isTagalog ? tl : en);

  const NAV: { to: string; label: string; end?: boolean }[] = [
    { to: '/', label: L('Home', 'Home'), end: true },
    { to: '/education-scholarship', label: L('Education & Scholarship', 'Edukasyon at Iskolarship') },
    { to: '/scholar-prog-available', label: L('Programs', 'Mga programa') },
    { to: '/scholar-eguide', label: L('Scholar e-guide', 'Gabay ng iskolar') },
    { to: '/e-scholar', label: 'E-SCHOLAR Hub' },
    { to: '/contact', label: L('Contact', 'Kontak') },
  ];

  return (
    <header className="site-header">
      <div className="gs-container header-bar">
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
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-pill">
              {n.label}
            </NavLink>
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
