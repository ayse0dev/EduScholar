import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronRight,
  FileCheck2,
  FileSearch,
  GraduationCap,
  HandCoins,
  Headset,
  Landmark,
  MessagesSquare,
  PartyPopper,
  ShieldCheck,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { getAdminDashboard, type AdminDashboardData, type ProgramCounts } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';
import { useCountUp, useGrowBars } from './dashMotion';

type Tone = 'danger' | 'warn' | 'info' | 'ok';

interface Task {
  id: string;
  title: string;
  meta: string;
  to: string;
  tone: Tone;
  tag: string;
  icon: LucideIcon;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

function manilaNow() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
}

function greeting() {
  const h = manilaNow().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function timeAgo(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.round(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function humanize(action: string) {
  const text = action.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildTasks(c: AdminDashboardData['counts']): Task[] {
  const tasks: Task[] = [];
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

function Num({ value, delay = 0 }: { value: number; delay?: number }) {
  const ref = useCountUp(value, delay);
  return <span ref={ref}>{value.toLocaleString('en-US')}</span>;
}

function Kpi({ to, icon: Icon, value, label, trend, tone }: { to: string; icon: LucideIcon; value: number; label: string; trend: string; tone?: Tone }) {
  return (
    <Link to={to} className="ad-kpi">
      <span className={`ad-kpi-icon${tone ? ` is-${tone}` : ''}`} aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className="ad-kpi-value">
        <Num value={value} delay={0.1} />
      </span>
      <span className="ad-kpi-label">{label}</span>
      <span className="ad-kpi-trend">{trend}</span>
    </Link>
  );
}

const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function ApplicationsChart({ daily }: { daily: AdminDashboardData['daily'] }) {
  const days = daily.map((d) => {
    const date = new Date(`${d.day}T00:00:00`);
    return { ...d, short: DAY_SHORT[date.getDay()], long: DAY_LONG[date.getDay()] };
  });
  const ref = useGrowBars<HTMLElement>(days.map((d) => d.count).join(','));
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((n, d) => n + d.count, 0);
  const peak = days.reduce((a, b) => (b.count > a.count ? b : a), days[0] ?? { count: 0, long: '' });

  return (
    <section className="ad-panel" ref={ref} aria-labelledby="ad-chart-title">
      <div className="ad-head">
        <div>
          <h2 id="ad-chart-title">New applications, last 7 days</h2>
          <p>{total ? `${plural(total, 'application')} came in this week.` : 'No new applications came in this week.'}</p>
        </div>
        <Link to="/admin/review-queue">Open queue</Link>
      </div>
      <div className="ad-bars" aria-hidden="true">
        {days.map((d) => {
          const h = `${Math.max(d.count ? 6 : 2, Math.round((d.count / max) * 100))}%`;
          return (
            <div key={d.day} className="ad-bar-col" style={{ ['--h' as string]: h }}>
              <span className={`ad-bar${d.count ? '' : ' is-empty'}`} style={{ height: h }} />
              <span className="ad-bar-tip">
                {d.long}: {plural(d.count, 'application')}
              </span>
            </div>
          );
        })}
      </div>
      <div className="ad-bar-labels" aria-hidden="true">
        {days.map((d) => (
          <span key={d.day}>{d.short}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>New applications per day, last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Applications</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.long}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {total > 0 && (
        <p className="ad-note">
          {peak.long} had the most new applications ({peak.count}).
        </p>
      )}
    </section>
  );
}

function Program({ to, icon: Icon, title, stats }: { to: string; icon: LucideIcon; title: string; stats: { label: string; value: number }[] }) {
  return (
    <Link to={to} className="ad-program">
      <span className="ad-program-head">
        <span className="ad-kpi-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        <h3>{title}</h3>
      </span>
      <span className="ad-program-stats">
        {stats.map((s) => (
          <span key={s.label}>
            <b>
              <Num value={s.value} delay={0.2} />
            </b>
            <span>{s.label}</span>
          </span>
        ))}
      </span>
      <span className="ad-program-open">
        Open <ArrowRight size={14} aria-hidden="true" />
      </span>
    </Link>
  );
}

const sumPrograms = (...list: (ProgramCounts | null)[]) =>
  list.reduce<ProgramCounts>(
    (acc, p) => ({ total: acc.total + (p?.total ?? 0), reviewing: acc.reviewing + (p?.reviewing ?? 0), awarded: acc.awarded + (p?.awarded ?? 0) }),
    { total: 0, reviewing: 0, awarded: 0 }
  );

export function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      getAdminDashboard()
        .then((res) => {
          if (!alive) return;
          setData(res.data);
          setFailed(false);
        })
        .catch((err) => {
          console.warn('[AdminDashboard] could not load dashboard numbers', err?.message);
          if (alive) setFailed(true);
        });
    load();
    const id = window.setInterval(load, 60000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  const today = manilaNow().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const firstName = (user?.name || 'Administrator').split(/\s+/)[0];
  const c = data?.counts;
  const tasks = c ? buildTasks(c) : [];
  const weekTotal = data ? data.daily.reduce((n, d) => n + d.count, 0) : 0;
  const scholarships = data ? sumPrograms(data.programs.scholarship, data.programs.renewal) : null;
  const bursary = data?.programs.bursary;
  const workStudy = data?.programs['work-study'];

  return (
    <div className="ad-dash">
      <section className="ad-hero" aria-labelledby="ad-title">
        <span className="ad-date">
          <CalendarDays size={14} aria-hidden="true" /> {today}
        </span>
        <h1 id="ad-title">
          {greeting()}, {firstName}
        </h1>
        <p>Here is what needs your attention across scholarships, bursaries and work-study today.</p>
        <div className="ad-actions">
          <Link className="ad-chip" to="/admin/review-queue">
            <FileSearch size={16} aria-hidden="true" /> Review applications <b>{c?.toReview ?? '–'}</b>
          </Link>
          <Link className="ad-chip" to="/messages">
            <MessagesSquare size={16} aria-hidden="true" /> Live chats waiting <b>{c?.chatsWaiting ?? '–'}</b>
          </Link>
          <Link className="ad-chip" to="/admin/review-queue">
            <FileCheck2 size={16} aria-hidden="true" /> Documents to verify <b>{c?.docsPending ?? '–'}</b>
          </Link>
        </div>
      </section>

      {failed && !data && (
        <p className="ad-alert" role="alert">
          We couldn't load today's numbers. Check your connection; the page will try again in a minute.
        </p>
      )}

      <section aria-labelledby="ad-glance">
        <div className="ad-head">
          <h2 id="ad-glance">Today at a glance</h2>
        </div>
        <div className="ad-kpis" aria-busy={!data}>
          <Kpi to="/admin/review-queue" icon={FileSearch} tone="warn" value={c?.toReview ?? 0} label="Applications to review" trend={data ? `${plural(weekTotal, 'new application')} this week` : 'Loading…'} />
          <Kpi to="/admin/review-queue" icon={FileCheck2} value={c?.docsPending ?? 0} label="Documents to verify" trend="Requirements uploaded by applicants" />
          <Kpi to="/messages" icon={MessagesSquare} tone={c?.chatsWaiting ? 'danger' : undefined} value={c?.chatsWaiting ?? 0} label="Live chats waiting" trend={c?.chatsWaiting ? 'Students are waiting now' : 'No one is waiting'} />
          <Kpi to="/admin/student-registry" icon={ShieldCheck} tone="ok" value={c?.scholars ?? 0} label="Registered scholars" trend={c ? `Across ${plural(c.partners, 'partner school')}` : 'Loading…'} />
        </div>
      </section>

      <div className="ad-split">
        <section className="ad-panel" aria-labelledby="ad-todo">
          <div className="ad-head">
            <div>
              <h2 id="ad-todo">Needs your attention</h2>
              <p>Most urgent first. Open one to act on it.</p>
            </div>
          </div>
          {!data ? (
            <ul className="ad-tasks" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <li key={i} className="ad-task-skeleton" />
              ))}
            </ul>
          ) : tasks.length ? (
            <ul className="ad-tasks">
              {tasks.map((t) => (
                <li key={t.id}>
                  <Link className="ad-task" to={t.to}>
                    <span className="ad-task-icon" aria-hidden="true">
                      <t.icon size={17} />
                    </span>
                    <span className="ad-task-body">
                      <span className="ad-task-title">{t.title}</span>
                      <span className="ad-task-meta">{t.meta}</span>
                    </span>
                    <span className={`ad-pill ad-pill-${t.tone}`}>
                      {t.tone === 'danger' && <span className="ad-pulse" aria-hidden="true" />}
                      {t.tag}
                    </span>
                    <ChevronRight size={16} className="ad-task-arrow" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="ad-empty">
              <span className="ad-kpi-icon is-ok" aria-hidden="true">
                <PartyPopper size={20} />
              </span>
              <b>You're all caught up</b>
              <span>No applications, documents or chats are waiting on you right now.</span>
            </div>
          )}
        </section>

        {data ? (
          <ApplicationsChart daily={data.daily} />
        ) : (
          <section className="ad-panel ad-chart-skeleton" aria-hidden="true" />
        )}
      </div>

      <section aria-labelledby="ad-programs">
        <div className="ad-head">
          <div>
            <h2 id="ad-programs">Programs</h2>
            <p>Every part of EduScholar in one place. Pick one to open it.</p>
          </div>
        </div>
        <div className="ad-programs">
          <Program to="/admin/scholarships" icon={GraduationCap} title="Scholarships" stats={[{ label: 'In review', value: scholarships?.reviewing ?? 0 }, { label: 'Awarded', value: scholarships?.awarded ?? 0 }]} />
          <Program to="/admin/bursaries" icon={HandCoins} title="Bursaries" stats={[{ label: 'In review', value: bursary?.reviewing ?? 0 }, { label: 'Awarded', value: bursary?.awarded ?? 0 }]} />
          <Program to="/admin/work-study" icon={Briefcase} title="Work-study" stats={[{ label: 'In review', value: workStudy?.reviewing ?? 0 }, { label: 'Hours to approve', value: c?.workLogsPending ?? 0 }]} />
          <Program to="/admin/partner-schools" icon={Building2} title="Partner schools & aid" stats={[{ label: 'Partner schools', value: c?.partners ?? 0 }, { label: 'Scholars', value: c?.scholars ?? 0 }]} />
        </div>
      </section>

      <section className="ad-panel" aria-labelledby="ad-activity">
        <div className="ad-head">
          <div>
            <h2 id="ad-activity">Recent activity</h2>
          </div>
          {user?.role === 'system_admin' && <Link to="/admin/system-logs">See system logs</Link>}
        </div>
        {data && data.activity.length ? (
          <ul className="ad-timeline">
            {data.activity.map((a) => (
              <li key={a.id}>
                <b>{a.rationale || humanize(a.action)}</b>
                <span>
                  {[a.actor_id, timeAgo(a.timestamp)].filter(Boolean).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="ad-muted">{data ? 'Nothing has happened yet today.' : 'Loading…'}</p>
        )}
      </section>
    </div>
  );
}
