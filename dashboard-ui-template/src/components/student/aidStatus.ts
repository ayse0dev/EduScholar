export type Tone = 'ok' | 'warn' | 'bad' | 'info';
export type AidKind = 'Bursary' | 'Work-Study';

export interface AidStage {
  step: number;
  label: string;
  tone: Tone;
  rejected: boolean;
}

const RELEASED = ['paid', 'disbursed', 'released', 'completed'];
const APPROVED = ['approved', 'granted', 'awarded'];
const REJECTED = ['rejected', 'disapproved', 'denied', 'cancelled'];

export const HIRED_STATUSES = [...APPROVED, ...RELEASED];

const REVISION = ['needs revision', 'incomplete', 'action_required', 'action required'];

export function needsRevision(status: string | undefined | null): boolean {
  return REVISION.includes(String(status || '').toLowerCase().trim());
}

export const STEPS: Record<AidKind, string[]> = {
  Bursary: ['Submitted', 'Under review', 'Approved', 'Aid released'],
  'Work-Study': ['Submitted', 'Under review', 'Hired'],
};

export function aidStage(status: string | undefined, kind: AidKind): AidStage {
  const s = String(status || '').toLowerCase().trim();
  const last = STEPS[kind].length;
  if (REJECTED.includes(s)) return { step: kind === 'Bursary' ? 3 : last, label: kind === 'Bursary' ? 'Not approved' : 'Not selected', tone: 'bad', rejected: true };
  if (RELEASED.includes(s)) return { step: last, label: kind === 'Bursary' ? 'Aid released' : 'Hired', tone: 'ok', rejected: false };
  if (APPROVED.includes(s)) return { step: kind === 'Bursary' ? 3 : last, label: kind === 'Bursary' ? 'Approved' : 'Hired', tone: 'ok', rejected: false };
  if (needsRevision(s)) return { step: 2, label: 'Needs revision', tone: 'bad', rejected: false };
  if (s && !['pending', 'submitted', 'new', 'draft'].includes(s)) return { step: 2, label: 'Under review', tone: 'warn', rejected: false };
  return { step: 1, label: 'Submitted', tone: 'info', rejected: false };
}

export const TONE_CLASS: Record<Tone, string> = {
  ok: 'bg-[var(--ok-soft)] text-[var(--ok)]',
  warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
  bad: 'bg-[var(--danger-soft)] text-[var(--danger)]',
  info: 'bg-[var(--brand-soft)] text-[var(--brand-dark)]',
};

export function startOfWeek(d = new Date()) {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7;
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - day);
  return x;
}

export function localDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
