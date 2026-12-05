import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw, ScanText, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { Button } from '../ui/Button';
import { saveDocumentChecks } from '../../api/applications';
import { ALL_SCHOLARSHIP_PROGRAMS } from '../../utils/scholarshipPrograms';
import {
  DOC_CHECK_VERSION,
  analyseText,
  fingerprintOf,
  type ApplicantFacts,
  type CheckStatus,
  type DocCheckResult,
  type DocOutcome,
} from '../../utils/documentCheck';
import { readDocument, readableKind } from '../../utils/documentReader';
import { verifyDocument } from '../../api/documentVerify';

export interface CheckableDoc {
  id: string;
  name: string;
  label?: string;
  fileData?: string;
  mimeType?: string;
}

interface DocumentChecksCardProps {
  applicationId?: string | number;
  applicant: ApplicantFacts;
  documents: CheckableDoc[];
  savedChecks?: Record<string, DocCheckResult> | null;
  onSaved?: (checks: Record<string, DocCheckResult>) => void;
  autoRun?: boolean | null;
}

const DOC_LABELS: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  ALL_SCHOLARSHIP_PROGRAMS.forEach((p) =>
    p.requiredDocuments.forEach((d) => {
      if (!map[d.id]) map[d.id] = d.label.replace(/^\d+\.\s*/, '').replace(/\s*\*\s*$/, '');
    }),
  );
  return map;
})();

const OUTCOME_UI: Record<DocOutcome | 'waiting' | 'reading' | 'unchecked', { label: string; tone: string }> = {
  unchecked: { label: 'Not checked', tone: 'bg-[var(--surface-3)] text-[var(--ink-soft)]' },
  clear: { label: 'Clear', tone: 'bg-[var(--ok-soft)] text-[var(--ok)]' },
  review: { label: 'Review', tone: 'bg-[var(--warn-soft)] text-[var(--warn)]' },
  unreadable: { label: 'Can’t read', tone: 'bg-[var(--danger-soft)] text-[var(--danger)]' },
  unsupported: { label: 'Not checkable', tone: 'bg-[var(--surface-3)] text-[var(--ink-soft)]' },
  error: { label: 'Failed', tone: 'bg-[var(--danger-soft)] text-[var(--danger)]' },
  wrong_document: { label: 'Wrong document', tone: 'bg-[var(--danger-soft)] text-[var(--danger)]' },
  waiting: { label: 'Waiting', tone: 'bg-[var(--surface-3)] text-[var(--ink-soft)]' },
  reading: { label: 'Reading…', tone: 'bg-[var(--brand-soft)] text-[var(--brand)]' },
};

const STATUS_ICON: Record<CheckStatus, { icon: React.ElementType; tone: string; sr: string }> = {
  pass: { icon: CheckCircle2, tone: 'text-[var(--ok)]', sr: 'Passed' },
  warn: { icon: AlertTriangle, tone: 'text-[var(--warn)]', sr: 'Check' },
  fail: { icon: XCircle, tone: 'text-[var(--danger)]', sr: 'Problem' },
  info: { icon: Info, tone: 'text-[var(--ink-soft)]', sr: 'Note' },
};

function labelFor(doc: CheckableDoc): string {
  return DOC_LABELS[doc.id] || doc.label || doc.name;
}

function fingerprintFor(doc: CheckableDoc): string {
  return fingerprintOf(doc.name || '', doc.fileData || '');
}

function isFresh(doc: CheckableDoc, saved?: DocCheckResult): boolean {
  return !!saved && saved.version === DOC_CHECK_VERSION && saved.fingerprint === fingerprintFor(doc);
}

function methodText(r: DocCheckResult): string {
  if (r.method === 'ai') {
    const when = r.checkedBy === 'ai-at-upload' ? 'Read by AI at upload' : 'Read by AI';
    return r.studentOverride ? `${when} · student kept it anyway` : when;
  }
  if (r.method === 'pdf-text') return 'Digital PDF';
  if (r.method === 'ocr') return `Scanned${r.confidence !== null ? `, ${Math.round(r.confidence)}% confidence` : ''}`;
  return '';
}

