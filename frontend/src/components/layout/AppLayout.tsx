import { useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import PortalShell from '../navigation/PortalShell';
import { navItemsFor, portalTitleFor } from '../navigation/navItems';

/**
 * Signed-in layout for every role: the GOVSERVE portal shell with the role's own destinations.
 * (Replaces the previous AppSidebar + AppHeader layout; routes in App.tsx are unchanged.)
 */
export function AppLayout() {
  const { user } = useAuth();
  const { isTagalog } = useLanguage();
  const role = user?.role;
  const items = useMemo(() => navItemsFor(role, isTagalog), [role, isTagalog]);
  return <PortalShell title={portalTitleFor(role)} items={items} />;
}
