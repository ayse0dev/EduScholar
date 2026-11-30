import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  GraduationCap,
  FileText,
  UploadCloud,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
interface ActiveGrant {
  id: string;
  programTitle: string;
  grantType: string;
  currentGwa: number;
  maxAllowedGwa: number;
  documentsVerified: boolean;
  awardValue: number;
  academicTerm: string;
  renewalStatus: 'Eligible for Renewal' | 'Renewal Submitted' | 'Processing';
}

export interface RenewalDocumentItem {
  id: string;
  code: string;
  name: string;
  category: string;
  fileName: string;
  fileSize: string;
  date: string;
  status: 'Pending Verification' | 'Uploaded & Verified' | 'Auto-Recognized';
}

const DEFAULT_RENEWAL_DOCS: RenewalDocumentItem[] = [
  {
    id: 'DOC-01',
    code: 'TOR / COG',
    name: 'Official Transcript of Records (TOR / Semester Grade Report)',
    category: 'Academic Standing',
    fileName: '',
    fileSize: '',
    date: 'Pending Upload',
    status: 'Pending Verification',
  },
  {
    id: 'DOC-02',
    code: 'COR / COE',
    name: 'Certificate of Registration (COR) AY 2026-2027 1st Sem',
    category: 'Enrollment Proof',
    fileName: '',
    fileSize: '',
    date: 'Pending Upload',
    status: 'Pending Verification',
  },
  {
    id: 'DOC-03',
    code: 'QC ID',
    name: 'QC Citizen ID & Residency Status',
    category: 'QC Resident Verification',
    fileName: '',
    fileSize: '',
    date: 'Pending Upload',
    status: 'Pending Verification',
  },
];

