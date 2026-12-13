import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, FileText, Mail, Phone, MapPin, GraduationCap, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { getApplicantReview, type ApplicantReview } from '../../api/programAdmin';
import { updateApplicationStatus } from '../../api/applications';
import { getDocumentFile } from '../../api/documents';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate } from '../../utils/cn';
import { readWorkStudyAnswers, NOT_SELECTED_NOTE_JOB, WAITLIST_NOTE_JOB } from '../../utils/workStudyApplication';

const AWARDED = ['approved', 'granted', 'awarded', 'paid', 'disbursed', 'released'];
const DECLINED = ['rejected', 'disapproved', 'denied', 'cancelled'];

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

const statusLabel = (status: string) => {
  const s = status.toLowerCase();
  if (AWARDED.includes(s)) return { text: 'Hired', tone: 'bg-[var(--ok-soft)] text-[var(--ok)]' };
  if (DECLINED.includes(s)) return { text: 'Not selected', tone: 'bg-[var(--danger-soft)] text-[var(--danger)]' };
  if (s === 'waitlisted') return { text: 'Waitlisted', tone: 'bg-[var(--warn-soft)] text-[var(--warn)]' };
  return { text: status || 'Under Review', tone: 'bg-[var(--brand-soft)] text-[var(--brand-dark)]' };
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-3">
      <h2 className="m-0 text-sm font-bold uppercase tracking-wider text-[var(--ink-soft)]">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--ink-soft)]">{label}</dt>
      <dd className="m-0 mt-0.5 text-sm text-[var(--ink)]">{value || <span className="text-[var(--ink-soft)]">Not given</span>}</dd>
    </div>
  );
}

