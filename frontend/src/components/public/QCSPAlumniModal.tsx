import React, { useState } from 'react';
import { X, GraduationCap, Award, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { PhoneInput } from '../ui/PhoneInput';
import { isValidPHMobile } from '../../utils/phoneFormatter';

interface QCSPAlumniModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QCSPAlumniModal: React.FC<QCSPAlumniModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    batchYear: '2024',
    course: '',
    university: 'Quezon City University (QCU)',
    employmentStatus: 'Employed',
    employer: '',
    jobTitle: '',
    monthlyIncome: '₱25,000 - ₱40,000',
    email: '',
    phone: '',
    testimonial: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPHMobile(formData.phone)) {
      toast.error('Please enter a valid 10-digit Philippine mobile number (e.g. +63 917 123 4567).');
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
      toast.success('QCSP Alumni Information Sheet submitted successfully!');
    }, 1000);
  };

  const handleReset = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[var(--surface)] rounded-[var(--gs-radius)] border border-[var(--line)] shadow-[var(--shadow-lg)] overflow-hidden flex flex-col max-h-[90vh] transition-colors">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line-soft)] bg-[var(--surface-2)] ">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex items-center justify-center font-bold">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-lg text-[var(--ink)] leading-tight">
                QCSP Alumni Information Sheet
              </h2>
              <p className="text-xs text-[var(--ink-soft)] font-medium">
                Quezon City Scholarship Program — Graduate Tracer Form
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface)] p-2 text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 bg-[var(--surface)] text-[var(--ink)] ">
          {submitted ? (
            <div className="py-8 text-center space-y-4 animate-in zoom-in-95 duration-200">
              <div className="h-16 w-16 bg-[var(--ok-soft)] text-[var(--ok)] rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading font-bold text-xl text-[var(--ink)] ">
                  Thank You, QCSP Alumnus!
                </h3>
                <p className="text-xs text-[var(--ink-soft)] max-w-md mx-auto leading-relaxed">
                  Your Alumni Information Sheet has been officially recorded in the Quezon City Scholar Tracer Database. We appreciate your continuous support as a QC Pride Alumni.
                </p>
              </div>

              <div className="p-4 bg-[var(--surface-2)] rounded-[var(--gs-radius)] border border-[var(--line)] text-left text-xs space-y-1 max-w-md mx-auto">
                <p className="font-bold text-[var(--ink)] ">Submission Summary:</p>
                <p className="text-[var(--ink-soft)] "><span className="font-semibold text-[var(--ink)] ">Name:</span> {formData.fullName || 'Registered Scholar'}</p>
                <p className="text-[var(--ink-soft)] "><span className="font-semibold text-[var(--ink)] ">Batch:</span> {formData.batchYear} • {formData.course}</p>
                <p className="text-[var(--ink-soft)] "><span className="font-semibold text-[var(--ink)] ">Status:</span> {formData.employmentStatus} at {formData.employer || 'N/A'}</p>
              </div>

              <div className="pt-2">
                <Button variant="primary" size="md" onClick={handleReset} className="font-bold px-6">
                  Close & Return
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3.5 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] rounded-[var(--gs-radius)] text-xs text-[var(--heading)] flex items-start gap-2.5">
                <Award className="h-4 w-4 text-[var(--brand)] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  This Information Sheet helps the Quezon City Local Government monitor alumni career trajectories, measure scholarship impact, and invite graduates to QCSP networking events.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)] ">1. Personal & Academic Info</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      placeholder="e.g. Maria Santos"
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Graduation / Batch Year *</label>
                    <select
                      value={formData.batchYear}
                      onChange={(e) => setFormData({ ...formData, batchYear: e.target.value })}
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    >
                      {['2025', '2024', '2023', '2022', '2021', '2020', 'Prior to 2020'].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Course / Degree Completed *</label>
                    <input
                      type="text"
                      required
                      value={formData.course}
                      onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                      placeholder="e.g. BS Information Technology"
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Graduating University *</label>
                    <select
                      value={formData.university}
                      onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    >
                      <option value="Quezon City University (QCU)">Quezon City University (QCU)</option>
                      <option value="University of the Philippines Diliman">University of the Philippines Diliman</option>
                      <option value="Polytechnic University of the Philippines">Polytechnic University of the Philippines</option>
                      <option value="Technological University of the Philippines">Technological University of the Philippines</option>
                      <option value="Other Quezon City College/University">Other QC Institution</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)] ">2. Current Employment Tracer</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Employment Status *</label>
                    <select
                      value={formData.employmentStatus}
                      onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    >
                      <option value="Employed">Employed (Full-Time / Part-Time)</option>
                      <option value="Self-Employed / Entrepreneur">Self-Employed / Business Owner</option>
                      <option value="Pursuing Higher Studies">Pursuing Master's / Law / Higher Studies</option>
                      <option value="Seeking Employment">Seeking Job Opportunities</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Current Job Title / Position</label>
                    <input
                      type="text"
                      value={formData.jobTitle}
                      onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                      placeholder="e.g. Software Engineer / Data Analyst"
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Employer / Company Name</label>
                    <input
                      type="text"
                      value={formData.employer}
                      onChange={(e) => setFormData({ ...formData, employer: e.target.value })}
                      placeholder="e.g. Globe Telecom / QC LGU"
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Monthly Salary Range</label>
                    <select
                      value={formData.monthlyIncome}
                      onChange={(e) => setFormData({ ...formData, monthlyIncome: e.target.value })}
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    >
                      <option value="Below ₱20,000">Below ₱20,000</option>
                      <option value="₱20,000 - ₱35,000">₱20,000 - ₱35,000</option>
                      <option value="₱35,000 - ₱50,000">₱35,000 - ₱50,000</option>
                      <option value="Above ₱50,000">Above ₱50,000</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)] ">3. Contact Updates & Testimonial</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-[var(--ink)] mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="alumni@gmail.com"
                      className="w-full h-10 px-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs"
                    />
                  </div>

                  <div>
                    <PhoneInput
                      id="alumniPhone"
                      label="Mobile Number"
                      required
                      value={formData.phone}
                      onChange={(val) => setFormData({ ...formData, phone: val })}
                      helperText="Limits to 10 digits after +63"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[var(--ink)] text-xs mb-1">QCSP Message / Feedback for Future Scholars</label>
                  <textarea
                    rows={2}
                    value={formData.testimonial}
                    onChange={(e) => setFormData({ ...formData, testimonial: e.target.value })}
                    placeholder="Share how QCSP supported your college journey..."
                    className="w-full p-3 bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] rounded-[var(--gs-radius-sm)] text-xs focus:outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] shadow-xs resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--line-soft)] ">
                <Button type="button" variant="outline" size="md" onClick={onClose} className="font-bold">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" disabled={isSubmitting} className="font-bold px-6">
                  {isSubmitting ? 'Submitting...' : 'Submit Information Sheet →'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
