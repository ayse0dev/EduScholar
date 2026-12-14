import { useAuth } from '../context/AuthContext';
import { AdminDashboard } from '../components/dashboard/AdminDashboard';
import { SchoolDashboard, SupervisorDashboard, TreasuryDashboard } from '../components/dashboard/StaffDashboards';
import { StudentDashboard } from '../components/dashboard/StudentDashboard';

export function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role || 'student';

  if (role === 'treasury') return <TreasuryDashboard />;
  if (role === 'supervisor') return <SupervisorDashboard />;
  if (role === 'school_coordinator') return <SchoolDashboard />;

  if (role === 'admin' || role === 'system_admin') {
    return <AdminDashboard />;
  }

  return <StudentDashboard />;
}
