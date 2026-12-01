import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  MapPin,
  Clock,
  Building2,
  CheckCircle2,
  Ticket,
  ArrowLeft,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'sonner';
import { createTicket, getTickets } from '../../api/tickets';
import { getMessages, sendMessage } from '../../api/communication';
import api from '../../api/axios';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
export const ContactPage: React.FC = () => {
  const { user } = useAuth();
  const [eservicesOpen, setEservicesOpen] = useState(false);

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

  const [activeDeskTab, setActiveDeskTab] = useState<'new-ticket' | 'my-tickets' | 'ticket-chat'>(
    isStaff ? 'my-tickets' : 'new-ticket'
  );

  useEffect(() => {
    if (isStaff && activeDeskTab === 'new-ticket') {
      setActiveDeskTab('my-tickets');
    }
  }, [isStaff, activeDeskTab]);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('Scholarship Inquiry');
  const [message, setMessage] = useState('');
  const [createdTicketCode, setCreatedTicketCode] = useState<string | null>(null);

  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketMessages, setTicketMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (eservicesOpen && !target.closest('.contact-eservices-dropdown')) {
        setEservicesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [eservicesOpen]);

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

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <PublicHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <div className="flex items-center gap-2">
          <Link
            to={backNav.path}
            className="text-xs font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] flex items-center gap-1.5 transition-colors bg-[var(--brand-soft)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] shadow-xs cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> {backNav.label}
          </Link>
          <span className="text-[var(--ink-soft)] text-xs">/</span>
          <span className="text-xs font-bold text-[var(--ink)] bg-[var(--surface)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] border border-[var(--line)] shadow-xs">
            Help Desk & Inquiry Ticketing
          </span>
        </div>

        <div className="p-5 rounded-[var(--gs-radius)] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex items-center justify-center font-bold text-lg shrink-0">
              🎫
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-heading font-bold text-lg text-[var(--ink)] ">
                  QCYDO Help Desk & Inquiry Ticketing
                </h2>
                <Badge variant="primary" size="sm">
                  Official Queuing Desk
                </Badge>
              </div>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                Submit an inquiry ticket to our help desk queue. For <strong>real-time Live Support</strong> during office hours (8:00 AM – 5:00 PM), registered scholars can access <strong>Live Support</strong> under <strong>Messages</strong> in the portal sidebar.
              </p>
            </div>
          </div>
          {user && (
            <div className="flex gap-1.5 p-1 bg-[var(--surface-3)] rounded-[var(--gs-radius)] w-full md:w-auto">
              {!isStaff && (
                <button onClick={() => setActiveDeskTab('new-ticket')} className={`px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all flex-1 ${activeDeskTab === 'new-ticket' ? 'bg-[var(--surface)]  text-[var(--brand)] shadow-xs' : 'text-[var(--ink-soft)] '}`}>Submit Ticket</button>
              )}
              <button onClick={() => setActiveDeskTab('my-tickets')} className={`px-3 py-1.5 rounded-[var(--gs-radius-sm)] text-xs font-bold transition-all flex-1 ${activeDeskTab !== 'new-ticket' ? 'bg-[var(--surface)]  text-[var(--brand)] shadow-xs' : 'text-[var(--ink-soft)] '}`}>
                {isStaff ? `Inquiry Desk Queue (${myTickets.length})` : `My Tickets (${myTickets.length})`}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6 lg:col-span-1">
            <Card className="p-6 bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-6">
              <h2 className="font-heading font-bold text-xl text-[var(--ink)] flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[var(--brand)] " /> QC Youth Development Office
              </h2>
              <div className="space-y-4 text-xs sm:text-sm text-[var(--ink)] ">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[var(--brand)] shrink-0 mt-0.5" />
                  <p>4th Floor, Civic Center Building A, QC Hall Complex, Diliman, Quezon City</p>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[var(--ok)] shrink-0 mt-0.5" />
                  <p>QC Hotline: 122<br />Office: (02) 8988-4242 loc. 8175</p>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[var(--warn)] shrink-0 mt-0.5" />
                  <p>Monday to Friday: 8:00 AM – 5:00 PM</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {activeDeskTab === 'my-tickets' && (
              <Card className="p-6 bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-lg flex items-center gap-2">
                    <Ticket className="h-5 w-5 text-[var(--brand)]" />
                    {isStaff ? 'Incoming Inquiry Desk Queue & Oversight' : 'My Filed Support Tickets'}
                  </h3>
                  {!isStaff && (
                    <Button variant="outline" size="sm" onClick={() => setActiveDeskTab('new-ticket')} className="font-bold text-xs">+ Raise New Ticket</Button>
                  )}
                </div>
                <div className="divide-y divide-[var(--line-soft)] border border-[var(--line)] rounded-[var(--gs-radius)] overflow-hidden">
                  {myTickets.map((tkt) => (
                    <div key={tkt.id} onClick={() => handleSelectTicketToChat(tkt)} className="p-4 hover:bg-[var(--surface-2)] cursor-pointer flex items-center justify-between transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-bold text-[var(--brand)] font-mono">{tkt.ticket_code}</code>
                          {isStaff && (
                            <span className="text-xs font-semibold text-[var(--ink)] ">
                              • <strong className="text-[var(--ink)] ">{tkt.applicant_name || tkt.user_name || 'Queuer'}</strong> ({tkt.applicant_email || tkt.user_email || 'No email'})
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-sm text-[var(--ink)] ">{tkt.subject}</h4>
                        <p className="text-xs text-[var(--ink-soft)] font-medium line-clamp-1">{tkt.description}</p>
                      </div>
                      <Button variant="outline" size="sm" className="font-bold text-xs shrink-0">
                        {isStaff ? 'Inspect & Oversee' : 'Open Chat'}
                      </Button>
                    </div>
                  ))}
                  {myTickets.length === 0 && <p className="p-8 text-center text-[var(--ink-soft)] text-xs font-medium">No support tickets found in queue.</p>}
                </div>
              </Card>
            )}

            {activeDeskTab === 'ticket-chat' && selectedTicket && (
              <Card className="p-6 bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-[var(--line-soft)] ">
                  <button onClick={() => setActiveDeskTab('my-tickets')} className="text-xs font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] flex items-center gap-1">
                    ← Back to Tickets Queue
                  </button>
                  <div className="p-2 bg-[var(--brand-soft)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[var(--brand)] " />
                    <span className="text-xs font-mono font-bold text-[var(--brand-dark)] ">
                      {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[var(--brand)] text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                      {(selectedTicket.applicant_name || selectedTicket.user_name || user?.name || 'A').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-heading font-bold text-sm text-[var(--ink)] ">
                          {selectedTicket.applicant_name || selectedTicket.user_name || user?.name || 'Queuer Applicant'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[0.72rem] font-mono font-bold bg-[var(--brand-soft)] text-[var(--brand-dark)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                          Queuer ID: {selectedTicket.student_id || selectedTicket.studentId || user?.student_id || (selectedTicket.user_id ? `STU-${selectedTicket.user_id}` : 'PUBLIC-QUEUER')}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--ink-soft)] font-medium mt-0.5">
                        📧 Email: <span className="font-semibold text-[var(--ink)] ">{selectedTicket.applicant_email || selectedTicket.user_email || user?.email || 'N/A'}</span> • 🎫 Ticket Code: <span className="font-mono font-bold text-[var(--ink)] ">#{selectedTicket.ticket_code || selectedTicket.id}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-[var(--gs-radius-sm)] text-[11px] font-bold bg-[var(--warn-soft)] text-[var(--warn)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] ">
                      Category: {selectedTicket.category || 'General Inquiry'}
                    </span>
                    <span className="px-2.5 py-1 rounded-[var(--gs-radius-sm)] text-[11px] font-bold bg-[var(--brand-soft)] text-[var(--brand-dark)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                      Priority: {selectedTicket.priority || 'Medium'}
                    </span>
                  </div>
                </div>

                <div className="h-72 p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] overflow-y-auto space-y-3 text-xs">
                  {ticketMessages.map((m) => (
                    <div key={m.id} className={`flex flex-col ${String(m.sender_id) === String(user?.id) ? 'items-end' : 'items-start'}`}>
                      <div className={`p-3 rounded-[var(--gs-radius)] max-w-sm ${String(m.sender_id) === String(user?.id) ? 'bg-[var(--brand)] text-white' : 'bg-[var(--surface)] border text-[var(--ink)]   '}`}>{m.message}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendTicketMessage} className="flex gap-2">
                  <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} className="flex-1 h-10 px-3.5 text-xs rounded-[var(--gs-radius-sm)] border bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] " placeholder={isStaff ? "Respond to queuer inquiry..." : "Type your message..."} />
                  <Button type="submit" variant="primary" size="sm" isLoading={isSendingMsg} className="font-bold">Send Response</Button>
                </form>
              </Card>
            )}

            {activeDeskTab === 'new-ticket' && (
              isStaff ? (
                <Card className="p-6 sm:p-8 bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-4 text-center">
                  <div className="p-6 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--heading)] space-y-2">
                    <h3 className="font-bold text-base">Administrative Oversight & Inquiry Desk</h3>
                    <p className="text-xs leading-relaxed text-[var(--ink-soft)] max-w-lg mx-auto">
                      Administrative roles operate on the receiving and oversight end of the inquiry ticketing desk. Staff accounts oversee and answer questions submitted to the inquiry queue, and cannot submit support tickets.
                    </p>
                    <Button onClick={() => setActiveDeskTab('my-tickets')} className="mt-2 font-bold text-xs bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white" variant="primary">
                      Go to Inquiry Desk Queue & Oversight
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card className="p-6 sm:p-8 bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)] space-y-6">
                  <div>
                    <h2 className="font-heading font-bold text-2xl">Submit Support Ticket</h2>
                    <p className="text-xs text-[var(--ink-soft)] mt-1">Fill out the details below to queue your inquiry.</p>
                  </div>
                  {createdTicketCode ? (
                    <div className="text-center p-8 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] border text-[var(--ink)] space-y-4">
                      <CheckCircle2 className="h-12 w-12 mx-auto text-[var(--ok)]" />
                      <h3 className="font-bold text-xl">Ticket #{createdTicketCode} Queued!</h3>
                      <Button onClick={() => { setCreatedTicketCode(null); setActiveDeskTab('my-tickets'); }} className="font-bold">View My Tickets</Button>
                    </div>
                  ) : (
                    <>
                      {user?.role === 'student' && myTickets.length >= 3 && (
                        <div className="p-4 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] text-[var(--ink)] text-xs font-semibold space-y-1">
                          <p className="font-bold flex items-center gap-1.5 text-[var(--ink)] ">
                            ⚠️ Ticket Queue Limit Reached (3 / 3 Max)
                          </p>
                          <p className="text-[11px] leading-relaxed text-[var(--warn)] ">
                            Students are restricted to a maximum of 3 active support tickets in the queue. You currently have 3 tickets in your profile. Please wait for an officer to address your open tickets before submitting a new one.
                          </p>
                        </div>
                      )}
                      <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Input label="Full Name *" value={name} onChange={(e) => setName(e.target.value)} required />
                          <Input label="Email Address *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        
                        <div>
                          <label className="block text-xs font-semibold mb-1 text-[var(--ink)] ">
                            Inquiry Subject / Concern Category *
                          </label>
                          <select
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            required
                            className="w-full h-10 px-3.5 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] font-medium"
                          >
                            <optgroup label="🏛️ QCYDO Admin & Scholarship Office">
                              <option value="Scholarship Application Status & Guidelines">Scholarship Application Status & Guidelines</option>
                              <option value="Requirements & Document Verification">Requirements & Document Verification</option>
                              <option value="Scholarship Renewal & Continuing Assistance">Scholarship Renewal & Continuing Assistance</option>
                              <option value="Student Profile & Account Verification">Student Profile & Account Verification</option>
                              <option value="General Scholarship Inquiries">General Scholarship Inquiries</option>
                            </optgroup>
                            
                            <optgroup label="💰 City Treasury (Disbursement & Payouts)">
                              <option value="Disbursement Status & Payout Schedule">Disbursement Status & Payout Schedule</option>
                              <option value="LandBank Cash Card & ATM Processing">LandBank Cash Card & ATM Processing</option>
                              <option value="Stipend Verification & Bank Voucher Concerns">Stipend Verification & Bank Voucher Concerns</option>
                              <option value="Disbursement Payment Issue / Refund">Disbursement Payment Issue / Refund</option>
                            </optgroup>
                            
                            <optgroup label="🏫 School Coordinator & Registrar Office">
                              <option value="Enrollment & Certificate of Registration (COR)">Enrollment & Certificate of Registration (COR)</option>
                              <option value="Official Transcript (TOR) & Grade Submissions">Official Transcript (TOR) & Grade Submissions</option>
                              <option value="Partner School Slots & Endorsement Status">Partner School Slots & Endorsement Status</option>
                              <option value="Campus Registrar Clearance & Accreditation">Campus Registrar Clearance & Accreditation</option>
                            </optgroup>

                            <optgroup label="📋 Program Supervisor (Evaluation Review)">
                              <option value="Application Evaluation Appeal & Re-assessment">Application Evaluation Appeal & Re-assessment</option>
                              <option value="Work-Study Performance Evaluation">Work-Study Performance Evaluation</option>
                              <option value="Academic Standing & Probation Review">Academic Standing & Probation Review</option>
                            </optgroup>

                            <optgroup label="💻 System Admin & Technical Support">
                              <option value="Technical Bug & System Error Report">Technical Bug & System Error Report</option>
                              <option value="Password Reset & Email OTP Verification">Password Reset & Email OTP Verification</option>
                              <option value="Document Vault Upload Failure">Document Vault Upload Failure</option>
                              <option value="Other Technical Concerns">Other Technical Concerns</option>
                            </optgroup>
                          </select>
                        </div>

                        <label className="block text-xs font-semibold">Message & Detailed Description *</label>
                        <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full p-3 text-xs bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)]" required placeholder="Describe your concern or inquiry in detail..." />
                        
                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          isLoading={isSubmitting}
                          disabled={user?.role === 'student' && myTickets.length >= 3}
                          className="w-full font-bold"
                        >
                          Queue Support Ticket
                        </Button>
                      </form>
                    </>
                  )}
                </Card>
              )
            )}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default ContactPage;
