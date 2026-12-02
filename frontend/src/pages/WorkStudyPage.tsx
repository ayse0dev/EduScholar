import React, { useState, useEffect, useRef } from 'react';
import { 
  Briefcase, Clock, CheckCircle2, XCircle, AlertCircle, 
  Search, Plus, MapPin
} from 'lucide-react';
import { 
  getWorkStudyJobs, getWorkStudyLogs, submitWorkStudyLog, 
  updateWorkStudyLogStatus 
} from '../api/workStudy';
import type { WorkStudyJob, WorkStudyLog } from '../api/workStudy';
import { createApplication, getMyApplications } from '../api/applications';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatCurrency, formatDate } from '../utils/cn';

export const WorkStudyPage: React.FC = () => {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'supervisor' || user?.role === 'admin' || user?.role === 'system_admin';
  const isStudent = user?.role === 'student';

  const [activeTab, setActiveTab] = useState<'jobs' | 'logs'>('jobs');
  const [jobs, setJobs] = useState<WorkStudyJob[]>([]);
  const [logs, setLogs] = useState<WorkStudyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');

  const [selectedJob, setSelectedJob] = useState<WorkStudyJob | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const applyRef = useRef(searchParams.get('apply'));
  const [myJobApps, setMyJobApps] = useState<Record<string, string>>({});
  const [applyStatement, setApplyStatement] = useState('');
  const [applying, setApplying] = useState(false);
  
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logForm, setLogForm] = useState({
    job_id: '',
    work_date: new Date().toISOString().split('T')[0],
    clock_in: '08:00',
    clock_out: '12:00',
    hours_logged: 4,
    tasks_completed: '',
  });
  const [submittingLog, setSubmittingLog] = useState(false);
  const [logSuccessMessage, setLogSuccessMessage] = useState('');

  const [selectedLog, setSelectedLog] = useState<WorkStudyLog | null>(null);
  const [supervisorRemarks, setSupervisorRemarks] = useState('');
  const [updatingLog, setUpdatingLog] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  useEffect(() => {
    if (!searchParams.has('apply')) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('apply');
      return next;
    }, { replace: true });
  }, [searchParams, setSearchParams]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsData, logsData] = await Promise.all([
        getWorkStudyJobs(),
        getWorkStudyLogs(),
      ]);
      setJobs(jobsData || []);
      setLogs(logsData || []);
      const wanted = applyRef.current;
      applyRef.current = null;
      const match = wanted ? ((jobsData || []) as WorkStudyJob[]).find((j) => String(j.id) === wanted) : undefined;
      if (match) setSelectedJob(match);
      if (isStudent) await loadMyJobApplications();
    } catch (err) {
      console.error('Failed to load work-study data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMyJobApplications = async () => {
    try {
      const res = await getMyApplications({ type: 'Work-Study' });
      const map: Record<string, string> = {};
      ((res.data || []) as { status?: string; job_id?: number | string | null }[]).forEach((a) => {
        const st = String(a.status || '').toLowerCase();
        if (a.job_id != null && st !== 'rejected' && st !== 'cancelled') map[String(a.job_id)] = a.status || 'Under Review';
      });
      setMyJobApps(map);
    } catch (err) {
      console.warn('Could not load work-study applications:', err);
    }
  };

  const handleApplyForJob = async (job: WorkStudyJob) => {
    setApplying(true);
    try {
      await createApplication({
        type: 'Work-Study',
        jobId: String(job.id),
        title: job.title,
        programName: job.title,
        notes: applyStatement.trim() ? `Statement: ${applyStatement.trim()}` : undefined,
        formData: { statement: applyStatement.trim(), jobCode: job.job_code, department: job.department },
      });
      toast.success(`Application for "${job.title}" submitted! The supervisor will review it.`);
      setSelectedJob(null);
      setApplyStatement('');
      await loadMyJobApplications();
    } catch (err) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not submit your application. Please try again.');
    } finally {
      setApplying(false);
    }
  };

  const handleTimeChange = (field: 'clock_in' | 'clock_out', value: string) => {
    const updated = { ...logForm, [field]: value };
    if (updated.clock_in && updated.clock_out) {
      const [h1, m1] = updated.clock_in.split(':').map(Number);
      const [h2, m2] = updated.clock_out.split(':').map(Number);
      const start = h1 * 60 + m1;
      const end = h2 * 60 + m2;
      if (end > start) {
        const diff = (end - start) / 60;
        updated.hours_logged = Number(diff.toFixed(2));
      }
    }
    setLogForm(updated);
  };

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logForm.job_id || !logForm.tasks_completed) return;
    setSubmittingLog(true);
    setLogSuccessMessage('');
    try {
      await submitWorkStudyLog({
        job_id: logForm.job_id,
        work_date: logForm.work_date,
        clock_in: logForm.clock_in,
        clock_out: logForm.clock_out,
        hours_logged: logForm.hours_logged,
        tasks_completed: logForm.tasks_completed,
      });
      setLogSuccessMessage('Work-study time log submitted successfully for supervisor approval!');
      setIsLogModalOpen(false);
      setLogForm({
        job_id: '',
        work_date: new Date().toISOString().split('T')[0],
        clock_in: '08:00',
        clock_out: '12:00',
        hours_logged: 4,
        tasks_completed: '',
      });
      loadData();
    } catch (err) {
      console.error('Failed to submit log:', err);
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleStatusUpdate = async (status: 'Approved' | 'Rejected') => {
    if (!selectedLog) return;
    setUpdatingLog(true);
    try {
      await updateWorkStudyLogStatus(selectedLog.id, status, supervisorRemarks);
      setSelectedLog(null);
      setSupervisorRemarks('');
      loadData();
    } catch (err) {
      console.error('Failed to update log status:', err);
    } finally {
      setUpdatingLog(false);
    }
  };

  const departments = ['All', ...Array.from(new Set(jobs.map((j) => j.department)))];

  const filteredJobs = jobs.filter((j) => {
    const matchesDept = selectedDept === 'All' || j.department === selectedDept;
    const matchesSearch =
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.department.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDept && matchesSearch;
  });

  const totalApprovedHours = logs
    .filter((l) => l.status === 'Approved')
    .reduce((sum, l) => sum + Number(l.hours_logged || 0), 0);

  const totalApprovedPayroll = logs
    .filter((l) => l.status === 'Approved')
    .reduce((sum, l) => sum + Number(l.hours_logged || 0) * Number(l.hourly_rate || 120), 0);

  return (
    <div className="space-y-6">
      <div className="bg-[linear-gradient(120deg,var(--navy),var(--brand-dark))] rounded-[var(--gs-radius)] p-6 text-white shadow-[var(--shadow)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-semibold mb-2">
              <Briefcase className="w-3.5 h-3.5" /> QC Campus Aid Work-Study Program
            </div>
            <h1 className="m-0 text-2xl md:text-3xl font-bold tracking-tight text-white">Work-Study Opportunities & Time Logs</h1>
            <p className="text-blue-100/80 text-sm mt-1 max-w-2xl">
              Earn competitive hourly stipends while building hands-on professional experience on campus. Log your daily work hours for supervisor verification.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setIsLogModalOpen(true)}
              className="bg-[var(--ok)] hover:bg-[var(--ok)] text-white font-medium shadow-[var(--shadow)] hover:shadow-emerald-900/40"
            >
              <Plus className="w-4 h-4 mr-2" /> Log Work Hours
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="bg-white/5 backdrop-blur-sm rounded-[var(--gs-radius-sm)] p-3.5 border border-white/10">
            <div className="text-xs text-blue-200 font-medium">Available Positions</div>
            <div className="text-2xl font-bold text-white mt-1">{jobs.length} Positions</div>
          </div>
          <div className="bg-white/5 backdrop-blur-sm rounded-[var(--gs-radius-sm)] p-3.5 border border-white/10">
            <div className="text-xs text-blue-200 font-medium">Avg Hourly Rate</div>
            <div className="text-2xl font-bold text-amber-300 mt-1">₱120.00 / hr</div>
          </div>
          <div className="bg-white/5 backdrop-blur-sm rounded-[var(--gs-radius-sm)] p-3.5 border border-white/10">
            <div className="text-xs text-blue-200 font-medium">Approved Student Hours</div>
            <div className="text-2xl font-bold text-emerald-300 mt-1">{totalApprovedHours.toFixed(1)} hrs</div>
          </div>
          <div className="bg-white/5 backdrop-blur-sm rounded-[var(--gs-radius-sm)] p-3.5 border border-white/10">
            <div className="text-xs text-blue-200 font-medium">Total Earned Payroll</div>
            <div className="text-2xl font-bold text-cyan-300 mt-1">{formatCurrency(totalApprovedPayroll)}</div>
          </div>
        </div>
      </div>

      {logSuccessMessage && (
        <div className="p-4 rounded-[var(--gs-radius-sm)] bg-[var(--ok-soft)] text-[var(--ok)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[var(--ok)] shrink-0" />
          <span className="text-sm font-medium">{logSuccessMessage}</span>
        </div>
      )}

      <div className="flex border-b border-[var(--line)] bg-[var(--surface)] rounded-[var(--gs-radius-sm)] p-1 shadow-sm">
        <button
          onClick={() => setActiveTab('jobs')}
          className={`flex-1 py-3 px-4 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${
 activeTab === 'jobs'
              ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)]'
              : 'text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-3)]'
          }`}
        >
          <Briefcase className="w-4 h-4" /> Available Campus Jobs ({jobs.length})
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex-1 py-3 px-4 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2 ${
 activeTab === 'logs'
              ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)]'
              : 'text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-3)]'
          }`}
        >
          <Clock className="w-4 h-4" /> Time Logs & Payroll Verification ({logs.length})
        </button>
      </div>

      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-[var(--surface)] p-4 rounded-[var(--gs-radius-sm)] shadow-sm border border-[var(--line-soft)]">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[var(--ink-soft)]" />
              <input
                type="text"
                placeholder="Search job title, department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-[var(--line)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-[var(--ink-soft)] uppercase">Department:</span>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="py-2 px-3 border border-[var(--line)] rounded-lg text-sm bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-[var(--ink-soft)]">Loading available positions...</div>
          ) : filteredJobs.length === 0 ? (
            <div className="p-12 text-center bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)]">
              <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-[var(--ink-soft)] text-sm font-medium">No work-study positions found matching your filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredJobs.map((job) => (
                <Card key={job.id} className="hover:shadow-[var(--shadow)] transition-shadow border-[var(--line)] flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Badge variant="outline" className="mb-2 bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]">
                          {job.department}
                        </Badge>
                        <CardTitle className="text-lg font-bold text-[var(--ink)]">{job.title}</CardTitle>
                      </div>
                      <span className="text-lg font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-3 py-1 rounded-lg border border-[color-mix(in_srgb,var(--ok)_30%,transparent)]">
                        ₱{Number(job.hourly_rate).toFixed(2)}/hr
                      </span>
                    </div>
                    <CardDescription className="text-xs text-[var(--ink-soft)] flex items-center gap-4 mt-2">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[var(--ink-soft)]" /> {job.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[var(--ink-soft)]" /> Max {job.max_hours_per_week} hrs/wk
                      </span>
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <p className="text-xs text-[var(--ink-soft)] line-clamp-3 leading-relaxed">{job.description}</p>
                    
                    <div className="pt-2 border-t border-[var(--line-soft)] text-xs flex items-center justify-between text-[var(--ink-soft)]">
                      <span>Supervisor: <strong className="text-[var(--ink)]">{job.supervisor_name}</strong></span>
                      <span className="font-semibold text-[var(--brand)]">
                        {job.slots_filled} / {job.slots_available} Slots Filled
                      </span>
                    </div>
                  </CardContent>

                  <div className="p-4 bg-[var(--surface-2)] border-t border-[var(--line-soft)] rounded-b-xl flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedJob(job)}
                    >
                      View Position Details
                    </Button>
                    {isStudent && (
                      myJobApps[String(job.id)] ? (
                        <Badge className="bg-[var(--warn-soft)] text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)]">
                          Applied — {myJobApps[String(job.id)]}
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          className="bg-[var(--ok)] hover:bg-[var(--ok)] text-white"
                          disabled={job.status !== 'Open' || Number(job.slots_filled) >= Number(job.slots_available)}
                          onClick={() => setSelectedJob(job)}
                        >
                          {job.status !== 'Open' || Number(job.slots_filled) >= Number(job.slots_available) ? 'Filled' : 'Apply'}
                        </Button>
                      )
                    )}
                    <Button
                      size="sm"
                      className="bg-[var(--brand)] hover:bg-[var(--brand)] text-white"
                      onClick={() => {
                        setLogForm({ ...logForm, job_id: String(job.id) });
                        setIsLogModalOpen(true);
                      }}
                    >
                      Log Hours for this Job
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'logs' && (
        <Card className="shadow-sm border-[var(--line)]">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-bold text-[var(--ink)]">Student Work Hours Audit Trail</CardTitle>
                <CardDescription className="text-xs text-[var(--ink-soft)] mt-0.5">
                  Real-time clock-in records verified by department supervisors for bi-weekly stipend payout.
                </CardDescription>
              </div>
              <Button
                onClick={() => setIsLogModalOpen(true)}
                className="bg-[var(--brand)] hover:bg-[var(--brand)] text-white text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" /> Submit New Time Log
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="p-12 text-center text-[var(--ink-soft)] text-sm">Loading work logs...</div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center text-[var(--ink-soft)] text-sm">
                No time logs recorded yet. Click "Submit New Time Log" above to record your work hours.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[var(--ink-soft)] border-collapse">
                  <thead className="bg-[var(--surface-2)] text-[var(--ink)] font-semibold border-b border-[var(--line)] uppercase text-[0.72rem] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Log Ref</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Job Title & Dept</th>
                      <th className="py-3 px-4">Work Date</th>
                      <th className="py-3 px-4">Hours</th>
                      <th className="py-3 px-4">Est. Pay</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {logs.map((log) => {
                      const pay = Number(log.hours_logged || 0) * Number(log.hourly_rate || 120);
                      return (
                        <tr key={log.id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[var(--brand-dark)]">{log.log_code || `#${log.id}`}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[var(--ink)]">{log.student_name || user?.name}</div>
                            <div className="text-[0.72rem] text-[var(--ink-soft)]">{log.student_email || user?.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[var(--ink)]">{log.job_title || 'Campus Technical Assistant'}</div>
                            <div className="text-[0.72rem] text-[var(--ink-soft)]">{log.job_department || 'University Library'}</div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-medium">{formatDate(log.work_date)}</div>
                            <div className="text-[0.72rem] text-[var(--ink-soft)]">{log.clock_in} - {log.clock_out}</div>
                          </td>
                          <td className="py-3 px-4 font-bold text-[var(--ink)]">{log.hours_logged} hrs</td>
                          <td className="py-3 px-4 font-bold text-[var(--ok)]">{formatCurrency(pay)}</td>
                          <td className="py-3 px-4">
                            {log.status === 'Approved' ? (
                              <Badge className="bg-[var(--ok-soft)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)]">
                                <CheckCircle2 className="w-3 h-3 mr-1" /> Approved
                              </Badge>
                            ) : log.status === 'Rejected' ? (
                              <Badge className="bg-[var(--danger-soft)] text-rose-800 border-rose-300">
                                <XCircle className="w-3 h-3 mr-1" /> Rejected
                              </Badge>
                            ) : (
                              <Badge className="bg-[var(--warn-soft)] text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)]">
                                <AlertCircle className="w-3 h-3 mr-1" /> Pending Verification
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isSupervisor && log.status === 'Pending Approval' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] hover:bg-[var(--brand-soft)]"
                                onClick={() => setSelectedLog(log)}
                              >
                                Verify & Approve
                              </Button>
                            ) : (
                              <span className="text-[11px] text-[var(--ink-soft)] italic">
                                {log.status === 'Approved' ? 'Verified' : 'Under Review'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {isLogModalOpen && (
        <Modal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} title="Log Work-Study Hours">
          <form onSubmit={handleLogSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Select Work Position</label>
              <select
                required
                value={logForm.job_id}
                onChange={(e) => setLogForm({ ...logForm, job_id: e.target.value })}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm bg-[var(--surface)] focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Choose Job --</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.department}) — ₱{j.hourly_rate}/hr
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={logForm.work_date}
                  onChange={(e) => setLogForm({ ...logForm, work_date: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Clock In</label>
                <input
                  type="time"
                  required
                  value={logForm.clock_in}
                  onChange={(e) => handleTimeChange('clock_in', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Clock Out</label>
                <input
                  type="time"
                  required
                  value={logForm.clock_out}
                  onChange={(e) => handleTimeChange('clock_out', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="p-3 bg-[var(--brand-soft)] rounded-lg border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-xs flex justify-between items-center text-[var(--heading)] font-medium">
              <span>Calculated Net Hours: <strong>{logForm.hours_logged} hrs</strong></span>
              <span>Est. Payout: <strong>₱{(logForm.hours_logged * 120).toFixed(2)}</strong></span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Tasks Completed / Deliverables</label>
              <textarea
                required
                rows={3}
                placeholder="Describe work completed (e.g. cataloged 45 new library reference books, assisted lab students with C++ setup)..."
                value={logForm.tasks_completed}
                onChange={(e) => setLogForm({ ...logForm, tasks_completed: e.target.value })}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" type="button" onClick={() => setIsLogModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingLog} className="bg-[var(--brand)] hover:bg-[var(--brand)] text-white">
                {submittingLog ? 'Submitting...' : 'Submit Log for Verification'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {selectedJob && (
        <Modal isOpen={Boolean(selectedJob)} onClose={() => setSelectedJob(null)} title={selectedJob.title}>
          <div className="space-y-4 text-xs text-[var(--ink)]">
            <div className="p-3 bg-[var(--brand-soft)] rounded-lg border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex justify-between items-center">
              <div>
                <span className="font-semibold text-[var(--ink)]">{selectedJob.department}</span>
                <div className="text-[var(--ink-soft)]">{selectedJob.location}</div>
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-[var(--ok)]">₱{selectedJob.hourly_rate}/hr</span>
                <div className="text-[var(--ink-soft)]">Max {selectedJob.max_hours_per_week} hrs/wk</div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[var(--ink)] uppercase tracking-wider mb-1 text-[11px]">Position Description</h4>
              <p className="leading-relaxed bg-[var(--surface-2)] p-3 rounded-lg border border-[var(--line-soft)]">{selectedJob.description}</p>
            </div>

            <div>
              <h4 className="font-bold text-[var(--ink)] uppercase tracking-wider mb-1 text-[11px]">Supervisor Contact</h4>
              <p className="font-medium text-[var(--ink)]">{selectedJob.supervisor_name} ({selectedJob.supervisor_email})</p>
            </div>

            {isStudent && !myJobApps[String(selectedJob.id)] && (
              <div>
                <h4 className="font-bold text-[var(--ink)] uppercase tracking-wider mb-1 text-[11px]">Apply for this position</h4>
                <textarea
                  rows={3}
                  placeholder="Optional: why are you a good fit for this role? (skills, availability)"
                  value={applyStatement}
                  onChange={(e) => setApplyStatement(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[0.72rem] text-[var(--ink-soft)] mt-1">
                  One active work-study application per job. You can hold a work-study job together with your scholarship.
                </p>
              </div>
            )}
            {isStudent && myJobApps[String(selectedJob.id)] && (
              <div className="p-3 rounded-lg bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-[var(--warn)] font-medium">
                You have applied for this position — status: {myJobApps[String(selectedJob.id)]}.
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button variant="outline" onClick={() => setSelectedJob(null)}>
                Close
              </Button>
              {isStudent && !myJobApps[String(selectedJob.id)] && (
                <Button
                  className="bg-[var(--ok)] hover:bg-[var(--ok)] text-white"
                  disabled={applying || selectedJob.status !== 'Open' || Number(selectedJob.slots_filled) >= Number(selectedJob.slots_available)}
                  onClick={() => handleApplyForJob(selectedJob)}
                >
                  {applying ? 'Submitting...' : 'Submit Application'}
                </Button>
              )}
              <Button
                className="bg-[var(--brand)] hover:bg-[var(--brand)] text-white"
                onClick={() => {
                  const jobToLog = selectedJob;
                  setSelectedJob(null);
                  setLogForm({ ...logForm, job_id: String(jobToLog.id) });
                  setIsLogModalOpen(true);
                }}
              >
                Log Work Hours
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {selectedLog && (
        <Modal isOpen={Boolean(selectedLog)} onClose={() => setSelectedLog(null)} title="Supervisor Time Log Verification">
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--line)]">
              <div className="font-bold text-[var(--ink)] text-sm">{selectedLog.student_name || 'Student'}</div>
              <div className="text-[var(--ink-soft)]">{selectedLog.job_title} — {selectedLog.job_department}</div>
              <div className="mt-2 text-[var(--brand-dark)] font-semibold">
                Date: {formatDate(selectedLog.work_date)} ({selectedLog.clock_in} - {selectedLog.clock_out}) — <strong>{selectedLog.hours_logged} hrs</strong>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Tasks Completed</label>
              <p className="p-2.5 bg-[var(--surface)] border border-[var(--line)] rounded-lg text-[var(--ink)]">{selectedLog.tasks_completed}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] uppercase mb-1">Supervisor Remarks / Verification Notes</label>
              <textarea
                rows={2}
                placeholder="Optional comments for student or payroll record..."
                value={supervisorRemarks}
                onChange={(e) => setSupervisorRemarks(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button
                variant="outline"
                className="border-rose-300 text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                disabled={updatingLog}
                onClick={() => handleStatusUpdate('Rejected')}
              >
                Reject Log
              </Button>
              <Button
                className="bg-[var(--ok)] hover:bg-[var(--ok)] text-white"
                disabled={updatingLog}
                onClick={() => handleStatusUpdate('Approved')}
              >
                Approve Hours & Payout
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default WorkStudyPage;
