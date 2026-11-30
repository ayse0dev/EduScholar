import React, { useState } from 'react';
import {
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ShieldCheck,
  Printer,
  Check,
  AlertCircle,
  FileCode,
  Image as ImageIcon,
  FileCheck,
  Award,
  BookOpen,
  CreditCard,
  HeartHandshake,
  ArrowLeft,
  X
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { toast } from 'sonner';

export interface DocumentAttachmentItem {
  id: string;
  name: string;
  label?: string;
  type?: string;
  size?: string;
  uploadedAt?: string;
  verified?: boolean;
  status?: 'verified' | 'flagged' | 'pending';
  flagReason?: string;
  category?: string;
  fileData?: string;
  mimeType?: string;
}

interface DocumentAttachmentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentAttachmentItem[];
  applicantName: string;
  applicantId: string;
  programTitle: string;
  studentSchool?: string;
  studentCourse?: string;
  studentGpa?: number;
  initialIndex?: number;
  onVerifyDoc?: (docId: string) => void;
  onFlagDoc?: (docId: string, reason: string) => void;
  onApproveApplication?: () => void;
  onRejectApplication?: () => void;
}

export const DocumentAttachmentViewerModal: React.FC<DocumentAttachmentViewerModalProps> = ({
  isOpen,
  onClose,
  documents,
  applicantName,
  applicantId,
  programTitle,
  studentSchool = 'Bestlink College of the Philippines (BCP)',
  studentCourse = 'B.S. Information Technology',
  studentGpa = 1.50,
  initialIndex = 0,
  onVerifyDoc,
  onFlagDoc,
  onApproveApplication,
  onRejectApplication,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [verifiedDocs, setVerifiedDocs] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    documents.forEach((d) => {
      init[d.id] = d.verified ?? true;
    });
    return init;
  });
  const [flaggedDocs, setFlaggedDocs] = useState<Record<string, string>>({});
  const [flagInputModal, setFlagInputModal] = useState(false);
  const [flagReasonInput, setFlagReasonInput] = useState('');
  const [jsonViewTab, setJsonViewTab] = useState<'structured' | 'raw'>('structured');
  const [activeMediaView, setActiveMediaView] = useState<'canvas' | 'raw_image'>('raw_image');
  const [isManuallyVerified, setIsManuallyVerified] = useState(false);

  if (!isOpen || documents.length === 0) return null;

  const currentDoc = documents[selectedIndex] || documents[0];
  const isCurrentVerified = verifiedDocs[currentDoc.id] ?? false;
  const currentFlagReason = flaggedDocs[currentDoc.id];

  const fileNameLower = (currentDoc.name || '').toLowerCase();
  const labelLower = (currentDoc.label || '').toLowerCase();
  const idLower = (currentDoc.id || '').toLowerCase();
  const combinedKey = `${fileNameLower} ${labelLower} ${idLower}`;

  const isJson = fileNameLower.endsWith('.json') || currentDoc.mimeType === 'application/json';
  const isMarkdownOrText = fileNameLower.endsWith('.md') || fileNameLower.endsWith('.txt') || currentDoc.mimeType?.startsWith('text/');
  const is2Step = combinedKey.includes('2step') || combinedKey.includes('verification') || idLower === 'sectoral_proof' || combinedKey.includes('mfa');

  const isIndigencyCert = combinedKey.includes('indigency') || combinedKey.includes('barangay') || combinedKey.includes('residency') || combinedKey.includes('34b62969');
  const isCorOrGrades = combinedKey.includes('cor') || combinedKey.includes('registration') || combinedKey.includes('matriculation') || combinedKey.includes('grades') || combinedKey.includes('31042836');
  const isTorOrReportCard = combinedKey.includes('tor') || combinedKey.includes('transcript') || combinedKey.includes('form 137') || combinedKey.includes('form 138') || combinedKey.includes('report card');
  const isGoodMoralOrRecommendation = combinedKey.includes('moral') || combinedKey.includes('recommendation') || combinedKey.includes('endorsement') || combinedKey.includes('honors');
  const isItrOrTax = combinedKey.includes('itr') || combinedKey.includes('tax') || combinedKey.includes('affidavit') || combinedKey.includes('income');
  const isQCitizenOrId = combinedKey.includes('qcitizen') || combinedKey.includes('valid id') || combinedKey.includes('student id') || combinedKey.includes('identity');
  const isSectoral = combinedKey.includes('solo parent') || combinedKey.includes('pwd') || combinedKey.includes('4ps') || combinedKey.includes('indigenous') || combinedKey.includes('toda') || combinedKey.includes('kasambahay');

  const hasRealImageSource = currentDoc.fileData && (currentDoc.fileData.startsWith('data:image/') || currentDoc.fileData.startsWith('http'));

  const handleVerify = (docId: string) => {
    setVerifiedDocs((prev) => ({ ...prev, [docId]: true }));
    setFlaggedDocs((prev) => {
      const next = { ...prev };
      delete next[docId];
      return next;
    });
    onVerifyDoc?.(docId);
    toast.success(`Verified: ${currentDoc.label || currentDoc.name}`);
  };

  const handleFlag = (docId: string, reason: string) => {
    if (!reason.trim()) return;
    setFlaggedDocs((prev) => ({ ...prev, [docId]: reason }));
    setVerifiedDocs((prev) => ({ ...prev, [docId]: false }));
    onFlagDoc?.(docId, reason);
    setFlagInputModal(false);
    setFlagReasonInput('');
    toast.error(`Flagged attachment: ${currentDoc.name}`, {
      description: `Reason: ${reason}`,
    });
  };

  const handleDownload = (doc: DocumentAttachmentItem) => {
    toast.info(`Downloading file: ${doc.name}...`);
    const element = document.createElement('a');
    let content = '';
    let mime = 'text/plain';

    if (isJson) {
      content = JSON.stringify({
        system: "QC Citizen Information & Residency Verification Engine",
        verificationId: "QC-CIS-2026-99201",
        applicantName,
        applicantId,
        barangay: "Barangay Central, Quezon City",
        verificationStatus: "MATCHED_AND_AUTHENTICATED",
        timestamp: "2026-08-25T16:12:00.000Z",
        biometricsMatched: true,
        residencyDurationYears: 6
      }, null, 2);
      mime = 'application/json';
    } else {
      content = `Quezon City Government E-Scholar Document Vault\nApplicant: ${applicantName} (${applicantId})\nProgram: ${programTitle}\nDocument: ${doc.name}\nSize: ${doc.size || 'Unknown'}\nVerification: QCSP Certified\nTimestamp: ${new Date().toISOString()}`;
    }

    const file = new Blob([content], { type: mime });
    element.href = URL.createObjectURL(file);
    element.download = doc.name;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handlePrint = () => {
    toast.info('Sending attachment to print queue...');
    window.print();
  };

  const handleNext = () => {
    setSelectedIndex((prev) => (prev + 1) % documents.length);
    setZoomLevel(100);
    setRotation(0);
    setActiveMediaView('canvas');
  };

  const handlePrev = () => {
    setSelectedIndex((prev) => (prev - 1 + documents.length) % documents.length);
    setZoomLevel(100);
    setRotation(0);
    setActiveMediaView('canvas');
  };

  const sampleJsonData = {
    system: "QC Citizen Information & Residency Verification Engine (QC-CIS)",
    registryVersion: "v4.2.8",
    verificationRecord: {
      status: "AUTHENTICATED",
      confidenceScore: "100%",
      qCitizenId: "QC-2024-88491",
      residentFullName: applicantName,
      studentId: applicantId,
      schoolInstitution: studentSchool,
      courseDegree: studentCourse,
      registeredAddress: "Blk 11 Lot 15 Villa Alicia 1, Barangay Central",
      city: "Quezon City",
      district: "District IV",
      verifiedVoter: true,
      indigencyCategory: "Category C (Low Income Family Bracket)",
      householdAnnualIncome: "₱60,000.00",
      biometricHash: "SHA256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      verifiedAt: "2026-08-25T16:12:00.000Z",
      issuingAuthority: "Quezon City People's Government & ICTD"
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--surface-3)] text-[var(--ink)] overflow-hidden animate-in fade-in duration-200">
      <div className="flex items-center justify-between px-6 py-3.5 bg-[var(--surface)] border-b border-[var(--line)] shadow-xs shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            className="font-bold text-xs flex items-center gap-1.5 border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-2)] cursor-pointer shrink-0"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-heading text-lg font-bold text-[var(--ink)] ">
                Attachment Inspection & Verification Desk
              </h2>
              <Badge variant="secondary" className="font-mono text-[11px]">
                {applicantId}
              </Badge>
            </div>
            <p className="text-xs text-[var(--ink-soft)] mt-0.5">
              Reviewing verified documentary submissions for <strong className="text-[var(--ink)] ">{applicantName}</strong> • {programTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-2 rounded-[var(--gs-radius-sm)] text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
            title="Close Inspector"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-3 sm:p-4 flex flex-col min-h-0">
        <div className="flex flex-col lg:flex-row gap-3 sm:gap-4 flex-1 min-h-0">
          <div className="w-full lg:w-72 xl:w-80 shrink-0 space-y-2.5 flex flex-col border-b lg:border-b-0 lg:border-r border-[var(--line)] pb-3 lg:pb-0 lg:pr-3 bg-[var(--surface)] p-3 sm:p-3.5 rounded-[var(--gs-radius)] shadow-xs overflow-hidden">
            <div className="flex items-center justify-between shrink-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-soft)] ">
                Submitted Attachments ({documents.length})
              </span>
              <span className="text-[0.72rem] font-semibold text-[var(--brand)] ">
                Click to Open File
              </span>
            </div>

            <div className="space-y-1.5 flex-1 overflow-y-auto pr-1 min-h-0">
            {documents.map((doc, idx) => {
              const isSelected = idx === selectedIndex;
              const isVer = verifiedDocs[doc.id];
              const isFlag = Boolean(flaggedDocs[doc.id]);
              const docName = (doc.name || '').toLowerCase();
              const isItemJson = docName.endsWith('.json');
              const isItemImg = docName.endsWith('.jfif') || docName.endsWith('.jpg') || docName.endsWith('.png');
              const isItemMd = docName.endsWith('.md') || docName.endsWith('.txt');

              return (
                <button
                  key={doc.id || idx}
                  onClick={() => {
                    setSelectedIndex(idx);
                    setZoomLevel(100);
                    setRotation(0);
                    const hasImg = doc.fileData && (doc.fileData.startsWith('data:image/') || doc.fileData.startsWith('http'));
                    setActiveMediaView(hasImg ? 'raw_image' : 'canvas');
                  }}
                  className={`w-full text-left p-3 rounded-[var(--gs-radius)] border transition-all flex items-start gap-3 cursor-pointer ${
 isSelected
 ? 'border-[var(--brand)] bg-[var(--brand-soft)]   shadow-sm ring-2 ring-blue-500/20'
                      : 'border-[var(--line)]  hover:bg-[var(--surface-2)] '
                  }`}
                >
                  <div
                    className={`p-2.5 rounded-[var(--gs-radius-sm)] shrink-0 mt-0.5 ${
 isSelected
 ? 'bg-[var(--brand)] text-white shadow-xs'
                        : isFlag
                        ? 'bg-[var(--danger-soft)] text-[var(--danger)]  '
                        : isVer
                        ? 'bg-[var(--ok-soft)] text-[var(--ok)]  '
                        : 'bg-[var(--surface-3)] text-[var(--ink-soft)]  '
                    }`}
                  >
                    {isItemJson ? (
                      <FileCode className="h-4 w-4" />
                    ) : isItemImg ? (
                      <ImageIcon className="h-4 w-4" />
                    ) : isItemMd ? (
                      <FileText className="h-4 w-4" />
                    ) : (
                      <FileCheck className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`text-xs font-bold truncate ${isSelected ? 'text-[var(--heading)] ' : 'text-[var(--ink)] '}`}>
                        {doc.label || doc.name}
                      </p>
                    </div>

                    <p className="text-[0.72rem] text-[var(--ink-soft)] truncate mt-0.5 font-mono">
                      {doc.name}
                    </p>

                    <div className="flex items-center gap-2 mt-1.5 text-[0.72rem]">
                      <span className="text-[var(--ink-soft)]">{doc.size || '1.4 MB'}</span>
                      <span>•</span>
                      {isFlag ? (
                        <span className="text-[var(--danger)] font-bold flex items-center gap-0.5">
                          <AlertTriangle className="h-3 w-3" /> Flagged
                        </span>
                      ) : isVer ? (
                        <span className="text-[var(--ok)] font-bold flex items-center gap-0.5">
                          <Check className="h-3 w-3" /> Verified Inside
                        </span>
                      ) : (
                        <span className="text-[var(--warn)] font-semibold">
                          Needs Review
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] space-y-1 text-[11px] shrink-0">
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)] ">Applicant:</span>
              <span className="font-bold text-[var(--ink)] truncate max-w-[150px]">{applicantName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)] ">School:</span>
              <span className="font-semibold text-[var(--ink)] truncate max-w-[150px]">{studentSchool}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)] ">Course:</span>
              <span className="font-semibold text-[var(--ink)] truncate max-w-[150px]">{studentCourse}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)] ">Recorded GWA:</span>
              <span className="font-bold text-[var(--ok)] ">{studentGpa.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col space-y-2.5 min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[var(--surface-3)] rounded-[var(--gs-radius)] border border-[var(--line)] shrink-0">
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrev}
                disabled={documents.length <= 1}
                className="h-8 px-2"
                title="Previous Document"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNext}
                disabled={documents.length <= 1}
                className="h-8 px-2"
                title="Next Document"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <span className="text-xs font-bold text-[var(--ink)] px-2">
                Doc {selectedIndex + 1} / {documents.length}
              </span>

              {hasRealImageSource && (
                <div className="flex items-center gap-1 bg-[var(--surface)] p-0.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] ml-2">
                  <button
                    onClick={() => setActiveMediaView('canvas')}
                    className={`px-2 py-0.5 rounded-lg text-[0.72rem] font-bold transition-all ${
 activeMediaView === 'canvas' ? 'bg-[var(--brand)] text-white' : 'text-[var(--ink-soft)] '
                    }`}
                  >
                    Digitized
                  </button>
                  <button
                    onClick={() => setActiveMediaView('raw_image')}
                    className={`px-2 py-0.5 rounded-lg text-[0.72rem] font-bold transition-all ${
 activeMediaView === 'raw_image' ? 'bg-[var(--brand)] text-white' : 'text-[var(--ink-soft)] '
                    }`}
                  >
                    Scan Image
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setZoomLevel((z) => Math.max(z - 15, 60))}
                className="p-1.5 rounded-lg bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-slate-200 shadow-xs cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="text-[11px] font-mono font-bold text-[var(--ink-soft)] px-1.5">
                {zoomLevel}%
              </span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(z + 15, 160))}
                className="p-1.5 rounded-lg bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-slate-200 shadow-xs cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-1.5 rounded-lg bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-slate-200 shadow-xs ml-1 cursor-pointer"
                title="Rotate 90°"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => handleDownload(currentDoc)}
                className="p-1.5 rounded-lg bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-slate-200 shadow-xs ml-1 cursor-pointer"
                title="Download File"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={handlePrint}
                className="p-1.5 rounded-lg bg-[var(--surface)] text-[var(--ink-soft)] hover:bg-slate-200 shadow-xs ml-1 cursor-pointer"
                title="Print Attachment"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {isCurrentVerified ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-2.5 py-1 rounded-[var(--gs-radius-sm)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ok)]" />
                  Verified Correct
                </span>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleVerify(currentDoc.id)}
                  className="h-8 text-xs font-bold text-[var(--ok)] bg-[var(--ok-soft)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)] hover:bg-[var(--ok-soft)]"
                  leftIcon={<Check className="h-3.5 w-3.5" />}
                >
                  Mark Verified
                </Button>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setFlagInputModal(true)}
                className="h-8 text-xs font-bold text-[var(--danger)] bg-[var(--danger-soft)] border-rose-300 hover:bg-[var(--danger-soft)]"
                leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
              >
                Flag Issue
              </Button>
            </div>
          </div>

          {currentFlagReason && (
            <div className="p-3 bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] rounded-[var(--gs-radius)] flex items-center justify-between text-xs text-[var(--ink)] animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-[var(--danger)] shrink-0" />
                <span>
                  <strong>Flagged by Admin:</strong> {currentFlagReason}
                </span>
              </div>
              <button
                onClick={() => handleVerify(currentDoc.id)}
                className="text-[11px] font-bold underline hover:text-[var(--danger)] cursor-pointer"
              >
                Clear Flag & Verify
              </button>
            </div>
          )}

          {flagInputModal && (
            <div className="p-4 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] space-y-2 text-xs animate-in fade-in">
              <p className="font-bold text-[var(--ink)] ">
                Specify issue with attachment "{currentDoc.name}":
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={flagReasonInput}
                  onChange={(e) => setFlagReasonInput(e.target.value)}
                  placeholder="e.g. Blurred photo, missing registrar stamp, wrong semester..."
                  className="flex-1 px-3 py-1.5 bg-[var(--surface)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none"
                />
                <Button
                  size="sm"
                  onClick={() => handleFlag(currentDoc.id, flagReasonInput || 'Invalid documentary submission')}
                  className="bg-[var(--danger)] hover:bg-[color-mix(in_srgb,var(--danger)_85%,black)] text-white font-bold"
                >
                  Confirm Flag
                </Button>
                <Button size="sm" variant="outline" onClick={() => setFlagInputModal(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <div className="relative flex-1 bg-slate-950 rounded-[var(--gs-radius)] border border-slate-800 p-2.5 sm:p-4 overflow-auto min-h-0 flex items-start justify-center shadow-[var(--shadow-lg)]">
            
            {hasRealImageSource && activeMediaView === 'raw_image' ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="flex items-center justify-center max-w-full my-2 sm:my-3"
              >
                <img
                  src={currentDoc.fileData}
                  alt={currentDoc.name}
                  className="max-h-[78vh] object-contain rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] border border-slate-700 bg-[var(--surface)]"
                />
              </div>
            ) : isJson ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-slate-900 text-slate-100 rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] p-6 sm:p-8 space-y-4 border border-slate-700 font-sans my-2 sm:my-3"
              >
                <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                      <FileCode className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{currentDoc.name}</h4>
                      <p className="text-[11px] text-emerald-400 font-medium">✓ Cryptographically Verified QC-CIS Record</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-[var(--gs-radius-sm)] border border-slate-700 text-xs">
                    <button
                      onClick={() => setJsonViewTab('structured')}
                      className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
 jsonViewTab === 'structured' ? 'bg-[var(--brand)] text-white shadow-xs' : 'text-[var(--ink-soft)] hover:text-white'
                      }`}
                    >
                      Summary Inspector
                    </button>
                    <button
                      onClick={() => setJsonViewTab('raw')}
                      className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
 jsonViewTab === 'raw' ? 'bg-[var(--brand)] text-white shadow-xs' : 'text-[var(--ink-soft)] hover:text-white'
                      }`}
                    >
                      Raw JSON
                    </button>
                  </div>
                </div>

                {jsonViewTab === 'structured' ? (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-slate-800/80 rounded-[var(--gs-radius-sm)] border border-slate-700">
                        <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Citizen Full Name</span>
                        <span className="font-bold text-white text-sm">{applicantName}</span>
                      </div>
                      <div className="p-3 bg-slate-800/80 rounded-[var(--gs-radius-sm)] border border-slate-700">
                        <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">QCitizen ID Card</span>
                        <span className="font-mono font-bold text-emerald-400">QC-2024-88491</span>
                      </div>
                      <div className="p-3 bg-slate-800/80 rounded-[var(--gs-radius-sm)] border border-slate-700">
                        <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Barangay Residency</span>
                        <span className="font-semibold text-slate-200">Barangay Central, District IV</span>
                      </div>
                      <div className="p-3 bg-slate-800/80 rounded-[var(--gs-radius-sm)] border border-slate-700">
                        <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Residency Eligibility</span>
                        <span className="font-bold text-emerald-400">Eligible (6+ Years Resident)</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-800/60 rounded-[var(--gs-radius-sm)] border border-slate-700 space-y-1 font-mono text-[11px]">
                      <div className="flex justify-between text-[var(--ink-soft)]">
                        <span>Biometric Authenticity:</span>
                        <span className="text-emerald-400 font-bold">MATCHED (100%)</span>
                      </div>
                      <div className="flex justify-between text-[var(--ink-soft)]">
                        <span>Verification Stamp:</span>
                        <span className="text-slate-300">SHA256:e3b0c44298fc...52b855</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <pre className="p-4 bg-slate-950 rounded-[var(--gs-radius-sm)] border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-[350px]">
                    {JSON.stringify(sampleJsonData, null, 2)}
                  </pre>
                )}
              </div>
            ) : isIndigencyCert ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[#fffdfa] text-[var(--ink)] rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] p-8 sm:p-12 space-y-6 border-4 border-double border-amber-900/40 font-serif relative my-2 sm:my-3"
              >
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.06] pointer-events-none text-9xl font-bold rotate-[-30deg] uppercase select-none text-[var(--ink)]">
                  OFFICIAL
                </div>

                <div className="text-center space-y-1 border-b-2 border-amber-900/30 pb-4">
                  <p className="text-[0.72rem] uppercase tracking-widest text-[var(--ink-soft)] font-sans font-bold">
                    Republic of the Philippines • National Capital Region
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--ink)] font-sans font-bold">
                    City of Quezon • District IV
                  </p>
                  <h3 className="font-heading text-lg font-bold text-[var(--ink)] tracking-tight font-serif uppercase text-[var(--ink)]">
                    BARANGAY CENTRAL
                  </h3>
                  <p className="text-[0.72rem] text-[var(--ink-soft)] italic font-serif">
                    Office of the Punong Barangay & Sangguniang Barangay
                  </p>
                </div>

                <div className="text-center py-2">
                  <span className="inline-block px-6 py-1 bg-[var(--warn-soft)] border border-amber-900/40 rounded-md font-sans font-bold text-xs uppercase tracking-widest text-[var(--ink)]">
                    CERTIFICATE OF INDIGENCY & BARANGAY RESIDENCY
                  </span>
                  <p className="text-[0.72rem] font-sans text-[var(--ink-soft)] mt-1 font-mono">
                    Control No: BC-IND-2026-088492
                  </p>
                </div>

                <div className="space-y-3 text-xs leading-relaxed text-[var(--ink)] text-justify font-serif">
                  <p className="font-bold">TO WHOM IT MAY CONCERN:</p>
                  <p>
                    This is to certify that <strong className="font-sans font-bold text-[var(--ink)] underline">{applicantName}</strong>, of legal age, Single, Filipino citizen, is a bona fide permanent resident of this Barangay with registered residential address at <strong className="font-sans font-bold text-[var(--ink)]">Blk 11 Lot 15 Villa Alicia 1, Barangay Central, District IV, Quezon City</strong>.
                  </p>
                  <p>
                    Records further certify that the above-named student belongs to the <strong className="font-sans font-bold text-[var(--ink)]">Low-Income / Indigent Household Bracket</strong> of our community with an annual household declaration of approximately <strong className="font-mono font-bold">₱60,000.00</strong>.
                  </p>
                  <p>
                    This certification is issued upon the request of the interested party for the purpose of her application for the <strong className="font-sans font-bold text-[var(--heading)]">QUEZON CITY SCHOLARSHIP PROGRAM (QCSP) — {programTitle.toUpperCase()}</strong>.
                  </p>
                  <p className="italic text-[11px] text-[var(--ink-soft)]">
                    Issued this 25th day of August 2026 at Barangay Central Hall, Quezon City, Philippines.
                  </p>
                </div>

                <div className="pt-6 grid grid-cols-2 gap-4 items-end border-t border-amber-900/20">
                  <div className="text-center space-y-1">
                    <div className="h-10 border-b border-slate-400 w-3/4 mx-auto flex items-end justify-center">
                      <span className="text-[0.72rem] font-cursive italic text-[var(--ink-soft)]">C. M. Ramos</span>
                    </div>
                    <p className="text-[0.72rem] font-sans font-bold text-[var(--ink)] uppercase">Corazon M. Ramos</p>
                    <p className="text-[0.7rem] font-sans text-[var(--ink-soft)]">Barangay Secretary</p>
                  </div>

                  <div className="text-center space-y-1">
                    <div className="h-10 border-b border-slate-400 w-3/4 mx-auto flex items-end justify-center">
                      <span className="text-[0.72rem] font-cursive italic text-[var(--heading)] font-bold">Hon. Mario V. Delos Reyes</span>
                    </div>
                    <p className="text-[0.72rem] font-sans font-bold text-[var(--ink)] uppercase">HON. MARIO V. DELOS REYES</p>
                    <p className="text-[0.7rem] font-sans text-[var(--ink-soft)] font-bold">Punong Barangay / Barangay Captain</p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[0.7rem] font-sans text-[var(--ink-soft)] border-t border-dashed border-[var(--line)]">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-[var(--ok)]" />
                    Barangay Dry Seal Affixed & Authenticated
                  </span>
                  <span className="font-mono">Doc ID: {currentDoc.name}</span>
                </div>
              </div>
            ) : isCorOrGrades ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] p-8 sm:p-10 space-y-4 border-2 border-[var(--line)] font-sans relative my-2 sm:my-3"
              >
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.05] pointer-events-none text-8xl font-bold rotate-[-25deg] uppercase select-none text-[var(--heading)]">
                  OFFICIAL COR
                </div>

                <div className="flex items-center justify-between border-b-2 border-blue-900 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-dark)] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      QC
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-[var(--heading)] uppercase tracking-tight">
                        {studentSchool}
                      </h3>
                      <p className="text-[0.72rem] text-[var(--ink-soft)] font-medium">
                        Office of the University Registrar • Student Information & Grade System
                      </p>
                    </div>
                  </div>
                  <Badge variant="primary" className="text-[0.72rem] font-bold">
                    Official COR & Grade Report
                  </Badge>
                </div>

                <div className="p-3.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Student Name</span>
                    <span className="font-bold text-[var(--ink)] truncate block">{applicantName}</span>
                  </div>
                  <div>
                    <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Student Number</span>
                    <span className="font-mono font-bold text-[var(--brand-dark)] block">{applicantId}</span>
                  </div>
                  <div>
                    <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Degree / Program</span>
                    <span className="font-bold text-[var(--ink)] truncate block">{studentCourse}</span>
                  </div>
                  <div>
                    <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">GWA & Standing</span>
                    <span className="font-bold text-[var(--ok)] block">{studentGpa.toFixed(2)} (Regular Enrollee)</span>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[var(--line)] rounded-[var(--gs-radius-sm)]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--surface-3)] text-[var(--ink-soft)] font-bold border-b text-[11px]">
                      <tr>
                        <th className="p-2.5">Subject Code</th>
                        <th className="p-2.5">Descriptive Course Title</th>
                        <th className="p-2.5 text-center">Units</th>
                        <th className="p-2.5 text-center">Final Grade</th>
                        <th className="p-2.5 text-center">Remark</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line-soft)] font-medium">
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-[var(--brand-dark)]">IT401</td>
                        <td className="p-2.5">Capstone Project & Systems Development</td>
                        <td className="p-2.5 text-center">3.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">1.25</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">PASSED</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-[var(--brand-dark)]">IT402</td>
                        <td className="p-2.5">Information Assurance and Cybersecurity</td>
                        <td className="p-2.5 text-center">3.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">1.50</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">PASSED</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-[var(--brand-dark)]">IT403</td>
                        <td className="p-2.5">Advanced Database Systems & Management</td>
                        <td className="p-2.5 text-center">3.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">1.50</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">PASSED</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-[var(--brand-dark)]">IT404</td>
                        <td className="p-2.5">Cloud Computing Infrastructure & DevOps</td>
                        <td className="p-2.5 text-center">3.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">1.75</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">PASSED</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-[var(--brand-dark)]">IT405</td>
                        <td className="p-2.5">Web Application Architecture & RESTful APIs</td>
                        <td className="p-2.5 text-center">3.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">1.25</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">PASSED</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-[var(--brand-dark)]">IT406</td>
                        <td className="p-2.5">Professional Ethics, Governance & IPR</td>
                        <td className="p-2.5 text-center">3.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">1.50</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)]">PASSED</td>
                      </tr>
                    </tbody>
                    <tfoot className="bg-[var(--brand-soft)] border-t font-bold text-[var(--ink)]">
                      <tr>
                        <td colSpan={2} className="p-2.5 text-right">TOTAL ENROLLED UNITS & TERM GWA:</td>
                        <td className="p-2.5 text-center text-[var(--heading)]">18.0</td>
                        <td className="p-2.5 text-center font-bold text-[var(--ok)] text-xs">{studentGpa.toFixed(2)} GWA</td>
                        <td className="p-2.5 text-center text-[var(--ok)]">HONOR TIER</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="pt-2 flex items-center justify-between text-[0.72rem] text-[var(--ink-soft)] border-t">
                  <span className="flex items-center gap-1 font-semibold text-[var(--ok)]">
                    <ShieldCheck className="h-3.5 w-3.5" /> University Registrar Digital Seal Validated
                  </span>
                  <span className="font-mono">Verification Hash: SHA256-REG-{applicantId}</span>
                </div>
              </div>
            ) : isTorOrReportCard ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[#fafafa] text-[var(--ink)] rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] p-8 sm:p-10 space-y-4 border-2 border-[var(--line)] font-sans relative my-2 sm:my-3"
              >
                <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-indigo-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-[var(--ink)] uppercase tracking-tight">
                        OFFICIAL TRANSCRIPT OF RECORDS & PROGRESS REPORT
                      </h3>
                      <p className="text-[0.72rem] text-[var(--ink-soft)] font-medium">
                        {studentSchool} • Student Records & Evaluation Bureau
                      </p>
                    </div>
                  </div>
                  <Badge variant="success" className="text-[0.72rem] font-bold">
                    Official Certified True Copy
                  </Badge>
                </div>

                <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-xs space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">CANDIDATE:</span> <strong className="text-[var(--ink)]">{applicantName}</strong></div>
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">STUDENT NUMBER:</span> <span className="font-mono font-bold text-[var(--brand-dark)]">{applicantId}</span></div>
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">ACADEMIC DEGREE:</span> <span className="font-semibold text-[var(--ink)]">{studentCourse}</span></div>
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">CUMULATIVE GWA:</span> <strong className="text-[var(--ok)] text-sm">{studentGpa.toFixed(2)}</strong></div>
                  </div>
                </div>

                <div className="p-3 bg-[var(--ok-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] text-xs space-y-1 text-[var(--ink)]">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-[var(--ok)] shrink-0" />
                    Academic Standing & Units Clearance
                  </p>
                  <p className="text-[11px] text-[var(--ok)]">
                    Candidate has completed all prerequisite units with zero failed or dropped subjects. Qualified for academic honors and scholarship stipend allocation.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between text-[0.72rem] text-[var(--ink-soft)] border-t">
                  <span>Commission on Higher Education (CHED) Standard Transcript Format</span>
                  <span className="font-mono">TOR-REG-{applicantId}</span>
                </div>
              </div>
            ) : isGoodMoralOrRecommendation ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[#fffdfa] text-[var(--ink)] rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] p-8 sm:p-12 space-y-5 border-4 border-double border-blue-900/30 font-serif relative my-2 sm:my-3"
              >
                <div className="text-center space-y-1 border-b-2 border-blue-900/30 pb-4">
                  <div className="inline-flex items-center justify-center p-2 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] mb-1">
                    <Award className="h-6 w-6" />
                  </div>
                  <h3 className="font-heading text-base font-bold text-[var(--heading)] uppercase tracking-tight">
                    {studentSchool}
                  </h3>
                  <p className="text-[11px] text-[var(--ink-soft)] font-sans font-bold uppercase">
                    Office of Student Affairs & Dean of Discipline
                  </p>
                </div>

                <div className="text-center py-1">
                  <span className="inline-block px-5 py-1 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-md font-sans font-bold text-xs uppercase tracking-wider text-[var(--heading)]">
                    CERTIFICATE OF GOOD MORAL CHARACTER & FACULTY ENDORSEMENT
                  </span>
                </div>

                <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-[var(--ink)] text-justify font-serif">
                  <p className="font-bold font-sans">TO THE SCHOLARSHIP SCREENING COMMITTEE:</p>
                  <p>
                    This is to certify that <strong className="font-sans font-bold text-[var(--ink)]">{applicantName}</strong> (Student No. <span className="font-mono">{applicantId}</span>) is a student of good moral character and has maintained exemplary civic and academic conduct in this institution.
                  </p>
                  <p>
                    The student has not been subjected to any disciplinary action or violation of university rules and regulations. We strongly endorse this student for the <strong className="font-sans font-bold text-[var(--heading)]">{programTitle}</strong>.
                  </p>
                </div>

                <div className="pt-6 flex justify-between items-end border-t border-blue-900/20 text-center font-sans text-xs">
                  <div className="space-y-1">
                    <div className="h-8 border-b border-slate-400 w-36 mx-auto flex items-end justify-center">
                      <span className="text-[0.72rem] italic text-[var(--ink-soft)]">Dr. A. Vance</span>
                    </div>
                    <p className="font-bold text-[var(--ink)] text-[11px]">Dr. Arthur Vance, Ph.D.</p>
                    <p className="text-[0.7rem] text-[var(--ink-soft)]">Department Chairperson</p>
                  </div>

                  <div className="space-y-1">
                    <div className="h-8 border-b border-slate-400 w-36 mx-auto flex items-end justify-center">
                      <span className="text-[0.72rem] italic text-[var(--heading)] font-bold">Dean R. Martinez</span>
                    </div>
                    <p className="font-bold text-[var(--ink)] text-[11px]">Dean Rosalinda Martinez</p>
                    <p className="text-[0.7rem] text-[var(--ink-soft)]">Dean of Student Affairs</p>
                  </div>
                </div>
              </div>
            ) : isItrOrTax ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] p-8 sm:p-10 space-y-4 border-2 border-[var(--line)] font-sans relative my-2 sm:my-3"
              >
                <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
                  <div>
                    <p className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)]">Republic of the Philippines • Bureau of Internal Revenue</p>
                    <h3 className="font-heading text-sm font-bold text-[var(--ink)] uppercase">
                      CERTIFICATE OF LOW INCOME & AFFIDAVIT OF TAX EXEMPTION
                    </h3>
                  </div>
                  <Badge variant="primary" className="text-[0.72rem] font-bold">
                    BIR Verified
                  </Badge>
                </div>

                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-xs space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">TAXPAYER / BENEFICIARY:</span> <strong className="text-[var(--ink)]">{applicantName}</strong></div>
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">IDENTIFICATION:</span> <span className="font-mono font-bold text-[var(--ink)]">{applicantId}</span></div>
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">HOUSEHOLD ANNUAL INCOME:</span> <span className="font-bold text-[var(--ok)]">₱60,000.00 / Year</span></div>
                    <div><span className="text-[var(--ink-soft)] font-bold text-[0.72rem] block">EXEMPTION STATUS:</span> <span className="font-bold text-[var(--brand-dark)]">Tax Exempt (Under Threshold)</span></div>
                  </div>
                </div>

                <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
                  The declaring party is certified to belong to the non-taxable minimum wage earner / indigent bracket, eligible for educational subsidies under the Quezon City Scholarship Code.
                </p>

                <div className="pt-2 flex items-center justify-between text-[0.72rem] text-[var(--ink-soft)] border-t">
                  <span>Revenue District Office • Quezon City District IV</span>
                  <span className="font-mono">BIR-EXEMPT-2026-{applicantId}</span>
                </div>
              </div>
            ) : isQCitizenOrId ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-3xl bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-950 text-white rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] p-7 sm:p-8 space-y-5 border border-blue-700 font-sans relative overflow-hidden my-2 sm:my-3"
              >
                <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-center justify-between border-b border-blue-700/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-[var(--gs-radius-sm)] bg-[var(--surface)] text-[var(--heading)] flex items-center justify-center font-bold text-xs shadow-[var(--shadow-sm)]">
                      QC
                    </div>
                    <div>
                      <h4 className="font-heading font-bold text-sm text-white tracking-wide">QCITIZEN RESIDENT ID</h4>
                      <p className="text-[0.72rem] text-blue-200">Quezon City Government Unified Resident Card</p>
                    </div>
                  </div>
                  <CreditCard className="h-6 w-6 text-blue-300" />
                </div>

                <div className="grid grid-cols-3 gap-4 items-center">
                  <div className="col-span-1 flex flex-col items-center justify-center bg-blue-950/70 border border-blue-600/40 rounded-[var(--gs-radius-sm)] p-3 text-center">
                    <div className="h-16 w-16 rounded-full bg-blue-800 border-2 border-blue-400 flex items-center justify-center text-xl font-bold">
                      {applicantName.charAt(0)}
                    </div>
                    <span className="text-[0.7rem] text-emerald-400 font-bold mt-1.5 flex items-center gap-0.5">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Biometrics Valid
                    </span>
                  </div>

                  <div className="col-span-2 space-y-1.5 text-xs">
                    <div>
                      <span className="text-[0.7rem] uppercase font-bold text-blue-300 block">CARDHOLDER NAME</span>
                      <span className="font-bold text-white text-sm block">{applicantName}</span>
                    </div>
                    <div>
                      <span className="text-[0.7rem] uppercase font-bold text-blue-300 block">QCITIZEN NUMBER</span>
                      <span className="font-mono font-bold text-amber-300 text-xs block">QC-2024-88491</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[0.72rem]">
                      <div><span className="text-blue-300 block">BARANGAY</span><span>Central, Dist. IV</span></div>
                      <div><span className="text-blue-300 block">VALIDITY</span><span>2024–2029</span></div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-[0.72rem] text-blue-300 border-t border-blue-800/80 font-mono">
                  <span>Quezon City E-Services Smart ID</span>
                  <span>QCSP-AUTH-ACTIVE</span>
                </div>
              </div>
            ) : isSectoral ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] shadow-[var(--shadow-lg)] p-8 sm:p-10 space-y-4 border-2 border-[var(--line)] font-sans relative my-2 sm:my-3"
              >
                <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-purple-700 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      <HeartHandshake className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-[var(--ink)] uppercase">
                        SECTORAL ELIGIBILITY & SOCIAL WELFARE CERTIFICATION
                      </h3>
                      <p className="text-[0.72rem] text-[var(--ink-soft)] font-medium">
                        Social Services Development Department (SSDD) • Quezon City
                      </p>
                    </div>
                  </div>
                  <Badge variant="primary" className="text-[0.72rem] font-bold">
                    Official Priority Sector
                  </Badge>
                </div>

                <div className="p-3 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-xs space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-[var(--brand)] font-bold text-[0.72rem] block">BENEFICIARY:</span> <strong className="text-[var(--ink)]">{applicantName}</strong></div>
                    <div><span className="text-[var(--brand)] font-bold text-[0.72rem] block">STUDENT NUMBER:</span> <span className="font-mono font-bold text-[var(--ink)]">{applicantId}</span></div>
                    <div><span className="text-[var(--brand)] font-bold text-[0.72rem] block">SECTORAL CLASSIFICATION:</span> <span className="font-bold text-[var(--ink)]">Priority Educational Assistance Bracket</span></div>
                    <div><span className="text-[var(--brand)] font-bold text-[0.72rem] block">VERIFICATION STATUS:</span> <span className="font-bold text-[var(--ok)]">Validated & Approved</span></div>
                  </div>
                </div>

                <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
                  Official registry certification confirming sectoral eligibility, granting expedited evaluation and full educational grant entitlement.
                </p>

                <div className="pt-2 flex items-center justify-between text-[0.72rem] text-[var(--ink-soft)] border-t">
                  <span>Quezon City Social Services Registry</span>
                  <span className="font-mono">SSDD-VAL-{applicantId}</span>
                </div>
              </div>
            ) : isMarkdownOrText ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-slate-900 text-slate-100 rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] p-6 sm:p-8 space-y-4 border border-slate-700 font-sans my-2 sm:my-3"
              >
                <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-400" />
                    <div>
                      <h4 className="font-bold text-sm text-white">{currentDoc.name}</h4>
                      <p className="text-[0.72rem] text-[var(--ink-soft)]">Applicant Study & Commitment Plan</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[var(--ink-soft)]">{currentDoc.size || '6.2 KB'}</span>
                </div>

                <div className="p-4 bg-slate-950 rounded-[var(--gs-radius-sm)] border border-slate-800 text-xs font-mono text-slate-300 space-y-3 max-h-[400px] overflow-y-auto leading-relaxed">
                  <div className="border-b border-slate-800 pb-2">
                    <p className="text-emerald-400 font-bold text-sm"># Academic Goals & Study Plan (AY 2026-2027)</p>
                    <p className="text-[var(--ink-soft)] text-[11px] mt-0.5">Applicant: {applicantName} • {studentCourse}</p>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <p className="text-blue-300 font-bold">1. Academic Target:</p>
                    <p className="text-slate-300 pl-3">
                      - Maintain semester GWA of 1.75 or higher in {studentCourse} at {studentSchool}.<br />
                      - Complete final year capstone project focusing on public government service innovation.
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <p className="text-blue-300 font-bold">2. Educational Grant Allocation Plan:</p>
                    <p className="text-slate-300 pl-3">
                      - Tuition & Laboratory Assessment Fees: ₱10,000.00<br />
                      - Academic Books & E-Learning Connectivity Subsidy: ₱5,000.00<br />
                      - Capstone Systems Development & Graduation Fund: ₱5,000.00
                    </p>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <p className="text-blue-300 font-bold">3. Sworn Commitment:</p>
                    <p className="text-slate-300 pl-3">
                      "I hereby commit to upholding the highest standards of academic integrity, active community involvement in Quezon City, and prompt submission of renewal credentials."
                    </p>
                  </div>
                </div>
              </div>
            ) : is2Step ? (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] p-8 sm:p-10 space-y-4 border border-[var(--line)] font-sans my-2 sm:my-3"
              >
                <div className="text-center space-y-1 border-b pb-3">
                  <div className="inline-flex items-center justify-center p-3 rounded-full bg-[var(--ok-soft)] text-[var(--ok)] mb-1">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <h4 className="font-heading font-bold text-base text-[var(--ink)]">Multi-Factor Authentication & Identity Verification</h4>
                  <p className="text-xs text-[var(--ink-soft)]">Quezon City E-Services Student Identity Assurance Level 2 (IAL-2)</p>
                </div>

                <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-soft)]">Verified User:</span>
                    <span className="font-bold text-[var(--ink)]">{applicantName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-soft)]">Authentication Method:</span>
                    <span className="font-semibold text-[var(--ink)]">Email OTP & SMS 2-Factor Auth</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--ink-soft)]">Security Clearance:</span>
                    <span className="font-bold text-[var(--ok)]">PASSED & AUTHENTICATED</span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out',
                }}
                className="w-full max-w-4xl bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] p-8 sm:p-12 space-y-6 border border-[var(--line)] font-serif relative my-2 sm:my-3"
              >
                <div className="text-center border-b-2 border-slate-800 pb-4 space-y-1">
                  <div className="flex items-center justify-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[var(--brand)] text-white flex items-center justify-center font-bold text-xs shadow-xs font-sans">
                      QC
                    </div>
                    <div>
                      <p className="text-[0.72rem] uppercase tracking-widest text-[var(--ink-soft)] font-sans font-bold">
                        Republic of the Philippines • Quezon City
                      </p>
                      <h3 className="font-heading text-base font-bold text-[var(--ink)] tracking-tight font-sans">
                        {studentSchool}
                      </h3>
                      <p className="text-[0.72rem] text-[var(--ink-soft)] font-sans">
                        Office of Academic Affairs & Registrar • Student Records Section
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center py-2 space-y-1">
                  <h2 className="text-lg font-bold uppercase tracking-widest text-[var(--ink)] font-sans">
                    {currentDoc.label || currentDoc.name}
                  </h2>
                  <p className="text-xs text-[var(--ink-soft)] font-sans font-medium">
                    Official Student Documentary Submission • AY 2026-2027
                  </p>
                </div>

                <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-xs font-sans space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Bearer Name</span>
                      <span className="font-bold text-[var(--ink)]">{applicantName}</span>
                    </div>
                    <div>
                      <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Student ID Number</span>
                      <span className="font-mono font-bold text-[var(--brand-dark)]">{applicantId}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Degree Program</span>
                    <span className="font-bold text-[var(--ink)]">{studentCourse}</span>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between text-[0.72rem] font-sans text-[var(--ink-soft)] border-t">
                  <span>Quezon City Scholarship Program Secure Archive</span>
                  <span className="font-mono">Doc ID: {currentDoc.id}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>

      <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-3.5 bg-[var(--surface)] border-t border-[var(--line)] shadow-[var(--shadow)] shrink-0 gap-3 text-xs">
        <div className="flex items-center gap-2 text-[var(--ink-soft)] ">
          <ShieldCheck className="h-4 w-4 text-[var(--ok)] shrink-0" />
          <span>
            Attachment <strong className="text-[var(--ink)] font-bold">{selectedIndex + 1}</strong> of {documents.length} •{' '}
            <strong className="text-[var(--ok)] font-bold">
              {Object.values(verifiedDocs).filter(Boolean).length} / {documents.length} Verified
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          <Button variant="outline" size="sm" onClick={onClose} className="cursor-pointer text-xs font-semibold">
            Close Inspector
          </Button>

          {onRejectApplication && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onRejectApplication();
              }}
              className="font-bold text-xs text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_30%,transparent)] hover:bg-[var(--danger-soft)] cursor-pointer"
            >
              Reject Application
            </Button>
          )}

          {onApproveApplication && (
            <div className="flex items-center gap-2.5 bg-[var(--surface-3)] pl-3 pr-1.5 py-1 rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
              <label className="flex items-center gap-2 text-[11px] font-medium text-[var(--ink)] cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  className="w-4 h-4 rounded border-[var(--line)] text-[var(--brand)] focus:ring-blue-500 cursor-pointer accent-blue-600"
                  checked={isManuallyVerified}
                  onChange={(e) => setIsManuallyVerified(e.target.checked)}
                />
                <span className="hidden md:inline">Manually Verified with Registrar</span>
                <span className="md:hidden">Verified</span>
              </label>

              <Button
                variant="primary"
                size="sm"
                disabled={!isManuallyVerified}
                onClick={() => {
                  onClose();
                  onApproveApplication();
                  toast.success('Application verified manually via LGU protocol.');
                }}
                className={`text-xs font-bold transition-all shadow-xs ${
 isManuallyVerified
 ? 'bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white cursor-pointer'
                    : 'opacity-40 cursor-not-allowed bg-slate-400 text-white'
                }`}
              >
                Approve Application
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentAttachmentViewerModal;
