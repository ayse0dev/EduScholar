// Demo data in place of the real API.
export type AnnouncementProgram = 'General' | 'Scholarship' | 'Bursary' | 'Work-Study';

export interface AnnouncementItem {
  id: number;
  announcement_code: string;
  title: string;
  target_group: string;
  message: string;
  priority: 'normal' | 'high' | 'urgent';
  sent_by: string;
  status: 'active' | 'archived';
  program?: AnnouncementProgram;
  created_at: string;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

const DEMO: AnnouncementItem[] = [
  {
    id: 1,
    announcement_code: 'ANN-001',
    title: 'Second-semester stipends release on December 20',
    target_group: 'students',
    message:
      'Stipends for active scholars will be credited to your registered e-wallet or Landbank card on December 20.\nCheck that your payout details in your profile are correct before December 18.',
    priority: 'urgent',
    sent_by: 'City Treasury',
    status: 'active',
    program: 'Scholarship',
    created_at: daysAgo(1),
  },
  {
    id: 2,
    announcement_code: 'ANN-002',
    title: 'Renewal documents due January 10',
    target_group: 'students',
    message: 'Upload your latest Certificate of Registration and grades to the Document vault to keep your scholarship for next semester.',
    priority: 'high',
    sent_by: 'QCYDO Scholarship Office',
    status: 'active',
    program: 'Scholarship',
    created_at: daysAgo(3),
  },
  {
    id: 3,
    announcement_code: 'ANN-003',
    title: 'Emergency bursary window is open',
    target_group: 'students',
    message: 'Students affected by recent typhoons can apply for a one-time education bursary of up to ₱5,000. Apply from the Bursary programs page.',
    priority: 'normal',
    sent_by: 'QCYDO Scholarship Office',
    status: 'active',
    program: 'Bursary',
    created_at: daysAgo(5),
  },
  {
    id: 4,
    announcement_code: 'ANN-004',
    title: 'New work-study slots at city libraries',
    target_group: 'students',
    message: 'Twenty part-time library assistant positions are open for the coming semester. Shifts are flexible around your class schedule.',
    priority: 'normal',
    sent_by: 'Work-study desk',
    status: 'active',
    program: 'Work-Study',
    created_at: daysAgo(8),
  },
  {
    id: 5,
    announcement_code: 'ANN-005',
    title: 'Holiday office hours',
    target_group: 'students',
    message: 'The scholarship office is closed from December 24 to 26 and on December 31 and January 1. Online services stay available.',
    priority: 'normal',
    sent_by: 'QCYDO Scholarship Office',
    status: 'active',
    program: 'General',
    created_at: daysAgo(10),
  },
];

export const getAnnouncements = async (_params?: { targetGroup?: string; search?: string; program?: string }) => {
  await new Promise((r) => setTimeout(r, 600));
  return { data: { data: DEMO } };
};
