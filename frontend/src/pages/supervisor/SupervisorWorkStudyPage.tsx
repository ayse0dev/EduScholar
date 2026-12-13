import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';
import { getSupervisorWorkStudy, getPendingLogs, decideLog } from '../../api/programAdmin';
import type { PendingLog, SupervisorJob } from '../../api/programAdmin';
import { ProgramApplicants, type ApplicantFocus } from '../../components/admin/ProgramApplicants';

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

type Tab = 'applicants' | 'hours';

export const SupervisorWorkStudyPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'hours' ? 'hours' : 'applicants';
  const setTab = (t: Tab) => setParams(t === 'hours' ? { tab: 'hours' } : {}, { replace: true });

  const [jobs, setJobs] = useState<SupervisorJob[]>([]);
  const [logs, setLogs] = useState<PendingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [focus, setFocus] = useState<ApplicantFocus | null>(null);
  const [busyLog, setBusyLog] = useState<number | null>(null);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    try {
      const [ov, lg] = await Promise.all([getSupervisorWorkStudy(), getPendingLogs()]);
      setJobs(ov.data.jobs);
      setLogs(lg.data);
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not load your work-study jobs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([getSupervisorWorkStudy(), getPendingLogs()])
      .then(([ov, lg]) => {
        if (!alive) return;
        setJobs(ov.data.jobs);
        setLogs(lg.data);
      })
      .catch((err) => {
        if (alive) toast.error(serverMessage(err) || 'Could not load your work-study jobs.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const loader = useCallback(() => getSupervisorWorkStudy().then((res) => res.data.applicants as unknown[]), []);

  const refresh = () => {
    setVersion((n) => n + 1);
    load();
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

  const toReview = jobs.reduce((n, j) => n + Number(j.to_review || 0), 0);
  const waitlistedTotal = jobs.reduce((n, j) => n + Number(j.waitlisted || 0), 0);
  const applicantsLabel = waitlistedTotal > 0
    ? `Applicants (${toReview} to review · ${waitlistedTotal} waitlisted)`
    : `Applicants (${toReview} to review)`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" /> Supervision</span>}
        title="My work-study jobs"
        description="Choose who to hire for the jobs you supervise, and approve the hours your student workers log. The scholarship office posts the jobs and sets pay and slots."
        actions={<Button variant="outline" size="sm" onClick={refresh} leftIcon={<RefreshCw className="h-4 w-4" />}>Refresh</Button>}
      />

      {loading ? (
        <div className="text-sm text-[var(--ink-soft)] py-8 text-center">Loading…</div>
      ) : jobs.length === 0 ? (
        <div className="bg-[var(--surface)] p-8 rounded-[var(--gs-radius)] border border-[var(--line)] text-center space-y-1">
          <p className="m-0 font-semibold text-[var(--heading)]">You don't supervise any work-study jobs yet.</p>
          <p className="m-0 text-sm text-[var(--ink-soft)]">The scholarship office assigns a supervisor when it posts a job. Jobs assigned to you will show up here.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {jobs.map((j) => {
              const open = Math.max(0, Number(j.slots_available) - Number(j.awarded_count || 0));
              return (
                <div key={j.id} className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--heading)]">{j.title}</div>
                      <div className="text-[0.72rem] text-[var(--ink-soft)]">{j.job_code} · {j.department}</div>
                    </div>
                    <Badge variant={j.status === 'Open' ? 'success' : j.status === 'Filled' ? 'warning' : 'secondary'} size="sm">{j.status}</Badge>
                  </div>
                  <div className="text-xs text-[var(--ink)]">
                    {j.awarded_count} of {j.slots_available} hired · {open} open · {formatCurrency(Number(j.hourly_rate))}/hr
                    {Number(j.waitlisted || 0) > 0 && <span className="font-semibold text-[var(--warn)]">{` · ${j.waitlisted} waitlisted`}</span>}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Button size="sm" variant="outline" onClick={() => { setFocus({ id: String(j.id), label: j.title }); setTab('applicants'); }}>
                      {`Applicants (${j.to_review} to review)`}
                    </Button>
                    {Number(j.pending_logs) > 0 && (
                      <Button size="sm" variant="outline" onClick={() => setTab('hours')}>{`Hours (${j.pending_logs})`}</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 border-b border-[var(--line)]" role="tablist">
            {([['applicants', applicantsLabel], ['hours', `Hours to approve (${logs.length})`]] as const).map(([k, label]) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`px-4 py-2 text-sm font-bold border-b-2 -mb-px ${tab === k ? 'border-primary text-primary' : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
            {tab === 'applicants' ? (
              <ProgramApplicants key={version} kind="Work-Study" loader={loader} focus={focus} onClearFocus={() => setFocus(null)} onChanged={load} />
            ) : logs.length === 0 ? (
              <div className="text-sm text-[var(--ink-soft)] py-8 text-center">No hours are waiting for your approval.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] border-b border-[var(--line)]">
                      <th className="py-2">Student</th>
                      <th>Job</th>
                      <th>Date</th>
                      <th>Hours</th>
                      <th>Tasks done</th>
                      <th className="text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-soft)]">
                    {logs.map((l) => (
                      <tr key={l.id} className="align-top">
                        <td className="py-3">
                          <div className="font-semibold text-[var(--ink)]">{l.student_name || '—'}</div>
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
                        <td className="max-w-xs text-[var(--ink-soft)]">{l.tasks_completed}</td>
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
        </>
      )}
    </div>
  );
};

export default SupervisorWorkStudyPage;
