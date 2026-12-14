import api from './axios';

export interface StudentDashboardData {
  applications: { total: number; in_progress: number; awarded: number; waitlisted: number; drafts: number };
  latest: { id: number; title: string; type: string; status: string; updated_at: string } | null;
  documents: { verified: number; pending: number; to_fix: number; to_fix_names: string[] };
  payouts: {
    received_this_year: number;
    received_count: number;
    on_hold: number;
    next: { amount: number; status: string; type?: string | null; term?: string | null } | null;
  };
  workStudy: { week: number; pending: number; total: number };
  unreadNotifications: number;
  events: { id: number; title: string; event_date: string; event_time?: string | null; category?: string | null }[];
}

export const getStudentDashboard = () => api.get<StudentDashboardData>('/my-dashboard');
