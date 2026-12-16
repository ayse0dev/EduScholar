import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  ClipboardList,
  Clock,
  FilePen,
  FileText,
  FileWarning,
  GraduationCap,
  Hourglass,
  MessagesSquare,
  PauseCircle,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { getStudentDashboard, type StudentDashboardData } from '../../api/studentDashboard';
import { useAuth } from '../../context/AuthContext';
import { MyProgress } from '../student/MyProgress';
import { ProgramAnnouncements } from '../student/ProgramAnnouncements';
import { DashHero, DashLoadError, Kpi, KpiRow, PanelError, ProgramCard, ProgramGrid, TaskPanel } from './DashParts';
import { firstName, formatNum, greeting, manilaNow, plural, type DashTask } from './dashHelpers';
import { useDashData } from './useDashData';

const PAYOUT_STEP: Record<string, string> = {
  PENDING: 'Waiting for Treasury approval',
  ELIGIBLE: 'Waiting for Treasury approval',
  SCHEDULED: 'Scheduled for release',
  PROCESSING: 'Being sent to you now',
};

function studentTasks(d: StudentDashboardData): DashTask[] {
  const t: DashTask[] = [];
  if (d.documents.to_fix)
    t.push({
      id: 'docs',
      title: `${plural(d.documents.to_fix, 'document')} to fix and upload again`,
      meta: d.documents.to_fix_names.length ? d.documents.to_fix_names.join(', ') : 'The office asked for a clearer or corrected copy',
      to: '/documents',
      tone: 'danger',
      tag: 'Fix now',
      icon: FileWarning,
    });
  if (d.payouts.on_hold)
    t.push({ id: 'hold', title: d.payouts.on_hold === 1 ? 'Your payout is on hold' : `${d.payouts.on_hold} of your payouts are on hold`, meta: 'Message the scholarship office to find out what they need from you', to: '/messages', tone: 'warn', tag: 'On hold', icon: PauseCircle });
  if (d.applications.drafts)
    t.push({ id: 'drafts', title: `${plural(d.applications.drafts, 'unfinished application')}`, meta: 'Finish and submit before the deadline', to: '/applications', tone: 'warn', tag: 'Finish', icon: FilePen });
  if (d.unreadNotifications)
    t.push({ id: 'notifs', title: `${plural(d.unreadNotifications, 'unread notification')}`, meta: 'Updates about your applications and payouts', to: '/notifications', tone: 'info', tag: 'Read', icon: Bell });
  if (d.applications.waitlisted)
    t.push({ id: 'wait', title: `You're on the waitlist for ${plural(d.applications.waitlisted, 'application')}`, meta: "We'll notify you if a slot opens up", to: '/applications', tone: 'info', tag: 'Waitlist', icon: Hourglass });
  if (d.workStudy.pending)
    t.push({ id: 'hours', title: `${plural(d.workStudy.pending, 'time log')} waiting for your supervisor`, meta: 'Nothing to do; they get paid once approved', to: '/applications', tone: 'info', tag: 'Waiting', icon: Clock });
  if (!d.applications.total)
    t.push({ id: 'apply', title: 'Apply for a scholarship, bursary or work-study job', meta: "You haven't applied for anything yet", to: '/apply', tone: 'info', tag: 'Start', icon: GraduationCap });
  return t;
}

function eventWhen(date: string, time?: string | null) {
  const d = new Date(`${date}T00:00:00`);
  const today = manilaNow();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((d.getTime() - today.getTime()) / 86400000);
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });
  const t = !time ? '' : /^\d{1,2}:\d{2}(:\d{2})?$/.test(time.trim()) ? new Date(`1970-01-01T${time.trim().padStart(5, '0')}`).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }) : time.trim();
  return { day, time: t, month: d.toLocaleDateString('en-PH', { month: 'short' }), date: d.getDate() };
}

