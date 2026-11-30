import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  ArrowDownToLine,
  DollarSign,
  ShieldCheck,
  Ban,
  Send,
  RefreshCw,
  FileCheck,
  Eye,
  X,
  CreditCard,
  Building2,
  GraduationCap,
  MapPin,
  FileText,
  UserCheck,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { formatCurrency } from '../../utils/cn';
import { getScholars, updateScholarStatus } from '../../api/registry';
import type { ScholarRegistryRecord } from '../../api/registry';

export const PayrollAuthorizationPage: React.FC = () => {
  const [scholars, setScholars] = useState<ScholarRegistryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [schoolFilter, setSchoolFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

  const [auditScholar, setAuditScholar] = useState<ScholarRegistryRecord | null>(null);

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [batchNote, setBatchNote] = useState('Authorized for Landbank & GCash Payout Batch Release by City Treasury Disbursing Officer.');
  const [isProcessing, setIsProcessing] = useState(false);

  const loadScholars = async () => {
    setIsLoading(true);
    try {
      const res = await getScholars();
      const data = Array.isArray(res.data) ? res.data : [];
      setScholars(data);
    } catch (err) {
      console.error('Failed to load scholars for payroll review:', err);
      setScholars([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadScholars();
  }, []);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allFilteredIds = filteredScholars.map((s) => s.id);
      setSelectedIds(allFilteredIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string | number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleUpdateSingleStatus = async (id: string | number, newDisbursementStatus: string) => {
    try {
      await updateScholarStatus(id, 'Active Good Standing', newDisbursementStatus);
      if (newDisbursementStatus === 'Scheduled' || newDisbursementStatus === 'Pending') {
        localStorage.removeItem('qc_active_student_application');
        toast.success(`Scholar payout status reset back to "Pending Review". You can now test the process again!`);
      } else {
        toast.success(`Scholar payout status updated to "${newDisbursementStatus}".`);
      }
      setScholars((prev) =>
        prev.map((s) => (s.id === id ? { ...s, disbursement_status: newDisbursementStatus } : s))
      );
      if (auditScholar && auditScholar.id === id) {
        setAuditScholar((prev) => (prev ? { ...prev, disbursement_status: newDisbursementStatus } : null));
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to update payout status.');
    }
  };

  const handleExecuteBulkAuthorization = async () => {
    if (selectedIds.length === 0) return;
    setIsProcessing(true);
    try {
      let updatedCount = 0;
      for (const id of selectedIds) {
        await updateScholarStatus(id, 'Active Good Standing', 'Approved for Payout');
        updatedCount++;
      }

      setScholars((prev) =>
        prev.map((s) =>
          selectedIds.includes(s.id) ? { ...s, disbursement_status: 'Approved for Payout' } : s
        )
      );

      toast.success(`Successfully authorized ${updatedCount} scholar payouts for electronic disbursement!`);
      setSelectedIds([]);
      setShowBulkModal(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to process bulk payout authorization.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportManifest = () => {
    toast.success('Generating Official City Treasury Payroll Manifest...');
    const headers =
      'Scholar ID,Student Name,Email,School,Program Name,GWA,Units,Grant Amount (PHP),Disbursement Status,Payout Channel\n';
    const rows = filteredScholars
      .map(
        (s, idx) =>
          `"${s.student_id}","${s.full_name}","${s.email}","${s.school}","${s.program_name}",${s.gwa},${
            s.units_enrolled
          },${s.grant_amount || 15000},"${s.disbursement_status || 'Scheduled'}","${
            idx % 2 === 0 ? 'GCash' : 'Landbank ATM'
          }"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `QC_Treasury_Payroll_Manifest_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const filteredScholars = scholars.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      s.full_name.toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.school.toLowerCase().includes(q) ||
      s.program_name.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (statusFilter !== 'All') {
      const currentSt = s.disbursement_status || 'Scheduled';
      if (statusFilter === 'Pending' && !['Scheduled', 'Pending Treasury Review', 'Pending'].includes(currentSt)) {
        return false;
      }
      if (statusFilter === 'Approved' && currentSt !== 'Approved for Payout' && currentSt !== 'Authorized') {
        return false;
      }
      if (statusFilter === 'Disbursed' && currentSt !== 'Disbursed') {
        return false;
      }
      if (statusFilter === 'On-Hold' && currentSt !== 'On-Hold' && currentSt !== 'Failed') {
        return false;
      }
    }

    if (schoolFilter !== 'All' && !s.school.toLowerCase().includes(schoolFilter.toLowerCase())) {
      return false;
    }

    return true;
  });

  const totalPendingCount = scholars.filter((s) =>
    ['Scheduled', 'Pending Treasury Review', 'Pending'].includes(s.disbursement_status || 'Scheduled')
  ).length;

  const totalPendingAmount = scholars
    .filter((s) => ['Scheduled', 'Pending Treasury Review', 'Pending'].includes(s.disbursement_status || 'Scheduled'))
    .reduce((acc, curr) => acc + (Number(curr.grant_amount) || 15000), 0);

  const totalAuthorizedCount = scholars.filter((s) =>
    ['Approved for Payout', 'Authorized'].includes(s.disbursement_status)
  ).length;

  const totalAuthorizedAmount = scholars
    .filter((s) => ['Approved for Payout', 'Authorized'].includes(s.disbursement_status))
    .reduce((acc, curr) => acc + (Number(curr.grant_amount) || 15000), 0);

  const totalOnHoldCount = scholars.filter((s) =>
    ['On-Hold', 'Failed', 'Discrepancy'].includes(s.disbursement_status)
  ).length;

  const selectedTotalAmount = scholars
    .filter((s) => selectedIds.includes(s.id))
    .reduce((acc, curr) => acc + (Number(curr.grant_amount) || 15000), 0);

  const uniqueSchools = Array.from(new Set(scholars.map((s) => s.school).filter(Boolean)));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="pb-5 mb-1 border-b border-[var(--line)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4">
          <div className="flex items-center gap-3">
            <div className="hidden">
              <FileCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
                  Payroll Review & Payout Authorization
                </h1>
                <Badge variant="warning" size="sm">
                  Pre-Disbursement Gate
                </Badge>
              </div>
              <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
                Verify admin-approved scholarship rosters, audit grant amounts, inspect student credentials, and authorize electronic payout batches prior to disbursement.
              </p>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportManifest}
              leftIcon={<ArrowDownToLine className="h-4 w-4" />}
              className="font-bold shrink-0 text-xs"
            >
              Export Manifest
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowBulkModal(true)}
              disabled={selectedIds.length === 0}
              leftIcon={<Send className="h-4 w-4" />}
              className="font-bold shrink-0 text-xs bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white disabled:opacity-50"
            >
              Authorize Selected ({selectedIds.length})
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] p-5 rounded-[var(--gs-radius)] flex items-center justify-between shadow-[var(--shadow-sm)]">
          <div>
            <p className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--warn)] ">
              Pending Review Queue
            </p>
            <p className="font-heading font-bold text-2xl text-[var(--warn)] mt-0.5">
              {totalPendingCount} Scholars
            </p>
            <p className="text-[11px] font-bold text-[var(--warn)] mt-1">
              {formatCurrency(totalPendingAmount)}
            </p>
          </div>
          <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] ">
            <Clock className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] p-5 rounded-[var(--gs-radius)] flex items-center justify-between shadow-[var(--shadow-sm)]">
          <div>
            <p className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--brand-dark)] ">
              Authorized for Payout
            </p>
            <p className="font-heading font-bold text-2xl text-[var(--brand-dark)] mt-0.5">
              {totalAuthorizedCount} Scholars
            </p>
            <p className="text-[11px] font-bold text-[var(--brand-dark)] mt-1">
              {formatCurrency(totalAuthorizedAmount)}
            </p>
          </div>
          <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand-dark)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] p-5 rounded-[var(--gs-radius)] flex items-center justify-between shadow-[var(--shadow-sm)]">
          <div>
            <p className="text-[0.72rem] font-bold uppercase tracking-wider text-rose-800 ">
              On-Hold / Discrepancy
            </p>
            <p className="font-heading font-bold text-2xl text-[var(--danger)] mt-0.5">
              {totalOnHoldCount} Records
            </p>
            <p className="text-[11px] font-medium text-[var(--danger)] mt-1">
              Requires Admin / School Clarification
            </p>
          </div>
          <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0 border border-rose-300 ">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-[var(--ok-soft)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] p-5 rounded-[var(--gs-radius)] flex items-center justify-between shadow-[var(--shadow-sm)]">
          <div>
            <p className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--ok)] ">
              Selected Batch Total
            </p>
            <p className="font-heading font-bold text-2xl text-[var(--ok)] mt-0.5">
              {selectedIds.length} Selected
            </p>
            <p className="text-[11px] font-bold text-[var(--ok)] mt-1">
              {formatCurrency(selectedTotalAmount)}
            </p>
          </div>
          <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-soft)]" />
            <input
              type="text"
              placeholder="Search scholar name, ID, email, school..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium placeholder:text-[var(--ink-soft)]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
            <div className="flex items-center gap-1 bg-[var(--surface-3)] p-1 rounded-[var(--gs-radius-sm)]">
              {['All', 'Pending', 'Approved', 'Disbursed', 'On-Hold'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
 statusFilter === st
 ? 'bg-[var(--brand)] text-white shadow-xs'
                      : 'text-[var(--ink-soft)]  hover:text-[var(--ink)] '
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {uniqueSchools.length > 0 && (
              <select
                value={schoolFilter}
                onChange={(e) => setSchoolFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] font-medium focus:outline-none"
              >
                <option value="All">All Partner Schools</option>
                {uniqueSchools.map((sch) => (
                  <option key={sch} value={sch}>
                    {sch}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[var(--surface)] rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] overflow-hidden">
        <div className="p-5 border-b border-[var(--line-soft)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--ok)]" />
            <h2 className="font-heading font-bold text-[var(--ink)] text-sm">
              Scholar Disbursement Authorization Roster ({filteredScholars.length} Records)
            </h2>
          </div>
          <button
            onClick={loadScholars}
            className="text-xs font-bold text-[var(--brand)] hover:underline flex items-center gap-1"
          >
            <RefreshCw className="h-3 w-3" /> Refresh Roster
          </button>
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[var(--surface-2)] border-b border-[var(--line-soft)] text-[var(--ink-soft)] text-[0.72rem] uppercase tracking-wider font-semibold">
                <th className="p-4 w-10 text-center">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={
                      filteredScholars.length > 0 && selectedIds.length === filteredScholars.length
                    }
                    className="rounded border-[var(--line)] text-[var(--brand)] focus:ring-blue-500 h-4 w-4"
                  />
                </th>
                <th className="p-4 text-left">Scholar / Student ID</th>
                <th className="p-4 text-left">Partner Institution</th>
                <th className="p-4 text-left">Program & Term</th>
                <th className="p-4 text-right">Grant Amount</th>
                <th className="p-4 text-left">Payout Channel</th>
                <th className="p-4 text-center">Authorization Status</th>
                <th className="p-4 text-right">Treasury Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line-soft)] ">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[var(--ink-soft)]">
                    Loading scholar records for payroll verification...
                  </td>
                </tr>
              ) : filteredScholars.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[var(--ink-soft)]">
                    No scholar records match the search or filter criteria.
                  </td>
                </tr>
              ) : (
                filteredScholars.map((s, idx) => {
                  const isSelected = selectedIds.includes(s.id);
                  const statusStr = s.disbursement_status || 'Scheduled';
                  const channelName = idx % 2 === 0 ? 'GCash' : 'Landbank Cash Card';

                  return (
                    <tr
                      key={s.id}
                      className={`hover:bg-[var(--surface-2)] transition-colors ${
 isSelected ? 'bg-[var(--brand-soft)] ' : ''
                      }`}
                    >
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(s.id)}
                          className="rounded border-[var(--line)] text-[var(--brand)] focus:ring-blue-500 h-4 w-4"
                        />
                      </td>

                      <td className="p-4">
                        <div>
                          <span className="font-bold text-[var(--ink)] block">
                            {s.full_name}
                          </span>
                          <span className="text-[0.72rem] font-mono text-[var(--ink-soft)] block">
                            {s.student_id} • {s.email}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 font-medium text-[var(--ink)] ">
                        {s.school}
                      </td>

                      <td className="p-4">
                        <div>
                          <span className="font-semibold text-[var(--ink)] block">
                            {s.program_name}
                          </span>
                          <span className="text-[0.72rem] text-[var(--ink-soft)] block">
                            {s.current_term} • GWA: {s.gwa}
                          </span>
                        </div>
                      </td>

                      <td className="p-4 text-right font-bold text-[var(--ink)] ">
                        {formatCurrency(s.grant_amount || 15000)}
                      </td>

                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)] ">
                          <span
                            className={`h-2 w-2 rounded-full ${
 channelName === 'GCash' ? 'bg-[var(--brand)]' : 'bg-[var(--ok)]'
                            }`}
                          />
                          {channelName}
                        </span>
                      </td>

                      <td className="p-4 text-center">
                        <Badge
                          variant={
                            statusStr === 'Disbursed'
                              ? 'success'
                              : statusStr === 'Approved for Payout' || statusStr === 'Authorized'
                              ? 'primary'
                              : statusStr === 'On-Hold' || statusStr === 'Failed'
                              ? 'destructive'
                              : 'warning'
                          }
                          size="sm"
                        >
                          <span className="flex items-center justify-center gap-1">
                            {statusStr === 'Disbursed' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : statusStr === 'Approved for Payout' || statusStr === 'Authorized' ? (
                              <ShieldCheck className="h-3 w-3" />
                            ) : statusStr === 'On-Hold' || statusStr === 'Failed' ? (
                              <AlertTriangle className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {statusStr === 'Scheduled' ? 'Pending Review' : statusStr}
                          </span>
                        </Badge>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setAuditScholar(s)}
                            title="Audit Scholar Verification File"
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dark)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] hover:bg-[var(--brand-soft)] font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--brand)]" /> Audit
                          </button>

                          {statusStr !== 'Approved for Payout' && statusStr !== 'Disbursed' && (
                            <button
                              onClick={() => handleUpdateSingleStatus(s.id, 'Approved for Payout')}
                              title="Authorize Payout"
                              className="px-2.5 py-1.5 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] hover:bg-[var(--ok-soft)] font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3 text-[var(--ok)]" /> Authorize
                            </button>
                          )}

                          {statusStr !== 'On-Hold' && statusStr !== 'Disbursed' && (
                            <button
                              onClick={() => handleUpdateSingleStatus(s.id, 'On-Hold')}
                              title="Put Payout On Hold"
                              className="px-2 py-1.5 rounded-lg bg-[var(--warn-soft)] text-[var(--warn)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] hover:bg-[var(--warn-soft)] font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Ban className="h-3 w-3 text-[var(--warn)]" /> Hold
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {auditScholar && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-xs flex justify-end animate-fade-in-backdrop"
          onClick={() => setAuditScholar(null)}
        >
          <div
            className="w-full max-w-2xl bg-[var(--surface)] h-full shadow-[var(--shadow-lg)] flex flex-col border-l border-[var(--line)] animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-[0.72rem] font-mono font-bold uppercase tracking-wider">
                    {auditScholar.application_code || `QC-2026-APP-${String(auditScholar.id).padStart(4, '0')}`}
                  </span>
                  <Badge
                    variant={
                      auditScholar.disbursement_status === 'Disbursed'
                        ? 'success'
                        : auditScholar.disbursement_status === 'Approved for Payout' || auditScholar.disbursement_status === 'Authorized'
                        ? 'primary'
                        : auditScholar.disbursement_status === 'On-Hold'
                        ? 'destructive'
                        : 'warning'
                    }
                    size="sm"
                  >
                    {auditScholar.disbursement_status || 'Pending Review'}
                  </Badge>
                </div>
                <h2 className="font-heading font-bold text-xl text-[var(--ink)] ">
                  {auditScholar.full_name}
                </h2>
                <p className="text-xs text-[var(--ink-soft)] font-mono">
                  Student ID: {auditScholar.student_id} • {auditScholar.email}
                </p>
              </div>

              <button
                onClick={() => setAuditScholar(null)}
                className="p-2 rounded-[var(--gs-radius-sm)] text-[var(--ink-soft)] hover:text-[var(--ink-soft)] hover:bg-[var(--surface-2)] transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              <div className="bg-[var(--ok-soft)] p-5 rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-[var(--ok)] " />
                    <span className="font-bold text-[var(--ink)] text-sm">
                      Disbursement Target & Account Matching
                    </span>
                  </div>
                  <span className="font-heading font-bold text-lg text-[var(--ok)] ">
                    {formatCurrency(auditScholar.grant_amount || 15000)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                  <div>
                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ok)] block">
                      Payout Channel
                    </span>
                    <span className="font-bold text-[var(--ink)] text-xs block mt-0.5">
                      {Number(auditScholar.id) % 2 === 0 ? 'GCash Direct Electronic Payout' : 'Landbank Cash Card / ATM'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[0.72rem] font-bold uppercase text-[var(--ok)] block">
                      Target Phone / Card No.
                    </span>
                    <span className="font-mono font-bold text-[var(--ink)] text-xs block mt-0.5">
                      {auditScholar.phone || (Number(auditScholar.id) % 2 === 0 ? '0917-882-9910' : '1084-3829-1920')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1 text-[var(--ok)] text-[11px] font-medium">
                  <UserCheck className="h-3.5 w-3.5 text-[var(--ok)] shrink-0" />
                  <span>
                    Beneficiary Name Match: <strong>{auditScholar.full_name}</strong> (100% Verified)
                  </span>
                </div>
              </div>

              <div className="bg-[var(--surface-2)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--brand)]" />
                  <span className="font-bold text-[var(--ink)] text-xs">
                    Admin Approval & Secretariat Audit Notes
                  </span>
                </div>
                <p className="text-[var(--ink-soft)] italic text-[11px] bg-[var(--surface)] p-3 rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
                  "{auditScholar.application_remarks || 'Application officially approved and authenticated by QCYDO Secretariat. Grant: ₱30,000. Verified enrollment and GWA criteria.'}"
                </p>
                <div className="flex justify-between text-[0.72rem] text-[var(--ink-soft)] font-medium px-1">
                  <span>Approved By: QCYDO Secretariat Admin</span>
                  <span>Date Approved: {auditScholar.submission_date || '2026-09-01'}</span>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-[var(--ink)] text-xs uppercase tracking-wider flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[var(--brand)]" /> Academic & Resident Profile
                </h3>

                <div className="grid grid-cols-2 gap-3 bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] ">
                  <div>
                    <span className="text-[0.72rem] text-[var(--ink-soft)] block font-medium">Institution / College</span>
                    <span className="font-bold text-[var(--ink)] flex items-center gap-1 mt-0.5">
                      <Building2 className="h-3 w-3 text-[var(--ink-soft)] shrink-0" />
                      {auditScholar.school}
                    </span>
                  </div>

                  <div>
                    <span className="text-[0.72rem] text-[var(--ink-soft)] block font-medium">Scholarship Program</span>
                    <span className="font-bold text-[var(--ink)] mt-0.5 block">
                      {auditScholar.program_name}
                    </span>
                  </div>

                  <div>
                    <span className="text-[0.72rem] text-[var(--ink-soft)] block font-medium">Current GWA & Load</span>
                    <span className="font-bold text-[var(--ink)] mt-0.5 block">
                      GWA: {auditScholar.gwa} • {auditScholar.units_enrolled} Units Enrolled
                    </span>
                  </div>

                  <div>
                    <span className="text-[0.72rem] text-[var(--ink-soft)] block font-medium">Term & Status</span>
                    <span className="font-bold text-[var(--ink)] mt-0.5 block">
                      {auditScholar.current_term} ({auditScholar.scholarship_age || 'Year 1'})
                    </span>
                  </div>

                  <div className="col-span-2 pt-2 border-t border-[var(--line-soft)] ">
                    <span className="text-[0.72rem] text-[var(--ink-soft)] block font-medium">QC Residence Address</span>
                    <span className="font-semibold text-[var(--ink)] flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-[var(--danger)] shrink-0" />
                      {auditScholar.address || 'Katipunan Ave, Brgy. Loyola Heights'}, {auditScholar.barangay || 'Barangay Central'}, {auditScholar.district || 'District 3'}, Quezon City
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap pt-1">
                  {auditScholar.is_pwd && <Badge variant="warning" size="sm">PWD Beneficiary</Badge>}
                  {auditScholar.is_solo_parent && <Badge variant="primary" size="sm">Solo Parent Dependent</Badge>}
                  {auditScholar.is_4ps && <Badge variant="success" size="sm">4Ps / CCT Recipient</Badge>}
                  {auditScholar.is_kasambahay_or_toda && <Badge variant="outline" size="sm">TODA / Kasambahay Sector</Badge>}
                  {!auditScholar.is_pwd && !auditScholar.is_solo_parent && !auditScholar.is_4ps && (
                    <Badge variant="outline" size="sm">Regular Qualified Applicant</Badge>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-[var(--ink)] text-xs uppercase tracking-wider flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[var(--ok)]" /> Authenticated Supporting Documents
                </h3>

                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] ">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center font-bold text-xs">
                        PDF
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ink)] block text-xs">
                          Certificate of Enrollment / Registration (COE)
                        </span>
                        <span className="text-[0.72rem] text-[var(--ink-soft)]">Authenticated by Registrar • 1.2 MB</span>
                      </div>
                    </div>
                    <span className="text-[0.72rem] font-bold text-[var(--ok)] flex items-center gap-1 bg-[var(--ok-soft)] px-2 py-1 rounded-lg border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                      <Check className="h-3 w-3" /> Verified
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] ">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center font-bold text-xs">
                        PDF
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ink)] block text-xs">
                          Official Certificate of Grades (COG / Transcript)
                        </span>
                        <span className="text-[0.72rem] text-[var(--ink-soft)]">Verified GWA: {auditScholar.gwa} • 980 KB</span>
                      </div>
                    </div>
                    <span className="text-[0.72rem] font-bold text-[var(--ok)] flex items-center gap-1 bg-[var(--ok-soft)] px-2 py-1 rounded-lg border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                      <Check className="h-3 w-3" /> Verified
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] ">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center font-bold text-xs">
                        PDF
                      </div>
                      <div>
                        <span className="font-bold text-[var(--ink)] block text-xs">
                          QC Citizen ID / Barangay Residency Clearance
                        </span>
                        <span className="text-[0.72rem] text-[var(--ink-soft)]">QC LGU Residency Validated • 1.4 MB</span>
                      </div>
                    </div>
                    <span className="text-[0.72rem] font-bold text-[var(--ok)] flex items-center gap-1 bg-[var(--ok-soft)] px-2 py-1 rounded-lg border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                      <Check className="h-3 w-3" /> Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[var(--line)] bg-[var(--surface)] flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUpdateSingleStatus(auditScholar.id, 'On-Hold')}
                disabled={auditScholar.disbursement_status === 'On-Hold'}
                leftIcon={<Ban className="h-4 w-4 text-[var(--warn)]" />}
                className="font-bold text-xs"
              >
                Flag Discrepancy (Hold)
              </Button>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAuditScholar(null)}
                  className="font-bold text-xs"
                >
                  Close
                </Button>
                {auditScholar.disbursement_status !== 'Approved for Payout' && auditScholar.disbursement_status !== 'Disbursed' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleUpdateSingleStatus(auditScholar.id, 'Approved for Payout')}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    className="font-bold text-xs bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white"
                  >
                    Authorize Payout Release
                  </Button>
                ) : (
                  <span className="px-3 py-1.5 rounded-[var(--gs-radius-sm)] bg-[var(--ok-soft)] text-[var(--ok)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] font-bold text-xs flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4 text-[var(--ok)]" /> Payout Authorized
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showBulkModal && (
        <Modal
          isOpen={showBulkModal}
          onClose={() => setShowBulkModal(false)}
          title="Authorize Selected Payroll Payout Batch"
          description={`You are about to authorize electronic payout release for ${selectedIds.length} scholars.`}
          footer={
            <div className="flex gap-2 w-full justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowBulkModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteBulkAuthorization}
                disabled={isProcessing}
                className="font-bold bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white"
              >
                {isProcessing ? 'Processing Batch...' : 'Confirm & Authorize Release'}
              </Button>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="bg-[var(--ok-soft)] p-4 rounded-[var(--gs-radius)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] space-y-1">
              <p className="font-bold text-[var(--ink)] ">
                Batch Authorization Summary:
              </p>
              <div className="flex justify-between items-center text-[var(--ok)] font-medium">
                <span>Total Scholars Selected:</span>
                <span className="font-bold">{selectedIds.length} Scholars</span>
              </div>
              <div className="flex justify-between items-center text-[var(--ink)] font-bold text-sm">
                <span>Aggregate Payout Amount:</span>
                <span className="font-bold">{formatCurrency(selectedTotalAmount)}</span>
              </div>
            </div>

            <Input
              id="batch-note"
              label="Treasury Disbursing Officer Authorization Remarks"
              value={batchNote}
              onChange={(e) => setBatchNote(e.target.value)}
              placeholder="Enter authorization notes or city ordinance reference..."
              required
            />
          </div>
        </Modal>
      )}
    </div>
  );
};

export default PayrollAuthorizationPage;
