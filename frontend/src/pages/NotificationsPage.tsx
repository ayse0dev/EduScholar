import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Trash2, Sliders, Search, CheckCircle2, DollarSign, Clock, Info, Moon, Mail, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { getSystemNotifications, saveSystemNotifications, mergeNotifications } from '../utils/systemNotifications';
import { markAllNotificationsRead, markNotificationRead, getMyNotifications } from '../api/notifications';
import type { AppNotification } from '../types';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { NotificationDetailModal } from '../components/notifications/NotificationDetailModal';
import { formatDate } from '../utils/cn';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>(() => getSystemNotifications(user));
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  
  const [selectedNotif, setSelectedNotif] = useState<AppNotification | null>(null);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [inAppAlerts, setInAppAlerts] = useState(true);
  const [quietHours, setQuietHours] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const refresh = async () => {
      const localScoped = getSystemNotifications(user);
      try {
        const res = await getMyNotifications();
        if (isMounted && res.data?.notifications && Array.isArray(res.data.notifications)) {
          const merged = mergeNotifications(localScoped, res.data.notifications);
          setNotifications(merged);
          return;
        }
      } catch {
      }
      if (isMounted) {
        setNotifications(localScoped);
      }
    };

    refresh();
    window.addEventListener('qc_new_notification', refresh);
    return () => {
      isMounted = false;
      window.removeEventListener('qc_new_notification', refresh);
    };
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    saveSystemNotifications(updated);
    try {
      await markAllNotificationsRead();
    } catch {
    }
    toast.success('All notifications marked as read');
  };

  const handleToggleRead = async (id: string) => {
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: !n.read } : n));
    setNotifications(updated);
    saveSystemNotifications(updated);
    try {
      await markNotificationRead(id);
    } catch {
    }
  };

  const handleSelectNotification = async (item: AppNotification) => {
    if (!item.read) {
      await handleToggleRead(item.id);
    }
    setSelectedNotif(item);
  };

  const confirmDelete = (id: string) => {
    const updated = notifications.filter((n) => n.id !== id);
    setNotifications(updated);
    saveSystemNotifications(updated);
    setDeleteTargetId(null);
    toast.success('Notification deleted');
  };

  const filteredNotifs = notifications.filter((n) => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || n.message.toLowerCase().includes(searchQuery.toLowerCase());
    const typeStr = ((n as any).type || (n as any).category || '').toString().toLowerCase();
    const titleStr = n.title.toLowerCase();
    
    const matchesCategory =
      activeCategory === 'all' ||
      (activeCategory === 'applications' && (typeStr.includes('application') || titleStr.includes('scholarship'))) ||
      (activeCategory === 'disbursements' && (typeStr.includes('disburse') || titleStr.includes('disburs') || titleStr.includes('gcash'))) ||
      (activeCategory === 'documents' && (titleStr.includes('vault') || titleStr.includes('document') || titleStr.includes('verified'))) ||
      (activeCategory === 'reminders' && (typeStr.includes('deadline') || titleStr.includes('reminder')));

    const matchesRead = readFilter === 'all' || (readFilter === 'unread' && !n.read) || (readFilter === 'read' && n.read);
    return matchesSearch && matchesCategory && matchesRead;
  });

  const getNotificationIcon = (type?: string, title?: string) => {
    const t = (type || title || '').toLowerCase();
    if (t.includes('disburse') || t.includes('payment') || t.includes('gcash')) {
      return <DollarSign className="h-4 w-4 text-[var(--ok)]" />;
    }
    if (t.includes('vault') || t.includes('document') || t.includes('verified')) {
      return <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" />;
    }
    if (t.includes('deadline') || t.includes('reminder')) {
      return <Clock className="h-4 w-4 text-[var(--warn)]" />;
    }
    if (t.includes('approve') || t.includes('scholarship')) {
      return <CheckCircle2 className="h-4 w-4 text-[var(--brand)]" />;
    }
    return <Info className="h-4 w-4 text-[var(--ink-soft)]" />;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Notification Center</h1>
            {unreadCount > 0 && (
              <span className="bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold text-xs px-2.5 py-0.5 rounded-full border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Real-time status updates on scholarship applications, disbursements, document verifications, and deadline reminders.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPreferencesModal(true)}
            leftIcon={<Sliders className="h-4 w-4" />}
          >
            Notification Preferences
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            leftIcon={<CheckCheck className="h-4 w-4" />}
            className="font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20"
          >
            Mark All Read
          </Button>
        </div>
      </div>

      <Card className="bg-[var(--surface)] border-[var(--line)] ">
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--line-soft)] pb-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Updates' },
              { id: 'applications', label: 'Scholarship Status' },
              { id: 'disbursements', label: 'Disbursements' },
              { id: 'documents', label: 'Document Vault' },
              { id: 'reminders', label: 'Deadlines & Reminders' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3.5 py-1.5 rounded-[var(--gs-radius-sm)] text-xs font-semibold transition-all cursor-pointer ${
 activeCategory === tab.id
 ? 'bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] border border-transparent font-bold'
                    : 'bg-[var(--surface)]  text-[var(--ink)]  border border-[var(--line)]  shadow-xs hover:bg-[var(--surface-2)] '
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-soft)]" />
              <input
                type="text"
                placeholder="Search notifications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] shadow-xs placeholder:text-[var(--ink-soft)] font-medium"
              />
            </div>

            <select
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value as any)}
              className="h-9 px-3 text-xs bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] shadow-xs cursor-pointer"
            >
              <option value="all" className=" ">All Statuses</option>
              <option value="unread" className=" ">Unread Only</option>
              <option value="read" className=" ">Read Only</option>
            </select>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="space-y-3">
            {filteredNotifs.length === 0 ? (
              <div className="p-12 text-center text-[var(--ink-soft)]">
                <Bell className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-[var(--ink)] ">No notifications found</p>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">Try selecting a different filter category or search term.</p>
              </div>
            ) : (
              filteredNotifs.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectNotification(item)}
                  className={`p-4 rounded-[var(--gs-radius)] border transition-all flex items-start justify-between gap-4 cursor-pointer hover:border-blue-400 hover:shadow-[var(--shadow-sm)] group ${
 !item.read
 ? 'bg-[var(--brand-soft)]  border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]  shadow-medium'
                      : 'bg-[var(--surface)]  border-[var(--line)]  shadow-[var(--shadow-sm)]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--surface)] border border-[var(--line)] shadow-xs flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                      {getNotificationIcon(item.type, item.title)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[var(--brand-dark)] bg-[var(--brand-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                          {(item as any).sender || 'GovServe Education Automated System'}
                        </span>
                        <span className="text-[0.72rem] text-[var(--ink-soft)] font-medium">
                          {(item as any).office || 'Quezon City Youth Development Office (QCYDO)'}
                        </span>
                        {!item.read && (
                          <span className="bg-rose-500 text-white text-[0.7rem] font-bold px-1.5 py-0.2 rounded-full shadow-xs">
                            NEW
                          </span>
                        )}
                      </div>

                      <h4 className="font-heading font-bold text-sm text-[var(--ink)] pt-0.5 group-hover:text-[var(--brand)] transition-colors">
                        {item.title}
                      </h4>

                      <p className="text-xs text-[var(--ink)] leading-relaxed font-sans whitespace-pre-line pt-0.5">
                        {item.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-[var(--ink-soft)]">
                        <span className="font-medium">{formatDate(item.date || item.created_at || new Date().toISOString())}</span>
                        <span>•</span>
                        <span className="text-[var(--ink-soft)] text-[0.72rem]">Official System Notice</span>
                        <span>•</span>
                        <span className="text-[var(--brand)] font-bold group-hover:underline inline-flex items-center gap-1">
                          Click to view details & open link →
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleRead(item.id);
                      }}
                      title={item.read ? 'Mark as Unread' : 'Mark as Read'}
                      className="p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--brand)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
                    >
                      <CheckCheck className={`h-4 w-4 ${item.read ? 'text-slate-300 ' : 'text-[var(--brand)] font-bold'}`} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTargetId(item.id);
                      }}
                      title="Delete Notification"
                      className="p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {showPreferencesModal && (
        <Modal
          isOpen={showPreferencesModal}
          onClose={() => setShowPreferencesModal(false)}
          title="Notification Delivery Preferences"
          description="Configure in-app, email, and SMS alert channels"
          footer={
            <Button variant="primary" size="sm" onClick={() => { setShowPreferencesModal(false); toast.success('Preferences saved successfully!'); }} className="font-bold">
              Save Preferences
            </Button>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-[var(--brand)] " />
                <div>
                  <p className="font-bold text-[var(--ink)] ">Email Notifications</p>
                  <p className="text-[11px] text-[var(--ink-soft)] ">Receive application & disbursement summaries via email</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="h-4 w-4 rounded text-[var(--brand)] focus:ring-blue-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
              <div className="flex items-center gap-3">
                <MessageSquare className="h-5 w-5 text-[var(--ok)] " />
                <div>
                  <p className="font-bold text-[var(--ink)] ">SMS / Mobile Alerts</p>
                  <p className="text-[11px] text-[var(--ink-soft)] ">Urgent text messages for payment disbursement</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={smsAlerts}
                onChange={(e) => setSmsAlerts(e.target.checked)}
                className="h-4 w-4 rounded text-[var(--brand)] focus:ring-blue-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5 text-[var(--brand)] " />
                <div>
                  <p className="font-bold text-[var(--ink)] ">In-App Push Badges</p>
                  <p className="text-[11px] text-[var(--ink-soft)] ">Live notifications in top header bell</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={inAppAlerts}
                onChange={(e) => setInAppAlerts(e.target.checked)}
                className="h-4 w-4 rounded text-[var(--brand)] focus:ring-blue-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
              <div className="flex items-center gap-3">
                <Moon className="h-5 w-5 text-[var(--ink)] " />
                <div>
                  <p className="font-bold text-[var(--ink)] ">Quiet Hours (10:00 PM – 06:00 AM)</p>
                  <p className="text-[11px] text-[var(--ink-soft)] ">Pause non-essential alerts overnight</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={quietHours}
                onChange={(e) => setQuietHours(e.target.checked)}
                className="h-4 w-4 rounded text-[var(--brand)] focus:ring-blue-600 cursor-pointer"
              />
            </div>
          </div>
        </Modal>
      )}

      {deleteTargetId && (
        <Modal
          isOpen={!!deleteTargetId}
          onClose={() => setDeleteTargetId(null)}
          title="Delete Notification"
          description="Are you sure you want to delete this notification item?"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDeleteTargetId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" size="sm" onClick={() => confirmDelete(deleteTargetId)} className="font-bold">
                Delete Notification
              </Button>
            </>
          }
        >
          <div className="p-3 bg-[var(--surface-2)] rounded-[var(--gs-radius-sm)] text-xs text-[var(--ink-soft)] border border-[var(--line)] ">
            This item will be permanently removed from your Notification Center.
          </div>
        </Modal>
      )}

      <NotificationDetailModal
        notification={selectedNotif}
        isOpen={Boolean(selectedNotif)}
        onClose={() => setSelectedNotif(null)}
        userRole={user?.role}
      />
    </div>
  );
};