function ComingUp({ events, failed, onRetry }: { events: StudentDashboardData['events'] | null; failed: boolean; onRetry: () => void }) {
  return (
    <section className="ad-panel" aria-labelledby="ad-coming">
      <div className="ad-head">
        <div>
          <h2 id="ad-coming">Coming up</h2>
          <p>Deadlines, payout days and events from the scholarship office.</p>
        </div>
        <Link to="/calendar">Calendar</Link>
      </div>
      {!events && failed ? (
        <PanelError onRetry={onRetry} />
      ) : !events ? (
        <ul className="ad-tasks" aria-hidden="true">
          {[0, 1].map((i) => (
            <li key={i} className="ad-task-skeleton" />
          ))}
        </ul>
      ) : events.length ? (
        <ul className="ad-events">
          {events.map((e) => {
            const w = eventWhen(e.event_date, e.event_time);
            return (
              <li key={e.id}>
                <span className="ad-event-date" aria-hidden="true">
                  <small>{w.month}</small>
                  <b>{w.date}</b>
                </span>
                <span className="ad-task-body">
                  <span className="ad-task-title">{e.title}</span>
                  <span className="ad-task-meta">{[w.day, w.time, e.category].filter(Boolean).join(' · ')}</span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="ad-empty">
          <span className="ad-kpi-icon" aria-hidden="true">
            <CalendarDays size={20} />
          </span>
          <b>Nothing scheduled yet</b>
          <span>New deadlines and payout days will show up here.</span>
        </div>
      )}
    </section>
  );
}

export function StudentDashboard() {
  const { user } = useAuth();
  const { data, failed, retry } = useDashData(getStudentDashboard, 'StudentDashboard');
  const a = data?.applications;
  const docs = data?.documents;
  const next = data?.payouts.next;
  const isWorkStudy = !!data && data.workStudy.total > 0;
  const weekEvents = data ? data.events.filter((e) => new Date(`${e.event_date}T00:00:00`).getTime() - manilaNow().getTime() < 7 * 86400000).length : 0;

  return (
    <div className="ad-dash">
      <DashHero
        title={`${greeting()}, ${firstName(user?.name, 'Scholar')}`}
        subtitle="See where your applications stand, what you need to do next, and the latest news from the scholarship office."
        chips={[
          { to: '/applications', icon: ClipboardList, label: 'My applications', count: a?.in_progress ?? '–' },
          { to: '/documents', icon: FileText, label: 'Documents to fix', count: docs?.to_fix ?? '–' },
          { to: '/messages', icon: MessagesSquare, label: 'Ask the office' },
          { to: '/mobile-app', icon: Smartphone, label: 'Get the Android app' },
        ]}
      />
      <DashLoadError show={failed && !data} />

      <KpiRow loading={!data}>
        <Kpi
          to="/applications"
          icon={ClipboardList}
          tone="warn"
          value={a?.in_progress ?? 0}
          label="Applications in progress"
          trend={data?.latest ? `Latest: ${data.latest.title} · ${data.latest.status}` : data ? 'No applications yet' : 'Loading…'}
        />
        <Kpi
          to="/documents"
          icon={FileWarning}
          tone={docs?.to_fix ? 'danger' : 'ok'}
          value={docs?.to_fix ?? 0}
          label="Documents to fix"
          trend={docs ? `${docs.verified} verified · ${docs.pending} waiting for review` : 'Loading…'}
        />
        <Kpi
          to="/applications"
          icon={Wallet}
          kind="peso"
          value={next?.amount ?? 0}
          label="Next payout"
          trend={next ? PAYOUT_STEP[next.status] ?? next.status : data ? 'None scheduled yet' : 'Loading…'}
        />
        {isWorkStudy ? (
          <Kpi to="/applications" icon={Clock} kind="hours" value={data?.workStudy.week ?? 0} label="Work-study hours this week" trend={data?.workStudy.pending ? `${plural(data.workStudy.pending, 'log')} waiting for approval` : 'All logs approved'} />
        ) : (
          <Kpi to="/applications" icon={GraduationCap} tone="ok" value={a?.awarded ?? 0} label="Programs awarded" trend={data ? `${formatNum(data.payouts.received_this_year, 'peso')} received this year` : 'Loading…'} />
        )}
      </KpiRow>

      <div className="ad-split">
        <TaskPanel tasks={data ? studentTasks(data) : []} loading={!data} failed={failed} onRetry={retry} emptyText="Nothing needs your attention right now. We'll notify you when something changes." />
        <ComingUp events={data?.events ?? null} failed={failed} onRetry={retry} />
      </div>

      <MyProgress />

      <ProgramGrid title="Your EduScholar" subtitle="Everything about your scholarship in one place. Pick one to open it.">
        <ProgramCard to="/applications" icon={ClipboardList} title="My applications" stats={[{ label: 'In progress', value: a?.in_progress ?? 0 }, { label: 'Awarded', value: a?.awarded ?? 0 }]} />
        <ProgramCard to="/documents" icon={FileText} title="Document vault" stats={[{ label: 'Verified', value: docs?.verified ?? 0 }, { label: 'To fix', value: docs?.to_fix ?? 0 }]} />
        <ProgramCard to="/applications" icon={Wallet} title="My payouts" stats={[{ label: 'Received this year', value: data?.payouts.received_this_year ?? 0, kind: 'peso' }, { label: 'Payouts received', value: data?.payouts.received_count ?? 0 }]} />
        <ProgramCard to="/calendar" icon={CalendarDays} title="Calendar" stats={[{ label: 'Coming up', value: data?.events.length ?? 0 }, { label: 'This week', value: weekEvents }]} />
      </ProgramGrid>

      <ProgramAnnouncements />
    </div>
  );
}
