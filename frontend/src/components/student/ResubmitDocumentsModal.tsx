import { useRef, useState } from 'react';
import { FileText, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { resubmitApplicationDocument } from '../../api/applications';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

const CATEGORIES = [
  { value: 'Proof of Income / Indigency', label: 'Proof of Income / Indigency (ITR or Barangay Certificate)' },
  { value: 'Academic Transcript / Certified Grades', label: 'Academic Transcript / Certified Grades (COG / Form 137)' },
  { value: 'Valid School ID / QC Resident ID', label: 'Valid School ID / QC Resident ID' },
  { value: 'Barangay Certificate of Residency', label: 'Barangay Certificate of Residency' },
  { value: 'Certificate of Enrollment', label: 'Certificate of Enrollment (Unlisted School)' },
];

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = '.pdf,.png,.jpg,.jpeg';
const isAllowed = (file: File) => /\.(pdf|png|jpe?g)$/i.test(file.name);
const sizeLabel = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });

interface Item {
  key: string;
  file: File;
  category: string;
}

interface Props {
  app: { id: string | number; notes?: string | null };
  onClose: () => void;
  onDone: () => void;
}

/**
 * Correction upload for an application marked "action required". The student can add
 * several files at once (one per missing requirement) by dropping them or choosing them.
 */
export function ResubmitDocumentsModal({ app, onClose, onDone }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  // Names already sent in this session, so a retry after a failure still lists them.
  const uploadedNames = useRef<string[]>([]);

  const notes = String(app.notes || '');
  // Requirements the evaluator named in the remarks are suggested first.
  const requested = CATEGORIES.filter((c) => notes.toLowerCase().includes(c.value.toLowerCase())).map((c) => c.value);

  const addFiles = (list: FileList | File[]) => {
    const next = [...items];
    for (const file of Array.from(list)) {
      if (!isAllowed(file)) {
        toast.error(`${file.name}: only PDF, PNG or JPG files can be uploaded.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} is ${sizeLabel(file.size)}. The limit is 10 MB.`);
        continue;
      }
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      if (next.some((i) => i.key === key)) continue;
      const used = new Set(next.map((i) => i.category));
      const category =
        requested.find((c) => !used.has(c)) ?? CATEGORIES.find((c) => !used.has(c.value))?.value ?? CATEGORIES[0].value;
      next.push({ key, file, category });
    }
    setItems(next);
  };

  const submit = async () => {
    if (items.length === 0) {
      toast.error('Add at least one file to upload.');
      return;
    }
    setBusy(true);
    setUploadedCount(0);
    let sent = 0;
    try {
      for (let i = 0; i < items.length; i++) {
        const { file, category } = items[i];
        const last = i === items.length - 1;
        const names = last ? [...uploadedNames.current, file.name] : undefined;
        await resubmitApplicationDocument(app.id, {
          documentId: category.toLowerCase().replace(/\s+/g, '_'),
          name: file.name,
          size: sizeLabel(file.size),
          fileData: await readAsDataUrl(file),
          category,
          finalize: last,
          batchNames: names,
        });
        uploadedNames.current.push(file.name);
        sent = i + 1;
        setUploadedCount(sent);
      }
      toast.success(items.length === 1 ? 'Document resubmitted' : `${items.length} documents resubmitted`, {
        description: 'Your application is back under review.',
        duration: 8000,
      });
      onDone();
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      // Keep only the files that were not sent, so trying again does not upload duplicates.
      setItems((prev) => prev.slice(sent));
      toast.error(e.response?.data?.message || e.message || 'Upload failed. Please try again.', {
        description: sent > 0 ? `${sent} file${sent === 1 ? ' was' : 's were'} uploaded. Try again to send the rest.` : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const total = items.length;

  return (
    <Modal
      isOpen
      onClose={busy ? () => {} : onClose}
      size="lg"
      title="Resubmit requirements"
      description={`Application Code: ${app.id} • Your other entries stay as they are; upload only what was asked for`}
      footer={
        <div className="flex items-center justify-end gap-2 w-full pt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={submit}
            disabled={busy || total === 0}
            className="bg-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_85%,black)] text-white font-bold"
          >
            {busy
              ? `Uploading ${Math.min(uploadedCount + 1, total)} of ${total}...`
              : total > 1
                ? `Submit ${total} documents`
                : 'Submit document'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="p-3 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius-sm)] text-[var(--ink)]">
          <p className="font-bold">Evaluator request:</p>
          <p className="text-[11px] mt-0.5">
            {notes || 'Please upload a clearer, certified copy of the requested document to proceed with evaluation.'}
          </p>
        </div>

        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!busy && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-[var(--gs-radius-sm)] border-2 border-dashed px-4 py-7 text-center transition-colors ${
            dragging
              ? 'border-[var(--brand)] bg-[var(--brand-soft)]'
              : 'border-[var(--line)] bg-[var(--surface-2)]'
          }`}
        >
          <UploadCloud className={`h-8 w-8 ${dragging ? 'text-[var(--brand)]' : 'text-[var(--ink-soft)]'}`} aria-hidden="true" />
          <p className="m-0 text-sm font-bold text-[var(--ink)]">
            {dragging ? 'Drop the files to add them' : 'Drag and drop your files here'}
          </p>
          <p className="m-0 text-[11px] text-[var(--ink-soft)]">
            You can add several files, one for each missing requirement. PDF, PNG or JPG, up to 10 MB each.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            Choose files
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-label="Choose files to upload"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {total > 0 && (
          <div className="space-y-2">
            <p className="m-0 font-bold text-[var(--ink)]">
              Files to submit ({total}) <span className="font-normal text-[var(--ink-soft)]">— pick the requirement each file is for</span>
            </p>
            <ul className="m-0 list-none space-y-2 p-0">
              {items.map((item, i) => (
                <li
                  key={item.key}
                  className={`flex flex-col gap-2 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] p-2.5 sm:flex-row sm:items-center ${
                    busy && i < uploadedCount ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="m-0 truncate font-semibold text-[var(--ink)]" title={item.file.name}>
                        {item.file.name}
                      </p>
                      <p className="m-0 text-[11px] text-[var(--ink-soft)]">{sizeLabel(item.file.size)}</p>
                    </div>
                  </div>
                  <select
                    value={item.category}
                    disabled={busy}
                    onChange={(e) => setItems((prev) => prev.map((p) => (p.key === item.key ? { ...p, category: e.target.value } : p)))}
                    aria-label={`Requirement for ${item.file.name}`}
                    className="w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] p-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500 sm:w-64"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setItems((prev) => prev.filter((p) => p.key !== item.key))}
                    className="grid h-8 w-8 shrink-0 place-items-center self-end rounded-[var(--gs-radius-sm)] text-[var(--ink-soft)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] disabled:opacity-50 cursor-pointer sm:self-auto"
                    aria-label={`Remove ${item.file.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
