import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSidebarChrome } from '../../hooks/useSidebarChrome';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import MobileNavigation from './MobileNavigation';
import MobileMoreSheet from './MobileMoreSheet';
import { AIChatWidget } from '../layout/AIChatWidget';
import { ScrollMotion } from '../public/ScrollMotion';
import type { NavItem } from './types';

const EXTRA_TITLES: [RegExp, string][] = [
  [/^\/admin\/(review-queue|application-review|review|queue|applications|review-applications)$/, 'Application review queue'],
  [/^\/admin\/endorsements$/, 'Review endorsements'],
  [/^\/admin\/(students|master-students)$/, 'Master student database'],
  [/^\/admin\/student-profiles$/, 'Student profiles'],
  [/^\/admin\/reports$/, 'Reports'],
  [/^\/admin\/(super|roles|config)$/, 'Administration'],
  [/^\/admin\/funds$/, 'Fund pools'],
  [/^\/scholarships\/[^/]+/, 'Scholarship programs'],
  [/^\/support$/, 'Help desk & support'],
];

function titleFromPath(pathname: string): string {
  const last = pathname.split('/').filter(Boolean).pop();
  if (!last || /^\d+$/.test(last)) return 'EduScholar';
  const words = last.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default function PortalShell({ title, items }: { title: string; items: NavItem[] }) {
  const { logout, user } = useAuth();
  const { pathname } = useLocation();
  const { moreOpen, setMoreOpen, collapsed, drawerOpen, setDrawerOpen, portalRef, asideRef, toggleSidebar } = useSidebarChrome();

  const primary = items.slice(0, 4);
  const secondary = items.slice(4);

  const active = [...items]
    .sort((a, b) => b.to.length - a.to.length)
    .find((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + '/')));
  const pageTitle = active?.label ?? EXTRA_TITLES.find(([re]) => re.test(pathname))?.[1] ?? titleFromPath(pathname);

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
          <TopBar title={pageTitle} collapsed={collapsed} drawerOpen={drawerOpen} onToggle={toggleSidebar} />
          <main id="main" data-scroll-root>
            <ScrollMotion />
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

      {user?.role === 'student' && <AIChatWidget />}
    </div>
  );
}
