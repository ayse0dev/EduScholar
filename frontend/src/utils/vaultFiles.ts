import { toast } from 'sonner';
import { getDocumentFile } from '../api/documents';
import type { VaultDocument } from '../types';

/** Only rows saved in the documents table have a stored file (their id is numeric). */
export const canOpenFile = (doc: VaultDocument) => doc.hasFile !== false && /^\d+$/.test(String(doc.id));

export const saveBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const errorMessage = async (err: unknown) => {
  const e = err as { response?: { status?: number; data?: unknown } };
  // With responseType 'blob', a JSON error body arrives as a Blob too.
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

/** Downloads the real stored file. */
export async function downloadVaultDocument(doc: VaultDocument) {
  if (!canOpenFile(doc)) {
    toast.error('Only the details of this attachment were saved, not the file itself.');
    return;
  }
  const id = toast.loading(`Downloading ${doc.name}...`);
  try {
    const res = await getDocumentFile(doc.id);
    saveBlob(res.data, doc.name);
    toast.success(`Downloaded ${doc.name}`, { id });
  } catch (err) {
    toast.error(await errorMessage(err), { id });
  }
}
