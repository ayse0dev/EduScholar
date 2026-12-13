export interface WorkStudyAnswers {
  statement: string;
  days: string[];
  hours: string;
  skills: string;
}

export const parseFormData = (raw: unknown): Record<string, unknown> => {
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
};

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export const readWorkStudyAnswers = (raw: unknown): WorkStudyAnswers => {
  const f = parseFormData(raw);
  return {
    statement: text(f.statement),
    days: Array.isArray(f.availableDays) ? f.availableDays.filter((d): d is string => typeof d === 'string') : [],
    hours: text(f.availableHours),
    skills: text(f.skills),
  };
};

export const availabilityLine = (a: WorkStudyAnswers): string =>
  [a.days.join(', '), a.hours].filter(Boolean).join(' · ');

export const WAITLIST_NOTE_JOB = 'You are on the waitlist for this job. We will let you know if a slot opens.';
export const WAITLIST_NOTE_BURSARY = 'You are on the waitlist for this bursary. We will let you know if funds open up.';
export const NOT_SELECTED_NOTE_JOB = 'Thank you for applying. The supervisor chose other applicants for this job.';
