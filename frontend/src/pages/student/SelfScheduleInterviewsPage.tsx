import React, { useState } from 'react';
import { Calendar as CalendarIcon, Clock, User, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

interface Slot {
  id: string;
  date: string;
  time: string;
  interviewer: string;
  available: boolean;
}

const AVAILABLE_SLOTS: Slot[] = [
  { id: 'slot-1', date: '2026-08-25', time: '09:00 AM - 09:30 AM', interviewer: 'Dr. Marcus Vance (QC YDO Board)', available: true },
  { id: 'slot-2', date: '2026-08-25', time: '10:00 AM - 10:30 AM', interviewer: 'Dr. Marcus Vance (QC YDO Board)', available: true },
  { id: 'slot-3', date: '2026-08-25', time: '02:00 PM - 02:30 PM', interviewer: 'Prof. Julian Cruz (School Coordinator)', available: true },
  { id: 'slot-4', date: '2026-08-26', time: '11:00 AM - 11:30 AM', interviewer: 'Maria Santos (HRMD Officer)', available: true },
  { id: 'slot-5', date: '2026-08-26', time: '03:00 PM - 03:30 PM', interviewer: 'Maria Santos (HRMD Officer)', available: false },
];

export const SelfScheduleInterviewsPage: React.FC = () => {
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [bookedSlot, setBookedSlot] = useState<Slot | null>({
    id: 'booked-01',
    date: '2026-08-25',
    time: '09:00 AM - 09:30 AM',
    interviewer: 'Dr. Marcus Vance (QC YDO Board)',
    available: false,
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleBook = () => {
    if (selectedSlot) {
      setBookedSlot(selectedSlot);
      setShowConfirmModal(false);
      setSelectedSlot(null);
      toast.success('Interview successfully booked! Confirmation notification sent.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-4 pb-5 mb-1 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Self-Schedule Program Interview</h1>
            <Badge variant="success">Shortlisted Applicant</Badge>
          </div>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            Choose your preferred interview session for the QC Excel Academic Scholarship.
          </p>
        </div>
      </div>

      {bookedSlot && (
        <Card className="bg-[var(--ok-soft)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] shadow-[var(--shadow-sm)]">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Badge variant="success">Interview Scheduled</Badge>
              <span className="text-xs font-bold text-[var(--ok)]">Confirmed Booking</span>
            </div>
            <CardTitle className="text-base font-bold text-[var(--ink)] flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[var(--ok)]" />
              QC Excel Academic Scholarship Panel Interview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-white/80 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] text-xs">
              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider font-bold block">Date</span>
                <span className="font-bold text-[var(--ink)] flex items-center gap-1.5 mt-0.5">
                  <CalendarIcon className="h-3.5 w-3.5 text-primary" /> {bookedSlot.date}
                </span>
              </div>
              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider font-bold block">Time Slot</span>
                <span className="font-bold text-[var(--ink)] flex items-center gap-1.5 mt-0.5">
                  <Clock className="h-3.5 w-3.5 text-primary" /> {bookedSlot.time}
                </span>
              </div>
              <div>
                <span className="text-[0.72rem] text-[var(--ink-soft)] uppercase tracking-wider font-bold block">Panel Lead</span>
                <span className="font-bold text-[var(--ink)] flex items-center gap-1.5 mt-0.5">
                  <User className="h-3.5 w-3.5 text-primary" /> {bookedSlot.interviewer}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-sm)]">
        <CardHeader>
          <CardTitle className="text-base font-bold text-[var(--ink)]">Available Interview Time Slots</CardTitle>
          <CardDescription>Select an open slot to schedule or reschedule your evaluation session</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AVAILABLE_SLOTS.map((slot) => (
              <div
                key={slot.id}
                onClick={() => slot.available && setSelectedSlot(slot)}
                className={`p-4 rounded-[var(--gs-radius)] border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
 selectedSlot?.id === slot.id
 ? 'bg-[var(--brand-soft)] border-primary shadow-[var(--shadow-sm)]'
                    : slot.available
                    ? 'bg-[var(--surface)] border-[var(--line)] hover:border-[var(--line)] hover:bg-[var(--surface-2)]'
                    : 'bg-[var(--surface-3)] border-[var(--line)] opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <CalendarIcon className="h-4 w-4 text-primary" /> {slot.date}
                  </span>
                  <Badge variant={slot.available ? 'info' : 'warning'}>
                    {slot.available ? 'Available' : 'Booked'}
                  </Badge>
                </div>

                <div>
                  <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> {slot.time}
                  </span>
                  <p className="text-[11px] text-[var(--ink-soft)] font-medium mt-1">Interviewer: {slot.interviewer}</p>
                </div>

                <Button
                  variant={selectedSlot?.id === slot.id ? 'primary' : 'outline'}
                  size="sm"
                  disabled={!slot.available}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (slot.available) {
                      setSelectedSlot(slot);
                      setShowConfirmModal(true);
                    }
                  }}
                  className="w-full font-bold text-xs"
                >
                  {selectedSlot?.id === slot.id ? 'Selected' : slot.available ? 'Select Slot' : 'Slot Full'}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {showConfirmModal && selectedSlot && (
        <Modal
          isOpen={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          title="Confirm Interview Booking"
          description="Please review your session details before locking in the slot."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setShowConfirmModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleBook} className="font-bold bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)]">
                Confirm & Book Slot
              </Button>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius-sm)] space-y-1">
              <p className="font-bold text-[var(--heading)]">Session Details:</p>
              <p className="text-[var(--brand-dark)]">Date: {selectedSlot.date}</p>
              <p className="text-[var(--brand-dark)]">Time: {selectedSlot.time}</p>
              <p className="text-[var(--brand-dark)]">Panel Lead: {selectedSlot.interviewer}</p>
            </div>
            <p className="text-[var(--ink-soft)]">
              An automated notification calendar invite will be sent to your registered email upon confirmation.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SelfScheduleInterviewsPage;
