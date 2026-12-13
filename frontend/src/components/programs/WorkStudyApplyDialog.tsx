import { useState } from 'react';
import { toast } from 'sonner';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { createApplication } from '../../api/applications';

export interface ApplyJob {
  id: number | string;
  title: string;
  department?: string | null;
  job_code?: string | null;
  hourly_rate?: number | string | null;
  max_hours_per_week?: number | string | null;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const fieldCls =
  'w-full px-3 py-2.5 text-sm leading-relaxed bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]';

function errorMessage(err: unknown, fallback: string) {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;
}

export function WorkStudyApplyDialog({
  job,
  onClose,
  onApplied,
}: {
  job: ApplyJob;
  onClose: () => void;
  onApplied: (id: string) => void;
}) {
  const [note, setNote] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const [hoursText, setHoursText] = useState('');
  const [skills, setSkills] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleDay = (d: string) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : DAYS.filter((x) => x === d || prev.includes(x))));

  const submit = async () => {
    if (days.length === 0) {
      toast.error('Pick at least one day you can work.');
      return;
    }
    if (!hoursText.trim()) {
      toast.error('Tell the supervisor what times you are free.');
      return;
    }
    setSubmitting(true);
    try {
      await createApplication({
        type: 'Work-Study',
        jobId: String(job.id),
        title: job.title,
        programName: job.title,
        notes: note.trim() ? `Statement: ${note.trim()}` : undefined,
        formData: {
          statement: note.trim(),
          availableDays: days,
          availableHours: hoursText.trim(),
          skills: skills.trim(),
          jobCode: job.job_code,
          department: job.department,
        },
      });
      toast.success(`Application for "${job.title}" submitted. Track it on your dashboard.`);
      onApplied(String(job.id));
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not submit your application. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const rate = Number(job.hourly_rate) || 0;
  const hours = Number(job.max_hours_per_week) || 0;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={job.title}
      description={[job.department, rate ? `₱${rate} per hour` : null, hours ? `Up to ${hours} hours a week` : null].filter(Boolean).join(' · ')}
      maxWidth="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={submit} disabled={submitting} className="font-bold">
            {submitting ? 'Submitting...' : 'Submit application'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div role="group" aria-labelledby="job-days" className="space-y-1.5">
          <div id="job-days" className="text-xs font-bold text-[var(--ink)]">Days you can work</div>
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={days.includes(d)}
                onClick={() => toggleDay(d)}
                className={`h-9 min-w-[3.25rem] px-3 rounded-full text-xs font-bold border cursor-pointer ${
                  days.includes(d) ? 'bg-[var(--brand)] border-[var(--brand)] text-[color:var(--on-brand)]' : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--brand)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="job-hours" className="block text-xs font-bold text-[var(--ink)]">Times you are free</label>
          <input
            id="job-hours"
            value={hoursText}
            onChange={(e) => setHoursText(e.target.value)}
            placeholder="e.g. 1:00–5:00 PM, after classes"
            className={fieldCls}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="job-skills" className="block text-xs font-bold text-[var(--ink)]">
            Skills or experience <span className="font-normal text-[var(--ink-soft)]">(optional)</span>
          </label>
          <textarea
            id="job-skills"
            rows={3}
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="e.g. typing, MS Excel, customer service, a past part-time job or org role."
            className={fieldCls}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="job-note" className="block text-xs font-bold text-[var(--ink)]">
            Note to the supervisor <span className="font-normal text-[var(--ink-soft)]">(optional)</span>
          </label>
          <textarea
            id="job-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Why you want this job, or anything else the supervisor should know."
            className={fieldCls}
          />
        </div>
        <p className="m-0 text-xs text-[var(--ink-soft)] leading-relaxed">
          Your name, course, GWA and contact details are sent from your student profile, and the supervisor can see the documents in your Document Vault. Once you are hired, you log your shifts on this page.
        </p>
      </div>
    </Modal>
  );
}
