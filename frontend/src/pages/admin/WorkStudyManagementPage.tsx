import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Plus, RefreshCw, Landmark, X, AlertTriangle, Info } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';
import {
  getWorkStudyOverview, createWorkStudyJob, updateWorkStudyJob, getPendingLogs, getSupervisorAccounts,
} from '../../api/programAdmin';
import type { AdminWorkStudyJob, FundPoolSummary, PendingLog, SupervisorAccount, WorkStudyJobInput } from '../../api/programAdmin';
import { ProgramApplicants, type ApplicantFocus } from '../../components/admin/ProgramApplicants';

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
  supervisor_user_id: string;
  description: string;
  requirements: string;
  status: 'Open' | 'Closed' | 'Filled';
}

const EMPTY: FormState = {
  title: '', department: '', location: '', hourly_rate: '', max_hours_per_week: '15', slots_available: '',
  supervisor_user_id: '', description: '', requirements: '', status: 'Open',
};

const inputCls =
  'w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)]  bg-[var(--surface)]  px-3 py-2 text-sm text-[var(--ink)]  focus:outline-none focus:ring-2 focus:ring-primary/40';

const toList = (r: AdminWorkStudyJob['requirements']): string[] => {
  if (Array.isArray(r)) return r;
  if (typeof r === 'string') {
    try { const p = JSON.parse(r); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

export const WorkStudyManagementPage: React.FC = () => {
  const [tab, setTab] = useState<'jobs' | 'applicants' | 'hours'>('jobs');
  const [focus, setFocus] = useState<ApplicantFocus | null>(null);
  const [jobs, setJobs] = useState<AdminWorkStudyJob[]>([]);
  const [pools, setPools] = useState<FundPoolSummary[]>([]);
  const [logs, setLogs] = useState<PendingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminWorkStudyJob | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [supervisors, setSupervisors] = useState<SupervisorAccount[]>([]);

  const load = useCallback(async () => {
    try {
      const [ov, lg, sv] = await Promise.all([getWorkStudyOverview(), getPendingLogs(), getSupervisorAccounts()]);
      setJobs(ov.data.jobs);
      setPools(ov.data.fundPools);
      setLogs(lg.data);
      setSupervisors(sv.data);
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
      supervisor_user_id: j.supervisor_user_id ? String(j.supervisor_user_id) : '',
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
      supervisor_user_id: form.supervisor_user_id ? Number(form.supervisor_user_id) : null,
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

  const supervisorOf = (jobId?: number | string | null) => {
    const j = jobs.find((x) => String(x.id) === String(jobId));
    if (!j || !j.supervisor_user_id) return 'No supervisor assigned yet';
    return `Waiting for ${j.supervisor_name || 'the supervisor'}`;
  };
  const unassigned = jobs.filter((j) => !j.supervisor_user_id);
  const toReviewTotal = jobs.reduce((n, j) => n + Number(j.to_review || 0), 0);
  const waitlistedTotal = jobs.reduce((n, j) => n + Number(j.waitlisted || 0), 0);
  const applicantsLabel = waitlistedTotal > 0
    ? `Applicants (${toReviewTotal} to review · ${waitlistedTotal} waitlisted)`
    : `Applicants (${toReviewTotal} to review)`;

  const poolTotal = pools.reduce((n, p) => n + Number(p.total_budget || 0), 0);
  const poolCommitted = pools.reduce((n, p) => n + Number(p.committed_amount || 0), 0);
  const unpaidHours = jobs.reduce((n, j) => n + Number(j.unpaid_hours || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" /> Programs</span>}
        title="Work-Study Management"
        description="Post jobs, set pay and slots, and assign each job a supervisor. The supervisor hires applicants and approves the hours students log. Approved hours are paid out from the Treasury Payout Ledger (hours × the job’s hourly rate)."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>Refresh</Button>
            <Button variant="primary" size="sm" onClick={openNew} leftIcon={<Plus className="h-4 w-4" />}>Post a job</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-1.5 text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] font-bold">
            <Landmark className="h-3.5 w-3.5" /> Work-study fund pool
          </div>
          <div className="font-heading font-bold text-lg text-[var(--ink)] mt-1">{formatCurrency(poolTotal)}</div>
          <div className="text-[0.72rem] text-[var(--ink-soft)]">
            {pools.length ? `${formatCurrency(poolCommitted)} already committed (estimate pool)` : 'No work-study fund pool set up yet'}
          </div>
        </div>
        <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
          <div className="text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] font-bold">Hours waiting for approval</div>
          <div className="font-heading font-bold text-lg text-[var(--ink)] mt-1">{logs.length} log{logs.length === 1 ? '' : 's'}</div>
          <button className="text-[0.72rem] text-primary font-bold hover:underline" onClick={() => setTab('hours')}>See hours →</button>
        </div>
        <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
          <div className="text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] font-bold">Approved, not yet paid</div>
          <div className="font-heading font-bold text-lg text-[var(--ink)] mt-1">{unpaidHours} hrs</div>
          <div className="text-[0.72rem] text-[var(--ink-soft)]">Treasury turns these into payroll</div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--line)] ">
        {([['jobs', 'Jobs'], ['applicants', applicantsLabel], ['hours', `Hours waiting (${logs.length})`]] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 text-sm font-bold border-b-2 -mb-px ${tab === k ? 'border-primary text-primary' : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {!loading && unassigned.length > 0 && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-[var(--gs-radius-sm)] border border-[var(--warn)] bg-[var(--warn-soft)] text-sm text-[var(--ink)]">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-[var(--warn)]" />
          <span>
            <strong>Assign a supervisor so applicants can be reviewed.</strong>{' '}
            {unassigned.length === 1 ? 'This job has' : 'These jobs have'} no supervisor yet: {unassigned.map((j) => j.title).join(', ')}.
          </span>
        </div>
      )}

      {tab !== 'jobs' && (
        <div className="flex items-start gap-2 p-3 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] text-sm text-[var(--ink)]">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-[var(--brand)]" />
          <span>Hiring and hour approval are done by each job's supervisor. This list is view-only.</span>
        </div>
      )}

      <div className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
        {loading ? (
          <div className="text-sm text-[var(--ink-soft)] py-8 text-center">Loading…</div>
        ) : tab === 'applicants' ? (
          <ProgramApplicants kind="Work-Study" readOnly waitingNote={(r) => supervisorOf(r.job_id)} focus={focus} onClearFocus={() => setFocus(null)} onChanged={load} />
        ) : tab === 'jobs' ? (
          jobs.length === 0 ? (
            <div className="text-sm text-[var(--ink-soft)] py-8 text-center">No jobs yet. Click “Post a job”.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] border-b border-[var(--line)] ">
                    <th className="py-2">Job</th>
                    <th>Pay</th>
                    <th>Slots</th>
                    <th>Applicants</th>
                    <th>Hours</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)] ">
                  {jobs.map((j) => (
                    <tr key={j.id} className="align-top">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[var(--ink)] ">{j.title}</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{j.job_code} · {j.department}</div>
                        {j.supervisor_user_id ? (
                          <div className="text-[0.72rem] text-[var(--ink-soft)]">Supervisor: {j.supervisor_name}</div>
                        ) : (
                          <div className="text-[0.72rem] font-bold text-[var(--warn)]">No supervisor assigned</div>
                        )}
                      </td>
                      <td>
                        <div className="font-bold">{formatCurrency(Number(j.hourly_rate))}/hr</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">max {j.max_hours_per_week} hrs/week</div>
                      </td>
                      <td>
                        <div>{j.awarded_count} / {j.slots_available} awarded</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{Math.max(0, j.slots_available - Number(j.awarded_count))} open</div>
                      </td>
                      <td>
                        <div>{j.applicants} total</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{j.to_review} to review</div>
                        {Number(j.waitlisted || 0) > 0 && (
                          <div className="text-[0.72rem] font-semibold text-[var(--warn)]">{j.waitlisted} waitlisted</div>
                        )}
                      </td>
                      <td>
                        <div>{j.pending_logs} to approve</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{j.unpaid_hours} approved, unpaid</div>
                      </td>
                      <td><Badge variant={STATUS_VARIANT[j.status] || 'secondary'} size="sm">{j.status}</Badge></td>
                      <td className="text-right">
                        <div className="flex flex-wrap gap-1 justify-end">
                          <Button size="sm" variant="outline" onClick={() => openEdit(j)}>Edit</Button>
                          <Button size="sm" variant="outline" onClick={() => { setFocus({ id: String(j.id), label: j.title }); setTab('applicants'); }}>Applicants</Button>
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
          <div className="text-sm text-[var(--ink-soft)] py-8 text-center">No hours are waiting for a supervisor.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] border-b border-[var(--line)] ">
                  <th className="py-2">Student</th>
                  <th>Job</th>
                  <th>Date</th>
                  <th>Hours</th>
                  <th>Tasks done</th>
                  <th className="text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] ">
                {logs.map((l) => (
                  <tr key={l.id} className="align-top">
                    <td className="py-3">
                      <div className="font-semibold text-[var(--ink)] ">{l.student_name || '—'}</div>
                      <div className="text-[0.72rem] text-[var(--ink-soft)]">{l.student_id}</div>
                    </td>
                    <td>{l.job_title || '—'}</td>
                    <td>{l.work_date ? new Date(l.work_date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                    <td>
                      <div className="font-bold">{Number(l.hours_logged)} hrs</div>
                      {l.hourly_rate != null && (
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{formatCurrency(Number(l.hours_logged) * Number(l.hourly_rate))}</div>
                      )}
                    </td>
                    <td className="max-w-xs text-[var(--ink-soft)] ">{l.tasks_completed}</td>
                    <td className="text-right text-[var(--ink-soft)]">{l.supervisor_user_id ? `Waiting for ${l.supervisor_name || 'the supervisor'}` : 'No supervisor assigned yet'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="bg-[var(--surface)] rounded-[var(--gs-radius)] shadow-[var(--shadow)] w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[var(--ink)] ">
                {editing === 'new' ? 'Post a work-study job' : 'Edit work-study job'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="p-1 text-[var(--ink-soft)] hover:text-[var(--ink)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Job title
              <input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Department
                <input className={inputCls} required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Location
                <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Hourly rate (₱)
                <input className={inputCls} type="number" min="1" step="0.01" required value={form.hourly_rate} onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Max hours per week
                <input className={inputCls} type="number" min="1" max="40" required value={form.max_hours_per_week} onChange={(e) => setForm({ ...form, max_hours_per_week: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Number of slots
                <input className={inputCls} type="number" min="0" step="1" required value={form.slots_available} onChange={(e) => setForm({ ...form, slots_available: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Status
                <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FormState['status'] })}>
                  <option value="Open">Open (accepting applicants)</option>
                  <option value="Filled">Filled</option>
                  <option value="Closed">Closed</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Supervisor (hires applicants and approves hours)
              <select className={inputCls} value={form.supervisor_user_id} onChange={(e) => setForm({ ...form, supervisor_user_id: e.target.value })}>
                <option value="">No supervisor yet</option>
                {supervisors.map((s) => (
                  <option key={s.id} value={String(s.id)}>{s.name} ({s.email})</option>
                ))}
              </select>
              {supervisors.length === 0 && (
                <span className="block mt-1 font-normal">No supervisor accounts exist yet. Create one in User management first.</span>
              )}
            </label>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Description
              <textarea className={inputCls} rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Requirements (one per line)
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
