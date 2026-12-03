import { useState } from 'react';
import { toast } from 'sonner';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { submitWorkStudyLog } from '../../api/workStudy';
import { localDate } from './aidStatus';

export interface HiredJob {
  id: string;
  title: string;
}

const field =
  'w-full h-10 px-3 text-sm bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]';
const label = 'block text-xs font-bold text-[var(--ink)] mb-1.5';

function minutes(t: string) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function LogHoursDialog({ jobs, onClose, onLogged }: { jobs: HiredJob[]; onClose: () => void; onLogged: () => void }) {
  const today = localDate();
  const [jobId, setJobId] = useState(jobs[0]?.id ?? '');
  const [date, setDate] = useState(today);
  const [timeIn, setTimeIn] = useState('08:00');
  const [timeOut, setTimeOut] = useState('12:00');
  const [tasks, setTasks] = useState('');
  const [saving, setSaving] = useState(false);

  const span = timeIn && timeOut ? minutes(timeOut) - minutes(timeIn) : 0;
  const hours = span > 0 ? Math.round((span / 60) * 100) / 100 : 0;

  const submit = async () => {
    if (!jobId) {
      toast.error('Choose the job you worked on.');
      return;
    }
    if (!date || date > today) {
      toast.error('Pick the date you worked. It cannot be in the future.');
      return;
    }
    if (hours <= 0) {
      toast.error('Time out must be later than time in.');
      return;
    }
    if (tasks.trim().length < 5) {
      toast.error('Describe what you did during this shift.');
      return;
    }
    setSaving(true);
    try {
      await submitWorkStudyLog({ job_id: jobId, work_date: date, clock_in: timeIn, clock_out: timeOut, hours_logged: hours, tasks_completed: tasks.trim() });
      toast.success(`${hours} ${hours === 1 ? 'hour' : 'hours'} sent to your supervisor for approval.`);
      onLogged();
      onClose();
    } catch (err) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not save your shift. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Log a work-study shift"
      description="Your supervisor approves each shift before it is paid."
      maxWidth="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={submit} disabled={saving} className="font-bold">
            {saving ? 'Saving...' : 'Send for approval'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {jobs.length > 1 && (
          <div>
            <label htmlFor="log-job" className={label}>
              Job
            </label>
            <select id="log-job" value={jobId} onChange={(e) => setJobId(e.target.value)} className={field}>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="log-date" className={label}>
              Date
            </label>
            <input id="log-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="log-in" className={label}>
              Time in
            </label>
            <input id="log-in" type="time" value={timeIn} onChange={(e) => setTimeIn(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="log-out" className={label}>
              Time out
            </label>
            <input id="log-out" type="time" value={timeOut} onChange={(e) => setTimeOut(e.target.value)} className={field} />
          </div>
        </div>
        <p className="m-0 text-sm font-semibold text-[var(--ink)]" aria-live="polite">
          {hours > 0 ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : <span className="text-[var(--danger)]">Time out must be later than time in.</span>}
        </p>
        <div>
          <label htmlFor="log-tasks" className={label}>
            What you did
          </label>
          <textarea
            id="log-tasks"
            rows={3}
            value={tasks}
            onChange={(e) => setTasks(e.target.value)}
            placeholder="For example: shelved returned books and staffed the help desk."
            className="w-full px-3 py-2.5 text-sm leading-relaxed bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
          />
        </div>
      </div>
    </Modal>
  );
}
