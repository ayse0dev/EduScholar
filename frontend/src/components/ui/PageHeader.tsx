import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function PageHeader({
  eyebrow,
  title,
  description,
  badge,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-5 mb-6 border-b border-[var(--line)]', className)}>
      <div className="min-w-0 max-w-[70ch]">
        {eyebrow && (
          <p className="mb-1.5 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-[var(--brand)]">{eyebrow}</p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
            {title}
          </h1>
          {badge}
        </div>
        {description && <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export default PageHeader;