export const OneClickRenewalPage: React.FC = () => {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (userDropdownOpen && !target.closest('.user-dropdown-container')) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [userDropdownOpen]);

  const [grant, setGrant] = useState<ActiveGrant>({
    id: 'grant-active-01',
    programTitle: 'Academic Scholarship Program',
    grantType: 'Educational Aid & Semestral Stipend',
    currentGwa: 1.50,
    maxAllowedGwa: 1.75,
    documentsVerified: true,
    awardValue: 15000,
    academicTerm: '1st Semester AY 2026-2027',
    renewalStatus: 'Eligible for Renewal',
  });

  const [isRenewing, setIsRenewing] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);

  useEffect(() => {
    let isMounted = true;
    import('../../api/registry').then(({ getMyScholarRecord }) => {
      getMyScholarRecord()
        .then((res) => {
          if (isMounted && res.data) {
            const d = res.data;
            setGrant({
              id: String(d.id || 'grant-active'),
              programTitle: d.program_name || 'Academic Scholarship Program',
              grantType: d.grant_amount ? `Educational Grant (₱${Number(d.grant_amount).toLocaleString()})` : 'Full Academic Support & Living Allowance',
              currentGwa: Number(d.gwa) || 1.50,
              maxAllowedGwa: 1.75,
              documentsVerified: true,
              awardValue: Number(d.grant_amount) || 15000,
              academicTerm: d.current_term || '1st Semester AY 2026-2027',
              renewalStatus: d.status?.toLowerCase().includes('renewal') ? 'Renewal Submitted' : 'Eligible for Renewal',
            });
          }
        })
        .catch((err) => {
          console.warn('Could not load live scholar grant for renewal:', err);
        });
    });
    return () => { isMounted = false; };
  }, []);

  const [renewalDocs, setRenewalDocs] = useState<RenewalDocumentItem[]>(() => {
    try {
      const stored = localStorage.getItem('student_renewal_docs');
      if (stored) {
        const parsed: RenewalDocumentItem[] = JSON.parse(stored);
        return parsed.map(doc => {
          if (doc.id === 'DOC-01' || doc.id === 'DOC-02') {
            if (!doc.fileName || doc.fileName.includes('Official_COG') || doc.fileName.includes('Enrolled_COR') || doc.fileName.includes('2026')) {
              return { ...doc, fileName: '', fileSize: '', date: 'Pending Upload', status: 'Pending Verification' };
            }
          }
          return doc;
        });
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_RENEWAL_DOCS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('student_renewal_docs', JSON.stringify(renewalDocs));
    } catch (e) {
      console.error(e);
    }
  }, [renewalDocs]);

  const handleRenewalDocumentUpload = (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRenewalDocs(prev =>
      prev.map(doc => {
        if (doc.id === docId) {
          return {
            ...doc,
            fileName: file.name,
            fileSize: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
            date: new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            status: 'Uploaded & Verified',
          };
        }
        return doc;
      })
    );

    toast.success('Document uploaded for renewal!', {
      description: `${file.name} attached to your semestral renewal packet.`,
    });
  };

  const handleRenew = () => {
    const unattachedDocs = renewalDocs.filter(d => !d.fileName);
    if (unattachedDocs.length > 0) {
      toast.error('Incomplete Renewal Attachments', {
        description: `Please upload your ${unattachedDocs.map(d => d.code).join(' and ')} before submitting your renewal.`,
      });
      return;
    }

    if (!agreedTerms) {
      toast.error('Please confirm the renewal compliance agreement before submitting.');
      return;
    }
    setIsRenewing(true);
    setTimeout(() => {
      setGrant((prev) => ({ ...prev, renewalStatus: 'Renewal Submitted' }));
      setIsRenewing(false);
      toast.success('Semestral Renewal Submitted! Your uploaded TOR & COR attachments and verified GWA record were sent to QCYDO.');
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 flex flex-col transition-colors duration-200">
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/e-scholar', label: 'E-SCHOLAR Hub' }}
        current="Automated Semestral Scholarship Renewal"
        eyebrow="Instant verification"
        title="One-Click Scholarship Renewal"
        description="Fast-track your semestral scholarship renewal for Academic Year 2026-2027. Your verified grades, school coordinator approval, and Document Vault attachments are auto-compiled below for instant submission to QCYDO."
      >
        <div className="mt-5 inline-flex flex-col rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-sm)]">
          <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--ink-soft)]">Target Disbursement Term</span>
          <span className="text-sm font-bold text-[var(--brand-dark)]">{grant.academicTerm}</span>
        </div>
      </PublicPageHero>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        <Card className="bg-[var(--surface)] border border-[var(--line)] shadow-medium rounded-[var(--gs-radius)] overflow-hidden transition-colors">
          <CardHeader className="border-b border-[var(--line-soft)] bg-[var(--surface-2)] p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  {grant.renewalStatus === 'Renewal Submitted' && (
                    <Badge variant="success" size="md" className="font-bold">
                      Renewal Submitted
                    </Badge>
                  )}
                  <span className="text-xs font-bold text-[var(--ink-soft)] font-mono">ID: {grant.id}</span>
                </div>
                <CardTitle className="text-2xl font-bold text-[var(--ink)] mt-2 flex items-center gap-2">
                  <GraduationCap className="h-6 w-6 text-[var(--brand)] " />
                  {grant.programTitle}
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm font-semibold text-[var(--ink-soft)] mt-1">
                  Program Category: <strong className="text-[var(--ink)] ">{grant.grantType}</strong> • Total Award Value: <strong className="text-[var(--brand-dark)] ">{formatCurrency(grant.awardValue)} / Semester</strong>
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 sm:p-8 space-y-8">
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">
                    Semestral Renewal Document Upload
                  </h3>
                  <p className="text-xs text-[var(--ink-soft)] font-medium">
                    Upload your latest semestral TOR/COG and COR to refresh your scholarship renewal packet before submission.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {renewalDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className={`p-4 rounded-[var(--gs-radius)] border transition-all space-y-3 flex flex-col justify-between ${
 doc.status === 'Uploaded & Verified'
                        ? 'bg-[var(--ok-soft)]  border-[color-mix(in_srgb,var(--ok)_30%,transparent)] '
                        : doc.status === 'Auto-Recognized'
                        ? 'bg-[var(--brand-soft)]  border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] '
                        : 'bg-[var(--warn-soft)]  border-[color-mix(in_srgb,var(--warn)_30%,transparent)] '
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[0.72rem] font-mono font-bold text-[var(--brand-dark)] bg-[var(--brand-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                          {doc.code}
                        </span>
                        {doc.status === 'Uploaded & Verified' && (
                          <Badge variant="success" size="sm" className="font-bold flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Attached
                          </Badge>
                        )}
                        {doc.status === 'Pending Verification' && (
                          <Badge variant="warning" size="sm" className="font-bold flex items-center gap-1">
                            <Clock className="h-3 w-3" /> Pending Upload
                          </Badge>
                        )}
                        {doc.status === 'Auto-Recognized' && (
                          <Badge variant="primary" size="sm" className="font-bold flex items-center gap-1">
                            ✓ System Verified
                          </Badge>
                        )}
                      </div>

                      <p className="font-bold text-xs text-[var(--ink)] leading-snug">{doc.name}</p>

                      {doc.fileName ? (
                        <div className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface)] border border-[var(--line)] space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold text-[var(--ink)] ">
                            <span className="truncate max-w-[150px] flex items-center gap-1.5 text-[var(--brand-dark)] ">
                              <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--brand)] " />
                              {doc.fileName}
                            </span>
                            <span className="text-[0.72rem] text-[var(--ink-soft)] font-mono">{doc.fileSize}</span>
                          </div>
                          <p className="text-[0.72rem] text-[var(--ink-soft)] font-medium">Updated: {doc.date}</p>
                        </div>
                      ) : (
                        <div className="p-3 rounded-[var(--gs-radius-sm)] bg-[var(--warn-soft)] border border-dashed border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-center space-y-0.5">
                          <p className="text-[11px] font-bold text-[var(--ink)] ">No document attached yet</p>
                          <p className="text-[0.72rem] text-[var(--warn)] font-medium">Click below to upload your file</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between">
                      <span className="text-[0.72rem] font-mono text-[var(--ink-soft)] uppercase">{doc.category}</span>
                      {doc.status !== 'Auto-Recognized' ? (
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={e => handleRenewalDocumentUpload(doc.id, e)}
                          />
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] hover:underline">
                            <UploadCloud className="h-3.5 w-3.5" />
                            {doc.status === 'Uploaded & Verified' ? 'Replace' : 'Upload File'}
                          </span>
                        </label>
                      ) : (
                        <span className="text-[0.72rem] font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                          Auto-Linked
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">
                  Approved Semestral Financial Aid Allocation
                </h3>
                <p className="text-xs text-[var(--ink-soft)] font-medium">
                  Financial grant disbursements scheduled upon successful renewal processing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--ok-soft)] space-y-1">
                  <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--ok)] ">Scholarship Fund</span>
                  <h4 className="font-heading font-bold text-xl text-[var(--ink)] ">{formatCurrency(5000)}</h4>
                  <span className="text-[11px] text-[var(--ok)] font-semibold">Direct Academic & School Grant</span>
                </div>

                <div className="p-4 rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--brand-soft)] space-y-1">
                  <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--brand-dark)] ">Semestral Living Stipend</span>
                  <h4 className="font-heading font-bold text-xl text-[var(--heading)] ">{formatCurrency(5000)}</h4>
                  <span className="text-[11px] text-[var(--brand-dark)] font-semibold">Landbank Scholar Card / E-Wallet</span>
                </div>
              </div>
            </div>

            <div className="p-5 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] rounded-[var(--gs-radius)] text-xs text-[var(--heading)] space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-[var(--heading)] font-bold text-sm">
                <ShieldCheck className="h-5 w-5 text-[var(--brand)] shrink-0" />
                <span>QCYDO One-Click Automated Renewal Guarantee</span>
              </div>
              <p className="text-[var(--ink)] leading-relaxed font-medium">
                By submitting this semestral renewal form, you confirm that your submitted grades and Quezon City residency information remain true, complete, and accurate. Your renewal packet will be processed automatically by the Secretariat.
              </p>
              <label className="flex items-center gap-3 pt-2 cursor-pointer border-t border-[color-mix(in_srgb,var(--brand)_30%,transparent)] font-bold text-[var(--ink)] ">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--line)] text-[var(--brand)] focus:ring-blue-500 cursor-pointer"
                />
                <span>I affirm that I maintain active regular enrollment and comply with QC Scholar Honor Rules.</span>
              </label>
            </div>
          </CardContent>

          <CardFooter className="p-6 sm:p-8 bg-[var(--surface-2)] border-t border-[var(--line)] flex flex-col sm:flex-row items-center justify-end gap-4">
            <Button
              variant={grant.renewalStatus === 'Renewal Submitted' ? 'secondary' : 'primary'}
              size="lg"
              onClick={handleRenew}
              disabled={grant.renewalStatus === 'Renewal Submitted' || isRenewing}
              className="w-full sm:w-auto font-bold text-sm shadow-[var(--shadow-sm)] shadow-blue-600/25 px-8 py-3.5 bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white"
              leftIcon={<RefreshCw className={`h-4 w-4 ${isRenewing ? 'animate-spin' : ''}`} />}
            >
              {isRenewing
                ? 'Processing Renewal Packet...'
                : grant.renewalStatus === 'Renewal Submitted'
                ? 'Renewal Already Submitted ✓'
                : 'Submit Renewal'}
            </Button>
          </CardFooter>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
};

export default OneClickRenewalPage;
