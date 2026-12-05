import React, { useState, useEffect } from 'react';
import {
  Award,
  XCircle,
  Clock,
  UploadCloud,
  Lock,
  Calendar,
  ArrowLeft,
  Building2,
} from 'lucide-react';
import { getMyApplications, resubmitApplicationDocument } from '../api/applications';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { formatCurrency, formatDate } from '../utils/cn';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { ScholarshipAwardCertificateModal } from '../components/common/ScholarshipAwardCertificateModal';
import { ExamSchedulePermitModal } from '../components/common/ExamSchedulePermitModal';

type FileSource = { document_count?: number | string; documents_submitted?: unknown; form_data?: unknown };

function countFiles(app: FileSource): number {
  const form = typeof app.form_data === 'string' ? (() => { try { return JSON.parse(app.form_data as string); } catch { return {}; } })() : app.form_data || {};
  const fromColumn = Array.isArray(app.documents_submitted) ? app.documents_submitted.length : 0;
  const fromForm = Array.isArray((form as { documentsSubmitted?: unknown }).documentsSubmitted) ? ((form as { documentsSubmitted: unknown[] }).documentsSubmitted).length : 0;
  return Math.max(Number(app.document_count) || 0, fromColumn, fromForm);
}

const DocumentsBox: React.FC<{ files: number; required: number }> = ({ files, required }) => {
  const done = required > 0 ? Math.min(files, required) : files;
  const pct = required > 0 ? Math.round((done / required) * 100) : 0;
  return (
    <div className="p-3 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line)] space-y-1">
      <span className="text-[var(--ink-soft)] font-semibold block">Documents submitted</span>
      {required > 0 ? (
        <>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[var(--ink)]">
              {done} of {required} required
            </span>
            <span className={`text-[11px] font-semibold ${done >= required ? 'text-[var(--ok)]' : 'text-[var(--danger)]'}`}>{pct}%</span>
          </div>
          <div className="w-full bg-[var(--surface-3)] h-1.5 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${done >= required ? 'bg-[var(--ok)]' : 'bg-[var(--danger)]'}`} style={{ width: `${pct}%` }} />
          </div>
        </>
      ) : (
        <p className="m-0 font-bold text-[var(--ink)]">
          {files === 0 ? 'No files uploaded' : `${files} ${files === 1 ? 'file' : 'files'} on record`}
        </p>
      )}
    </div>
  );
};

