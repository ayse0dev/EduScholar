import React from 'react';
import { cn } from '../../utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
}

/**
 * GOVSERVE `.card`: surface, 1px line border, 14px radius, flat (no resting shadow).
 * With `hoverEffect` it behaves like `.card-link`: lifts 3px with the kit's soft navy shadow.
 */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(({ className, hoverEffect = false, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] ' +
          'transition-[border-color,box-shadow,transform] duration-[280ms] ease-[cubic-bezier(.22,1,.36,1)]',
        hoverEffect &&
          'hover:-translate-y-[3px] hover:border-[color-mix(in_srgb,var(--brand)_45%,var(--line))] hover:shadow-[0_18px_40px_-26px_rgba(15,44,89,.45)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex flex-col space-y-1 p-5 pb-3', className)} {...props} />
));
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn('text-[1.05rem] font-semibold leading-tight tracking-[-0.02em] text-[var(--heading)]', className)} {...props} />
));
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('text-[0.8rem] leading-normal text-[var(--ink-soft)]', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-5 pt-2', className)} {...props} />
));
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('mt-4 flex items-center p-5 pt-0', className)} {...props} />
));
CardFooter.displayName = 'CardFooter';
