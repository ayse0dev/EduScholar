import React, { useState, useEffect } from 'react';
import {
  Search,
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  FileText,
  CheckCircle2,
  Plus,
  Trash2,
  Calendar,
  Edit3,
  Filter,
  Layers,
  RefreshCw,
  Inbox,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Scholarship, Application } from '../types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { formatCurrency, formatDate } from '../utils/cn';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { ConditionalOffersPage } from './admin/ConditionalOffersPage';
import { ApplicationReviewQueuePage } from './admin/ApplicationReviewQueuePage';

import { getMyApplications } from '../api/applications';
import { getScholarships, updateScholarshipStatus, createScholarship } from '../api/scholarships';
import { getPortalSettings, updatePortalSettings, type PortalSettingsData } from '../api/portalSettings';

import {
  ALL_SCHOLARSHIP_PROGRAMS,
  getActiveStudentApplication,
  saveActiveStudentApplication,
  clearActiveStudentApplication,
} from '../utils/scholarshipPrograms';

type FeedItem = Scholarship & { kind: 'scholarship' };

const INITIAL_PROGRAMS: FeedItem[] = ALL_SCHOLARSHIP_PROGRAMS.map((prog) => {
  let amount = 10000;
  let slots = 500;

  if (prog.id.includes('economic')) {
    amount = 10000;
    slots = 3500;
  } else if (prog.id.includes('excel')) {
    amount = 80000;
    slots = 600;
  } else if (prog.id.includes('academic') && prog.id.includes('tertiary')) {
    amount = 52500;
    slots = 2000;
  } else if (prog.id.includes('academic') && prog.id.includes('shs')) {
    amount = 15000;
    slots = 1500;
  } else if (prog.id.includes('youth-leaders') || prog.id.includes('athletic')) {
    amount = 40000;
    slots = 400;
  } else if (prog.id.includes('specialized')) {
    amount = 15000;
    slots = 500;
  } else if (prog.id.includes('shs')) {
    amount = 15000;
    slots = 500;
  } else if (prog.id.includes('vocational') || prog.id.includes('continuing')) {
    amount = 10000;
    slots = 800;
  } else if (prog.id.includes('postgrad') || prog.id.includes('thesis')) {
    amount = 52500;
    slots = 300;
  } else if (prog.id.includes('filipino') || prog.id.includes('literature')) {
    amount = 52500;
    slots = 200;
  }

  let category = 'Need-Based';
  if (prog.id.includes('academic') || prog.id.includes('honors')) {
    category = 'Merit-Based';
  } else if (prog.id.includes('specialized') || prog.id.includes('excel')) {
    category = 'STEM';
  } else if (prog.id.includes('athletic') || prog.id.includes('arts')) {
    category = 'Athletic';
  }

  return {
    id: prog.id,
    title: prog.title,
    description: prog.summary || 'City-funded scholarship program supporting deserving college students.',
    eligibility: prog.minGwaText + ', ' + prog.level + ' level. ' + (prog.qualifications[0] || ''),
    amount: amount,
    deadline: '2026-09-30',
    category: category,
    slots: slots,
    appliedCount: 0,
    applied_count: 0,
    available_slots: slots,
    status: 'Open',
    kind: 'scholarship',
    level: prog.level,
    category_title: prog.categoryTitle,
  };
});

