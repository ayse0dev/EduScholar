import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Search,
  CheckCircle2,
  XCircle,
  UserCheck,
  Send,
  Archive,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../context/AuthContext';
import {
  getLiveChatSessions,
  getLiveChatSession,
  sendLiveChatMessage,
  acceptLiveChatSession,
  updateLiveChatStatus,
  type LiveChatSession,
  type LiveChatMessage,
  type LiveChatStats,
} from '../../api/liveChat';

export const AdminLiveChatDashboard: React.FC = () => {
  const { user } = useAuth();

  const [sessions, setSessions] = useState<LiveChatSession[]>([]);
  const [stats, setStats] = useState<LiveChatStats>({
    active_count: 0,
    waiting_count: 0,
    resolved_count: 0,
    expired_count: 0,
    archived_count: 0,
    total_count: 0,
  });

  const [activeTab, setActiveTab] = useState<'Active' | 'Waiting' | 'Resolved' | 'Expired/Closed'>('Active');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [selectedSession, setSelectedSession] = useState<LiveChatSession | null>(null);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [adminReplyText, setAdminReplyText] = useState('');

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [targetDepartment, setTargetDepartment] = useState('Scholarship Admin');

  const messageListRef = useRef<HTMLDivElement>(null);
  const lastSeenRef = useRef({ session: 0, last: '' });
  const selectedId = selectedSession?.id;

  const fetchSessionsList = async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    try {
      const res = await getLiveChatSessions({ status: activeTab, search: searchTerm });
      if (res.data?.data) {
        setSessions(res.data.data);
      }
      if (res.data?.stats) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.warn('Failed to load live chat sessions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionsList();
    const interval = setInterval(() => fetchSessionsList(true), 5000);
    return () => clearInterval(interval);
  }, [activeTab, searchTerm]);

  const handleSelectSession = async (session: LiveChatSession) => {
    setSelectedSession(session);
    try {
      const res = await getLiveChatSession(session.id);
      if (res.data?.data) {
        setSelectedSession(res.data.data);
        setMessages(res.data.data.messages || []);
      }
    } catch (err) {
      console.warn('Failed to load session details:', err);
    }
  };

  useEffect(() => {
    if (!selectedId) return;
    const interval = setInterval(async () => {
      try {
        const res = await getLiveChatSession(selectedId);
        if (res.data?.data) {
          setSelectedSession(res.data.data);
          setMessages(res.data.data.messages || []);
        }
      } catch (err) {
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedId]);

  useEffect(() => {
    const list = messageListRef.current;
    if (!list || !selectedId) return;
    const tail = messages[messages.length - 1];
    const last = `${messages.length}:${tail?.id ?? ''}`;
    const seen = lastSeenRef.current;
    const switched = seen.session !== selectedId;
    if (!switched && seen.last === last) return;
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 160;
    lastSeenRef.current = { session: selectedId, last };
    if (switched) list.scrollTop = list.scrollHeight;
    else if (nearBottom || tail?.sender_type === 'admin') list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [messages, selectedId]);

  const handleAcceptChat = async (sessionId: number) => {
    try {
      const res = await acceptLiveChatSession(sessionId);
      if (res.data?.success) {
        toast.success(res.data.message || 'Chat accepted!');
        fetchSessionsList();
        if (selectedSession && selectedSession.id === sessionId) {
          handleSelectSession(res.data.data);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to accept chat');
    }
  };

  const handleSendReply = async () => {
    if (!adminReplyText.trim() || !selectedSession) return;

    const textToSend = adminReplyText.trim();
    setAdminReplyText('');

    try {
      const res = await sendLiveChatMessage(selectedSession.id, {
        message: textToSend,
        sender_name: user?.name || 'Officer',
        sender_type: 'admin',
      });

      if (res.data?.data) {
        setMessages((prev) => [...prev, res.data.data]);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send reply');
    }
  };

  const handleMarkResolved = async (sessionId: number) => {
    try {
      const res = await updateLiveChatStatus(sessionId, {
        status: 'Resolved',
        remarks: 'Inquiry addressed and verified by admin officer.',
      });
      if (res.data?.success) {
        toast.success(`Chat session #${res.data.data.session_code} marked as Resolved and archived!`);
        fetchSessionsList();
        if (selectedSession?.id === sessionId) {
          setSelectedSession(res.data.data);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to resolve chat');
    }
  };

  const handleEndChat = async (sessionId: number) => {
    try {
      const res = await updateLiveChatStatus(sessionId, { status: 'Closed' });
      if (res.data?.success) {
        toast.success(`Chat session #${res.data.data.session_code} closed.`);
        fetchSessionsList();
        if (selectedSession?.id === sessionId) {
          setSelectedSession(res.data.data);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to end chat');
    }
  };

  const handleTransferChat = async () => {
    if (!selectedSession) return;
    try {
      const res = await updateLiveChatStatus(selectedSession.id, {
        status: 'Waiting',
        remarks: `Transferred to ${targetDepartment}`,
      });
      if (res.data?.success) {
        toast.success(`Chat session transferred to ${targetDepartment} queue!`);
        setShowTransferModal(false);
        fetchSessionsList();
        setSelectedSession(null);
      }
    } catch (err: any) {
      toast.error('Failed to transfer chat');
    }
  };

  const formatStartedTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return dateStr;
    }
  };

  const filters = [
    { id: 'Active', label: 'Active', count: stats.active_count },
    { id: 'Waiting', label: 'Waiting', count: stats.waiting_count },
    { id: 'Resolved', label: 'Resolved', count: stats.resolved_count },
    { id: 'Expired/Closed', label: 'Closed', count: stats.expired_count },
  ] as const;
  const activeLabel = filters.find((f) => f.id === activeTab)?.label ?? 'Active';

  const statusDot = (status: string) =>
    status === 'Active'
      ? 'bg-[var(--ok)]'
      : status === 'Waiting'
      ? 'bg-[var(--warn)]'
      : status === 'Resolved'
      ? 'bg-[var(--brand)]'
      : 'bg-slate-400';

  const isClosedStatus = (status: string) =>
    status === 'Resolved' || status === 'Expired' || status === 'Closed';

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveTab(f.id)}
              className={`h-9 px-3.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
 activeTab === f.id
 ? 'bg-slate-900 text-white  '
                  : 'text-[var(--ink-soft)]  hover:bg-[var(--surface-3)] '
              }`}
            >
              {f.label}
              <span className={`ml-1.5 text-xs ${activeTab === f.id ? 'opacity-70' : 'text-[var(--ink-soft)]'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 lg:ml-auto lg:w-96">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-soft)]" />
            <input
              type="text"
              placeholder="Search by name, code or concern"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
          <button
            onClick={() => fetchSessionsList()}
            aria-label="Refresh chats"
            title="Refresh"
            className="h-9 w-9 shrink-0 flex items-center justify-center rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5">
          <Card className="bg-[var(--surface)] border-[var(--line)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--line-soft)] text-sm font-semibold text-[var(--ink)] ">
              {activeLabel} chats <span className="font-normal text-[var(--ink-soft)]">· {sessions.length}</span>
            </div>

            <div className="max-h-[560px] overflow-y-auto divide-y divide-[var(--line-soft)] ">
              {sessions.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <MessageSquare className="h-8 w-8 mx-auto text-slate-300 " />
                  <p className="mt-3 text-sm text-[var(--ink-soft)] ">
                    No {activeLabel.toLowerCase()} chats right now.
                  </p>
                </div>
              ) : (
                sessions.map((sess) => (
                  <div
                    key={sess.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectSession(sess)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSelectSession(sess)}
                    className={`px-4 py-3 cursor-pointer transition-colors ${
 selectedSession?.id === sess.id
 ? 'bg-[var(--brand-soft)] '
                        : 'hover:bg-[var(--surface-2)] '
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-sm text-[var(--ink)] truncate">
                        {sess.guest_name}
                      </span>
                      <span className="text-xs text-[var(--ink-soft)] shrink-0">{formatStartedTime(sess.created_at)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-3">
                      <span className="text-xs text-[var(--ink-soft)] truncate">{sess.category}</span>
                      <span className="flex items-center gap-1.5 text-xs text-[var(--ink-soft)] shrink-0">
                        <span className={`h-1.5 w-1.5 rounded-full ${statusDot(sess.status)}`} />
                        {sess.status === 'Waiting' ? `Waiting · #${sess.queue_position}` : sess.status}
                      </span>
                    </div>

                    {sess.status === 'Waiting' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAcceptChat(sess.id);
                        }}
                        leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                        className="w-full mt-2.5 text-xs"
                      >
                        Accept chat
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-7">
          {!selectedSession ? (
            <Card className="bg-[var(--surface)] border-[var(--line)] h-[560px] flex flex-col items-center justify-center text-center px-6">
              <MessageSquare className="h-9 w-9 text-slate-300 " />
              <p className="mt-3 text-sm text-[var(--ink-soft)] ">Select a chat to read and reply.</p>
            </Card>
          ) : (
            <Card className="bg-[var(--surface)] border-[var(--line)] flex flex-col h-[560px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--line-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-[var(--ink)] truncate">
                    {selectedSession.guest_name}
                  </h3>
                  <p className="text-xs text-[var(--ink-soft)] truncate">
                    {selectedSession.category} · {selectedSession.guest_email || 'No email'} · {selectedSession.session_code}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedSession.status === 'Waiting' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAcceptChat(selectedSession.id)}
                      leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                      className="text-xs"
                    >
                      Accept chat
                    </Button>
                  )}

                  {(selectedSession.status === 'Active' || selectedSession.status === 'Waiting') && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setShowTransferModal(true)} className="text-xs">
                        Transfer
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleMarkResolved(selectedSession.id)}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        className="text-xs bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white border-transparent"
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEndChat(selectedSession.id)}
                        leftIcon={<XCircle className="h-3.5 w-3.5 text-[var(--danger)]" />}
                        className="text-xs text-[var(--danger)] border-[color-mix(in_srgb,var(--danger)_30%,transparent)] "
                      >
                        End
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {isClosedStatus(selectedSession.status) && (
                <div className="px-4 py-2 bg-[var(--surface-2)] border-b border-[var(--line-soft)] text-xs text-[var(--ink-soft)] flex items-center gap-2">
                  <Archive className="h-3.5 w-3.5 shrink-0" />
                  Archived for reference.
                </div>
              )}

              <div ref={messageListRef} className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3 bg-[var(--surface-2)] text-sm">
                {messages.map((m) => {
                  const isAdmin = m.sender_type === 'admin';
                  const isSystem = m.sender_type === 'system';

                  if (isSystem) {
                    return (
                      <p key={m.id} className="text-center text-xs text-[var(--ink-soft)]">
                        {m.message}
                      </p>
                    );
                  }

                  return (
                    <div key={m.id} className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                      <span className="text-[11px] text-[var(--ink-soft)] mb-0.5 px-1">{m.sender_name}</span>
                      <div
                        className={`px-3.5 py-2.5 rounded-[var(--gs-radius)] max-w-[85%] leading-relaxed ${
 isAdmin
 ? 'bg-[var(--brand)] text-white rounded-br-md'
                            : 'bg-[var(--surface)]  text-[var(--ink)]  border border-[var(--line)]  rounded-bl-md'
                        }`}
                      >
                        {m.message}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 bg-[var(--surface)] border-t border-[var(--line-soft)] flex items-center gap-2">
                <input
                  type="text"
                  placeholder={
                    selectedSession.status === 'Waiting'
                      ? 'Accept the chat to start replying'
                      : isClosedStatus(selectedSession.status)
                      ? 'This chat is archived'
                      : 'Type your reply'
                  }
                  disabled={selectedSession.status !== 'Active'}
                  value={adminReplyText}
                  onChange={(e) => setAdminReplyText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                  className="flex-1 h-10 px-3.5 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-sm focus:outline-none focus:border-[var(--brand)] disabled:opacity-50"
                />
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleSendReply}
                  disabled={!adminReplyText.trim() || selectedSession.status !== 'Active'}
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  Send
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {showTransferModal && (
        <Modal
          isOpen={showTransferModal}
          onClose={() => setShowTransferModal(false)}
          title="Transfer Live Chat Session"
          description="Re-assign this student inquiry to another support department"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setShowTransferModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleTransferChat} className="font-bold">
                Confirm Transfer
              </Button>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <label className="block font-bold text-[var(--ink)] ">Target Department Queue</label>
            <select
              value={targetDepartment}
              onChange={(e) => setTargetDepartment(e.target.value)}
              className="w-full h-10 px-3 bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs font-medium"
            >
              <option value="Scholarship Admin">Financial Aid & Scholarship Admin</option>
              <option value="City Treasury">City Treasury Payouts</option>
              <option value="Academic Evaluation">Academic Evaluation Unit</option>
              <option value="School Registrars Desk">School Registrars Desk</option>
            </select>
          </div>
        </Modal>
      )}
    </div>
  );
};
