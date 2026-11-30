import React, { useState, useEffect } from 'react';
import {
  Plus,
  DollarSign,
  Landmark,
  Building,
  CheckCircle2,
  Clock,
  Send,
  Download,
  Eye,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import {
  getFundPools,
  getDrawdownRequests,
  submitDrawdownRequest,
  createFundPool,
  type FundPoolItem,
  type DrawdownRequestItem,
} from '../../api/funds';

import { useAutoRefresh } from '../../hooks/useAutoRefresh';

export const FundPoolsManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'pools' | 'drawdowns'>('pools');
  const [funds, setFunds] = useState<FundPoolItem[]>([]);
  const [drawdowns, setDrawdowns] = useState<DrawdownRequestItem[]>([]);

  const [showDrawdownModal, setShowDrawdownModal] = useState(false);
  const [showCreatePoolModal, setShowCreatePoolModal] = useState(false);
  const [selectedDrawdown, setSelectedDrawdown] = useState<DrawdownRequestItem | null>(null);

  const [selectedFundId, setSelectedFundId] = useState('');
  const [drawdownAmount, setDrawdownAmount] = useState('5000000');
  const [trancheName, setTrancheName] = useState('Tranche 2: 1st Semester AY 2026-2027 Expansion');
  const [targetProgram, setTargetProgram] = useState('Economic Scholarship (Need-Based Financial Assistance)');
  const [justification, setJustification] = useState(
    'Disbursement tranche request for qualified tertiary and SHS scholars enrolled in partner institutions.'
  );

  const [newPoolName, setNewPoolName] = useState('');
  const [newFunderAgency, setNewFunderAgency] = useState('');
  const [newRevenueSource, setNewRevenueSource] = useState('');
  const [newBudget, setNewBudget] = useState('10000000');

  const loadData = async () => {
    try {
      const [poolsRes, drawdownsRes] = await Promise.all([getFundPools(), getDrawdownRequests()]);
      if (poolsRes.data?.data) {
        setFunds(poolsRes.data.data);
        if (poolsRes.data.data.length > 0 && !selectedFundId) {
          setSelectedFundId(poolsRes.data.data[0].id);
        }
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

  const totalAllocatedBudget = funds.reduce((sum, f) => sum + (Number(f.total_budget) || 0), 0);
  const totalDisbursedAmount = funds.reduce((sum, f) => sum + (Number(f.disbursed_amount) || 0), 0);
  const totalCommittedAmount = funds.reduce((sum, f) => sum + (Number(f.committed_amount) || 0), 0);
  const totalRemainingBalance = funds.reduce((sum, f) => sum + (Number(f.remaining_balance) || 0), 0);

  const handleCreateDrawdown = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFundId || !drawdownAmount) {
      toast.error('Please specify fund source and requested amount');
      return;
    }

    try {
      const res = await submitDrawdownRequest({
        fund_id: selectedFundId,
        requested_amount: parseFloat(drawdownAmount),
        tranche_name: trancheName,
        target_programs: [targetProgram],
        justification,
        requested_by: 'Quezon City Scholarship Board Executive Secretariat',
      });

      toast.success(res.data.message || 'Funder Drawdown Request submitted to City Treasury!');
      setShowDrawdownModal(false);
      loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit drawdown request');
    }
  };

  const handleCreateFundPool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPoolName || !newBudget) {
      toast.error('Please enter pool name and budget amount');
      return;
    }

    try {
      await createFundPool({
        name: newPoolName,
        funder_agency: newFunderAgency || 'Quezon City Local Government Unit',
        revenue_source: newRevenueSource || 'City Special Education Allocation',
        total_budget: parseFloat(newBudget),
        fiscal_year: 'FY 2026-2027',
      });

      toast.success(`Created fund source pool: "${newPoolName}"!`);
      setShowCreatePoolModal(false);
      setNewPoolName('');
      setNewFunderAgency('');
      setNewRevenueSource('');
      setNewBudget('10000000');
      loadData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to create fund pool');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
              Scholarship Funds & Revenue Treasury
            </h1>
            <Badge variant="primary" size="sm">
              LGU Treasury Desk
            </Badge>
          </div>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Monitor revenue streams, Special Education Funds (SEF), and submit formal{' '}
            <strong className="text-[var(--brand-dark)] ">Funder Drawdown Pull Requests</strong> for grant
            disbursements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCreatePoolModal(true)}
            leftIcon={<Plus className="h-4 w-4 text-[var(--brand)]" />}
            className="font-bold whitespace-nowrap"
          >
            Add Revenue Pool
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowDrawdownModal(true)}
            leftIcon={<Send className="h-4 w-4" />}
            className="font-bold bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/20 whitespace-nowrap"
          >
            Create Funder Pull Request
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--brand-soft)] ">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--brand-dark)] ">
                Total Budget Allocation
              </span>
              <h3 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                ₱{(totalAllocatedBudget / 1000000).toFixed(1)}M
              </h3>
              <span className="text-[0.72rem] text-[var(--ink-soft)] block mt-0.5">Across {funds.length} Active Fund Pools</span>
            </div>
            <Landmark className="h-8 w-8 text-[var(--brand)] opacity-80" />
          </CardContent>
        </Card>

        <Card className="border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--ok-soft)] ">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--ok)] ">
                Released Disbursements
              </span>
              <h3 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                ₱{(totalDisbursedAmount / 1000000).toFixed(1)}M
              </h3>
              <span className="text-[0.72rem] text-[var(--ok)] font-bold block mt-0.5">
                {Math.round((totalDisbursedAmount / totalAllocatedBudget) * 100 || 0)}% Disbursed to Scholars
              </span>
            </div>
            <CheckCircle2 className="h-8 w-8 text-[var(--ok)] opacity-80" />
          </CardContent>
        </Card>

        <Card className="border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--warn-soft)] ">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--warn)] ">
                Committed in Drawdowns
              </span>
              <h3 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                ₱{(totalCommittedAmount / 1000000).toFixed(1)}M
              </h3>
              <span className="text-[0.72rem] text-[var(--warn)] font-semibold block mt-0.5">
                {drawdowns.filter((d) => d.status.includes('Review') || d.status.includes('Submitted')).length} Pending Pull Requests
              </span>
            </div>
            <Clock className="h-8 w-8 text-[var(--warn)] opacity-80" />
          </CardContent>
        </Card>

        <Card className="border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--brand-soft)] ">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--brand-dark)] ">
                Available Liquid Balance
              </span>
              <h3 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                ₱{(totalRemainingBalance / 1000000).toFixed(1)}M
              </h3>
              <span className="text-[0.72rem] text-[var(--brand-dark)] font-semibold block mt-0.5">
                Ready for Next Drawdown
              </span>
            </div>
            <DollarSign className="h-8 w-8 text-[var(--brand)] opacity-80" />
          </CardContent>
        </Card>
      </div>

      <div className="bg-[var(--surface-3)] p-1 rounded-[var(--gs-radius)] flex gap-1 border border-[var(--line)] max-w-md">
        <button
          onClick={() => setActiveTab('pools')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3.5 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all cursor-pointer ${
 activeTab === 'pools'
              ? 'bg-[var(--surface)]  text-[var(--brand-dark)]  shadow-xs border border-[var(--line)] '
              : 'text-[var(--ink-soft)]  hover:text-[var(--ink)] hover:bg-[var(--surface-2)]'
          }`}
        >
          <Landmark className="h-4 w-4 text-[var(--brand)]" />
          <span>Fund Revenue Pools ({funds.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('drawdowns')}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3.5 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all cursor-pointer ${
 activeTab === 'drawdowns'
              ? 'bg-[var(--surface)]  text-[var(--brand-dark)]  shadow-xs border border-[var(--line)] '
              : 'text-[var(--ink-soft)]  hover:text-[var(--ink)] hover:bg-[var(--surface-2)]'
          }`}
        >
          <Send className="h-4 w-4 text-[var(--brand)]" />
          <span>Funder Pull Requests ({drawdowns.length})</span>
        </button>
      </div>

      {activeTab === 'pools' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {funds.map((f) => {
            const pct = Math.round(((f.disbursed_amount + f.committed_amount) / f.total_budget) * 100);

            return (
              <Card
                key={f.id}
                hoverEffect
                className="border border-[var(--line)] bg-[var(--surface)] flex flex-col justify-between"
              >
                <div>
                  <CardHeader className="pb-3 border-b border-[var(--line-soft)] ">
                    <div className="flex justify-between items-center">
                      <Badge variant="primary" size="sm" className="font-mono text-[0.72rem]">
                        {f.id}
                      </Badge>
                      <Badge variant={f.status === 'Active' ? 'success' : 'warning'} size="sm">
                        {f.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-base font-bold text-[var(--ink)] mt-1.5 leading-snug">
                      {f.name}
                    </CardTitle>
                    <CardDescription className="text-[11px] text-[var(--ink-soft)] flex items-center gap-1 mt-0.5">
                      <Building className="h-3 w-3 text-[var(--ink-soft)]" /> {f.funder_agency}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="pt-4 space-y-3.5 text-xs">
                    <div className="p-2.5 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                      <span className="text-[0.72rem] uppercase font-bold text-[var(--ink-soft)] block">Revenue Source</span>
                      <span className="font-semibold text-[var(--ink)] text-xs">
                        {f.revenue_source}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                        <span className="text-[var(--brand-dark)] block text-[0.72rem] font-bold uppercase">
                          Total Budget
                        </span>
                        <span className="font-heading font-bold text-[var(--heading)] text-sm">
                          ₱{f.total_budget.toLocaleString()}
                        </span>
                      </div>

                      <div className="p-2.5 bg-[var(--ok-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                        <span className="text-[var(--ok)] block text-[0.72rem] font-bold uppercase">
                          Remaining Balance
                        </span>
                        <span className="font-heading font-bold text-[var(--ink)] text-sm">
                          ₱{f.remaining_balance.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className="text-[var(--ink-soft)]">Utilization Rate</span>
                        <span className="text-[var(--brand-dark)] ">{pct}% Committed</span>
                      </div>
                      <div className="w-full bg-[var(--surface-3)] h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[linear-gradient(120deg,var(--brand),var(--brand-dark))] h-2 rounded-full transition-all"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[0.72rem] text-[var(--ink-soft)] pt-0.5">
                        <span>Disbursed: ₱{(f.disbursed_amount / 1000000).toFixed(1)}M</span>
                        <span>Committed: ₱{(f.committed_amount / 1000000).toFixed(1)}M</span>
                      </div>
                    </div>
                  </CardContent>
                </div>

                <div className="p-4 pt-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedFundId(f.id);
                      setShowDrawdownModal(true);
                    }}
                    leftIcon={<Send className="h-3.5 w-3.5 text-[var(--brand)]" />}
                    className="w-full font-bold text-xs"
                  >
                    Request Drawdown Tranche
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {activeTab === 'drawdowns' && (
        <Card className="border border-[var(--line)] bg-[var(--surface)] ">
          <CardHeader className="pb-3 border-b border-[var(--line-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base text-[var(--ink)] ">
                Funder Drawdown Pull Requests & Treasury Tranches
              </CardTitle>
              <CardDescription className="text-xs">
                Official funding drawdowns submitted to the City Treasury, Special Education Board, and national co-funders.
              </CardDescription>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowDrawdownModal(true)}
              leftIcon={<Plus className="h-4 w-4" />}
              className="font-bold bg-[var(--brand)] text-white shadow-xs"
            >
              New Pull Request
            </Button>
          </CardHeader>

          <CardContent className="pt-0 p-0 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] uppercase font-bold text-[0.72rem] border-b border-[var(--line)] ">
                <tr>
                  <th className="p-3.5">Request Ref & Tranche</th>
                  <th className="p-3.5">Fund Source & Sponsoring Agency</th>
                  <th className="p-3.5">Requested Amount</th>
                  <th className="p-3.5">Target Scholarship Programs</th>
                  <th className="p-3.5">Submission Date</th>
                  <th className="p-3.5">Treasury Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)] ">
                {drawdowns.map((req) => (
                  <tr key={req.id} className="hover:bg-[var(--surface-2)] transition-colors">
                    <td className="p-3.5">
                      <div className="font-bold text-[var(--ink)] ">{req.tranche_name}</div>
                      <code className="text-[0.72rem] text-[var(--brand-dark)] font-mono font-semibold block mt-0.5">
                        {req.id} • VCH: {req.voucher_number}
                      </code>
                    </td>

                    <td className="p-3.5">
                      <div className="font-semibold text-[var(--ink)] ">{req.fund_name}</div>
                      <span className="text-[11px] text-[var(--ink-soft)] block">{req.funder_agency}</span>
                    </td>

                    <td className="p-3.5">
                      <span className="font-heading font-bold text-sm text-[var(--brand-dark)] block">
                        ₱{req.requested_amount.toLocaleString()}
                      </span>
                    </td>

                    <td className="p-3.5 text-[var(--ink-soft)] ">
                      <span className="bg-[var(--surface-3)] px-2 py-1 rounded text-[11px] font-medium block w-fit">
                        {req.target_programs[0]}
                      </span>
                    </td>

                    <td className="p-3.5 text-[var(--ink-soft)] font-medium">
                      {req.requested_date}
                    </td>

                    <td className="p-3.5">
                      <Badge
                        variant={
                          req.status === 'Transferred & Credited'
                            ? 'success'
                            : req.status === 'Pending Accountant Pre-Audit'
                            ? 'warning'
                            : 'primary'
                        }
                        size="sm"
                        className="font-bold"
                      >
                        {req.status}
                      </Badge>
                    </td>

                    <td className="p-3.5 text-right space-x-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedDrawdown(req)}
                        leftIcon={<Eye className="h-3.5 w-3.5 text-[var(--ink-soft)]" />}
                        className="font-bold text-xs"
                      >
                        Voucher
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {showDrawdownModal && (
        <Modal
          isOpen={showDrawdownModal}
          onClose={() => setShowDrawdownModal(false)}
          title="Create Funder Drawdown Pull Request"
          maxWidth="2xl"
        >
          <form onSubmit={handleCreateDrawdown} className="space-y-4 text-xs">
            <div className="p-3 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius-sm)] text-[var(--heading)] ">
              <span className="font-bold block mb-0.5">Official City Treasury Allocation Request</span>
              <p className="text-[11px] leading-relaxed">
                Submitting this formal pull request authorizes the city treasury or sponsoring agency to release the
                specified funding tranche to the EduScholar grant disbursement ledger.
              </p>
            </div>

            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">
                Select Revenue Fund Source:
              </label>
              <select
                value={selectedFundId}
                onChange={(e) => setSelectedFundId(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-semibold"
              >
                {funds.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (Available: ₱{f.remaining_balance.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[var(--ink)] block mb-1">
                  Requested Tranche Amount (₱):
                </label>
                <input
                  type="number"
                  step="500000"
                  value={drawdownAmount}
                  onChange={(e) => setDrawdownAmount(e.target.value)}
                  className="w-full h-10 px-3 text-xs font-mono font-bold bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
                />
              </div>

              <div>
                <label className="font-bold text-[var(--ink)] block mb-1">
                  Tranche / Semester Name:
                </label>
                <input
                  type="text"
                  value={trancheName}
                  onChange={(e) => setTrancheName(e.target.value)}
                  placeholder="e.g. Tranche 2: 1st Sem AY 2026-2027..."
                  className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">
                Target Scholarship Program:
              </label>
              <input
                type="text"
                value={targetProgram}
                onChange={(e) => setTargetProgram(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium"
              />
            </div>

            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">
                Official Treasury Justification:
              </label>
              <textarea
                rows={3}
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                className="w-full p-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line-soft)] ">
              <Button variant="outline" size="sm" type="button" onClick={() => setShowDrawdownModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                leftIcon={<Send className="h-4 w-4" />}
                className="font-bold bg-[var(--brand)] text-white"
              >
                Submit Drawdown to Treasury
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {showCreatePoolModal && (
        <Modal
          isOpen={showCreatePoolModal}
          onClose={() => setShowCreatePoolModal(false)}
          title="Add New Sponsoring Revenue Fund Pool"
          maxWidth="lg"
        >
          <form onSubmit={handleCreateFundPool} className="space-y-3.5 text-xs">
            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">Fund Pool Title:</label>
              <input
                type="text"
                placeholder="e.g. QC Mayor's Special Innovation Grant Pool..."
                value={newPoolName}
                onChange={(e) => setNewPoolName(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-semibold"
              />
            </div>

            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">Sponsoring Agency / Funder:</label>
              <input
                type="text"
                placeholder="e.g. Quezon City Local School Board..."
                value={newFunderAgency}
                onChange={(e) => setNewFunderAgency(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium"
              />
            </div>

            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">Revenue Source:</label>
              <input
                type="text"
                placeholder="e.g. Real Property Tax / Local Ordinance Allocation..."
                value={newRevenueSource}
                onChange={(e) => setNewRevenueSource(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium"
              />
            </div>

            <div>
              <label className="font-bold text-[var(--ink)] block mb-1">Total Annual Budget (₱):</label>
              <input
                type="number"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                className="w-full h-10 px-3 text-xs font-mono font-bold bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line-soft)] ">
              <Button variant="outline" size="sm" type="button" onClick={() => setShowCreatePoolModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" className="font-bold bg-[var(--brand)] text-white">
                Save Fund Pool
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {selectedDrawdown && (
        <Modal
          isOpen={!!selectedDrawdown}
          onClose={() => setSelectedDrawdown(null)}
          title="Official Treasury Drawdown Voucher"
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] space-y-2">
              <div className="flex justify-between items-center border-b border-[var(--line)] pb-2">
                <div>
                  <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Voucher Reference</span>
                  <code className="text-xs font-mono font-bold text-[var(--brand-dark)] ">
                    {selectedDrawdown.voucher_number}
                  </code>
                </div>
                <Badge variant={selectedDrawdown.status === 'Transferred & Credited' ? 'success' : 'warning'} size="sm">
                  {selectedDrawdown.status}
                </Badge>
              </div>

              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Drawdown Tranche</span>
                <span className="font-bold text-[var(--ink)] text-sm">{selectedDrawdown.tranche_name}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--line)] ">
                <div>
                  <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Funder Source</span>
                  <span className="font-semibold text-[var(--ink)] ">{selectedDrawdown.fund_name}</span>
                </div>
                <div>
                  <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Funder Agency</span>
                  <span className="font-semibold text-[var(--ink)] ">{selectedDrawdown.funder_agency}</span>
                </div>
              </div>

              <div className="p-3 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                <span className="text-[0.72rem] uppercase font-bold text-[var(--brand-dark)] block">
                  Tranche Release Amount
                </span>
                <span className="font-heading font-bold text-[var(--heading)] text-lg">
                  ₱{selectedDrawdown.requested_amount.toLocaleString()}
                </span>
              </div>

              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase font-bold block">Justification</span>
                <p className="text-[var(--ink-soft)] leading-relaxed font-medium">{selectedDrawdown.justification}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.success(`Exported Drawdown Voucher ${selectedDrawdown.voucher_number} (PDF)`)}
                leftIcon={<Download className="h-3.5 w-3.5 text-[var(--brand)]" />}
                className="font-bold text-xs"
              >
                Download Voucher PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedDrawdown(null)} className="font-bold text-xs">
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default FundPoolsManagementPage;
