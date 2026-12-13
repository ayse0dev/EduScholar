import api from './axios';

export interface FundPoolSummary {
  id: string;
  name: string;
  total_budget: number | string;
  disbursed_amount: number | string;
  committed_amount: number | string;
  paid_out_amount: number | string;
}

export interface AdminBursary {
  id: number;
  title: string;
  type: string;
  amount: number | string;
  deadline?: string | null;
  eligibility?: string | null;
  funds_available?: number | string | null;
  description?: string | null;
  requirement_notes?: string | null;
  status: 'Ongoing' | 'Upcoming' | 'Closed';
  applicants: string;
  to_review: string;
  waitlisted: string;
  awarded_count: string;
  awarded_amount: string;
}

export type BursaryInput = Partial<Pick<AdminBursary,
  'title' | 'type' | 'deadline' | 'eligibility' | 'description' | 'requirement_notes' | 'status'>> & {
  amount?: number;
  funds_available?: number;
};

export interface AdminWorkStudyJob {
  id: number;
  job_code: string;
  title: string;
  department: string;
  location?: string | null;
  hourly_rate: number | string;
  max_hours_per_week: number;
  slots_available: number;
  slots_filled: number;
  supervisor_name?: string | null;
  supervisor_email?: string | null;
  supervisor_user_id?: number | null;
  description: string;
  requirements: string[] | string | null;
  status: 'Open' | 'Closed' | 'Filled';
  applicants: string;
  to_review: string;
  waitlisted?: string;
  awarded_count: string;
  pending_logs: string;
  unpaid_hours: string;
}

export type WorkStudyJobInput = Partial<Pick<AdminWorkStudyJob,
  'title' | 'department' | 'location' | 'supervisor_name' | 'supervisor_email' | 'description' | 'status'>> & {
  hourly_rate?: number;
  max_hours_per_week?: number;
  slots_available?: number;
  requirements?: string[];
  supervisor_user_id?: number | null;
};

export interface SupervisorAccount {
  id: number;
  name: string;
  email: string;
}
export const getSupervisorAccounts = () => api.get<SupervisorAccount[]>('/work-study/admin/supervisors');

export type SupervisorJob = Omit<AdminWorkStudyJob, 'unpaid_hours'>;
export const getSupervisorWorkStudy = () =>
  api.get<{ jobs: SupervisorJob[]; applicants: Record<string, unknown>[] }>('/work-study/supervisor/overview');

export const getBursaryOverview = () =>
  api.get<{ bursaries: AdminBursary[]; fundPools: FundPoolSummary[] }>('/bursaries/admin/overview');
export const createBursary = (data: BursaryInput) => api.post('/bursaries', data);
export const updateBursary = (id: number, data: BursaryInput) => api.put(`/bursaries/${id}`, data);

export const getWorkStudyOverview = () =>
  api.get<{ jobs: AdminWorkStudyJob[]; fundPools: FundPoolSummary[] }>('/work-study/admin/overview');
export const createWorkStudyJob = (data: WorkStudyJobInput) => api.post('/work-study/jobs', data);
export const updateWorkStudyJob = (id: number, data: WorkStudyJobInput) => api.put(`/work-study/jobs/${id}`, data);

export interface PendingLog {
  id: number;
  log_code: string;
  work_date: string;
  hours_logged: number | string;
  tasks_completed: string;
  student_name?: string | null;
  student_id?: string | null;
  job_title?: string | null;
  hourly_rate?: number | string | null;
  supervisor_name?: string | null;
  supervisor_user_id?: number | null;
}
export const getPendingLogs = () =>
  api.get<PendingLog[]>('/work-study/logs', { params: { status: 'Pending Approval' } });
export const decideLog = (id: number, status: 'Approved' | 'Rejected', supervisor_remarks?: string) =>
  api.put(`/work-study/logs/${id}/status`, { status, supervisor_remarks });

export interface ApplicantReview {
  application: {
    id: number;
    status: string;
    title?: string;
    program_name?: string;
    job_id: number | null;
    notes?: string | null;
    form_data?: unknown;
    submission_date?: string;
    created_at?: string;
    job_title?: string | null;
    job_department?: string | null;
    hourly_rate?: number | string | null;
    max_hours_per_week?: number | null;
    slots_available?: number | null;
    supervisor_name?: string | null;
    hired_count: number;
  };
  student: {
    id: number;
    name: string;
    email: string;
    student_id?: string | null;
    department?: string | null;
    major?: string | null;
    gpa?: number | string | null;
    phone?: string | null;
    barangay?: string | null;
    district?: string | null;
    city?: string | null;
  } | null;
  documents: {
    id: number;
    name: string;
    category?: string | null;
    status?: string | null;
    upload_date?: string | null;
    size?: string | null;
    has_file: boolean;
  }[];
  canDecide: boolean;
}
export const getApplicantReview = (id: string | number) => api.get<ApplicantReview>(`/work-study/applicants/${id}`);
