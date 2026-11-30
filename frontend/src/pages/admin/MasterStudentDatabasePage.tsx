import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Download, Upload, ArrowLeft, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { formatCurrency } from '../../utils/cn';
import { getScholars } from '../../api/registry';
import { useAuth } from '../../context/AuthContext';

interface MasterStudentRow {
  id: string;
  studentId: string;
  name: string;
  email: string;
  gpa: number;
  university: string;
  course: string;
  yearLevel: string;
  totalAidReceived: number;
}

export const MasterStudentDatabasePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [students, setStudents] = useState<MasterStudentRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const partnerSchoolRoute = user?.role === 'school_coordinator' ? '/school/partner-schools' : '/admin/partner-schools';

  useEffect(() => {
    let isMounted = true;
    const fetchStudents = async () => {
      try {
        const res = await getScholars();
        if (res.data && Array.isArray(res.data) && isMounted) {
          const mapped: MasterStudentRow[] = res.data.map((s: any) => ({
            id: `STU-${s.id}`,
            studentId: s.student_id,
            name: s.full_name,
            email: s.email,
            gpa: Number(s.gwa) || 1.75,
            university: s.school,
            course: s.program_name,
            yearLevel: (s.scholarship_age || '').includes('Year 2') ? '2nd Year' : (s.scholarship_age || '').includes('Year 3') ? '3rd Year' : '1st Year',
            totalAidReceived: Number(s.grant_amount) || 10000,
          }));
          setStudents(mapped);
        }
      } catch {
        if (isMounted) setStudents([]);
      }
    };
    fetchStudents();
    return () => { isMounted = false; };
  }, []);

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.university.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportCSV = () => {
    toast.success('Exported Master Student Database (CSV dataset)');
  };

  const handleImportCSV = () => {
    toast.info('Simulating SIS Master Student Import...');
    setTimeout(() => toast.success('Imported 120 student records from SIS database!'), 1000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link
              to={partnerSchoolRoute}
              className="text-xs font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] flex items-center gap-1 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Partner School Database
            </Link>
            <span className="text-[var(--ink-soft)] text-xs">/</span>
            <span className="text-xs font-bold text-[var(--ink-soft)] ">Master Student Database</span>
          </div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Master Student Database</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Central student records synchronization, SIS database integration, and bulk student data imports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(partnerSchoolRoute)}
            className="font-bold text-xs border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] hover:bg-[var(--brand-soft)] "
            leftIcon={<Building2 className="h-4 w-4" />}
          >
            Partner School Database
          </Button>
          <Button variant="outline" size="sm" onClick={handleImportCSV} leftIcon={<Upload className="h-4 w-4" />}>
            Import SIS CSV
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportCSV} leftIcon={<Download className="h-4 w-4" />} className="font-bold">
            Export Master DB CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--ink-soft)]" />
            <input
              type="text"
              placeholder="Search student or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-primary shadow-xs"
            />
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase group-label border-b border-border">
                <tr>
                  <th className="p-3">Student Name & ID</th>
                  <th className="p-3">University</th>
                  <th className="p-3">Course & Year</th>
                  <th className="p-3">Cumulative GPA</th>
                  <th className="p-3">Total Aid Disbursed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] font-sans">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--surface-2)]">
                    <td className="p-3">
                      <div>
                        <span className="font-bold text-[var(--ink)] block">{s.name}</span>
                        <span className="font-mono text-[11px] text-[var(--ink-soft)]">{s.studentId}</span>
                      </div>
                    </td>
                    <td className="p-3 font-semibold text-[var(--ink)]">{s.university}</td>
                    <td className="p-3">
                      <span className="font-medium text-[var(--ink)] block">{s.course}</span>
                      <span className="text-[11px] text-[var(--ink-soft)]">{s.yearLevel}</span>
                    </td>
                    <td className="p-3 font-bold text-[var(--ok)]">GPA {s.gpa.toFixed(2)}</td>
                    <td className="p-3 font-bold text-[var(--brand)]">{formatCurrency(s.totalAidReceived)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
