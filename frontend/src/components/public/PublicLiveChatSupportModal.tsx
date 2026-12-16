import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Clock, Bot, AlertCircle, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import {
  ALLOWED_CONCERN_CATEGORIES,
  startLiveChat,
  getLiveChatSession,
  sendLiveChatMessage,
  type LiveChatSession,
  type LiveChatMessage,
} from '../../api/liveChat';

const INACTIVITY_SECONDS = 120;
const SESSION_ID_KEY = 'eduscholar_live_chat_session_id';
const ACCESS_KEY_KEY = 'eduscholar_live_chat_key';

const forgetSavedChat = () => {
  localStorage.removeItem(SESSION_ID_KEY);
  localStorage.removeItem(ACCESS_KEY_KEY);
};

interface PublicLiveChatSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PublicLiveChatSupportModal: React.FC<PublicLiveChatSupportModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOpenRef = useRef(isOpen);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const [activeSession, setActiveSession] = useState<LiveChatSession | null>(null);
  const [messages, setMessages] = useState<LiveChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');

  const [completeName, setCompleteName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [category, setCategory] = useState('Application Status');
  const [initialConcern, setInitialConcern] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [secondsRemaining, setSecondsRemaining] = useState<number>(INACTIVITY_SECONDS);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastStatusRef = useRef<LiveChatSession['status'] | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const savedSessionId = localStorage.getItem(SESSION_ID_KEY);
    if (savedSessionId) {
      fetchSession(parseInt(savedSessionId, 10));
    }
  }, []);

  // A chat that expires is saved on the server as a help-desk ticket. Signed-in students
  // are taken to it on the Contact page; guests get the ticket number (they cannot sign in to view it).
  const announceExpired = (sess: LiveChatSession) => {
    const code = sess.ticket_code;
    if (!code) {
      toast.error('Chat session auto-closed due to 2 minutes of user inactivity.', { id: 'live-chat-expired' });
      return;
    }
    const href = `/contact?ticket=${encodeURIComponent(code)}`;
    if (sess.user_id) {
      toast.info(`Chat closed after 2 minutes of inactivity. Your concern was saved as ticket #${code}.`, {
        id: 'live-chat-expired',
        action: { label: 'View ticket', onClick: () => navigate(href) },
      });
      if (isOpenRef.current) {
        onClose();
        navigate(href);
      }
    } else {
      toast.info(
        `Chat closed after 2 minutes of inactivity. Your concern was saved as ticket #${code}${sess.guest_email ? '; the help desk will reply by email' : ''}.`,
        { id: 'live-chat-expired', duration: 10000 }
      );
    }
  };

  const fetchSession = async (sessionId: number) => {
    try {
      const res = await getLiveChatSession(sessionId, localStorage.getItem(ACCESS_KEY_KEY));
      if (res.data?.data) {
        const sess = res.data.data;
        const wasLive = lastStatusRef.current === 'Active' || lastStatusRef.current === 'Waiting';
        lastStatusRef.current = sess.status;
        setActiveSession(sess);
        setMessages(sess.messages || []);
        if (sess.status === 'Active' || sess.status === 'Waiting') {
          // Keep the countdown in step with the server, which decides when the chat expires.
          const idle = Math.floor((Date.now() - new Date(sess.last_user_activity_at).getTime()) / 1000);
          if (Number.isFinite(idle)) setSecondsRemaining(Math.min(INACTIVITY_SECONDS, Math.max(5, INACTIVITY_SECONDS - idle)));
        }
        if (sess.status === 'Expired' || sess.status === 'Closed' || sess.status === 'Resolved') {
          forgetSavedChat();
          if (wasLive && sess.status === 'Expired') announceExpired(sess);
        }
      }
    } catch (err) {
      console.warn('Failed to load live chat session:', err);
      forgetSavedChat();
    }
  };

  useEffect(() => {
    if (!isOpen || !activeSession || activeSession.status === 'Expired' || activeSession.status === 'Closed' || activeSession.status === 'Resolved') return;

    const interval = setInterval(() => {
      fetchSession(activeSession.id);
    }, 3000);

    return () => clearInterval(interval);
  }, [isOpen, activeSession]);

  const sessionId = activeSession?.id ?? null;
  const sessionLive = activeSession?.status === 'Active' || activeSession?.status === 'Waiting';

  // Tick the countdown once per second while the chat is live. It never shows a toast itself:
  // the toast appears only when the server confirms the chat expired (see fetchSession).
  useEffect(() => {
    if (!sessionId || !sessionLive) return;
    const timer = setInterval(() => setSecondsRemaining((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [sessionId, sessionLive]);

  // When the countdown runs out, ask the server once. If the chat is still live there,
  // fetchSession resets the countdown and this runs again only when it next reaches 0.
  const countdownDone = secondsRemaining === 0;
  useEffect(() => {
    if (countdownDone && sessionId && sessionLive) fetchSession(sessionId);

  }, [countdownDone, sessionId, sessionLive]);

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeName.trim()) {
      toast.error('Please enter your Complete Name.');
      return;
    }
    if (!initialConcern.trim()) {
      toast.error('Please enter your message or concern.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await startLiveChat({
        complete_name: completeName.trim(),
        guest_email: email.trim(),
        category,
        initial_message: initialConcern.trim(),
      });

      if (res.data?.data) {
        const sess = res.data.data;
        lastStatusRef.current = sess.status;
        setActiveSession(sess);
        setMessages([
          {
            id: Date.now(),
            session_id: sess.id,
            sender_type: user ? 'student' : 'guest',
            sender_name: completeName.trim(),
            message: initialConcern.trim(),
            created_at: new Date().toISOString(),
          },
        ]);
        localStorage.setItem(SESSION_ID_KEY, String(sess.id));
        if (sess.access_key) localStorage.setItem(ACCESS_KEY_KEY, sess.access_key);
        else localStorage.removeItem(ACCESS_KEY_KEY);
        setSecondsRemaining(INACTIVITY_SECONDS);
        toast.success(`Live chat started! You are #${sess.queue_position || 1} in queue.`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to start live chat');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !activeSession) return;
    if (activeSession.status === 'Expired' || activeSession.status === 'Closed' || activeSession.status === 'Resolved') {
      toast.error('This chat is closed and archived for administrative reference.');
      return;
    }

    const textToSend = inputMessage.trim();
    setInputMessage('');
    setSecondsRemaining(INACTIVITY_SECONDS);

    try {
      const res = await sendLiveChatMessage(
        activeSession.id,
        { message: textToSend },
        localStorage.getItem(ACCESS_KEY_KEY)
      );

      if (res.data?.data) {
        setMessages((prev) => [...prev, res.data.data]);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    }
  };

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 w-full max-w-md bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] overflow-hidden animate-in slide-in-from-bottom-5 duration-200">
      <div className="bg-[linear-gradient(120deg,var(--navy),var(--brand-dark))] p-4 text-white flex items-center justify-between shadow-[var(--shadow-sm)]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-[var(--gs-radius)] bg-white/20 flex items-center justify-center backdrop-blur-md">
            <MessageSquare className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-sm flex items-center gap-2">
              Quezon City Live Support
            </h3>
            <p className="text-[11px] text-blue-100 font-medium">Financial Aid & Scholarship Help Desk</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!activeSession ? (
        <form onSubmit={handleStartChat} className="p-5 space-y-4 text-xs">
          <div className="p-3 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius)] text-[var(--heading)] space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-xs text-[var(--heading)] ">
              <Bot className="h-4 w-4 text-[var(--brand)] " /> Start Live Chat Inquiry
            </p>
            <p className="text-[11px] leading-relaxed text-[var(--brand-dark)] ">
              No account required. Fill in your name and concern below to connect with an officer.
            </p>
          </div>

          <div>
            <label className="block font-bold text-[var(--ink)] mb-1">
              Complete Name <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              type="text"
              placeholder="Enter your full name..."
              value={completeName}
              onChange={(e) => setCompleteName(e.target.value)}
              required
              className="w-full h-10 px-3.5 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] font-medium"
            />
          </div>

          <div>
            <label className="block font-bold text-[var(--ink)] mb-1">Email Address (Optional)</label>
            <input
              type="email"
              placeholder="e.g. juandelacruz@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3.5 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] font-medium"
            />
          </div>

          <div>
            <label className="block font-bold text-[var(--ink)] mb-1">
              Concern Category <span className="text-[var(--danger)]">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3.5 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] font-medium"
            >
              {ALLOWED_CONCERN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-[var(--ink)] mb-1">
              Message / Detail of Concern <span className="text-[var(--danger)]">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Describe your inquiry..."
              value={initialConcern}
              onChange={(e) => setInitialConcern(e.target.value)}
              required
              className="w-full p-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] resize-none font-medium"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isSubmitting}
            className="w-full font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20 py-2.5"
          >
            {isSubmitting ? 'Connecting...' : 'Start Live Chat'}
          </Button>
        </form>
      ) : (
        <div className="flex flex-col h-[450px]">
          <div className="p-3 bg-[var(--surface-2)] border-b border-[var(--line)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-full font-bold text-[11px] flex items-center gap-1 ${
 activeSession.status === 'Active'
                    ? 'bg-[var(--ok-soft)] text-[var(--ok)]  '
                    : activeSession.status === 'Waiting'
                    ? 'bg-[var(--warn-soft)] text-[var(--warn)]  '
                    : activeSession.status === 'Resolved'
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]  '
                    : 'bg-[var(--danger-soft)] text-rose-800  '
                }`}
              >
                {activeSession.status === 'Active' && '🟢 Active Chat'}
                {activeSession.status === 'Waiting' && `🟡 Waiting in Queue (#${activeSession.queue_position || 1})`}
                {activeSession.status === 'Resolved' && '🔵 Resolved'}
                {(activeSession.status === 'Expired' || activeSession.status === 'Closed') && '🔴 Expired/Closed'}
              </span>
            </div>

            {(activeSession.status === 'Active' || activeSession.status === 'Waiting') && (
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-soft)] ">
                <Clock className="h-3.5 w-3.5 text-[var(--warn)] animate-pulse" />
                Auto-close: <span className="font-mono font-bold text-[var(--ink)] ">{formatCountdown(secondsRemaining)}</span>
              </div>
            )}
          </div>

          {activeSession.status === 'Expired' && activeSession.ticket_code && (
            <div className="p-3 bg-[var(--brand-soft)] text-[var(--ink)] border-b border-[var(--line)] text-[11px] font-medium flex items-center gap-2">
              <Ticket className="h-4 w-4 text-[var(--brand)] shrink-0" aria-hidden="true" />
              <span className="flex-1">
                Saved as ticket <strong>#{activeSession.ticket_code}</strong>.{' '}
                {activeSession.user_id ? 'The help desk will reply there.' : activeSession.guest_email ? 'The help desk will reply by email.' : 'Quote this number when you contact the help desk.'}
              </span>
              {activeSession.user_id && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/contact?ticket=${encodeURIComponent(activeSession.ticket_code || '')}`);
                  }}
                  className="font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] cursor-pointer whitespace-nowrap"
                >
                  View ticket
                </button>
              )}
            </div>
          )}

          {activeSession.status === 'Waiting' && (
            <div className="p-3 bg-[var(--warn-soft)] text-[var(--ink)] border-b border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-[11px] font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-[var(--warn)] shrink-0" />
              <span>
                You are <strong>#{activeSession.queue_position || 1} in line</strong>. An admin officer will accept your chat shortly.
              </span>
            </div>
          )}

          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[var(--surface-2)] text-xs">
            {messages.map((m) => {
              const isUser = m.sender_type === 'student' || m.sender_type === 'guest';
              const isSystem = m.sender_type === 'system';

              if (isSystem) {
                return (
                  <div key={m.id} className="p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--surface-2)] text-[var(--ink)] text-[11px] text-center font-medium border border-slate-300/50 ">
                    {m.message}
                  </div>
                );
              }

              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[0.72rem] font-bold text-[var(--ink-soft)] mb-0.5 px-1">
                    {m.sender_name}
                  </span>
                  <div
                    className={`p-3 rounded-[var(--gs-radius)] max-w-[85%] leading-relaxed ${
 isUser
 ? 'bg-[var(--brand)] text-white rounded-br-xs font-medium shadow-xs'
                        : 'bg-[var(--surface)]  text-[var(--ink)]  border border-[var(--line)]  rounded-bl-xs shadow-xs'
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-[var(--surface)] border-t border-[var(--line)] flex items-center gap-2">
            <input
              type="text"
              placeholder={
                activeSession.status === 'Expired' || activeSession.status === 'Closed' || activeSession.status === 'Resolved'
                  ? 'This chat has ended.'
                  : 'Type your message...'
              }
              disabled={activeSession.status === 'Expired' || activeSession.status === 'Closed' || activeSession.status === 'Resolved'}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              className="flex-1 h-10 px-3.5 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] font-medium disabled:opacity-50"
            />
            <Button
              variant="primary"
              size="md"
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || activeSession.status === 'Expired' || activeSession.status === 'Closed' || activeSession.status === 'Resolved'}
              leftIcon={<Send className="h-4 w-4" />}
              className="font-bold"
            >
              Send
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