const CountdownTimer: React.FC<{ submissionDate?: string }> = ({ submissionDate }) => {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number; expired: boolean }>({
    days: 4,
    hours: 23,
    minutes: 59,
    seconds: 59,
    expired: false,
  });

  useEffect(() => {
    const calculateTime = () => {
      const baseDate = submissionDate ? new Date(submissionDate) : new Date();
      const deadline = new Date(baseDate.getTime() + 5 * 24 * 60 * 60 * 1000);
      const diff = deadline.getTime() - new Date().getTime();

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft({ days, hours, minutes, seconds, expired: false });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [submissionDate]);

  if (timeLeft.expired) {
    return (
      <span className="bg-[var(--danger)] text-white font-bold text-[0.72rem] px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
        🔴 Window Expired
      </span>
    );
  }

  const isUrgent = timeLeft.days === 0;
  const isModerate = timeLeft.days <= 2;

  return (
    <span
      className={`font-bold text-[0.72rem] px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-xs ${
 isUrgent
 ? 'bg-[var(--danger)] text-white animate-pulse'
          : isModerate
          ? 'bg-[var(--warn)] text-white'
          : 'bg-[var(--ok)] text-white'
      }`}
    >
      <Clock className="h-3 w-3" />
      <span>
        Remaining: {timeLeft.days}d {String(timeLeft.hours).padStart(2, '0')}h {String(timeLeft.minutes).padStart(2, '0')}m {String(timeLeft.seconds).padStart(2, '0')}s
      </span>
    </span>
  );
};

export const ApplicationsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [applications, setApplications] = useState<any[]>([]);
  const [certificateApp, setCertificateApp] = useState<any | null>(null);
  const [examPermitApp, setExamPermitApp] = useState<any | null>(null);

  const [resubmitModalApp, setResubmitModalApp] = useState<any | null>(null);
  const [resubmitFile, setResubmitFile] = useState<File | null>(null);
  const [resubmitCategory, setResubmitCategory] = useState('Proof of Income / Indigency');
  const [isSubmittingDoc, setIsSubmittingDoc] = useState(false);

  const isCertificateRoute = location.pathname.includes('/certificate');

  const load = async () => {
    try {
      const res = await getMyApplications();
      const apiData = res.data || [];
      const savedApps = JSON.parse(localStorage.getItem('student_applications') || '[]');

      const localMapped = savedApps.map((app: any) => ({
        id: app.id ?? `app-${Math.random()}`,
        scholarshipId: app.scholarshipId || 'SCH-QCSP-2026',
        scholarshipTitle: app.scholarshipTitle || 'Quezon City Scholarship Program (QCSP) 2026-2027',
        amount: app.amount ?? 10000,
        status: (app.status === 'Approved' ? 'approved' : app.status === 'Paid' ? 'approved' : app.status === 'Rejected' ? 'rejected' : app.status === 'Needs Revision' ? 'action_required' : app.status === 'Under Review' ? 'pending' : (app.status || 'pending')) as any,
        submissionDate: app.submissionDate ?? app.submitted_at?.split('T')[0] ?? new Date().toISOString().split('T')[0],
        requirementsCount: app.requirementsCount ?? 0,
        fileCount: app.completedRequirements ?? 0,
        notes: app.notes ?? 'All requirements attached & verified. In review by QCYDO evaluation desk.',
      }));

      if (apiData.length > 0) {
        const apiMapped = apiData.map((app: any) => {
          const rawStatus = String(app.status || '');
          let mappedStatus: 'approved' | 'rejected' | 'pending' | 'action_required' = 'pending';
          if (rawStatus === 'Approved' || rawStatus === 'Paid') mappedStatus = 'approved';
          else if (rawStatus === 'Rejected') mappedStatus = 'rejected';
          else if (rawStatus === 'Needs Revision' || rawStatus === 'Incomplete' || rawStatus === 'action_required') mappedStatus = 'action_required';
          
          const refId =
            app.reference_id ||
            app.application_code ||
            (app.id ? `APP-QC-2026-${String(app.id).padStart(4, '0')}` : 'APP-QC-2026');

          return {
            id: app.id ?? `app-${Math.random()}`,
            referenceId: refId,
            scholarshipId: refId,
            scholarshipTitle: app.title ?? app.program_name ?? 'Quezon City Scholarship Program',
            amount: app.amount ?? 0,
            status: mappedStatus,
            submissionDate: app.submission_date ?? app.submitted_at ?? app.created_at ?? new Date().toISOString().split('T')[0],
            requirementsCount: String(app.type || 'Scholarship').toLowerCase() === 'scholarship' ? Number(app.requirements_count ?? 4) : 0,
            fileCount: countFiles(app),
            type: app.type || 'Scholarship',
            notes: app.notes ?? '',
          };
        });
        setApplications([...apiMapped, ...localMapped.filter((l: any) => !apiMapped.some((a: any) => String(a.id) === String(l.id)))]);
      } else {
        setApplications(localMapped);
      }
    } catch {
      const savedApps = JSON.parse(localStorage.getItem('student_applications') || '[]');
      setApplications(savedApps);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      if (f.size > 10 * 1024 * 1024) {
        toast.error('File size exceeds 10MB limit');
        return;
      }
      setResubmitFile(f);
    }
  };

  const handleExecuteResubmission = async () => {
    if (!resubmitModalApp || !resubmitFile) {
      toast.error('Please choose a file to upload');
      return;
    }

    try {
      setIsSubmittingDoc(true);
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const fileData = reader.result as string;
          await resubmitApplicationDocument(resubmitModalApp.id, {
            documentId: resubmitCategory.toLowerCase().replace(/\s+/g, '_'),
            name: resubmitFile.name,
            size: `${(resubmitFile.size / (1024 * 1024)).toFixed(2)} MB`,
            fileData,
            category: resubmitCategory,
          });

          toast.success('Document Resubmitted Successfully!', {
            description: `Your ${resubmitCategory} has been re-uploaded. Application status returned to "Under Review".`,
            duration: 8000,
          });

          setResubmitModalApp(null);
          setResubmitFile(null);
          load();
        } catch (apiErr: any) {
          toast.error(apiErr.response?.data?.message || 'Failed to submit document. Please try again.');
        } finally {
          setIsSubmittingDoc(false);
        }
      };
      reader.readAsDataURL(resubmitFile);
    } catch (err: any) {
      toast.error('File reading failed: ' + err.message);
      setIsSubmittingDoc(false);
    }
  };

  const isStaffOrCoordinator = user?.role === 'school_coordinator' || user?.role === 'admin' || user?.role === 'system_admin' || user?.role === 'supervisor';
  const partnerSchoolRoute = user?.role === 'school_coordinator' ? '/school/partner-schools' : '/admin/partner-schools';

  if (certificateApp || isCertificateRoute) {
    const activeCert =
      certificateApp ||
      applications.find((a) => a.status === 'approved') ||
      applications[0] || {
        id: 1,
        scholarshipTitle: 'Quezon City Scholarship Program (QCSP)',
        amount: 20000,
      };

    return (
      <ScholarshipAwardCertificateModal
        isOpen={true}
        onClose={() => {
          setCertificateApp(null);
          navigate('/applications');
        }}
        backLabel="Back to Applications"
        applicationId={activeCert.id}
        applicantName={user?.name || 'Pia Marie T. Faner'}
        applicantEmail={user?.email || 'piamariefaner2004@gmail.com'}
        studentId={user?.student_id || '23010366'}
        programTitle={activeCert.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
        awardAmount={activeCert.amount || 20000}
        school={user?.department || 'Bestlink College of the Philippines (BCP)'}
        course={user?.major || 'B.S. Information Technology'}
        gpa={user?.gpa || 1.50}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          {isStaffOrCoordinator && (
            <div className="flex items-center gap-2 mb-1.5">
              <Link
                to={partnerSchoolRoute}
                className="text-xs font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] flex items-center gap-1 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Partner School Database
              </Link>
              <span className="text-[var(--ink-soft)] text-xs">/</span>
              <span className="text-xs font-bold text-[var(--ink-soft)] ">Applications & Document Tracker</span>
            </div>
          )}
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
            Application Progress & Document Vault Tracker
          </h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Track real-time status of submitted scholarship applications, review verification stages, and manage required document vault uploads.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isStaffOrCoordinator && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(partnerSchoolRoute)}
              className="font-bold text-xs border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] hover:bg-[var(--brand-soft)] "
              leftIcon={<Building2 className="h-4 w-4" />}
            >
              Partner Schools
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => navigate('/documents')}>
            Document Vault
          </Button>
          {!isStaffOrCoordinator && (
            <Button variant="primary" size="sm" onClick={() => navigate('/scholar-prog-available')} className="font-bold">
              Apply for Scholarship
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {applications.length === 0 ? (
          <Card className="p-8 text-center bg-[var(--surface)] border-[var(--line)] ">
            <div className="max-w-md mx-auto space-y-3">
              <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center mx-auto text-xl font-bold">
                📋
              </div>
              <h3 className="font-heading font-bold text-base text-[var(--ink)] ">No Submitted Applications Found</h3>
              <p className="text-xs text-[var(--ink-soft)]">
                You haven't submitted any scholarship applications for the current academic year yet.
              </p>
              {!isStaffOrCoordinator && (
                <Button variant="primary" size="sm" onClick={() => navigate('/scholar-prog-available')} className="font-bold">
                  Browse Open Programs
                </Button>
              )}
            </div>
          </Card>
        ) : (
          applications.map((app) => (
            <Card key={app.id} hoverEffect className="overflow-hidden bg-[var(--surface)] border-[var(--line)] ">
              <div className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--line-soft)] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading font-bold text-base text-[var(--ink)] ">{app.scholarshipTitle}</h3>
                      <Badge
                        variant={
                          app.status === 'approved'
                            ? 'success'
                            : app.status === 'rejected'
                              ? 'destructive'
                              : app.status === 'action_required'
                                ? 'warning'
                                : 'info'
                        }
                      >
                        {app.status === 'approved' && 'Approved & Verified'}
                        {app.status === 'rejected' && 'Not Approved'}
                        {app.status === 'pending' && 'Under Review'}
                        {app.status === 'action_required' && '5-Day Amendment Requested'}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--ink-soft)] mt-1 flex items-center gap-1.5 flex-wrap">
                      <span>Submitted on {formatDate(app.submissionDate || app.submission_date || new Date().toISOString())}</span>
                      <span>•</span>
                      <span>Reference ID:</span>
                      <code className="font-mono font-bold text-[11px] text-[var(--brand)] bg-[var(--brand-soft)] px-1.5 py-0.5 rounded border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                        {app.referenceId || app.scholarshipId || app.reference_id || (app.id ? `APP-QC-2026-${app.id}` : 'APP-QC-2026')}
                      </code>
                    </p>
                  </div>

                  {String(app.type).toLowerCase() !== 'work-study' && (
                    <div className="text-left sm:text-right">
                      <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider block">Award Amount</span>
                      <span className="font-heading font-bold text-xl text-primary ">{formatCurrency(app.amount)}</span>
                    </div>
                  )}
                </div>

                {app.status === 'action_required' && (
                  <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--warn)] text-white shadow-xs shrink-0 mt-0.5">
                        <Clock className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[var(--ink)] text-xs">
                            Targeted Amendment Required (5-Day Correction Window)
                          </span>
                          <CountdownTimer submissionDate={app.submissionDate || app.submission_date} />
                        </div>
                        <p className="text-xs text-[var(--ink)] mt-0.5">
                          {app.notes || 'The review committee flagged an incomplete or unclear document. Please resubmit the requested item.'}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setResubmitModalApp(app);
                        setResubmitFile(null);
                      }}
                      className="bg-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_85%,black)] text-white font-bold text-xs shrink-0 shadow-xs flex items-center gap-1.5"
                    >
                      <UploadCloud className="h-4 w-4" />
                      Resubmit Missing Document
                    </Button>
                  </div>
                )}

                {app.status === 'approved' && (
                  <div className="p-4 rounded-[var(--gs-radius)] bg-[color-mix(in_srgb,var(--ok)_7%,var(--surface))] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--ok)] text-white shadow-xs shrink-0 mt-0.5">
                        <Award className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[var(--ink)] text-xs">
                            Official Government Scholar Qualification Conferred
                          </span>
                          <Badge variant="success" className="text-[0.7rem] py-0 px-1.5">
                            QCSP Certified
                          </Badge>
                          <span className="text-[0.72rem] bg-slate-200 text-[var(--ink)] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                            <Lock className="h-3 w-3" /> Record Locked
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--ok)] mt-0.5 font-medium">
                          Your profile is locked for Treasury Batch Settlement. For amendments, raise a ticket via Messages.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {String(app.scholarshipTitle).toLowerCase().includes('merit') || String(app.scholarshipTitle).toLowerCase().includes('academic') ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExamPermitApp(app)}
                          leftIcon={<Calendar className="h-4 w-4 text-[var(--brand)]" />}
                          className="font-bold text-xs bg-[var(--surface)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] "
                        >
                          Exam Permit
                        </Button>
                      ) : null}

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setCertificateApp(app);
                          navigate('/applications/certificate');
                        }}
                        leftIcon={<Award className="h-4 w-4" />}
                        className="bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white font-bold text-xs shadow-xs"
                      >
                        View Certificate
                      </Button>
                    </div>
                  </div>
                )}

                {app.status === 'rejected' && (
                  <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--danger)] text-white shadow-xs shrink-0">
                        <XCircle className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[var(--ink)] text-xs">
                            Application Evaluation Decision: Not Approved
                          </span>
                          <Badge variant="destructive" className="text-[0.7rem] py-0 px-1.5">
                            Ineligible for Current Term
                          </Badge>
                        </div>
                        <p className="text-[11px] text-rose-800 mt-0.5 font-medium">
                          {app.notes || 'Documentary requirements or academic threshold criteria were not met. You are welcome to submit updated documents in the next application window.'}
                        </p>
                      </div>
                    </div>

                    {!isStaffOrCoordinator && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate('/scholar-prog-available')}
                        className="border-rose-300 text-[var(--danger)] hover:bg-[var(--danger-soft)] font-bold text-xs shrink-0"
                      >
                        Browse Other Programs
                      </Button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <DocumentsBox files={app.fileCount ?? 0} required={app.requirementsCount ?? 0} />

                  <div className="p-3 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line)] space-y-1">
                    <span className="text-[var(--ink-soft)] font-semibold block">Disbursement Channel</span>
                    <p className="font-bold text-[var(--ink)] ">
                      {String(app.type).toLowerCase() === 'work-study' ? 'Paid per approved hour through payroll' : 'Direct Tuition / Landbank ATM Payroll'}
                    </p>
                  </div>

                  <div className="p-3 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] border border-[var(--line)] space-y-1">
                    <span className="text-[var(--ink-soft)] font-semibold block">Reviewer Notes</span>
                    <p className="text-[var(--ink-soft)] text-[11px] line-clamp-2">{app.notes || 'Under review by QCYDO Secretariat.'}</p>
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {resubmitModalApp && (
        <Modal
          isOpen={!!resubmitModalApp}
          onClose={() => setResubmitModalApp(null)}
          title="Dedicated Correction Dashboard (Phase 4 Sub-Flow)"
          description={`Application Code: ${resubmitModalApp.id} • Retains all prior entries; upload replacement only`}
          footer={
            <div className="flex items-center justify-end gap-2 w-full pt-2">
              <Button variant="outline" size="sm" onClick={() => setResubmitModalApp(null)} disabled={isSubmittingDoc}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteResubmission}
                disabled={isSubmittingDoc || !resubmitFile}
                className="bg-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_85%,black)] text-white font-bold"
              >
                {isSubmittingDoc ? 'Uploading & Verifying...' : 'Submit Replacement Document'}
              </Button>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius-sm)] text-[var(--ink)] ">
              <p className="font-bold">Evaluator Request:</p>
              <p className="text-[11px] mt-0.5">
                {resubmitModalApp.notes || 'Please upload a clearer, certified copy of the requested document to proceed with evaluation.'}
              </p>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[var(--ink)] ">Requirement Category *</label>
              <select
                value={resubmitCategory}
                onChange={(e) => setResubmitCategory(e.target.value)}
                className="w-full p-2.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="Proof of Income / Indigency">Proof of Income / Indigency (ITR or Barangay Certificate)</option>
                <option value="Academic Transcript / Certified Grades">Academic Transcript / Certified Grades (COG / Form 137)</option>
                <option value="Valid School ID / QC Resident ID">Valid School ID / QC Resident ID</option>
                <option value="Barangay Certificate of Residency">Barangay Certificate of Residency</option>
                <option value="Certificate of Enrollment">Certificate of Enrollment (Unlisted School)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-[var(--ink)] ">Select Replacement File (PDF, PNG, JPG - Max 10MB) *</label>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="w-full p-2.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] text-xs outline-none cursor-pointer"
              />
              {resubmitFile && (
                <p className="text-[11px] text-[var(--ok)] font-bold mt-1">
                  Selected: {resubmitFile.name} ({(resubmitFile.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}


      {examPermitApp && (
        <ExamSchedulePermitModal
          isOpen={!!examPermitApp}
          onClose={() => setExamPermitApp(null)}
          applicantName={user?.name || 'Pia Marie T. Faner'}
          studentId={user?.student_id || '23010366'}
          programTitle={examPermitApp.scholarshipTitle}
          applicationCode={`QCSP-${examPermitApp.id}`}
        />
      )}
    </div>
  );
};

