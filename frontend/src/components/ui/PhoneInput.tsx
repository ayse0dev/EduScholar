import React from 'react';
import { formatPHMobile, extractPHMobileDigits } from '../../utils/phoneFormatter';

export interface PhoneInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  label?: string;
  required?: boolean;
  helperText?: string;
}

export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value = '', onChange, error, label, required, helperText, className = '', id, disabled, ...props }, ref) => {
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      const formatted = formatPHMobile(raw);
      if (onChange) {
        onChange(formatted);
      }
    };

    const digitsCount = extractPHMobileDigits(value).length;

    return (
      <div className="w-full space-y-1">
        {label && (
          <label htmlFor={id} className="block text-xs font-bold text-[var(--ink)] ">
            {label} {required && <span className="text-[var(--danger)]">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          <div className="absolute left-3 flex items-center gap-1.5 pointer-events-none text-xs font-bold text-[var(--ink-soft)] select-none">
            <span role="img" aria-label="Philippines Flag" className="text-sm">
              🇵🇭
            </span>
          </div>

          <input
            ref={ref}
            id={id}
            type="tel"
            disabled={disabled}
            value={value}
            onChange={handleInputChange}
            placeholder="+63 917 123 4567"
            maxLength={17}
            className={`w-full pl-10 pr-14 py-2.5 rounded-[var(--gs-radius-sm)] text-xs font-medium outline-none transition-all border ${
 error
 ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 bg-[var(--danger-soft)]'
                : 'border-[var(--line)]  bg-[var(--surface)]  text-[var(--ink)]  focus:ring-2 focus:ring-blue-500 focus:border-[var(--brand)]'
            } ${disabled ? 'opacity-60 cursor-not-allowed bg-[var(--surface-3)] ' : ''} ${className}`}
            {...props}
          />

          <div className="absolute right-3 text-[0.72rem] font-semibold text-[var(--ink-soft)] pointer-events-none select-none">
            {digitsCount}/10
          </div>
        </div>

        {error ? (
          <p className="text-[var(--danger)] text-[11px] font-semibold mt-0.5">{error}</p>
        ) : helperText ? (
          <p className="text-[var(--ink-soft)] text-[0.72rem] mt-0.5">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

PhoneInput.displayName = 'PhoneInput';
