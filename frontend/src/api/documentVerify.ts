import { isAxiosError } from 'axios';
import api from './axios';
import type { ApplicantFacts, DocCheckResult } from '../utils/documentCheck';

export interface VerifySlot {
  id: string;
  label: string;
  description?: string;
}

export type VerifyResponse =
  | { success: true; result: DocCheckResult; token: string | null }
  | { success: false; code: 'AI_DISABLED' | 'AI_ERROR' | 'RATE_LIMITED' | 'TOO_LARGE' | 'BAD_REQUEST' | 'NETWORK' | 'UNAUTHORIZED'; message?: string };

export async function verifyDocument(input: {
  fileData: string;
  mimeType?: string;
  name?: string;
  slot: VerifySlot;
  applicant: ApplicantFacts;
}): Promise<VerifyResponse> {
  try {
    const res = await api.post('/documents/verify', input, { timeout: 60000 });
    return res.data as VerifyResponse;
  } catch (err) {
    const status = isAxiosError(err) ? err.response?.status : undefined;
    const message = isAxiosError(err) ? (err.response?.data as { message?: string } | undefined)?.message : undefined;
    if (status === 401) return { success: false, code: 'UNAUTHORIZED' };
    if (status === 413) return { success: false, code: 'TOO_LARGE', message };
    if (status === 429) return { success: false, code: 'RATE_LIMITED', message };
    return { success: false, code: 'NETWORK' };
  }
}
