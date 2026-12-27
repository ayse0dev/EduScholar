import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Search,
  Megaphone,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  MessageSquare,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import { formatDate } from '../utils/cn';
import {
  getAnnouncements,
  createAnnouncement,
  getConversations,
  getMessages,
  sendMessage,
  type AnnouncementItem,
  type AnnouncementProgram,
  type ConversationThread,
  type ChatMessageItem,
} from '../api/communication';
import { getFacebookStatus } from '../api/newsroom';
import { AdminLiveChatDashboard } from '../components/admin/AdminLiveChatDashboard';

export const getPhilippineTimeInfo = () => {
  const now = new Date();
  const manilaParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const hour = parseInt(manilaParts.find((p) => p.type === 'hour')?.value || '0', 10);
  const minute = parseInt(manilaParts.find((p) => p.type === 'minute')?.value || '0', 10);
  const second = parseInt(manilaParts.find((p) => p.type === 'second')?.value || '0', 10);

  const isOpen = hour >= 8 && hour < 17;

  const formattedTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  return {
    isOpen,
    hour,
    minute,
    second,
    formattedTime,
    timeZoneText: 'PHT (Asia/Manila, UTC+8)',
  };
};

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const { subscribeToTable, isConnected } = useWebSocket();
  const isAdminOrStaff = user?.role !== 'student';

  const [phtInfo, setPhtInfo] = useState(getPhilippineTimeInfo());

  useEffect(() => {
    const timer = setInterval(() => {
      setPhtInfo(getPhilippineTimeInfo());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [showAnnouncements, setShowAnnouncements] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [targetGroup, setTargetGroup] = useState('All Students');
  const [priority, setPriority] = useState<'normal' | 'high' | 'urgent'>('normal');
  const [annProgram, setAnnProgram] = useState<AnnouncementProgram>('General');
  const [annMessage, setAnnMessage] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [fbEnabled, setFbEnabled] = useState(false);
  const [shareFb, setShareFb] = useState(false);

  useEffect(() => {
    if (!showBulkModal) return;
    let alive = true;
    getFacebookStatus()
      .then((res) => {
        if (alive) setFbEnabled(Boolean(res.data.enabled));
      })
      .catch((err) => console.warn('[Messages] Facebook status unavailable', err?.message));
    return () => {
      alive = false;
    };
  }, [showBulkModal]);

  const [mainTab, setMainTab] = useState<'live_dashboard' | 'direct_chat'>(isAdminOrStaff ? 'live_dashboard' : 'direct_chat');
  const [conversations, setConversations] = useState<ConversationThread[]>([]);
  const [selectedConv, setSelectedConv] = useState<ConversationThread | null>(null);
  const selectedConvRef = useRef<ConversationThread | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'active'>('all');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const messageListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    selectedConvRef.current = selectedConv;
  }, [selectedConv]);

  const scrollToBottom = () => {
    const list = messageListRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadAnnouncements = async () => {
    try {
      const res = await getAnnouncements();
      if (res.data?.data) {
        setAnnouncements(res.data.data);
      }
    } catch (err) {
      console.warn('Failed to load announcements:', err);
    }
  };

  const loadConversations = async (autoSelectFirst = false) => {
    try {
      const res = await getConversations();
      const threads = res.data?.data || [];
      setConversations(threads);
      if (threads.length > 0) {
        if (autoSelectFirst || !selectedConv) {
          setSelectedConv(threads[0]);
        } else {
          const updated = threads.find((c) => c.conversation_id === selectedConv.conversation_id);
          if (updated) setSelectedConv(updated);
        }
      }
    } catch (err) {
      console.warn('Failed to load conversations:', err);
    }
  };

  const loadMessagesForSelected = async (convId: string) => {
    setIsLoadingMessages(true);
    try {
      const res = await getMessages(convId);
      if (res.data?.data && res.data.data.length > 0) {
        setMessages(res.data.data);
      } else {
        setMessages([
          {
            id: 1,
            conversation_id: convId,
            sender_id: 99,
            sender_name: selectedConv?.participant_name || 'Helpdesk Counselor',
            sender_role: selectedConv?.participant_role || 'staff',
            message: 'Welcome to the official Quezon City Scholarship live support desk. Operating hours are 8:00 AM to 5:00 PM Philippine Time.',
            is_read: true,
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to load chat messages:', err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
    loadConversations(true);
  }, [user]);

  useEffect(() => {
    if (selectedConv) {
      loadMessagesForSelected(selectedConv.conversation_id);
    }
  }, [selectedConv?.conversation_id]);

  useEffect(() => {
    const unsubscribe = subscribeToTable('chat_messages', (event) => {
      if (event.action === 'INSERT' && event.record) {
        const incomingMsg = event.record as ChatMessageItem;
        
        if (selectedConvRef.current && incomingMsg.conversation_id === selectedConvRef.current.conversation_id) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === incomingMsg.id)) return prev;
            return [...prev, incomingMsg];
          });
        }

        setConversations((prev) =>
          prev.map((c) => {
            if (c.conversation_id === incomingMsg.conversation_id) {
              return {
                ...c,
                last_message: incomingMsg.message,
                last_message_time: incomingMsg.created_at,
                unread_count:
                  c.conversation_id !== selectedConvRef.current?.conversation_id &&
                  String(incomingMsg.sender_id) !== String(user?.id)
                    ? (c.unread_count || 0) + 1
                    : 0,
              };
            }
            return c;
          })
        );
      }
    });

    return () => {
      unsubscribe();
    };
  }, [subscribeToTable, user?.id]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedConv) {
        getMessages(selectedConv.conversation_id)
          .then((res) => {
            if (res.data?.data && res.data.data.length !== messages.length) {
              setMessages(res.data.data);
            }
          })
          .catch(() => {});
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [selectedConv?.conversation_id, messages.length]);

  const handleSendDirectMessage = async () => {
    if (!messageInput.trim() || !selectedConv || isSending) return;

    if (!phtInfo.isOpen && !isAdminOrStaff) {
      toast.error('Live Support Desk is closed. Operating hours are 8:00 AM to 5:00 PM (Philippine Time).');
      return;
    }

    const currentText = messageInput.trim();
    setMessageInput('');
    setIsSending(true);

    const optimisticMsg: ChatMessageItem = {
      id: Date.now(),
      conversation_id: selectedConv.conversation_id,
      sender_id: user?.id ? Number(user.id) : 0,
      sender_name: user?.name || 'You',
      sender_role: (user?.role as any) || 'student',
      message: currentText,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await sendMessage({
        conversation_id: selectedConv.conversation_id,
        message: currentText,
        recipient_id: selectedConv.participant_id,
      });

      if (res && res.data) {
        setMessages((prev) =>
          prev.map((m) => (m.id === optimisticMsg.id ? res.data.data : m))
        );
      }
      loadConversations(false);
    } catch (err: any) {
      console.error('Failed to send message:', err);
      const errDetail = err?.response?.data?.message || 'Could not send message. Please try again.';
      toast.error(errDetail);
    } finally {
      setIsSending(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) {
      toast.error('Please enter announcement title and message content');
      return;
    }

    setIsBroadcasting(true);
    try {
      const res = await createAnnouncement({
        title: annTitle.trim(),
        target_group: targetGroup,
        message: annMessage.trim(),
        priority: priority,
        program: annProgram,
        sent_by: `${user?.name || 'Admin'} (QCYDO Desk)`,
        share_facebook: fbEnabled && shareFb,
      });

      if (res.data) {
        const fb = res.data.data;
        if (fbEnabled && shareFb && fb?.facebook_error) {
          toast.warning(`Announcement sent, but Facebook did not accept it: ${fb.facebook_error}`, { duration: 10000 });
        } else {
          toast.success(fbEnabled && shareFb ? `Announcement broadcasted to ${targetGroup} and posted on Facebook!` : `Announcement broadcasted to ${targetGroup}!`);
        }
        setShareFb(false);
        setShowBulkModal(false);
        setAnnTitle('');
        setAnnMessage('');
        setPriority('normal');
        setAnnProgram('General');
        loadAnnouncements();
      }
    } catch (err) {
      console.error('Failed to broadcast announcement:', err);
      toast.error('Failed to broadcast announcement');
    } finally {
      setIsBroadcasting(false);
    }
  };

  const isScholarshipAdmin = user?.role === 'admin' || user?.role === 'system_admin';
  const isTreasury = user?.role === 'treasury';
  const isSupervisor = user?.role === 'supervisor';
  const isSchoolCoordinator = user?.role === 'school_coordinator';

  const getBackNav = () => {
    switch (user?.role) {
      case 'student':
        return { label: 'Student Dashboard', path: '/dashboard' };
      case 'school_coordinator':
        return { label: 'Coordinator Portal', path: '/school/portal' };
      case 'admin':
      case 'system_admin':
        return { label: 'Admin Dashboard', path: '/admin/dashboard' };
      case 'supervisor':
        return { label: 'Supervisor Portal', path: '/supervisor/evaluations' };
      case 'treasury':
        return { label: 'Treasury Portal', path: '/treasury/budget' };
      default:
        return { label: 'E-SCHOLAR Hub', path: '/e-scholar' };
    }
  };
  const backNav = getBackNav();

  const filteredConversations = conversations.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.participant_name.toLowerCase().includes(q) ||
      (c.student_id && c.student_id.toLowerCase().includes(q)) ||
      c.last_message.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (activeTabFilter === 'active') {
      return c.unread_count > 0 || c.status?.toLowerCase().includes('active');
    }

    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-xs text-[var(--ink-soft)] ">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${phtInfo.isOpen ? 'bg-[var(--ok)]' : 'bg-rose-500'}`} />
          <span className="font-semibold text-[var(--ink)] ">
            {phtInfo.isOpen ? 'Live chat is open' : 'Live chat is closed'}
          </span>
          <span>
            {phtInfo.isOpen ? 'until 5:00 PM' : 'reopens 8:00 AM'} · {phtInfo.formattedTime} PHT
          </span>
        </div>
        <span className="flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-[var(--ok)]' : 'bg-[var(--warn)]'}`} />
          {isConnected ? 'Connected' : 'Connecting…'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={backNav.path}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-soft)] hover:text-[var(--brand)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {backNav.label}
          </Link>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
            {isTreasury
              ? 'Treasury communications'
              : isSupervisor
              ? 'Supervisor communications'
              : isSchoolCoordinator
              ? 'School coordinator communications'
              : isScholarshipAdmin
              ? 'Live support'
              : 'Help desk'}
          </h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            {isTreasury
              ? 'Coordinate with scholarship administration and school bursars on drawdowns and reconciliations.'
              : isSupervisor
              ? 'Coordinate with scholarship administration and school registrars.'
              : isSchoolCoordinator
              ? 'Coordinate with scholarship administration and City Treasury on masterlists and billing.'
              : isScholarshipAdmin
              ? 'Answer student chats and post announcements.'
              : 'Chat with the Quezon City scholarship helpdesk.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isScholarshipAdmin && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowBulkModal(true)}
              className="bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-xs"
              leftIcon={<Megaphone className="h-4 w-4" />}
            >
              Post announcement
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadAnnouncements();
              loadConversations();
            }}
            leftIcon={<RefreshCw className="h-3.5 w-3.5 text-[var(--ink-soft)]" />}
            className="text-xs cursor-pointer"
          >
            Refresh
          </Button>
        </div>
      </div>

      {isAdminOrStaff && (
        <div className="flex gap-6 border-b border-[var(--line)] text-sm">
          <button
            onClick={() => setMainTab('live_dashboard')}
            className={`pb-2.5 -mb-px border-b-2 font-medium transition-colors cursor-pointer ${
 mainTab === 'live_dashboard'
                ? 'border-[var(--brand)] text-[var(--ink)] '
                : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]  '
            }`}
          >
            Live chats
          </button>
          <button
            onClick={() => setMainTab('direct_chat')}
            className={`pb-2.5 -mb-px border-b-2 font-medium transition-colors cursor-pointer ${
 mainTab === 'direct_chat'
                ? 'border-[var(--brand)] text-[var(--ink)] '
                : 'border-transparent text-[var(--ink-soft)] hover:text-[var(--ink)]  '
            }`}
          >
            Channels &amp; announcements
          </button>
        </div>
      )}

      {mainTab === 'live_dashboard' && isAdminOrStaff ? (
        <AdminLiveChatDashboard />
      ) : (
        <>
      <Card className="border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[color-mix(in_srgb,var(--brand)_7%,var(--surface))] ">
        <CardHeader className="flex flex-row items-center justify-between pb-3 cursor-pointer" onClick={() => setShowAnnouncements(!showAnnouncements)}>
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-[var(--gs-radius-sm)] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <Megaphone className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-[var(--heading)] flex items-center gap-2">
                Citywide Scholarship Announcements & Advisories
                <Badge variant="primary" size="sm" className="text-[0.72rem]">
                  {announcements.length} Active
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs text-[var(--ink-soft)] ">
                Official notices regarding payouts, evaluation updates, and renewal cycles
              </CardDescription>
            </div>
          </div>
          <button className="text-[var(--ink-soft)] hover:text-[var(--ink-soft)] p-1">
            {showAnnouncements ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </CardHeader>

        {showAnnouncements && (
          <CardContent className="pt-0 border-t border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
            {announcements.length === 0 ? (
              <p className="text-xs text-[var(--ink-soft)] py-3 text-center">No active announcements currently posted.</p>
            ) : (
              <div className="space-y-3 pt-3">
                {announcements.map((anc) => (
                  <div
                    key={anc.id}
                    className="p-3 rounded-[var(--gs-radius)] bg-[var(--surface)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] space-y-1.5 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--brand-dark)] ">
                          {anc.announcement_code}
                        </span>
                        <h4 className="font-bold text-sm text-[var(--ink)] ">{anc.title}</h4>
                        {anc.priority === 'urgent' && (
                          <Badge variant="destructive" size="sm">
                            Urgent
                          </Badge>
                        )}
                        {anc.priority === 'high' && (
                          <Badge variant="warning" size="sm">
                            Priority
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-[var(--brand-dark)] bg-[var(--brand-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                        To: {anc.target_group}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-soft)] leading-relaxed font-medium">{anc.message}</p>
                    <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--ink-soft)] font-medium">
                      <span>Sent by: {anc.sent_by}</span>
                      <span>{formatDate(anc.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      <div className="grid grid-cols-1 grid-rows-[380px_540px] md:grid-cols-3 md:grid-rows-1 gap-6 md:h-[580px]">
        <Card className="min-h-0 p-3.5 space-y-3 flex flex-col border border-[var(--line)] bg-[var(--surface)] ">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
              {isTreasury
                ? 'Treasury Hotlines'
                : isSupervisor
                ? 'Supervisor Hotlines'
                : isSchoolCoordinator
                ? 'Institutional Hotlines'
                : isScholarshipAdmin
                ? 'Live Student Inquiries'
                : 'Live Support Desks'}
            </span>
            <Badge variant="primary" size="sm">
              {conversations.length} Desks
            </Badge>
          </div>

          <div className="flex items-center gap-1 bg-[var(--surface-3)] p-1 rounded-[var(--gs-radius-sm)] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setActiveTabFilter('all')}
              className={`flex-1 py-1 rounded-lg transition-all ${
 activeTabFilter === 'all'
                  ? 'bg-[var(--surface)]  text-[var(--brand)]  shadow-xs'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)] '
              }`}
            >
              All Channels
            </button>
            <button
              type="button"
              onClick={() => setActiveTabFilter('active')}
              className={`flex-1 py-1 rounded-lg transition-all ${
 activeTabFilter === 'active'
                  ? 'bg-[var(--surface)]  text-[var(--ok)]  shadow-xs'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)] '
              }`}
            >
              Active
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--ink-soft)]" />
            <input
              id="messages-search-query"
              name="searchQuery"
              type="text"
              placeholder={isScholarshipAdmin ? 'Search student name or ID...' : 'Search channels & messages...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium placeholder:text-[var(--ink-soft)]"
            />
          </div>

          <div className="space-y-1.5 flex-1 min-h-0 overflow-y-auto pr-1">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--ink-soft)] space-y-2">
                <MessageSquare className="h-6 w-6 mx-auto text-slate-300 opacity-60" />
                <p>No communication channels match your search.</p>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = selectedConv?.conversation_id === c.conversation_id;

                return (
                  <div
                    key={c.conversation_id}
                    onClick={() => {
                      setSelectedConv(c);
                      loadMessagesForSelected(c.conversation_id);
                    }}
                    className={`p-3 rounded-[var(--gs-radius)] flex items-center gap-3 cursor-pointer transition-all border ${
 isSelected
 ? 'bg-[var(--brand-soft)]  border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]  shadow-xs'
                        : 'hover:bg-[var(--surface-2)]  border-transparent text-[var(--ink-soft)] '
                    }`}
                  >
                    <div
                      className={`h-9 w-9 rounded-full font-bold flex items-center justify-center text-xs shrink-0 ${
 isSelected
 ? 'bg-[var(--brand)] text-white shadow-xs'
                          : 'bg-slate-200  text-[var(--ink)] '
                      }`}
                    >
                      {c.avatar}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-0.5">
                        <p
                          className={`text-xs font-bold truncate ${
 isSelected ? 'text-[var(--heading)] ' : 'text-[var(--ink)] '
                          }`}
                        >
                          {c.participant_name}
                        </p>
                        {c.unread_count > 0 && (
                          <span className="bg-rose-500 text-white text-[0.72rem] font-bold px-1.5 py-0.2 rounded-full">
                            {c.unread_count}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        {c.academic_status && (
                          <Badge
                            variant={c.status_badge_variant === 'danger' ? 'destructive' : (c.status_badge_variant as any) || 'outline'}
                            size="sm"
                            className="text-[0.7rem] py-0 px-1.5"
                          >
                            {c.academic_status}
                          </Badge>
                        )}
                        {c.student_id && (
                          <span className="text-[0.72rem] font-mono font-bold text-[var(--brand)] ">
                            Ref: {c.student_id}
                          </span>
                        )}
                        <span className="text-[0.72rem] text-[var(--ink-soft)] font-medium truncate">
                          {c.participant_role}
                        </span>
                      </div>

                      <p className="text-[11px] text-[var(--ink-soft)] truncate font-medium">
                        {c.last_message}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card className="md:col-span-2 min-h-0 p-4 flex flex-col justify-between border border-[var(--line)] bg-[var(--surface)] ">
          <div className="border-b border-[var(--line-soft)] pb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-full font-bold flex items-center justify-center text-sm shadow-xs shrink-0 bg-[var(--brand)] text-white">
                {selectedConv?.avatar || 'FA'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm text-[var(--ink)] truncate">
                    {selectedConv?.participant_name || 'Financial Aid Desk'}
                  </h3>
                  {selectedConv?.academic_status && (
                    <Badge variant="primary" size="sm" className="text-[0.72rem]">
                      {selectedConv.academic_status}
                    </Badge>
                  )}
                </div>
                <p className="text-[0.72rem] text-[var(--ink-soft)] font-medium flex items-center gap-1.5 mt-0.5 truncate">
                  {phtInfo.isOpen ? (
                    <>
                      <span className="h-2 w-2 rounded-full bg-[var(--ok)] inline-block animate-pulse" />
                      <span className="font-semibold text-[var(--ok)] ">
                        Live Desk Online (8:00 AM – 5:00 PM PHT)
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="h-2 w-2 rounded-full bg-rose-500 inline-block" />
                      <span className="font-semibold text-[var(--danger)] ">
                        Desk Closed (Reopens 8:00 AM PHT)
                      </span>
                    </>
                  )}
                  <span className="text-slate-300">•</span>
                  <span>{selectedConv?.participant_role || 'Support Counselor'}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedConv?.student_id && (
                <Badge
                  variant="outline"
                  size="sm"
                  className="font-mono font-bold text-[0.72rem] hidden sm:inline-flex bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--brand-dark)] "
                >
                  Ref ID: {selectedConv.student_id}
                </Badge>
              )}
            </div>
          </div>

          {!phtInfo.isOpen && !isAdminOrStaff && (
            <div className="p-3 my-2 rounded-[var(--gs-radius-sm)] bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] flex items-start gap-2.5 text-[var(--ink)] text-xs shadow-xs">
              <div className="p-1 rounded-md bg-[var(--danger-soft)] text-[var(--danger)] font-bold shrink-0 mt-0.5">
                <Clock className="h-3.5 w-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap font-bold">
                  <span>🛑 Live Support Desk is currently CLOSED</span>
                  <span className="font-mono text-[0.72rem] bg-white/80 px-2 py-0.5 rounded border border-rose-300 ">
                    Current Time: {phtInfo.formattedTime} PHT
                  </span>
                </div>
                <p className="text-[11px] mt-0.5 text-rose-800/90 leading-relaxed font-medium">
                  Live support counselors are available from <strong>8:00 AM to 5:00 PM (Philippine Standard Time, UTC+8)</strong>. Chat channels will automatically reopen at <strong>8:00 AM PHT</strong>.
                </p>
              </div>
            </div>
          )}

          <div ref={messageListRef} className="flex-1 min-h-0 p-3 space-y-3 overflow-y-auto text-xs my-2">
            {isLoadingMessages ? (
              <div className="flex items-center justify-center h-full text-[var(--ink-soft)] font-medium text-xs">
                Loading messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-[var(--ink-soft)] text-xs text-center space-y-1">
                <ShieldCheck className="h-8 w-8 text-slate-300 opacity-60" />
                <p className="font-semibold text-[var(--ink-soft)] ">
                  Official Quezon City Scholarship Live Desk
                </p>
                <p className="text-[11px]">Send a message to inquire about grant applications, disbursements, or program policies.</p>
              </div>
            ) : (
              messages.map((c) => {
                const isMe = String(c.sender_id) === String(user?.id);
                const isSystem = c.sender_role === 'system';

                if (isSystem) {
                  return (
                    <div key={c.id} className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-[11px] font-medium text-[var(--ink)] text-center my-1">
                      <p className="whitespace-pre-line">{c.message}</p>
                    </div>
                  );
                }

                const displayName = c.sender_name && c.sender_name !== 'Staff' 
                  ? c.sender_name 
                  : (c.sender_role === 'student' ? 'Student Applicant' : 'QCYDO Admin Desk');

                return (
                  <div
                    key={c.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-0.5`}
                  >
                    <span className="text-[0.7rem] text-[var(--ink-soft)] px-1 font-medium">
                      {displayName} • {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div
                      className={`p-3 rounded-[var(--gs-radius)] max-w-sm font-medium leading-relaxed shadow-xs whitespace-pre-line ${
 isMe
 ? 'bg-[var(--brand)] text-white rounded-tr-none'
                          : 'bg-[var(--surface-3)]  text-[var(--ink)]  border border-[var(--line)]  rounded-tl-none'
                      }`}
                    >
                      {c.message}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-2 border-t border-[var(--line-soft)] flex gap-2">
            <input
              id="messages-live-chat-input"
              name="messageInput"
              type="text"
              disabled={!phtInfo.isOpen && !isAdminOrStaff}
              placeholder={
                !phtInfo.isOpen && !isAdminOrStaff
                  ? 'Live Support Desk is closed (Hours: 8:00 AM - 5:00 PM PHT). Reopens at 8:00 AM.'
                  : isAdminOrStaff
                  ? `Reply to ${selectedConv?.participant_name || 'student'}...`
                  : 'Type your message or inquiry to the counselor...'
              }
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                (phtInfo.isOpen || isAdminOrStaff) &&
                handleSendDirectMessage()
              }
              className="flex-1 h-10 px-3.5 text-xs rounded-[var(--gs-radius-sm)] border font-medium placeholder:text-[var(--ink-soft)] bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink)] focus:outline-none focus:border-[var(--brand)] disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={handleSendDirectMessage}
              disabled={isSending || !messageInput.trim() || (!phtInfo.isOpen && !isAdminOrStaff)}
              leftIcon={<Send className="h-3.5 w-3.5" />}
              className="font-bold bg-[var(--brand)] text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Send
            </Button>
          </div>
        </Card>
      </div>
      </>
      )}

      {showBulkModal && (
        <Modal
          isOpen={showBulkModal}
          onClose={() => setShowBulkModal(false)}
          title="Broadcast City-Wide Bulk Announcement"
          maxWidth="lg"
        >
          <form onSubmit={handleCreateAnnouncement} className="space-y-3.5 text-xs">
            <div className="p-3 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius-sm)] text-[var(--heading)] ">
              <span className="font-bold block mb-0.5">Campus-Wide Financial Aid Dispatch</span>
              <p className="text-[11px] leading-relaxed">
                Broadcasting this announcement will post it to the live System Announcements board and immediately dispatch
                in-app notifications to all targeted scholar accounts.
              </p>
            </div>

            <div>
              <label htmlFor="announcement-title-input" className="font-bold text-[var(--ink)] block mb-1">Announcement Title:</label>
              <input
                id="announcement-title-input"
                name="annTitle"
                type="text"
                placeholder="e.g. Schedule of 1st Semester Allowance Disbursement..."
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-semibold placeholder:text-[var(--ink-soft)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="announcement-target-group-select" className="font-bold text-[var(--ink)] block mb-1">Target Audience:</label>
                <select
                  id="announcement-target-group-select"
                  name="targetGroup"
                  value={targetGroup}
                  onChange={(e) => setTargetGroup(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-semibold"
                >
                  <option value="All Students" className=" ">All Students & Applicants</option>
                  <option value="All Qualified Scholars" className=" ">All Qualified Active Scholars</option>
                  <option value="Senior High School" className=" ">Senior High School Level (SHS)</option>
                  <option value="Tertiary College" className=" ">Tertiary College Undergraduates</option>
                  <option value="Pending Applicants" className=" ">Pending Review Applicants</option>
                </select>
              </div>

              <div>
                <label htmlFor="announcement-priority-select" className="font-bold text-[var(--ink)] block mb-1">Broadcast Priority:</label>
                <select
                  id="announcement-priority-select"
                  name="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-semibold"
                >
                  <option value="normal" className=" ">Normal Announcement</option>
                  <option value="high" className=" ">High Priority</option>
                  <option value="urgent" className=" ">Urgent Notice (Red Alert)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="announcement-program-select" className="font-bold text-[var(--ink)] block mb-1">Program:</label>
                <select
                  id="announcement-program-select"
                  name="program"
                  value={annProgram}
                  onChange={(e) => setAnnProgram(e.target.value as AnnouncementProgram)}
                  className="w-full h-10 px-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-semibold"
                >
                  <option value="General">General (all programs)</option>
                  <option value="Scholarship">Scholarships</option>
                  <option value="Bursary">Bursaries</option>
                  <option value="Work-Study">Work-study</option>
                </select>
                <p className="m-0 mt-1 text-[11px] text-[var(--ink-soft)]">Students see this on their dashboard under the matching program, with that program's picture.</p>
              </div>
            </div>

            <div>
              <label htmlFor="announcement-body-textarea" className="font-bold text-[var(--ink)] block mb-1">Announcement Body:</label>
              <textarea
                id="announcement-body-textarea"
                name="annMessage"
                rows={4}
                placeholder="Write the official notification message for scholars..."
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                className="w-full p-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] font-medium placeholder:text-[var(--ink-soft)]"
              />
            </div>

            {fbEnabled && (
              <label className="flex items-start gap-2 text-xs text-[var(--ink)] cursor-pointer">
                <input type="checkbox" checked={shareFb} onChange={(e) => setShareFb(e.target.checked)} className="mt-0.5" />
                <span>
                  <span className="font-bold">Also post to the office Facebook Page</span>
                  <span className="block text-[11px] text-[var(--ink-soft)]">Only tick this for news meant for the public. It will be visible to everyone.</span>
                </span>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--line-soft)] ">
              <Button variant="outline" size="sm" type="button" onClick={() => setShowBulkModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                disabled={isBroadcasting}
                leftIcon={<Megaphone className="h-4 w-4" />}
                className="font-bold bg-[var(--brand)] text-white"
              >
                {isBroadcasting ? 'Broadcasting...' : 'Broadcast to Scholars'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default MessagesPage;
