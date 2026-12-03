import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, BellOff, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Info, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getMyNotifications, markNotificationRead } from '../api/notifications';
import { getNotificationDestination, getSystemNotifications, mergeNotifications, saveSystemNotifications } from '../utils/systemNotifications';
import { formatDate } from '../utils/cn';
import type { AppNotification } from '../types';

type Extra = AppNotification & { sender?: string; office?: string };

const TONE: Record<AppNotification['type'], { icon: typeof Info; className: string }> = {
  success: { icon: CheckCircle2, className: 'text-[var(--ok)] bg-[var(--ok-soft)]' },
  warning: { icon: AlertTriangle, className: 'text-[var(--warn)] bg-[var(--warn-soft)]' },
  error: { icon: AlertTriangle, className: 'text-[var(--danger)] bg-[var(--danger-soft)]' },
  info: { icon: Info, className: 'text-[var(--brand)] bg-[var(--brand-soft)]' },
};

const linkTo = (n: AppNotification) => `/notifications/${encodeURIComponent(n.id)}`;

export function NotificationDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>(() => getSystemNotifications(user));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const local = getSystemNotifications(user);
    getMyNotifications()
      .then((res) => (Array.isArray(res.data?.notifications) ? mergeNotifications(local, res.data.notifications) : local))
      .catch(() => local)
      .then((list) => {
        if (!alive) return;
        setItems(list);
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [user]);

  const index = items.findIndex((n) => n.id === id);
  const item = index >= 0 ? (items[index] as Extra) : null;
  const unread = Boolean(item && !item.read);

  useEffect(() => {
    if (!unread) return;
    let alive = true;
    const updated = items.map((n) => (n.id === id ? { ...n, read: true } : n));
    saveSystemNotifications(updated);
    markNotificationRead(id)
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        setItems(updated);
        window.dispatchEvent(new Event('qc_new_notification'));
      });
    return () => {
      alive = false;
    };
  }, [unread, id, items]);

  const back = (
    <Link to="/notifications" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)]">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All notifications
    </Link>
  );

  if (!item) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {back}
        {loaded ? (
          <div className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-10 text-center">
            <BellOff className="h-9 w-9 mx-auto text-[var(--ink-soft)]" aria-hidden="true" />
            <h1 className="m-0 mt-3 text-lg font-bold text-[var(--heading)]">Notification not found</h1>
            <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">It may have been removed. Your other notifications are still in the list.</p>
          </div>
        ) : (
          <div className="h-80 rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] animate-pulse" aria-busy="true" />
        )}
      </div>
    );
  }

  const tone = TONE[item.type] || TONE.info;
  const Icon = tone.icon;
  const dest = getNotificationDestination(item, user?.role);
  const action = dest.actionLabel.replace(/\s*→\s*$/, '');
  const newer = index > 0 ? items[index - 1] : null;
  const older = index < items.length - 1 ? items[index + 1] : null;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {back}

      <article className="rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)] overflow-hidden">
        <header className="p-6 sm:p-8 border-b border-[var(--line-soft)]">
          <div className="flex items-start gap-4">
            <span className={`h-12 w-12 rounded-[var(--gs-radius)] flex items-center justify-center shrink-0 ${tone.className}`}>
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-xs font-bold uppercase tracking-wider text-[var(--brand-dark)]">{item.sender || 'GovServe Education Automated System'}</p>
              <p className="m-0 mt-0.5 text-sm text-[var(--ink-soft)]">{item.office || 'Quezon City Youth Development Office (QCYDO)'}</p>
            </div>
          </div>
          <h1 className="m-0 mt-5 text-[clamp(1.4rem,2.6vw,1.9rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">{item.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--ink-soft)]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <time dateTime={item.created_at || item.date}>{formatDate(item.date || item.created_at || new Date().toISOString())}</time>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ok)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Official notice
            </span>
          </div>
        </header>

        <div className="p-6 sm:p-8">
          <p className="m-0 text-base leading-relaxed text-[var(--ink)] whitespace-pre-line break-words max-w-[68ch]">{item.message}</p>
        </div>

        <footer className="px-6 sm:px-8 py-5 bg-[var(--surface-2)] border-t border-[var(--line-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="m-0 text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">Related page</p>
            <p className="m-0 mt-0.5 text-sm font-semibold text-[var(--heading)]">{dest.contextHint}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(dest.link)}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-[color:var(--on-brand)] text-sm font-bold cursor-pointer"
          >
            {action} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </footer>
      </article>

      {(newer || older) && (
        <nav aria-label="More notifications" className="grid gap-3 sm:grid-cols-2">
          {newer ? (
            <Link to={linkTo(newer)} className="group rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--brand)]">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-soft)]">
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Newer
              </span>
              <span className="block mt-1 text-sm font-semibold text-[var(--heading)] group-hover:text-[var(--brand)] truncate">{newer.title}</span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {older && (
            <Link to={linkTo(older)} className="group rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--brand)] sm:text-right">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-soft)]">
                Older <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="block mt-1 text-sm font-semibold text-[var(--heading)] group-hover:text-[var(--brand)] truncate">{older.title}</span>
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
