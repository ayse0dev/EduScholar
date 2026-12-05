import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw, ScanText, XCircle } from 'lucide-react';
import type { CheckStatus } from '../../utils/documentCheck';
import type { SlotCheck } from '../../hooks/useDocumentVerification';

interface DocumentVerifyStatusProps {
  check?: SlotCheck;
  onReplace: () => void;
  onOverride: () => void;
  onRetry: () => void;
}

const ICON: Record<CheckStatus, { icon: React.ElementType; tone: string; sr: string }> = {
  pass: { icon: CheckCircle2, tone: 'text-[var(--ok)]', sr: 'OK' },
  warn: { icon: AlertTriangle, tone: 'text-[var(--warn)]', sr: 'Check' },
  fail: { icon: XCircle, tone: 'text-[var(--danger)]', sr: 'Problem' },
  info: { icon: Info, tone: 'text-[var(--ink-soft)]', sr: 'Note' },
};

const box = 'rounded-[var(--gs-radius-sm)] border p-3 text-[11px] leading-relaxed space-y-2';
const action = 'text-[11px] font-bold underline underline-offset-2 cursor-pointer';

export const DocumentVerifyStatus: React.FC<DocumentVerifyStatusProps> = ({ check, onReplace, onOverride, onRetry }) => {
  if (!check) return null;

  if (check.state === 'checking') {
    return (
      <div className={`${box} border-[var(--line)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center gap-2`} role="status">
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
        <span className="font-semibold">Reading your document to check it is the right one…</span>
      </div>
    );
  }

  if (check.state === 'unavailable') {
    return (
      <div className={`${box} border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-soft)]`}>
        <p className="flex items-start gap-1.5">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" /> {check.message}
        </p>
        {check.reason === 'busy' && (
          <button type="button" onClick={onRetry} className={`${action} text-[var(--brand)] flex items-center gap-1`}>
            <RefreshCw className="h-3 w-3" /> Check again
          </button>
        )}
      </div>
    );
  }

  const { result, overridden } = check;

  if (result.outcome === 'wrong_document' || result.outcome === 'unreadable') {
    const wrong = result.outcome === 'wrong_document';
    if (overridden) {
      return (
        <div className={`${box} border-[color-mix(in_srgb,var(--warn)_35%,transparent)] bg-[var(--warn-soft)] text-[var(--ink)]`}>
          <p className="flex items-start gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--warn)]" />
            You kept this file. It is marked for staff to check by hand, which may slow down your application.
          </p>
          <button type="button" onClick={onReplace} className={`${action} text-[var(--brand)]`}>Replace file</button>
        </div>
      );
    }
    return (
      <div className={`${box} border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[var(--danger-soft)] text-[var(--ink)]`} role="alert">
        <p className="flex items-start gap-1.5 font-bold text-[var(--danger)]">
          <XCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          {wrong ? 'This does not look like the required document.' : 'We could not read this file.'}
        </p>
        <p>{result.items[0]?.detail}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onReplace} className={`${action} text-[var(--brand)]`}>Upload the correct file</button>
          <button type="button" onClick={onOverride} className={`${action} text-[var(--ink-soft)]`}>
            This is the right file, keep it
          </button>
        </div>
      </div>
    );
  }

  if (result.outcome === 'unsupported') {
    return (
      <div className={`${box} border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-soft)]`}>
        <p className="flex items-start gap-1.5">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" /> {result.items[0]?.detail} Staff will review this file.
        </p>
      </div>
    );
  }

  const problems = result.items.filter((i) => i.status === 'fail' || i.status === 'warn');
  const clear = result.outcome === 'clear';

  return (
    <div
      className={`${box} ${
        clear
          ? 'border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--surface)]'
          : 'border-[color-mix(in_srgb,var(--warn)_35%,transparent)] bg-[var(--warn-soft)]'
      } text-[var(--ink)]`}
    >
      <p className="flex items-center gap-1.5 font-bold">
        <ScanText className={`h-3.5 w-3.5 shrink-0 ${clear ? 'text-[var(--ok)]' : 'text-[var(--warn)]'}`} />
        {clear
          ? `Contents match${result.detectedType ? `: ${result.detectedType}` : ''}`
          : `Please check ${problems.length === 1 ? 'this' : `these ${problems.length} things`}`}
      </p>
      <ul className="space-y-1">
        {(clear ? result.items : problems).map((item) => {
          const ui = ICON[item.status];
          const Icon = ui.icon;
          return (
            <li key={item.key} className="flex items-start gap-1.5">
              <Icon className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${ui.tone}`} aria-label={ui.sr} />
              <span>
                <span className="font-semibold">{item.label}:</span> {item.detail}
              </span>
            </li>
          );
        })}
      </ul>
      {!clear && (
        <p className="text-[var(--ink-soft)]">
          If something is wrong, <button type="button" onClick={onReplace} className={`${action} text-[var(--brand)]`}>replace the file</button>{' '}
          or fix your details in the earlier steps. Otherwise staff will review it.
        </p>
      )}
    </div>
  );
};
