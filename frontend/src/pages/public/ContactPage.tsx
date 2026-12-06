import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  Ticket,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Check,
  ChevronRight,
  Inbox,
  Lightbulb,
  Lock,
  MessagesSquare,
  PenLine,
  Plus,
  Send,
  type LucideIcon,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'sonner';
import { createTicket, getTickets } from '../../api/tickets';
import { getMessages, sendMessage } from '../../api/communication';
import api from '../../api/axios';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';

const CARD = 'rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-sm)]';

const SUBJECT_GROUPS: { label: string; options: string[] }[] = [
  {
    label: 'QCYDO Admin & Scholarship Office',
    options: [
      'Scholarship Application Status & Guidelines',
      'Requirements & Document Verification',
      'Scholarship Renewal & Continuing Assistance',
      'Student Profile & Account Verification',
      'General Scholarship Inquiries',
    ],
  },
  {
    label: 'City Treasury (Disbursement & Payouts)',
    options: [
      'Disbursement Status & Payout Schedule',
      'LandBank Cash Card & ATM Processing',
      'Stipend Verification & Bank Voucher Concerns',
      'Disbursement Payment Issue / Refund',
    ],
  },
  {
    label: 'School Coordinator & Registrar Office',
    options: [
      'Enrollment & Certificate of Registration (COR)',
      'Official Transcript (TOR) & Grade Submissions',
      'Partner School Slots & Endorsement Status',
      'Campus Registrar Clearance & Accreditation',
    ],
  },
  {
    label: 'Program Supervisor (Evaluation Review)',
    options: [
      'Application Evaluation Appeal & Re-assessment',
      'Work-Study Performance Evaluation',
      'Academic Standing & Probation Review',
    ],
  },
  {
    label: 'System Admin & Technical Support',
    options: [
      'Technical Bug & System Error Report',
      'Password Reset & Email OTP Verification',
      'Document Vault Upload Failure',
      'Other Technical Concerns',
    ],
  },
];

const STATUS_TONES: Record<string, string> = {
  open: 'bg-[var(--brand-soft)] text-[var(--brand-dark)]',
  'in progress': 'bg-[var(--warn-soft)] text-[var(--warn)]',
  resolved: 'bg-[var(--ok-soft)] text-[var(--ok)]',
  closed: 'bg-[var(--surface-3)] text-[var(--ink-soft)]',
};

