import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/eprovider/auth-context";
import { useSessionExpiry } from "../hooks/useSessionExpiry";
import { useSidebarChrome } from "../hooks/useSidebarChrome";
import Sidebar from "../components/navigation/Sidebar";
import TopBar from "../components/navigation/TopBar";
import MobileNavigation from "../components/navigation/MobileNavigation";
import MobileMoreSheet from "../components/navigation/MobileMoreSheet";
import SessionBanner from "../components/navigation/SessionBanner";
import OfflineNotice from "../components/ui/OfflineNotice";
import { PinOffer } from "../components/identity/PinSettings";
import AiAssistant from "../components/assistant/AiAssistant";
import type { NavItem } from "../components/navigation/types";

/**
 * Shared portal shell behind every signed-in layout (citizen, staff, admin).
 *
 * The shell owns the chrome only — rail, topbar, session banner, mobile bottom
 * navigation, More sheet and the assistant dock. Which destinations appear is
 * the layout's decision: see layouts/CitizenLayout, StaffLayout, AdminLayout.
 *
 * Rendering, classes and responsive behaviour are the same as the original
 * PortalLayout; it is now composed from components/navigation/* instead of
 * holding every piece itself.
 */
export default function PortalShell({ title, items }: { title: string; items: NavItem[] }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { session } = useSessionExpiry();
  const { moreOpen, setMoreOpen, collapsed, drawerOpen, setDrawerOpen, portalRef, asideRef, toggleSidebar } =
    useSidebarChrome();
  const primary = items.slice(0, 4);
  const secondary = items.slice(4);

  const active = [...items]
    .sort((a, b) => b.to.length - a.to.length)
    .find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
  const pageTitle = active?.label ?? title;

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <>
      <div
        ref={portalRef}
        className={`portal${collapsed ? " collapsed" : ""}${drawerOpen ? " drawer-open" : ""}`}
      >
        {drawerOpen && (
          <div
            className="portal-drawer-backdrop"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
        )}
        <Sidebar ref={asideRef} title={title} items={items} />
        <div className="portal-body">
          <TopBar
            title={pageTitle}
            collapsed={collapsed}
            drawerOpen={drawerOpen}
            onToggle={toggleSidebar}
            onSignOut={handleSignOut}
          />
          <SessionBanner
            mode={session.mode}
            remainingMs={session.remainingMs}
            onStay={session.staySignedIn}
          />
          <main id="main">
            <div className="fade-in">
              <OfflineNotice />
              <PinOffer />
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      {/* The PIN is asked for once on the login screen; the portal never
          locks a live session again. */}

      {/* Phase 7 — on a phone the rail becomes a fixed bottom bar with the four
          most-used destinations; everything else lives in a slide-up sheet. */}
      <MobileNavigation
        primary={primary}
        moreOpen={moreOpen}
        onToggleMore={() => setMoreOpen((o) => !o)}
        onCloseMore={() => setMoreOpen(false)}
      />

      {moreOpen && (
        <MobileMoreSheet
          items={secondary}
          onClose={() => setMoreOpen(false)}
          onSignOut={handleSignOut}
        />
      )}
      <AiAssistant />
    </>
  );
}
