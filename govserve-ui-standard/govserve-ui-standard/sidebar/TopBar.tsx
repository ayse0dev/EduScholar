import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import PresenceToggle from "../accounts/PresenceToggle";
import ThemeToggle from "../ui/ThemeToggle";
import LanguagePreference from "../ui/LanguagePreference";
import NotificationBell from "../notifications/NotificationBell";
import UserMenu from "./UserMenu";

/**
 * Portal topbar: rail toggle, current page title, account controls and sign out.
 * The toggle drives the sidebar collapse on desktop and the off-canvas drawer
 * on a phone — `useSidebarChrome` decides which.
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
  onSignOut: () => void | Promise<void>;
}) {
  return (
    <header className="portal-topbar">
      <button
        type="button"
        className="topbar-menu"
        onClick={onToggle}
        aria-label={collapsed ? "Expand the menu" : "Collapse the menu"}
        aria-expanded={!collapsed || drawerOpen}
        title={collapsed ? "Expand the menu" : "Collapse the menu"}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        <Menu size={18} className="topbar-menu-mobile" aria-hidden="true" />
      </button>
      <strong className="topbar-title">{title}</strong>
      <div className="topbar-actions">
        <PresenceToggle />
        <LanguagePreference />
        <ThemeToggle />
        <NotificationBell />
        <UserMenu />
      </div>
      <button
        type="button"
        className="topbar-signout"
        aria-label="Sign out"
        title="Sign out of your account"
        onClick={() => void onSignOut()}
      >
        <LogOut size={16} />
        <span className="signout-text">Sign out</span>
      </button>
    </header>
  );
}
