import React, { useState, useEffect } from 'react';
import {
  Search,
  Download,
  CheckCircle2,
  ShieldCheck,
  Building2,
  UserCheck,
  GraduationCap,
  Calendar,
  Clock,
  Award,
  BookOpen,
  FileCheck,
  Send,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { INSTALLED_DEPARTMENTS } from '../../utils/departments';
import { formatCurrency } from '../../utils/cn';
import { SendScholarshipNoticeModal, type NoticeRecipient } from '../../components/admin/SendScholarshipNoticeModal';
import { ScholarshipAwardCertificateModal } from '../../components/common/ScholarshipAwardCertificateModal';
import { EduScholarDigitalIDCard } from '../../components/student/EduScholarDigitalIDCard';

export interface StudentProfile {
  id: string;
  studentId: string;
  name: string;
  email: string;
  gpa: number;
  department: string;
  major: string;
  yearLevel: string;
  school: string;
  barangay: string;
  scholarshipTitle: string;
  currentTerm: string;
  applicationNumber: string;
  scholarshipAge: string;
  scholarshipStatus: 'Active & In Good Standing' | 'Active - Renewal Processing' | 'Graduating Scholar' | 'Probationary';
  disbursementAmount: number;
  avatar?: string;
}

import { getScholars } from '../../api/registry';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

export const StudentProfilesSearchPage: React.FC = () => {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedSchool, setSelectedSchool] = useState('All');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  const [noticeRecipient, setNoticeRecipient] = useState<NoticeRecipient | null>(null);
  const [selectedCertStudent, setSelectedCertStudent] = useState<StudentProfile | null>(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchRegistry = async () => {
      try {
        const res = await getScholars();
        if (isMounted) {
          if (res.data && Array.isArray(res.data) && res.data.length > 0) {
            const mapped: StudentProfile[] = res.data.map((s: any) => ({
              id: `STU-${s.id}`,
              studentId: s.student_id,
              name: s.full_name,
              email: s.email,
              gpa: Number(s.gwa) || 1.75,
              department: s.department || 'College of Computer Studies (CCS)',
              major: s.program_name,
              yearLevel: s.year_level || ((s.scholarship_age || '').includes('Year 2') ? '2nd Year' : (s.scholarship_age || '').includes('Year 3') ? '3rd Year' : '1st Year'),
              school: s.school,
              barangay: s.barangay || 'Quezon City',
              scholarshipTitle: s.program_name,
              currentTerm: s.current_term,
              applicationNumber: s.application_code || `APP-QC-2026-${s.student_id}`,
              scholarshipAge: s.scholarship_age,
              scholarshipStatus: (s.status?.includes('Active') ? 'Active & In Good Standing' : 'Active - Renewal Processing') as any,
              disbursementAmount: Number(s.grant_amount) || 10000,
              avatar: s.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
            }));
            setStudents(mapped);
            setExpandedStudentId((prev) => prev || mapped[0]?.id || null);
          } else {
            setStudents([]);
            setExpandedStudentId(null);
          }
        }
      } catch {
        if (isMounted) setStudents([]);
      }
    };

    fetchRegistry();
  }, []);

  useAutoRefresh(() => {
    getScholars().then((res) => {
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: StudentProfile[] = res.data.map((s: any) => ({
          id: `STU-${s.id}`,
          studentId: s.student_id,
          name: s.full_name,
          email: s.email,
          gpa: Number(s.gwa) || 1.75,
          department: s.department || 'College of Computer Studies (CCS)',
          major: s.program_name,
          yearLevel: s.year_level || ((s.scholarship_age || '').includes('Year 2') ? '2nd Year' : (s.scholarship_age || '').includes('Year 3') ? '3rd Year' : '1st Year'),
          school: s.school,
          barangay: s.barangay || 'Quezon City',
          scholarshipTitle: s.program_name,
          currentTerm: s.current_term,
          applicationNumber: s.application_code || `APP-QC-2026-${s.student_id}`,
          scholarshipAge: s.scholarship_age,
          scholarshipStatus: (s.status?.includes('Active') ? 'Active & In Good Standing' : 'Active - Renewal Processing') as any,
          disbursementAmount: Number(s.grant_amount) || 10000,
          avatar: s.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
        }));
        setStudents(mapped);
      }
    }).catch(() => {});
  }, {
    tableNames: ['student_registry', 'users'],
    intervalMs: 5000,
  });

  const filteredStudents = students.filter((stu) => {
    const matchesSearch =
      stu.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stu.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stu.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stu.scholarshipTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stu.school.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stu.applicationNumber.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDept = selectedDepartment === 'All' || stu.department.toLowerCase().includes(selectedDepartment.toLowerCase());
    const matchesSchool = selectedSchool === 'All' || stu.school.toLowerCase().includes(selectedSchool.toLowerCase());

    return matchesSearch && matchesDept && matchesSchool;
  });

  const toggleExpand = (id: string) => {
    setExpandedStudentId(expandedStudentId === id ? null : id);
  };

  const handleExportCSV = () => {
    toast.success('Master QC Student Registry Database exported (CSV)');
    const headers = 'Registry ID,Student ID,Full Name,Email,School / Institution,Department,Major,Year Level,GWA,Scholarship Program,Current Term,Application Number,Scholarship Age / Tenure,Scholarship Status,Disbursement Amount\n';
    const rows = filteredStudents
      .map(
        (s) =>
          `"${s.id}","${s.studentId}","${s.name}","${s.email}","${s.school}","${s.department}","${s.major}","${s.yearLevel}",${s.gpa},"${s.scholarshipTitle}","${s.currentTerm}","${s.applicationNumber}","${s.scholarshipAge}","${s.scholarshipStatus}",${s.disbursementAmount}`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `QC_Student_Registry_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const uniqueSchools = Array.from(new Set(students.map((s) => s.school)));

  if (selectedCertStudent) {
    return (
      <ScholarshipAwardCertificateModal
        isOpen={true}
        onClose={() => setSelectedCertStudent(null)}
        backLabel="Back to Student Registry"
        applicantName={selectedCertStudent.name}
        applicantEmail={selectedCertStudent.email}
        studentId={selectedCertStudent.studentId}
        programTitle={selectedCertStudent.scholarshipTitle}
        awardAmount={selectedCertStudent.disbursementAmount || 10000}
        school={selectedCertStudent.school}
        course={selectedCertStudent.department}
        gpa={selectedCertStudent.gpa}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Student Registry</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Official Quezon City Scholar Master Registry. View enrolled scholarships, current academic terms, applications, institutions, scholarship tenure, and standing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="primary" size="md">
            {students.length} Verified Scholars Enrolled
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="h-4 w-4 text-[var(--brand)] " />}
            className="font-bold whitespace-nowrap"
          >
            Export Master DB
          </Button>
        </div>
      </div>

      <Card className="bg-[var(--surface)] border-[var(--line)] ">
        <CardHeader className="border-b border-[var(--line-soft)] pb-4">
          <div className="flex flex-col lg:flex-row items-center gap-3 w-full">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--ink-soft)]" />
              <input
                type="text"
                placeholder="Search student name, ID (e.g. 2024-00192), school, scholarship program, or application #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] shadow-xs placeholder:text-[var(--ink-soft)]"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-[var(--ink)] font-bold focus:outline-none focus:border-[var(--brand)] cursor-pointer min-w-[200px]"
              >
                <option value="All" className=" ">All Partner Schools</option>
                {uniqueSchools.map((sch) => (
                  <option key={sch} value={sch} className=" ">
                    {sch}
                  </option>
                ))}
              </select>

              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] text-[var(--ink)] font-bold focus:outline-none focus:border-[var(--brand)] cursor-pointer min-w-[190px]"
              >
                <option value="All" className=" ">All Departments</option>
                {INSTALLED_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept} className=" ">
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4 p-0 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase group-label border-b border-[var(--line)] font-bold text-[0.72rem] tracking-wider">
              <tr>
                <th className="p-3.5">Student & ID</th>
                <th className="p-3.5">School & Degree Program</th>
                <th className="p-3.5">Enrolled Scholarship</th>
                <th className="p-3.5">Current Term & App #</th>
                <th className="p-3.5">Scholarship Tenure / Age</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line-soft)] font-sans">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-[var(--ink-soft)]">
                    <GraduationCap className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-[var(--ink)] text-sm">
                      No matching students found in registry
                    </p>
                    <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                      Try adjusting your search terms or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu) => {
                  const isExpanded = expandedStudentId === stu.id;
                  return (
                    <React.Fragment key={stu.id}>
                      <tr
                        onClick={() => toggleExpand(stu.id)}
                        className={`cursor-pointer transition-colors ${
 isExpanded
 ? 'bg-[var(--brand-soft)]  font-medium'
                            : 'hover:bg-[var(--surface-2)] '
                        }`}
                      >
                        <td className="p-3.5">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={stu.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80'}
                              alt={stu.name}
                              className="h-8 w-8 rounded-full object-cover border border-[var(--line)] shrink-0"
                            />
                            <div>
                              <span className="font-bold text-[var(--ink)] block">{stu.name}</span>
                              <span className="font-mono text-[11px] text-[var(--brand)] font-semibold">{stu.studentId}</span>
                            </div>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <span className="font-bold text-[var(--ink)] block text-xs">{stu.school}</span>
                          <span className="text-[11px] text-[var(--ink-soft)] ">{stu.major} • {stu.yearLevel}</span>
                        </td>

                        <td className="p-3.5">
                          <span className="font-bold text-[var(--brand-dark)] block text-xs">{stu.scholarshipTitle}</span>
                          <span className="text-[0.72rem] text-[var(--ok)] font-semibold">{formatCurrency(stu.disbursementAmount)} / sem</span>
                        </td>

                        <td className="p-3.5">
                          <div className="space-y-0.5">
                            <span className="font-semibold text-[var(--ink)] block">{stu.currentTerm}</span>
                            <span className="font-mono text-[0.72rem] text-[var(--ink-soft)] block">{stu.applicationNumber}</span>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5 text-[var(--ink)] ">
                            <Clock className="h-3.5 w-3.5 text-[var(--brand)] shrink-0" />
                            <span className="font-medium text-xs">{stu.scholarshipAge}</span>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <Badge
                            variant={
                              stu.scholarshipStatus.includes('Active')
                                ? 'success'
                                : stu.scholarshipStatus.includes('Graduating')
                                ? 'primary'
                                : 'warning'
                            }
                            size="sm"
                          >
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            {stu.scholarshipStatus}
                          </Badge>
                        </td>

                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(stu.id);
                            }}
                            title={isExpanded ? 'Hide Student Registry Details' : 'View Student Registry Details'}
                            className={`p-2 rounded-[var(--gs-radius-sm)] border transition-all cursor-pointer inline-flex items-center justify-center ${
 isExpanded
 ? 'bg-[var(--brand)] text-white border-[var(--brand)] shadow-sm'
                                : 'bg-[var(--surface)]  text-[var(--ink-soft)]  border-[var(--line)]  hover:text-[var(--brand)]  hover:bg-[var(--brand-soft)]  shadow-xs'
                            }`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[var(--surface-2)] animate-in fade-in slide-in-from-top-1 duration-200">
                          <td colSpan={7} className="p-4 md:p-6 border-y-2 border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[color-mix(in_srgb,var(--brand)_7%,var(--surface))] ">
                            <div className="space-y-5">
                              <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] pb-3">
                                <div className="flex items-center gap-2">
                                  <Badge variant="primary" className="bg-[var(--brand)] text-white font-bold">
                                    <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Verified Student Registry Card
                                  </Badge>
                                  <span className="text-xs text-[var(--ink-soft)] ">
                                    Registry Record ID: <strong className="font-mono text-[var(--ink)] ">{stu.id}</strong>
                                  </span>
                                </div>
                                <span className="text-xs text-[var(--ink-soft)] font-medium hidden sm:inline">
                                  Synchronized with QCYDO Registrar Database
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="md:col-span-1">
                                  <EduScholarDigitalIDCard
                                    data={{
                                      studentId: stu.studentId,
                                      fullName: stu.name,
                                      email: stu.email,
                                      school: stu.school,
                                      department: stu.department,
                                      programName: stu.scholarshipTitle,
                                      yearLevel: stu.yearLevel,
                                      gwa: stu.gpa,
                                      status: stu.scholarshipStatus,
                                      avatar: stu.avatar,
                                      barangay: stu.barangay,
                                      currentTerm: stu.currentTerm,
                                      scholarshipAge: stu.scholarshipAge,
                                      grantAmount: stu.disbursementAmount
                                    }}
                                  />
                                </div>

                                <div className="md:col-span-2 space-y-4">
                                  <div className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-xs space-y-3">
                                    <h4 className="font-bold text-[var(--ink)] text-xs flex items-center gap-2 uppercase tracking-wider border-b border-[var(--line-soft)] pb-2">
                                      <UserCheck className="h-4 w-4 text-[var(--brand)]" /> Student Profile & Registrar Verification
                                    </h4>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                      <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-0.5">
                                        <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Student ID Number</span>
                                        <span className="font-bold text-[var(--ink)] font-mono text-xs">{stu.studentId}</span>
                                      </div>
                                      <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-0.5">
                                        <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Registered Email</span>
                                        <span className="font-semibold text-[var(--ink)] ">{stu.email}</span>
                                      </div>
                                      <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-0.5">
                                        <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Institution / Partner School</span>
                                        <span className="font-semibold text-[var(--ink)] flex items-center gap-1">
                                          <Building2 className="h-3.5 w-3.5 text-[var(--brand)]" /> {stu.school}
                                        </span>
                                      </div>
                                      <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-0.5">
                                        <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Department & Course</span>
                                        <span className="font-semibold text-[var(--ink)] ">{stu.department}</span>
                                      </div>
                                      <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-0.5">
                                        <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">Year Level & Standing</span>
                                        <span className="font-semibold text-[var(--ink)] flex items-center gap-1">
                                          <GraduationCap className="h-3.5 w-3.5 text-[var(--brand)]" /> {stu.yearLevel} — GWA: <span className="text-[var(--ok)] font-bold">{stu.gpa.toFixed(2)}</span>
                                        </span>
                                      </div>
                                      <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] space-y-0.5">
                                        <span className="text-[0.7rem] uppercase font-bold text-[var(--ink-soft)] block">QC Residency Barangay</span>
                                        <span className="font-semibold text-[var(--ink)] ">{stu.barangay}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-xs space-y-3">
                                <h4 className="font-bold text-[var(--ink)] text-xs flex items-center gap-2 uppercase tracking-wider border-b border-[var(--line-soft)] pb-2">
                                  <Award className="h-4 w-4 text-[var(--brand)]" /> Official Scholarship Enrolment, Tenure & Standing
                                </h4>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                                  <div className="p-3.5 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] space-y-1">
                                    <span className="text-[0.72rem] font-bold uppercase text-[var(--brand-dark)] block flex items-center gap-1">
                                      <BookOpen className="h-3.5 w-3.5 text-[var(--brand)]" /> Scholarship Award
                                    </span>
                                    <span className="font-bold text-[var(--ink)] text-xs block leading-snug">
                                      {stu.scholarshipTitle}
                                    </span>
                                    <span className="text-[0.72rem] text-[var(--ok)] font-semibold block mt-0.5">
                                      Grant: {formatCurrency(stu.disbursementAmount)} / Semester
                                    </span>
                                  </div>

                                  <div className="p-3.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] space-y-1">
                                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block flex items-center gap-1">
                                      <Calendar className="h-3.5 w-3.5 text-[var(--brand)]" /> Current Term & Application
                                    </span>
                                    <span className="font-bold text-[var(--ink)] text-xs block">
                                      {stu.currentTerm}
                                    </span>
                                    <span className="font-mono text-[0.72rem] text-[var(--brand)] font-semibold block mt-0.5">
                                      App Reference: {stu.applicationNumber}
                                    </span>
                                  </div>

                                  <div className="p-3.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] space-y-1">
                                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ink-soft)] block flex items-center gap-1">
                                      <Clock className="h-3.5 w-3.5 text-[var(--warn)]" /> Age / Tenure of Scholarship
                                    </span>
                                    <span className="font-bold text-[var(--ink)] text-xs block">
                                      {stu.scholarshipAge}
                                    </span>
                                    <span className="text-[0.72rem] text-[var(--ink-soft)] block mt-0.5">
                                      Academic Standing: Satisfactory
                                    </span>
                                  </div>

                                  <div className="p-3.5 bg-[var(--ok-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] space-y-1">
                                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ok)] block flex items-center gap-1">
                                      <FileCheck className="h-3.5 w-3.5 text-[var(--ok)]" /> Status of Scholarship
                                    </span>
                                    <div className="pt-0.5">
                                      <Badge variant="success" size="sm" className="font-bold text-[0.72rem]">
                                        <CheckCircle2 className="h-3 w-3 mr-1" /> {stu.scholarshipStatus}
                                      </Badge>
                                    </div>
                                    <span className="text-[0.72rem] text-[var(--ok)] block mt-0.5">
                                      Official QCYDO Verified
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="p-3.5 bg-[var(--surface-3)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs text-[var(--ink-soft)] font-medium">
                                  <CheckCircle2 className="h-4 w-4 text-[var(--ok)]" />
                                  <span>Official Quezon City Youth Development Office Scholar Master Record</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setNoticeRecipient({
                                        studentId: stu.studentId,
                                        studentName: stu.name,
                                        email: stu.email,
                                        school: stu.school,
                                        scholarshipTitle: stu.scholarshipTitle,
                                        applicationId: stu.applicationNumber,
                                        gpa: stu.gpa,
                                      });
                                      setShowNoticeModal(true);
                                    }}
                                    leftIcon={<Send className="h-3.5 w-3.5 text-[var(--brand)]" />}
                                    className="font-bold text-xs bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] hover:bg-[var(--brand-soft)] "
                                  >
                                    Send System Notice
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setSelectedCertStudent(stu)}
                                    leftIcon={<Award className="h-3.5 w-3.5 text-[var(--warn)]" />}
                                    className="font-bold text-xs bg-[var(--warn-soft)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-[var(--ink)] hover:bg-[var(--warn-soft)] "
                                  >
                                    Official Scholar Certificate
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setExpandedStudentId(null)}
                                    className="font-bold text-xs text-[var(--ink-soft)] "
                                  >
                                    Close Dropdown
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                }))}
              </tbody>
            </table>
        </CardContent>
      </Card>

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

export default StudentProfilesSearchPage;
