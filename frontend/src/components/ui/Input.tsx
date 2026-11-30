import React from 'react';
import { cn } from '../../utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * GOVSERVE form control: label 14px semibold with a 4px gap, control at least --control-height (48px),
 * 12px padding, 16px text (no zoom on phones), 10px radius, accent border + --focus-ring on focus,
 * hint/error 4px below. Errors use the semantic --danger token.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', label, error, helperText, leftIcon, rightIcon, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    const hintId = inputId && (error || helperText) ? `${inputId}-hint` : undefined;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="mb-1 block text-sm font-semibold leading-normal text-[var(--ink)]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3.5 flex items-center justify-center text-[var(--ink-soft)]">{leftIcon}</div>
          )}
          <input
            id={inputId}
            type={type}
            ref={ref}
            aria-invalid={error ? true : undefined}
            aria-describedby={hintId}
            className={cn(
              'w-full min-h-[var(--control-height)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-base leading-normal text-[var(--ink)] ' +
                'placeholder:text-[var(--ink-soft)] placeholder:opacity-80 ' +
                'transition-[border-color,box-shadow] duration-[120ms] ease-[cubic-bezier(.4,0,.2,1)] ' +
                'focus:outline-none focus:border-[var(--accent)] focus:shadow-[var(--focus-ring)] ' +
                'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-[var(--surface-2)]',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error && 'border-[var(--danger)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--danger)_15%,transparent)] focus:border-[var(--danger)]',
              className
            )}
            {...props}
          />
          {rightIcon && <div className="absolute right-3 flex items-center justify-center text-[var(--ink-soft)]">{rightIcon}</div>}
        </div>
        {error && (
          <p id={hintId} className="mt-1 text-xs leading-normal text-[var(--danger)]">
            {error}
          </p>
        )}
        {!error && helperText && (
          <p id={hintId} className="mt-1 text-xs leading-normal text-[var(--ink-soft)]">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
