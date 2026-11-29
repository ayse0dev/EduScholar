import React, { useCallback, useEffect, useState } from 'react';
import { Banknote, RefreshCw, Briefcase, Landmark } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';
import {
  getDisbursements,
  getPendingWorkStudyHours,
  generateWorkStudyPayroll,
  approveDisbursement,
  updateDisbursementStatus,
} from '../../api/disbursements';
import type { Disbursement, DisbursementStatus, PendingWorkStudyHours } from '../../api/disbursements';
import { getFundPools } from '../../api/funds';
import type { FundPoolItem } from '../../api/funds';

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'info' | 'destructive' | 'secondary'> = {
  PENDING: 'warning',
  SCHEDULED: 'info',
  PROCESSING: 'info',
  RELEASED: 'success',
  RECONCILED: 'success',
  ON_HOLD: 'destructive',
  CANCELLED: 'secondary',
};

const TYPE_LABEL: Record<string, string> = {
  SCHOLARSHIP: 'Scholarship',
  BURSARY: 'Bursary',
  WORK_STUDY: 'Work-study',
};

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

export const PayoutLedgerPage: React.FC = () => {
  const [payouts, setPayouts] = useState<Disbursement[]>([]);
  const [pendingHours, setPendingHours] = useState<PendingWorkStudyHours[]>([]);
  const [pools, setPools] = useState<FundPoolItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  // `loading` starts true for the first load; later refreshes update the table in place.
  const load = useCallback(async () => {
    try {
      const [p, h, f] = await Promise.all([
        getDisbursements({ status: statusFilter, type: typeFilter }),
        getPendingWorkStudyHours(),
        getFundPools(),
      ]);
      setPayouts(p.data || []);
      setPendingHours(h.data || []);
      setPools(f.data?.data || []);
    } catch (err) {
      toast.error('Could not load payouts', { description: serverMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    // initial data fetch on mount / when filters change
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const run = async (id: string, action: () => Promise<unknown>, okMessage: string) => {
    setBusyId(id);
    try {
      await action();
      toast.success(okMessage);
      await load();
    } catch (err) {
      toast.error('Action not allowed', { description: serverMessage(err) || 'Please try again.', duration: 10000 });
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await generateWorkStudyPayroll();
      if (res.data.count === 0) toast.info('No approved, unpaid work-study hours to pay right now.');
      else toast.success(`Payroll created for ${res.data.count} student(s). Another officer must approve it before release.`);
      await load();
    } catch (err) {
      toast.error('Could not generate payroll', { description: serverMessage(err) });
    } finally {
      setGenerating(false);
    }
  };

  const release = (d: Disbursement) => {
    const ref = window.prompt('Bank / GCash reference number (optional):') ?? undefined;
    return run(d.disbursement_id, () => updateDisbursementStatus(d.disbursement_id, 'RELEASED', { bankReference: ref || undefined }), `${d.disbursement_id} released`);
  };
  const setStatus = (d: Disbursement, status: DisbursementStatus, msg: string) =>
    run(d.disbursement_id, () => updateDisbursementStatus(d.disbursement_id, status), msg);

  const totalPendingPay = pendingHours.reduce((a, r) => a + r.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-soft">
        <div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900 dark:text-white flex items-center gap-2">
            <Banknote className="h-6 w-6 text-emerald-600" /> Payout Ledger & Work-Study Payroll
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium max-w-2xl">
            Every payout is recorded here. The officer who initiates a payout cannot approve it, and money is only released
            when the fund vault (credited drawdowns) can cover it.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>
          Refresh
        </Button>
      </div>

      {/* Vault balances */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {pools.map((p) => (
          <div key={p.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              <Landmark className="h-3.5 w-3.5" /> {(p.purpose || 'scholarship').replace('_', '-')} vault
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">{p.name}</div>
            <div className="font-heading font-extrabold text-lg text-emerald-700 dark:text-emerald-300 mt-1">
              {formatCurrency(Number(p.vault_balance ?? 0))}
            </div>
            <div className="text-[10px] text-slate-500">available to pay out (credited {formatCurrency(Number(p.disbursed_amount) || 0)})</div>
          </div>
        ))}
      </div>

      {/* Work-study payroll */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <Briefcase className="h-4 w-4 text-blue-600" /> Approved work-study hours awaiting payroll
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Hours approved by supervisors that have not been paid yet (hours × the job's hourly rate).
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={handleGenerate} disabled={generating || pendingHours.length === 0}>
            {generating ? 'Generating...' : `Generate payroll (${formatCurrency(totalPendingPay)})`}
          </Button>
        </div>
        {pendingHours.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Nothing waiting. Approved time logs will appear here.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr><th className="py-2">Student</th><th>Time logs</th><th>Hours</th><th className="text-right">Amount due</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingHours.map((r) => (
                <tr key={r.user_id}>
                  <td className="py-2 font-semibold text-slate-800 dark:text-slate-200">{r.student_name || `User ${r.user_id}`}</td>
                  <td>{r.logs}</td>
                  <td>{r.hours}</td>
                  <td className="text-right font-bold text-emerald-700">{formatCurrency(r.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Ledger */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-soft space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-bold text-slate-900 dark:text-white text-sm mr-auto">Payout ledger</h2>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
          >
            <option value="All">All types</option>
            <option value="SCHOLARSHIP">Scholarship</option>
            <option value="BURSARY">Bursary</option>
            <option value="WORK_STUDY">Work-study</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"
          >
            {['All', 'PENDING', 'SCHEDULED', 'ON_HOLD', 'RELEASED', 'RECONCILED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All statuses' : s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-6 text-center">Loading payouts...</p>
        ) : payouts.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center italic">
            No payouts yet. Scholar payouts appear when Treasury authorizes them in Payroll Authorization; work-study payouts appear after you generate payroll above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2">Ref</th><th>Student</th><th>Type / term</th><th className="text-right">Amount</th>
                  <th>Initiated by</th><th>Approved by</th><th>Status</th><th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payouts.map((d) => {
                  const busy = busyId === d.disbursement_id;
                  return (
                    <tr key={d.disbursement_id} className="align-top">
                      <td className="py-2 font-mono font-bold text-primary">{d.disbursement_id}</td>
                      <td>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{d.student_name || d.student_id}</div>
                        <div className="text-[10px] text-slate-400">{d.student_id}</div>
                      </td>
                      <td>
                        <div>{TYPE_LABEL[d.type] || d.type}</div>
                        <div className="text-[10px] text-slate-400">{d.term}</div>
                      </td>
                      <td className="text-right font-bold">{formatCurrency(d.amount)}</td>
                      <td>{d.initiated_by_name || (d.initiated_by === 'SYSTEM' ? 'System (award)' : d.initiated_by)}</td>
                      <td>{d.approved_by_name || d.approved_by || '—'}</td>
                      <td>
                        <Badge variant={STATUS_VARIANT[d.status] || 'secondary'} size="sm">{d.status.replace('_', ' ')}</Badge>
                        {d.bank_reference && <div className="text-[10px] text-slate-400 mt-0.5">Ref {d.bank_reference}</div>}
                      </td>
                      <td className="text-right">
                        <div className="flex flex-wrap gap-1 justify-end">
                          {d.status === 'PENDING' && (
                            <Button size="sm" variant="primary" disabled={busy}
                              onClick={() => run(d.disbursement_id, () => approveDisbursement(d.disbursement_id), `${d.disbursement_id} approved`)}>
                              Approve
                            </Button>
                          )}
                          {d.status === 'SCHEDULED' && (
                            <Button size="sm" variant="primary" disabled={busy} onClick={() => release(d)}>Release</Button>
                          )}
                          {d.status === 'ON_HOLD' && (
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(d, 'SCHEDULED', `${d.disbursement_id} resumed`)}>Resume</Button>
                          )}
                          {d.status === 'RELEASED' && (
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(d, 'RECONCILED', `${d.disbursement_id} reconciled`)}>Reconcile</Button>
                          )}
                          {['SCHEDULED', 'PROCESSING'].includes(d.status) && (
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(d, 'ON_HOLD', `${d.disbursement_id} put on hold`)}>Hold</Button>
                          )}
                          {['PENDING', 'SCHEDULED', 'PROCESSING', 'ON_HOLD'].includes(d.status) && (
                            <Button size="sm" variant="outline" disabled={busy}
                              className="text-rose-600 border-rose-200"
                              onClick={() => { if (window.confirm(`Cancel payout ${d.disbursement_id}?`)) setStatus(d, 'CANCELLED', `${d.disbursement_id} cancelled`); }}>
                              Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PayoutLedgerPage;