function baseResult(doc: CheckableDoc, outcome: DocOutcome, detail: string): DocCheckResult {
  return {
    version: DOC_CHECK_VERSION,
    docId: doc.id,
    fingerprint: fingerprintFor(doc),
    checkedAt: new Date().toISOString(),
    method: 'none',
    confidence: null,
    outcome,
    items: [{ key: outcome, label: outcome === 'error' ? 'Error' : 'File type', status: outcome === 'error' ? 'fail' : 'info', detail }],
    found: { gwa: null, schoolYears: [], semester: null },
  };
}

async function checkDocument(doc: CheckableDoc, applicant: ApplicantFacts): Promise<DocCheckResult> {
  if (!doc.fileData) return baseResult(doc, 'unsupported', 'The file was not stored with this application, so it can’t be read.');
  if (readableKind(doc.mimeType, doc.fileData, doc.name) === 'unsupported') {
    return baseResult(doc, 'unsupported', 'Only PDFs and images (JPG, PNG) can be read. Open this file to review it.');
  }
  const ai = await verifyDocument({
    fileData: doc.fileData,
    mimeType: doc.mimeType,
    name: doc.name,
    slot: { id: doc.id, label: labelFor(doc) },
    applicant,
  });
  if (ai.success && ai.result.outcome !== 'unsupported') return ai.result;
  try {
    const read = await readDocument(doc.fileData, doc.mimeType, doc.name);
    const analysis = analyseText(read, doc.id, applicant);
    return {
      version: DOC_CHECK_VERSION,
      docId: doc.id,
      fingerprint: fingerprintFor(doc),
      checkedAt: new Date().toISOString(),
      method: read.method,
      confidence: read.confidence,
      ...analysis,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return baseResult(doc, 'error', `Could not read the file (${message}). Open it to review by hand.`);
  }
}

export const DocumentChecksCard: React.FC<DocumentChecksCardProps> = ({ applicationId, applicant, documents, savedChecks, onSaved, autoRun = true }) => {
  const [results, setResults] = useState<Record<string, DocCheckResult>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const runRef = useRef(0);
  const latest = useRef({ documents, applicant, savedChecks, applicationId, onSaved });

  useEffect(() => {
    latest.current = { documents, applicant, savedChecks, applicationId, onSaved };
  });

  const docKey = useMemo(() => documents.map((d) => `${d.id}:${fingerprintFor(d)}`).join('|'), [documents]);
  const applicantKey = `${applicant.name}|${applicant.school ?? ''}|${applicant.gwa ?? ''}|${applicant.barangay ?? ''}`;

  const run = useCallback(
    async (force: boolean, readPending: boolean) => {
      const runId = runRef.current + 1;
      runRef.current = runId;
      await Promise.resolve();
      if (runRef.current !== runId) return;
      const { documents, applicant, savedChecks, applicationId, onSaved } = latest.current;
      const fresh: Record<string, DocCheckResult> = {};
      if (!force && savedChecks) {
        documents.forEach((d) => {
          if (isFresh(d, savedChecks[d.id])) fresh[d.id] = savedChecks[d.id];
        });
      }
      setResults(fresh);
      const pending = documents.filter((d) => !fresh[d.id]);
      if (!pending.length || !readPending) {
        setRunning(false);
        setActiveId(null);
        return;
      }
      setRunning(true);
      const toSave: Record<string, DocCheckResult> = {};
      for (const doc of pending) {
        if (runRef.current !== runId) return;
        setActiveId(doc.id);
        const result = await checkDocument(doc, applicant);
        if (runRef.current !== runId) return;
        setResults((prev) => ({ ...prev, [doc.id]: result }));
        if (result.outcome !== 'error' && doc.fileData) toSave[doc.id] = result;
      }
      setActiveId(null);
      setRunning(false);
      if (applicationId && Object.keys(toSave).length) {
        try {
          const res = await saveDocumentChecks(applicationId, toSave);
          onSaved?.(res.data?.documentChecks || toSave);
        } catch {
          onSaved?.(toSave);
        }
      }
    },
    [],
  );

  useEffect(() => {
    run(false, autoRun === true);
    return () => {
      runRef.current += 1;
    };
  }, [run, docKey, applicantKey, applicationId, autoRun]);

  const done = documents.filter((d) => results[d.id]).length;
  const unchecked = documents.length - done;
  const flagged = documents.filter((d) => {
    const o = results[d.id]?.outcome;
    return o === 'review' || o === 'unreadable' || o === 'error' || o === 'wrong_document';
  }).length;

  let summary: { text: string; tone: string };
  if (!documents.length) summary = { text: 'No documents', tone: 'bg-[var(--surface-3)] text-[var(--ink-soft)]' };
  else if (running) summary = { text: `Checking ${Math.min(done + 1, documents.length)} of ${documents.length}…`, tone: 'bg-[var(--brand-soft)] text-[var(--brand)]' };
  else if (flagged) summary = { text: `${flagged} to review${unchecked ? `, ${unchecked} not checked` : ''}`, tone: 'bg-[var(--warn-soft)] text-[var(--warn)]' };
  else if (unchecked) summary = { text: unchecked === documents.length ? 'Not checked yet' : `${unchecked} not checked`, tone: 'bg-[var(--surface-3)] text-[var(--ink-soft)]' };
  else summary = { text: 'No issues found', tone: 'bg-[var(--ok-soft)] text-[var(--ok)]' };

  return (
    <Card className="bg-[var(--surface)] border-[var(--line)]">
      <CardHeader className="border-b border-[var(--line-soft)] pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
            <ScanText className="h-4 w-4 text-[var(--brand)]" aria-hidden />
            Document check
          </h3>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-bold ${summary.tone}`} role="status" aria-live="polite">
              {summary.text}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="text-xs font-bold"
              onClick={() => run(unchecked === 0, true)}
              disabled={running || !documents.length}
              leftIcon={done > 0 ? <RefreshCw className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} /> : <ScanText className="h-3.5 w-3.5" />}
            >
              {done > 0 && !unchecked ? 'Re-check' : done > 0 ? 'Check the rest' : 'Check documents'}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-[var(--ink-soft)]">
          Read by AI (Google Gemini) when it is available, otherwise on this computer. These checks point out what to look at; you make the decision.
        </p>
      </CardHeader>
      <CardContent className="pt-3">
        {!documents.length ? (
          <p className="text-xs italic text-[var(--ink-soft)]">No attached documents to check.</p>
        ) : (
          <ul className="divide-y divide-[var(--line-soft)]">
            {documents.map((doc) => {
              const r = results[doc.id];
              const state = r ? r.outcome : activeId === doc.id ? 'reading' : running ? 'waiting' : 'unchecked';
              const pill = OUTCOME_UI[state];
              return (
                <li key={doc.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--ink)]">{labelFor(doc)}</p>
                      <p className="truncate text-[0.72rem] text-[var(--ink-soft)]">
                        {doc.name}
                        {r && methodText(r) ? ` · ${methodText(r)}` : ''}
                      </p>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-bold ${pill.tone}`}>
                      {state === 'reading' && <Loader2 className="h-3 w-3 animate-spin" aria-hidden />}
                      {pill.label}
                    </span>
                  </div>
                  {r && r.items.length > 0 && (
                    <ul className="mt-2 space-y-1.5">
                      {r.items.map((item) => {
                        const ui = STATUS_ICON[item.status];
                        const Icon = ui.icon;
                        return (
                          <li key={item.key} className="flex items-start gap-2 text-[0.75rem] leading-snug">
                            <Icon className={`mt-px h-3.5 w-3.5 shrink-0 ${ui.tone}`} aria-hidden />
                            <span className="min-w-0 text-[var(--ink-soft)]">
                              <span className="sr-only">{ui.sr}: </span>
                              <strong className="font-semibold text-[var(--ink)]">{item.label}.</strong> {item.detail}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

export default DocumentChecksCard;
