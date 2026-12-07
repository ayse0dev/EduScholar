import type { VaultDocument } from '../types';

/** Only rows saved in the documents table have a stored file (their id is numeric). */
export const canOpenFile = (doc: VaultDocument) => doc.hasFile !== false && /^\d+$/.test(String(doc.id));

/** A readable message for a failed file request (the error body arrives as a Blob). */
export const errorMessage = async (err: unknown) => {
  const e = err as { response?: { status?: number; data?: unknown } };
  const data = e.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      if (parsed?.message) return String(parsed.message);
    } catch {
      /* not JSON */
    }
  }
  if (e.response?.status === 403) return 'You do not have access to this file.';
  if (e.response?.status === 404) return 'The file for this document was not found.';
  return 'Could not load the file. Please try again.';
};
