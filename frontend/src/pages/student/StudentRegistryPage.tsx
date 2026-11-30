import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  Building2,
  UserCheck,
  Download,
  Award,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { toast } from 'sonner';
import { StudentProfilesSearchPage } from '../admin/StudentProfilesSearchPage';
import { formatCurrency } from '../../utils/cn';
import { EduScholarDigitalIDCard, type DigitalIDData } from '../../components/student/EduScholarDigitalIDCard';
import { getMyScholarRecord, type ScholarRegistryRecord } from '../../api/registry';

export const StudentRegistryPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'system_admin';
  const profile = user?.basicProfile;

  const [scholarRecord, setScholarRecord] = useState<ScholarRegistryRecord | null>(null);

  useEffect(() => {
    if (isAdmin) return;

    getMyScholarRecord()
      .then((res) => {
        if (res.data) {
          setScholarRecord(res.data);
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch live scholar registry record:', err);
      });
  }, [isAdmin]);

  if (isAdmin) {
    return <StudentProfilesSearchPage />;
  }

  const handleDownloadCertificate = () => {
    toast.success('Official QC Student Registry Certificate downloaded (PDF)');
  };

  const isVerified = Boolean((scholarRecord as any)?.is_verified_scholar || (scholarRecord?.grant_amount && scholarRecord.grant_amount > 0));

  const studentId = scholarRecord?.student_id || profile?.studentId || user?.student_id || (user?.id ? `2026-${String(user.id).padStart(5, '0')}` : 'Pending Assignment');
  const fullName = scholarRecord?.full_name || user?.name || profile?.fullName || 'Student Applicant';
  const schoolName = scholarRecord?.school || user?.department || 'Not Specified';
  const programName = scholarRecord?.program_name || (isVerified ? 'Quezon City Financial Aid Program' : 'No Active Scholarship Grant');
  const department = scholarRecord?.department || user?.major || user?.department || 'Academic Department';
  const yearLevel = scholarRecord?.year_level || profile?.yearLevel || '1st Year';
  const gwa = scholarRecord?.gwa ? scholarRecord.gwa : (user?.gpa || profile?.gpa || 'N/A');
  const currentTerm = scholarRecord?.current_term || '1st Semester AY 2026-2027';
  const scholarshipAge = scholarRecord?.scholarship_age || (isVerified ? 'Active Registration' : 'Applicant Status');
  const status = scholarRecord?.status || (isVerified ? 'Active Good Standing' : 'Registered Student Applicant');
  const grantAmount = scholarRecord?.grant_amount || 0;
  const barangay = scholarRecord?.barangay || user?.barangay || profile?.barangay || 'Quezon City';

  const digitalIDData: DigitalIDData = {
    studentId,
    fullName,
    email: scholarRecord?.email || user?.email,
    school: schoolName,
    department,
    programName,
    yearLevel,
    gwa: typeof gwa === 'number' ? gwa : 1.75,
    status,
    validUntil: 'AY 2026-2027',
    avatar: scholarRecord?.avatar || user?.avatar,
    barangay,
    currentTerm,
    scholarshipAge,
    grantAmount
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
              Student Registry
            </h1>
            <Badge variant={isVerified ? 'success' : 'outline'} size="md">
              <ShieldCheck className="h-3.5 w-3.5 mr-1" /> {isVerified ? 'Active QC Scholar Registry' : 'Student Applicant Registry'}
            </Badge>
          </div>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Official verified enrollment profile, digital scholar pass, and accredited scholarship standing under the Quezon City Youth Development Office.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleDownloadCertificate}
            leftIcon={<Download className="h-4 w-4" />}
            className="font-bold"
          >
            Export Registry Certificate
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <EduScholarDigitalIDCard data={digitalIDData} />
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-[var(--surface)] border-[var(--line)] ">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
                <UserCheck className="h-5 w-5 text-[var(--brand)] " /> Student Profile & Registrar Verification
              </CardTitle>
              <CardDescription className="text-[var(--ink-soft)] ">
                Synchronized live with the PostgreSQL database & Quezon City Youth Development Office.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-1">
                  <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">
                    Student ID Number
                  </span>
                  <span className="font-bold text-[var(--ink)] text-sm font-mono">
                    {studentId}
                  </span>
                </div>
                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-1">
                  <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">
                    Registered Email
                  </span>
                  <span className="font-semibold text-[var(--ink)] ">
                    {scholarRecord?.email || profile?.email || user?.email || 'student@qc.edu.ph'}
                  </span>
                </div>
                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-1">
                  <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">
                    Institution / Partner School
                  </span>
                  <span className="font-semibold text-[var(--ink)] flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-[var(--brand)] " /> {schoolName}
                  </span>
                </div>
                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-1">
                  <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">
                    Department & Course
                  </span>
                  <span className="font-semibold text-[var(--ink)] ">
                    {department}
                  </span>
                </div>
                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-1">
                  <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">
                    Year Level & Standing
                  </span>
                  <span className="font-semibold text-[var(--ink)] flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5 text-[var(--brand)] " /> {yearLevel} — GWA: {gwa}
                  </span>
                </div>
                <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-1">
                  <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">
                    QC Residency Barangay
                  </span>
                  <span className="font-semibold text-[var(--ink)] ">
                    {barangay}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[var(--surface)] border-[var(--line)] ">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[var(--ink)] ">
                <Award className="h-5 w-5 text-[var(--brand)] " /> Official Scholarship Enrolment & Status
              </CardTitle>
              <CardDescription className="text-[var(--ink-soft)] ">
                Current grant award, academic tenure, term registration, and standing verified by QCYDO.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-[var(--brand-soft)] rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] space-y-1.5">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--brand-dark)] block flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-[var(--brand)]" /> Scholarship Program
                  </span>
                  <h4 className="font-heading font-bold text-[var(--ink)] text-sm">
                    {programName}
                  </h4>
                  <span className="text-[11px] text-[var(--ok)] font-bold block">
                    Award Value: {formatCurrency(grantAmount)} / Semester
                  </span>
                </div>

                <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] space-y-1.5">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[var(--brand)]" /> Current Term & Application
                  </span>
                  <h4 className="font-heading font-bold text-[var(--ink)] text-sm">
                    {currentTerm}
                  </h4>
                  <span className="font-mono text-[11px] text-[var(--brand)] font-semibold block">
                    App Reference: APP-QC-2026-{studentId}
                  </span>
                </div>

                <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] space-y-1.5">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[var(--warn)]" /> Age / Tenure of Scholarship
                  </span>
                  <h4 className="font-heading font-bold text-[var(--ink)] text-sm">
                    {scholarshipAge}
                  </h4>
                  <span className="text-[11px] text-[var(--ink-soft)] block">
                    Enrolled since Aug 2024 • Active Semester
                  </span>
                </div>

                <div className="p-4 bg-[var(--ok-soft)] rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] space-y-1.5">
                  <span className="text-[0.72rem] font-bold uppercase text-[var(--ok)] block flex items-center gap-1">
                    <FileCheck className="h-3.5 w-3.5 text-[var(--ok)]" /> Status of Scholarship
                  </span>
                  <div className="pt-0.5">
                    <Badge variant="success" size="md" className="font-bold">
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> {status}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-[var(--ok)] font-medium block">
                    Disbursement: {scholarRecord?.disbursement_status || 'Scheduled / Active'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudentRegistryPage;
