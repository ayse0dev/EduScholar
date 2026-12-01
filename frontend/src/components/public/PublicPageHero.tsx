import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function PublicPageHero({
  back,
  current,
  eyebrow,
  title,
  description,
  children,
}: {
  back?: { to: string; label: ReactNode };
  current?: ReactNode;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section data-scroll-skip className="relative overflow-hidden border-b border-[var(--line)] bg-[linear-gradient(135deg,rgba(15,44,89,0.05)_0%,rgba(24,112,213,0.09)_100%),color-mix(in_srgb,var(--surface)_60%,transparent)] backdrop-blur-[10px] backdrop-saturate-[1.15]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--brand)_16%,transparent)_0%,transparent_70%)]"
      />
      <div className="gs-container relative py-10 sm:py-14 motion-safe:animate-[gs-fade_.5s_var(--ease-emphasized)_both]">
        {(back || current) && (
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-[0.82rem] font-semibold">
            {back && (
              <Link to={back.to} className="inline-flex items-center gap-1 text-[var(--brand)] hover:text-[var(--brand-dark)] no-underline">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {back.label}
              </Link>
            )}
            {back && current && <span className="text-[var(--ink-soft)]">/</span>}
            {current && <span className="text-[var(--ink-soft)]">{current}</span>}
          </nav>
        )}
        {eyebrow && (
          <p className="mb-2 text-[0.75rem] font-bold uppercase tracking-[0.12em] text-[var(--brand)]">{eyebrow}</p>
        )}
        <h1 className="m-0 max-w-[24ch] text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[var(--heading)]">
          {title}
        </h1>
        {description && (
          <p className="mt-4 mb-0 max-w-[68ch] text-[1.05rem] leading-relaxed text-[var(--ink-soft)]">{description}</p>
        )}
        {children}
      </div>
    </section>
  );
}

export default PublicPageHero;
