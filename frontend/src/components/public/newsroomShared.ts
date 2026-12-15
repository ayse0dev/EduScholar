import type { NewsroomPost, PostKind } from '../../api/newsroom';

export type Lang = (en: string, tl: string) => string;

export const kindLabel = (kind: PostKind, L: Lang) =>
  kind === 'project' ? L('Project & event', 'Proyekto at event') : kind === 'win' ? L('Win', 'Tagumpay') : L('System update', 'Update sa sistema');

export const postTitle = (p: NewsroomPost, tagalog: boolean) => (tagalog && p.title_tl) || p.title;
export const postBody = (p: NewsroomPost, tagalog: boolean) => (tagalog && p.body_tl) || p.body;

export const postDate = (p: NewsroomPost, tagalog: boolean): string | null => {
  if (!p.event_date) return null;
  const d = new Date(`${p.event_date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(tagalog ? 'fil-PH' : 'en-PH', { month: 'long', day: 'numeric', year: 'numeric' });
};

const seed = (
  id: number,
  file: string,
  alt: string,
  title: string,
  title_tl: string,
  body: string,
  body_tl: string,
  place: string,
  event_date: string | null
): NewsroomPost => ({
  id: -id,
  kind: 'project',
  title,
  title_tl,
  body,
  body_tl,
  place,
  event_date,
  image_alt: alt,
  status: 'published',
  has_upload: false,
  image_url: `/projects/${file}`,
  facebook_post_id: null,
  facebook_error: null,
  created_at: '2026-08-25T00:00:00Z',
  updated_at: '2026-08-25T00:00:00Z',
});

export const FALLBACK_PROJECTS: NewsroomPost[] = [
  seed(1, 'linggo-ng-kabataan-2026.jpg', 'Young performers in blue costumes and youth volunteers posing under the Linggo ng Kabataan 2026 arch in front of Quezon City Hall', 'Linggo ng Kabataan 2026', 'Linggo ng Kabataan 2026', 'We joined the city’s youth week at QC City Hall, meeting students and young performers and sharing how to apply for scholarships, bursaries and work-study.', 'Nakiisa kami sa linggo ng kabataan sa QC City Hall, nakilala ang mga estudyante at kabataang performer, at ibinahagi kung paano mag-apply sa scholarship, bursary at work-study.', 'Quezon City Hall', null),
  seed(2, 'tip-qc-info-session.jpg', 'A room full of students in school uniforms seated for an EduScholar information session at TIP Quezon City', 'Campus information session', 'Information session sa kampus', 'A full room of students learned what programs are open, who qualifies and how to apply online through EduScholar.', 'Isang punong silid ng estudyante ang natuto kung anong mga programa ang bukas, sino ang kwalipikado at paano mag-apply online sa EduScholar.', 'Technological Institute of the Philippines – Quezon City', '2026-08-25'),
  seed(3, 'tip-qc-requirements-help.jpg', 'A staff member going through application papers with two students', 'One-on-one help with requirements', 'Tulong sa requirements, isa-isa', 'Staff checked students’ documents with them on the spot, so their applications are complete before they submit.', 'Sinuri ng staff ang mga dokumento ng estudyante kasama nila mismo, para kumpleto ang aplikasyon bago ipasa.', 'Technological Institute of the Philippines – Quezon City', '2026-08-25'),
  seed(4, 'tip-qc-qcydo-booth.jpg', 'Students gathered around QCYDO banners, one scanning a QR code on a poster with a phone', 'QCYDO help desk booth', 'Help desk booth ng QCYDO', 'Students scanned the QR code to open the portal and asked the Youth Development Office their questions in person.', 'Ini-scan ng mga estudyante ang QR code para buksan ang portal at personal na nagtanong sa Youth Development Office.', 'Technological Institute of the Philippines – Quezon City', '2026-08-25'),
  seed(5, 'youth-certificates.jpg', 'Young people on a stage holding certificates of participation', 'Recognising young participants', 'Pagkilala sa mga kabataang kalahok', 'Participants of a city youth program received certificates for completing their activities.', 'Tumanggap ng sertipiko ang mga kalahok ng isang youth program ng lungsod matapos ang kanilang mga aktibidad.', 'Quezon City', null),
];
