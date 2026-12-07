import api from './axios';
import type { Application } from '../types';
import type { DocCheckResult } from '../utils/documentCheck';

export const getMyApplications = (params?: { status?: string; type?: string }) => {
  return api.get<Application[]>('/applications', { params });
};

export const getApplicationById = (id: string | number) => {
  return api.get<Application>(`/applications/${id}`);
};

export interface CreateApplicationPayload {
  type?: string;
  programId?: string;
  programName?: string;
  referenceId?: string;
  title?: string;
  amount?: number;
  progress?: number;
  requirementsCount?: number;
  completedRequirements?: number;
  jobId?: string;
  notes?: string;
  formData?: any;
  documentsSubmitted?: any[];
  remarks?: string;
}

const appSyncChannel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('eduscholar_app_sync') : null;

export const createApplication = async (payload: CreateApplicationPayload) => {
  const res = await api.post<Application>('/applications', payload);
  try {
    appSyncChannel?.postMessage({ type: 'APPLICATION_UPDATED', id: res.data?.id, timestamp: Date.now() });
  } catch (_) {}
  return res;
};

export const updateApplicationStatus = async (
  id: string | number,
  status: string,
  notes?: string,
  remarks?: string,
  extra?: {
    assignedProgramId?: string;
    assignedProgramName?: string;
    assignedAmount?: number;
  }
) => {
  const payload = {
    status,
    notes,
    remarks,
    ...(extra || {}),
  };
  const res = await api.patch<Application>(`/applications/${id}/status`, payload);
  try {
    appSyncChannel?.postMessage({ type: 'APPLICATION_UPDATED', id, status, timestamp: Date.now() });
  } catch (_) {}
  return res;
};

export const resubmitApplicationDocument = (
  id: string | number,
  payload: {
    documentId: string;
    name: string;
    size?: string;
    fileData?: string;
    category?: string;
    /** false for every file of a multi-file correction except the last. */
    finalize?: boolean;
    /** On the last file: every file name in the correction, for the reviewer note. */
    batchNames?: string[];
  }
) => {
  return api.post<{ success: boolean; message: string; newStatus: string }>(`/applications/${id}/resubmit-document`, payload);
};

export const saveDocumentChecks = (id: string | number, checks: Record<string, DocCheckResult>) => {
  return api.put<{ success: boolean; documentChecks: Record<string, DocCheckResult> }>(`/applications/${id}/document-checks`, { checks });
};

export const sendSchoolVerificationNotice = (id: string | number) => {
  return api.post<{
    success: boolean;
    message: string;
    schoolEmail: string;
    schoolName: string;
    token: string;
    verifyUrl: string;
    messageId: string;
  }>(`/applications/${id}/send-school-verification`);
};

