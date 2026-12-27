import { Link, useLocation } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_ROLES } from '../demo/role';

export function DemoPlaceholderPage() {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const home = DEMO_ROLES.find((r) => r.role === role)?.home ?? '/dashboard';
  return (
    <div className="mx-auto max-w-xl py-16 text-center animate-fade-in-up">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)]">
        <Construction className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="m-0 mt-4 font-heading text-2xl font-bold text-[var(--heading)]">This screen is not in the demo</h1>
      <p className="m-0 mt-2 text-sm text-[var(--ink-soft)]">
        <code>{pathname}</code> is part of the full EduScholar portal. This template only includes the dashboard.
      </p>
      <Link to={home} className="mt-5 inline-flex h-10 items-center rounded-full bg-[var(--brand)] px-5 text-sm font-bold text-[color:var(--on-brand)]">
        Back to the dashboard
      </Link>
    </div>
  );
}
