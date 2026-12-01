import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  ChevronDown,
  FileText,
  CheckCircle2,
  BookOpen,
  AlertTriangle,
  X
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  saveActiveStudentApplication,
  clearActiveStudentApplication,
} from '../../utils/scholarshipPrograms';
import { getMyApplications } from '../../api/applications';
import { getScholarships } from '../../api/scholarships';
import { useWebSocket } from '../../context/WebSocketContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
interface SubCategoryInfo {
  id: string;
  title: string;
  tuitionGrant: string;
  stipend: string;
  totalMax: string;
  qualifications: string[];
  documents: string[];
}

interface ScholarshipProgramCategory {
  id: string;
  title: string;
  shortTitle: string;
  level: string;
  badge: string;
  summary: string;
  subCategories: SubCategoryInfo[];
}

const SCHOLARSHIP_DATA: ScholarshipProgramCategory[] = [
  {
    id: 'shs',
    title: 'Scholarship for Senior High School Students',
    shortTitle: 'Senior High School',
    level: 'Grades 11 & 12',
    badge: 'SHS Level',
    summary: 'Financial support for deserving junior high school completers transitioning into Senior High School academic or technical-vocational tracks.',
    subCategories: [
      {
        id: 'shs-academic',
        title: 'Academic Scholarship',
        tuitionGrant: 'PHP 20,000',
        stipend: 'PHP 10,000',
        totalMax: 'PHP 30,000 / school year',
        qualifications: [
          'Must graduate from junior high school with Academic Honors (Rank 1-10) or with top 10 highest overall GWA.',
          'Must have a General Weighted Average (GWA) of at least 89% or its equivalent.',
          'Bona fide Quezon City resident with valid QCitizen ID.',
          'Enrolled in a recognized private or public Senior High School.',
        ],
        documents: [
          'Proof of academic honors received or certification that GWA is within the top 10 highest overall.',
          'Copy of Form 137 / 138 (Report Card) showing GWA >= 89%.',
          'Certificate of Enrollment / Registration in Senior High School.',
          'Proof of QC Residency (Barangay Clearance / QCitizen ID).',
        ],
      },
      {
        id: 'shs-specialized',
        title: 'Specialized Track Scholarship',
        tuitionGrant: 'PHP 20,000',
        stipend: 'PHP 10,000',
        totalMax: 'PHP 30,000 / school year',
        qualifications: [
          'Must be enrolled at a Specialized Public Senior High School located outside of his/her district of residence.',
          'Must have a General Weighted Average (GWA) of at least 89% or its equivalent.',
          'QC resident with active enrollment credentials.',
        ],
        documents: [
          'Certification of Enrollment from the specialized public Senior High School.',
          'Official Report Card with GWA >= 89%.',
          'Proof of QC residency.',
        ],
      },
      {
        id: 'shs-athletic',
        title: 'Athletic and Arts Scholarship',
        tuitionGrant: 'PHP 20,000',
        stipend: 'PHP 10,000',
        totalMax: 'PHP 30,000 / school year',
        qualifications: [
          'Must be a recent recipient of a major award for sports or arts, or a current member of a sports/arts program recognized by the city.',
          'Must have a General Weighted Average (GWA) of at least 85% or its equivalent.',
        ],
        documents: [
          'Proof of recent major sports or arts award/recognition, or official certificate of membership in recognized sports/arts varsity or troupe.',
          'Official Report Card with GWA >= 85%.',
          'Endorsement from sports/arts trainer or school head.',
        ],
      },
      {
        id: 'shs-youth-leaders',
        title: 'Youth Leaders Scholarship',
        tuitionGrant: 'PHP 20,000',
        stipend: 'PHP 10,000',
        totalMax: 'PHP 30,000 / school year',
        qualifications: [
          'Must be a recent recipient of a recognized leadership award or currently serve as an official of Sangguniang Kabataan (SK), Supreme Student Government (SSG), or QC-registered Youth Organizations.',
          'Must have a General Weighted Average (GWA) of at least 85% or its equivalent.',
        ],
        documents: [
          'Proof of leadership award received or Certificate of Incumbency / Oath of Office (SK / SSG / Youth Org).',
          'Official Report Card with GWA >= 85%.',
          'Barangay or Youth Affairs certification.',
        ],
      },
    ],
  },
  {
    id: 'tertiary',
    title: 'Scholarship for Tertiary (College) Students',
    shortTitle: 'Tertiary / College',
    level: 'Undergraduate Degrees',
    badge: 'Undergraduate',
    summary: 'Comprehensive financial assistance and allowances for Quezon City undergraduate students enrolled in state, local, or private universities.',
    subCategories: [
      {
        id: 'tertiary-excel',
        title: 'QC Excel Scholarship',
        tuitionGrant: 'PHP 110,000',
        stipend: 'PHP 50,000',
        totalMax: 'PHP 160,000 / school year',
        qualifications: [
          'Must be an incoming freshman / 1st year tertiary student at time of application.',
          'Enrolled or accepted in priority courses/specializations identified by QC Government (STEM, Data Science, Urban Planning, Allied Health).',
          'Must pass interviews and aptitude / psychological tests administered by QC Government.',
          'Must show proof of leadership / volunteer work / socio-civic engagements.',
          'Must maintain a General Weighted Average (GWA) of at least 1.75 (or 90%).',
        ],
        documents: [
          'Proof of leadership position held / volunteer work / social civic engagement.',
          'At least two (2) written endorsement letters from academic mentors or community heads.',
          'Certificate of Enrollment in an approved priority course.',
          'Senior High School Report Card (GWA >= 1.75 equivalent).',
        ],
      },
      {
        id: 'tertiary-academic',
        title: 'Academic Scholarship (Tertiary)',
        tuitionGrant: 'PHP 80,000',
        stipend: 'PHP 25,000',
        totalMax: 'PHP 105,000 / school year',
        qualifications: [
          'Must graduate from senior high school with Academic Honors (Rank 1-10) or top 10 highest overall GWA.',
          'Must have a General Weighted Average (GWA) of at least 1.75 or its equivalent.',
          'Enrolled in an accredited tertiary institution in Metro Manila.',
        ],
        documents: [
          'Official certification of graduating with Academic Honors (Rank 1-10) or top 10 GWA.',
          'Certified True Copy of Grades / Official Transcript of Records (GWA >= 1.75).',
          'Certificate of Registration (COR).',
        ],
      },
      {
        id: 'tertiary-athletic',
        title: 'Athletic and Arts Scholarship (Tertiary)',
        tuitionGrant: 'PHP 55,000',
        stipend: 'PHP 25,000',
        totalMax: 'PHP 80,000 / school year',
        qualifications: [
          'Must be a recent recipient of a major individual award for sports or arts, or a current member of a recognized varsity or arts team.',
          'Must have a General Weighted Average (GWA) of at least 2.5 or its equivalent (no failing marks).',
        ],
        documents: [
          'Proof of major individual award/recognition in regional, national, or collegiate sports/arts competitions.',
          'Official certificate of active varsity/arts membership from the university athletics/culture office.',
          'Transcript of Records / Semestral grades (GWA >= 2.5).',
        ],
      },
      {
        id: 'tertiary-youth-leaders',
        title: 'Youth Leaders Scholarship (Tertiary)',
        tuitionGrant: 'PHP 55,000',
        stipend: 'PHP 25,000',
        totalMax: 'PHP 80,000 / school year',
        qualifications: [
          'Must be a recent recipient of a city leadership award or current official of Sangguniang Kabataan (SK), University Student Council (USC/SSG), or QC-registered youth organization.',
          'Must maintain a General Weighted Average (GWA) of at least 2.5 or its equivalent.',
        ],
        documents: [
          'Certificate of Appointment/Election or Incumbency for SK, Student Council, or Youth Organization.',
          'Transcript of Records with GWA >= 2.5.',
          'Socio-civic leadership accomplishment portfolio.',
        ],
      },
      {
        id: 'tertiary-economic',
        title: 'Economic Scholarship (Need-Based)',
        tuitionGrant: 'PHP 5,000 / semester (PHP 10,000 / school year)',
        stipend: 'PHP 5,000 / semester (PHP 10,000 / school year)',
        totalMax: 'PHP 10,000 / semester (PHP 20,000 / school year)',
        qualifications: [
          'Must belong to a household within low-middle income to poverty threshold levels, OR belong to vulnerable sectors: displaced families in QC, PWDs, Kasambahays/household helpers, ALS graduates, solo parents, children of incarcerated parents, children of tricycle drivers/operators.',
          'Must maintain a passing General Weighted Average (GWA >= 3.0 / 75%).',
        ],
        documents: [
          'Certificate of Indigency from Barangay or QC Social Services Development Department (SSDD).',
          'Sectoral proof: SSS Kasambahay registration, Solo Parent ID, PWD ID, ALS Certificate of Equivalency, or Driver/Operator franchise certification.',
          'Latest Income Tax Return (ITR), BIR Certificate of Tax Exemption, or Affidavit of Low/No Income.',
          'Latest Certificate of Registration (COR) and grades.',
        ],
      },
      {
        id: 'tertiary-filipino',
        title: 'Manuel L. Quezon Filipino Language and Literature Scholarship',
        tuitionGrant: 'PHP 80,000',
        stipend: 'PHP 25,000',
        totalMax: 'PHP 105,000 / school year',
        qualifications: [
          'Incoming freshman / first-year college student enrolled in a degree related to Filipino Language, Literature, or Panitikan.',
          'Must pass interview/aptitude assessment (may be waived upon proof of published literary work, campus journal, or national awards).',
          'Must maintain a GWA of at least 1.75 or equivalent.',
        ],
        documents: [
          'Writing portfolio in Filipino (published articles, school publications, poems, or essays).',
          'Certificates from literary workshops or competition awards.',
          'Transcript of Records / High school grades.',
        ],
      },
    ],
  },
  {
    id: 'postgrad',
    title: 'Scholarship for Postgraduate Students',
    shortTitle: 'Postgraduate',
    level: 'Master’s / Doctorate Degrees',
    badge: 'Postgraduate / LGU Staff',
    summary: 'Continuing higher education grants for Quezon City Government personnel and partner civil servants pursuing masteral or doctoral studies.',
    subCategories: [
      {
        id: 'postgrad-thesis',
        title: 'Postgraduate Educational & Thesis Grant',
        tuitionGrant: 'PHP 55,000',
        stipend: 'PHP 50,000**',
        totalMax: 'PHP 105,000 / school year',
        qualifications: [
          'Must be employed within the Quezon City Government or with offices/units working with QC Government for at least 1 year.',
          'Must maintain a General Weighted Average (GWA) of at least 2.5 or its postgraduate equivalent.',
          'Enrolled in an accredited master’s or doctoral degree program in Metro Manila.',
        ],
        documents: [
          'Proof of Employment indicating salary grade level and permanent/contractual position held.',
          'Official recommendation letter from Department/Office/Unit Head.',
          'Official proof stating duties, responsibilities, and study alignment.',
          'Certificate of Enrollment / Registration in postgraduate school.',
        ],
      },
    ],
  },
  {
    id: 'continuing-vocational',
    title: 'Scholarship for Continuing Education & Vocational Courses',
    shortTitle: 'Vocational & Licensure',
    level: 'Short Courses & Review Aid',
    badge: 'Tech-Voc & Board Review',
    summary: 'Targeted financial assistance for Quezon City students taking technical-vocational modules, TESDA courses, or board/bar exam reviews.',
    subCategories: [
      {
        id: 'continuing-vocational',
        title: 'Continuing Education & Vocational Grant',
        tuitionGrant: '— (Direct Aid)',
        stipend: 'PHP 10,000',
        totalMax: 'PHP 10,000 stipend',
        qualifications: [
          'Must be enrolled in short courses, technical-vocational training, or licensure/board/bar exam review courses.',
          'Training institution or review center must be accredited and recognized by the city.',
          'QC resident with active enrollment status.',
        ],
        documents: [
          'Course or Training Curriculum outline from the accredited center.',
          'Certification of Enrollment from training center or review academy.',
          'Bounded QC ID and proof of residence.',
          '2-Minute Application Video explaining study goals and civic commitment.',
        ],
      },
    ],
  },
  {
    id: 'creative-writing',
    title: 'Scholarship for Filipino Language & Creative Writing Practitioners',
    shortTitle: 'Creative Writing & Literary',
    level: 'Specialized Cultural Grant',
    badge: 'Literary & Arts',
    summary: 'Stipends and publication subsidies for students, educators, and creative writers advancing the national language and Philippine literature.',
    subCategories: [
      {
        id: 'creative-writing',
        title: 'Creative Writing and Literary Grant',
        tuitionGrant: '— (Direct Grant)',
        stipend: '₱10,000 + ₱30,000 (Pub. Aid)',
        totalMax: 'Up to PHP 40,000',
        qualifications: [
          'Must be a student, educator, or practitioner of Filipino language, literature, or creative writing.',
          'Must show proof of acceptance or certification of publication from a recognized publisher or literary institution.',
          'Must demonstrate active involvement and portfolio in Filipino literary works (poetry, fiction, essay, drama).',
        ],
        documents: [
          'Writing Portfolio written in Filipino (school publications, campus journals, original creative literary work).',
          'Writing plan and manuscript related to the work to be published.',
          'Certification from authorized book publisher recognized by National Book Development Board (NBDB) or Komisyon sa Wikang Filipino (KWF).',
          'Publisher details (title, date, publisher, ISBN/ISSN if available).',
        ],
      },
    ],
  },
];

