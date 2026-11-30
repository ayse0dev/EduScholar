import React from 'react';
import { cn } from '../../utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'destructive' | 'outline';
  size?: 'sm' | 'md';
}

/**
 * GOVSERVE `.badge`: a soft pill. State colours come only from the kit's semantic tokens
 * (--ok, --warn, --danger, --brand), so they follow light and dark automatically.
 */
export const Badge: React.FC<BadgeProps> = ({ className, variant = 'primary', size = 'md', children, ...props }) => {
  const variants = {
    primary: 'bg-[var(--brand-soft)] text-[var(--brand-dark)]',
    info: 'bg-[var(--brand-soft)] text-[var(--brand-dark)]',
    secondary: 'bg-[var(--surface-2)] text-[var(--ink-soft)]',
    success: 'bg-[var(--ok-soft)] text-[var(--ok)]',
    warning: 'bg-[var(--warn-soft)] text-[var(--warn)]',
    destructive: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    outline: 'bg-transparent border-[var(--line)] text-[var(--ink-soft)]',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[0.7rem]',
    md: 'px-[0.65rem] py-[0.15rem] text-[0.74rem]',
  };

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-transparent font-semibold leading-normal whitespace-nowrap transition-colors',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
