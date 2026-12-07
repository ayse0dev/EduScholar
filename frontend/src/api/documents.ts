import api from './axios';
import type { VaultDocument } from '../types';

export const getMyDocuments = () => {
  return api.get<VaultDocument[]>('/documents');
};

export interface CreateDocumentPayload {
  name: string;
  category: string;
  size?: string;
  expiryDate?: string;
  applicationId?: string | number;
  /** The file as a data URL (FileReader.readAsDataURL). */
  fileData?: string;
  mimeType?: string;
}

export const createDocument = (payload: CreateDocumentPayload) => {
  return api.post<VaultDocument>('/documents', payload, { timeout: 60000 });
};

export const deleteDocument = (id: string) => {
  return api.delete(`/documents/${id}`);
};

/** The stored file itself, as a Blob, for previewing or downloading. */
export const getDocumentFile = (id: string | number) => {
  return api.get<Blob>(`/documents/${id}/file`, { responseType: 'blob', timeout: 60000 });
};
