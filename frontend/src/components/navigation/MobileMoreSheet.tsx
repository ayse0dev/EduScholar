import { NavLink } from 'react-router-dom';
import { LayoutDashboard, LogOut } from 'lucide-react';
import type { NavItem } from './types';

/** Phone "More" sheet: every destination after the first four, plus sign out. */
export default function MobileMoreSheet({
  items,
  onClose,
  onSignOut,
}: {
  items: NavItem[];
  onClose: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="bottom-sheet-backdrop" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-modal="true" aria-label="More destinations" onClick={(e) => e.stopPropagation()}>
        <span className="bottom-sheet-title">More</span>
        {items.map((i) => {
          const Icon = i.icon ?? LayoutDashboard;
          return (
            <NavLink key={i.to} to={i.to} end={i.end} onClick={onClose}>
              <Icon size={18} strokeWidth={1.9} />
              <span>{i.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          className="bottom-sheet-signout"
          onClick={() => {
            onClose();
            onSignOut();
          }}
        >
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
