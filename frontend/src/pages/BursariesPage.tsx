import React, { useState, useEffect, useRef } from 'react';
import { Search, ArrowRight, WalletCards, Coins } from 'lucide-react';
import { getBursaries } from '../api/scholarships';
import { getOpportunities } from '../api/opportunities';
import type { Bursary } from '../types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { formatCurrency, formatDate } from '../utils/cn';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { createApplication, getMyApplications } from '../api/applications';

type AppRow = { status?: string; program_id?: string };
type BursaryItem = Bursary & { source?: 'catalog' | 'provider' | 'sample'; requirement_notes?: string };

const QC_BURSARIES: BursaryItem[] = [
  {
    id: 'bur-01',
    title: 'Quezon City Special Higher Education Emergency Aid (SHEA)',
    type: 'Emergency Assistance',
    amount: 20000,
    deadline: '2026-11-30',
    eligibility: 'Quezon City resident student, documented urgent financial or medical crisis',
    funds_available: 120,
    description: 'City emergency support for continuous collegiate enrollment during unforeseen family emergencies or financial hardship.',
    status: 'Open',
    source: 'sample',
  },
  {
    id: 'bur-02',
    title: 'Tertiary Student Connectivity & Academic Device Subsidy',
    type: 'Equity & Access',
    amount: 15000,
    deadline: '2026-10-15',
    eligibility: 'Enrolled college student, household income below priority threshold',
    funds_available: 250,
    description: 'Direct allowance for educational technology, laptops, textbooks, and digital connectivity supplies.',
    status: 'Open',
    source: 'sample',
  },
  {
    id: 'bur-03',
    title: 'Quezon City Youth Calamity & Displacement Relief',
    amount: 10000,
    type: 'Emergency Assistance',
    deadline: '2026-12-31',
    eligibility: 'Bona fide resident affected by local calamity, flood, or fire emergency',
    funds_available: 85,
    description: 'Rapid 48-hour approval relief stipend provided through the QC Crisis Relief Desk.',
    status: 'Open',
    source: 'sample',
  },
];

