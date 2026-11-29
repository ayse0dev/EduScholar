// frontend/src/components/admin/AdminLiveChatDashboard.tsx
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

  // Sessions & Stats State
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

  // Selected Session for Live Conversation Modal / Drawer
  const [selectedSession, setSelectedSession] = useState<LiveChatSession | null>(null);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [adminReplyText, setAdminReplyText] = useState('');

  // Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [targetDepartment, setTargetDepartment] = useState('Scholarship Admin');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchSessionsList = async () => {
    setIsLoading(true);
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
    const interval = setInterval(fetchSessionsList, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, [activeTab, searchTerm]);

  // Load detailed messages when a session card is clicked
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

  // Poll current open chat messages every 3s
  useEffect(() => {
    if (!selectedSession) return;
    const interval = setInterval(async () => {
      try {
        const res = await getLiveChatSession(selectedSession.id);
        if (res.data?.data) {
          setSelectedSession(res.data.data);
          setMessages(res.data.data.messages || []);
        }
      } catch (err) {
        // ignore
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Admin Action: Accept Chat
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

  // Admin Action: Reply Message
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

  // Admin Action: Mark as Resolved (Active -> Resolved -> Archived)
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

  // Admin Action: End Chat (Active -> Closed/Expired)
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

  // Admin Action: Transfer Chat (Optional)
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
      ? 'bg-emerald-500'
      : status === 'Waiting'
      ? 'bg-amber-500'
      : status === 'Resolved'
      ? 'bg-blue-500'
      : 'bg-slate-400';

  const isClosedStatus = (status: string) =>
    status === 'Resolved' || status === 'Expired' || status === 'Closed';

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* One quiet row: filters on the left, search + refresh on the right */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveTab(f.id)}
              className={`h-9 px-3.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                activeTab === f.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {f.label}
              <span className={`ml-1.5 text-xs ${activeTab === f.id ? 'opacity-70' : 'text-slate-400'}`}>
                {f.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 lg:ml-auto lg:w-96">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, code or concern"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>
          <button
            onClick={fetchSessionsList}
            aria-label="Refresh chats"
            title="Refresh"
            className="h-9 w-9 shrink-0 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Queue (left) + conversation (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Chat list */}
        <div className="lg:col-span-5">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {activeLabel} chats <span className="font-normal text-slate-400">· {sessions.length}</span>
            </div>

            <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {sessions.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <MessageSquare className="h-8 w-8 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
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
                        ? 'bg-blue-50 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {sess.guest_name}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">{formatStartedTime(sess.created_at)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{sess.category}</span>
                      <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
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

        {/* Conversation */}
        <div className="lg:col-span-7">
          {!selectedSession ? (
            <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 h-[560px] flex flex-col items-center justify-center text-center px-6">
              <MessageSquare className="h-9 w-9 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Select a chat to read and reply.</p>
            </Card>
          ) : (
            <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex flex-col h-[560px] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {selectedSession.guest_name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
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
                        className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white border-transparent"
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEndChat(selectedSession.id)}
                        leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-500" />}
                        className="text-xs text-rose-600 border-rose-200 dark:border-rose-900"
                      >
                        End
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {isClosedStatus(selectedSession.status) && (
                <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Archive className="h-3.5 w-3.5 shrink-0" />
                  Archived for reference.
                </div>
              )}

              <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50 dark:bg-slate-900/50 text-sm">
                {messages.map((m) => {
                  const isAdmin = m.sender_type === 'admin';
                  const isSystem = m.sender_type === 'system';

                  if (isSystem) {
                    return (
                      <p key={m.id} className="text-center text-xs text-slate-400">
                        {m.message}
                      </p>
                    );
                  }

                  return (
                    <div key={m.id} className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}>
                      <span className="text-[11px] text-slate-400 mb-0.5 px-1">{m.sender_name}</span>
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl max-w-[85%] leading-relaxed ${
                          isAdmin
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-bl-md'
                        }`}
                      >
                        {m.message}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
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
                  className="flex-1 h-10 px-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:border-blue-600 disabled:opacity-50"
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

      {/* Transfer Chat Modal */}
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
            <label className="block font-bold text-slate-900 dark:text-white">Target Department Queue</label>
            <select
              value={targetDepartment}
              onChange={(e) => setTargetDepartment(e.target.value)}
              className="w-full h-10 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs font-medium"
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
