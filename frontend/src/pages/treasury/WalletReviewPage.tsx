import React, { useCallback, useEffect, useState } from 'react';
import { WalletCards, RefreshCw, Eye, EyeOff, ShieldCheck, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { getWalletsForReview, reviewWallet, getWalletDetails } from '../../api/wallets';
import type { ReviewWallet, WalletDetails, WalletReviewFilter, WalletDecision } from '../../api/wallets';

const FILTERS: { value: WalletReviewFilter; label: string }[] = [
  { value: 'pending', label: 'New wallets' },
  { value: 'change_pending_review', label: 'Change requests' },
  { value: 'all', label: 'All open' },
];

const STATUS_BADGE: Record<string, { label: string; variant: 'warning' | 'info' | 'success' | 'secondary' }> = {
  pending: { label: 'Pending verification', variant: 'warning' },
  change_pending_review: { label: 'Change requested', variant: 'info' },
  verified: { label: 'Verified', variant: 'success' },
};

const MOBILE_CHECK: Record<string, { label: string; tone: string }> = {
  matched: { label: 'Same as profile phone', tone: 'text-[var(--ok)]' },
  different_from_profile_phone: { label: 'Different from profile phone', tone: 'text-[var(--warn,#b45309)]' },
  not_compared: { label: 'No profile phone to compare', tone: 'text-[var(--ink-soft)]' },
};

const serverMessage = (err: unknown): string | undefined =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const WalletReviewPage: React.FC = () => {
  const [filter, setFilter] = useState<WalletReviewFilter>('pending');
  const [wallets, setWallets] = useState<ReviewWallet[]>([]);
  const [details, setDetails] = useState<Record<number, WalletDetails>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getWalletsForReview(filter);
      setWallets(res.data?.wallets || []);
      setDetails({}); // full numbers are never kept on screen across reloads
    } catch (err) {
      toast.error('Could not load wallets', { description: serverMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const toggleDetails = async (w: ReviewWallet) => {
    if (details[w.id]) {
      setDetails((d) => {
        const rest = { ...d };
        delete rest[w.id];
        return rest;
      });
      return;
    }
    setBusyId(w.id);
    try {
      const res = await getWalletDetails(w.id);
      setDetails((d) => ({ ...d, [w.id]: res.data }));
    } catch (err) {
      toast.error('Could not show details', { description: serverMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const decide = async (w: ReviewWallet, decision: WalletDecision) => {
    const who = `${w.studentName}'s ${w.providerName} wallet ${w.walletMobileMasked || ''}`.trim();
    let notes: string | undefined;

    if (decision === 'verify') {
      const ok = window.confirm(
        `Verify ${who}?\n\nOnly verify after confirming the account is registered to the student, for example by checking the name ${w.providerName} shows when you start a transfer to the number. Payouts will be sent to this wallet.`
      );
      if (!ok) return;
    } else if (decision === 'approve') {
      if (!window.confirm(`Approve the change request for ${who}?\n\nThe wallet will be removed and the student can link a new one.`)) return;
    } else {
      const reason = window.prompt(
        w.verificationStatus === 'pending'
          ? `Why can't ${who} be verified? The student will see this reason.`
          : `Why is the change request for ${who} declined? The student will see this reason.`
      );
      if (reason === null) return;
      if (reason.trim().length < 5) {
        toast.error('Please give the student a short reason (at least 5 characters).');
        return;
      }
      notes = reason.trim();
    }

    setBusyId(w.id);
    try {
      await reviewWallet(w.id, decision, notes);
      const done = { verify: 'Wallet verified', approve: 'Change approved, wallet removed', reject: 'Decision sent to the student' }[decision];
      toast.success(done, { description: `${w.studentName} has been notified.` });
      await load();
    } catch (err) {
      toast.error('Action not allowed', { description: serverMessage(err) || 'Please try again.', duration: 10000 });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)] flex items-center gap-2">
            <WalletCards className="h-6 w-6 text-[var(--brand)]" /> Payout Wallet Review
          </h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Students link a GCash or Maya wallet in the mobile app. Wallets they type in stay pending until you verify them
            here, and a student can't change their wallet while a payout to them is approved or being sent; they ask here instead.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>
          Refresh
        </Button>
      </div>

      <div className="bg-[var(--surface)] p-5 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--line)] overflow-hidden mr-auto" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={`h-8 px-3 text-xs font-semibold transition-colors ${
                  filter === f.value ? 'bg-[var(--brand)] text-white' : 'bg-[var(--surface)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-[0.72rem] text-[var(--ink-soft)] flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" /> Showing a full number is recorded in the audit log.
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-[var(--ink-soft)] py-6 text-center">Loading wallets...</p>
        ) : wallets.length === 0 ? (
          <p className="text-xs text-[var(--ink-soft)] py-6 text-center italic">
            {filter === 'change_pending_review'
              ? 'No change requests. They appear when a student tries to change their wallet while a payout is on its way.'
              : 'Nothing to review. Wallets students type into the mobile app appear here.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[0.72rem] uppercase tracking-wider text-[var(--ink-soft)] border-b border-[var(--line)]">
                <tr>
                  <th className="py-2">Student</th>
                  <th>Wallet</th>
                  <th>How it was linked</th>
                  <th>Checks</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)]">
                {wallets.map((w) => {
                  const busy = busyId === w.id;
                  const shown = details[w.id];
                  const badge = STATUS_BADGE[w.verificationStatus] || { label: w.verificationStatus, variant: 'secondary' as const };
                  const mobile = MOBILE_CHECK[w.identityMatchDetails?.mobileStatus || 'not_compared'] || MOBILE_CHECK.not_compared;
                  return (
                    <tr key={w.id} className="align-top">
                      <td className="py-2">
                        <div className="font-semibold text-[var(--ink)]">{w.studentName}</div>
                        <div className="text-[0.72rem] text-[var(--ink-soft)] max-w-[26ch] truncate" title={w.studentEmail}>{w.studentEmail}</div>
                        {w.schoolStudentId && <div className="text-[0.72rem] text-[var(--ink-soft)]">ID {w.schoolStudentId}</div>}
                      </td>
                      <td>
                        <div className="font-semibold text-[var(--ink)]">{w.providerName}</div>
                        {shown ? (
                          <div className="mt-0.5 rounded-md bg-[var(--surface-2,var(--line-soft))] px-2 py-1">
                            <div className="font-mono font-bold text-[var(--ink)]">{shown.walletMobile}</div>
                            <div className="text-[var(--ink)]">{shown.accountHolderName}</div>
                            {shown.disbursementId && <div className="text-[0.72rem] text-[var(--ink-soft)]">For payout {shown.disbursementId}</div>}
                          </div>
                        ) : (
                          <>
                            <div className="font-mono">{w.walletMobileMasked}</div>
                            <div className="text-[0.72rem] text-[var(--ink-soft)]">{w.accountHolderMasked}</div>
                          </>
                        )}
                      </td>
                      <td>
                        {w.linkingMethod === 'provider_oauth' ? (
                          <span className="text-[var(--ok)] font-semibold">Confirmed by {w.providerName}</span>
                        ) : (
                          <span>Typed in by student</span>
                        )}
                      </td>
                      <td>
                        <div className="text-[var(--ok)]">Name matches profile</div>
                        <div className={`flex items-center gap-1 ${mobile.tone}`}>
                          <Smartphone className="h-3 w-3" /> {mobile.label}
                        </div>
                      </td>
                      <td>{formatDate(w.updatedAt || w.createdAt)}</td>
                      <td>
                        <Badge variant={badge.variant} size="sm">{badge.label}</Badge>
                        {w.reviewNotes && <div className="text-[0.72rem] text-[var(--ink-soft)] mt-0.5 max-w-[22ch]">{w.reviewNotes}</div>}
                      </td>
                      <td className="text-right pl-3">
                        <div className="flex flex-nowrap gap-1 justify-end">
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => toggleDetails(w)}
                            leftIcon={shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}>
                            {shown ? 'Hide' : 'Show number'}
                          </Button>
                          {w.verificationStatus === 'pending' && (
                            <>
                              <Button size="sm" variant="primary" disabled={busy} onClick={() => decide(w, 'verify')}>Verify</Button>
                              <Button size="sm" variant="outline" disabled={busy}
                                className="text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_30%,transparent)]"
                                onClick={() => decide(w, 'reject')}>
                                Reject
                              </Button>
                            </>
                          )}
                          {w.verificationStatus === 'change_pending_review' && (
                            <>
                              <Button size="sm" variant="primary" disabled={busy} onClick={() => decide(w, 'approve')}>Approve change</Button>
                              <Button size="sm" variant="outline" disabled={busy} onClick={() => decide(w, 'reject')}>Keep wallet</Button>
                            </>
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

export default WalletReviewPage;
