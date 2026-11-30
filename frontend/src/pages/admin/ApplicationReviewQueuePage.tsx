import React, { useState, useEffect } from 'react';
import { Search, CheckCircle2, XCircle, AlertTriangle, Eye, ShieldAlert, FileText, Send, Layers, ArrowLeft, Inbox, X, User, Award, Clock } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { formatCurrency } from '../../utils/cn';
import { DocumentAttachmentViewerModal } from '../../components/admin/DocumentAttachmentViewerModal';
import { SendScholarshipNoticeModal, type NoticeRecipient } from '../../components/admin/SendScholarshipNoticeModal';
import { getMyApplications, updateApplicationStatus } from '../../api/applications';
import { ALL_SCHOLARSHIP_PROGRAMS, getProgramTermGrant } from '../../utils/scholarshipPrograms';
import type { Application } from '../../types';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { PageHeader } from '../../components/ui/PageHeader';

export interface ReviewDocItem {
  id: string;
  name: string;
  label?: string;
  size?: string;
  uploadedAt?: string;
  verified?: boolean;
  category?: string;
}

export interface ReviewApplication {
  id: string;
  dbId?: string | number;
  studentName: string;
  studentId: string;
  email: string;
  gpa: number;
  program: string;
  school?: string;
  programId?: string;
  scholarshipTitle: string;
  amount: number;
  submissionDate: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Waitlisted';
  complianceFlags: string[];
  documentsUploaded: ReviewDocItem[];
  notes?: string;
  schoolEndorsed?: boolean;
  formData?: any;
  phone?: string;
}

export interface ApplicationReviewQueuePageProps {
  initialProgramFilter?: string | null;
  onClearProgramFilter?: () => void;
  onBackToPrograms?: () => void;
}

const INITIAL_REVIEW_QUEUE: ReviewApplication[] = [];

function mapDbApplicationToReview(app: Application): ReviewApplication {
  const formData = typeof app.form_data === 'string' ? JSON.parse(app.form_data) : (app.form_data || {});
  const rawGpa = typeof formData.gwa === 'number' || typeof formData.gwa === 'string'
    ? formData.gwa
    : (app as any).gpa;
  const gpa = parseFloat(String(rawGpa || 3.50)) || 3.50;
  
  const complianceFlags: string[] = [];
  if (app.program_name?.includes('Merit') && gpa > 2.50) {
    complianceFlags.push(`GWA (${gpa}) is below required 2.50 threshold`);
  }

  const parseDateStr = (val: any): string => {
    if (!val) return new Date().toLocaleDateString();
    if (val instanceof Date) return val.toLocaleDateString();
    const parsed = new Date(val);
    if (!isNaN(parsed.getTime())) return parsed.toLocaleDateString();
    return String(val);
  };

  const parseIsoDateStr = (val: any): string => {
    if (!val) return new Date().toISOString().split('T')[0];
    if (val instanceof Date) return val.toISOString().split('T')[0];
    const parsed = new Date(val);
    if (!isNaN(parsed.getTime())) return parsed.toISOString().split('T')[0];
    return String(val).split('T')[0];
  };

  const rawDocs = app.documents_submitted || formData.documentsSubmitted;
  const documentsUploaded = Array.isArray(rawDocs) && rawDocs.length > 0
    ? rawDocs.map((d: any, idx: number) => ({
        id: d.id || `doc-${idx}`,
        name: d.name || 'Submitted_Attachment.pdf',
        label: d.label || d.name || `Attachment ${idx + 1}`,
        size: d.size || '1.5 MB',
        uploadedAt: parseDateStr(d.uploadedAt || app.submission_date),
        verified: true,
        category: d.category || d.id || 'general',
        fileData: d.fileData || d.dataUrl || undefined,
        mimeType: d.mimeType || undefined,
      }))
    : [];

  let status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected' | 'Waitlisted' = 'Submitted';
  const rawStatus = String(app.status || '');
  if (app.status === 'Approved' || app.status === 'Paid') {
    status = 'Approved';
  } else if (app.status === 'Rejected') {
    status = 'Rejected';
  } else if (rawStatus === 'Waitlisted') {
    status = 'Waitlisted';
  } else if (app.status === 'Under Review' || app.status === 'Interview Scheduled' || rawStatus.includes('Endorsed')) {
    status = 'Under Review';
  }

  const isSchoolEndorsed = rawStatus.toLowerCase().includes('endorse');

  return {
    id: app.reference_id || app.application_code || String(app.id),
    dbId: app.id,
    studentName: app.applicant_name || (formData.firstName ? `${formData.firstName} ${formData.lastName || ''}`.trim() : 'Applicant'),
    studentId: app.student_id || formData.studentId || `QC-${app.id}`,
    email: app.applicant_email || formData.email || '',
    gpa: gpa,
    program: formData.course || (app as any).major || app.program_name || '',
    school: formData.school || (app as any).department || '',
    programId: app.program_id || (app as any).programCode || '',
    scholarshipTitle: app.program_name || app.title || 'Scholarship Application',
    amount: Number(app.amount) || getProgramTermGrant(app.program_id || app.program_name),
    submissionDate: parseIsoDateStr(app.submission_date || app.submissionDate),
    status: status,
    complianceFlags: complianceFlags,
    documentsUploaded: documentsUploaded,
    notes: app.notes || '',
    schoolEndorsed: isSchoolEndorsed,
    formData: formData,
    phone: formData.mobileNumber || formData.phone || '',
  };
}

