import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSidebarChrome } from '../../hooks/useSidebarChrome';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import MobileNavigation from './MobileNavigation';
import MobileMoreSheet from './MobileMoreSheet';
import { AIChatWidget } from '../layout/AIChatWidget';
import type { NavItem } from './types';

/**
 * Shared portal shell behind every signed-in page (GOVSERVE UI standard, layouts/PortalShell.tsx):
 *
 *   rail (255px, 68px collapsed) | top bar (60px): toggle · page title · language · theme · bell · account · sign out
 *                                | <main id="main"> page content (fades in on every route change)
 *   phone: the rail becomes a drawer, the first four destinations form a bottom bar, the rest live in "More".
 *
 * The shell owns the chrome only; which destinations appear is decided by the caller (AppLayout, per role).
 */
export default function PortalShell({ title, items }: { title: string; items: NavItem[] }) {
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const { moreOpen, setMoreOpen, collapsed, drawerOpen, setDrawerOpen, portalRef, asideRef, toggleSidebar } = useSidebarChrome();

  const primary = items.slice(0, 4);
  const secondary = items.slice(4);

  // The longest matching route wins, so /admin/work-study beats /admin.
  const active = [...items]
    .sort((a, b) => b.to.length - a.to.length)
    .find((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + '/')));
  const pageTitle = active?.label ?? 'EduScholar';

  return (
    <div className="gs-shell">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <div ref={portalRef} className={`portal${collapsed ? ' collapsed' : ''}${drawerOpen ? ' drawer-open' : ''}`}>
        {drawerOpen && (
          <button type="button" className="portal-drawer-backdrop" aria-label="Close the menu" onClick={() => setDrawerOpen(false)} />
        )}
        <Sidebar ref={asideRef} title={title} items={items} />
        <div className="portal-body">
          <TopBar title={pageTitle} collapsed={collapsed} drawerOpen={drawerOpen} onToggle={toggleSidebar} onSignOut={logout} />
          <main id="main">
            <div className="fade-in" key={pathname}>
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      <MobileNavigation
        primary={primary}
        moreOpen={moreOpen}
        onToggleMore={() => setMoreOpen((o) => !o)}
        onCloseMore={() => setMoreOpen(false)}
      />
      {moreOpen && <MobileMoreSheet items={secondary} onClose={() => setMoreOpen(false)} onSignOut={logout} />}

      <AIChatWidget />
    </div>
  );
}
