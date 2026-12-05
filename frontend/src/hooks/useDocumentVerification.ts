import { useCallback, useRef, useState } from 'react';
import { verifyDocument, type VerifySlot } from '../api/documentVerify';
import type { ApplicantFacts, DocCheckResult } from '../utils/documentCheck';

export interface VerifiableFile {
  dataUrl?: string;
  type?: string;
  name?: string;
}

export type SlotCheck =
  | { state: 'checking'; factsKey: string }
  | { state: 'done'; factsKey: string; result: DocCheckResult; token: string | null; overridden: boolean }
  | { state: 'unavailable'; factsKey: string; reason: 'off' | 'busy' | 'too_large'; message: string };

const BLOCKING = new Set(['wrong_document', 'unreadable']);

export function applicantFactsKey(a: ApplicantFacts): string {
  const norm = (v: unknown) => String(v ?? '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean).join(' ');
  const gwa = Number(a.gwa);
  return [norm(a.name), norm(a.school), Number.isFinite(gwa) && gwa > 0 ? gwa : '', norm(a.barangay)].join('|');
}

export function isBlocking(check: SlotCheck | undefined): boolean {
  return !!check && check.state === 'done' && BLOCKING.has(check.result.outcome) && !check.overridden;
}

export function useDocumentVerification() {
  const [checks, setChecks] = useState<Record<string, SlotCheck>>({});
  const requestIds = useRef<Record<string, number>>({});
  const latest = useRef<Record<string, SlotCheck>>({});

  const update = useCallback((slotId: string, next: SlotCheck | null) => {
    setChecks((prev) => {
      const copy = { ...prev };
      if (next) copy[slotId] = next;
      else delete copy[slotId];
      latest.current = copy;
      return copy;
    });
  }, []);

  const check = useCallback(
    async (slot: VerifySlot, file: VerifiableFile, applicant: ApplicantFacts): Promise<SlotCheck | null> => {
      if (!file.dataUrl) return null;
      const requestId = (requestIds.current[slot.id] || 0) + 1;
      requestIds.current[slot.id] = requestId;
      const factsKey = applicantFactsKey(applicant);
      update(slot.id, { state: 'checking', factsKey });

      const res = await verifyDocument({ fileData: file.dataUrl, mimeType: file.type, name: file.name, slot, applicant });
      if (requestIds.current[slot.id] !== requestId) return null;

      let next: SlotCheck;
      if (res.success) {
        next = { state: 'done', factsKey, result: res.result, token: res.token, overridden: false };
      } else if (res.code === 'RATE_LIMITED') {
        next = { state: 'unavailable', factsKey, reason: 'busy', message: res.message || 'Too many checks right now. Wait a minute, then check again.' };
      } else if (res.code === 'TOO_LARGE') {
        next = { state: 'unavailable', factsKey, reason: 'too_large', message: res.message || 'File is too large to check. Upload a smaller copy (under 10 MB).' };
      } else {
        next = { state: 'unavailable', factsKey, reason: 'off', message: 'Automatic checking is not available right now. Staff will review this file.' };
      }
      update(slot.id, next);
      return next;
    },
    [update],
  );

  const clear = useCallback(
    (slotId: string) => {
      requestIds.current[slotId] = (requestIds.current[slotId] || 0) + 1;
      update(slotId, null);
    },
    [update],
  );

  const override = useCallback((slotId: string) => {
    setChecks((prev) => {
      const current = prev[slotId];
      if (!current || current.state !== 'done') return prev;
      const copy = { ...prev, [slotId]: { ...current, overridden: true } };
      latest.current = copy;
      return copy;
    });
  }, []);

  const refreshStale = useCallback(
    async (slots: Array<{ slot: VerifySlot; file: VerifiableFile }>, applicant: ApplicantFacts) => {
      const key = applicantFactsKey(applicant);
      const stale = slots.filter(({ slot }) => {
        const c = latest.current[slot.id];
        return c && c.state === 'done' && c.factsKey !== key;
      });
      await Promise.all(stale.map(({ slot, file }) => check(slot, file, applicant)));
      return latest.current;
    },
    [check],
  );

  const submissionFields = useCallback((slotId: string) => {
    const c = latest.current[slotId];
    if (!c || c.state !== 'done' || !c.token) return {};
    return { aiCheck: c.token, aiOverride: c.overridden };
  }, []);

  const anyChecking = Object.values(checks).some((c) => c.state === 'checking');
  const blockingSlots = Object.entries(checks).filter(([, c]) => isBlocking(c)).map(([id]) => id);

  return { checks, check, clear, override, refreshStale, submissionFields, anyChecking, blockingSlots };
}