export const ApplicantReviewPage: React.FC = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const backTo = user?.role === 'supervisor' ? '/supervisor/work-study' : '/admin/work-study';

  const [data, setData] = useState<ApplicantReview | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    getApplicantReview(id)
      .then((res) => {
        if (!alive) return;
        setData(res.data);
        setState('ready');
      })
      .catch((err) => {
        if (!alive) return;
        setError(serverMessage(err) || 'This application could not be loaded.');
        setState('error');
      });
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const decide = async (status: 'Approved' | 'Waitlisted' | 'Rejected') => {
    if (!data) return;
    let note: string | undefined;
    if (status === 'Rejected') {
      const reason = window.prompt('Reason for "Not selected" (the student will see it):');
      if (reason === null) return;
      note = reason.trim() || NOT_SELECTED_NOTE_JOB;
    }
    if (status === 'Waitlisted') note = WAITLIST_NOTE_JOB;
    setBusy(true);
    try {
      await updateApplicationStatus(data.application.id, status, note, note);
      const label = status === 'Approved' ? 'Hired' : status === 'Rejected' ? 'Not selected' : 'Waitlisted';
      toast.success(`${data.student?.name || 'Applicant'}: ${label}.`);
      setAttempt((n) => n + 1);
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not update this application.', { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const openDocument = async (docId: number) => {
    const win = window.open('', '_blank');
    setOpening(docId);
    try {
      const res = await getDocumentFile(docId);
      const url = URL.createObjectURL(res.data);
      if (win) win.location.assign(url);
      else window.location.assign(url);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      if (win) win.close();
      toast.error(serverMessage(err) || 'This file could not be opened.');
    } finally {
      setOpening(null);
    }
  };

  const back = (
    <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:underline">
      <ArrowLeft className="h-4 w-4" /> Back to applicants
    </Link>
  );

  if (state === 'loading') {
    return <div className="space-y-4">{back}<div className="text-sm text-[var(--ink-soft)] py-12 text-center">Loading application…</div></div>;
  }
  if (state === 'error' || !data) {
    return (
      <div className="space-y-4">
        {back}
        <div className="bg-[var(--surface)] p-8 rounded-[var(--gs-radius)] border border-[var(--line)] text-center text-sm text-[var(--ink)]">{error}</div>
      </div>
    );
  }

  const { application: app, student, documents, canDecide } = data;
  const answers = readWorkStudyAnswers(app.form_data);
  const label = statusLabel(String(app.status || ''));
  const s = String(app.status || '').toLowerCase();
  const open = !AWARDED.includes(s) && !DECLINED.includes(s);
  const slotsLeft = Math.max(0, Number(app.slots_available || 0) - Number(app.hired_count || 0));
  const place = [student?.barangay, student?.district, student?.city].filter(Boolean).join(', ');

  return (
    <div className="space-y-5 max-w-5xl">
      {back}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="m-0 font-heading text-2xl font-bold text-[var(--heading)]">{student?.name || 'Student'}</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${label.tone}`}>{label.text}</span>
          </div>
          <p className="m-0 text-sm text-[var(--ink-soft)]">
            Applied for <strong className="text-[var(--ink)]">{app.job_title || app.program_name || app.title}</strong>
            {app.job_department ? ` · ${app.job_department}` : ''} · Filed {formatDate(app.submission_date || app.created_at || '')}
          </p>
          <p className="m-0 text-xs text-[var(--ink-soft)]">
            {app.hired_count} of {app.slots_available ?? 0} slots filled · {slotsLeft} open
            {app.hourly_rate ? ` · ${formatCurrency(Number(app.hourly_rate))}/hr` : ''}
            {app.max_hours_per_week ? ` · up to ${app.max_hours_per_week} hrs/week` : ''}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Section title="Availability">
            <div className="flex items-start gap-3">
              <CalendarClock className="h-5 w-5 text-[var(--brand)] shrink-0 mt-0.5" />
              <div className="space-y-2">
                {answers.days.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {answers.days.map((d) => (
                      <span key={d} className="px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-xs font-bold">{d}</span>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 text-sm text-[var(--ink-soft)]">No days given.</p>
                )}
                <p className="m-0 text-sm text-[var(--ink)]">{answers.hours || <span className="text-[var(--ink-soft)]">No times given.</span>}</p>
              </div>
            </div>
          </Section>

          <Section title="Skills or experience">
            <p className="m-0 text-sm text-[var(--ink)] whitespace-pre-line">{answers.skills || <span className="text-[var(--ink-soft)]">None given.</span>}</p>
          </Section>

          <Section title="Note to the supervisor">
            <p className="m-0 text-sm text-[var(--ink)] whitespace-pre-line">{answers.statement || <span className="text-[var(--ink-soft)]">No note.</span>}</p>
          </Section>

          <Section title={`Documents on file (${documents.length})`}>
            {documents.length === 0 ? (
              <p className="m-0 text-sm text-[var(--ink-soft)]">This student has no documents in their Document Vault.</p>
            ) : (
              <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)]">
                {documents.map((d) => (
                  <li key={d.id} className="py-2.5 flex items-center gap-3">
                    <FileText className="h-4 w-4 text-[var(--ink-soft)] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[var(--ink)] truncate">{d.name}</div>
                      <div className="text-[0.72rem] text-[var(--ink-soft)]">
                        {[d.category, d.status, d.upload_date ? formatDate(d.upload_date) : null].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {d.has_file ? (
                      <Button size="sm" variant="outline" disabled={opening === d.id} onClick={() => openDocument(d.id)} leftIcon={<Eye className="h-3.5 w-3.5" />}>
                        {opening === d.id ? 'Opening…' : 'View'}
                      </Button>
                    ) : (
                      <span className="text-[0.72rem] text-[var(--ink-soft)]">No file stored</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Student">
            <dl className="m-0 grid grid-cols-1 gap-3">
              <Fact label="Student ID" value={student?.student_id} />
              <Fact label="School / department" value={student?.department} />
              <Fact label="Course" value={student?.major ? <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" />{student.major}</span> : undefined} />
              <Fact label="GWA" value={student?.gpa != null && student.gpa !== '' ? String(student.gpa) : undefined} />
              <Fact label="Email" value={student?.email ? <a className="inline-flex items-center gap-1.5 text-[var(--brand)] hover:underline break-all" href={`mailto:${student.email}`}><Mail className="h-3.5 w-3.5 shrink-0" />{student.email}</a> : undefined} />
              <Fact label="Phone" value={student?.phone ? <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{student.phone}</span> : undefined} />
              <Fact label="Lives in" value={place ? <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{place}</span> : undefined} />
            </dl>
          </Section>

          <Section title="Decision">
            {canDecide ? (
              open ? (
                <div className="flex flex-col gap-2">
                  <Button variant="primary" disabled={busy} onClick={() => decide('Approved')}>Hire</Button>
                  {s !== 'waitlisted' && <Button variant="outline" disabled={busy} onClick={() => decide('Waitlisted')}>Waitlist</Button>}
                  <Button variant="outline" disabled={busy} onClick={() => decide('Rejected')}>Not selected</Button>
                </div>
              ) : (
                <p className="m-0 text-sm text-[var(--ink)]">You already decided on this application.{app.notes ? ` Note sent: ${app.notes}` : ''}</p>
              )
            ) : (
              <p className="m-0 text-sm text-[var(--ink-soft)]">
                {open
                  ? app.supervisor_name
                    ? `Waiting for ${app.supervisor_name} to decide.`
                    : 'No supervisor is assigned to this job yet.'
                  : 'Decided by the supervisor.'}
              </p>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
};

export default ApplicantReviewPage;
