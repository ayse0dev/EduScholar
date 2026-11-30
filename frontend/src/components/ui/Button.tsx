import React from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * GOVSERVE `.btn`: pill shape, semibold label, quiet brightness hover (no lift), focus ring from --focus-ring,
 * a 2px nudge on the trailing icon. Primary follows --primary so the accent-colour setting still works
 * (its default is the kit's civic blue). Classes passed by a page still win.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, children, variant = 'primary', size = 'md', isLoading = false, disabled, leftIcon, rightIcon, type = 'button', ...props },
    ref
  ) => {
    const base =
      'relative inline-flex items-center justify-center whitespace-nowrap rounded-full border font-semibold leading-tight select-none cursor-pointer ' +
      'transition-[background-color,color,border-color,box-shadow,transform,filter] duration-150 ease-[cubic-bezier(.4,0,.2,1)] ' +
      'hover:brightness-[.97] active:scale-[0.985] focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)] ' +
      'disabled:opacity-50 disabled:pointer-events-none disabled:shadow-none ' +
      '[&>svg]:shrink-0 [&>svg]:transition-transform [&>svg]:duration-200 hover:[&>svg:last-child]:translate-x-0.5';

    const variants = {
      primary:
        'border-transparent bg-primary text-primary-foreground shadow-[0_6px_18px_-6px_color-mix(in_srgb,var(--primary)_55%,transparent)] ' +
        'hover:bg-[color-mix(in_srgb,var(--primary)_88%,#000)] hover:shadow-[0_12px_26px_-10px_color-mix(in_srgb,var(--primary)_60%,transparent)]',
      secondary: 'border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] hover:bg-[var(--surface-3)]',
      outline: 'border-[var(--line)] bg-[var(--surface)] text-[var(--brand-dark)] hover:border-[var(--accent)] hover:bg-[var(--brand-soft)]',
      ghost: 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] hover:border-[var(--ink-soft)]',
      destructive:
        'border-[color-mix(in_srgb,var(--danger)_28%,transparent)] bg-[var(--danger-soft)] text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white',
      link: 'h-auto border-transparent bg-transparent p-0 text-[var(--brand)] underline-offset-4 hover:underline hover:brightness-100 active:scale-100',
    };

    const sizes = {
      sm: 'h-9 px-3.5 text-[0.82rem] gap-1.5',
      md: 'h-11 px-5 text-[0.93rem] gap-2',
      lg: 'h-12 px-7 text-base gap-2.5',
      icon: 'h-10 w-10 p-0 text-sm',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(base, variants[variant], variant !== 'link' && sizes[size], className)}
        {...props}
      >
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
