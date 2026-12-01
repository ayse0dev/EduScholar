import { NavLink } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";
import { badgeLabel } from "../../lib/utils/badge";
import { badgeValue, type NavItem } from "./types";

/**
 * One sidebar row: icon, label (with optional subtitle) and live badge.
 * Markup and classes are unchanged from the original portal rail so the
 * existing stylesheet keeps owning the presentation.
 */
export default function NavigationItem({ item }: { item: NavItem }) {
  const Icon = item.icon ?? LayoutDashboard;
  const count = badgeValue(item);
  return (
    <NavLink to={item.to} end={item.end} title={item.label} className="portal-nav-link">
      <Icon size={17} strokeWidth={1.9} />
      <span className="side-label">
        {item.label}
        {item.subtitle && <span className="side-subtitle">{item.subtitle}</span>}
      </span>
      {count != null && count > 0 && <span className="side-badge">{badgeLabel(count)}</span>}
    </NavLink>
  );
}
