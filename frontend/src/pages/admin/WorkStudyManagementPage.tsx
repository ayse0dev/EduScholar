import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Plus, RefreshCw, Landmark, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';
import {
  getWorkStudyOverview, createWorkStudyJob, updateWorkStudyJob, getPendingLogs, decideLog,
} from '../../api/programAdmin';
import type { AdminWorkStudyJob, FundPoolSummary, PendingLog, WorkStudyJobInput } from '../../api/programAdmin';

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'secondary'> = {
  Open: 'success',
  Filled: 'warning',
  Closed: 'secondary',
};

interface FormState {
  title: string;
  department: string;
  location: string;
  hourly_rate: string;
  max_hours_per_week: string;
  slots_available: string;
  supervisor_name: string;
  supervisor_email: string;
  description: string;
  requirements: string; // one per line
  status: 'Open' | 'Closed' | 'Filled';
}

const EMPTY: FormState = {
  title: '', department: '', location: '', hourly_rate: '', max_hours_per_week: '15', slots_available: '',
  supervisor_name: '', supervisor_email: '', description: '', requirements: '', status: 'Open',
};

const inputCls =
  'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/40';

const toList = (r: AdminWorkStudyJob['requirements']): string[] => {
  if (Array.isArray(r)) return r;
  if (typeof r === 'string') {
    try { const p = JSON.parse(r); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

export const WorkStudyManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'jobs' | 'hours'>('jobs');
  const [jobs, setJobs] = useState<AdminWorkStudyJob[]>([]);
  const [pools, setPools] = useState<FundPoolSummary[]>([]);
  const [logs, setLogs] = useState<PendingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminWorkStudyJob | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [busyLog, setBusyLog] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [ov, lg] = await Promise.all([getWorkStudyOverview(), getPendingLogs()]);
      setJobs(ov.data.jobs);
      setPools(ov.data.fundPools);
      setLogs(lg.data);
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not load work-study data.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (j: AdminWorkStudyJob) => {
    setForm({
      title: j.title,
      department: j.department,
      location: j.location || '',
      hourly_rate: String(Number(j.hourly_rate) || ''),
      max_hours_per_week: String(j.max_hours_per_week || ''),
      slots_available: String(j.slots_available ?? ''),
      supervisor_name: j.supervisor_name || '',
      supervisor_email: j.supervisor_email || '',
      description: j.description,
      requirements: toList(j.requirements).join('\n'),
      status: j.status,
    });
    setEditing(j);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: WorkStudyJobInput = {
      title: form.title.trim(),
      department: form.department.trim(),
      location: form.location,
      hourly_rate: Number(form.hourly_rate),
      max_hours_per_week: Number(form.max_hours_per_week),
      slots_available: Number(form.slots_available),
      supervisor_name: form.supervisor_name,
      supervisor_email: form.supervisor_email,
      description: form.description.trim(),
      requirements: form.requirements.split('\n').map((s) => s.trim()).filter(Boolean),
      status: form.status,
    };
    setSaving(true);
    try {
      if (editing === 'new') {
        await createWorkStudyJob(payload);
        toast.success('Work-study job posted.');
      } else if (editing) {
        await updateWorkStudyJob(editing.id, payload);
        toast.success('Work-study job updated.');
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not save the job.');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (j: AdminWorkStudyJob, status: AdminWorkStudyJob['status']) => {
    try {
      await updateWorkStudyJob(j.id, { status });
      toast.success(`"${j.title}" is now ${status}.`);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not change the status.');
    }
  };

  const decide = async (l: PendingLog, status: 'Approved' | 'Rejected') => {
    let remarks: string | undefined;
    if (status === 'Rejected') {
      const r = window.prompt('Reason for rejecting these hours (the student will see it):');
      if (r === null) return;
      remarks = r.trim() || undefined;
    }
    setBusyLog(l.id);
    try {
      await decideLog(l.id, status, remarks);
      toast.success(`Hours ${status.toLowerCase()}.`);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not update the hours.');
    } finally {
      setBusyLog(null);
    }
  };

  const poolTotal = pools.reduce((n, p) => n + Number(p.total_budget || 0), 0);
  const poolCommitted = pools.reduce((n, p) => n + Number(p.committed_amount || 0), 0);
  const unpaidHours = jobs.reduce((n, j) => n + Number(j.unpaid_hours || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-soft">
        <div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-blue-600" /> Work-Study Management
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium max-w-2xl">
            Post jobs, set pay and slots, and approve the hours students log. Approved hours are paid out from the
            Treasury Payout Ledger (hours × the job’s hourly rate).
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>Refresh</Button>
          <Button variant="primary" size="sm" onClick={openNew} leftIcon={<Plus className="h-4 w-4" />}>Post a job</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-500 font-bold">
            <Landmark className="h-3.5 w-3.5" /> Work-study fund pool
          </div>
          <div className="font-heading font-extrabold text-lg text-slate-900 dark:text-white mt-1">{formatCurrency(poolTotal)}</div>
          <div className="text-[10px] text-slate-500">
            {pools.length ? `${formatCurrency(poolCommitted)} already committed (estimate pool)` : 'No work-study fund pool set up yet'}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Hours waiting for approval</div>
          <div className="font-heading font-extrabold text-lg text-slate-900 dark:text-white mt-1">{logs.length} log{logs.length === 1 ? '' : 's'}</div>
          <button className="text-[10px] text-primary font-bold hover:underline" onClick={() => setTab('hours')}>Review hours →</button>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Approved, not yet paid</div>
          <div className="font-heading font-extrabold text-lg text-slate-900 dark:text-white mt-1">{unpaidHours} hrs</div>
          <div className="text-[10px] text-slate-500">Treasury turns these into payroll</div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        {([['jobs', 'Jobs'], ['hours', `Hours to approve (${logs.length})`]] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 text-sm font-bold border-b-2 -mb-px ${tab === k ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft">
        {loading ? (
          <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>
        ) : tab === 'jobs' ? (
          jobs.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">No jobs yet. Click “Post a job”.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2">Job</th>
                    <th>Pay</th>
                    <th>Slots</th>
                    <th>Applicants</th>
                    <th>Hours</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {jobs.map((j) => (
                    <tr key={j.id} className="align-top">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{j.title}</div>
                        <div className="text-[10px] text-slate-400">{j.job_code} · {j.department}</div>
                        <div className="text-[10px] text-slate-400">Supervisor: {j.supervisor_name || '—'}</div>
                      </td>
                      <td>
                        <div className="font-bold">{formatCurrency(Number(j.hourly_rate))}/hr</div>
                        <div className="text-[10px] text-slate-400">max {j.max_hours_per_week} hrs/week</div>
                      </td>
                      <td>
                        <div>{j.awarded_count} / {j.slots_available} awarded</div>
                        <div className="text-[10px] text-slate-400">{Math.max(0, j.slots_available - Number(j.awarded_count))} open</div>
                      </td>
                      <td>
                        <div>{j.applicants} total</div>
                        <div className="text-[10px] text-slate-400">{j.to_review} to review</div>
                      </td>
                      <td>
                        <div>{j.pending_logs} to approve</div>
                        <div className="text-[10px] text-slate-400">{j.unpaid_hours} approved, unpaid</div>
                      </td>
                      <td><Badge variant={STATUS_VARIANT[j.status] || 'secondary'} size="sm">{j.status}</Badge></td>
                      <td className="text-right">
                        <div className="flex flex-wrap gap-1 justify-end">
                          <Button size="sm" variant="outline" onClick={() => openEdit(j)}>Edit</Button>
                          <Button size="sm" variant="outline" onClick={() => navigate('/admin/review-queue')}>Applicants</Button>
                          {j.status === 'Open' ? (
                            <Button size="sm" variant="outline" onClick={() => setStatus(j, 'Closed')}>Close</Button>
                          ) : (
                            <Button size="sm" variant="primary" onClick={() => setStatus(j, 'Open')}>Reopen</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : logs.length === 0 ? (
          <div className="text-sm text-slate-500 py-8 text-center">No hours are waiting for approval.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2">Student</th>
                  <th>Job</th>
                  <th>Date</th>
                  <th>Hours</th>
                  <th>Tasks done</th>
                  <th className="text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((l) => (
                  <tr key={l.id} className="align-top">
                    <td className="py-3">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{l.student_name || '—'}</div>
                      <div className="text-[10px] text-slate-400">{l.student_id}</div>
                    </td>
                    <td>{l.job_title || '—'}</td>
                    <td>{l.work_date ? new Date(l.work_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                    <td>
                      <div className="font-bold">{Number(l.hours_logged)} hrs</div>
                      {l.hourly_rate != null && (
                        <div className="text-[10px] text-slate-400">{formatCurrency(Number(l.hours_logged) * Number(l.hourly_rate))}</div>
                      )}
                    </td>
                    <td className="max-w-xs text-slate-600 dark:text-slate-300">{l.tasks_completed}</td>
                    <td className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="primary" disabled={busyLog === l.id} onClick={() => decide(l, 'Approved')}>Approve</Button>
                        <Button size="sm" variant="outline" disabled={busyLog === l.id} onClick={() => decide(l, 'Rejected')}>Reject</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-slate-900 dark:text-white">
                {editing === 'new' ? 'Post a work-study job' : 'Edit work-study job'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="p-1 text-slate-500 hover:text-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Job title
              <input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Department
                <input className={inputCls} required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Location
                <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Hourly rate (₱)
                <input className={inputCls} type="number" min="1" step="0.01" required value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Max hours per week
                <input className={inputCls} type="number" min="1" max="40" required value={form.max_hours_per_week} onChange={(e) => setForm({ ...form, max_hours_per_week: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Number of slots
                <input className={inputCls} type="number" min="0" step="1" required value={form.slots_available} onChange={(e) => setForm({ ...form, slots_available: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Status
                <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FormState['status'] })}>
                  <option value="Open">Open (accepting applicants)</option>
                  <option value="Filled">Filled</option>
                  <option value="Closed">Closed</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Supervisor name
                <input className={inputCls} value={form.supervisor_name} onChange={(e) => setForm({ ...form, supervisor_name: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Supervisor email
                <input className={inputCls} type="email" value={form.supervisor_email} onChange={(e) => setForm({ ...form, supervisor_email: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Description
              <textarea className={inputCls} rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Requirements (one per line)
              <textarea className={inputCls} rows={3} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default WorkStudyManagementPage;
