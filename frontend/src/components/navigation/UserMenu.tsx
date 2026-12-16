import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, FileText, Home, LayoutDashboard, Lock, LogOut, Palette, Settings, UserRound } from 'lucide-react';
import { HUB_URL } from '../../config/site';
import { useAuth } from '../../context/AuthContext';

function initials(name?: string): string {
  if (!name) return 'U';
  const words = name.trim().split(/\s+/).filter((w) => !w.endsWith('.'));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (name[0] || 'U').toUpperCase();
}

type MaybeCodes = { application_code?: string; reference_id?: string; applicationId?: string; application_id?: string };

function subtitleFor(user: ReturnType<typeof useAuth>['user']): string {
  if (!user) return '';
  if (user.role === 'student') {
    const u = user as typeof user & MaybeCodes;
    return u.application_code || u.reference_id || u.applicationId || u.application_id || (user.id ? `APP-2026-${String(user.id).padStart(4, '0')}` : '');
  }
  return user.role ? user.role.replace('_', ' ') : '';
}

export default function UserMenu({ dashboardLink = false }: { dashboardLink?: boolean }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const name = user?.name || user?.email?.split('@')[0] || 'Account';
  const sub = subtitleFor(user);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    setSettingsOpen(false);
  };

  return (
    <div className="topbar-anchor" ref={rootRef}>
      <button type="button" className="topbar-user" aria-label={`Account menu for ${name}`} title={name} aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        <span className="topbar-user-id">
          <b>{name}</b>
          <small>{sub || user?.email}</small>
        </span>
        <span className="avatar avatar-brand">{user?.avatar ? <img src={user.avatar} alt="" aria-hidden="true" /> : initials(name)}</span>
      </button>

      {open && (
        <div className="gs-pop" role="menu" style={{ width: 'min(280px, calc(100vw - 1.5rem))' }}>
          <div className="gs-pop-head" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '.1rem' }}>
            <strong>{name}</strong>
            {user?.email && <span className="text-caption">{user.email}</span>}
          </div>
          {dashboardLink && (
            <Link role="menuitem" className="gs-pop-link" to="/dashboard" onClick={close}>
              <LayoutDashboard size={16} /> Go to my dashboard
            </Link>
          )}
          <Link role="menuitem" className="gs-pop-link" to="/profile-management" onClick={close}>
            <UserRound size={16} /> My profile & account
          </Link>
          <button
            type="button"
            role="menuitem"
            className="gs-pop-link"
            aria-expanded={settingsOpen}
            aria-controls="user-menu-settings"
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <Settings size={16} /> Settings
            <ChevronDown size={16} className={`gs-pop-caret${settingsOpen ? ' is-open' : ''}`} aria-hidden="true" />
          </button>
          {settingsOpen && (
            <div id="user-menu-settings" role="group" aria-label="Settings" className="gs-pop-sub">
              <Link role="menuitem" className="gs-pop-link" to="/settings?tab=appearance" onClick={close}>
                <Palette size={16} /> Customize UI & colors
              </Link>
              <Link role="menuitem" className="gs-pop-link" to="/settings?tab=security" onClick={close}>
                <Lock size={16} /> Security & password
              </Link>
              <Link role="menuitem" className="gs-pop-link" to="/settings?tab=notifications" onClick={close}>
                <Bell size={16} /> Notifications
              </Link>
            </div>
          )}
          <div className="gs-pop-divider" />
          <a role="menuitem" className="gs-pop-link" href="/citizens_charter.pdf" target="_blank" rel="noopener noreferrer" onClick={close}>
            <FileText size={16} /> Citizen's Charter
          </a>
          {HUB_URL ? (
            <a role="menuitem" className="gs-pop-link" href={HUB_URL} onClick={close}>
              <Home size={16} /> GOVSERVE home
            </a>
          ) : (
            <Link role="menuitem" className="gs-pop-link" to="/" onClick={close}>
              <Home size={16} /> Scholarship home
            </Link>
          )}
          <div className="gs-pop-divider" />
          <button
            type="button"
            role="menuitem"
            className="gs-pop-link is-danger"
            onClick={() => {
              close();
              logout();
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
