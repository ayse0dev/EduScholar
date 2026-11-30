import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';
}

/**
 * GOVSERVE dialog: navy-tinted backdrop, surface panel with an 18px radius and the kit's large shadow,
 * a plain header (navy title, muted description) and a pop-in entrance on the motion ladder.
 */
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, description, children, footer, maxWidth, size = 'md' }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
    '2xl': 'max-w-3xl',
    '3xl': 'max-w-4xl',
    '4xl': 'max-w-5xl',
    '5xl': 'max-w-6xl',
    '6xl': 'max-w-7xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="fixed inset-0 bg-[color-mix(in_srgb,var(--navy)_50%,transparent)] backdrop-blur-[3px] animate-[gs-fade_180ms_cubic-bezier(.4,0,.2,1)_both]"
        onClick={onClose}
      />

      <div
        className={cn(
          'relative z-10 w-full overflow-hidden rounded-[var(--gs-radius-lg)] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-lg)] ' +
            'animate-[gs-pop-in_280ms_cubic-bezier(.22,1,.36,1)_both]',
          widthClasses[maxWidth || size || 'md']
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line-soft)] px-6 pb-3.5 pt-5">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold leading-tight tracking-[-0.02em] text-[var(--heading)]">{title}</h3>
            {description && <p className="mt-1 text-[0.82rem] leading-normal text-[var(--ink-soft)]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--line)] text-[var(--ink-soft)] transition-colors duration-150 hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-6">{children}</div>

        {footer && (
          <div className="flex justify-end gap-3 border-t border-[var(--line-soft)] bg-[var(--surface-2)] px-6 py-3.5">{footer}</div>
        )}
      </div>
    </div>
  );
};
