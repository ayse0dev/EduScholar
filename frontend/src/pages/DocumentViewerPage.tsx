import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, FileText, Loader2 } from 'lucide-react';
import { getDocumentFile, getMyDocuments } from '../api/documents';
import { Badge } from '../components/ui/Badge';
import { formatDate } from '../utils/cn';
import { errorMessage } from '../utils/vaultFiles';

interface DocInfo {
  name: string;
  category: string;
  uploadDate: string;
  size: string;
  status: 'verified' | 'pending' | 'rejected';
}

type View =
  | { state: 'loading' }
  | { state: 'ready'; url: string; type: string }
  | { state: 'error'; message: string };

/**
 * Full-page view of a file the student uploaded to the vault: PDFs in the browser's PDF
 * viewer, images fitted to the screen. Opened from the vault's preview (eye) button.
 */
export function DocumentViewerPage() {
  const { id = '' } = useParams();
  const [info, setInfo] = useState<DocInfo | null>(null);
  const [view, setView] = useState<View>({ state: 'loading' });

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;

    getMyDocuments()
      .then((res) => {
        const d = (res.data as unknown as Record<string, string | undefined>[]).find((row) => String(row.id) === id);
        if (!cancelled && d) {
          setInfo({
            name: d.name ?? 'Document',
            category: d.category ?? '',
            uploadDate: d.upload_date ?? d.created_at ?? '',
            size: d.size ?? '',
            status: d.status === 'verified' ? 'verified' : d.status === 'rejected' ? 'rejected' : 'pending',
          });
        }
      })
      .catch(() => {
        /* the file below still loads; the header just shows less */
      });

    getDocumentFile(id)
      .then((res) => {
        if (cancelled) return;
        url = URL.createObjectURL(res.data);
        setView({ state: 'ready', url, type: res.data.type || '' });
      })
      .catch(async (err) => {
        const message = await errorMessage(err);
        if (!cancelled) setView({ state: 'error', message });
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  const name = info?.name ?? 'Document';
  const isPdf = view.state === 'ready' && (view.type === 'application/pdf' || /\.pdf$/i.test(name));
  const isImage = view.state === 'ready' && view.type.startsWith('image/');

  return (
    <div className="flex h-[100dvh] flex-col bg-[var(--surface-2)] text-[var(--ink)]">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] bg-[var(--surface)] px-4 py-3 sm:px-6">
        <Link
          to="/documents"
          className="inline-flex items-center gap-1.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] px-3 py-1.5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to vault
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="m-0 truncate font-heading text-base font-bold text-[var(--heading)] sm:text-lg" title={name}>
            {name}
          </h1>
          {info && (
            <p className="m-0 truncate text-xs text-[var(--ink-soft)]">
              {[info.category, info.uploadDate && `Uploaded ${formatDate(info.uploadDate)}`, info.size].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>
        {info && (
          <Badge variant={info.status === 'verified' ? 'success' : info.status === 'pending' ? 'warning' : 'destructive'}>
            {info.status === 'verified' ? 'Verified' : info.status === 'pending' ? 'Pending review' : 'Rejected'}
          </Badge>
        )}
      </header>

      <main className="relative min-h-0 flex-1">
        {view.state === 'loading' && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-[var(--ink-soft)]">
            <Loader2 className="h-7 w-7 animate-spin text-[var(--brand)]" aria-hidden="true" />
            Loading the file...
          </div>
        )}

        {view.state === 'error' && (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[var(--ink-soft)]">
            <AlertCircle className="h-9 w-9 text-[var(--warn)]" aria-hidden="true" />
            <p className="m-0 max-w-md">{view.message}</p>
            <Link to="/documents" className="font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
              Back to vault
            </Link>
          </div>
        )}

        {view.state === 'ready' && isPdf && (
          <iframe src={view.url} title={`Preview of ${name}`} className="absolute inset-0 block h-full w-full border-0 bg-white" />
        )}

        {view.state === 'ready' && isImage && (
          <div className="flex h-full items-center justify-center overflow-auto bg-black/85 p-4">
            <img src={view.url} alt={`Uploaded file: ${name}`} className="max-h-full max-w-full object-contain" />
          </div>
        )}

        {view.state === 'ready' && !isPdf && !isImage && (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-[var(--ink-soft)]">
            <FileText className="h-9 w-9 text-[var(--brand)]" aria-hidden="true" />
            <p className="m-0">This type of file can’t be shown in the browser.</p>
          </div>
        )}
      </main>
    </div>
  );
}
