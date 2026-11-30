import React, { useState, useEffect } from 'react';
import { WalletCards, Landmark, Plus, DollarSign, Percent, CheckCircle2, Clock, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { formatCurrency } from '../../utils/cn';
import {
  getFundPools,
  getDrawdownRequests,
  updateDrawdownStatus,
  createFundPool,
  type FundPoolItem,
  type DrawdownRequestItem,
} from '../../api/funds';

import { useAutoRefresh } from '../../hooks/useAutoRefresh';

export const BudgetPage: React.FC = () => {
  const [funds, setFunds] = useState<FundPoolItem[]>([]);
  const [drawdowns, setDrawdowns] = useState<DrawdownRequestItem[]>([]);
  const [selectedDrawdown, setSelectedDrawdown] = useState<DrawdownRequestItem | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [progName, setProgName] = useState('');
  const [funderAgency, setFunderAgency] = useState('Quezon City Local School Board & City Treasury');
  const [amount, setAmount] = useState('10000000');
  const [fy, setFy] = useState('FY 2026-2027');

  const [isProcessing, setIsProcessing] = useState(false);

  const loadData = async () => {
    try {
      const [poolsRes, drawdownsRes] = await Promise.all([getFundPools(), getDrawdownRequests()]);
      if (poolsRes.data?.data) {
        setFunds(poolsRes.data.data);
      }
      if (drawdownsRes.data?.data) {
        setDrawdowns(drawdownsRes.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useAutoRefresh(loadData, {
    tableNames: ['treasury_fund_pools', 'treasury_drawdown_requests'],
    intervalMs: 5000,
  });

  const totalAllocated = funds.reduce((acc, curr) => acc + (Number(curr.total_budget) || 0), 0);
  const totalDisbursed = funds.reduce((acc, curr) => acc + (Number(curr.disbursed_amount) || 0), 0);
  const totalCommitted = funds.reduce((acc, curr) => acc + (Number(curr.committed_amount) || 0), 0);
  const totalRemaining = funds.reduce((acc, curr) => acc + (Number(curr.remaining_balance) || 0), 0);
  const utilizationRate = totalAllocated > 0 ? (totalDisbursed / totalAllocated) * 100 : 0;

  const handleCreatePool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progName || !amount) {
      toast.error('Please enter a valid program name and allocation amount.');
      return;
    }

    try {
      const res = await createFundPool({
        name: progName,
        funder_agency: funderAgency,
        total_budget: parseFloat(amount),
        fiscal_year: fy,
        revenue_source: 'QC Local Appropriations Ordinance',
        status: 'Active',
      });

      if (res.data?.data) {
        setFunds((prev) => [res.data.data, ...prev]);
        setShowModal(false);
        setProgName('');
        toast.success(`Fund Allocation Pool "${progName}" created successfully!`);
      }
    } catch (err) {
      toast.error('Failed to create fund allocation pool');
    }
  };

  const handleAuthorizeDrawdown = async (reqId: string) => {
    setIsProcessing(true);
    try {
      const res = await updateDrawdownStatus(reqId, 'Transferred & Credited', 'Authorized by City Treasury Disbursing Officer');
      toast.success(res.data?.message || 'Grant funds successfully released and credited to active scholarship vault!');
      await loadData();
    } catch (err) {
      toast.error('Failed to authorize drawdown request');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePreAudit = async (reqId: string) => {
    setIsProcessing(true);
    try {
      await updateDrawdownStatus(reqId, 'Pending Treasury Warrant', 'Pre-Audited by City Accountant');
      toast.success('Drawdown pre-audited. Ready for Treasury Warrant issuance.');
      await loadData();
    } catch (err) {
      toast.error('Failed to pre-audit request');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleIssueWarrant = async (reqId: string) => {
    setIsProcessing(true);
    try {
      await updateDrawdownStatus(reqId, 'Ready for Disbursement', 'Treasury Warrant Issued');
      toast.success('Treasury Warrant Issued! Ready for final credit authorization.');
      await loadData();
    } catch (err) {
      toast.error('Failed to issue warrant');
    } finally {
      setIsProcessing(false);
    }
  };

  const pendingRequests = drawdowns.filter((d) => d.status !== 'Transferred & Credited');

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="pb-5 mb-1 border-b border-[var(--line)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4">
          <div className="flex items-center gap-3">
            <div className="hidden">
              <WalletCards className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
                  Treasury & Budget Management
                </h1>
                <Badge variant="primary" size="sm">
                  FY 2026-2027
                </Badge>
              </div>
              <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
                Review and approve Admin Grant Funding requests, authorize disbursement tranches, and track fund allocations.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowModal(true)}
              leftIcon={<Plus className="h-4 w-4" />}
              className="font-bold shrink-0 text-xs bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white"
            >
              Create Allocation Pool
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] shadow-[var(--shadow-sm)]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Total Budget Allocated</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">
                {formatCurrency(totalAllocated)}
              </p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1 font-medium">Across {funds.length} Active Fund Pools</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <Landmark className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] shadow-[var(--shadow-sm)]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Total Disbursed</p>
              <p className="font-heading font-bold text-2xl text-[var(--ok)] mt-0.5">
                {formatCurrency(totalDisbursed)}
              </p>
              <p className="text-[11px] text-[var(--ink-soft)] mt-1 font-medium">Paid to Scholars & Partner Schools</p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
              <DollarSign className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] shadow-[var(--shadow-sm)]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Committed & In-Review</p>
              <p className="font-heading font-bold text-2xl text-[var(--warn)] mt-0.5">
                {formatCurrency(totalCommitted)}
              </p>
              <p className="text-[11px] text-[var(--warn)] mt-1 font-medium">
                {pendingRequests.length} Pending Grant Pull Requests
              </p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] ">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect className="bg-[var(--surface)] border-[var(--line)] shadow-[var(--shadow-sm)]">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--ink-soft)] ">Remaining Capital</p>
              <p className="font-heading font-bold text-2xl text-[var(--ink)] mt-0.5">
                {formatCurrency(totalRemaining)}
              </p>
              <p className="text-[11px] text-[var(--brand)] mt-1 font-medium">
                {utilizationRate.toFixed(1)}% Utilization Pace
              </p>
            </div>
            <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <Percent className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-[var(--surface)] rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] overflow-hidden">
        <div className="p-5 border-b border-[var(--line-soft)] flex items-center justify-between bg-gradient-to-r from-blue-50/50 via-white to-transparent ">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <Send className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-[var(--ink)] text-sm">
                Incoming Admin Grant & Funding Drawdown Requests
              </h2>
              <p className="text-[11px] text-[var(--ink-soft)] ">
                Grant funding requests submitted by Scholarship Board Administrators for Treasury release authorization
              </p>
            </div>
          </div>
          <Badge variant={pendingRequests.length > 0 ? 'warning' : 'success'} size="sm">
            {pendingRequests.length} Pending Authorization
          </Badge>
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[var(--surface-2)] border-b border-[var(--line-soft)] text-[var(--ink-soft)] text-[0.72rem] uppercase tracking-wider font-semibold">
                <th className="p-4 text-left">Request ID / Voucher</th>
                <th className="p-4 text-left">Fund Source & Tranche</th>
                <th className="p-4 text-right">Requested Amount</th>
                <th className="p-4 text-left">Target Beneficiaries</th>
                <th className="p-4 text-left">Submitted Date</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right">Treasury Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line-soft)] ">
              {drawdowns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[var(--ink-soft)] ">
                    No active grant or drawdown requests found.
                  </td>
                </tr>
              ) : (
                drawdowns.map((d) => (
                  <tr key={d.id} className="hover:bg-[var(--surface-2)] transition-colors">
                    <td className="p-4">
                      <div>
                        <span className="font-mono font-bold text-[var(--ink)] block">{d.id}</span>
                        <span className="font-mono text-[0.72rem] text-[var(--ink-soft)]">{d.voucher_number}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <span className="font-semibold text-[var(--ink)] block">{d.fund_name}</span>
                        <span className="text-[0.72rem] text-[var(--ink-soft)]">{d.tranche_name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-right font-bold text-[var(--ink)] ">
                      {formatCurrency(d.requested_amount)}
                    </td>
                    <td className="p-4">
                      <span className="text-[11px] text-[var(--ink-soft)] max-w-[200px] truncate block">
                        {Array.isArray(d.target_programs) ? d.target_programs.join(', ') : 'All Programs'}
                      </span>
                    </td>
                    <td className="p-4 text-[var(--ink-soft)] font-medium">
                      {d.requested_date ? String(d.requested_date).split('T')[0] : 'N/A'}
                    </td>
                    <td className="p-4 text-center">
                      <Badge
                        variant={
                          d.status === 'Transferred & Credited'
                            ? 'success'
                            : d.status === 'Pending Accountant Pre-Audit'
                            ? 'warning'
                            : 'primary'
                        }
                        size="sm"
                      >
                        {d.status}
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {d.status === 'Pending Accountant Pre-Audit' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handlePreAudit(d.id)}
                          disabled={isProcessing}
                          className="font-bold text-[0.72rem] bg-[var(--warn)] hover:bg-[color-mix(in_srgb,var(--warn)_85%,black)] text-white"
                        >
                          Accountant Pre-Audit
                        </Button>
                      )}
                      
                      {d.status === 'Pending Treasury Warrant' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleIssueWarrant(d.id)}
                          disabled={isProcessing}
                          className="font-bold text-[0.72rem] bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white"
                        >
                          Issue Warrant
                        </Button>
                      )}

                      {d.status === 'Ready for Disbursement' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleAuthorizeDrawdown(d.id)}
                          disabled={isProcessing}
                          leftIcon={<CheckCircle2 className="h-3 w-3" />}
                          className="font-bold text-[0.72rem] bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white"
                        >
                          Authorize & Credit
                        </Button>
                      )}

                      {(d.status === 'Ready for Disbursement' || d.status === 'Transferred & Credited') && (
                         <Button
                         variant="outline"
                         size="sm"
                         onClick={() => setSelectedDrawdown(d)}
                         className="font-bold text-[0.72rem]"
                       >
                         View Voucher
                       </Button>
                      )}

                      {d.status === 'Transferred & Credited' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ok)] ml-2">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Credited
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-[var(--surface)] rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)] overflow-hidden">
        <div className="p-5 border-b border-[var(--line-soft)] flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-[var(--ink)] text-sm">
              Approved Capital Allocation Pools & Tranches
            </h2>
            <p className="text-[11px] text-[var(--ink-soft)] mt-0.5">
              Breakdown of city, national, and donor scholarship funds currently under Treasury custody
            </p>
          </div>
          <Badge variant="primary">Active Ordinances</Badge>
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[var(--surface-2)] border-b border-[var(--line-soft)] text-[var(--ink-soft)] text-[0.72rem] uppercase tracking-wider font-semibold">
                <th className="p-4 text-left">Fund ID</th>
                <th className="p-4 text-left">Program / Allocation Pool</th>
                <th className="p-4 text-left">Funder Agency</th>
                <th className="p-4 text-right">Total Allocated</th>
                <th className="p-4 text-right">Total Disbursed</th>
                <th className="p-4 text-right">Remaining Capital</th>
                <th className="p-4 text-center">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line-soft)] ">
              {funds.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[var(--ink-soft)] ">
                    No fund allocation pools created yet. Click "+ Create Allocation Pool" above to allocate funds.
                  </td>
                </tr>
              ) : (
                funds.map((b) => {
                  const util = b.total_budget > 0 ? (b.disbursed_amount / b.total_budget) * 100 : 0;
                  return (
                    <tr key={b.id} className="hover:bg-[var(--surface-2)] transition-colors">
                      <td className="p-4 font-mono font-bold text-[var(--ink-soft)] ">{b.id}</td>
                      <td className="p-4 font-semibold text-[var(--ink)] ">
                        <div>
                          <span>{b.name}</span>
                          <span className="text-[0.72rem] text-[var(--ink-soft)] block font-normal">{b.revenue_source}</span>
                        </div>
                      </td>
                      <td className="p-4 text-[var(--ink-soft)] font-medium">{b.funder_agency}</td>
                      <td className="p-4 text-right font-bold text-[var(--ink)] ">
                        {formatCurrency(b.total_budget)}
                      </td>
                      <td className="p-4 text-right font-bold text-[var(--ok)] ">
                        {formatCurrency(b.disbursed_amount)}
                      </td>
                      <td className="p-4 text-right font-bold text-[var(--ink)] ">
                        {formatCurrency(b.remaining_balance)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-20 bg-[var(--surface-3)] h-2 rounded-full overflow-hidden border border-[var(--line)] ">
                            <div className="bg-[var(--brand)] h-full rounded-full" style={{ width: `${Math.min(100, util)}%` }} />
                          </div>
                          <span className="font-bold text-[var(--ink)] ">{util.toFixed(0)}%</span>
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

      {showModal && (
        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title="Create Budget Allocation Pool"
          description="Allocate City capital funds to specific scholarship programs under Ordinance authority."
          footer={
            <div className="flex gap-2 w-full justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleCreatePool} className="font-bold bg-[var(--brand)] text-white">
                Allocate Funds
              </Button>
            </div>
          }
        >
          <form onSubmit={handleCreatePool} className="space-y-4 text-xs">
            <Input
              id="bdg-name"
              label="Scholarship / Aid Program Name"
              value={progName}
              onChange={(e) => setProgName(e.target.value)}
              placeholder="e.g. Quezon City Tertiary Continuing Education Aid Pool"
              required
            />
            <Input
              id="bdg-agency"
              label="Funder / Sponsoring Agency"
              value={funderAgency}
              onChange={(e) => setFunderAgency(e.target.value)}
              placeholder="e.g. Quezon City Local School Board & City Treasury"
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                id="bdg-amount"
                label="Allocated Capital (PHP)"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              <Input
                id="bdg-fy"
                label="Fiscal Year"
                value={fy}
                onChange={(e) => setFy(e.target.value)}
                required
              />
            </div>
          </form>
        </Modal>
      )}

      {selectedDrawdown && (
        <Modal
          isOpen={!!selectedDrawdown}
          onClose={() => setSelectedDrawdown(null)}
          title="Official Treasury Warrant Voucher"
          maxWidth="2xl"
        >
          <div className="space-y-6 text-xs">
            <div id="printable-voucher" className="bg-[var(--surface)] p-8 border border-[var(--line)] rounded-[var(--gs-radius-sm)] shadow-sm space-y-6 print:shadow-none print:border-none print:p-0">
              
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <h1 className="font-serif font-bold text-xl text-[var(--ink)] uppercase tracking-widest">Republic of the Philippines</h1>
                <h2 className="font-serif font-bold text-lg text-[var(--ink)]">Quezon City Local Government</h2>
                <h3 className="font-sans font-bold text-base text-[var(--ink-soft)] mt-2 uppercase">Official Treasury Warrant / Disbursement Voucher</h3>
              </div>

              <div className="flex justify-between items-start font-mono text-sm text-[var(--ink)]">
                <div>
                  <p><strong>VOUCHER NO:</strong> {selectedDrawdown.voucher_number}</p>
                  <p><strong>DATE:</strong> {new Date().toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p><strong>FUND ID:</strong> {selectedDrawdown.fund_id}</p>
                  <p><strong>STATUS:</strong> <span className="uppercase">{selectedDrawdown.status}</span></p>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-400 text-sm">
                <tbody>
                  <tr>
                    <td className="border border-slate-400 p-2 bg-[var(--surface-3)] font-bold w-1/3">Payee / Requesting Office</td>
                    <td className="border border-slate-400 p-2 font-semibold">Scholarship Board Executive Secretariat</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 p-2 bg-[var(--surface-3)] font-bold">Funding Source / Agency</td>
                    <td className="border border-slate-400 p-2">{selectedDrawdown.fund_name} - {selectedDrawdown.funder_agency}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 p-2 bg-[var(--surface-3)] font-bold">Purpose / Justification</td>
                    <td className="border border-slate-400 p-2 whitespace-pre-wrap">{selectedDrawdown.justification}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 p-2 bg-[var(--surface-3)] font-bold">Tranche details</td>
                    <td className="border border-slate-400 p-2">{selectedDrawdown.tranche_name}</td>
                  </tr>
                </tbody>
              </table>

              <div className="border border-slate-400 p-4 flex justify-between items-center bg-[var(--surface-2)]">
                <span className="font-bold text-lg text-[var(--ink)] uppercase">Total Amount Approved</span>
                <span className="font-bold text-2xl text-[var(--ink)] border-b-2 border-slate-900">
                  ₱{selectedDrawdown.requested_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-12">
                <div className="text-center">
                  <div className="border-b border-slate-400 mb-2 h-8"></div>
                  <span className="font-bold text-[var(--ink)] uppercase text-[0.72rem]">Pre-Audited By (City Accountant)</span>
                </div>
                <div className="text-center">
                  <div className="border-b border-slate-400 mb-2 h-8"></div>
                  <span className="font-bold text-[var(--ink)] uppercase text-[0.72rem]">Approved for Payment (City Treasurer)</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-[var(--line)] print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  toast.success('Document sent to printer spooler');
                  window.print();
                }}
                className="font-bold bg-[var(--surface-3)] "
              >
                Print Document
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedDrawdown(null)} className="font-bold">
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default BudgetPage;
