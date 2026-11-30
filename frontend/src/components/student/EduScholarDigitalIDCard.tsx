import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Building2,
  GraduationCap,
  QrCode,
  RotateCw,
  Printer,
  Download,
  Copy,
  User,
  BookOpen
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { toast } from 'sonner';

export interface DigitalIDData {
  studentId: string;
  fullName: string;
  email?: string;
  school: string;
  department?: string;
  programName: string;
  yearLevel?: string;
  gwa?: number | string;
  status: string;
  validUntil?: string;
  avatar?: string;
  barangay?: string;
  currentTerm?: string;
  scholarshipAge?: string;
  grantAmount?: number;
}

interface EduScholarDigitalIDCardProps {
  data: DigitalIDData;
  className?: string;
}

export const EduScholarDigitalIDCard: React.FC<EduScholarDigitalIDCardProps> = ({ data, className = '' }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  const verificationUrl = `https://eduscholar.qc.gov.ph/verify?id=${encodeURIComponent(data.studentId)}&name=${encodeURIComponent(data.fullName)}`;
  const qrPayload = JSON.stringify({
    system: 'EduScholar QCSP',
    studentId: data.studentId,
    fullName: data.fullName,
    school: data.school,
    program: data.programName,
    status: data.status || 'Active & Good Standing',
    term: data.currentTerm || 'AY 2026-2027',
    verifyUrl: verificationUrl
  });

  const handleCopyId = () => {
    navigator.clipboard.writeText(data.studentId);
    toast.success(`Student ID (${data.studentId}) copied to clipboard!`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPass = () => {
    toast.success(`Official Digital Scholar Pass (${data.studentId}.pdf) downloading...`);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="relative group perspective-1000 w-full max-w-[360px] mx-auto min-h-[540px]">
        <div
          className={`relative w-full h-full transition-all duration-700 transform-style-preserve-3d ${
 isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          <div className="w-full bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] border border-[var(--line)] overflow-hidden relative backface-hidden min-h-[540px] flex flex-col justify-between select-none">
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
              style={{ backgroundImage: 'url("/scholar_id_front.png")' }}
            />

            <div className="relative z-10 flex flex-col h-full justify-between p-5 pt-6 text-[var(--ink)]">
              <div className="h-10" />

              <div className="flex justify-center mt-3">
                <div 
                  className="w-[145px] h-[178px] rounded-[var(--gs-radius)] overflow-hidden border-[3px] border-[#a07b3b] shadow-[var(--shadow-sm)] bg-slate-200 cursor-pointer hover:scale-102 transition-transform"
                  onClick={() => setShowQRModal(true)}
                  title="Click to view QR Verification"
                >
                  <img
                    src={
                      data.avatar ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={data.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="text-center mt-3 mb-1">
                <h2 className="font-heading font-bold text-lg text-[#8f6d2b] tracking-wide uppercase px-2 truncate">
                  {data.fullName || 'STUDENT NAME'}
                </h2>
                <span className="font-heading font-bold text-xs text-[#8f6d2b] tracking-wider uppercase block">
                  SCHOLAR
                </span>
              </div>

              <div className="space-y-3.5 px-3 mb-6 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#1b3a6b] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="flex-1 border-b border-slate-900/60 pb-0.5">
                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] tracking-wider block">
                      STUDENT NUMBER:
                    </span>
                    <span className="font-bold text-[var(--ink)] font-mono text-xs">
                      {data.studentId || '2026-00001'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#b82229] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="flex-1 border-b border-slate-900/60 pb-0.5">
                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] tracking-wider block">
                      SCHOOL:
                    </span>
                    <span className="font-bold text-[var(--ink)] text-xs truncate block">
                      {data.school || 'Quezon City University (QCU)'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#d49919] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div className="flex-1 border-b border-slate-900/60 pb-0.5">
                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] tracking-wider block">
                      SCHOLARSHIP PROGRAM:
                    </span>
                    <span className="font-bold text-[var(--ink)] text-xs truncate block">
                      {data.programName || 'Quezon City Financial Aid'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#1b5e8a] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="flex-1 border-b border-slate-900/60 pb-0.5">
                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] tracking-wider block">
                      S.Y.:
                    </span>
                    <span className="font-bold text-[var(--ink)] text-xs">
                      {data.currentTerm || '2026–2027'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="h-6" />
            </div>
          </div>

          <div className="w-full bg-[var(--surface)] text-[var(--ink)] rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] border border-[var(--line)] overflow-hidden relative backface-hidden rotate-y-180 absolute inset-0 min-h-[540px] flex flex-col justify-between select-none">
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat z-0"
              style={{ backgroundImage: 'url("/scholar_id_back.png")' }}
            />

            <div className="relative z-10 flex flex-col h-full justify-between p-5 pt-6 text-[var(--ink)]">
              <div className="text-center mt-6">
                <span className="font-heading font-bold text-xs text-[var(--ink)] tracking-wide uppercase">
                  SCAN FOR VERIFICATION & CONTACT INFO
                </span>
              </div>

              <div className="flex justify-center my-2">
                <div 
                  className="bg-[var(--surface)] p-2.5 rounded-[var(--gs-radius-sm)] border-2 border-slate-900 shadow-[var(--shadow-sm)] cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setShowQRModal(true)}
                  title="Click to zoom verification QR code"
                >
                  <QRCodeSVG value={qrPayload} size={135} level="H" />
                </div>
              </div>

              <div className="text-center">
                <span className="font-heading font-bold text-xs text-[var(--ink)] tracking-wider uppercase block">
                  EMERGENCY CONTACT & ADDRESS
                </span>
              </div>

              <div className="space-y-2.5 px-3 text-xs mb-8">
                <div className="border-b border-slate-900/60 pb-0.5 flex items-baseline justify-between gap-2">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] shrink-0">FULL NAME:</span>
                  <span className="font-bold text-[var(--ink)] text-xs truncate">{data.fullName}</span>
                </div>

                <div className="border-b border-slate-900/60 pb-0.5 flex items-baseline justify-between gap-2">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] shrink-0">RELATIONSHIP:</span>
                  <span className="font-bold text-[var(--ink)] text-xs">Guardian / Parent</span>
                </div>

                <div className="border-b border-slate-900/60 pb-0.5 flex items-baseline justify-between gap-2">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] shrink-0">CONTACT NUMBER(S):</span>
                  <span className="font-bold text-[var(--ink)] font-mono text-xs">+63 917 890 1234</span>
                </div>

                <div className="border-b border-slate-900/60 pb-0.5 flex items-baseline justify-between gap-2">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ink)] shrink-0">COMPLETE ADDRESS:</span>
                  <span className="font-bold text-[var(--ink)] text-[11px] truncate">{data.barangay ? `${data.barangay}, Quezon City` : 'Quezon City, Metro Manila'}</span>
                </div>
              </div>

              <div className="h-10" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-[var(--surface)] rounded-[var(--gs-radius)] border border-[var(--line)] shadow-sm">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setIsFlipped(!isFlipped)}
          leftIcon={<RotateCw className="h-4 w-4 text-[var(--brand)] " />}
          className="font-bold text-xs"
        >
          {isFlipped ? 'Show Front Side' : 'Flip to Back Side'}
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyId}
            leftIcon={<Copy className="h-4 w-4 text-[var(--ink-soft)] " />}
            className="font-bold text-xs"
            title="Copy Student ID"
          >
            Copy ID
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowQRModal(true)}
            leftIcon={<QrCode className="h-4 w-4 text-[var(--brand)] " />}
            className="font-bold text-xs"
          >
            Show QR
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleDownloadPass}
            leftIcon={<Download className="h-4 w-4" />}
            className="font-bold text-xs"
          >
            Export Pass (PDF)
          </Button>
        </div>
      </div>

      <Modal
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
        title="Official EduScholar QR Verification Pass"
        maxWidth="md"
      >
        <div className="space-y-6 text-center py-2">
          <div className="flex justify-center">
            <Badge variant="success" size="md" className="px-3 py-1 font-bold">
              <ShieldCheck className="h-4 w-4 mr-1.5" /> Official QCYDO Verified Scholar
            </Badge>
          </div>

          <div className="flex flex-col items-center justify-center p-6 bg-[color-mix(in_srgb,var(--brand)_7%,var(--surface))] rounded-[var(--gs-radius)] border border-[var(--line)] shadow-inner space-y-4">
            <div className="p-4 bg-[var(--surface)] rounded-[var(--gs-radius)] shadow-[var(--shadow)] border-4 border-amber-400/80">
              <QRCodeSVG value={qrPayload} size={180} level="H" includeMargin={true} />
            </div>
            <div className="space-y-1">
              <p className="font-mono text-xs font-bold text-[var(--ink)] ">
                ID: {data.studentId}
              </p>
              <p className="text-[11px] text-[var(--ink-soft)] ">
                Scan with any QR scanner to verify authentic QCYDO scholarship standing.
              </p>
            </div>
          </div>

          <div className="text-left bg-[var(--surface-2)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] space-y-2 text-xs">
            <div className="flex justify-between border-b border-[var(--line)] pb-2">
              <span className="text-[var(--ink-soft)] ">Scholar Name:</span>
              <span className="font-bold text-[var(--ink)] ">{data.fullName}</span>
            </div>
            <div className="flex justify-between border-b border-[var(--line)] pb-2">
              <span className="text-[var(--ink-soft)] ">Institution:</span>
              <span className="font-semibold text-[var(--ink)] ">{data.school}</span>
            </div>
            <div className="flex justify-between border-b border-[var(--line)] pb-2">
              <span className="text-[var(--ink-soft)] ">Program Track:</span>
              <span className="font-semibold text-[var(--brand)] ">{data.programName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-soft)] ">Security Hash:</span>
              <span className="font-mono text-[0.72rem] text-[var(--ink-soft)] ">
                QCSP-HASH-2026-X89F2A
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={handlePrint} leftIcon={<Printer className="h-4 w-4" />}>
              Print Verification Badge
            </Button>
            <Button variant="primary" size="sm" onClick={handleDownloadPass} leftIcon={<Download className="h-4 w-4" />}>
              Download Digital ID Pass
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EduScholarDigitalIDCard;