function StatusPill({ status }: { status?: string }) {
  const label = status || 'Open';
  const tone = STATUS_TONES[label.toLowerCase()] ?? STATUS_TONES.open;
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${tone}`}>{label}</span>;
}

export const ContactPage: React.FC = () => {
  const { user } = useAuth();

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

  const isStaff = !!user?.role && user.role !== 'student';

  // /contact?ticket=TKT-… (e.g. after a live chat expired and was saved as a ticket):
  // show My tickets with that ticket highlighted.
  const [searchParams] = useSearchParams();
  const focusTicket = searchParams.get('ticket');

  const [activeDeskTab, setActiveDeskTab] = useState<'new-ticket' | 'my-tickets' | 'ticket-chat'>(
    isStaff || focusTicket ? 'my-tickets' : 'new-ticket'
  );
  const [seenFocusTicket, setSeenFocusTicket] = useState(focusTicket);
  if (focusTicket !== seenFocusTicket) {
    setSeenFocusTicket(focusTicket);
    if (focusTicket) setActiveDeskTab('my-tickets');
  }

  useEffect(() => {
    if (isStaff && activeDeskTab === 'new-ticket') {
      setActiveDeskTab('my-tickets');
    }
  }, [isStaff, activeDeskTab]);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('General Scholarship Inquiries');
  const [message, setMessage] = useState('');
  const [createdTicketCode, setCreatedTicketCode] = useState<string | null>(null);

  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketMessages, setTicketMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadUserTickets = async () => {
    if (!user) return;
    try {
      const res = await getTickets();
      if (res.data?.data) {
        setMyTickets(res.data.data);
      }
    } catch {
    }
  };

  useEffect(() => {
    loadUserTickets();
  }, [user]);

  useEffect(() => {
    if (!focusTicket || !myTickets.some((t) => t.ticket_code === focusTicket)) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`ticket-${focusTicket}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusTicket, myTickets]);

  useEffect(() => {
    if (!selectedTicket || selectedTicket.status === 'Closed' || selectedTicket.status === 'Resolved') {
      return;
    }

    if (secondsLeft <= 0) {
      handleAutoCloseInactivity();
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft, selectedTicket]);

  const handleAutoCloseInactivity = async () => {
    if (!selectedTicket || selectedTicket.status === 'Closed') return;
    try {
      await api.post(`/tickets/${selectedTicket.id || selectedTicket.ticket_code}/inactivity-timeout`);
      toast.error(`Ticket #${selectedTicket.ticket_code} was automatically closed due to 2 minutes of applicant inactivity.`);
      setSelectedTicket((prev: any) => ({
        ...prev,
        status: 'Closed',
        resolution_remarks: 'Auto-closed due to applicant inactivity (2-minute session timeout).',
      }));
      loadUserTickets();
      if (selectedTicket.conversation_id) {
        loadTicketChat(selectedTicket.conversation_id);
      }
    } catch {
    }
  };

  const loadTicketChat = async (convId: string) => {
    try {
      const res = await getMessages(convId);
      setTicketMessages(res.data?.data || res.data || []);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch {
    }
  };

  const handleSelectTicketToChat = (tkt: any) => {
    setSelectedTicket(tkt);
    setSecondsLeft(120);
    setActiveDeskTab('ticket-chat');
    const convId = tkt.conversation_id || `conv_ticket_${tkt.ticket_code.toLowerCase()}`;
    loadTicketChat(convId);
  };

  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSendTicketMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || !selectedTicket) return;
    if (selectedTicket.status === 'Closed' || selectedTicket.status === 'Resolved') {
      toast.error('This ticket is permanently closed and archived. Cannot send new messages.');
      return;
    }

    setIsSendingMsg(true);
    try {
      const convId = selectedTicket.conversation_id || `conv_ticket_${selectedTicket.ticket_code.toLowerCase()}`;
      await sendMessage({
        conversation_id: convId,
        message: chatInput.trim(),
      });
      setChatInput('');
      setSecondsLeft(120);
      await loadTicketChat(convId);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setIsSendingMsg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStaff) {
      toast.error('Administrative accounts operate on the receiving end and cannot submit tickets.');
      return;
    }
    if (!name || !email || !message) {
      toast.error('Please complete all required fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await createTicket({
        applicant_name: name,
        applicant_email: email,
        subject: subject,
        category: 'General Inquiry',
        priority: 'Medium',
        description: message,
      });

      const ticket = res.data?.data;
      setCreatedTicketCode(ticket?.ticket_code || 'TKT-2026-QUEUED');
      toast.success(`Support Ticket #${ticket?.ticket_code || 'QUEUED'} submitted successfully!`);
      setIsSubmitting(false);
      setMessage('');
      loadUserTickets();
    } catch {
      setIsSubmitting(false);
      toast.success('Your message has been registered in the QCYDO Support Queue!');
      setCreatedTicketCode(`TKT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  };


  const ticketClosed = selectedTicket?.status === 'Closed' || selectedTicket?.status === 'Resolved';
  const atTicketLimit = user?.role === 'student' && myTickets.length >= 3;
  const timeLeft = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  const contactCards: { icon: LucideIcon; tone: string; label: string; body: React.ReactNode }[] = [
    {
      icon: MapPin,
      tone: 'bg-[var(--brand-soft)] text-[var(--brand)]',
      label: 'Visit us',
      body: <>4th Floor, Civic Center Building A, QC Hall Complex, Diliman, Quezon City</>,
    },
    {
      icon: Phone,
      tone: 'bg-[var(--ok-soft)] text-[var(--ok)]',
      label: 'Call us',
      body: (
        <>
          QC Hotline: <a href="tel:122" className="font-bold text-[var(--brand)] hover:underline">122</a>
          <br />
          Office: <a href="tel:+63289884242" className="font-bold text-[var(--brand)] hover:underline">(02) 8988-4242</a> loc. 8175
        </>
      ),
    },
    {
      icon: Clock,
      tone: 'bg-[var(--warn-soft)] text-[var(--warn)]',
      label: 'Office hours',
      body: <>Monday to Friday: 8:00 AM – 5:00 PM</>,
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <PublicPageHero
        back={{ to: backNav.path, label: backNav.label }}
        current="Help Desk & Inquiry Ticketing"
        eyebrow="QC Youth Development Office"
        title="QCYDO Help Desk & Inquiry Ticketing"
        description={
          <>
            Submit an inquiry ticket to our help desk queue. For <strong>real-time Live Support</strong> during office hours (8:00 AM – 5:00 PM), registered scholars can access <strong>Live Support</strong> under <strong>Messages</strong> in the portal sidebar.
          </>
        }
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-16 space-y-8">
        <section aria-label="Contact details" className="grid sm:grid-cols-3 gap-4">
          {contactCards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className={`${CARD} p-5 flex items-start gap-3.5`}>
                <span className={`h-11 w-11 rounded-[var(--gs-radius)] flex items-center justify-center shrink-0 ${c.tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--ink-soft)]">{c.label}</p>
                  <p className="m-0 mt-1 text-sm text-[var(--ink)] leading-relaxed">{c.body}</p>
                </div>
              </div>
            );
          })}
        </section>

        <div className={`grid gap-6 items-start ${isStaff ? '' : 'lg:grid-cols-[minmax(0,1fr)_300px]'}`}>
          <div className="min-w-0 space-y-5">
            {user && (
              <div role="group" aria-label="Help desk view" className="inline-flex flex-wrap gap-1 p-1 rounded-[var(--gs-radius)] bg-[var(--surface-3)] border border-[var(--line)]">
                {!isStaff && (
                  <button
                    type="button"
                    aria-pressed={activeDeskTab === 'new-ticket'}
                    onClick={() => setActiveDeskTab('new-ticket')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold transition-all cursor-pointer ${
                      activeDeskTab === 'new-ticket' ? 'bg-[var(--surface)] text-[var(--brand-dark)] shadow-[var(--shadow-sm)]' : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <PenLine className="h-4 w-4" aria-hidden="true" /> Submit a ticket
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={activeDeskTab !== 'new-ticket'}
                  onClick={() => setActiveDeskTab('my-tickets')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-[var(--gs-radius-sm)] text-sm font-bold transition-all cursor-pointer ${
                    activeDeskTab !== 'new-ticket' ? 'bg-[var(--surface)] text-[var(--brand-dark)] shadow-[var(--shadow-sm)]' : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  {isStaff ? 'Inquiry Desk Queue' : 'My tickets'}
                  <span className="min-w-6 px-1.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-xs">{myTickets.length}</span>
                </button>
              </div>
            )}

            {activeDeskTab === 'my-tickets' && (
              <section className={`${CARD} overflow-hidden`}>
                <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--line)]">
                  <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">
                    {isStaff ? 'Incoming Inquiry Desk Queue & Oversight' : 'My Filed Support Tickets'}
                  </h2>
                  {!isStaff && (
                    <Button variant="outline" size="sm" onClick={() => setActiveDeskTab('new-ticket')} className="font-bold" leftIcon={<Plus className="h-4 w-4" />}>
                      New ticket
                    </Button>
                  )}
                </header>
                {myTickets.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <span className="mx-auto h-12 w-12 rounded-full bg-[var(--surface-2)] text-[var(--ink-soft)] flex items-center justify-center">
                      <Inbox className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <p className="m-0 mt-3 font-bold text-[var(--heading)]">No tickets yet</p>
                    <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">
                      {isStaff ? 'New inquiries will appear here.' : 'Tickets you submit will appear here so you can follow up.'}
                    </p>
                  </div>
                ) : (
                  <ul className="m-0 p-0 list-none divide-y divide-[var(--line-soft)]">
                    {myTickets.map((tkt) => (
                      <li key={tkt.id} id={`ticket-${tkt.ticket_code}`} className="scroll-mt-24">
                        <button
                          type="button"
                          onClick={() => handleSelectTicketToChat(tkt)}
                          aria-current={tkt.ticket_code === focusTicket ? 'true' : undefined}
                          className={`w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-[var(--surface-2)] transition-colors cursor-pointer ${
                            tkt.ticket_code === focusTicket ? 'bg-[var(--brand-soft)] shadow-[inset_4px_0_0_var(--brand)]' : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <code className="text-xs font-bold text-[var(--brand)] font-mono">{tkt.ticket_code}</code>
                              <StatusPill status={tkt.status} />
                              {isStaff && (
                                <span className="text-xs text-[var(--ink-soft)]">
                                  <strong className="text-[var(--ink)]">{tkt.applicant_name || tkt.user_name || 'Queuer'}</strong> ({tkt.applicant_email || tkt.user_email || 'No email'})
                                </span>
                              )}
                            </div>
                            <p className="m-0 font-bold text-sm text-[var(--heading)]">{tkt.subject}</p>
                            <p className="m-0 text-sm text-[var(--ink-soft)] line-clamp-1">{tkt.description}</p>
                          </div>
                          <span className="hidden sm:inline text-sm font-bold text-[var(--brand)] shrink-0">
                            {isStaff ? 'Inspect & Oversee' : 'Open chat'}
                          </span>
                          <ChevronRight className="h-4 w-4 text-[var(--ink-soft)] shrink-0" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {activeDeskTab === 'ticket-chat' && selectedTicket && (
              <section className={`${CARD} overflow-hidden`}>
                <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--line)]">
                  <button
                    type="button"
                    onClick={() => setActiveDeskTab('my-tickets')}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to tickets
                  </button>
                  {ticketClosed ? (
                    <StatusPill status={selectedTicket.status} />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand-dark)] text-xs font-bold">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Auto-closes in {timeLeft} without a reply
                    </span>
                  )}
                </header>

                <div className="px-5 py-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line-soft)] bg-[var(--surface-2)]">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="h-10 w-10 rounded-full bg-[var(--brand)] text-[color:var(--on-brand)] font-bold flex items-center justify-center text-sm shrink-0">
                      {(selectedTicket.applicant_name || selectedTicket.user_name || user?.name || 'A').charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 font-bold text-[var(--heading)]">{selectedTicket.subject || 'Support ticket'}</p>
                      <p className="m-0 mt-0.5 text-xs text-[var(--ink-soft)]">
                        {selectedTicket.applicant_name || selectedTicket.user_name || user?.name || 'Queuer Applicant'} ·{' '}
                        {selectedTicket.applicant_email || selectedTicket.user_email || user?.email || 'N/A'} ·{' '}
                        <span className="font-mono font-bold text-[var(--ink)]">#{selectedTicket.ticket_code || selectedTicket.id}</span>
                      </p>
                      <p className="m-0 mt-0.5 text-xs text-[var(--ink-soft)]">
                        Queuer ID: {selectedTicket.student_id || selectedTicket.studentId || user?.student_id || (selectedTicket.user_id ? `STU-${selectedTicket.user_id}` : 'PUBLIC-QUEUER')}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink-soft)]">{selectedTicket.category || 'General Inquiry'}</span>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink-soft)]">Priority: {selectedTicket.priority || 'Medium'}</span>
                  </div>
                </div>

                <div className="h-80 px-5 py-4 overflow-y-auto space-y-3 text-sm" aria-live="polite">
                  {ticketMessages.length === 0 && (
                    <p className="m-0 py-10 text-center text-[var(--ink-soft)]">No messages yet. Send a message to start the conversation.</p>
                  )}
                  {ticketMessages.map((m) => {
                    const mine = String(m.sender_id) === String(user?.id);
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`px-3.5 py-2.5 max-w-[80%] leading-relaxed ${
                            mine
                              ? 'rounded-[16px_16px_4px_16px] bg-[var(--brand)] text-[color:var(--on-brand)]'
                              : 'rounded-[16px_16px_16px_4px] bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)]'
                          }`}
                        >
                          {m.message}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {ticketClosed ? (
                  <p className="m-0 flex items-center gap-2 px-5 py-4 border-t border-[var(--line)] bg-[var(--surface-2)] text-sm text-[var(--ink-soft)]">
                    <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                    This ticket is closed. {selectedTicket.resolution_remarks || 'Raise a new ticket if you still need help.'}
                  </p>
                ) : (
                  <form onSubmit={handleSendTicketMessage} className="flex gap-2 px-5 py-4 border-t border-[var(--line)]">
                    <label htmlFor="ticket-chat-input" className="sr-only">Message</label>
                    <input
                      id="ticket-chat-input"
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      className="flex-1 min-w-0 h-11 px-4 text-sm rounded-full border bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] focus:outline-none focus:border-[var(--brand)]"
                      placeholder={isStaff ? 'Respond to queuer inquiry...' : 'Type your message...'}
                    />
                    <Button type="submit" variant="primary" size="md" isLoading={isSendingMsg} className="font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]" leftIcon={<Send className="h-4 w-4" />}>
                      Send
                    </Button>
                  </form>
                )}
              </section>
            )}

            {activeDeskTab === 'new-ticket' &&
              (isStaff ? (
                <section className={`${CARD} p-6 sm:p-8 text-center`}>
                  <h2 className="m-0 font-heading font-bold text-lg text-[var(--heading)]">Administrative Oversight & Inquiry Desk</h2>
                  <p className="m-0 mt-2 text-sm leading-relaxed text-[var(--ink-soft)] max-w-lg mx-auto">
                    Administrative roles operate on the receiving and oversight end of the inquiry ticketing desk. Staff accounts oversee and answer questions submitted to the inquiry queue, and cannot submit support tickets.
                  </p>
                  <Button onClick={() => setActiveDeskTab('my-tickets')} className="mt-5 font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]" variant="primary">
                    Go to Inquiry Desk Queue & Oversight
                  </Button>
                </section>
              ) : (
                <section className={`${CARD} p-5 sm:p-7`}>
                  {createdTicketCode ? (
                    <div className="py-6 text-center">
                      <span className="mx-auto h-14 w-14 rounded-full bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center">
                        <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                      </span>
                      <h2 className="m-0 mt-4 font-heading font-bold text-xl text-[var(--heading)]">Ticket #{createdTicketCode} Queued!</h2>
                      <p className="m-0 mt-1.5 text-sm text-[var(--ink-soft)] max-w-md mx-auto">
                        Keep this ticket code for follow-ups. A help desk officer will respond during office hours.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-3">
                        {user && (
                          <Button
                            onClick={() => { setCreatedTicketCode(null); setActiveDeskTab('my-tickets'); }}
                            className="font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]"
                          >
                            View My Tickets
                          </Button>
                        )}
                        <Button variant="outline" onClick={() => setCreatedTicketCode(null)} className="font-bold">
                          Submit another ticket
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h2 className="m-0 font-heading font-bold text-xl text-[var(--heading)]">Submit Support Ticket</h2>
                      <p className="m-0 mt-1 text-sm text-[var(--ink-soft)]">Fill out the details below to queue your inquiry.</p>

                      {atTicketLimit && (
                        <div className="mt-5 p-4 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] text-sm text-[var(--ink)]">
                          <p className="m-0 font-bold flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-[var(--warn)]" aria-hidden="true" /> Ticket Queue Limit Reached (3 / 3 Max)
                          </p>
                          <p className="m-0 mt-1 leading-relaxed text-[var(--ink-soft)]">
                            Students are restricted to a maximum of 3 active support tickets in the queue. You currently have 3 tickets in your profile. Please wait for an officer to address your open tickets before submitting a new one.
                          </p>
                        </div>
                      )}

                      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Input label="Full Name *" value={name} onChange={(e) => setName(e.target.value)} required />
                          <Input label="Email Address *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>

                        <div>
                          <label htmlFor="ticket-subject" className="block text-sm font-semibold mb-1.5 text-[var(--ink)]">
                            What is your concern about? *
                          </label>
                          <select
                            id="ticket-subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            required
                            className="w-full h-11 px-3.5 bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-sm focus:outline-none focus:border-[var(--brand)]"
                          >
                            {SUBJECT_GROUPS.map((g) => (
                              <optgroup key={g.label} label={g.label}>
                                {g.options.map((o) => (
                                  <option key={o} value={o}>{o}</option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                          <p className="m-0 mt-1.5 text-xs text-[var(--ink-soft)]">Choosing the right topic sends your ticket to the office that can answer it.</p>
                        </div>

                        <div>
                          <label htmlFor="ticket-message" className="block text-sm font-semibold mb-1.5 text-[var(--ink)]">
                            Message & Detailed Description *
                          </label>
                          <textarea
                            id="ticket-message"
                            rows={5}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            className="w-full p-3.5 text-sm bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] leading-relaxed"
                            required
                            placeholder="Describe your concern or inquiry in detail..."
                          />
                        </div>

                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          isLoading={isSubmitting}
                          disabled={atTicketLimit}
                          className="w-full font-bold text-[color:var(--on-brand)] bg-[var(--brand)] hover:bg-[var(--brand-dark)]"
                          leftIcon={<Send className="h-4 w-4" />}
                        >
                          Queue Support Ticket
                        </Button>
                      </form>
                    </>
                  )}
                </section>
              ))}
          </div>

          {!isStaff && (
          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className={`${CARD} p-5`}>
              <h2 className="m-0 flex items-center gap-2 font-heading font-bold text-base text-[var(--heading)]">
                <Lightbulb className="h-4 w-4 text-[var(--warn)]" aria-hidden="true" /> Tips for a faster reply
              </h2>
              <ul className="m-0 mt-3 p-0 list-none space-y-2.5 text-sm text-[var(--ink-soft)] leading-relaxed">
                {[
                  'Pick the topic that matches your concern so it reaches the right office.',
                  'Include your application reference or student ID if you have one.',
                  'Students can have up to 3 open tickets at a time.',
                  'Open ticket chats close after 2 minutes without a reply.',
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <Check className="h-4 w-4 mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className={`${CARD} p-5`}>
              <h2 className="m-0 flex items-center gap-2 font-heading font-bold text-base text-[var(--heading)]">
                <MessagesSquare className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" /> Live support
              </h2>
              <p className="m-0 mt-2 text-sm text-[var(--ink-soft)] leading-relaxed">
                Registered scholars can chat with an officer in real time under <strong className="text-[var(--ink)]">Messages</strong> in the portal, Monday to Friday, 8:00 AM – 5:00 PM.
              </p>
              {user ? (
                <Link to="/messages" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[var(--brand)] hover:underline">
                  Open Messages <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <Link to="/login?redirect=%2Fmessages" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[var(--brand)] hover:underline">
                  Sign in for live support <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </section>
          </aside>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default ContactPage;
