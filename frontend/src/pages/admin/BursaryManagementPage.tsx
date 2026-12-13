import React, { useCallback, useEffect, useState } from 'react';
import { HandCoins, Plus, RefreshCw, Landmark, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency } from '../../utils/cn';
import { getBursaryOverview, createBursary, updateBursary } from '../../api/programAdmin';
import type { AdminBursary, FundPoolSummary, BursaryInput } from '../../api/programAdmin';
import { ProgramApplicants, type ApplicantFocus } from '../../components/admin/ProgramApplicants';

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'secondary'> = {
  Ongoing: 'success',
  Upcoming: 'warning',
  Closed: 'secondary',
};

interface FormState {
  title: string;
  type: string;
  amount: string;
  funds_available: string;
  deadline: string;
  eligibility: string;
  description: string;
  requirement_notes: string;
  status: 'Ongoing' | 'Upcoming' | 'Closed';
}

const EMPTY: FormState = {
  title: '', type: 'Emergency Hardship', amount: '', funds_available: '', deadline: '',
  eligibility: '', description: '', requirement_notes: '', status: 'Ongoing',
};

const inputCls =
  'w-full rounded-[var(--gs-radius-sm)] border border-[var(--line)]  bg-[var(--surface)]  px-3 py-2 text-sm text-[var(--ink)]  focus:outline-none focus:ring-2 focus:ring-primary/40';

