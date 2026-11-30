import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getSystemNotifications, saveSystemNotifications, mergeNotifications } from '../../utils/systemNotifications';
import { markAllNotificationsRead, markNotificationRead, getMyNotifications } from '../../api/notifications';
import { NotificationDetailModal } from '../notifications/NotificationDetailModal';
import type { AppNotification } from '../../types';
import { badgeLabel } from './types';

/**
 * Top-bar notification bell. Same data behaviour as the previous header (server feed merged with local
 * notifications, refresh on the `qc_new_notification` event, mark one / mark all read, detail modal),
 * presented as a GOVSERVE popover.
 */
export default function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AppNotification | null>(null);
  const [items, setItems] = useState<AppNotification[]>(() => getSystemNotifications(user));
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      const local = getSystemNotifications(user);
      try {
        const res = await getMyNotifications();
        if (alive && Array.isArray(res.data?.notifications)) {
          setItems(mergeNotifications(local, res.data.notifications));
          return;
        }
      } catch {
        // offline or not available: keep the local list
      }
      if (alive) setItems(local);
    };
    refresh();
    window.addEventListener('qc_new_notification', refresh);
    return () => {
      alive = false;
      window.removeEventListener('qc_new_notification', refresh);
    };
  }, [user]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const unread = items.filter((n) => !n.read).length;

  const markAll = async () => {
    const updated = items.map((n) => ({ ...n, read: true }));
    setItems(updated);
    saveSystemNotifications(updated);
    try {
      await markAllNotificationsRead();
    } catch {
      // local state already updated
    }
  };

  const openOne = async (n: AppNotification) => {
    if (!n.read) {
      const updated = items.map((item) => (item.id === n.id ? { ...item, read: true } : item));
      setItems(updated);
      saveSystemNotifications(updated);
      try {
        await markNotificationRead(n.id);
      } catch {
        // local state already updated
      }
    }
    setSelected(n);
    setOpen(false);
  };

  return (
    <div className="topbar-anchor" ref={rootRef}>
      <button
        type="button"
        className="topbar-icon-btn"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        title="Notifications"
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={17} />
        {unread > 0 && <span className="topbar-count">{badgeLabel(unread)}</span>}
      </button>

      {open && (
        <div className="gs-pop" role="dialog" aria-label="Notifications">
          <div className="gs-pop-head">
            <strong>Notifications{unread > 0 ? ` · ${unread} new` : ''}</strong>
            {unread > 0 && (
              <button type="button" className="gs-text-btn" onClick={markAll}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="gs-empty">You're all caught up.</p>
          ) : (
            <div className="gs-notif-list">
              {items.map((n) => (
                <button type="button" key={n.id} className={`gs-notif${n.read ? '' : ' is-unread'}`} onClick={() => openOne(n)}>
                  <span className="gs-notif-meta">
                    <span>{(n as AppNotification & { sender?: string }).sender || 'EduScholar'}</span>
                    <span>{n.date}</span>
                  </span>
                  <span className="gs-notif-title">{n.title}</span>
                  <span className="gs-notif-body">{n.message}</span>
                </button>
              ))}
            </div>
          )}

          <div className="gs-pop-foot">
            <Link to="/notifications" onClick={() => setOpen(false)}>
              Open notification center
            </Link>
          </div>
        </div>
      )}

      <NotificationDetailModal
        notification={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        userRole={user?.role}
      />
    </div>
  );
}