export const ScholarProgAvailablePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [eservicesOpen, setEservicesOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const [openCategoryAccordion, setOpenCategoryAccordion] = useState<string>('');
  const [blockedModalOpen, setBlockedModalOpen] = useState(false);

  const [activeApp, setActiveApp] = useState<any | null>(null);
  const { subscribeToTable } = useWebSocket();

  const syncApplicationFromDb = React.useCallback(async () => {
    if (!user) {
      setActiveApp(null);
      return;
    }
    try {
      const res = await getMyApplications();
      const apps = Array.isArray(res.data) ? res.data : [];
      const active = apps.find((a: any) => {
        const s = String(a.status || '').toLowerCase();
        return s !== 'rejected' && s !== 'cancelled';
      });

      if (active) {
        const unified = {
          id: active.reference_id || active.application_code || active.id,
          program_name: active.program_name || active.title,
          scholarshipTitle: active.program_name || active.title,
          status: active.status,
          submissionDate: active.submission_date,
        };
        saveActiveStudentApplication(unified);
        setActiveApp(unified);
      } else {
        clearActiveStudentApplication(user.email);
        setActiveApp(null);
      }
    } catch (err) {
      console.warn('[ScholarProgAvailablePage] Error checking applications:', err);
    }
  }, [user]);

  const [dbScholarships, setDbScholarships] = useState<any[]>([]);

  const fetchScholarshipsFromDb = React.useCallback(async () => {
    try {
      const res = await getScholarships();
      if (Array.isArray(res.data)) {
        setDbScholarships(res.data);
      }
    } catch (err) {
      console.warn('[ScholarProgAvailablePage] Error fetching scholarships from DB:', err);
    }
  }, []);

  useEffect(() => {
    fetchScholarshipsFromDb();
  }, [fetchScholarshipsFromDb]);

  useEffect(() => {
    const unsub = subscribeToTable('scholarships', () => {
      fetchScholarshipsFromDb();
    });
    return () => unsub();
  }, [subscribeToTable, fetchScholarshipsFromDb]);

  useEffect(() => {
    const unsub = subscribeToTable('applications', () => {
      syncApplicationFromDb();
      fetchScholarshipsFromDb();
    });
    return () => unsub();
  }, [subscribeToTable, syncApplicationFromDb, fetchScholarshipsFromDb]);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('eduscholar_app_sync');
      channel.onmessage = (e) => {
        if (e.data?.type === 'APPLICATION_UPDATED') {
          syncApplicationFromDb();
        }
      };
      return () => channel.close();
    }
  }, [syncApplicationFromDb]);

  const handleApply = async (programId: string) => {
    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent('/student/application-form?program=' + programId));
      return;
    }

    try {
      const res = await getMyApplications();
      const apps = Array.isArray(res.data) ? res.data : [];
      const active = apps.find((a: any) => {
        const s = String(a.status || '').toLowerCase();
        return s !== 'rejected' && s !== 'cancelled';
      });

      if (active) {
        const unified = {
          id: active.reference_id || active.application_code || active.id,
          program_name: active.program_name || active.title,
          scholarshipTitle: active.program_name || active.title,
          status: active.status,
          submissionDate: active.submission_date,
        };
        saveActiveStudentApplication(unified);
        setActiveApp(unified);
        setBlockedModalOpen(true);
        return;
      }

      clearActiveStudentApplication(user.email);
      setActiveApp(null);
      navigate('/student/application-form?program=' + programId);
    } catch (err) {
      if (activeApp) {
        setBlockedModalOpen(true);
        return;
      }
      navigate('/student/application-form?program=' + programId);
    }
  };

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (eservicesOpen && !target.closest('.prog-eservices-dropdown')) {
        setEservicesOpen(false);
      }
      if (userDropdownOpen && !target.closest('.prog-user-dropdown')) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [eservicesOpen, userDropdownOpen]);

  return (
    <div className="min-h-screen bg-[var(--surface-2)] text-[var(--ink)] font-sans selection:bg-primary/20 transition-colors duration-200 flex flex-col justify-between gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/education-scholarship', label: t('nav.eduScholarTitle') }}
        current={t('prog.breadcrumb')}
        title={t('prog.heroTitle')}
        description={t('prog.heroSubtitle')}
      />

      <main className="max-w-7xl mx-auto space-y-8 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-300 pb-16 flex-1 w-full">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading font-bold text-xl text-[var(--ink)] ">
                {t('prog.accordionTitle')}
              </h2>
              <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                {t('prog.accordionSubtitle')}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {SCHOLARSHIP_DATA.map((cat) => {
              const isOpen = openCategoryAccordion === cat.id;

              return (
                <Card
                  key={cat.id}
                  className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-sm)] overflow-hidden transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenCategoryAccordion(isOpen ? '' : cat.id)}
                    className="w-full p-6 text-left flex items-center justify-between gap-4 hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] font-bold">
                        <GraduationCap className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-heading font-bold text-lg text-[var(--ink)] ">
                            {cat.title}
                          </h3>
                          <Badge variant="primary" size="sm" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] font-bold">
                            {cat.badge}
                          </Badge>
                        </div>
                        <p className="text-xs text-[var(--ink-soft)] mt-1 max-w-2xl">
                          {cat.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-bold text-[var(--brand)] hidden sm:inline">
                        {isOpen ? 'Collapse Track Info' : `View ${cat.subCategories.length} Sub-Categories`}
                      </span>
                      <div className={`p-2 rounded-[var(--gs-radius-sm)] bg-[var(--surface-3)] text-[var(--ink-soft)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                        <ChevronDown className="h-4 w-4" />
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="p-6 pt-0 border-t border-[var(--line-soft)] space-y-6 animate-in fade-in duration-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
                        {cat.subCategories.map((sub, idx) => (
                          <Card
                            key={idx}
                            className="bg-[var(--surface-2)] border border-[var(--line)] rounded-[var(--gs-radius)] p-5 flex flex-col justify-between space-y-4"
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="font-heading font-bold text-base text-[var(--ink)] ">
                                  {sub.title}
                                </h4>
                                <Badge variant="success" size="sm" className="font-bold shrink-0">
                                  {sub.totalMax}
                                </Badge>
                              </div>

                              {(() => {
                                const dbMatch = dbScholarships.find((s) => {
                                  const pCode = String(s.program_code || s.id || '').toLowerCase();
                                  const pTitle = String(s.title || s.short_title || '').toLowerCase();
                                  const subIdClean = String(sub.id || '').toLowerCase();
                                  const subTitleClean = String(sub.title || '').toLowerCase();

                                  return (
                                    pCode.includes(subIdClean) ||
                                    subIdClean.includes(pCode) ||
                                    pTitle.includes(subTitleClean) ||
                                    subTitleClean.includes(pTitle)
                                  );
                                });

                                const slots = dbMatch?.slots ? Number(dbMatch.slots) : 500;
                                const applied = dbMatch?.applied_count !== undefined
                                  ? Number(dbMatch.applied_count)
                                  : (dbMatch?.appliedCount !== undefined ? Number(dbMatch.appliedCount) : 0);
                                const available = dbMatch?.available_slots !== undefined
                                  ? Number(dbMatch.available_slots)
                                  : Math.max(0, slots - applied);

                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                    <div className="p-2.5 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
                                      <span className="text-[0.72rem] text-[var(--ink-soft)] font-semibold block">Tuition Fee Grant</span>
                                      <span className="font-bold text-[var(--brand)] ">{sub.tuitionGrant}</span>
                                    </div>
                                    <div className="p-2.5 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
                                      <span className="text-[0.72rem] text-[var(--ink-soft)] font-semibold block">Living Stipend</span>
                                      <span className="font-bold text-[var(--ok)] ">{sub.stipend}</span>
                                    </div>
                                    <div className="p-2.5 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[var(--line)] ">
                                      <span className="text-[0.72rem] text-[var(--ink-soft)] font-semibold block">Live Available Slots</span>
                                      <span className="font-bold text-[var(--warn)] flex items-center gap-1 mt-0.5">
                                        <span className="h-2 w-2 rounded-full bg-[var(--warn)] animate-pulse shrink-0" />
                                        {available.toLocaleString()} / {slots.toLocaleString()} slots
                                      </span>
                                    </div>
                                  </div>
                                );
                              })()}

                              <div className="space-y-1.5 pt-1">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-soft)] flex items-center gap-1.5">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand)]" /> Qualifications & GWA
                                </span>
                                <ul className="space-y-1 text-xs text-[var(--ink)] pl-1">
                                  {sub.qualifications.map((q, qIdx) => (
                                    <li key={qIdx} className="flex items-start gap-2">
                                      <span className="text-[var(--brand)] font-bold">•</span>
                                      <span>{q}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="space-y-1.5 pt-1 border-t border-[var(--line)] ">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-soft)] flex items-center gap-1.5">
                                  <FileText className="h-3.5 w-3.5 text-[var(--warn)]" /> Documentary Attachments
                                </span>
                                <ul className="space-y-1 text-xs text-[var(--ink-soft)] pl-1">
                                  {sub.documents.map((d, dIdx) => (
                                    <li key={dIdx} className="flex items-start gap-2">
                                      <span className="text-[var(--warn)] font-bold">•</span>
                                      <span>{d}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>

                            <div className="pt-2">
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleApply(sub.id)}
                                className="w-full font-bold text-xs bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white cursor-pointer shadow-xs hover:shadow-[var(--shadow-sm)] transition-all"
                              >
                                Apply for {sub.title} →
                              </Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>

        <section className="pt-4 space-y-6">
          <Card className="bg-[linear-gradient(120deg,var(--navy),var(--brand-dark))] border-transparent text-white rounded-[var(--gs-radius)] p-8 shadow-[var(--shadow)]">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center md:text-left max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-blue-200">
                  <BookOpen className="h-4 w-4 text-amber-300" />
                  <span>QCSP Policy Handbook & Step-by-Step Guide</span>
                </div>
                <h3 className="font-heading font-bold text-2xl sm:text-3xl text-white">
                  Looking for the Official Grant Matrix & Procedures?
                </h3>
                <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                  Review the complete tuition fee and living stipend breakdown table, 10-step new applicant procedure, semestral renewal guide, and Scholarship Screening Committee (SSC) governance.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
                <Link to="/scholar-eguide">
                  <Button variant="secondary" size="md" className="bg-[var(--surface)] text-[var(--heading)] font-bold hover:bg-[var(--brand-soft)] shadow-[var(--shadow-sm)]">
                    Open Scholar E-Guide →
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={() => handleApply('shs-academic')}
                  className="font-bold px-5 py-2.5 rounded-[var(--gs-radius-sm)] text-sm bg-[var(--brand)] hover:bg-[var(--brand)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/30 transition-all cursor-pointer"
                >
                  Start New Application →
                </button>
              </div>
            </div>
          </Card>
        </section>
      </main>

      {blockedModalOpen && activeApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] p-6 sm:p-8 max-w-lg w-full shadow-[var(--shadow-lg)] space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center font-bold shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] ">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-[var(--ink)] leading-snug">
                    Active Scholarship Application Detected
                  </h3>
                  <p className="text-xs text-[var(--ink-soft)] font-medium">
                    Quezon City Scholarship Program (QCSP) Policy
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlockedModalOpen(false)}
                className="p-2 rounded-[var(--gs-radius-sm)] text-[var(--ink-soft)] hover:text-[var(--ink-soft)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] space-y-2 text-xs text-[var(--ink)] leading-relaxed">
              <p className="font-bold">
                You currently have an active submitted application on record:
              </p>
              <div className="bg-[var(--surface)] p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] space-y-1">
                <p className="font-bold text-[var(--ink)] text-xs">
                  {activeApp.program_name || activeApp.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-[var(--ink-soft)] ">
                  <span>Status:</span>
                  <span className="font-bold text-[var(--brand)] capitalize">
                    {activeApp.status || 'Under Review'}
                  </span>
                  <span>•</span>
                  <span>ID: {activeApp.id || activeApp.scholarshipId || 'QCSP-2026-REF'}</span>
                </div>
              </div>
              <p className="text-[11px] text-[var(--warn)] ">
                *In accordance with QCSP Committee Governance, applicants may only hold <strong>one (1) active scholarship program application</strong> at a time. Duplicate submissions to other programs are disabled while this application is in process.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBlockedModalOpen(false)}
                className="font-bold"
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)]"
              >
                Track My Application →
              </Button>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
};

export default ScholarProgAvailablePage;
