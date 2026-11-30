import {
  DollarSign,
  GraduationCap,
  Building2,
  ShieldCheck,
  BarChart3,
  FileText,
  Calendar,
  HelpCircle,
  WalletCards,
  Landmark,
  CheckSquare,
  Star,
  UserCheck,
  Users,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApplicationProgressTracker } from '../components/student/ApplicationProgressTracker';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { DashboardHeroBanner } from '../components/dashboard/DashboardHeroBanner';

export function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role || 'student';

  if (role === 'treasury') {
    return (
      <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-300">
        <DashboardHeroBanner role="treasury" userName={user?.name} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <Link to="/treasury/budget" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <WalletCards className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Budget & Fund Management</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">
                    Approve Admin Grant Requests, monitor capital pools (₱140M), and release tranches.
                  </p>
                </div>
                <Badge variant="primary" size="sm" className="mt-1">
                  Capital Desks & Ordinances
                </Badge>
              </CardContent>
            </Card>
          </Link>

          <Link to="/treasury/reconciliation" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--ok)_30%,transparent)] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <RefreshCw className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Disbursement Reconciliation</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">
                    Match GCash and Landbank ATM payouts against bank receipts and export COA reports.
                  </p>
                </div>
                <Badge variant="success" size="sm" className="mt-1">
                  1-Click Auto Match & COA Ledger
                </Badge>
              </CardContent>
            </Card>
          </Link>

          <Link to="/messages" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--warn)_30%,transparent)] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Landmark className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Inter-Agency Hotlines</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">
                    Direct communications with Scholarship Board Admin, COA Audit, & University Bursars.
                  </p>
                </div>
                <Badge variant="warning" size="sm" className="mt-1">
                  Admin & Bursar Channels
                </Badge>
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link to="/calendar" className="block group">
            <Card hoverEffect className="p-4 bg-[var(--surface)] border border-[var(--line)] ">
              <CardContent className="p-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Disbursement Calendar</h4>
                    <p className="text-xs text-[var(--ink-soft)]">Payout windows and monthly reconciliation deadlines</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[var(--ink-soft)] group-hover:text-[var(--brand)] transition-colors" />
              </CardContent>
            </Card>
          </Link>

          <Link to="/contact" className="block group">
            <Card hoverEffect className="p-4 bg-[var(--surface)] border border-[var(--line)] ">
              <CardContent className="p-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--gs-radius-sm)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[var(--ink)] ">Help Desk & System Support</h4>
                    <p className="text-xs text-[var(--ink-soft)]">Technical assistance & system inquiries</p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[var(--ink-soft)] group-hover:text-[var(--brand)] transition-colors" />
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'supervisor') {
    return (
      <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-300">
        <DashboardHeroBanner role="supervisor" userName={user?.name} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Link to="/supervisor/evaluations" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] ">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                  <Star className="h-7 w-7" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Student Evaluations</h3>
                <p className="text-xs text-[var(--ink-soft)]">Grade performance and renewal assessments</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/supervisor/enrollment-verification" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--surface)] ">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center">
                  <UserCheck className="h-7 w-7" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Enrollment Verification</h3>
                <p className="text-xs text-[var(--ink-soft)]">Validate active units and semester registration</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/supervisor/assigned-students" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] ">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                  <Users className="h-7 w-7" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">My Assigned Scholars</h3>
                <p className="text-xs text-[var(--ink-soft)]">Mentorship tracking and scholar retention</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'school_coordinator') {
    return (
      <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-300">
        <DashboardHeroBanner role="school_coordinator" userName={user?.name} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Link to="/school/endorsements" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] ">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                  <UserCheck className="h-7 w-7" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Review Endorsements</h3>
                <p className="text-xs text-[var(--ink-soft)]">Review student credentials, verify COR & TOR, and submit endorsement to QCYDO</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/school/batch-verification" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] ">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center">
                  <CheckSquare className="h-7 w-7" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Batch Verification</h3>
                <p className="text-xs text-[var(--ink-soft)]">1-click certify enrolled scholars from your institution</p>
              </CardContent>
            </Card>
          </Link>

          <Link to="/school/academic-monitoring" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--surface)] ">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center">
                  <BarChart3 className="h-7 w-7" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Academic Monitoring</h3>
                <p className="text-xs text-[var(--ink-soft)]">Track student grades, GPA distributions, and retention</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    );
  }

  if (role === 'admin' || role === 'system_admin') {
    return (
      <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-300">
        <DashboardHeroBanner role={role as any} userName={user?.name} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <Link to="/admin/scholarships" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <GraduationCap className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Scholarship Application Portal</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">Manage applications, renewals, and reviews</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/partner-schools" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--ok)_30%,transparent)] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Building2 className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Partner School Database</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">Monitor school compliance and programs</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/school-aid-distribution" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--warn)_30%,transparent)] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <DollarSign className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">School Aid Distribution</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">Track disbursements and funds</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/student-registry" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] group-hover:border-indigo-300 group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Student Registry</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">Manage master list of scholars</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/education-reports" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] group-hover:border-purple-300 group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <BarChart3 className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Education Monitoring Reports</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">Analyze data and performance</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/funds" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--surface)] group-hover:border-rose-300 group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <WalletCards className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">Funder Drawdown Requests</h3>
                  <p className="text-xs text-[var(--ink-soft)] mt-1">Submit budget drawdown tranches to Treasury</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in-up">
      <DashboardHeroBanner role="student" userName={user?.name} />

      <ApplicationProgressTracker />

      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">
            Utilities & Services
          </h3>
          <span className="text-xs font-semibold text-[var(--ink-soft)] ">
            Quick Communication & Tools
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/messages" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-[var(--ink)] ">Messages</h4>
                  <p className="text-xs text-[var(--ink-soft)] mt-0.5">System advisories & notices</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/calendar" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--surface)] group-hover:border-[color-mix(in_srgb,var(--ok)_30%,transparent)] group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <Calendar className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-[var(--ink)] ">Calendar</h4>
                  <p className="text-xs text-[var(--ink-soft)] mt-0.5">Disbursement dates & deadlines</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/contact" className="block group">
            <Card hoverEffect className="h-full border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--surface)] group-hover:border-purple-300 group-hover:shadow-[var(--shadow-sm)] transition-all">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <HelpCircle className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-sm text-[var(--ink)] ">Help Desk & Support</h4>
                  <p className="text-xs text-[var(--ink-soft)] mt-0.5">Citizen charter & inquiries</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
