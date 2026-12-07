import { useEffect, useState } from 'react';
import { AlertCircle, Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { getDocumentFile } from '../../api/documents';
import type { VaultDocument } from '../../types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { formatDate } from '../../utils/cn';
import { canOpenFile, errorMessage, saveBlob } from '../../utils/vaultFiles';

type View = { state: 'loading' } | { state: 'ready'; url: string; type: string; blob: Blob } | { state: 'error'; message: string };

/** Shows the file the student actually uploaded: PDFs in the browser's viewer, images inline. */
export function VaultDocumentPreview({ doc, onClose }: { doc: VaultDocument; onClose: () => void }) {
  const openable = canOpenFile(doc);
  const [view, setView] = useState<View>(() =>
    openable ? { state: 'loading' } : { state: 'error', message: 'Only the details of this attachment were saved with the application, not the file itself, so there is nothing to preview.' }
  );

  useEffect(() => {
    if (!openable) return;
    let url: string | null = null;
    let cancelled = false;
    getDocumentFile(doc.id)
      .then((res) => {
        if (cancelled) return;
        const blob = res.data;
        url = URL.createObjectURL(blob);
        setView({ state: 'ready', url, type: blob.type || doc.mimeType || '', blob });
      })
      .catch(async (err) => {
        const message = await errorMessage(err);
        if (!cancelled) setView({ state: 'error', message });
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc.id, doc.mimeType, openable]);

  const isPdf = view.state === 'ready' && (view.type === 'application/pdf' || /\.pdf$/i.test(doc.name));
  const isImage = view.state === 'ready' && view.type.startsWith('image/');

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="4xl"
      title={doc.name}
      description={`Category: ${doc.category} • Uploaded: ${formatDate(doc.uploadDate)} • ${doc.size}`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2 pt-2">
          <Badge variant={doc.status === 'verified' ? 'success' : doc.status === 'pending' ? 'warning' : 'destructive'}>
            {doc.status === 'verified' ? 'Verified' : doc.status === 'pending' ? 'Pending review' : 'Rejected'}
          </Badge>
          <div className="flex gap-2">
            {view.state === 'ready' && (
              <Button variant="outline" size="sm" onClick={() => window.open(view.url, '_blank', 'noopener')} leftIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                Open in new tab
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={view.state !== 'ready'}
              onClick={() => view.state === 'ready' && saveBlob(view.blob, doc.name)}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              Download
            </Button>
          </div>
        </div>
      }
    >
      <div className="overflow-hidden rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)]">
        {view.state === 'loading' && (
          <div className="flex h-[65vh] flex-col items-center justify-center gap-2 text-sm text-[var(--ink-soft)]">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--brand)]" aria-hidden="true" />
            Loading the file...
          </div>
        )}

        {view.state === 'error' && (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 p-6 text-center text-sm text-[var(--ink-soft)]">
            <AlertCircle className="h-8 w-8 text-[var(--warn)]" aria-hidden="true" />
            <p className="m-0 max-w-md">{view.message}</p>
          </div>
        )}

        {view.state === 'ready' && isPdf && (
          <iframe src={view.url} title={`Preview of ${doc.name}`} className="block h-[65vh] w-full border-0 bg-white" />
        )}

        {view.state === 'ready' && isImage && (
          <div className="flex max-h-[65vh] items-center justify-center overflow-auto bg-black/80 p-2">
            <img src={view.url} alt={`Uploaded file: ${doc.name}`} className="max-h-[63vh] w-auto object-contain" />
          </div>
        )}

        {view.state === 'ready' && !isPdf && !isImage && (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 p-6 text-center text-sm text-[var(--ink-soft)]">
            <FileText className="h-8 w-8 text-[var(--brand)]" aria-hidden="true" />
            <p className="m-0">This file type can’t be shown here. Download it to open it.</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
