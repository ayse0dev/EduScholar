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
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setSubmitting(true);
    try {
      await createApplication({
        type: 'Work-Study',
        jobId: String(job.id),
        title: job.title,
        programName: job.title,
        notes: note.trim() ? `Statement: ${note.trim()}` : undefined,
        formData: { statement: note.trim(), jobCode: job.job_code, department: job.department },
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
      <div className="space-y-3">
        <label htmlFor="job-note" className="block text-xs font-bold text-[var(--ink)]">
          Note to the supervisor <span className="font-normal text-[var(--ink-soft)]">(optional)</span>
        </label>
        <textarea
          id="job-note"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Your class schedule, related skills or experience, and why you want this job."
          className="w-full px-3 py-2.5 text-sm leading-relaxed bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
        />
        <p className="m-0 text-xs text-[var(--ink-soft)] leading-relaxed">
          Your name, course and contact details are sent from your student profile. Once you are hired, you log your shifts from your dashboard.
        </p>
      </div>
    </Modal>
  );
}
