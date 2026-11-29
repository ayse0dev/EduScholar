// frontend/src/api/disbursements.ts
import api from './axios';

export type DisbursementStatus =
  | 'PENDING' | 'ELIGIBLE' | 'SCHEDULED' | 'PROCESSING' | 'RELEASED' | 'RECONCILED' | 'ON_HOLD' | 'CANCELLED';

export interface Disbursement {
  id: number;
  disbursement_id: string;
  student_id: string;
  student_name?: string | null;
  application_id: string;
  type: 'SCHOLARSHIP' | 'BURSARY' | 'WORK_STUDY';
  term?: string | null;
  amount: number;
  status: DisbursementStatus;
  initiated_by: string;
  initiated_by_name?: string | null;
  approved_by?: string | null;
  approved_by_name?: string | null;
  fund_id?: string | null;
  bank_reference?: string | null;
  notes?: string | null;
  initiated_at?: string;
  released_at?: string | null;
}

export interface PendingWorkStudyHours {
  user_id: number;
  student_name: string | null;
  student_id: string | null;
  logs: number;
  hours: number;
  amount: number;
}

export const getDisbursements = (params?: { status?: string; type?: string; search?: string }) =>
  api.get<Disbursement[]>('/disbursements', { params });

export const getPendingWorkStudyHours = () =>
  api.get<PendingWorkStudyHours[]>('/disbursements/work-study/pending');

export const generateWorkStudyPayroll = () =>
  api.post<{ success: boolean; count: number; data: Disbursement[] }>('/disbursements/work-study/payroll');

export const approveDisbursement = (disbursementId: string, notes?: string) =>
  api.patch<Disbursement>(`/disbursements/${disbursementId}/approve`, { notes });

export const updateDisbursementStatus = (
  disbursementId: string,
  status: DisbursementStatus,
  opts?: { notes?: string; bankReference?: string }
) => api.patch<Disbursement>(`/disbursements/${disbursementId}/status`, { status, ...opts });
