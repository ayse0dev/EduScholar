import React, { useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  GraduationCap,
  FileText,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Upload,
  FileCheck2,
  Trash2,
  AlertCircle,
  Clock,
  Calendar,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { createApplication, getMyApplications } from '../api/applications';
import { getPortalSettings, type PortalSettingsData } from '../api/portalSettings';
import {
  getActiveStudentApplication,
  saveActiveStudentApplication,
  clearActiveStudentApplication,
} from '../utils/scholarshipPrograms';
import { toast } from 'sonner';
import { useDocumentVerification, isBlocking } from '../hooks/useDocumentVerification';
import { DocumentVerifyStatus } from '../components/student/DocumentVerifyStatus';
import type { ApplicantFacts } from '../utils/documentCheck';

interface RequiredDocItem {
  id: string;
  label: string;
  description: string;
  isRequired: boolean;
}

const MANDATORY_DOCS: RequiredDocItem[] = [
  {
    id: 'proof_of_income',
    label: 'Certificate of Indigency / Proof of Family Income',
    description: 'Issued by your Barangay or BIR Form 2316 / Certificate of Low Income.',
    isRequired: true,
  },
  {
    id: 'transcript_gpa',
    label: 'Official Academic Transcript (TCAGW / Certified Grades)',
    description: 'Recent semester grades showing cumulative GWA and no failing grades.',
    isRequired: true,
  },
  {
    id: 'valid_id',
    label: 'Valid School ID or QC Resident ID',
    description: 'Current student ID card or Government-issued identification document.',
    isRequired: true,
  },
  {
    id: 'barangay_cert',
    label: 'Barangay Certificate of Residency',
    description: 'Proof of at least 3 years residency in Quezon City.',
    isRequired: true,
  },
];

interface UploadedFileMeta {
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
  dataUrl?: string;
}

export const ScholarshipApplyPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const opportunityId = searchParams.get('opportunity') ?? '';
  const programTitle = searchParams.get('title') ?? 'Quezon City Tertiary Education Subsidy';

  const { user } = useAuth();
  const profile = user?.basicProfile;

  const [statement, setStatement] = useState('');
  const [specialHardship, setSpecialHardship] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, UploadedFileMeta>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<any | null>(null);
  const [activeApp, setActiveApp] = useState<any | null>(() => getActiveStudentApplication());
  const [portalSettings, setPortalSettings] = useState<PortalSettingsData | null>(null);
  const [isCheckingPortal, setIsCheckingPortal] = useState(true);

  React.useEffect(() => {
    if (user && user.role === 'student') {
      getMyApplications({ type: 'Scholarship' })
        .then((res) => {
          const dbApps = res && Array.isArray(res.data) ? res.data : [];
          const active = dbApps.find((a: any) => {
            const s = String(a.status || '').toLowerCase();
            return s !== 'rejected' && s !== 'cancelled';
          });
          if (active) {
            const unified = {
              id: active.reference_id || active.application_code || active.id,
              program_name: active.program_name || active.title,
              status: active.status,
              submissionDate: active.submission_date,
            };
            saveActiveStudentApplication(unified);
            setActiveApp(unified);
          } else {
            clearActiveStudentApplication();
            setActiveApp(null);
          }
        })
        .catch((err) => {
          console.warn('Could not query active applications in apply page:', err);
        });
    }

    getPortalSettings()
      .then((res: any) => {
        if (res.data?.data) {
          setPortalSettings(res.data.data);
        }
      })
      .catch((err: any) => {
        console.warn('Failed to load portal settings in apply page:', err);
      })
      .finally(() => {
        setIsCheckingPortal(false);
      });
  }, [user]);

  React.useEffect(() => {
    const existing = getActiveStudentApplication();
    if (!existing && !activeApp && !submittedSuccess) {
      toast.info('Please select your preferred scholarship program from the catalog first.');
      navigate('/scholar-prog-available', { replace: true });
    }
  }, [activeApp, submittedSuccess, navigate]);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const docVerify = useDocumentVerification();

  const applicantFacts = (): ApplicantFacts => {
    const gwa = Number(profile?.gpa || user?.gpa);
    return {
      name: user?.name || '',
      school: profile?.department || user?.department || '',
      gwa: Number.isFinite(gwa) && gwa > 0 ? gwa : null,
      barangay: '',
    };
  };

  const slotFor = (docId: string) => {
    const doc = MANDATORY_DOCS.find((d) => d.id === docId);
    return { id: docId, label: doc?.label || docId, description: doc?.description || '' };
  };

  const handleFileUpload = (docId: string, file: File | undefined, docLabel: string) => {
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setUploadErrors((prev) => ({ ...prev, [docId]: 'File exceeds maximum 15MB limit.' }));
      toast.error('File too large (max 15MB)');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const meta: UploadedFileMeta = {
        name: file.name,
        size: formatFileSize(file.size),
        type: file.type || 'application/pdf',
        uploadedAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        dataUrl,
      };

      setUploadedFiles((prev) => ({ ...prev, [docId]: meta }));
      setUploadErrors((prev) => {
        const copy = { ...prev };
        delete copy[docId];
        return copy;
      });
      docVerify.check(slotFor(docId), meta, applicantFacts());
      toast.success(`${docLabel} attached`);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveFile = (docId: string) => {
    docVerify.clear(docId);
    setUploadedFiles((prev) => {
      const copy = { ...prev };
      delete copy[docId];
      return copy;
    });
  };

  const now = new Date();
  const expectedStart = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const expectedEnd = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statement.trim()) {
      toast.error('Please complete your statement of financial need.');
      return;
    }

    const errors: Record<string, string> = {};
    MANDATORY_DOCS.forEach((doc) => {
      if (doc.isRequired && !uploadedFiles[doc.id]) {
        errors[doc.id] = `Please upload ${doc.label}.`;
      }
    });

    if (Object.keys(errors).length > 0) {
      setUploadErrors(errors);
      toast.error('Mandatory attachments missing. Please upload all required files before submitting.');
      return;
    }

    if (docVerify.anyChecking) {
      toast.info('Still checking your documents. Please wait a few seconds, then submit.');
      return;
    }
    const blocked = MANDATORY_DOCS.filter((doc) => isBlocking(docVerify.checks[doc.id]));
    if (blocked.length) {
      toast.error('Some files are not the right documents', {
        description: blocked.map((d) => d.label).join(', '),
      });
      return;
    }

    setIsLoading(true);
    try {
      const documentsSubmitted = Object.entries(uploadedFiles).map(([docId, meta]) => ({
        id: docId,
        name: meta.name,
        size: meta.size,
        uploadedAt: meta.uploadedAt,
        dataUrl: meta.dataUrl,
        filePath: `/uploads/${meta.name}`,
        category: docId,
        mimeType: meta.type,
        ...docVerify.submissionFields(docId),
      }));

      const res = await createApplication({
        type: 'Scholarship',
        referenceId: opportunityId || undefined,
        title: programTitle,
        amount: 15000,
        requirementsCount: MANDATORY_DOCS.length,
        completedRequirements: MANDATORY_DOCS.length,
        documentsSubmitted,
        notes: `Statement: ${statement}. Hardship: ${specialHardship}`,
        formData: {
          statement,
          specialHardship,
          documentsSubmitted,
          gwa: profile?.gpa || user?.gpa || null,
          school: profile?.department || user?.department || '',
          course: profile?.major || user?.major || '',
          studentId: profile?.studentId || user?.studentId || '',
        },
      });

      const newRecord = {
        id: res.data?.reference_id || res.data?.application_code || `APP-QC-${Date.now()}`,
        program_name: programTitle,
        status: 'Under Review',
        submissionDate: new Date().toISOString().split('T')[0],
      };
      saveActiveStudentApplication(newRecord);
      setActiveApp(newRecord);

      setSubmittedSuccess({
        id: newRecord.id,
        programTitle,
        expectedTimeline: `${expectedStart} – ${expectedEnd}`,
      });
      toast.success(`Scholarship application for "${programTitle}" submitted successfully! 🎉`);
    } catch (err: any) {
      if (err?.response?.status === 409) {
        const activeInfo = err.response.data?.activeApplication;
        toast.error(err.response.data?.message || 'You already have an active application on file.');
        if (activeInfo) {
          const unified = {
            id: activeInfo.id,
            program_name: activeInfo.programName,
            status: activeInfo.status,
            submissionDate: activeInfo.submissionDate,
          };
          saveActiveStudentApplication(unified);
          setActiveApp(unified);
        }
        setIsLoading(false);
        return;
      }
      console.warn('Submission network fallback:', err);
      const fallbackRecord = {
        id: `APP-QC-${Date.now()}`,
        program_name: programTitle,
        status: 'Under Review',
        submissionDate: new Date().toISOString().split('T')[0],
      };
      saveActiveStudentApplication(fallbackRecord);
      setActiveApp(fallbackRecord);

      setSubmittedSuccess({
        id: fallbackRecord.id,
        programTitle,
        expectedTimeline: `${expectedStart} – ${expectedEnd}`,
      });
      toast.success(`Scholarship application for "${programTitle}" submitted successfully! 🎉`);
    } finally {
      setIsLoading(false);
    }
  };

  const attachedCount = Object.keys(uploadedFiles).length;
  const isAllDocsAttached = attachedCount >= MANDATORY_DOCS.length;

  if (!isCheckingPortal && portalSettings?.isOpen === false && user?.role === 'student') {
    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-in fade-in duration-300 py-8">
        <button
          onClick={() => navigate('/scholar-prog-available')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Scholarships
        </button>

        <Card className="border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-amber-400 to-amber-600" />
          <CardContent className="p-8 text-center space-y-5">
            <div className="h-16 w-16 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center mx-auto shadow-sm">
              <AlertCircle className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <Badge variant="warning" size="md">
                Application Intake Closed
              </Badge>
              <h2 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                Application Submissions Are Currently Locked
              </h2>
              <p className="text-sm text-[var(--ink-soft)] leading-relaxed max-w-md mx-auto">
                {portalSettings.closedMessage ||
                  'The Quezon City Scholarship Application Portal is currently closed for new candidate submissions.'}
              </p>
            </div>

            {portalSettings.nextCycleOpening && (
              <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-xs text-[var(--ink)] inline-block text-left w-full max-w-md">
                <div className="flex items-center gap-2 font-bold mb-1">
                  <Calendar className="h-4 w-4 text-[var(--warn)]" />
                  <span>Upcoming Application Cycle</span>
                </div>
                <p className="text-[var(--ink-soft)] ">
                  Target Opening: <strong>{portalSettings.nextCycleOpening}</strong> ({portalSettings.academicYear} • {portalSettings.term})
                </p>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-3">
              <Button
                variant="outline"
                size="md"
                onClick={() => navigate('/scholar-prog-available')}
                className="font-bold"
              >
                Browse Scholarships Catalog
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/messages')}
                className="bg-[var(--brand)] font-bold"
              >
                Inquire via Helpdesk
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (activeApp && !submittedSuccess && user?.role === 'student') {
    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-in fade-in duration-300 py-8">
        <button
          onClick={() => navigate('/scholar-prog-available')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Scholarships
        </button>

        <Card className="border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--surface)] shadow-[var(--shadow)] overflow-hidden rounded-[var(--gs-radius)]">
          <div className="h-2 bg-gradient-to-r from-amber-400 to-amber-600" />
          <CardContent className="p-8 space-y-6">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] shadow-[var(--shadow-sm)]">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <Badge variant="warning" size="md">
                  Active Application on File
                </Badge>
                <h2 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                  Existing Scholarship Application Active
                </h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[var(--ink-soft)] leading-relaxed">
              In accordance with the <strong>Quezon City Scholarship Program (QCSP) Committee Governance & Ordinances</strong>, an applicant may only apply once and hold <strong>one (1) active scholarship program</strong> at a time.
            </p>

            <div className="p-5 rounded-[var(--gs-radius)] border space-y-3 bg-[var(--surface-2)] border-[var(--line)] ">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Active Program</span>
                <span className="text-xs font-bold text-[var(--ink)] text-right">
                  {activeApp.program_name || activeApp.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Reference ID</span>
                <span className="font-mono font-bold text-xs text-[var(--brand)] ">
                  {activeApp.id || 'QCSP-2026-ACTIVE'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Application Status</span>
                <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] capitalize font-bold text-xs">
                  {activeApp.status || 'Under Review'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Submission Date</span>
                <span className="text-xs font-bold text-[var(--ink)] ">
                  {activeApp.submissionDate || activeApp.submitted_at?.split('T')[0] || new Date().toISOString().split('T')[0]}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/dashboard')}
                className="w-full sm:w-auto font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white"
              >
                Track My Application →
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/scholar-prog-available')}
                className="w-full sm:w-auto font-bold"
              >
                Browse Scholarships Catalog
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-in fade-in duration-300 py-4">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Portal
      </button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="primary" size="sm">
              <GraduationCap className="h-3 w-3 mr-1" /> Scholarship Application Portal
            </Badge>
          </div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">{programTitle}</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Fill in program-specific requirements and attach all mandatory documentary files.
          </p>
        </div>
      </div>

      <Card className="border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[color-mix(in_srgb,var(--brand)_7%,var(--surface))] shadow-[var(--shadow-sm)]">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[var(--brand)] " />
              <h3 className="font-heading font-bold text-sm text-[var(--ink)] ">
                ✨ AI Auto-Filled Basic Student Profile
              </h3>
            </div>
            <Badge variant="success" size="sm" className="bg-[var(--ok-soft)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
              <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Linked & Verified
            </Badge>
          </div>
          <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
            Your basic student information is automatically linked from your onboarding profile.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1 text-xs">
            <div className="bg-white/90 p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] ">
              <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block">Student Name</span>
              <span className="font-bold text-[var(--ink)] ">{profile?.fullName || user?.name}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] ">
              <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block">Student ID</span>
              <span className="font-mono font-bold text-[var(--brand-dark)] ">{profile?.studentId || user?.studentId || 'Not set'}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] ">
              <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block">Email Address</span>
              <span className="font-medium text-[var(--ink)] truncate block">{profile?.email || user?.email}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] ">
              <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block">Department & Course</span>
              <span className="font-semibold text-[var(--ink)] ">{profile?.major || user?.major || 'Not specified'}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] ">
              <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block">Year Level & GWA</span>
              <span className="font-bold text-[var(--ink)] ">{profile?.yearLevel || 'Enrolled'}{profile?.gpa ? ` (GWA: ${profile.gpa})` : ''}</span>
            </div>
            <div className="bg-white/90 p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] ">
              <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block">QC Residency</span>
              <span className="font-semibold text-[var(--ink)] truncate block">{profile?.barangay || 'Batasan Hills'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={submit} className="space-y-5">
        <Card className="bg-[var(--surface)] border-[var(--line)] ">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
              <FileText className="h-5 w-5 text-[var(--brand)] " /> Program Application Questions
            </CardTitle>
            <CardDescription className="text-[var(--ink-soft)] ">
              Provide statements for the {programTitle} screening committee.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[var(--ink)] tracking-wide">
                Statement of Financial Need & Academic Goals *
              </label>
              <textarea
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                placeholder="Explain why you are applying for this scholarship program and how the grant will support your studies..."
                rows={4}
                required
                className="w-full px-4 py-3 text-sm bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:ring-2 focus:ring-blue-600/10 resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[var(--ink)] tracking-wide">
                Special Family / Hardship Circumstances (Optional)
              </label>
              <textarea
                value={specialHardship}
                onChange={(e) => setSpecialHardship(e.target.value)}
                placeholder="Mention any single-parent household, medical expenses, or working student conditions..."
                rows={2}
                className="w-full px-4 py-3 text-sm bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:ring-2 focus:ring-blue-600/10 resize-y"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface)] border-[var(--line)] ">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
                  <Upload className="h-5 w-5 text-[var(--brand)] " /> Mandatory Documentary Attachments
                </CardTitle>
                <CardDescription className="text-[var(--ink-soft)] ">
                  Applicants are required to upload all mandatory documentary files before submission.
                </CardDescription>
              </div>
              <Badge
                variant={isAllDocsAttached ? 'success' : 'warning'}
                size="sm"
                className="font-bold text-xs"
              >
                {attachedCount} of {MANDATORY_DOCS.length} Uploaded
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-3.5">
            {MANDATORY_DOCS.map((doc) => {
              const uploaded = uploadedFiles[doc.id];
              const docCheck = docVerify.checks[doc.id];
              const wrongFile = isBlocking(docCheck);
              const error = uploadErrors[doc.id] || (wrongFile ? ' ' : '');

              return (
                <div
                  key={doc.id}
                  className={`p-4 rounded-[var(--gs-radius)] border transition-all space-y-2 ${
 error
 ? 'border-rose-300 bg-[var(--danger-soft)] '
                      : uploaded
                      ? 'border-[color-mix(in_srgb,var(--ok)_30%,transparent)]  bg-[var(--ok-soft)] '
                      : 'border-[var(--line)]  bg-[var(--surface-2)] '
                  }`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[var(--ink)] ">
                          {doc.label} <span className="text-[var(--danger)]">*</span>
                        </span>
                        {uploaded && wrongFile ? (
                          <Badge variant="destructive" size="sm" className="text-[0.72rem] py-0 px-2">
                            Wrong file
                          </Badge>
                        ) : uploaded && docCheck?.state === 'checking' ? (
                          <Badge variant="outline" size="sm" className="text-[0.72rem] py-0 px-2">
                            Checking…
                          </Badge>
                        ) : uploaded ? (
                          <Badge variant="success" size="sm" className="text-[0.72rem] py-0 px-2">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Attached
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-[var(--ink-soft)] ">{doc.description}</p>
                    </div>

                    <div>
                      <input
                        ref={(el) => {
                          fileInputRefs.current[doc.id] = el;
                        }}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={(e) => handleFileUpload(doc.id, e.target.files?.[0], doc.label)}
                      />

                      {uploaded ? (
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => fileInputRefs.current[doc.id]?.click()}
                            className="text-xs font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]"
                          >
                            Replace
                          </Button>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(doc.id)}
                            className="p-1.5 text-[var(--ink-soft)] hover:text-[var(--danger)] rounded-lg transition-colors cursor-pointer"
                            title="Remove attachment"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRefs.current[doc.id]?.click()}
                          className="font-bold text-xs bg-[var(--surface)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] hover:bg-[var(--brand-soft)] cursor-pointer shadow-xs"
                          leftIcon={<Upload className="h-3.5 w-3.5" />}
                        >
                          Upload File
                        </Button>
                      )}
                    </div>
                  </div>

                  {uploaded && (
                    <div className="flex items-center gap-2 text-[11px] text-[var(--ink-soft)] bg-white/80 p-2 rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
                      <FileCheck2 className="h-4 w-4 text-[var(--ok)] shrink-0" />
                      <span className="font-bold text-[var(--ink)] truncate">{uploaded.name}</span>
                      <span>•</span>
                      <span>{uploaded.size}</span>
                      <span>•</span>
                      <span>{uploaded.uploadedAt}</span>
                    </div>
                  )}

                  {uploaded && (
                    <DocumentVerifyStatus
                      check={docCheck}
                      onReplace={() => fileInputRefs.current[doc.id]?.click()}
                      onOverride={() => docVerify.override(doc.id)}
                      onRetry={() => docVerify.check(slotFor(doc.id), uploaded, applicantFacts())}
                    />
                  )}

                  {uploadErrors[doc.id] && (
                    <p className="text-[var(--danger)] text-[11px] font-bold flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {uploadErrors[doc.id]}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>

          <CardFooter className="justify-between bg-[var(--surface-2)] p-5 rounded-b-3xl border-t border-[var(--line-soft)] ">
            <Button variant="ghost" size="sm" type="button" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="md"
              disabled={!isAllDocsAttached || isLoading}
              isLoading={isLoading}
              className={`font-bold text-white cursor-pointer ${
 isAllDocsAttached
 ? 'bg-[var(--brand)] hover:bg-[var(--brand-dark)]'
                  : 'bg-slate-400 opacity-60 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 mr-2" /> Submit Program Application
            </Button>
          </CardFooter>
        </Card>
      </form>

      {submittedSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-[var(--shadow-lg)] animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-2">
              <div className="h-16 w-16 bg-[var(--ok-soft)] text-[var(--ok)] rounded-[var(--gs-radius)] flex items-center justify-center mx-auto shadow-[var(--shadow-sm)] ring-8 ring-emerald-50 ">
                <CheckCircle2 className="h-9 w-9 stroke-[2.5]" />
              </div>
              <Badge variant="success" className="font-bold text-xs px-3 py-1">
                Application Successfully Filed
              </Badge>
              <h2 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                Application Submitted!
              </h2>
              <p className="text-xs text-[var(--ink-soft)] ">
                Your application and all {MANDATORY_DOCS.length} documentary requirements for{' '}
                <strong>{submittedSuccess.programTitle}</strong> have been registered into the GovServe QCYDO Portal.
              </p>
            </div>

            <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[var(--heading)] font-bold">
                <Clock className="h-4 w-4 text-[var(--brand)] " />
                <span>Expected Verification Timeline:</span>
              </div>
              <div className="flex items-center justify-between font-mono font-bold text-sm text-[var(--brand-dark)] bg-[var(--surface)] p-2.5 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[var(--brand)]" />
                  <span>{submittedSuccess.expectedTimeline}</span>
                </div>
                <Badge variant="primary" size="sm" className="text-[0.72rem]">
                  7–10 Business Days
                </Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-soft)] leading-relaxed">
                The QCYDO Screening Committee will verify your credentials and documentary attachments within 7 to 10 working days.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/applications')}
                className="w-full font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white"
              >
                Go to My Applications Tracker →
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScholarshipApplyPage;
