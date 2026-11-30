import { forwardRef } from 'react';
import NavigationItem from './NavigationItem';
import { groupItems, type NavItem } from './types';

/** System seal shown in the rail lockup (the GOVSERVE / EduScholar logo already shipped in /public). */
const SEAL_URL = '/logo-system.webp';

/** The desktop rail (icon-only when collapsed) and the phone off-canvas drawer. GOVSERVE markup. */
const Sidebar = forwardRef<HTMLElement, { title: string; items: NavItem[] }>(function Sidebar({ title, items }, ref) {
  const groups = groupItems(items);
  return (
    <aside ref={ref} aria-label="Portal navigation">
      <div className="side-brand">
        <img src={SEAL_URL} alt="" aria-hidden="true" />
        <span className="side-brand-copy">
          <strong>GOVSERVE</strong>
          <small>{title}</small>
        </span>
      </div>
      <div className="side-top">
        <span className="side-title">Menu</span>
      </div>
      <nav aria-label="Portal">
        {groups.map((g) => (
          <div key={g.name || 'main'}>
            {g.name && (
              <div className="side-group-label" aria-hidden="true">
                <span>{g.name}</span>
              </div>
            )}
            {g.items.map((i) => (
              <NavigationItem key={i.to} item={i} />
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
});

export default Sidebar;
