import api from './axios';
import type { ActivityItem, DayPoint } from '../components/dashboard/dashHelpers';

export interface TreasuryDashboardData {
  role: 'treasury';
  counts: {
    toAuthorize: number;
    toRelease: number;
    toReconcile: number;
    onHold: number;
    warrants: number;
    readyDrawdowns: number;
    earlyDrawdowns: number;
    hoursForPayroll: number;
    reconciled: number;
  };
  funds: { pools: number; budget: number; available: number };
  releasedThisMonth: { count: number; amount: number };
  daily: DayPoint[];
  activity: ActivityItem[];
}

export interface SupervisorDashboardData {
  role: 'supervisor';
  counts: { toReview: number; waitlisted: number; assistants: number; hoursToApprove: number };
  jobs: { total: number; open: number; open_slots: number };
  hoursApprovedThisWeek: number;
  daily: DayPoint[];
  activity: ActivityItem[];
}

export interface SchoolDashboardData {
  role: 'school_coordinator';
  counts: { toEndorse: number; onHold: number; endorsed: number; scholars: number; atRisk: number; partners: number };
  daily: DayPoint[];
  activity: ActivityItem[];
}

export const getTreasuryDashboard = () => api.get<TreasuryDashboardData>('/staff-dashboard');
export const getSupervisorDashboard = () => api.get<SupervisorDashboardData>('/staff-dashboard');
export const getSchoolDashboard = () => api.get<SchoolDashboardData>('/staff-dashboard');
