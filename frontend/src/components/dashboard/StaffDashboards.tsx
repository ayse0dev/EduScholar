import {
  BarChart3,
  Briefcase,
  Building2,
  CheckSquare,
  Clock,
  FileSearch,
  Landmark,
  PauseCircle,
  ReceiptText,
  Scale,
  Star,
  Timer,
  TrendingDown,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { getSchoolDashboard, getSupervisorDashboard, getTreasuryDashboard, type SchoolDashboardData, type SupervisorDashboardData, type TreasuryDashboardData } from '../../api/staffDashboard';
import { useAuth } from '../../context/AuthContext';
import { ActivityPanel, DashHero, DashLoadError, Kpi, KpiRow, ProgramCard, ProgramGrid, TaskPanel, WeekChart } from './DashParts';
import { firstName, formatNum, greeting, plural, type DashTask } from './dashHelpers';
import { useDashData } from './useDashData';

const TONE_ORDER = { danger: 0, warn: 1, info: 2, ok: 3 };
const byUrgency = (tasks: DashTask[]) => [...tasks].sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);

function treasuryTasks(c: TreasuryDashboardData['counts']): DashTask[] {
  const t: DashTask[] = [];
  if (c.onHold) t.push({ id: 'hold', title: `${plural(c.onHold, 'payout')} on hold`, meta: 'Check why they were stopped and release or cancel them', to: '/treasury/payouts', tone: 'danger', tag: 'On hold', icon: PauseCircle });
  if (c.readyDrawdowns) t.push({ id: 'ready', title: `${plural(c.readyDrawdowns, 'fund request')} ready to transfer`, meta: 'Approved and waiting for the funds to be credited', to: '/treasury/budget', tone: 'warn', tag: 'Transfer', icon: Landmark });
  if (c.warrants) t.push({ id: 'warrant', title: `${plural(c.warrants, 'fund request')} waiting for a treasury warrant`, meta: 'Passed pre-audit and need your approval', to: '/treasury/budget', tone: 'warn', tag: 'Warrant', icon: Scale });
  if (c.toAuthorize) t.push({ id: 'auth', title: `${plural(c.toAuthorize, 'payout')} to authorize`, meta: 'Grants and stipends waiting for sign-off', to: '/treasury/payroll', tone: 'warn', tag: 'Authorize', icon: CheckSquare });
  if (c.hoursForPayroll) t.push({ id: 'payroll', title: `${plural(c.hoursForPayroll, 'approved time log')} ready for payroll`, meta: 'Work-study hours approved by supervisors', to: '/treasury/payroll', tone: 'info', tag: 'Payroll', icon: Timer });
  if (c.toRelease) t.push({ id: 'release', title: `${plural(c.toRelease, 'payout')} scheduled for release`, meta: 'Authorized and lined up for GCash or bank transfer', to: '/treasury/payouts', tone: 'info', tag: 'Release', icon: Wallet });
  if (c.toReconcile) t.push({ id: 'reconcile', title: `${plural(c.toReconcile, 'released payout')} to reconcile`, meta: 'Match them against bank and e-wallet receipts', to: '/treasury/reconciliation', tone: 'info', tag: 'Reconcile', icon: ReceiptText });
  if (c.earlyDrawdowns) t.push({ id: 'audit', title: `${plural(c.earlyDrawdowns, 'fund request')} in pre-audit`, meta: 'Still with the accountant; nothing to do yet', to: '/treasury/budget', tone: 'info', tag: 'Pre-audit', icon: Clock });
  return byUrgency(t);
}

