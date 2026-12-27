// Floating pill that lets you preview each role's dashboard.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_ROLES } from './role';

export function DemoRoleSwitcher() {
  const { role, setRole } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = DEMO_ROLES.find((r) => r.role === role) ?? DEMO_ROLES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref} className="demo-role">
      {open && (
        <div role="menu" aria-label="Preview as" className="demo-role-menu">
          <span className="demo-role-head">Preview the dashboard as</span>
          {DEMO_ROLES.map((r) => (
            <button
              key={r.role}
              type="button"
              role="menuitemradio"
              aria-checked={r.role === role}
              onClick={() => {
                setRole(r.role);
                setOpen(false);
                navigate(r.home);
              }}
            >
              <span>{r.label}</span>
              {r.role === role && <Check size={15} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="demo-role-pill" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Eye size={15} aria-hidden="true" />
        <span>
          Demo role: <b>{current.label}</b>
        </span>
      </button>
    </div>
  );
}
