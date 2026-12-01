import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertCircle, ArrowRight, Lock } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { toast } from 'sonner';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';

export const SchoolVerificationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [isValidToken, setIsValidToken] = useState(true);
  const [applicantData, setApplicantData] = useState<any>(null);
  const [decision, setDecision] = useState<'APPROVE' | 'REJECT' | 'REQUEST_MORE_INFO' | null>(null);
  const [coordinatorNotes, setCoordinatorNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedVerdict, setSubmittedVerdict] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => {
      if (!token || token.length < 5) {
        setIsValidToken(false);
      } else {
        setApplicantData({
          token,
          referenceNumber: `APP-QC-2026-${token.slice(0, 4).toUpperCase()}`,
          studentName: 'Pia Marie T. Faner',
          studentId: '23010366',
          schoolName: 'Bestlink College of the Philippines (BCP)',
          course: 'B.S. Information Technology',
          yearLevel: '3rd Year',
          gpa: '1.50 (Unimpaired / Clear)',
          submissionDate: new Date().toISOString().split('T')[0],
          status: 'AWAITING_SCHOOL_RESPONSE',
        });
      }
      setIsLoading(false);
    }, 600);
  }, [token]);

  const handleSubmitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decision) {
      toast.error('Please select a verification decision (Approve, Reject, or Request Info).');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmittedVerdict(decision);
      toast.success(`Verification decision (${decision}) submitted successfully! QCYDO Admin has been notified.`);
    }, 1000);
  };

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <header className="gs site-header">
        <div className="gs-container header-bar">
          <Link to="/" className="brand" aria-label="EduScholar home">
            <img className="brand-logo" src="/logo-system.webp" alt="" />
            <span>
              <strong>GOVSERVE</strong>
              <span className="block text-[0.78rem] font-medium text-[var(--ink-soft)]">Partner School Verification</span>
            </span>
          </Link>
          {applicantData?.referenceNumber && (
            <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 font-mono text-[0.78rem] font-semibold text-[var(--brand-dark)]">
              Ref: {applicantData.referenceNumber}
            </span>
          )}
        </div>
      </header>
      <main className="flex-1 w-full">{children}</main>
      <footer className="border-t border-[var(--line)] bg-[var(--surface)] px-4 py-6 text-center text-xs text-[var(--ink-soft)]">
        © 2026 Local Government Unit of Quezon City • Youth Development Office
      </footer>
    </div>
  );

  if (isLoading) {
    return shell(
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--brand)]" />
          <p className="text-sm font-semibold text-[var(--ink-soft)]">Authenticating verification token...</p>
        </div>
      </div>
    );
  }

  if (!isValidToken) {
    return shell(
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <Card className="w-full max-w-md space-y-6 p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[var(--gs-radius)] bg-[var(--danger-soft)] text-[var(--danger)]">
            <XCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <Badge variant="destructive" size="md">Invalid or Expired Link</Badge>
            <h1 className="m-0 text-xl font-bold text-[var(--heading)]">Verification Link Expired</h1>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)]">
              This school verification token link is invalid, expired, or has already been consumed.
            </p>
          </div>
          <Button variant="outline" size="md" onClick={() => navigate('/')} className="w-full">
            Return to Homepage
          </Button>
        </Card>
      </div>
    );
  }

  const TONES = {
    ok: { on: 'bg-[var(--ok-soft)] border-[var(--ok)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--ok)_18%,transparent)]', text: 'text-[var(--ok)]' },
    warn: { on: 'bg-[var(--warn-soft)] border-[var(--warn)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--warn)_18%,transparent)]', text: 'text-[var(--warn)]' },
    danger: { on: 'bg-[var(--danger-soft)] border-[var(--danger)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--danger)_18%,transparent)]', text: 'text-[var(--danger)]' },
  } as const;

  const choice = (value: 'APPROVE' | 'REQUEST_MORE_INFO' | 'REJECT', tone: keyof typeof TONES, label: string, hint: string, Icon: typeof CheckCircle2) => {
    const selected = decision === value;
    return (
      <button
        type="button"
        onClick={() => setDecision(value)}
        aria-pressed={selected}
        className={`cursor-pointer rounded-[var(--gs-radius)] border p-4 text-left transition-[border-color,box-shadow,background-color] duration-150 ${
          selected ? TONES[tone].on : 'bg-[var(--surface)] border-[var(--line)] hover:border-[color-mix(in_srgb,var(--brand)_40%,var(--line))]'
        }`}
      >
        <div className="mb-1 flex items-center justify-between">
          <span className={`text-xs font-bold ${selected ? TONES[tone].text : 'text-[var(--ink)]'}`}>{label}</span>
          <Icon className={`h-4 w-4 ${TONES[tone].text}`} />
        </div>
        <p className="m-0 text-[0.78rem] leading-snug text-[var(--ink-soft)]">{hint}</p>
      </button>
    );
  };

  return shell(
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <div className="space-y-2 rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--warn-soft)] p-4 text-xs leading-relaxed">
        <div className="flex items-center gap-2 font-bold text-[var(--warn)]">
          <Lock className="h-4 w-4" />
          <span>LEGAL & FERPA CONFIDENTIALITY NOTICE</span>
        </div>
        <p className="m-0 text-[0.8rem] text-[var(--ink)]">
          This verification link contains student education records intended solely for designated partner school officials. Authorized under Republic Act No. 10173 (Data Privacy Act of 2012).
        </p>
      </div>

      {submittedVerdict ? (
        <Card className="space-y-6 p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <Badge variant="success" size="md">Coordinator Review Submitted</Badge>
            <h1 className="m-0 text-2xl font-bold text-[var(--heading)]">Verification Complete</h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--ink-soft)]">
              Thank you. Your official verification verdict <strong>({submittedVerdict})</strong> has been logged for applicant <strong>{applicantData.studentName}</strong> and routed to the QCYDO Admin Board for Stage 5 Final Verdict.
            </p>
          </div>
          <div className="space-y-1 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface-2)] p-4 font-mono text-xs text-[var(--ink-soft)]">
            <div>Reference: {applicantData.referenceNumber}</div>
            <div>Status Updated: PENDING_ADMIN_REVIEW</div>
            <div>Timestamp: {new Date().toLocaleString()}</div>
          </div>
        </Card>
      ) : (
        <Card className="space-y-6 p-6 sm:p-8">
          <div className="space-y-1 border-b border-[var(--line)] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="warning">Stage 4: School Coordinator Review</Badge>
              <span className="font-mono text-xs text-[var(--ink-soft)]">Expiring Token Authentication</span>
            </div>
            <h1 className="m-0 pt-2 text-[clamp(1.35rem,2.2vw,1.7rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
              Enrollment & Academic Credential Verification
            </h1>
            <p className="m-0 text-sm text-[var(--ink-soft)]">
              Please verify that the student is currently enrolled in good standing at <strong>{applicantData.schoolName}</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface-2)] p-5 text-xs sm:grid-cols-2">
            <div>
              <span className="block font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Student Name</span>
              <span className="text-sm font-bold text-[var(--ink)]">{applicantData.studentName}</span>
            </div>
            <div>
              <span className="block font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Student ID / LR Number</span>
              <span className="font-mono text-sm font-bold text-[var(--ink)]">{applicantData.studentId}</span>
            </div>
            <div>
              <span className="block font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Degree Program & Year</span>
              <span className="font-semibold text-[var(--ink)]">{applicantData.course} ({applicantData.yearLevel})</span>
            </div>
            <div>
              <span className="block font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Cumulative GWA</span>
              <span className="font-semibold text-[var(--ok)]">{applicantData.gpa}</span>
            </div>
          </div>

          <form onSubmit={handleSubmitVerification} className="space-y-6">
            <fieldset className="m-0 space-y-2 border-0 p-0">
              <legend className="mb-2 block text-sm font-semibold text-[var(--ink)]">
                Official Verification Verdict <span className="text-[var(--danger)]">*</span>
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {choice('APPROVE', 'ok', 'APPROVE', 'Student is enrolled & in good academic standing.', CheckCircle2)}
                {choice('REQUEST_MORE_INFO', 'warn', 'REQUEST INFO', 'Requires updated grades / Certificate of Registration.', AlertCircle)}
                {choice('REJECT', 'danger', 'REJECT', 'Student not enrolled or ineligible.', XCircle)}
              </div>
            </fieldset>

            <div className="space-y-2 pt-3">
              <label htmlFor="coordinator-notes" className="block text-sm font-semibold text-[var(--ink)]">
                Coordinator Remarks & Rationale <span className="font-normal text-[var(--ink-soft)]">(Optional)</span>
              </label>
              <textarea
                id="coordinator-notes"
                rows={3}
                value={coordinatorNotes}
                onChange={(e) => setCoordinatorNotes(e.target.value)}
                placeholder="Enter any official verification notes or document references..."
                className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] p-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)] focus:border-[var(--brand)] focus:shadow-[var(--focus-ring)] focus:outline-none"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting || !decision}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="w-full"
            >
              {isSubmitting ? 'Submitting Coordinator Decision...' : 'Submit Verification Verdict'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
};

export default SchoolVerificationPage;
