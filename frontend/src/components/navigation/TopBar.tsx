import { LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import NotificationBell from './NotificationBell';
import UserMenu from './UserMenu';

/**
 * Portal top bar (GOVSERVE TopBar): rail toggle, current page title, account controls and sign out.
 * The toggle collapses the rail on desktop and opens the drawer on a phone (useSidebarChrome decides).
 */
export default function TopBar({
  title,
  collapsed,
  drawerOpen,
  onToggle,
  onSignOut,
}: {
  title: string;
  collapsed: boolean;
  drawerOpen: boolean;
  onToggle: () => void;
  onSignOut: () => void;
}) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="portal-topbar">
      <button
        type="button"
        className="topbar-menu"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand the menu' : 'Collapse the menu'}
        aria-expanded={!collapsed || drawerOpen}
        title={collapsed ? 'Expand the menu' : 'Collapse the menu'}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        <Menu size={18} className="topbar-menu-mobile" aria-hidden="true" />
      </button>
      <strong className="topbar-title">{title}</strong>
      <div className="topbar-actions">
        <span className="topbar-hide-sm">
          <LanguageSwitcher />
        </span>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <NotificationBell />
        <UserMenu />
      </div>
      <button type="button" className="topbar-signout" aria-label="Sign out" title="Sign out of your account" onClick={onSignOut}>
        <LogOut size={16} />
        <span className="signout-text">Sign out</span>
      </button>
    </header>
  );
}
