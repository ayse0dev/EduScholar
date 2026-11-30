import React from 'react';
import { Check, ShieldAlert, ShieldCheck } from 'lucide-react';
import { validateStandardPassword, type PasswordRuleResult } from '../../utils/passwordValidation';

interface PasswordStrengthIndicatorProps {
  password: string;
  userContext?: { name?: string; email?: string };
  showChecklist?: boolean;
}

export const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({
  password,
  userContext,
  showChecklist = true,
}) => {
  if (!password) return null;

  const result: PasswordRuleResult = validateStandardPassword(password, userContext);

  const getMeterColor = () => {
    switch (result.strengthLabel) {
      case 'Too Weak':
      case 'Weak':
        return 'bg-rose-500';
      case 'Fair':
        return 'bg-[var(--warn)]';
      case 'Strong':
        return 'bg-[var(--brand)]';
      case 'Very Strong':
        return 'bg-[var(--ok)]';
      default:
        return 'bg-slate-300';
    }
  };

  const getMeterWidth = () => {
    switch (result.score) {
      case 0:
        return 'w-1/12';
      case 1:
        return 'w-1/4';
      case 2:
        return 'w-2/4';
      case 3:
        return 'w-3/4';
      case 4:
        return 'w-full';
      default:
        return 'w-0';
    }
  };

  const checklist = [
    {
      label: 'Length: 12–16 characters recommended (min 12)',
      satisfied: result.hasMinLength,
    },
    {
      label: 'At least one uppercase letter (A–Z)',
      satisfied: result.hasUppercase,
    },
    {
      label: 'At least one lowercase letter (a–z)',
      satisfied: result.hasLowercase,
    },
    {
      label: 'At least one numeric digit (0–9)',
      satisfied: result.hasNumber,
    },
    {
      label: 'At least one special symbol (!@#$%^&*)',
      satisfied: result.hasSpecialChar,
    },
    {
      label: 'Avoid common phrases, dictionary words & name',
      satisfied: result.isNotCommonPhrase && result.doesNotContainUserInfo,
    },
  ];

  return (
    <div className="p-3.5 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] space-y-2.5 text-xs animate-in fade-in">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="flex items-center gap-1 text-[var(--ink)] ">
            {result.isValid ? (
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)] " />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-[var(--warn)]" />
            )}
            Standard Password Strength:
          </span>
          <span
            className={`font-bold ${
 result.strengthLabel === 'Very Strong'
                ? 'text-[var(--ok)] '
                : result.strengthLabel === 'Strong'
                ? 'text-[var(--brand)] '
                : result.strengthLabel === 'Fair'
                ? 'text-[var(--warn)] '
                : 'text-[var(--danger)] '
            }`}
          >
            {result.strengthLabel}
          </span>
        </div>

        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${getMeterColor()} ${getMeterWidth()} transition-all duration-300 rounded-full`}
          />
        </div>
      </div>

      {showChecklist && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
          {checklist.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-1.5 font-medium transition-colors ${
 item.satisfied
 ? 'text-[var(--ok)] '
                  : 'text-[var(--ink-soft)] '
              }`}
            >
              {item.satisfied ? (
                <div className="h-3.5 w-3.5 rounded-full bg-[var(--ok-soft)] flex items-center justify-center shrink-0 text-[var(--ok)] ">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </div>
              ) : (
                <div className="h-3.5 w-3.5 rounded-full bg-slate-200 flex items-center justify-center shrink-0 text-[var(--ink-soft)]">
                  <span className="h-1 w-1 rounded-full bg-slate-400" />
                </div>
              )}
              <span className={item.satisfied ? 'font-bold' : ''}>{item.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
