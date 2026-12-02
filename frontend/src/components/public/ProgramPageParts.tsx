import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Inbox, RefreshCw, type LucideIcon } from 'lucide-react';

export interface CategoryOption {
  id: string;
  label: string;
  detail: string;
  icon: LucideIcon;
}

export function CategoryNav({
  label,
  controls,
  options,
  value,
  onChange,
}: {
  label: string;
  controls: string;
  options: CategoryOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <nav
      aria-label={label}
      className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 snap-x lg:sticky lg:top-24"
    >
      {options.map(({ id, label: name, detail, icon: Icon }) => {
        const selected = id === value;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            aria-controls={controls}
            onClick={() => onChange(id)}
            className={`snap-start shrink-0 lg:shrink w-[220px] lg:w-full flex items-center gap-3 p-3 rounded-[var(--gs-radius)] border text-left transition-all cursor-pointer ${
              selected
                ? 'text-[color:var(--on-brand)] bg-[var(--brand)] border-[var(--brand)] shadow-[var(--shadow)]'
                : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[color-mix(in_srgb,var(--brand)_40%,var(--line))] hover:bg-[var(--brand-soft)]'
            }`}
          >
            <span
              className={`h-10 w-10 rounded-[var(--gs-radius-sm)] flex items-center justify-center shrink-0 ${
                selected ? 'bg-white/20' : 'bg-[var(--brand-soft)] text-[var(--brand)]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-sm leading-snug">{name}</span>
              <span className={`block text-xs mt-0.5 ${selected ? 'opacity-85' : 'text-[var(--ink-soft)]'}`}>{detail}</span>
            </span>
            <ChevronRight className={`h-4 w-4 shrink-0 hidden lg:block ${selected ? '' : 'text-[var(--ink-soft)]'}`} aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  );
}

export function ListState({
  state,
  emptyTitle,
  emptyBody,
  onRetry,
}: {
  state: 'loading' | 'error' | 'empty';
  emptyTitle: string;
  emptyBody: string;
  onRetry: () => void;
}) {
  if (state === 'loading') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="status" aria-label="Loading">
        {[0, 1].map((i) => (
          <div key={i} className="h-64 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] animate-pulse" />
        ))}
      </div>
    );
  }
  const isError = state === 'error';
  return (
    <div className="px-5 py-12 text-center rounded-[var(--gs-radius)] border border-dashed border-[var(--line)] bg-[var(--surface)]">
      <span className="mx-auto h-12 w-12 rounded-full bg-[var(--surface-2)] text-[var(--ink-soft)] flex items-center justify-center">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="m-0 mt-3 font-bold text-[var(--heading)]">{isError ? 'Could not load the list' : emptyTitle}</p>
      <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
        {isError ? 'Check your connection and try again.' : emptyBody}
      </p>
      {isError && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] text-sm font-bold text-[var(--brand-dark)] hover:bg-[var(--brand-soft)] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}

export interface Step {
  icon: LucideIcon;
  title: string;
  body: string;
}

export function StepsSection({ title, subtitle, steps }: { title: string; subtitle: string; steps: Step[] }) {
  return (
    <section className="space-y-5" aria-labelledby="program-steps-title">
      <div>
        <h2 id="program-steps-title" className="font-heading font-bold text-xl sm:text-2xl text-[var(--heading)]">
          {title}
        </h2>
        <p className="text-sm text-[var(--ink-soft)] mt-1">{subtitle}</p>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 m-0 p-0 list-none">
        {steps.map(({ icon: Icon, title: stepTitle, body }, i) => (
          <li key={stepTitle} className="p-5 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[var(--brand)]">0{i + 1}</span>
              <span className="h-9 w-9 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>
            <h3 className="mt-3 font-heading font-bold text-base text-[var(--heading)]">{stepTitle}</h3>
            <p className="mt-1 text-sm text-[var(--ink-soft)] leading-relaxed">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function GoodToKnow({ items }: { items: ReactNode[] }) {
  return (
    <section className="p-5 sm:p-6 rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--brand)_25%,var(--line))] bg-[var(--brand-soft)]">
      <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">Good to know</h2>
      <ul className="mt-3 space-y-2 text-sm text-[var(--ink)] leading-relaxed list-disc pl-5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function SeeAlso({ links }: { links: { to: string; title: string; body: string }[] }) {
  return (
    <section className="rounded-[var(--gs-radius)] p-6 sm:p-8 bg-[linear-gradient(120deg,var(--navy),var(--brand-dark))] text-white shadow-[var(--shadow)]">
      <h2 className="m-0 font-heading font-bold text-xl sm:text-2xl text-white">Other ways the city can help</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {links.map(({ to, title, body }) => (
          <Link
            key={to}
            to={to}
            className="block no-underline p-4 rounded-[var(--gs-radius-sm)] bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
          >
            <span className="flex items-center justify-between gap-2 font-bold text-white">
              {title} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="block mt-1 text-sm text-blue-100/90">{body}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
