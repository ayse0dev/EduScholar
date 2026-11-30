import React, { useState } from 'react';
import { Search, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { formatCurrency } from '../../utils/cn';

interface StatusResult {
  refId: string;
  studentName: string;
  program: string;
  submissionDate: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Paid';
  currentStep: number;
  estimatedPayoutDate?: string;
  amount?: number;
}

const MOCK_PUBLIC_RECORDS: Record<string, StatusResult> = {};

export const ApplicationStatusSearch: React.FC = () => {
  const [refIdInput, setRefIdInput] = useState('');
  const [result, setResult] = useState<StatusResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleaned = refIdInput.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg('Please enter a valid Application Reference ID (e.g. APP-8821)');
      return;
    }

    const found = MOCK_PUBLIC_RECORDS[cleaned];
    if (found) {
      setResult(found);
    } else {
      setResult(null);
      setErrorMsg(`No record found for Reference ID "${cleaned}". Try APP-8821 or APP-4090.`);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Search className="h-5 w-5 text-primary" />
            Track Application Status
          </CardTitle>
          <CardDescription>Enter your reference number to view real-time evaluation status</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[var(--ink)] mb-1">Application Reference ID</label>
              <input
                type="text"
                placeholder="e.g. APP-8821"
                value={refIdInput}
                onChange={(e) => setRefIdInput(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-primary shadow-xs"
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" variant="primary" size="md" leftIcon={<Search className="h-4 w-4" />} className="w-full font-bold">
                Check Status
              </Button>
            </div>
          </form>

          {errorMsg && (
            <div className="p-3 bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] rounded-[var(--gs-radius-sm)] flex items-center gap-2 text-xs text-[var(--danger)]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="mt-4 p-5 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius)] space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <div>
                  <span className="font-mono text-xs font-bold text-primary">{result.refId}</span>
                  <h4 className="font-bold text-base text-[var(--ink)]">{result.program}</h4>
                  <p className="text-xs text-[var(--ink-soft)]">Applicant Initials: {result.studentName}</p>
                </div>
                <Badge variant={result.status === 'Paid' ? 'success' : result.status === 'Submitted' ? 'info' : 'warning'} size="md">
                  {result.status}
                </Badge>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                {['Submitted', 'Under Review', 'Approved', 'Disbursed'].map((stepName, idx) => {
                  const stepNum = idx + 1;
                  const isDone = stepNum <= result.currentStep;
                  return (
                    <div key={idx} className="space-y-1">
                      <div
                        className={`h-2 rounded-full transition-all ${
 isDone ? 'bg-[var(--ok)]' : 'bg-slate-200'
                        }`}
                      />
                      <span className={`font-semibold block ${isDone ? 'text-[var(--ok)]' : 'text-[var(--ink-soft)]'}`}>
                        {stepName}
                      </span>
                    </div>
                  );
                })}
              </div>

              {result.amount && (
                <div className="p-3 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] flex justify-between items-center text-xs">
                  <span className="text-[var(--ink-soft)]">Grant Award Value:</span>
                  <span className="font-bold text-[var(--ok)] text-sm">{formatCurrency(result.amount)}</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