export const BursariesPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<BursaryItem[]>(QC_BURSARIES);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selected, setSelected] = useState<BursaryItem | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const applyRef = useRef(searchParams.get('apply'));
  const [needStatement, setNeedStatement] = useState('');
  const [householdIncome, setHouseholdIncome] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'federal' | 'hardship' | 'emergency'>('federal');

  const types = ['All', 'Emergency Assistance', 'Equity & Access', 'Regional Support'];

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [bursariesRes, oppRes] = await Promise.all([
          getBursaries(),
          getOpportunities({ category: 'Bursary' }),
        ]);
        const bData: any[] = bursariesRes.data || [];
        const oppData: any[] = oppRes.data || [];

        const combined: BursaryItem[] = [
          ...oppData.map((o) => ({
            id: o.id ?? `bur-opp-${Math.random()}`,
            title: o.title ?? 'Bursary Opportunity',
            type: o.funding_type ?? 'Provider Bursary',
            amount: o.amount ?? 0,
            deadline: o.deadline,
            eligibility: o.eligibility_badge ?? 'See description',
            description: o.description,
            status: o.status === 'closed' ? 'Closed' : o.status === 'closing_soon' ? 'Closing Soon' : 'Open',
            source: 'provider' as const,
          })),
          ...bData.map((b) => ({
            id: String(b.id ?? `bur-${Math.random()}`),
            source: 'catalog' as const,
            requirement_notes: b.requirement_notes,
            title: b.title,
            type: b.type ?? 'General Bursary',
            amount: b.amount ?? 0,
            deadline: b.deadline,
            eligibility: b.eligibility,
            funds_available: b.funds_available,
            description: b.description,
            status: b.status === 'Ongoing' ? 'Open' : (b.status ?? 'Open'),
          })),
        ];
        if (mounted) {
          setItems(combined.length ? combined : QC_BURSARIES);
          const wanted = applyRef.current;
          applyRef.current = null;
          const match = wanted ? combined.find((b) => b.source === 'catalog' && String(b.id) === wanted) : undefined;
          if (match) setSelected(match);
        }
      } catch {
        if (mounted) setItems(QC_BURSARIES);
      }
    };
    const loadMine = async () => {
      try {
        const res = await getMyApplications({ type: 'Bursary' });
        const ids = ((res.data || []) as AppRow[])
          .filter((a) => !['rejected', 'cancelled'].includes(String(a.status || '').toLowerCase()))
          .map((a) => String(a.program_id || '').replace(/^bursary-/, ''));
        if (mounted) setAppliedIds(ids);
      } catch {
      }
    };
    load();
    loadMine();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!searchParams.has('apply')) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('apply');
      return next;
    }, { replace: true });
  }, [searchParams, setSearchParams]);

  const filtered = items.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.description ?? '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'All' || b.type === selectedType;
    
    let matchesTab = false;
    const typeLower = (b.type ?? '').toLowerCase();
    if (activeTab === 'federal') {
      matchesTab = typeLower.includes('equity') || typeLower.includes('federal') || typeLower.includes('national');
    } else if (activeTab === 'hardship') {
      matchesTab = typeLower.includes('hardship') || typeLower.includes('regional') || typeLower.includes('institutional') || typeLower.includes('support') || typeLower.includes('general') || typeLower.includes('provider');
    } else if (activeTab === 'emergency') {
      matchesTab = typeLower.includes('emergency') || typeLower.includes('crisis') || typeLower.includes('aid') || typeLower.includes('instant');
    }
    
    return matchesSearch && matchesType && matchesTab;
  });

  const closeModal = () => {
    setSelected(null);
    setNeedStatement('');
    setHouseholdIncome('');
    setConsent(false);
  };

  const handleApply = async (b: BursaryItem) => {
    if (b.source !== 'catalog') return;
    if (needStatement.trim().length < 20) {
      toast.error('Please describe your financial need (at least 20 characters).');
      return;
    }
    if (!householdIncome || Number(householdIncome) < 0) {
      toast.error('Please enter your household monthly income.');
      return;
    }
    if (!consent) {
      toast.error('Please accept the data privacy consent to continue.');
      return;
    }
    setSubmitting(true);
    try {
      await createApplication({
        type: 'Bursary',
        programId: b.id,
        title: b.title,
        programName: b.title,
        notes: `Statement of need: ${needStatement.trim()}`,
        formData: {
          statement: needStatement.trim(),
          householdMonthlyIncome: Number(householdIncome),
          privacyConsent: true,
        },
      });
      setAppliedIds((prev) => (prev.includes(b.id) ? prev : [...prev, b.id]));
      toast.success(`Application for "${b.title}" submitted! It will be reviewed by the scholarship office.`);
      closeModal();
    } catch (err) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not submit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Bursaries & Emergency Aid</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Need-based financial assistance designed to reduce barriers and support students facing financial hardship.
          </p>
        </div>
        <Badge variant="info" size="md">
          {filtered.length} Bursaries Available
        </Badge>
      </div>

      <div className="flex gap-2 border-b border-[var(--line)] pb-3">
        {[
          { id: 'federal', label: 'Federal Bursaries' },
          { id: 'hardship', label: 'Institutional Hardship Funds' },
          { id: 'emergency', label: 'Emergency Aid' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2.5 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all border cursor-pointer ${
 activeTab === tab.id
 ? 'bg-[var(--brand)] border-[var(--brand)] text-white shadow-[var(--shadow-sm)]'
                : 'bg-[var(--surface)]  border-[var(--line)]  text-[var(--ink)]  shadow-xs hover:bg-[var(--surface-2)] '
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3 bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--ink-soft)]" />
          <input
            type="text"
            placeholder="Search bursaries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-10 pr-4 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] transition-all placeholder:text-[var(--ink-soft)] font-medium"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-3.5 py-2 rounded-[var(--gs-radius-sm)] text-xs font-bold whitespace-nowrap transition-all border cursor-pointer ${
 selectedType === t
 ? 'bg-[var(--brand)] border-transparent text-white shadow-[var(--shadow-sm)] font-bold'
                  : 'bg-[var(--surface)]  border-[var(--line)]  text-[var(--ink)]  shadow-xs hover:bg-[var(--surface-2)]  font-semibold'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filtered.map((b) => {
          const isApplied = appliedIds.includes(b.id);
          return (
            <Card key={b.id} hoverEffect className="flex flex-col justify-between bg-[var(--surface)] border-[var(--line)] ">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant={b.status === 'Closing Soon' ? 'warning' : 'info'} size="sm">
                    {b.status}
                  </Badge>
                  <span className="text-xs font-bold text-[var(--ink)] ">{b.type}</span>
                </div>
                <CardTitle className="text-base text-[var(--ink)] ">{b.title}</CardTitle>
                <CardDescription className="line-clamp-2 text-[var(--ink-soft)] ">{b.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 bg-[var(--ok-soft)] text-[var(--ok)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] rounded-[var(--gs-radius-sm)] p-3">
                  <Coins className="h-4 w-4 shrink-0 text-[var(--ok)] " />
                  <div>
                    <span className="text-[0.72rem] uppercase tracking-wider block text-emerald-600/80 ">Award Value</span>
                    <span className="font-heading font-bold text-lg text-[var(--ok)] ">{formatCurrency(b.amount)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--ink-soft)] font-medium">
                  <span>Deadline: {b.deadline ? formatDate(b.deadline) : 'Rolling'}</span>
                  {typeof b.funds_available === 'number' && (
                    <span className="text-[var(--brand)] font-semibold">{b.funds_available} slots</span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--ink-soft)] bg-[var(--surface-2)] border border-[var(--line)] rounded-lg px-3 py-2">
                  <span className="font-bold text-[var(--ink)] ">Eligibility:</span> {b.eligibility}
                </p>
              </CardContent>

              <CardFooter className="pt-3">
                <Button
                  variant={isApplied ? 'secondary' : 'primary'}
                  size="md"
                  onClick={() => setSelected(b)}
                  className="w-full font-bold"
                  rightIcon={!isApplied && <ArrowRight className="h-4 w-4" />}
                >
                  {isApplied ? 'Application Submitted' : b.source === 'catalog' ? 'Review & Apply' : 'View Details'}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {selected && (
        <Modal
          isOpen={!!selected}
          onClose={closeModal}
          title={selected.title}
          description={`${selected.type} | ${formatCurrency(selected.amount)}`}
          maxWidth="lg"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={closeModal}>
                Cancel
              </Button>
              {selected.source === 'catalog' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleApply(selected)}
                  disabled={appliedIds.includes(selected.id) || submitting}
                  className="font-bold"
                >
                  {appliedIds.includes(selected.id) ? 'Already Applied' : submitting ? 'Submitting...' : 'Submit Bursary Application'}
                </Button>
              )}
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div>
              <h4 className="font-bold text-[var(--ink)] mb-1">Bursary Overview</h4>
              <p className="text-[var(--ink-soft)] leading-relaxed">{selected.description}</p>
            </div>
            <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] grid grid-cols-2 gap-3">
              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider block font-semibold">Type</span>
                <span className="font-semibold text-[var(--ink)] ">{selected.type}</span>
              </div>
              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider block font-semibold">Award Amount</span>
                <span className="font-semibold text-[var(--ink)] ">{formatCurrency(selected.amount)}</span>
              </div>
              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider block font-semibold">Deadline</span>
                <span className="font-semibold text-[var(--ink)] ">
                  {selected.deadline ? formatDate(selected.deadline) : 'Rolling'}
                </span>
              </div>
              {typeof selected.funds_available === 'number' && (
                <div>
                  <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider block font-semibold">Available Slots</span>
                  <span className="font-semibold text-[var(--ink)] ">{selected.funds_available}</span>
                </div>
              )}
            </div>
            <div className="p-3 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
              <h4 className="font-bold text-[var(--heading)] mb-1">Eligibility</h4>
              <p className="text-[var(--brand-dark)] font-medium">{selected.eligibility}</p>
              {selected.requirement_notes && (
                <p className="text-blue-800/80 mt-2"><span className="font-bold">Requirements:</span> {selected.requirement_notes}</p>
              )}
            </div>

            {selected.source !== 'catalog' && (
              <div className="p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] bg-[var(--warn-soft)] text-[var(--warn)] font-medium">
                {selected.source === 'provider'
                  ? 'This is a listing from an outside provider. Please apply through the provider directly.'
                  : 'This is a sample listing shown because the live bursary catalog could not be loaded. Please try again later.'}
              </div>
            )}

            {selected.source === 'catalog' && !appliedIds.includes(selected.id) && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[var(--ink)] uppercase tracking-wider mb-1">Statement of financial need</label>
                  <textarea
                    rows={3}
                    value={needStatement}
                    onChange={(e) => setNeedStatement(e.target.value)}
                    placeholder="Briefly describe your situation and why you need this assistance..."
                    className="w-full p-2.5 text-xs bg-[var(--surface)] border border-[var(--line)] rounded-lg focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--ink)] uppercase tracking-wider mb-1">Household monthly income (PHP)</label>
                  <input
                    type="number"
                    min={0}
                    value={householdIncome}
                    onChange={(e) => setHouseholdIncome(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-[var(--surface)] border border-[var(--line)] rounded-lg focus:outline-none focus:border-[var(--brand)]"
                  />
                </div>
                <label className="flex items-start gap-2 text-[11px] text-[var(--ink-soft)] cursor-pointer">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
                  <span>I consent to the processing of my data under RA 10173 (Data Privacy Act) and certify that the information above is true. Supporting documents (e.g. Barangay Indigency Certificate) will be requested during review.</span>
                </label>
              </div>
            )}
          </div>
        </Modal>
      )}

      <div className="flex items-center justify-between bg-[var(--surface)] p-4 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
        <div className="flex items-center gap-2 text-xs text-[var(--ink-soft)] ">
          <WalletCards className="h-4 w-4 text-[var(--brand)] " />
          <span>Need guidance on which bursary fits your situation?</span>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/scholar-prog-available')}>
          Browse All Awards
        </Button>
      </div>
    </div>
  );
};

export default BursariesPage;