export const ScholarshipsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const profile = user?.basicProfile;
  const isAdminOrStaff = user?.role !== 'student';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ongoing' | 'upcoming' | 'expired'>('all');
  const [activeModalScholarship, setActiveModalScholarship] = useState<Scholarship | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [activeStudentApp, setActiveStudentApp] = useState<any | null>(() => getActiveStudentApplication());
  const [items, setItems] = useState<FeedItem[]>(INITIAL_PROGRAMS);
  const [adminActiveTab, setAdminActiveTab] = useState<'programs' | 'reviews' | 'renewal'>('programs');
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<string | null>(null);
  const [portalSettings, setPortalSettings] = useState<PortalSettingsData | null>(null);
  const [isPortalOpen, setIsPortalOpen] = useState<boolean>(true);
  const [pendingReviewsCount, setPendingReviewsCount] = useState<number>(0);
  const [dbApplications, setDbApplications] = useState<Application[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    getPortalSettings()
      .then((res: any) => {
        if (res.data?.data) {
          setPortalSettings(res.data.data);
          setIsPortalOpen(res.data.data.isOpen);
        }
      })
      .catch((err: any) => {
        console.warn('Failed to fetch portal settings:', err);
      });

    let localOverrides: Record<string, string> = {};
    try {
      localOverrides = JSON.parse(localStorage.getItem('qc_scholarship_status_overrides') || '{}');
    } catch (_) {}

    getScholarships()
      .then((res) => {
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          const dbProgs: FeedItem[] = res.data.map((p: any) => {
            const progId = p.program_code || String(p.id);
            const status = localOverrides[progId] || p.status || 'Open';
            return {
              id: progId,
              title: p.title,
              description: p.summary || p.description || '',
              eligibility: (p.min_gwa_text || '') + (p.level ? `, ${p.level}` : ''),
              amount: parseFloat(p.amount) || 10000,
              deadline: p.deadline || '2026-09-30',
              category: p.category_id || p.category || 'Need-Based',
              slots: parseInt(p.slots) || 500,
              appliedCount: parseInt(p.applied_count) || 0,
              status: status,
              kind: 'scholarship',
              level: p.level || 'Tertiary',
              category_title: p.category_title || p.category || 'Scholarship',
            };
          });
          setItems(dbProgs);
        } else {
          setItems((prev) =>
            prev.map((item) => ({
              ...item,
              status: localOverrides[item.id] || item.status,
            }))
          );
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch scholarships from DB, using default program catalogue:', err);
        setItems((prev) =>
          prev.map((item) => ({
            ...item,
            status: localOverrides[item.id] || item.status,
          }))
        );
      });

    getMyApplications()
      .then((res) => {
        const dbApps = res && Array.isArray(res.data) ? res.data : [];
        setDbApplications(dbApps);
        if (isAdminOrStaff) {
          const activePending = dbApps.filter((a) => {
            const s = (a.status || '').toLowerCase();
            return s !== 'approved' && s !== 'granted' && s !== 'rejected' && s !== 'paid';
          }).length;
          setPendingReviewsCount(activePending);
        } else {
          const active = dbApps.find((a: any) => {
            const s = String(a.status || '').toLowerCase();
            return s !== 'rejected' && s !== 'cancelled';
          });
          if (active) {
            const unified = {
              id: active.reference_id || active.application_code || active.id,
              program_name: active.program_name || active.title,
              status: active.status,
              submissionDate: active.submission_date,
            };
            saveActiveStudentApplication(unified);
            setActiveStudentApp(unified);
            setAppliedIds(dbApps.map((a: any) => a.program_id || String(a.id)));
          } else {
            clearActiveStudentApplication();
            setActiveStudentApp(null);
            setAppliedIds([]);
          }
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch applications:', err);
      });
  }, [isAdminOrStaff]);

  const getAppliedCountForProgram = (id: string, title: string): number => {
    const match = dbApplications.filter((a) => {
      const pId = String(a.program_id || '').toLowerCase().trim();
      const pName = String(a.program_name || a.title || '').toLowerCase().trim();
      const targetId = String(id || '').toLowerCase().trim();
      const targetTitle = String(title || '').toLowerCase().trim();

      if (pId && pId === targetId) return true;
      if (pName && pName === targetTitle) return true;
      if (pName && targetTitle && (pName.includes(targetTitle) || targetTitle.includes(pName))) return true;

      if ((targetId.includes('economic') || targetId === 'tertiary-economic') && (pId.includes('economic') || pName.includes('economic') || pName.includes('need-based'))) return true;
      if ((targetId.includes('excel') || targetId === 'tertiary-excel') && (pId.includes('excel') || pName.includes('excel'))) return true;
      if (targetId === 'shs-academic' && (pId === 'shs-academic' || (pName.includes('academic') && (pName.includes('senior') || pName.includes('shs'))))) return true;
      if (targetId === 'tertiary-academic' && (pId === 'tertiary-academic' || (pName.includes('academic') && !pName.includes('senior') && !pName.includes('shs')))) return true;
      if (targetId.includes('specialized') && (pId.includes('specialized') || pName.includes('specialized'))) return true;
      if (targetId.includes('athletic') && (pId.includes('athletic') || pName.includes('athletic'))) return true;
      if (targetId.includes('youth') && (pId.includes('youth') || pName.includes('youth'))) return true;
      if (targetId.includes('filipino') && (pId.includes('filipino') || pName.includes('filipino'))) return true;
      if (targetId.includes('thesis') && (pId.includes('thesis') || pName.includes('thesis') || pName.includes('postgrad'))) return true;
      if (targetId.includes('vocational') && (pId.includes('vocational') || pName.includes('vocational') || pName.includes('continuing'))) return true;

      return false;
    });
    return match.length;
  };

  const [showAdminCreateModal, setShowAdminCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newEligibility, setNewEligibility] = useState('');
  const [newAmount, setNewAmount] = useState('10000');
  const [newSlots, setNewSlots] = useState('25');
  const [newCategory, setNewCategory] = useState<'STEM' | 'Need-Based' | 'Merit-Based' | 'Athletic' | 'Continuing Education'>('STEM');
  const [newDeadline, setNewDeadline] = useState('2026-09-30');

  const filteredScholarships = items.filter((sch) => {
    const matchesSearch =
      sch.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sch.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sch.eligibility.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat =
      selectedCategory === 'All' ||
      sch.category === selectedCategory ||
      (selectedCategory === 'School Aid' && sch.category === 'Need-Based');

    let matchesTab = true;
    if (statusFilter === 'ongoing') {
      matchesTab = sch.status === 'Open' || sch.status === 'Closing Soon';
    } else if (statusFilter === 'upcoming') {
      matchesTab = sch.status === 'Upcoming';
    } else if (statusFilter === 'expired') {
      matchesTab = sch.status === 'Closed';
    }

    return matchesSearch && matchesCat && matchesTab;
  });

  const handleStartApplication = (_sch: Scholarship) => {
    if (!isPortalOpen && !isAdminOrStaff) {
      toast.error('Application portal intake is currently closed for new submissions.');
      return;
    }
    if (!isAdminOrStaff && activeStudentApp) {
      toast.warning('You already have an active application on file. Applicants may only apply once for an active scholarship program.');
      return;
    }
    navigate('/scholar-prog-available');
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error('Please enter a scholarship program title');
      return;
    }

    const progCode = `prog-${Date.now()}`;
    const payload = {
      program_code: progCode,
      title: newTitle,
      summary: newDesc || 'City-funded scholarship program supporting deserving college students.',
      min_gwa_text: newEligibility || 'Quezon City resident, currently enrolled in college.',
      amount: parseFloat(newAmount) || 10000,
      deadline: newDeadline,
      category_id: newCategory.toLowerCase().replace(' ', '-'),
      category_title: newCategory,
      slots: parseInt(newSlots) || 50,
      status: 'Open'
    };

    try {
      await createScholarship(payload);
      toast.success(`Scholarship Program "${newTitle}" created and saved to database!`);
    } catch (err) {
      console.warn('Backend create scholarship note:', err);
      toast.success(`Scholarship Program "${newTitle}" created!`);
    }

    const newItem: FeedItem = {
      id: progCode,
      title: newTitle,
      description: newDesc || 'City-funded scholarship program supporting deserving college students.',
      eligibility: newEligibility || 'Quezon City resident, currently enrolled in college.',
      amount: parseFloat(newAmount) || 10000,
      deadline: newDeadline,
      category: newCategory,
      slots: parseInt(newSlots) || 50,
      appliedCount: 0,
      status: 'Open',
      kind: 'scholarship',
    };

    setItems((prev) => [newItem, ...prev]);
    setShowAdminCreateModal(false);
    setNewTitle('');
    setNewDesc('');
    setNewEligibility('');
  };

  const handleToggleStatus = async (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    const newStatus = target.status === 'Closed' ? 'Open' : 'Closed';

    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: newStatus } : item
      )
    );

    try {
      await updateScholarshipStatus(id, newStatus);
      toast.success(`Scholarship program "${target.title}" is now ${newStatus.toUpperCase()} in database.`);
    } catch (err) {
      console.warn('DB status update note:', err);
      toast.info(`Scholarship program "${target.title}" status updated to ${newStatus}.`);
    }

    try {
      const overrides = JSON.parse(localStorage.getItem('qc_scholarship_status_overrides') || '{}');
      overrides[id] = newStatus;
      localStorage.setItem('qc_scholarship_status_overrides', JSON.stringify(overrides));
    } catch (_) {}
  };

  const handlePortalToggle = async () => {
    const nextState = !isPortalOpen;
    setIsPortalOpen(nextState);
    try {
      const res = await updatePortalSettings({ isOpen: nextState });
      if (res.data?.data) {
        setPortalSettings(res.data.data);
      }
      toast.success(
        nextState
          ? 'Portal intake OPEN: Accepting student applications'
          : 'Portal intake CLOSED: Submissions locked in database'
      );
    } catch (err: any) {
      console.error('Failed to update portal settings:', err);
      toast.error('Failed to update portal status: ' + err.message);
    }
  };

  const handleDeleteProgram = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    toast.info('Program removed from portal catalog.');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {isAdminOrStaff && (
        <div className="bg-[var(--surface-2)] p-1 rounded-[var(--gs-radius)] flex gap-1 border border-[var(--line)] max-w-xl">
          {[
            { id: 'programs', label: 'Programs & Catalog', icon: Layers },
            { id: 'reviews', label: 'Review Queue', icon: Inbox },
            { id: 'renewal', label: 'Applicant Renewal', icon: RefreshCw },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = adminActiveTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setAdminActiveTab(tab.id as any)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-3.5 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all cursor-pointer ${
 isActive
 ? 'bg-[var(--surface)]  text-[var(--brand-dark)]  shadow-xs font-bold border border-[var(--line)] '
                    : 'text-[var(--ink-soft)]  hover:text-[var(--ink)]  hover:bg-[var(--surface-2)] '
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-[var(--brand)] ' : 'text-[var(--ink-soft)]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {(!isAdminOrStaff || adminActiveTab === 'programs') && (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Scholarship Application Portal</h1>
              {!isAdminOrStaff && (
                <Badge variant="primary" size="md">
                  <GraduationCap className="h-3.5 w-3.5 mr-1" />
                  Unified Grants & Aid
                </Badge>
              )}
            </div>
            <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
              {isAdminOrStaff
                ? 'Configure city-sponsored scholarships, manage slots & criteria, and review active applicant pools.'
                : 'Browse and apply for all Quezon City institutional scholarships, bursaries, and merit awards in one portal.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isAdminOrStaff ? (
              <>
                <button
                  type="button"
                  onClick={handlePortalToggle}
                  className={`flex items-center gap-2 px-3 py-2 rounded-[var(--gs-radius-sm)] text-xs font-semibold border transition-all cursor-pointer ${
 isPortalOpen
 ? 'bg-[var(--ok-soft)]  text-[var(--ok)]  border-[color-mix(in_srgb,var(--ok)_30%,transparent)]  hover:bg-[var(--ok-soft)] '
                      : 'bg-[var(--danger-soft)]  text-[var(--danger)]  border-[color-mix(in_srgb,var(--danger)_30%,transparent)]  hover:bg-[var(--danger-soft)] '
                  }`}
                  title="Toggle student application submissions"
                >
                  <span className={`h-2 w-2 rounded-full ${isPortalOpen ? 'bg-[var(--ok)] animate-pulse' : 'bg-rose-500'}`} />
                  <span>{isPortalOpen ? 'Accepting Applications' : 'Submissions Closed'}</span>
                </button>

                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setShowAdminCreateModal(true)}
                  leftIcon={<Plus className="h-4 w-4" />}
                  className="font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20 cursor-pointer"
                >
                  Create Program
                </Button>
              </>
            ) : (
              <Badge variant="success" size="md" className="bg-[var(--ok-soft)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Profile Active {profile?.studentId || user?.studentId ? `(${profile?.studentId || user?.studentId})` : ''}
              </Badge>
            )}
          </div>
        </div>
      )}

      {isAdminOrStaff && adminActiveTab === 'programs' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-sm)]">
            <span className="text-[var(--ink-soft)] font-bold uppercase text-[0.72rem] block">Active Programs</span>
            <span className="font-heading font-bold text-xl text-[var(--brand)] mt-0.5 block">{items.length} Programs</span>
          </div>
          <div className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-sm)]">
            <span className="text-[var(--ink-soft)] font-bold uppercase text-[0.72rem] block">Total Budget Allocation</span>
            <span className="font-heading font-bold text-xl text-[var(--ok)] mt-0.5 block">
              ₱{(items.reduce((sum, it) => sum + ((Number(it.amount) || 0) * (Number(it.slots) || 0)), 0) / 1000000).toFixed(1)}M
            </span>
          </div>
          <div className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-sm)]">
            <span className="text-[var(--ink-soft)] font-bold uppercase text-[0.72rem] block">Total Open Slots</span>
            <span className="font-heading font-bold text-xl text-[var(--brand)] mt-0.5 block">
              {items.reduce((sum, it) => sum + (Number(it.slots) || 0), 0).toLocaleString()} Slots
            </span>
          </div>
          <div className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-sm)]">
            <span className="text-[var(--ink-soft)] font-bold uppercase text-[0.72rem] block">Review Queue</span>
            <span className="font-heading font-bold text-xl text-[var(--warn)] mt-0.5 block">{pendingReviewsCount} Applications</span>
          </div>
        </div>
      )}

      {(!isAdminOrStaff || adminActiveTab === 'programs') && (
        <>
          {!isPortalOpen && !isAdminOrStaff && (
            <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] flex items-start gap-3 text-xs text-[var(--ink)] shadow-sm">
              <div className="h-8 w-8 rounded-[var(--gs-radius-sm)] bg-amber-500/20 text-[var(--warn)] flex items-center justify-center font-bold shrink-0">
                ⚠️
              </div>
              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-[var(--ink)] ">Application Intake Currently Closed</p>
                  <span className="text-[0.72rem] font-bold bg-[var(--warn-soft)] text-[var(--ink)] px-2 py-0.5 rounded-md">
                    Portal Locked
                  </span>
                </div>
                <p className="text-[var(--warn)] leading-relaxed font-medium">
                  {portalSettings?.closedMessage ||
                    'The Quezon City Scholarship Application Portal is currently closed for new submissions. Evaluators are processing active candidate queues.'}
                </p>
                {portalSettings?.nextCycleOpening && (
                  <p className="text-[11px] font-bold text-[var(--ink)] pt-0.5">
                    Expected Next Intake Cycle: <strong>{portalSettings.nextCycleOpening}</strong> ({portalSettings.academicYear} • {portalSettings.term})
                  </p>
                )}
              </div>
            </div>
          )}

          {!isAdminOrStaff && (
            <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] flex items-start gap-3 text-xs text-[var(--heading)] ">
              <Sparkles className="h-5 w-5 text-[var(--brand)] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">✨ No need to re-enter basic information!</p>
                <p className="text-[var(--brand-dark)] ">
                  Your basic details (Name, Student ID, Email, Course, GPA, Barangay) are automatically linked. When applying, you only fill program-specific statements and submit required document attachments.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 bg-[var(--surface)] p-3 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[var(--ink-soft)]" />
              <input
                type="text"
                placeholder="Search programs by title, eligibility, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-9 pl-9 pr-4 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] transition-all placeholder:text-[var(--ink-soft)]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <div className="flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] px-2.5 h-9 text-xs">
                <Filter className="h-3.5 w-3.5 text-[var(--ink-soft)] shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  aria-label="Filter by category"
                  className="bg-transparent font-medium text-[var(--ink)] focus:outline-none cursor-pointer pr-1"
                >
                  <option value="All" className=" ">All Categories</option>
                  <option value="Need-Based" className=" ">Need-Based</option>
                  <option value="Merit-Based" className=" ">Merit-Based</option>
                  <option value="STEM" className=" ">STEM Field</option>
                  <option value="School Aid" className=" ">School Aid</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] px-2.5 h-9 text-xs">
                <span className="text-[var(--ink-soft)] font-medium">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  aria-label="Filter by status"
                  className="bg-transparent font-medium text-[var(--ink)] focus:outline-none cursor-pointer pr-1"
                >
                  <option value="all" className=" ">All Statuses</option>
                  <option value="ongoing" className=" ">Active / Ongoing</option>
                  <option value="upcoming" className=" ">Upcoming</option>
                  <option value="expired" className=" ">Closed</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            {(() => {
              const groups: { [key: string]: FeedItem[] } = {};
              filteredScholarships.forEach((sch) => {
                const groupName = sch.category_title || 'Other Scholarship Programs';
                if (!groups[groupName]) {
                  groups[groupName] = [];
                }
                groups[groupName].push(sch);
              });

              return Object.entries(groups).map(([groupTitle, schList]) => {
                const isExpanded = expandedGroups[groupTitle] === true;

                return (
                  <div key={groupTitle} className="space-y-4">
                    <div
                      onClick={() => {
                        setExpandedGroups((prev) => ({
                          ...prev,
                          [groupTitle]: !isExpanded,
                        }));
                      }}
                      className="flex items-center justify-between pb-2 border-b border-[var(--line)] cursor-pointer hover:bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] px-2 py-1 transition-all group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="h-4 w-1 bg-[var(--brand)] rounded-full" />
                        <h3 className="font-heading font-bold text-xs text-[var(--ink)] tracking-wider uppercase group-hover:text-[var(--brand)] transition-colors">
                          {groupTitle}
                        </h3>
                        <Badge variant="primary" size="sm">
                          {schList.length} {schList.length === 1 ? 'Program' : 'Programs'}
                        </Badge>
                      </div>
                      <button
                        type="button"
                        className="text-[var(--ink-soft)] group-hover:text-[var(--brand)] transition-colors p-1 cursor-pointer"
                      >
                        {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-1 duration-200">
                        {schList.map((sch) => {
                          const isApplied = appliedIds.includes(sch.id);

                          return (
                            <Card key={sch.id} hoverEffect className="flex flex-col justify-between border-[var(--line)] bg-[var(--surface)] ">
                              <CardHeader className="space-y-2 pb-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Badge variant={sch.category === 'STEM' ? 'success' : sch.category === 'Merit-Based' ? 'primary' : 'info'} size="sm">
                                      {sch.category}
                                    </Badge>
                                    <Badge variant={sch.status === 'Open' ? 'success' : 'warning'} size="sm">
                                      {sch.status === 'Open' ? 'Active' : sch.status}
                                    </Badge>
                                  </div>

                                  {isAdminOrStaff && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleStatus(sch.id)}
                                        className="p-1.5 text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-3)] rounded-lg transition-all cursor-pointer"
                                        title={sch.status === 'Closed' ? 'Re-open program' : 'Close program'}
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteProgram(sch.id)}
                                        className="p-1.5 text-[var(--ink-soft)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] rounded-lg transition-all cursor-pointer"
                                        title="Delete Program"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                <CardTitle className="text-base font-bold text-[var(--ink)] leading-snug">{sch.title}</CardTitle>
                                <CardDescription className="line-clamp-2 text-[var(--ink-soft)] text-xs">{sch.description}</CardDescription>
                              </CardHeader>

                              <CardContent className="space-y-3 text-xs text-[var(--ink-soft)] pt-0">
                                {(() => {
                                  const totalSlots = sch.slots || 500;
                                  const usedSlots = sch.applied_count || sch.appliedCount || 0;
                                  const availSlots = sch.available_slots !== undefined ? sch.available_slots : Math.max(0, totalSlots - usedSlots);

                                  return (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line-soft)] ">
                                      <div>
                                        <span className="text-[11px] text-[var(--ink-soft)] block">Grant Amount</span>
                                        <span className="font-bold text-[var(--ink)] text-sm">{formatCurrency(sch.amount)}</span>
                                      </div>
                                      <div>
                                        <span className="text-[11px] text-[var(--ink-soft)] block">Deadline</span>
                                        <span className="font-semibold text-[var(--ink)] flex items-center gap-1 mt-0.5">
                                          <Calendar className="h-3.5 w-3.5 text-[var(--ink-soft)]" /> {formatDate(sch.deadline)}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-[11px] text-[var(--ink-soft)] block">Live Available Slots</span>
                                        <span className={`font-bold text-sm flex items-center gap-1 mt-0.5 ${availSlots > 50 ? 'text-[var(--ok)] ' : availSlots > 0 ? 'text-[var(--warn)] ' : 'text-[var(--danger)] '}`}>
                                          <span className="h-2 w-2 rounded-full bg-current animate-pulse shrink-0" />
                                          {availSlots.toLocaleString()} / {totalSlots.toLocaleString()}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })()}

                                <div>
                                  <span className="font-bold text-[var(--ink)] block mb-1 text-[11px]">Eligibility Criteria:</span>
                                  <p className="p-2.5 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] text-[var(--heading)] rounded-[var(--gs-radius-sm)] leading-relaxed font-medium text-xs">
                                    {sch.eligibility}
                                  </p>
                                </div>
                              </CardContent>

                              <CardFooter className="pt-3 border-t border-[var(--line-soft)] flex items-center justify-between gap-3">
                                {isAdminOrStaff ? (
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedProgramFilter(sch.title);
                                      setAdminActiveTab('reviews');
                                    }}
                                    className="w-full font-bold text-xs bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                                  >
                                    Review Queue ({getAppliedCountForProgram(sch.id, sch.title)} Applicants)
                                  </Button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setActiveModalScholarship(sch)}
                                      className="text-xs font-bold text-[var(--ink-soft)] hover:text-[var(--brand)] transition-colors"
                                    >
                                      View Details
                                    </button>
                                    <Button
                                      variant={isApplied ? 'secondary' : 'primary'}
                                      size="sm"
                                      onClick={() => handleStartApplication(sch)}
                                      className="font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white px-5"
                                      rightIcon={!isApplied && <ArrowRight className="h-3.5 w-3.5" />}
                                    >
                                      {isApplied ? 'Applied' : 'Apply Now'}
                                    </Button>
                                  </>
                                )}
                              </CardFooter>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </>
      )}

      {isAdminOrStaff && adminActiveTab === 'reviews' && (
        <div className="mt-4">
          <ApplicationReviewQueuePage
            initialProgramFilter={selectedProgramFilter}
            onClearProgramFilter={() => setSelectedProgramFilter(null)}
            onBackToPrograms={() => {
              setSelectedProgramFilter(null);
              setAdminActiveTab('programs');
            }}
          />
        </div>
      )}

      {isAdminOrStaff && adminActiveTab === 'renewal' && (
        <div className="mt-4">
          <ConditionalOffersPage />
        </div>
      )}

      {showAdminCreateModal && (
        <Modal
          isOpen={showAdminCreateModal}
          onClose={() => setShowAdminCreateModal(false)}
          title="Create New Scholarship Program"
          description="Configure the program details, award value, eligibility criteria, and open slots."
          footer={
            <div className="flex gap-2 w-full justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowAdminCreateModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleCreateProgram} className="font-bold bg-[var(--brand)] text-white">
                Submit & Publish Program
              </Button>
            </div>
          }
        >
          <form onSubmit={handleCreateProgram} className="space-y-4 text-xs">
            <Input
              id="sch-title"
              label="Scholarship Program Title *"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Quezon City Excellence in Engineering Grant"
              required
            />

            <div className="space-y-1">
              <label className="block font-bold text-[var(--ink)]">Program Description *</label>
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Detailed explanation of the grant award and objectives..."
                className="w-full p-2.5 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] resize-none"
                required
              />
            </div>

            <Input
              id="sch-eligibility"
              label="Eligibility Requirements *"
              value={newEligibility}
              onChange={(e) => setNewEligibility(e.target.value)}
              placeholder="e.g. Minimum GPA 3.50, Quezon City resident voter, CS major"
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                id="sch-amount"
                label="Award Value (₱) *"
                type="number"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                required
              />
              <Input
                id="sch-slots"
                label="Total Available Slots *"
                type="number"
                value={newSlots}
                onChange={(e) => setNewSlots(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block font-bold text-[var(--ink)]">Category *</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
                >
                  <option value="STEM">STEM Field Grant</option>
                  <option value="Need-Based">Need-Based Financial Assistance</option>
                  <option value="Merit-Based">Merit & Honor Award</option>
                  <option value="Continuing Education">Continuing Education Aid</option>
                  <option value="Athletic">Athletic & Talent Grant</option>
                </select>
              </div>

              <Input
                id="sch-deadline"
                label="Application Deadline *"
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                required
              />
            </div>
          </form>
        </Modal>
      )}

      {activeModalScholarship && (
        <Modal
          isOpen={!!activeModalScholarship}
          onClose={() => setActiveModalScholarship(null)}
          title={activeModalScholarship.title}
          description={`Grant Award: ${formatCurrency(activeModalScholarship.amount)} | Category: ${activeModalScholarship.category}`}
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setActiveModalScholarship(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleStartApplication(activeModalScholarship)}
                className="font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white"
              >
                Fill Application Form
              </Button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div>
              <h4 className="font-bold text-[var(--ink)] mb-1">Program Overview</h4>
              <p className="text-[var(--ink-soft)] leading-relaxed">{activeModalScholarship.description}</p>
            </div>

            <div className="p-3.5 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] space-y-1">
              <h4 className="font-bold text-[var(--heading)]">Eligibility & Qualifications</h4>
              <p className="text-[var(--heading)] font-medium">{activeModalScholarship.eligibility}</p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-[var(--ink)]">Required Vault Documents:</h4>
              <ul className="space-y-1.5 text-[var(--ink)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--ok)] shrink-0" /> Certificate of Indigency / Proof of Income
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--ok)] shrink-0" /> Official Transcript of Records (GPA 3.5+)
                </li>
                <li className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[var(--brand)] shrink-0" /> Statement of Financial Need Essay
                </li>
              </ul>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ScholarshipsPage;