export function TreasuryDashboard() {
  const { user } = useAuth();
  const { data, failed, retry } = useDashData(getTreasuryDashboard, 'TreasuryDashboard');
  const c = data?.counts;
  const fundRequests = c ? c.warrants + c.readyDrawdowns : undefined;

  return (
    <div className="ad-dash">
      <DashHero
        title={`${greeting()}, ${firstName(user?.name, 'Treasurer')}`}
        subtitle="Here is what is waiting on Treasury today: payouts to sign off, fund requests to move and releases to reconcile."
        chips={[
          { to: '/treasury/payroll', icon: CheckSquare, label: 'Authorize payouts', count: c?.toAuthorize ?? '–' },
          { to: '/treasury/budget', icon: Landmark, label: 'Fund requests', count: fundRequests ?? '–' },
          { to: '/treasury/reconciliation', icon: ReceiptText, label: 'To reconcile', count: c?.toReconcile ?? '–' },
        ]}
      />
      <DashLoadError show={failed && !data} />

      <KpiRow loading={!data}>
        <Kpi to="/treasury/payroll" icon={CheckSquare} tone="warn" value={c?.toAuthorize ?? 0} label="Payouts to authorize" trend={c ? `${plural(c.hoursForPayroll, 'work-study log')} ready for payroll` : 'Loading…'} />
        <Kpi to="/treasury/payouts" icon={Wallet} value={c?.toRelease ?? 0} label="Scheduled for release" trend={c?.onHold ? `${plural(c.onHold, 'payout')} on hold` : 'Nothing on hold'} tone={c?.onHold ? 'danger' : undefined} />
        <Kpi to="/treasury/reconciliation" icon={ReceiptText} value={c?.toReconcile ?? 0} label="Released, not yet reconciled" trend={c ? `${plural(c.reconciled, 'payout')} reconciled so far` : 'Loading…'} />
        <Kpi to="/treasury/budget" icon={Scale} tone="ok" kind="peso" value={data?.funds.available ?? 0} label="Funds available" trend={data ? `Of ${formatNum(data.funds.budget, 'peso')} across ${plural(data.funds.pools, 'active fund pool')}` : 'Loading…'} />
      </KpiRow>

      <div className="ad-split">
        <TaskPanel tasks={c ? treasuryTasks(c) : []} loading={!data} failed={failed} onRetry={retry} emptyText="No payouts, fund requests or reconciliations are waiting on you right now." />
        <WeekChart
          title="Payouts released, last 7 days"
          series={data?.daily ?? null}
          unit={['payout', 'payouts']}
          link={{ to: '/treasury/payouts', label: 'Payout ledger' }}
          emptyText="No payouts were released this week."
          totalText={(t) => `${t} released this week.`}
          peakText={(day, v) => `${day} had the most releases (${v}).`}
        />
      </div>

      <ProgramGrid title="Treasury desks" subtitle="Everything Treasury handles, in one place. Pick one to open it.">
        <ProgramCard to="/treasury/budget" icon={Scale} title="Budget & funds" stats={[{ label: 'Active pools', value: data?.funds.pools ?? 0 }, { label: 'Available', value: data?.funds.available ?? 0, kind: 'peso' }]} />
        <ProgramCard to="/treasury/payroll" icon={CheckSquare} title="Payroll authorization" stats={[{ label: 'To authorize', value: c?.toAuthorize ?? 0 }, { label: 'Work-study logs', value: c?.hoursForPayroll ?? 0 }]} />
        <ProgramCard to="/treasury/payouts" icon={Wallet} title="Payout ledger" stats={[{ label: 'Released this month', value: data?.releasedThisMonth.count ?? 0 }, { label: 'Amount this month', value: data?.releasedThisMonth.amount ?? 0, kind: 'peso' }]} />
        <ProgramCard to="/treasury/reconciliation" icon={ReceiptText} title="Reconciliation" stats={[{ label: 'To reconcile', value: c?.toReconcile ?? 0 }, { label: 'Reconciled', value: c?.reconciled ?? 0 }]} />
      </ProgramGrid>

      <ActivityPanel items={data?.activity ?? null} emptyText="No Treasury activity has been recorded yet." />
    </div>
  );
}

function supervisorTasks(d: SupervisorDashboardData): DashTask[] {
  const c = d.counts;
  const t: DashTask[] = [];
  if (c.hoursToApprove) t.push({ id: 'logs', title: `${plural(c.hoursToApprove, 'time log')} to approve`, meta: 'Hours your student assistants submitted; approve them so they get paid on time', to: '/supervisor/work-study', tone: 'warn', tag: 'Approve', icon: Timer });
  if (c.toReview) t.push({ id: 'apps', title: `${plural(c.toReview, 'applicant')} to review`, meta: 'Students who applied to your work-study jobs', to: '/supervisor/work-study', tone: 'warn', tag: 'Review', icon: FileSearch });
  if (c.waitlisted) t.push({ id: 'wait', title: `${plural(c.waitlisted, 'applicant')} on the waitlist`, meta: 'Hire them if a slot opens up', to: '/supervisor/work-study', tone: 'info', tag: 'Waitlist', icon: Clock });
  if (d.jobs.open_slots) t.push({ id: 'slots', title: `${plural(d.jobs.open_slots, 'slot')} still unfilled`, meta: 'Across your open work-study jobs', to: '/supervisor/work-study', tone: 'info', tag: 'Hiring', icon: Briefcase });
  return t;
}