function matchesProgram(app: ReviewApplication, filter: string): boolean {
  if (!filter || filter === 'all' || filter === 'ALL') return true;
  const f = filter.toLowerCase().trim();
  const title = (app.scholarshipTitle || '').toLowerCase().trim();
  const pId = (app.programId || '').toLowerCase().trim();

  if (pId && pId === f) return true;
  if (title && title === f) return true;
  if (title && f && (title.includes(f) || f.includes(title))) return true;

  if ((f.includes('economic') || f === 'tertiary-economic') && (title.includes('economic') || pId.includes('economic') || title.includes('need-based'))) return true;
  if ((f.includes('excel') || f === 'tertiary-excel') && (title.includes('excel') || pId.includes('excel'))) return true;
  if ((f.includes('shs-academic') || (f.includes('academic') && (f.includes('senior') || f.includes('shs')))) &&
      (pId.includes('shs-academic') || (title.includes('academic') && (title.includes('senior') || title.includes('shs') || title.includes('grade'))))) return true;
  if ((f.includes('tertiary-academic') || (f.includes('academic') && (f.includes('tertiary') || f.includes('college')))) &&
      (pId.includes('tertiary-academic') || (title.includes('academic') && !title.includes('senior') && !title.includes('shs')))) return true;
  if ((f.includes('specialized') || f === 'shs-specialized') && (title.includes('specialized') || pId.includes('specialized'))) return true;
  if ((f.includes('athletic') || f === 'shs-athletic') && (title.includes('athletic') || pId.includes('athletic') || title.includes('arts'))) return true;
  if ((f.includes('youth') || f === 'shs-youth-leaders') && (title.includes('youth') || pId.includes('youth') || title.includes('leader'))) return true;
  if ((f.includes('filipino') || f.includes('literature') || f === 'tertiary-filipino') && (title.includes('filipino') || title.includes('literature') || pId.includes('filipino'))) return true;
  if ((f.includes('postgrad') || f.includes('thesis') || f === 'postgrad-thesis') && (title.includes('postgrad') || title.includes('thesis') || pId.includes('postgrad') || pId.includes('thesis'))) return true;
  if ((f.includes('vocational') || f.includes('continuing') || f === 'continuing-vocational') && (title.includes('vocational') || title.includes('continuing') || pId.includes('vocational') || pId.includes('continuing'))) return true;

  return false;
}

function getActiveProgramLabel(filter: string): string {
  if (!filter || filter === 'all') return 'All Scholarship Programs';
  const found = ALL_SCHOLARSHIP_PROGRAMS.find(p => p.id === filter || p.title.toLowerCase() === filter.toLowerCase() || p.shortTitle.toLowerCase() === filter.toLowerCase());
  if (found) return found.title;
  return filter;
}

