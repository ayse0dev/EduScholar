import { NavLink } from "react-router-dom";
import { LayoutDashboard, Menu } from "lucide-react";
import { badgeLabel } from "../../lib/utils/badge";
import { badgeValue, type NavItem } from "./types";

/**
 * Mobile bottom bar — the first four destinations plus the "More" trigger.
 * Unchanged behaviour: tapping a destination always closes the More sheet.
 */
export default function MobileNavigation({
  primary,
  moreOpen,
  onToggleMore,
  onCloseMore,
}: {
  primary: NavItem[];
  moreOpen: boolean;
  onToggleMore: () => void;
  onCloseMore: () => void;
}) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {primary.map((i) => {
        const Icon = i.icon ?? LayoutDashboard;
        const count = badgeValue(i);
        return (
          <NavLink key={i.to} to={i.to} end={i.end} onClick={onCloseMore}>
            <span className="bottom-nav-icon">
              <Icon size={20} strokeWidth={1.9} />
              {count != null && count > 0 && <span className="bottom-nav-badge">{badgeLabel(count)}</span>}
            </span>
            <span>{i.label}</span>
          </NavLink>
        );
      })}
      <button
        type="button"
        className={moreOpen ? "active" : ""}
        aria-expanded={moreOpen}
        onClick={onToggleMore}
      >
        <span className="bottom-nav-icon"><Menu size={20} /></span>
        <span>More</span>
      </button>
    </nav>
  );
}