export function SupervisorDashboard() {
  const { user } = useAuth();
  const { data, failed, retry } = useDashData(getSupervisorDashboard, 'SupervisorDashboard');
  const c = data?.counts;

  return (
    <div className="ad-dash">
      <DashHero
        title={`${greeting()}, ${firstName(user?.name, 'Supervisor')}`}
        subtitle="Here is what your work-study team needs from you today: hours to approve, applicants to review and students to check on."
        chips={[
          { to: '/supervisor/work-study', icon: Timer, label: 'Approve hours', count: c?.hoursToApprove ?? '–' },
          { to: '/supervisor/work-study', icon: FileSearch, label: 'Review applicants', count: c?.toReview ?? '–' },
          { to: '/supervisor/evaluations', icon: Star, label: 'Evaluations' },
        ]}
      />
      <DashLoadError show={failed && !data} />

      <KpiRow loading={!data}>
        <Kpi to="/supervisor/work-study" icon={Timer} tone="warn" value={c?.hoursToApprove ?? 0} label="Time logs to approve" trend="Approve them so assistants get paid on time" />
        <Kpi to="/supervisor/work-study" icon={FileSearch} value={c?.toReview ?? 0} label="Applicants to review" trend={c ? `${plural(c.waitlisted, 'applicant')} on the waitlist` : 'Loading…'} />
        <Kpi to="/supervisor/assigned-students" icon={Users} tone="ok" value={c?.assistants ?? 0} label="Active student assistants" trend={data ? `In ${plural(data.jobs.open, 'open job')}` : 'Loading…'} />
        <Kpi to="/supervisor/work-study" icon={Clock} kind="hours" value={data?.hoursApprovedThisWeek ?? 0} label="Hours approved this week" trend="Last 7 days" />
      </KpiRow>

      <div className="ad-split">
        <TaskPanel tasks={data ? supervisorTasks(data) : []} loading={!data} failed={failed} onRetry={retry} emptyText="No time logs or applicants are waiting on you right now." />
        <WeekChart
          title="Hours logged, last 7 days"
          series={data?.daily ?? null}
          unit={['hour', 'hours']}
          kind="hours"
          link={{ to: '/supervisor/work-study', label: 'My jobs' }}
          emptyText="Your student assistants haven't logged hours this week."
          totalText={(t) => `${t} logged by your team this week.`}
          peakText={(day, v) => `${day} was the busiest day (${v} hours).`}
        />
      </div>

      <ProgramGrid title="Your work" subtitle="Everything you supervise, in one place. Pick one to open it.">
        <ProgramCard to="/supervisor/work-study" icon={Briefcase} title="My work-study jobs" stats={[{ label: 'Open jobs', value: data?.jobs.open ?? 0 }, { label: 'Unfilled slots', value: data?.jobs.open_slots ?? 0 }]} />
        <ProgramCard to="/supervisor/evaluations" icon={Star} title="Student evaluations" stats={[{ label: 'Assistants', value: c?.assistants ?? 0 }, { label: 'Hours this week', value: data?.hoursApprovedThisWeek ?? 0, kind: 'hours' }]} />
        <ProgramCard to="/supervisor/enrollment-verification" icon={UserCheck} title="Enrollment verification" stats={[{ label: 'Assistants', value: c?.assistants ?? 0 }, { label: 'Applicants', value: c?.toReview ?? 0 }]} />
        <ProgramCard to="/supervisor/assigned-students" icon={Users} title="My assigned students" stats={[{ label: 'Active', value: c?.assistants ?? 0 }, { label: 'Waitlisted', value: c?.waitlisted ?? 0 }]} />
      </ProgramGrid>

      <ActivityPanel items={data?.activity ?? null} emptyText="You haven't done anything in the system yet." />
    </div>
  );
}

