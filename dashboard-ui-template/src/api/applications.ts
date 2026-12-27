// Demo data in place of the real API.
const DEMO_APPLICATIONS = [
  {
    id: 101,
    type: 'Scholarship',
    status: 'assessment',
    program_name: 'Quezon City Academic Excellence Scholarship',
    reference_id: 'APP-QC-2026-0101',
    submission_date: '2026-11-18',
  },
  {
    id: 102,
    type: 'Bursary',
    status: 'approved',
    program_name: 'QC Emergency Education Bursary',
    reference_id: 'BUR-2026-0102',
    submission_date: '2026-11-25',
    amount: 5000,
  },
  {
    id: 103,
    type: 'Work-Study',
    status: 'under review',
    program_name: 'Library Assistant · QC Public Library',
    reference_id: 'WS-2026-0103',
    submission_date: '2026-12-02',
  },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getMyApplications = async (params?: { status?: string; type?: string }) => {
  await wait(500);
  const type = params?.type?.toLowerCase();
  const data = type ? DEMO_APPLICATIONS.filter((a) => a.type.toLowerCase() === type) : DEMO_APPLICATIONS;
  return { data: data as any[] };
};