export const BursaryManagementPage: React.FC = () => {
  const [tab, setTab] = useState<'programs' | 'applicants'>('programs');
  const [focus, setFocus] = useState<ApplicantFocus | null>(null);
  const [items, setItems] = useState<AdminBursary[]>([]);
  const [pools, setPools] = useState<FundPoolSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminBursary | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getBursaryOverview();
      setItems(res.data.bursaries);
      setPools(res.data.fundPools);
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not load bursary programs.');
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  const openNew = () => { setForm(EMPTY); setEditing('new'); };
  const openEdit = (b: AdminBursary) => {
    setForm({
      title: b.title,
      type: b.type || '',
      amount: String(Number(b.amount) || ''),
      funds_available: b.funds_available != null ? String(Number(b.funds_available)) : '',
      deadline: b.deadline ? String(b.deadline).slice(0, 10) : '',
      eligibility: b.eligibility || '',
      description: b.description || '',
      requirement_notes: b.requirement_notes || '',
      status: b.status,
    });
    setEditing(b);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: BursaryInput = {
      title: form.title.trim(),
      type: form.type.trim() || 'Emergency Hardship',
      amount: Number(form.amount),
      funds_available: Number(form.funds_available || 0),
      deadline: form.deadline,
      eligibility: form.eligibility,
      description: form.description,
      requirement_notes: form.requirement_notes,
      status: form.status,
    };
    setSaving(true);
    try {
      if (editing === 'new') {
        await createBursary(payload);
        toast.success('Bursary program created.');
      } else if (editing) {
        await updateBursary(editing.id, payload);
        toast.success('Bursary program updated.');
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not save the bursary program.');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (b: AdminBursary, status: AdminBursary['status']) => {
    try {
      await updateBursary(b.id, { status });
      toast.success(`"${b.title}" is now ${status}.`);
      await load();
    } catch (err) {
      toast.error(serverMessage(err) || 'Could not change the status.');
    }
  };

  const poolTotal = pools.reduce((n, p) => n + Number(p.total_budget || 0), 0);
  const poolCommitted = pools.reduce((n, p) => n + Number(p.committed_amount || 0), 0);
  const programFunds = items.filter((b) => b.status !== 'Closed').reduce((n, b) => n + Number(b.funds_available || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<span className="inline-flex items-center gap-1.5"><HandCoins className="h-3.5 w-3.5" /> Programs</span>}
        title="Bursary Management"
        description="Create and manage need-based aid programs. Students apply from the Bursary page; review their applications in the Applicants tab. Closing a program stops new applications but keeps its history."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>Refresh</Button>
            <Button variant="primary" size="sm" onClick={openNew} leftIcon={<Plus className="h-4 w-4" />}>New program</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-1.5 text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] font-bold">
            <Landmark className="h-3.5 w-3.5" /> Bursary fund pool
          </div>
          <div className="font-heading font-bold text-lg text-[var(--ink)] mt-1">{formatCurrency(poolTotal)}</div>
          <div className="text-[0.72rem] text-[var(--ink-soft)]">
            {pools.length ? `${formatCurrency(poolCommitted)} already committed` : 'No bursary fund pool set up yet'}
          </div>
        </div>
        <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
          <div className="text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] font-bold">Funds set on open programs</div>
          <div className="font-heading font-bold text-lg text-[var(--ink)] mt-1">{formatCurrency(programFunds)}</div>
          <div className={`text-[0.72rem] ${poolTotal && programFunds > poolTotal ? 'text-[var(--danger)] font-bold' : 'text-[var(--ink-soft)]'}`}>
            {poolTotal && programFunds > poolTotal
              ? 'More than the fund pool holds. Lower a program’s funds.'
              : 'Should not be more than the fund pool'}
          </div>
        </div>
        <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
          <div className="text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] font-bold">Waiting for review</div>
          <div className="font-heading font-bold text-lg text-[var(--ink)] mt-1">
            {items.reduce((n, b) => n + Number(b.to_review || 0), 0)}
          </div>
          <button className="text-[0.72rem] text-primary font-bold hover:underline" onClick={() => { setFocus(null); setTab('applicants'); }}>
            Review applicants →
          </button>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[var(--line)] ">
        {([['programs', 'Programs'], ['applicants', `Applicants (${items.reduce((n, b) => n + Number(b.to_review || 0), 0)} to review)`]] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 text-sm font-bold border-b-2 -mb-px ${tab === k ? 'border-primary text-primary' : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
        {tab === 'applicants' ? (
          <ProgramApplicants kind="Bursary" focus={focus} onClearFocus={() => setFocus(null)} onChanged={load} />
        ) : loading ? (
          <div className="text-sm text-[var(--ink-soft)] py-8 text-center">Loading…</div>
        ) : items.length === 0 ? (
          <div className="text-sm text-[var(--ink-soft)] py-8 text-center">No bursary programs yet. Click “New program”.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] border-b border-[var(--line)] ">
                  <th className="py-2">Program</th>
                  <th>Per student</th>
                  <th>Funds used</th>
                  <th>Applicants</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] ">
                {items.map((b) => {
                  const funds = Number(b.funds_available || 0);
                  const used = Number(b.awarded_amount || 0);
                  const pct = funds > 0 ? Math.min(100, Math.round((used / funds) * 100)) : 0;
                  return (
                    <tr key={b.id} className="align-top">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[var(--ink)] ">{b.title}</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{b.type}</div>
                      </td>
                      <td className="font-bold">{formatCurrency(Number(b.amount))}</td>
                      <td className="min-w-[150px]">
                        <div>{formatCurrency(used)} of {formatCurrency(funds)}</div>
                        <div className="h-1.5 rounded-full bg-[var(--surface-3)] mt-1">
                          <div className={`h-1.5 rounded-full ${pct >= 100 ? 'bg-red-500' : 'bg-[var(--ok)]'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)] mt-0.5">{b.awarded_count} awarded</div>
                      </td>
                      <td>
                        <div>{b.applicants} total</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)]">{b.to_review} to review · {b.waitlisted} waitlisted</div>
                      </td>
                      <td>{b.deadline ? new Date(b.deadline).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</td>
                      <td><Badge variant={STATUS_VARIANT[b.status] || 'secondary'} size="sm">{b.status}</Badge></td>
                      <td className="text-right">
                        <div className="flex flex-wrap gap-1 justify-end">
                          <Button size="sm" variant="outline" onClick={() => openEdit(b)}>Edit</Button>
                          <Button size="sm" variant="outline" onClick={() => { setFocus({ id: String(b.id), label: b.title }); setTab('applicants'); }}>Applicants</Button>
                          {b.status === 'Closed' ? (
                            <Button size="sm" variant="primary" onClick={() => setStatus(b, 'Ongoing')}>Reopen</Button>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => setStatus(b, 'Closed')}>Close</Button>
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

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="bg-[var(--surface)] rounded-[var(--gs-radius)] shadow-[var(--shadow)] w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[var(--ink)] ">
                {editing === 'new' ? 'New bursary program' : 'Edit bursary program'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="p-1 text-[var(--ink-soft)] hover:text-[var(--ink)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Title
              <input className={inputCls} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Amount per student (₱)
                <input className={inputCls} type="number" min="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Total funds for this program (₱)
                <input className={inputCls} type="number" min="0" required value={form.funds_available} onChange={(e) => setForm({ ...form, funds_available: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Type
                <input className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
              </label>
              <label className="block text-xs font-bold text-[var(--ink-soft)] ">Deadline
                <input className={inputCls} type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Status
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FormState['status'] })}>
                <option value="Ongoing">Ongoing (accepting applications)</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Closed">Closed</option>
              </select>
            </label>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Who is eligible
              <textarea className={inputCls} rows={2} value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Description
              <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-[var(--ink-soft)] ">Requirements / notes for applicants
              <textarea className={inputCls} rows={2} value={form.requirement_notes} onChange={(e) => setForm({ ...form, requirement_notes: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default BursaryManagementPage;
