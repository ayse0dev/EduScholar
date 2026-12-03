import { useState } from 'react';
import { toast } from 'sonner';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { createApplication } from '../../api/applications';
import { formatCurrency, formatDate } from '../../utils/cn';

export interface ApplyBursary {
  id: number | string;
  title: string;
  type?: string | null;
  amount: number | string;
  deadline?: string | null;
}

const field =
  'w-full px-3 text-sm bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)]';
const label = 'block text-xs font-bold text-[var(--ink)] mb-1.5';

function errorMessage(err: unknown, fallback: string) {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;
}

export function BursaryApplyDialog({
  bursary,
  onClose,
  onApplied,
}: {
  bursary: ApplyBursary;
  onClose: () => void;
  onApplied: (id: string) => void;
}) {
  const [statement, setStatement] = useState('');
  const [income, setIncome] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (statement.trim().length < 20) {
      toast.error('Please describe your financial need (at least 20 characters).');
      return;
    }
    if (income === '' || Number(income) < 0) {
      toast.error('Please enter your household monthly income.');
      return;
    }
    if (!consent) {
      toast.error('Please accept the data privacy consent to continue.');
      return;
    }
    setSubmitting(true);
    try {
      await createApplication({
        type: 'Bursary',
        programId: String(bursary.id),
        title: bursary.title,
        programName: bursary.title,
        notes: `Statement of need: ${statement.trim()}`,
        formData: {
          statement: statement.trim(),
          householdMonthlyIncome: Number(income),
          privacyConsent: true,
        },
      });
      toast.success(`Application for "${bursary.title}" submitted. Track it on your dashboard.`);
      onApplied(String(bursary.id));
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not submit your application. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={bursary.title}
      description={[bursary.type, formatCurrency(bursary.amount), bursary.deadline ? `Deadline ${formatDate(bursary.deadline)}` : null].filter(Boolean).join(' · ')}
      maxWidth="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={submit} disabled={submitting} className="font-bold">
            {submitting ? 'Submitting...' : 'Submit application'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="bursary-need" className={label}>
            Statement of financial need
          </label>
          <textarea
            id="bursary-need"
            rows={4}
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            placeholder="Briefly describe your situation and why you need this help."
            className={`${field} py-2.5 leading-relaxed`}
          />
          <p className="m-0 mt-1 text-xs text-[var(--ink-soft)]">{statement.trim().length < 20 ? `At least 20 characters (${statement.trim().length}/20)` : 'Looks good.'}</p>
        </div>
        <div>
          <label htmlFor="bursary-income" className={label}>
            Household monthly income (PHP)
          </label>
          <input id="bursary-income" type="number" min={0} inputMode="numeric" value={income} onChange={(e) => setIncome(e.target.value)} className={`${field} h-10`} />
        </div>
        <label className="flex items-start gap-2.5 text-xs text-[var(--ink-soft)] leading-relaxed cursor-pointer">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]" />
          <span>
            I consent to the processing of my data under RA 10173 (Data Privacy Act) and certify that the information above is true. The scholarship office may ask for
            supporting documents, such as a Barangay Certificate of Indigency, during review.
          </span>
        </label>
      </div>
    </Modal>
  );
}