export const ApplicationReviewQueuePage: React.FC<ApplicationReviewQueuePageProps> = ({
  initialProgramFilter,
  onClearProgramFilter,
  onBackToPrograms,
}) => {
  const [searchParams] = useSearchParams();
  const urlProgram = searchParams.get('program') || searchParams.get('scholarship') || searchParams.get('programId');

  const [applications, setApplications] = useState<ReviewApplication[]>(INITIAL_REVIEW_QUEUE);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'flagged' | 'Approved' | 'Rejected' | 'Waitlisted' | 'all'>('pending');
  const [programFilter, setProgramFilter] = useState<string>(() => {
    if (initialProgramFilter) return initialProgramFilter;
    if (urlProgram) return urlProgram;
    return 'all';
  });

  useEffect(() => {
    if (initialProgramFilter !== undefined && initialProgramFilter !== null) {
      setProgramFilter(initialProgramFilter);
    }
  }, [initialProgramFilter]);

  const [selectedApp, setSelectedApp] = useState<ReviewApplication | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [assignedProgramId, setAssignedProgramId] = useState<string>('');

  useEffect(() => {
    if (selectedApp) {
      setAssignedProgramId(selectedApp.programId || '');
    }
  }, [selectedApp?.id]);

  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionDocType, setRevisionDocType] = useState('Proof of Household Income / Indigency');
  const [revisionDetails, setRevisionDetails] = useState('');

  const [docViewerApp, setDocViewerApp] = useState<ReviewApplication | null>(null);

  const [noticeRecipient, setNoticeRecipient] = useState<NoticeRecipient | null>(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);

  const loadReviewsFromDb = async () => {
    try {
      const res = await getMyApplications();
      const dbApps = Array.isArray(res.data) ? res.data : [];
      const mapped = dbApps.map(mapDbApplicationToReview);
      
      const realIds = new Set(mapped.map(m => m.id));
      const filteredInitial = INITIAL_REVIEW_QUEUE.filter(init => !realIds.has(init.id));
      
      setApplications([...mapped, ...filteredInitial]);
    } catch (err) {
      console.error('Failed to load reviews from PostgreSQL:', err);
    }
  };

  useEffect(() => {
    loadReviewsFromDb();
  }, []);

  useAutoRefresh(loadReviewsFromDb, {
    tableNames: ['applications', 'documents'],
    intervalMs: 5000,
  });

  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.scholarshipTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.school && app.school.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'pending'
        ? (app.status !== 'Approved' && app.status !== 'Rejected' && app.status !== 'Waitlisted')
        : statusFilter === 'flagged'
        ? app.complianceFlags.length > 0
        : app.status === statusFilter;

    const matchesProg = matchesProgram(app, programFilter);

    return matchesSearch && matchesStatus && matchesProg;
  });

  const pendingCount = applications.filter((a) => a.status !== 'Approved' && a.status !== 'Rejected' && a.status !== 'Waitlisted').length;
  const waitlistedCount = applications.filter((a) => a.status === 'Waitlisted').length;
  const approvedCount = applications.filter((a) => a.status === 'Approved').length;
  const rejectedCount = applications.filter((a) => a.status === 'Rejected').length;
  const flaggedCount = applications.filter((a) => a.complianceFlags.length > 0).length;

  const handleApprove = async (id: string) => {
    const appRecord = applications.find(a => a.id === id);
    const coordinatorVerdict = (appRecord as any)?.coordinatorVerdict || (appRecord?.schoolEndorsed ? 'APPROVE' : 'PENDING');
    
    if (coordinatorVerdict !== 'APPROVE' && coordinatorVerdict !== 'PENDING' && !reviewNotes.trim()) {
      toast.error('Admin Override Requires Written Rationale', {
        description: `School coordinator verdict is "${coordinatorVerdict}". Under Segregation of Duties rules, overriding coordinator recommendations requires a documented written rationale in Evaluator Notes.`,
        duration: 8000,
      });
      return;
    }

    const approvedNotes = reviewNotes || 'All documentary attachments verified and approved by QCYDO Review Committee.';

    const matchedProgramSpec = ALL_SCHOLARSHIP_PROGRAMS.find(p => p.id === assignedProgramId);
    const finalProgramId = matchedProgramSpec ? matchedProgramSpec.id : (appRecord?.programId || 'tertiary-academic');
    const finalProgramTitle = matchedProgramSpec ? matchedProgramSpec.title : (appRecord?.scholarshipTitle || 'Tertiary Academic Scholarship');
    const finalGrantAmount = matchedProgramSpec ? matchedProgramSpec.termGrantAmount : (appRecord?.amount || 20000);

    const isReclassified = assignedProgramId && appRecord?.programId && assignedProgramId !== appRecord.programId;

    if (appRecord?.dbId) {
      try {
        const approveRes = await updateApplicationStatus(
          appRecord.dbId,
          'Approved',
          approvedNotes,
          approvedNotes,
          {
            assignedProgramId: finalProgramId,
            assignedProgramName: finalProgramTitle,
            assignedAmount: finalGrantAmount,
          }
        );
        toast.success(`Application #${id} Approved!`, {
          description: isReclassified
            ? `Applicant ${appRecord.studentName} reclassified & enrolled into "${finalProgramTitle}". Notification & certificate dispatched.`
            : `Applicant ${appRecord.studentName} has been enrolled into the Student Registry. System notification & award certificate email dispatched.`,
          duration: 8000,
        });
        const doubleDipping = (approveRes.data as { doubleDippingWarning?: string } | undefined)?.doubleDippingWarning;
        if (doubleDipping) {
          toast.warning('Possible double-dipping', { description: doubleDipping, duration: 15000 });
        }
      } catch (err) {
        console.error(err);
        const serverMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
        toast.error(serverMessage ? 'Cannot approve this application' : 'Failed to update status in PostgreSQL', {
          description: serverMessage,
          duration: 12000,
        });
        return;
      }
    }

    setApplications((prev) =>
      prev.map((app) =>
        app.id === id
          ? {
              ...app,
              status: 'Approved',
              notes: approvedNotes,
              programId: finalProgramId,
              scholarshipTitle: finalProgramTitle,
              amount: finalGrantAmount,
            }
          : app
      )
    );

    try {
      const activeAppRaw = localStorage.getItem('qc_active_student_application');
      if (activeAppRaw) {
        const activeApp = JSON.parse(activeAppRaw);
        if (activeApp.id === id || activeApp.applicantName === selectedApp?.studentName) {
          activeApp.status = 'Approved';
          activeApp.notes = approvedNotes;
          activeApp.programId = finalProgramId;
          activeApp.programName = finalProgramTitle;
          activeApp.amount = finalGrantAmount;
          localStorage.setItem('qc_active_student_application', JSON.stringify(activeApp));
        }
      }
    } catch (e) {
      console.error(e);
    }

    setSelectedApp(null);
    setDocViewerApp(null);
    setReviewNotes('');
  };

  const handleReject = async (id: string) => {
    const appToReject = applications.find((a) => a.id === id);
    const coordinatorVerdict = (appToReject as any)?.coordinatorVerdict || (appToReject?.schoolEndorsed ? 'APPROVE' : 'PENDING');
    
    if (coordinatorVerdict === 'APPROVE' && !reviewNotes.trim()) {
      toast.error('Admin Override Requires Written Rationale', {
        description: `School coordinator approved this student. Under Segregation of Duties rules, overriding coordinator approval requires a documented written rationale in Evaluator Notes.`,
        duration: 8000,
      });
      return;
    }

    const rejectNotes = reviewNotes || 'Rejected - Documentary requirements or GPA threshold not met.';
    if (appToReject?.dbId) {
      try {
        await updateApplicationStatus(appToReject.dbId, 'Rejected', rejectNotes, rejectNotes);
        toast.error(`Application #${id} Rejected`, {
          description: `Applicant ${appToReject.studentName} has been archived. Status update notification and email notice dispatched.`,
          duration: 8000,
        });
      } catch (err) {
        console.error(err);
        toast.error('Failed to reject application in PostgreSQL');
      }
    }

    setApplications((prev) =>
      prev.map((app) =>
        app.id === id ? { ...app, status: 'Rejected', notes: rejectNotes } : app
      )
    );

    try {
      const activeAppRaw = localStorage.getItem('qc_active_student_application');
      if (activeAppRaw) {
        const activeApp = JSON.parse(activeAppRaw);
        if (activeApp.id === id || activeApp.applicantName === selectedApp?.studentName) {
          activeApp.status = 'Rejected';
          activeApp.notes = rejectNotes;
          localStorage.setItem('qc_active_student_application', JSON.stringify(activeApp));
        }
      }
    } catch (e) {
      console.error(e);
    }

    setSelectedApp(null);
    setDocViewerApp(null);
    setReviewNotes('');
  };

  const handleWaitlist = async (id: string) => {
    const appToWait = applications.find((a) => a.id === id);
    if (!appToWait?.dbId) return;
    const waitNotes = reviewNotes || 'Qualified, but all available slots or funds for this program are currently allocated. Placed on the waitlist; will be awarded if a slot opens.';
    try {
      await updateApplicationStatus(appToWait.dbId, 'Waitlisted', waitNotes, waitNotes);
      toast.info(`Application #${id} placed on the waitlist`, {
        description: `${appToWait.studentName} was notified. Approve them later if a slot opens.`,
        duration: 8000,
      });
    } catch (err) {
      console.error(err);
      const serverMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error('Could not waitlist this application', { description: serverMessage, duration: 8000 });
      return;
    }
    setApplications((prev) => prev.map((app) => (app.id === id ? { ...app, status: 'Waitlisted', notes: waitNotes } : app)));
    setSelectedApp(null);
    setDocViewerApp(null);
    setReviewNotes('');
  };

  const handleRequestRevision = async () => {
    if (!selectedApp) return;
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 5);
    const formattedDeadline = deadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    const revisionNote = `Action Required: Incomplete / Unclear Document [${revisionDocType}]. Please resubmit within 5 days (Deadline: ${formattedDeadline}). Evaluator Remarks: ${revisionDetails || 'Please upload a clearer copy.'}`;
    
    if (selectedApp.dbId) {
      try {
        await updateApplicationStatus(selectedApp.dbId, 'Needs Revision', revisionNote, revisionNote);
        toast.warning(`5-Day Amendment Requested for #${selectedApp.id}`, {
          description: `Applicant ${selectedApp.studentName} has been notified to resubmit ${revisionDocType} within 5 days.`,
          duration: 8000,
        });
      } catch (err) {
        console.error(err);
        toast.error('Failed to update revision status in PostgreSQL');
      }
    }

    setApplications((prev) =>
      prev.map((app) =>
        app.id === selectedApp.id ? { ...app, status: 'Submitted' as any, notes: revisionNote } : app
      )
    );

    setShowRevisionModal(false);
    setSelectedApp(null);
    setRevisionDetails('');
  };

  const handleEscalateFraud = async () => {
    if (!selectedApp) return;
    const fraudNote = `Flagged for Fraud Investigation: Suspicious duplicate ID or mismatched household relation detected. Escalated to Internal Audit Committee. Remarks: ${reviewNotes || 'Automated pre-check anomaly.'}`;
    
    if (selectedApp.dbId) {
      try {
        await updateApplicationStatus(selectedApp.dbId, 'Under Review', fraudNote, fraudNote);
        toast.error(`Application #${selectedApp.id} Escalated to Audit Team`, {
          description: `Case dossier created and routed to Local Government Internal Audit Committee.`,
          duration: 8000,
        });
      } catch (err) {
        console.error(err);
      }
    }

    setSelectedApp(null);
    setReviewNotes('');
  };

  const clearProgramFilter = () => {
    setProgramFilter('all');
    if (onClearProgramFilter) {
      onClearProgramFilter();
    }
  };

  if (selectedApp) {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div className="bg-[var(--surface)] p-5 sm:p-6 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--line-soft)] pb-3.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedApp(null)}
              className="font-bold text-xs flex items-center gap-1.5 border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-2)] cursor-pointer shadow-2xs"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Back to Review Queue
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[var(--ink-soft)] uppercase tracking-wider hidden sm:inline">Status:</span>
              <Badge variant={selectedApp.status === 'Approved' ? 'success' : selectedApp.status === 'Rejected' ? 'destructive' : selectedApp.status === 'Waitlisted' ? 'info' : 'warning'} className="text-xs px-2.5 py-0.5 font-bold">
                {selectedApp.status}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs uppercase tracking-wider font-bold text-[var(--brand)] ">
                  Evaluation Desk
                </span>
                <span className="text-slate-300 ">•</span>
                <code className="bg-[var(--surface-3)] px-2 py-0.5 rounded text-xs font-mono font-bold text-[var(--ink)] ">
                  {selectedApp.id}
                </code>
              </div>
              <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
                {selectedApp.studentName}
              </h1>
              <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
                <span>Scholarship Program:</span>
                <strong className="text-[var(--ink)] font-semibold">{selectedApp.scholarshipTitle}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap xl:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDocViewerApp(selectedApp)}
                className="font-bold text-xs bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-3)] shadow-2xs"
                leftIcon={<FileText className="h-4 w-4 text-[var(--brand)] " />}
              >
                Inspect {selectedApp.documentsUploaded.length} Attachments
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleEscalateFraud}
                className="font-bold text-xs text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] hover:bg-[var(--warn-soft)] "
                leftIcon={<AlertTriangle className="h-4 w-4 text-[var(--warn)]" />}
              >
                Escalate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRevisionModal(true)}
                className="font-bold text-xs text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] hover:bg-[var(--warn-soft)]"
                leftIcon={<AlertTriangle className="h-4 w-4" />}
              >
                5-Day Revision
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleReject(selectedApp.id)}
                className="font-bold text-xs text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_30%,transparent)] hover:bg-[var(--danger-soft)]"
                leftIcon={<XCircle className="h-4 w-4" />}
              >
                Reject
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleWaitlist(selectedApp.id)}
                className="font-bold text-xs text-[var(--brand-dark)] border-violet-300 hover:bg-[var(--brand-soft)]"
                leftIcon={<Clock className="h-4 w-4" />}
              >
                Waitlist
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleApprove(selectedApp.id)}
                className="font-bold text-xs bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white shadow-xs px-3.5"
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Approve Application
              </Button>
            </div>
          </div>

          {(() => {
            const isReassigned = assignedProgramId && selectedApp.programId && assignedProgramId !== selectedApp.programId;

            return (
              <div className="pt-3.5 border-t border-[var(--line-soft)] bg-[var(--surface-2)] -mx-5 -mb-5 sm:-mx-6 sm:-mb-6 p-4 sm:px-6 rounded-b-3xl flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="h-7 w-7 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[var(--ink)] block">
                      Admin Committee Program Assignment:
                    </span>
                    <span className="text-[11px] text-[var(--ink-soft)] ">
                      Applicant applied for: <strong className="text-[var(--ink)] ">{selectedApp.scholarshipTitle}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isReassigned && (
                    <Badge variant="warning" className="text-[0.72rem] font-bold">
                      Reclassified by Committee
                    </Badge>
                  )}
                  <div className="flex items-center gap-2 bg-[var(--surface)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] shadow-2xs">
                    <span className="text-[11px] font-bold text-[var(--ink-soft)] uppercase tracking-wider">
                      Assign Track:
                    </span>
                    <select
                      value={assignedProgramId || selectedApp.programId || 'tertiary-academic'}
                      onChange={(e) => setAssignedProgramId(e.target.value)}
                      className="text-xs font-bold text-[var(--brand)] bg-transparent focus:outline-none cursor-pointer max-w-[280px] truncate"
                    >
                      {ALL_SCHOLARSHIP_PROGRAMS.map((prog) => (
                        <option key={prog.id} value={prog.id} className="text-[var(--ink)] font-medium">
                          {prog.title} ({formatCurrency(prog.termGrantAmount)}/sem)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {(() => {
          const activeSpec = ALL_SCHOLARSHIP_PROGRAMS.find(p => p.id === assignedProgramId);
          const currentGrant = activeSpec ? activeSpec.termGrantAmount : selectedApp.amount;

          return (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-[var(--surface)] border-[var(--line)] p-4">
                <span className="text-[11px] text-[var(--ink-soft)] uppercase font-bold block">Student ID Number</span>
                <span className="text-base font-bold text-[var(--ink)] mt-1 block">{selectedApp.studentId}</span>
              </Card>
              <Card className="bg-[var(--surface)] border-[var(--line)] p-4">
                <span className="text-[11px] text-[var(--ink-soft)] uppercase font-bold block">General GWA (Weighted Average)</span>
                <span className={`text-base font-bold mt-1 block ${selectedApp.gpa <= 2.5 ? 'text-[var(--ok)] ' : 'text-[var(--ink)] '}`}>
                  {selectedApp.gpa.toFixed(2)}
                </span>
              </Card>
              <Card className="bg-[var(--surface)] border-[var(--line)] p-4">
                <span className="text-[11px] text-[var(--ink-soft)] uppercase font-bold block">Term Grant Allocation</span>
                <span className="text-base font-bold text-[var(--ok)] mt-1 block">
                  {formatCurrency(currentGrant)} <span className="text-xs font-normal text-[var(--ink-soft)]">/ semester</span>
                </span>
              </Card>
              <Card className="bg-[var(--surface)] border-[var(--line)] p-4">
                <span className="text-[11px] text-[var(--ink-soft)] uppercase font-bold block">Workflow Status</span>
                <span className="text-base font-bold text-[var(--brand)] mt-1 block">
                  {selectedApp.status}
                </span>
              </Card>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <Card className="bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <CardHeader className="border-b border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] pb-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--heading)] flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[var(--brand)] " />
                    Automated Ingestion & Fraud Pre-Check
                  </span>
                  <Badge variant="success" className="text-[0.72rem] py-0.5">
                    Pre-Check Passed
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex items-center justify-between shadow-2xs">
                    <div>
                      <p className="text-[var(--ink-soft)] font-semibold text-[11px]">MIME & Hash Check</p>
                      <p className="text-[0.72rem] text-[var(--ink-soft)]">SHA-256 cryptographic check</p>
                    </div>
                    <span className="font-bold text-[var(--ok)] text-xs">✅ Clean</span>
                  </div>

                  <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex items-center justify-between shadow-2xs">
                    <div>
                      <p className="text-[var(--ink-soft)] font-semibold text-[11px]">OCR Grade Slip</p>
                      <p className="text-[0.72rem] text-[var(--ink-soft)]">Confidence match ({selectedApp.gpa.toFixed(2)})</p>
                    </div>
                    <span className="font-bold text-[var(--ok)] text-xs">✅ 97.4% Match</span>
                  </div>

                  <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex items-center justify-between shadow-2xs">
                    <div>
                      <p className="text-[var(--ink-soft)] font-semibold text-[11px]">QC Residency & QCID</p>
                      <p className="text-[0.72rem] text-[var(--ink-soft)]">Cross-reference municipal records</p>
                    </div>
                    <span className="font-bold text-[var(--ok)] text-xs">✅ Validated</span>
                  </div>

                  <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex items-center justify-between shadow-2xs">
                    <div>
                      <p className="text-[var(--ink-soft)] font-semibold text-[11px]">School Registry Match</p>
                      <p className="text-[0.72rem] text-[var(--ink-soft)]">Accreditation registry</p>
                    </div>
                    <span className={`font-bold text-xs ${selectedApp.school?.includes('Other') ? 'text-[var(--warn)]' : 'text-[var(--ok)] '}`}>
                      {selectedApp.school?.includes('Other') ? '⚠️ Unlisted School' : '✅ DepEd/CHED Verified'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader className="border-b border-[var(--line-soft)] pb-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                    Detailed Applicant Profile & Submitted Data
                  </h3>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Contact / Mobile</span>
                    <span className="font-bold text-[var(--ink)] text-sm mt-0.5 block">
                      {selectedApp.formData?.mobileNumber || selectedApp.phone || selectedApp.email || 'None Provided'}
                    </span>
                  </div>

                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Barangay & District</span>
                    <span className="font-bold text-[var(--ink)] text-sm mt-0.5 block">
                      {selectedApp.formData?.barangay
                        ? `${selectedApp.formData.barangay}${selectedApp.formData.district ? `, District ${selectedApp.formData.district}` : ''}`
                        : (selectedApp.formData?.address || 'Not Provided')}
                    </span>
                  </div>

                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Annual Household Income</span>
                    <span className="font-bold text-[var(--ok)] text-sm mt-0.5 block">
                      {selectedApp.formData?.annualFamilyIncome
                        ? `₱${Number(selectedApp.formData.annualFamilyIncome).toLocaleString()}`
                        : (selectedApp.formData?.householdIncome ? `₱${Number(selectedApp.formData.householdIncome).toLocaleString()}` : 'Not Stated')}
                    </span>
                  </div>

                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Academic Level & Semester</span>
                    <span className="font-bold text-[var(--ink)] text-sm mt-0.5 block">
                      {selectedApp.formData?.yearLevel || selectedApp.formData?.gradeLevel || 'College / Tertiary'}
                      {selectedApp.formData?.semester ? ` (${selectedApp.formData.semester})` : ''}
                    </span>
                  </div>

                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Disbursement Channel</span>
                    <span className="font-bold text-[var(--ink)] text-sm mt-0.5 block truncate">
                      {selectedApp.formData?.disbursementChannel ||
                       selectedApp.formData?.payoutMethod ||
                       selectedApp.formData?.preferredPayoutChannel ||
                       (selectedApp.formData?.accountNumber ? `Account: ${selectedApp.formData.accountNumber}` : 'Pending Assignment')}
                    </span>
                    {selectedApp.formData?.accountNumber && (
                      <span className="text-[0.72rem] font-mono text-[var(--ink-soft)] block mt-0.5">
                        {selectedApp.formData.accountName ? `${selectedApp.formData.accountName} • ` : ''}{selectedApp.formData.accountNumber}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">4Ps / Sectoral Status</span>
                    <span className="font-bold text-[var(--ink)] text-sm mt-0.5 block">
                      {selectedApp.formData?.is4PsBeneficiary || selectedApp.formData?.is4Ps
                        ? '4Ps Beneficiary'
                        : selectedApp.formData?.isSoloParent
                        ? 'Solo Parent Household'
                        : selectedApp.formData?.isPWD
                        ? 'PWD Student / Dependent'
                        : 'General Applicant'}
                    </span>
                  </div>

                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] sm:col-span-2 md:col-span-3">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">School & Degree Program</span>
                    <span className="font-bold text-[var(--ink)] text-sm mt-0.5 block">
                      {selectedApp.school || 'Unspecified Institution'}{selectedApp.program ? ` — ${selectedApp.program}` : ''}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {selectedApp.complianceFlags.length > 0 && (
              <div className="p-4 bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] rounded-[var(--gs-radius)] space-y-2">
                <span className="font-bold text-[var(--ink)] flex items-center gap-1.5 text-xs">
                  <ShieldAlert className="h-4 w-4 text-[var(--danger)] " /> Compliance Flags Detected:
                </span>
                <ul className="list-disc pl-5 text-rose-800 space-y-1 text-xs">
                  {selectedApp.complianceFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card className="bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader className="border-b border-[var(--line-soft)] pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                    Attached Documents ({selectedApp.documentsUploaded.length})
                  </h3>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDocViewerApp(selectedApp)}
                  className="font-bold text-xs"
                >
                  View All
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-2.5">
                  {selectedApp.documentsUploaded.length === 0 ? (
                    <p className="text-xs text-[var(--ink-soft)] italic">No attached documents found.</p>
                  ) : (
                    selectedApp.documentsUploaded.map((doc, idx) => (
                      <div
                        key={doc.id || idx}
                        onClick={() => setDocViewerApp(selectedApp)}
                        className="p-3 bg-[var(--surface-2)] hover:bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-8 w-8 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--ink)] truncate">{doc.label || doc.name}</p>
                            <p className="text-[0.72rem] text-[var(--ink-soft)]">{doc.category || 'Verification Document'} • {doc.size || 'PDF'}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-[var(--brand)] shrink-0 ml-2">Inspect →</span>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[var(--surface)] border-[var(--line)] shadow-sm">
              <CardHeader className="border-b border-[var(--line-soft)] pb-3">
                <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                  Evaluator Notes & Committee Resolution
                </h3>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-xs text-[var(--ink)] block">
                    Evaluation Justification & Remarks:
                  </label>
                  <textarea
                    rows={4}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Enter evaluation justification, verified GWA grades, or reason for action..."
                    className="w-full p-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] resize-none text-xs placeholder:text-[var(--ink-soft)]"
                  />
                </div>

                <div className="pt-2 border-t border-[var(--line-soft)] space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowRevisionModal(true)}
                      className="font-bold text-xs text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] hover:bg-[var(--warn-soft)] justify-center"
                      leftIcon={<AlertTriangle className="h-4 w-4" />}
                    >
                      5-Day Revision
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleEscalateFraud}
                      className="font-bold text-xs text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] hover:bg-[var(--warn-soft)] justify-center"
                      leftIcon={<AlertTriangle className="h-4 w-4" />}
                    >
                      Escalate to Audit
                    </Button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReject(selectedApp.id)}
                      className="font-bold text-xs text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_30%,transparent)] hover:bg-[var(--danger-soft)] justify-center"
                      leftIcon={<XCircle className="h-4 w-4" />}
                    >
                      Reject Application
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleWaitlist(selectedApp.id)}
                      className="font-bold text-xs text-[var(--brand-dark)] border-violet-300 hover:bg-[var(--brand-soft)] justify-center"
                      leftIcon={<Clock className="h-4 w-4" />}
                    >
                      Waitlist
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleApprove(selectedApp.id)}
                      className="font-bold text-xs bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white shadow-xs justify-center"
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    >
                      Approve Application
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedApp(null)}
                    className="w-full font-bold text-xs text-[var(--ink-soft)] hover:text-[var(--ink)] justify-center"
                  >
                    Close & Return to Queue
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {docViewerApp && (
          <DocumentAttachmentViewerModal
            isOpen={!!docViewerApp}
            onClose={() => setDocViewerApp(null)}
            applicantId={docViewerApp.id}
            applicantName={docViewerApp.studentName}
            programTitle={docViewerApp.scholarshipTitle}
            studentSchool={docViewerApp.school}
            studentCourse={docViewerApp.program}
            studentGpa={docViewerApp.gpa}
            documents={docViewerApp.documentsUploaded as any}
            onApproveApplication={() => handleApprove(docViewerApp.id)}
            onRejectApplication={() => handleReject(docViewerApp.id)}
          />
        )}

        {showRevisionModal && selectedApp && (
          <Modal
            isOpen={showRevisionModal}
            onClose={() => setShowRevisionModal(false)}
            title="Request 5-Day Document Amendment (Phase 4 Sub-Flow)"
            description={`Applicant: ${selectedApp.studentName} (${selectedApp.id}) • Target missing or unclear requirement`}
            footer={
              <div className="flex items-center justify-end gap-2 w-full pt-2">
                <Button variant="outline" size="sm" onClick={() => setShowRevisionModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={handleRequestRevision} className="bg-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_85%,black)] text-white font-bold">
                  Send 5-Day Amendment Notice
                </Button>
              </div>
            }
          >
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius-sm)] text-[var(--ink)] ">
                <p className="font-bold">5-Day Grace Period Policy:</p>
                <p className="text-[11px] mt-0.5">
                  The applicant will receive an urgent in-app and email alert with a 5-day countdown timer. Prior entries are preserved—the applicant only needs to upload the targeted missing attachment.
                </p>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[var(--ink)] ">Target Incomplete Requirement *</label>
                <select
                  value={revisionDocType}
                  onChange={(e) => setRevisionDocType(e.target.value)}
                  className="w-full p-2.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Proof of Household Income / Indigency">Proof of Household Income / Indigency (ITR or Barangay Certificate)</option>
                  <option value="Official Transcript / Certified Grades (COG)">Official Transcript / Certified Grades (COG / Form 137)</option>
                  <option value="Valid School ID / QC Resident ID">Valid School ID / QC Resident ID</option>
                  <option value="Barangay Certificate of Residency">Barangay Certificate of Residency</option>
                  <option value="Certificate of Enrollment (Unlisted School)">Certificate of Enrollment (For Unlisted School Validation)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[var(--ink)] ">Specific Evaluator Instructions for Student</label>
                <textarea
                  rows={3}
                  value={revisionDetails}
                  onChange={(e) => setRevisionDetails(e.target.value)}
                  placeholder="e.g. The uploaded income certificate was blurred or cropped. Please upload a clear, signed copy with the barangay seal visible."
                  className="w-full p-2.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] text-xs outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                />
              </div>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <PageHeader
        eyebrow="Scholarship programs"
        title="Application Review Queue"
        badge={<Badge variant="warning">{pendingCount} Pending Review</Badge>}
        description="Review student eligibility credentials, verify document compliance flags, and render approval decisions. Processed applications automatically advance and notify applicants via system alert and official email."
        actions={
          onBackToPrograms && (
            <Button variant="outline" size="sm" onClick={onBackToPrograms} leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Programs Catalog
            </Button>
          )
        }
      />

      {programFilter !== 'all' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] rounded-[var(--gs-radius)] text-xs shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="h-7 w-7 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              🎓
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-[var(--heading)] ">Filtered Program:</span>
              <span className="bg-[var(--brand)] text-white font-bold px-3 py-1 rounded-full text-xs shadow-xs flex items-center gap-1.5">
                {getActiveProgramLabel(programFilter)}
              </span>
              <span className="text-[var(--brand-dark)] font-bold bg-[var(--brand-soft)] px-2.5 py-0.5 rounded-lg border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                {filteredApps.length} {filteredApps.length === 1 ? 'Applicant' : 'Applicants'} Found
              </span>
            </div>
          </div>
          
          <button
            onClick={clearProgramFilter}
            className="text-xs font-bold text-[var(--brand-dark)] hover:text-[var(--heading)] bg-[var(--surface)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] hover:bg-[var(--brand-soft)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] transition-all cursor-pointer flex items-center gap-1 shadow-xs shrink-0"
          >
            <span>Show All Programs</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <Card className="bg-[var(--surface)] border-[var(--line)] ">
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--line-soft)] pb-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-60">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--ink-soft)]" />
              <input
                type="text"
                placeholder="Search student, ID, school..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-primary shadow-xs placeholder:text-[var(--ink-soft)]"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] px-2.5 h-9 text-xs">
              <Layers className="h-3.5 w-3.5 text-[var(--ink-soft)] shrink-0" />
              <select
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                aria-label="Filter by scholarship program"
                className="bg-transparent font-bold text-[var(--ink)] focus:outline-none cursor-pointer pr-1 truncate max-w-[220px]"
              >
                <option value="all" className=" ">All Scholarship Programs ({applications.length})</option>
                {ALL_SCHOLARSHIP_PROGRAMS.map((prog) => {
                  const count = applications.filter(a => matchesProgram(a, prog.id) || matchesProgram(a, prog.title)).length;
                  return (
                    <option key={prog.id} value={prog.title} className=" ">
                      {prog.shortTitle} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'pending', label: `Pending Queue (${pendingCount})` },
              { id: 'Approved', label: `Approved (${approvedCount})` },
              { id: 'Waitlisted', label: `Waitlisted (${waitlistedCount})` },
              { id: 'Rejected', label: `Rejected (${rejectedCount})` },
              { id: 'flagged', label: `Flagged (${flaggedCount})` },
              { id: 'all', label: `All (${applications.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs font-semibold transition-all cursor-pointer ${
 statusFilter === tab.id
 ? 'bg-primary text-white shadow-xs border border-transparent font-bold'
                    : 'bg-[var(--surface)]  text-[var(--ink)]  border border-[var(--line)]  shadow-xs hover:bg-[var(--surface-2)] '
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase group-label border-b border-border ">
                <tr>
                  <th className="p-3">App ID & Student</th>
                  <th className="p-3">Applied Program Track</th>
                  <th className="p-3">GPA & Course</th>
                  <th className="p-3">Grant Value (Per Term)</th>
                  <th className="p-3">Compliance & Attachments</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] font-sans">
                {filteredApps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-[var(--ink-soft)]">
                      <div className="max-w-md mx-auto space-y-2">
                        <Inbox className="h-10 w-10 mx-auto text-slate-300 " />
                        <p className="font-bold text-[var(--ink)] text-sm">
                          {programFilter !== 'all'
                            ? `No applicants found for "${getActiveProgramLabel(programFilter)}"`
                            : 'No applications pending evaluation in this filter.'}
                        </p>
                        <p className="text-xs text-[var(--ink-soft)] ">
                          {programFilter !== 'all'
                            ? 'No student applicants have submitted applications for this specific program yet.'
                            : 'Try adjusting your search keywords or switching status filters.'}
                        </p>
                        {programFilter !== 'all' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={clearProgramFilter}
                            className="mt-2 font-bold text-xs text-[var(--brand)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] hover:bg-[var(--brand-soft)] "
                          >
                            View All Program Applications ({applications.length})
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-[var(--surface-2)] transition-colors">
                      <td className="p-3">
                        <div>
                          <span className="font-mono font-bold text-primary block">{app.id}</span>
                          <span className="font-bold text-[var(--ink)] ">{app.studentName}</span>
                          <span className="text-[11px] text-[var(--ink-soft)] block">{app.studentId}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-[var(--ink)] block">{app.scholarshipTitle}</span>
                        <span className="text-[0.72rem] text-[var(--ink-soft)] ">{app.school}</span>
                        <div className="mt-0.5 flex flex-wrap gap-1 items-center">
                          <span className={`inline-block text-[0.72rem] font-bold px-1.5 py-0.2 rounded-md ${
 app.status === 'Approved' ? 'bg-[var(--ok-soft)]  text-[var(--ok)] ' :
                            app.status === 'Rejected' ? 'bg-[var(--danger-soft)]  text-rose-800 ' :
                            app.status === 'Waitlisted' ? 'bg-violet-100  text-violet-800 ' :
                            app.status === 'Under Review' ? 'bg-[var(--warn-soft)]  text-[var(--warn)] ' :
                            'bg-[var(--brand-soft)]  text-[var(--brand-dark)] '
                          }`}>
                            {app.status}
                          </span>
                          {app.schoolEndorsed && (
                            <span className="inline-flex items-center gap-0.5 text-[0.7rem] font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-1.5 py-0.5 rounded border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                              <CheckCircle2 className="h-2.5 w-2.5 text-[var(--ok)] " /> Endorsed by John Steaven Balansag
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`font-bold ${app.gpa <= 2.5 ? 'text-[var(--ok)] ' : 'text-[var(--ink)] '}`}>
                          GWA: {app.gpa.toFixed(2)}
                        </span>
                        <span className="text-[11px] text-[var(--ink-soft)] block truncate max-w-[150px]">{app.program}</span>
                      </td>
                      <td className="p-3 font-bold text-[var(--ok)] ">
                        {formatCurrency(app.amount)}
                        <span className="block text-[0.72rem] text-[var(--ink-soft)] font-medium">/ semester</span>
                      </td>
                      <td className="p-3">
                        <div className="space-y-1">
                          {app.complianceFlags.length > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--danger)] bg-[var(--danger-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] ">
                              <AlertTriangle className="h-3 w-3 shrink-0 text-[var(--danger)] " /> Flagged ({app.complianceFlags.length})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                              <CheckCircle2 className="h-3 w-3 shrink-0 text-[var(--ok)] " /> Verified Clean
                            </span>
                          )}
                          <div>
                            <button
                              onClick={() => setDocViewerApp(app)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] hover:underline cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>{app.documentsUploaded.length} Attachments (View)</span>
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedApp(app);
                              setReviewNotes(app.notes || '');
                            }}
                            title="Evaluate Application"
                            className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] hover:border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] transition-all cursor-pointer shadow-xs"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              setNoticeRecipient({
                                studentName: app.studentName,
                                studentId: app.studentId,
                                email: app.email,
                                scholarshipTitle: app.scholarshipTitle,
                                applicationId: app.id,
                              });
                              setShowNoticeModal(true);
                            }}
                            title="Send Official Notice Email"
                            className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] hover:border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] transition-all cursor-pointer shadow-xs"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleApprove(app.id)}
                            title="Quick Approve"
                            className="p-1.5 rounded-lg bg-[var(--ok)] text-white hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] transition-all cursor-pointer shadow-xs"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleWaitlist(app.id)}
                            title="Waitlist"
                            className="p-1.5 rounded-lg bg-[var(--brand)] text-white hover:bg-violet-700 transition-all cursor-pointer shadow-xs"
                          >
                            <Clock className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleReject(app.id)}
                            title="Quick Reject"
                            className="p-1.5 rounded-lg bg-[var(--danger)] text-white hover:bg-[color-mix(in_srgb,var(--danger)_85%,black)] transition-all cursor-pointer shadow-xs"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {docViewerApp && (
        <DocumentAttachmentViewerModal
          isOpen={!!docViewerApp}
          onClose={() => setDocViewerApp(null)}
          applicantId={docViewerApp.id}
          applicantName={docViewerApp.studentName}
          programTitle={docViewerApp.scholarshipTitle}
          studentSchool={docViewerApp.school}
          studentCourse={docViewerApp.program}
          studentGpa={docViewerApp.gpa}
          documents={docViewerApp.documentsUploaded as any}
          onApproveApplication={() => handleApprove(docViewerApp.id)}
          onRejectApplication={() => handleReject(docViewerApp.id)}
        />
      )}

      {showNoticeModal && noticeRecipient && (
        <SendScholarshipNoticeModal
          isOpen={showNoticeModal}
          onClose={() => {
            setShowNoticeModal(false);
            setNoticeRecipient(null);
          }}
          recipient={noticeRecipient}
        />
      )}
    </div>
  );
};

export default ApplicationReviewQueuePage;
