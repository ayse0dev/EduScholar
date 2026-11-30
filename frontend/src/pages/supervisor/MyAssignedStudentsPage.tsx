import React, { useState } from 'react';
import { Mail, Phone, Star, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

interface AssignedStudent {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  hourlyRate: number;
  totalHoursLogged: number;
  attendanceRate: number;
  latestScore?: number;
}

export const MyAssignedStudentsPage: React.FC = () => {
  const [students] = useState<AssignedStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.jobTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">My Assigned Scholars</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Complete roster of students assigned to your supervisory departments, endorsement logs, and academic scores.
          </p>
        </div>

        <Badge variant="primary" size="md">
          {students.length} Assigned Scholars
        </Badge>
      </div>

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--ink-soft)]" />
            <input
              type="text"
              placeholder="Search scholar by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-primary shadow-xs"
            />
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredStudents.map((s) => (
              <Card key={s.id} hoverEffect className="flex flex-col justify-between">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="primary" size="sm">{s.department}</Badge>
                    <span className="font-mono text-[11px] text-[var(--ink-soft)]">{s.studentId}</span>
                  </div>
                  <CardTitle className="text-base">{s.name}</CardTitle>
                  <CardDescription className="font-semibold text-[var(--ink)]">{s.jobTitle}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-2 text-xs text-[var(--ink-soft)] pt-0">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[var(--ink-soft)] shrink-0" />
                    <span className="truncate">{s.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[var(--ink-soft)] shrink-0" />
                    <span>{s.phone}</span>
                  </div>
                  <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] space-y-1 text-[var(--ink)]">
                    <div className="flex justify-between">
                      <span>Total Logged Hours:</span>
                      <span className="font-bold text-[var(--ink)]">{s.totalHoursLogged} hrs</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Attendance Rate:</span>
                      <span className="font-bold text-[var(--ok)]">{s.attendanceRate}%</span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--line)] pt-1">
                      <span>Performance Score:</span>
                      <span className="font-bold text-[var(--warn)]">
                        {s.latestScore ? `${s.latestScore} / 5.0` : 'Pending'}
                      </span>
                    </div>
                  </div>
                </CardContent>

                <div className="p-4 border-t border-[var(--line-soft)] flex items-center justify-between bg-[var(--surface-2)]">
                  <Link to="/supervisor/evaluations">
                    <Button variant="primary" size="sm" leftIcon={<Star className="h-3.5 w-3.5" />} className="font-bold">
                      Submit Evaluation
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
