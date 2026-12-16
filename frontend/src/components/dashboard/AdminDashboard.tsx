import { Briefcase, Building2, FileCheck2, FileSearch, GraduationCap, HandCoins, Headset, Landmark, MessagesSquare, ShieldCheck, Timer } from 'lucide-react';
import { getAdminDashboard, type AdminDashboardData, type ProgramCounts } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';
import { ActivityPanel, DashHero, DashLoadError, Kpi, KpiRow, ProgramCard, ProgramGrid, TaskPanel, WeekChart } from './DashParts';
import { firstName, greeting, plural, type DashTask } from './dashHelpers';
import { useDashData } from './useDashData';

function buildTasks(c: AdminDashboardData['counts']): DashTask[] {
  const tasks: DashTask[] = [];
  if (c.chatsWaiting)
    tasks.push({ id: 'chats', title: `${plural(c.chatsWaiting, 'student')} waiting in live chat`, meta: 'Answer them before they leave the chat', to: '/messages', tone: 'danger', tag: 'Waiting now', icon: MessagesSquare });
  if (c.toReview)
    tasks.push({ id: 'review', title: `${plural(c.toReview, 'application')} to review`, meta: 'Submitted and waiting for a decision', to: '/admin/review-queue', tone: 'warn', tag: 'Review', icon: FileSearch });
  if (c.docsPending)
    tasks.push({ id: 'docs', title: `${plural(c.docsPending, 'document')} to verify`, meta: 'Uploaded by applicants for their requirements', to: '/admin/review-queue', tone: 'warn', tag: 'Verify', icon: FileCheck2 });
  if (c.workLogsPending)
    tasks.push({ id: 'logs', title: `${plural(c.workLogsPending, 'work-study time log')} to approve`, meta: 'Hours submitted by student assistants', to: '/admin/work-study', tone: 'info', tag: 'Approve', icon: Timer });
  if (c.drawdownsPending)
    tasks.push({ id: 'funds', title: `${plural(c.drawdownsPending, 'fund drawdown request')} in progress`, meta: 'Waiting on Treasury approval steps', to: '/admin/funds', tone: 'info', tag: 'Treasury', icon: Landmark });
  if (c.ticketsOpen)
    tasks.push({ id: 'tickets', title: `${plural(c.ticketsOpen, 'help desk ticket')} still open`, meta: 'Questions from students and applicants', to: '/messages', tone: 'info', tag: 'Open', icon: Headset });
  return tasks;
}

const sumPrograms = (...list: (ProgramCounts | null)[]) =>
  list.reduce<ProgramCounts>(
    (acc, p) => ({ total: acc.total + (p?.total ?? 0), reviewing: acc.reviewing + (p?.reviewing ?? 0), awarded: acc.awarded + (p?.awarded ?? 0) }),
    { total: 0, reviewing: 0, awarded: 0 }
  );

export function AdminDashboard() {
  const { user } = useAuth();
  const { data, failed, retry } = useDashData(getAdminDashboard, 'AdminDashboard');
  const c = data?.counts;
  const weekTotal = data ? data.daily.reduce((n, d) => n + d.count, 0) : 0;
  const scholarships = data ? sumPrograms(data.programs.scholarship, data.programs.renewal) : null;
  const bursary = data?.programs.bursary;
  const workStudy = data?.programs['work-study'];

  return (
    <div className="ad-dash">
      <DashHero
        title={`${greeting()}, ${firstName(user?.name, 'Administrator')}`}
        subtitle="Here is what needs your attention across scholarships, bursaries and work-study today."
        chips={[
          { to: '/admin/review-queue', icon: FileSearch, label: 'Review applications', count: c?.toReview ?? '–' },
          { to: '/messages', icon: MessagesSquare, label: 'Live chats waiting', count: c?.chatsWaiting ?? '–' },
          { to: '/admin/review-queue', icon: FileCheck2, label: 'Documents to verify', count: c?.docsPending ?? '–' },
        ]}
      />

      <DashLoadError show={failed && !data} />

      <KpiRow loading={!data}>
        <Kpi to="/admin/review-queue" icon={FileSearch} tone="warn" value={c?.toReview ?? 0} label="Applications to review" trend={data ? `${plural(weekTotal, 'new application')} this week` : 'Loading…'} />
        <Kpi to="/admin/review-queue" icon={FileCheck2} value={c?.docsPending ?? 0} label="Documents to verify" trend="Requirements uploaded by applicants" />
        <Kpi to="/messages" icon={MessagesSquare} tone={c?.chatsWaiting ? 'danger' : undefined} value={c?.chatsWaiting ?? 0} label="Live chats waiting" trend={c?.chatsWaiting ? 'Students are waiting now' : 'No one is waiting'} />
        <Kpi to="/admin/student-registry" icon={ShieldCheck} tone="ok" value={c?.scholars ?? 0} label="Registered scholars" trend={c ? `Across ${plural(c.partners, 'partner school')}` : 'Loading…'} />
      </KpiRow>

      <div className="ad-split">
        <TaskPanel tasks={c ? buildTasks(c) : []} loading={!data} failed={failed} onRetry={retry} emptyText="No applications, documents or chats are waiting on you right now." />
        <WeekChart
          title="New applications, last 7 days"
          series={data?.daily ?? null}
          unit={['application', 'applications']}
          link={{ to: '/admin/review-queue', label: 'Open queue' }}
          emptyText="No new applications came in this week."
          totalText={(t) => `${t} came in this week.`}
          peakText={(day, v) => `${day} had the most new applications (${v}).`}
        />
      </div>

      <ProgramGrid title="Programs" subtitle="Every part of EduScholar in one place. Pick one to open it.">
        <ProgramCard to="/admin/scholarships" icon={GraduationCap} title="Scholarships" stats={[{ label: 'In review', value: scholarships?.reviewing ?? 0 }, { label: 'Awarded', value: scholarships?.awarded ?? 0 }]} />
        <ProgramCard to="/admin/bursaries" icon={HandCoins} title="Bursaries" stats={[{ label: 'In review', value: bursary?.reviewing ?? 0 }, { label: 'Awarded', value: bursary?.awarded ?? 0 }]} />
        <ProgramCard to="/admin/work-study" icon={Briefcase} title="Work-study" stats={[{ label: 'In review', value: workStudy?.reviewing ?? 0 }, { label: 'Hours to approve', value: c?.workLogsPending ?? 0 }]} />
        <ProgramCard to="/admin/partner-schools" icon={Building2} title="Partner schools & aid" stats={[{ label: 'Partner schools', value: c?.partners ?? 0 }, { label: 'Scholars', value: c?.scholars ?? 0 }]} />
      </ProgramGrid>

      <ActivityPanel
        items={data?.activity ?? null}
        link={user?.role === 'system_admin' ? { to: '/admin/system-logs', label: 'See system logs' } : undefined}
        emptyText="Nothing has happened yet today."
      />
    </div>
  );
}
