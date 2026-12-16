import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ChevronRight, PartyPopper, type LucideIcon } from 'lucide-react';
import { useCountUp, useGrowBars } from './dashMotion';
import { formatNum, humanize, plural, timeAgo, todayLabel, type ActivityItem, type DashTask, type DayPoint, type NumKind, type Tone } from './dashHelpers';

export function Num({ value, delay = 0, kind = 'number' }: { value: number; delay?: number; kind?: NumKind }) {
  const ref = useCountUp(value, delay, kind);
  return <span ref={ref}>{formatNum(value, kind)}</span>;
}

export interface HeroChip {
  to: string;
  icon: LucideIcon;
  label: string;
  count?: number | string;
}

export function DashHero({ title, subtitle, chips }: { title: string; subtitle: string; chips: HeroChip[] }) {
  return (
    <section className="ad-hero" aria-labelledby="ad-title">
      <span className="ad-date">
        <CalendarDays size={14} aria-hidden="true" /> {todayLabel()}
      </span>
      <h1 id="ad-title">{title}</h1>
      <p>{subtitle}</p>
      {chips.length > 0 && (
        <div className="ad-actions">
          {chips.map((c) => (
            <Link key={c.label} className="ad-chip" to={c.to}>
              <c.icon size={16} aria-hidden="true" /> {c.label}
              {c.count !== undefined && <b>{c.count}</b>}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function DashLoadError({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="ad-alert" role="alert">
      We couldn't load today's numbers. Check your connection; the page will try again in a minute.
    </p>
  );
}

export interface KpiProps {
  to: string;
  icon: LucideIcon;
  value: number;
  label: string;
  trend: string;
  tone?: Tone;
  kind?: NumKind;
}

export function Kpi({ to, icon: Icon, value, label, trend, tone, kind }: KpiProps) {
  return (
    <Link to={to} className="ad-kpi">
      <span className={`ad-kpi-icon${tone ? ` is-${tone}` : ''}`} aria-hidden="true">
        <Icon size={18} />
      </span>
      <span className="ad-kpi-value">
        <Num value={value} delay={0.1} kind={kind} />
      </span>
      <span className="ad-kpi-label">{label}</span>
      <span className="ad-kpi-trend">{trend}</span>
    </Link>
  );
}

export function KpiRow({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby="ad-glance">
      <div className="ad-head">
        <h2 id="ad-glance">Today at a glance</h2>
      </div>
      <div className="ad-kpis" aria-busy={loading}>
        {children}
      </div>
    </section>
  );
}

export function PanelError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="ad-empty" role="status">
      <b>This couldn't be loaded</b>
      <span className="text-[0.84rem] text-[var(--ink-soft)] max-w-[36ch]">The server didn't answer. It will try again in a minute.</span>
      {onRetry && (
        <button type="button" className="ad-retry" onClick={onRetry}>
          Try again now
        </button>
      )}
    </div>
  );
}

export function TaskPanel({
  tasks,
  loading,
  emptyText,
  failed = false,
  onRetry,
}: {
  tasks: DashTask[];
  loading: boolean;
  emptyText: string;
  failed?: boolean;
  onRetry?: () => void;
}) {
  return (
    <section className="ad-panel" aria-labelledby="ad-todo">
      <div className="ad-head">
        <div>
          <h2 id="ad-todo">Needs your attention</h2>
          <p>Most urgent first. Open one to act on it.</p>
        </div>
      </div>
      {loading && failed ? (
        <PanelError onRetry={onRetry} />
      ) : loading ? (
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
          <span>{emptyText}</span>
        </div>
      )}
    </section>
  );
}

const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export interface ChartProps {
  title: string;
  series: DayPoint[] | null;
  unit: [string, string];
  kind?: NumKind;
  link?: { to: string; label: string };
  emptyText: string;
  totalText: (total: string) => string;
  peakText: (day: string, value: string) => string;
}

export function WeekChart(props: ChartProps) {
  if (!props.series) return <section className="ad-panel ad-chart-skeleton" aria-hidden="true" />;
  return <WeekChartBody {...props} series={props.series} />;
}

function WeekChartBody({ title, series, unit, kind = 'number', link, emptyText, totalText, peakText }: ChartProps & { series: DayPoint[] }) {
  const days = series.map((d) => {
    const date = new Date(`${d.day}T00:00:00`);
    return { ...d, count: Number(d.count) || 0, short: DAY_SHORT[date.getDay()], long: DAY_LONG[date.getDay()] };
  });
  const ref = useGrowBars<HTMLElement>(days.map((d) => d.count).join(','));
  const max = Math.max(...days.map((d) => d.count), 0) || 1;
  const total = days.reduce((n, d) => n + d.count, 0);
  const peak = days.reduce((a, b) => (b.count > a.count ? b : a), days[0]);
  const peakIsUnique = days.filter((d) => d.count === peak?.count).length === 1;
  const say = (n: number) => (kind === 'number' ? plural(n, unit[0], unit[1]) : `${formatNum(n, kind)} ${n === 1 ? unit[0] : unit[1]}`);

  return (
    <section className="ad-panel" ref={ref} aria-labelledby="ad-chart-title">
      <div className="ad-head">
        <div>
          <h2 id="ad-chart-title">{title}</h2>
          <p>{total ? totalText(say(total)) : emptyText}</p>
        </div>
        {link && <Link to={link.to}>{link.label}</Link>}
      </div>
      <div className="ad-bars" aria-hidden="true">
        {days.map((d) => {
          const h = `${Math.max(d.count ? 6 : 2, Math.round((d.count / max) * 100))}%`;
          return (
            <div key={d.day} className="ad-bar-col" style={{ ['--h' as string]: h }}>
              <span className={`ad-bar${d.count ? '' : ' is-empty'}`} style={{ height: h }} />
              <span className="ad-bar-tip">
                {d.long}: {say(d.count)}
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
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">{unit[1]}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.long}</td>
              <td>{formatNum(d.count, kind)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {total > 0 && peak && peakIsUnique && <p className="ad-note">{peakText(peak.long, formatNum(peak.count, kind))}</p>}
    </section>
  );
}

export interface ProgramStat {
  label: string;
  value: number;
  kind?: NumKind;
}

export function ProgramCard({ to, icon: Icon, title, stats }: { to: string; icon: LucideIcon; title: string; stats: ProgramStat[] }) {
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
              <Num value={s.value} delay={0.2} kind={s.kind} />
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

export function ProgramGrid({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section aria-labelledby="ad-programs">
      <div className="ad-head">
        <div>
          <h2 id="ad-programs">{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className="ad-programs">{children}</div>
    </section>
  );
}

export function ActivityPanel({ items, link, emptyText = 'Nothing has happened yet.' }: { items: ActivityItem[] | null; link?: { to: string; label: string }; emptyText?: string }) {
  return (
    <section className="ad-panel" aria-labelledby="ad-activity">
      <div className="ad-head">
        <div>
          <h2 id="ad-activity">Recent activity</h2>
        </div>
        {link && <Link to={link.to}>{link.label}</Link>}
      </div>
      {items && items.length ? (
        <ul className="ad-timeline">
          {items.map((a) => (
            <li key={a.id}>
              <b>{a.rationale || humanize(a.action)}</b>
              <span>{[a.actor_id, timeAgo(a.timestamp)].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ad-muted">{items ? emptyText : 'Loading…'}</p>
      )}
    </section>
  );
}
