import { useAuth } from '../context/AuthContext';
import { DashboardHeroBanner } from '../components/dashboard/DashboardHeroBanner';
import { AdminDashboard } from '../components/dashboard/AdminDashboard';
import { SchoolDashboard, SupervisorDashboard, TreasuryDashboard } from '../components/dashboard/StaffDashboards';
import { MyProgress } from '../components/student/MyProgress';
import { ProgramAnnouncements } from '../components/student/ProgramAnnouncements';

export function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role || 'student';

  if (role === 'treasury') return <TreasuryDashboard />;
  if (role === 'supervisor') return <SupervisorDashboard />;
  if (role === 'school_coordinator') return <SchoolDashboard />;

  if (role === 'admin' || role === 'system_admin') {
    return <AdminDashboard />;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 animate-fade-in-up">
      <DashboardHeroBanner role="student" userName={user?.name} />

      <MyProgress />

      <ProgramAnnouncements />
    </div>
  );
}