function schoolTasks(c: SchoolDashboardData['counts']): DashTask[] {
  const t: DashTask[] = [];
  if (c.toEndorse) t.push({ id: 'endorse', title: `${plural(c.toEndorse, 'application')} to endorse`, meta: 'Check their COR and grades, then endorse them to QCYDO', to: '/school/endorsements', tone: 'warn', tag: 'Endorse', icon: UserCheck });
  if (c.atRisk) t.push({ id: 'risk', title: `${plural(c.atRisk, 'scholar')} below the 2.50 GWA line`, meta: 'They may lose their scholarship at renewal', to: '/school/academic-monitoring', tone: 'warn', tag: 'At risk', icon: TrendingDown });
  if (c.onHold) t.push({ id: 'hold', title: `${plural(c.onHold, 'application')} on academic hold`, meta: 'Waiting on grade re-evaluation before you can endorse', to: '/school/batch-verification', tone: 'info', tag: 'On hold', icon: PauseCircle });
  return t;
}

export function SchoolDashboard() {
  const { user } = useAuth();
  const { data, failed, retry } = useDashData(getSchoolDashboard, 'SchoolDashboard');
  const c = data?.counts;

  return (
    <div className="ad-dash">
      <DashHero
        title={`${greeting()}, ${firstName(user?.name, 'Coordinator')}`}
        subtitle="Here is what needs your school's sign-off today: endorsements, academic holds and scholars to keep an eye on."
        chips={[
          { to: '/school/endorsements', icon: UserCheck, label: 'Endorse applications', count: c?.toEndorse ?? '–' },
          { to: '/school/batch-verification', icon: CheckSquare, label: 'Batch verification' },
          { to: '/school/academic-monitoring', icon: TrendingDown, label: 'Scholars at risk', count: c?.atRisk ?? '–' },
        ]}
      />
      <DashLoadError show={failed && !data} />

      <KpiRow loading={!data}>
        <Kpi to="/school/endorsements" icon={UserCheck} tone="warn" value={c?.toEndorse ?? 0} label="Applications to endorse" trend="Waiting for your school's sign-off" />
        <Kpi to="/school/endorsements" icon={CheckSquare} tone="ok" value={c?.endorsed ?? 0} label="Endorsed to QCYDO" trend="Sent to the scholarship board" />
        <Kpi to="/school/batch-verification" icon={PauseCircle} value={c?.onHold ?? 0} label="On academic hold" trend="Need grade re-evaluation first" />
        <Kpi to="/school/academic-monitoring" icon={TrendingDown} tone={c?.atRisk ? 'danger' : undefined} value={c?.atRisk ?? 0} label="Scholars below 2.50 GWA" trend={c ? `Out of ${plural(c.scholars, 'scholar')}` : 'Loading…'} />
      </KpiRow>

      <div className="ad-split">
        <TaskPanel tasks={c ? schoolTasks(c) : []} loading={!data} failed={failed} onRetry={retry} emptyText="No endorsements or academic holds are waiting on you right now." />
        <WeekChart
          title="New scholarship applications, last 7 days"
          series={data?.daily ?? null}
          unit={['application', 'applications']}
          link={{ to: '/school/endorsements', label: 'Endorsements' }}
          emptyText="No new scholarship applications came in this week."
          totalText={(t) => `${t} came in this week.`}
          peakText={(day, v) => `${day} had the most new applications (${v}).`}
        />
      </div>

      <ProgramGrid title="School portal" subtitle="Everything your school handles, in one place. Pick one to open it.">
        <ProgramCard to="/school/endorsements" icon={UserCheck} title="Review endorsements" stats={[{ label: 'To endorse', value: c?.toEndorse ?? 0 }, { label: 'Endorsed', value: c?.endorsed ?? 0 }]} />
        <ProgramCard to="/school/batch-verification" icon={CheckSquare} title="Batch verification" stats={[{ label: 'On hold', value: c?.onHold ?? 0 }, { label: 'Endorsed', value: c?.endorsed ?? 0 }]} />
        <ProgramCard to="/school/academic-monitoring" icon={BarChart3} title="Academic monitoring" stats={[{ label: 'Scholars', value: c?.scholars ?? 0 }, { label: 'Below 2.50', value: c?.atRisk ?? 0 }]} />
        <ProgramCard to="/admin/partner-schools" icon={Building2} title="Partner schools" stats={[{ label: 'Partner schools', value: c?.partners ?? 0 }, { label: 'Scholars', value: c?.scholars ?? 0 }]} />
      </ProgramGrid>

      <ActivityPanel items={data?.activity ?? null} emptyText="You haven't done anything in the system yet." />
    </div>
  );
}
