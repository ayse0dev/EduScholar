import React, { useState, useRef, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { api, processAiApplicationMatch } from '../../services/api';
import { toast } from 'sonner';
import { PhoneInput } from '../../components/ui/PhoneInput';
import { formatPHMobile, isValidPHMobile } from '../../utils/phoneFormatter';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  User,
  BookOpen,
  Wallet,
  UploadCloud,
  Video,
  FileText,
  ShieldCheck,
  Trash2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Lock,
  Clock,
  Info,
  WifiOff,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { INSTALLED_DEPARTMENTS } from '../../utils/departments';
import { ACADEMIC_COURSES_BY_CATEGORY, getYearLevelsForCourse } from '../../utils/courses';
import {
  getProgramById,
  getActiveStudentApplication,
  saveActiveStudentApplication,
  clearActiveStudentApplication,
  getProgramTermGrant,
  type ScholarshipProgramSpec,
} from '../../utils/scholarshipPrograms';
import { getPortalSettings, type PortalSettingsData } from '../../api/portalSettings';
import { sendSystemScholarshipNotice } from '../../utils/systemNotifications';
import {
  QC_DISTRICTS_DATA,
  getBarangaysByDistrict,
  getDistrictByBarangay,
} from '../../utils/qcDistricts';

import { PublicHeader } from '../../components/public/PublicHeader';
import { PublicPageHero } from '../../components/public/PublicPageHero';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { useDocumentVerification, isBlocking } from '../../hooks/useDocumentVerification';
import { DocumentVerifyStatus } from '../../components/student/DocumentVerifyStatus';
import type { ApplicantFacts } from '../../utils/documentCheck';
export const QC_SCHOOLS = [
  'Bestlink College of the Philippines (BCP)',
  'Quezon City University (QCU)',
  'St. Claire College of Caloocan',
];

export const SCHOOL_EMAIL_MAP: Record<string, string> = {
  'Bestlink College of the Philippines (BCP)': 'bcp.edu67@gmail.com',
  'Quezon City University (QCU)': 'qcu.edu67@gmail.com',
  'St. Claire College of Caloocan': 'stclaire.edu67@gmail.com',
};

export const getInstitutionTypeBySchool = (schoolName: string): 'Public' | 'SUC' | 'LUC' | 'Private' | '' => {
  if (!schoolName) return '';
  if (schoolName.includes('Quezon City University') || schoolName.includes('QCU')) {
    return 'LUC';
  }
  if (schoolName.includes('Bestlink') || schoolName.includes('BCP') || schoolName.includes('St. Claire')) {
    return 'Private';
  }
  return 'Private';
};

const applicationSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  middleName: z.string().optional(),
  lastName: z.string().min(1, 'Last name is required'),
  suffix: z.string().optional(),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.string().refine((val) => ['Male', 'Female'].includes(val), {
    message: 'Please select your gender',
  }),
  civilStatus: z.string().refine((val) => ['Single', 'Married', 'Widowed', 'Separated'].includes(val), {
    message: 'Please select your civil status',
  }),
  nationality: z.string().min(1, 'Nationality is required'),
  religion: z.string().optional(),
  email: z.string().email('Invalid email address'),
  mobileNumber: z.string().refine((val) => isValidPHMobile(val), {
    message: 'Please enter a valid 10-digit Philippine mobile number (e.g. +63 917 123 4567)',
  }),
  address: z.string().min(1, 'House/unit number and street address is required'),
  district: z.string().min(1, 'Please select your Quezon City District'),
  barangay: z.string().min(1, 'Please select your Quezon City Barangay'),
  city: z.string().optional().default('Quezon City'),
  province: z.string().optional().default('Metro Manila'),
  zipCode: z.string().optional().default('1100'),

  studentId: z.string().min(1, 'Student ID or LRN is required'),
  school: z.string().min(1, 'Please select your school or university'),
  unlistedSchoolName: z.string().optional(),
  unlistedSchoolAddress: z.string().optional(),
  schoolType: z.string().refine((val) => ['Private', 'Public', 'SUC', 'LUC'].includes(val), {
    message: 'Please select school institution type',
  }),
  department: z.string().min(1, 'Please select beneficiary department / college'),
  course: z.string().min(1, 'Please select your course or academic strand'),
  unlistedCourseName: z.string().optional(),
  yearLevel: z.string().refine(
    (val) =>
      ['Grade 11', 'Grade 12', '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Postgraduate / Reviewee'].includes(val),
    {
      message: 'Please select your current year / grade level',
    }
  ),
  gwa: z.preprocess(
    (val) => (val === '' || val === undefined || Number.isNaN(Number(val)) ? NaN : Number(val)),
    z.number({ message: 'Enter a valid GWA or grade percentage' })
      .min(1.0, 'Enter a valid GWA or grade percentage')
      .max(100.0, 'Enter a valid GWA or grade percentage')
  ),

  annualIncome: z.preprocess(
    (val) => (val === '' || val === undefined || Number.isNaN(Number(val)) ? NaN : Number(val)),
    z.number({ message: 'Gross annual household income is required' }).min(0, 'Income must be 0 or greater')
  ),
  incomeBracket: z.string().refine((val) => ['Low', 'Middle', 'High'].includes(val), {
    message: 'Please select household income bracket',
  }),
  numberOfSiblings: z.preprocess(
    (val) => (val === '' || val === undefined || Number.isNaN(Number(val)) ? 0 : Number(val)),
    z.number().min(0, 'Number of siblings must be 0 or greater')
  ),
  financialSupport: z.string().refine((val) => ['Parents', 'Self', 'Other'].includes(val), {
    message: 'Please select primary financial support source',
  }),
  disbursementChannel: z.string().refine(
    (val) =>
      [
        'Landbank ATM / Cash Card',
        'GCash E-Wallet',
        'Maya E-Wallet',
        'City Hall Cashier Pickup',
      ].includes(val),
    {
      message: 'Please select preferred stipend disbursement channel',
    }
  ),
  accountNumber: z.string().min(1, 'Account or Mobile number is required'),
  accountName: z.string().min(1, 'Account holder name is required'),
  isPWD: z.boolean().optional(),
  isIndigenous: z.boolean().optional(),
  is4Ps: z.boolean().optional(),
  isSoloParent: z.boolean().optional(),
  isKasambahayOrToda: z.boolean().optional(),

  termsAccepted: z.boolean().refine((val) => val === true, 'You must certify and accept the terms'),
});

type ApplicationFormData = z.infer<typeof applicationSchema>;

interface UploadedDocMeta {
  name: string;
  size: string;
  type: string;
  uploadedAt: string;
  dataUrl?: string;
}

export const ApplicationForm: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();


  const selectedProgramId = searchParams.get('program') || searchParams.get('programId') || 'shs-academic';
  const selectedProgram: ScholarshipProgramSpec = getProgramById(selectedProgramId);

  const [activeApp, setActiveApp] = useState<any | null>(null);
  const [portalSettings, setPortalSettings] = useState<PortalSettingsData | null>(null);
  const [isCheckingPortal, setIsCheckingPortal] = useState(true);

  useEffect(() => {
    const hasProgramParam = searchParams.get('program') || searchParams.get('programId');
    if (!hasProgramParam) {
      toast.info('Please select your preferred scholarship program from the catalog first.');
      navigate('/scholar-prog-available', { replace: true });
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    const existing = getActiveStudentApplication();
    if (existing) {
      setActiveApp(existing);
    }

    api.get('/applications', { params: { type: 'Scholarship' } })
      .then((res) => {
        const apps = Array.isArray(res.data) ? res.data : [];
        const activeDbApp = apps.find((a: any) => {
          const s = String(a.status || '').toLowerCase();
          return s !== 'rejected' && s !== 'cancelled';
        });
        if (activeDbApp) {
          const unifiedActive = {
            id: activeDbApp.reference_id || activeDbApp.application_code || activeDbApp.id,
            applicantName: activeDbApp.applicant_name,
            scholarshipTitle: activeDbApp.program_name || activeDbApp.title,
            program_name: activeDbApp.program_name || activeDbApp.title,
            status: activeDbApp.status,
            submissionDate: activeDbApp.submission_date,
            submitted_at: activeDbApp.created_at || activeDbApp.submission_date,
          };
          saveActiveStudentApplication(unifiedActive);
          setActiveApp(unifiedActive);
        } else {
          clearActiveStudentApplication();
          setActiveApp(null);
        }
      })
      .catch((err) => {
        console.warn('Could not query active applications from server:', err);
      });

    getPortalSettings()
      .then((res: any) => {
        if (res.data?.data) {
          setPortalSettings(res.data.data);
        }
      })
      .catch((err: any) => {
        console.warn('Failed to load portal settings in ApplicationForm:', err);
      })
      .finally(() => {
        setIsCheckingPortal(false);
      });
  }, []);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [uploadedDocs, setUploadedDocs] = useState<Record<string, UploadedDocMeta | null>>({});

  const [videoMode, setVideoMode] = useState<'link' | 'file'>('link');
  const [videoUrl, setVideoUrl] = useState<string>('');

  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});

  const [submittedApp, setSubmittedApp] = useState<any | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<any | null>(null);

  const DRAFT_STORAGE_KEY = `eduscholar_app_draft_${selectedProgramId}_${user?.email || 'guest'}`;

  const {
    register,
    handleSubmit,
    control,
    trigger,
    watch,
    reset,
    setValue,
    getValues,
    clearErrors,
    formState: { errors },
  } = useForm<ApplicationFormData>({
    mode: 'onChange',
    resolver: zodResolver(applicationSchema) as any,
    defaultValues: {
      firstName: user?.name?.split(' ')[0] || '',
      lastName: user?.name?.split(' ').slice(1).join(' ') || '',
      email: user?.email || '',
      mobileNumber: user?.phone ? formatPHMobile(user.phone) : '',
      city: 'Quezon City',
      province: user?.province || 'Metro Manila',
      district: (user as any)?.district || getDistrictByBarangay(user?.barangay) || '',
      barangay: user?.barangay || '',
      zipCode: user?.zipCode || '',
      school: '',
      department: '',
      course: '',
      disbursementChannel: '' as any,
      accountNumber: '',
      accountName: user?.name || '',
      annualIncome: '' as any,
      numberOfSiblings: 0,
      gender: '' as any,
      civilStatus: '' as any,
      schoolType: '' as any,
      yearLevel: '' as any,
      incomeBracket: '' as any,
      financialSupport: '' as any,
      nationality: 'Filipino',
      isPWD: false,
      isIndigenous: false,
      is4Ps: false,
      isSoloParent: false,
      isKasambahayOrToda: false,
      termsAccepted: false,
    },
  });

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Internet Connection Restored 🟢', {
        description: 'You are back online! All your filled information and attached documents are held safe.',
        duration: 5000,
      });
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('Internet Connection Lost 📡', {
        description: 'You are currently offline. Do not worry — all your form inputs and attached files are safely held in local storage and will stay intact.',
        duration: 8000,
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed && parsed.formData) {
          setPendingDraft(parsed);
        }
      }
    } catch (e) {
      console.warn('Could not inspect saved application draft:', e);
    }
  }, [DRAFT_STORAGE_KEY]);

  const handleApplyDraft = () => {
    if (!pendingDraft) return;
    try {
      if (pendingDraft.formData) {
        reset(pendingDraft.formData);
      }
      if (pendingDraft.currentStep) {
        setCurrentStep(pendingDraft.currentStep);
      }
      if (pendingDraft.uploadedDocs) {
        setUploadedDocs(pendingDraft.uploadedDocs);
        Object.entries(pendingDraft.uploadedDocs as Record<string, UploadedDocMeta | null>).forEach(([docId, meta]) => {
          if (meta) checkUploadedDoc(docId, meta, pendingDraft.formData || getValues());
        });
      }
      if (pendingDraft.videoUrl) {
        setVideoUrl(pendingDraft.videoUrl);
      }
      if (pendingDraft.videoMode) {
        setVideoMode(pendingDraft.videoMode);
      }
      if (pendingDraft.savedAt) {
        setDraftSavedAt(pendingDraft.savedAt);
      }
      setPendingDraft(null);
      toast.success('Previous application draft restored.');
    } catch (err) {
      console.warn('Draft restoration error:', err);
    }
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setPendingDraft(null);
      setDraftSavedAt(null);
      toast.info('Starting with a clean application form.');
    } catch (err) {
      console.warn('Draft discard error:', err);
    }
  };

  const formValues = watch();

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const draftPayload = {
          formData: formValues,
          currentStep,
          uploadedDocs,
          videoUrl,
          videoMode,
          savedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        };
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
        setDraftSavedAt(draftPayload.savedAt);
      } catch (err) {
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [formValues, currentStep, uploadedDocs, videoUrl, videoMode, DRAFT_STORAGE_KEY]);

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setDraftSavedAt(null);
      setPendingDraft(null);
      reset({
        firstName: user?.name?.split(' ')[0] || '',
        lastName: user?.name?.split(' ').slice(1).join(' ') || '',
        email: user?.email || '',
        mobileNumber: user?.phone ? formatPHMobile(user.phone) : '',
        city: 'Quezon City',
        province: user?.province || 'Metro Manila',
        district: (user as any)?.district || getDistrictByBarangay(user?.barangay) || '',
        barangay: user?.barangay || '',
        zipCode: user?.zipCode || '',
        school: '',
        department: '',
        course: '',
        disbursementChannel: '' as any,
        accountNumber: '',
        accountName: user?.name || '',
        annualIncome: '' as any,
        numberOfSiblings: 0,
        gender: '' as any,
        civilStatus: '' as any,
        schoolType: '' as any,
        yearLevel: '' as any,
        incomeBracket: '' as any,
        financialSupport: '' as any,
        nationality: 'Filipino',
        isPWD: false,
        isIndigenous: false,
        is4Ps: false,
        isSoloParent: false,
        isKasambahayOrToda: false,
        termsAccepted: false,
      });
      setUploadedDocs({});
      setCurrentStep(1);
      toast.success('Application draft cleared. You can start with a fresh form.');
    } catch (e) {
      console.warn('Error clearing draft:', e);
    }
  };

  const isPWD = watch('isPWD');
  const isIndigenous = watch('isIndigenous');
  const is4Ps = watch('is4Ps');
  const isSoloParent = watch('isSoloParent');
  const isKasambahayOrToda = watch('isKasambahayOrToda');
  const hasSpecialSector = Boolean(isPWD || isIndigenous || is4Ps || isSoloParent || isKasambahayOrToda);

  const selectedDistrict = watch('district');
  const selectedBarangay = watch('barangay');
  const availableBarangays = getBarangaysByDistrict(selectedDistrict);

  useEffect(() => {
    if (selectedDistrict && selectedBarangay) {
      const valid = getBarangaysByDistrict(selectedDistrict);
      if (!valid.includes(selectedBarangay)) {
        setValue('barangay', '', { shouldValidate: true });
      } else {
        clearErrors('barangay');
      }
    }
  }, [selectedDistrict, selectedBarangay, setValue, clearErrors]);

  const selectedSchool = watch('school');
  const isUnlistedSchool = selectedSchool?.includes('Other / School Not Listed');

  useEffect(() => {
    if (selectedSchool) {
      if (!isUnlistedSchool) {
        const autoType = getInstitutionTypeBySchool(selectedSchool);
        if (autoType) {
          setValue('schoolType', autoType as any, { shouldValidate: true });
          clearErrors('schoolType');
        }
      }
    }
  }, [selectedSchool, isUnlistedSchool, setValue, clearErrors]);

  const selectedCourse = watch('course');
  const availableYearLevels = getYearLevelsForCourse(selectedCourse, selectedProgram?.categoryId);

  useEffect(() => {
    if (selectedCourse) {
      const allowed = getYearLevelsForCourse(selectedCourse, selectedProgram?.categoryId);
      const currentYear = watch('yearLevel');
      if (currentYear && !allowed.some((lvl) => lvl.value === currentYear)) {
        setValue('yearLevel', '' as any, { shouldValidate: true });
      }
    }
  }, [selectedCourse, selectedProgram?.categoryId, setValue]);

  const baseRequiredDocs = selectedProgram.requiredDocuments.filter((doc) => {
    if (doc.id === 'sectoral_proof') {
      return hasSpecialSector;
    }
    return true;
  });

  const activeRequiredDocs = isUnlistedSchool
    ? [
        ...baseRequiredDocs,
        {
          id: 'unlisted_school_coe',
          label: 'Certificate of Enrollment / Registration (Unlisted School)',
          description: 'Official DepEd/CHED Certificate of Registration, Assessment Form, or Enrollment Certificate verifying your active student standing at your unlisted institution.',
          isRequired: true,
          accept: '.pdf,.jpg,.jpeg,.png',
        },
      ]
    : baseRequiredDocs;

  const steps = [
    { id: 1, title: 'Basic Information', description: 'Personal & Contact Details', icon: User },
    { id: 2, title: 'Academic Information', description: 'School, Course & GWA', icon: BookOpen },
    { id: 3, title: 'Financial Information', description: 'Household Income & Payout', icon: Wallet },
    { id: 4, title: 'Uploading Requirements', description: 'Program-Specific Documents', icon: UploadCloud },
  ];

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const docVerify = useDocumentVerification();

  const applicantFactsFrom = (values: Partial<ApplicationFormData>): ApplicantFacts => {
    const v = values as Partial<Record<'firstName' | 'middleName' | 'lastName' | 'suffix' | 'school' | 'department' | 'barangay', string>> & { gwa?: unknown };
    const gwa = v.gwa === '' || v.gwa === undefined || v.gwa === null ? null : Number(v.gwa);
    return {
      name: [v.firstName, v.middleName, v.lastName, v.suffix && v.suffix !== 'NA' ? v.suffix : '']
        .filter(Boolean)
        .join(' '),
      school: v.school || v.department || '',
      gwa: Number.isFinite(gwa) ? gwa : null,
      barangay: v.barangay || '',
    };
  };

  const slotFor = (docId: string) => {
    const spec = activeRequiredDocs.find((d) => d.id === docId);
    return { id: docId, label: spec?.label || docId, description: spec?.description || '' };
  };

  const checkUploadedDoc = (docId: string, meta: UploadedDocMeta, values: Partial<ApplicationFormData> = getValues()) => {
    if (docId === 'voc_video_doc') return;
    docVerify.check(slotFor(docId), meta, applicantFactsFrom(values));
  };

  const handleFileUpload = (
    docId: string,
    file: File | undefined,
    docLabel: string
  ) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const meta: UploadedDocMeta = {
        name: file.name,
        size: formatFileSize(file.size),
        type: file.type || 'application/octet-stream',
        uploadedAt: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        dataUrl,
      };
      setUploadedDocs((prev) => ({ ...prev, [docId]: meta }));
      setUploadErrors((prev) => {
        const copy = { ...prev };
        delete copy[docId];
        return copy;
      });
      checkUploadedDoc(docId, meta);
      toast.success(`${docLabel.replace('*', '').trim()} attached`, {
        description: `${file.name} (${formatFileSize(file.size)})`,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveDoc = (docId: string) => {
    docVerify.clear(docId);
    setUploadedDocs((prev) => {
      const copy = { ...prev };
      delete copy[docId];
      return copy;
    });
  };

  const stepFields: Record<number, (keyof ApplicationFormData)[]> = {
    1: [
      'firstName',
      'lastName',
      'dateOfBirth',
      'gender',
      'civilStatus',
      'nationality',
      'email',
      'mobileNumber',
      'address',
      'district',
      'barangay',
      'city',
    ],
    2: ['studentId', 'school', 'schoolType', 'department', 'course', 'yearLevel', 'gwa'],
    3: ['annualIncome', 'incomeBracket', 'financialSupport', 'disbursementChannel', 'accountNumber'],
    4: ['termsAccepted'],
  };

  const handleNextStep = async () => {
    const fieldsToValidate = stepFields[currentStep];
    const isStepValid = await trigger(fieldsToValidate);
    if (isStepValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const errorKeys = Object.keys(errors);
      const firstErrorMessage = errorKeys.length > 0 ? (errors as any)[errorKeys[0]]?.message : null;
      toast.error(firstErrorMessage || 'Please complete all required fields in this step before proceeding.');
    }
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (data: ApplicationFormData) => {
    if (docVerify.anyChecking) {
      toast.info('Still checking your documents. Please wait a few seconds, then submit.');
      return;
    }
    const latestChecks = await docVerify.refreshStale(
      Object.entries(uploadedDocs)
        .filter(([docId, meta]) => meta && docId !== 'voc_video_doc')
        .map(([docId, meta]) => ({ slot: slotFor(docId), file: meta as UploadedDocMeta })),
      applicantFactsFrom(data),
    );
    const blocked = activeRequiredDocs.filter((doc) => uploadedDocs[doc.id] && isBlocking(latestChecks[doc.id]));
    if (blocked.length) {
      setUploadErrors((prev) => {
        const copy = { ...prev };
        blocked.forEach((doc) => {
          copy[doc.id] = 'This file does not look like the required document. Upload the correct file, or confirm it is right.';
        });
        return copy;
      });
      toast.error('Some files are not the right documents', {
        description: blocked.map((d) => d.label.replace('*', '').trim()).join(', '),
      });
      return;
    }

    const errorsMap: Record<string, string> = {};
    activeRequiredDocs.forEach((doc) => {
      if (doc.isRequired) {
        if (doc.id === 'voc_video_doc') {
          const hasVideo = videoMode === 'link' ? Boolean(videoUrl.trim()) : Boolean(uploadedDocs[doc.id]);
          if (!hasVideo) {
            errorsMap[doc.id] = 'Please provide your 2-minute video pitch link or upload the video file.';
          }
        } else if (!uploadedDocs[doc.id]) {
          errorsMap[doc.id] = `Please attach ${doc.label.replace('*', '').trim()}.`;
        }
      }
    });

    if (Object.keys(errorsMap).length > 0) {
      setUploadErrors(errorsMap);
      toast.error('Incomplete Documentary Requirements', {
        description: `Please upload all required documentary attachments for ${selectedProgram.title}.`,
      });
      window.scrollTo({ top: 300, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    try {
      const generatedRefId = 'APP-QC-' + Math.floor(100000 + Math.random() * 900000);

      const calculatedTermGrant = selectedProgram.termGrantAmount || getProgramTermGrant(selectedProgram.id);

      try {
        await api.post('/applications', {
          type: 'Scholarship',
          programId: selectedProgram.id,
          programName: selectedProgram.title,
          referenceId: generatedRefId,
          title: selectedProgram.title,
          amount: calculatedTermGrant,
          progress: 33,
          status: 'Under Review',
          requirementsCount: activeRequiredDocs.length,
          completedRequirements: activeRequiredDocs.length,
          formData: data,
          documentsSubmitted: Object.entries(uploadedDocs).map(([docId, docMeta]) => ({
            id: docId,
            name: docMeta?.name,
            size: docMeta?.size,
            uploadedAt: docMeta?.uploadedAt,
            fileData: docMeta?.dataUrl,
            mimeType: docMeta?.type,
            ...docVerify.submissionFields(docId),
          })),
          notes: `Submitted for ${selectedProgram.title}. All ${activeRequiredDocs.length} required documents submitted. Documents queued for administrative verification.`,
          remarks: 'Application submitted via student portal. Documents and credentials queued for initial secretariat review.',
        });
      } catch (backendError: any) {
        if (backendError?.response?.status === 409) {
          const activeInfo = backendError.response.data?.activeApplication;
          toast.error(backendError.response.data?.message || 'You already have an active application on file.');
          if (activeInfo) {
            const unified = {
              id: activeInfo.id,
              program_name: activeInfo.programName,
              status: activeInfo.status,
              submissionDate: activeInfo.submissionDate,
            };
            saveActiveStudentApplication(unified);
            setActiveApp(unified);
          }
          setIsSubmitting(false);
          return;
        }
        console.warn('Backend server connection note:', backendError);
      }

      try {
        processAiApplicationMatch(data);
      } catch (aiError) {
        console.error('AI Processing failed:', aiError);
      }

      const newApplicationRecord = {
        id: generatedRefId,
        applicantName: `${data.firstName} ${data.lastName}`,
        scholarshipId: selectedProgram.id,
        scholarshipTitle: selectedProgram.title,
        program_name: selectedProgram.title,
        category: selectedProgram.categoryTitle,
        level: selectedProgram.level,
        course: data.course,
        school: data.school,
        gwa: data.gwa,
        tuitionGrant: selectedProgram.tuitionGrant,
        stipend: selectedProgram.stipend,
        totalMax: selectedProgram.totalMax,
        amount: calculatedTermGrant,
        submissionDate: new Date().toISOString().split('T')[0],
        submitted_at: new Date().toISOString(),
        status: 'pending',
        requirementsCount: activeRequiredDocs.length,
        completedRequirements: activeRequiredDocs.length,
        documents: Object.entries(uploadedDocs).map(([docId, docMeta]) => ({
          id: docId,
          name: docMeta?.name,
          size: docMeta?.size,
          uploadedAt: docMeta?.uploadedAt,
          fileData: docMeta?.dataUrl,
          mimeType: docMeta?.type,
        })),
        notes: `Submitted for ${selectedProgram.title}. All ${activeRequiredDocs.length} program-specific documentary attachments attached. Under review by QCYDO Screening Committee.`,
      };

      const resolvedCourse =
        data.course?.includes('Other') && data.unlistedCourseName?.trim()
          ? data.unlistedCourseName.trim()
          : data.course;
      data.course = resolvedCourse;
      data.city = 'Quezon City';

      saveActiveStudentApplication(newApplicationRecord);
      setActiveApp(newApplicationRecord);

      try {
        const currentVaultDocs = JSON.parse(localStorage.getItem('vault_uploaded_documents') || '[]');
        const newVaultItems = Object.entries(uploadedDocs).map(([docId, docMeta]) => ({
          id: `doc-${docId}-${Date.now()}`,
          name: docMeta?.name || 'Attached_Document.pdf',
          category: selectedProgram.categoryTitle,
          uploadDate: new Date().toISOString().split('T')[0],
          status: 'pending',
          size: docMeta?.size || '1.2 MB',
        }));
        localStorage.setItem('vault_uploaded_documents', JSON.stringify([...newVaultItems, ...currentVaultDocs]));
      } catch (e) {
        console.error('Vault LocalStorage error:', e);
      }

      try {
        const applicantFullName = `${data.firstName} ${data.lastName}`.trim();

        sendSystemScholarshipNotice({
          recipientUserId: user?.id,
          recipientRole: 'student',
          recipientStudentId: data.studentId || user?.studentId || user?.student_id || 'STUDENT',
          recipientStudentName: applicantFullName,
          recipientEmail: data.email || user?.email,
          scholarshipTitle: selectedProgram.title,
          subject: `Application Submitted: ${selectedProgram.title}`,
          message: `Your scholarship application (${generatedRefId}) for ${selectedProgram.title} has been successfully filed. All ${activeRequiredDocs.length} required documents have been received and are queued for review.`,
          category: 'Document Compliance',
        });

        sendSystemScholarshipNotice({
          recipientRole: 'system_admin',
          recipientStudentName: 'System Administrator',
          scholarshipTitle: selectedProgram.title,
          subject: `New Application Submitted: ${selectedProgram.title}`,
          message: `Applicant ${applicantFullName} (${data.email || 'student@qc.gov.ph'}) has submitted an application for ${selectedProgram.title} (Ref: ${generatedRefId}).`,
          category: 'General Notice',
        });
      } catch (notifErr) {
        console.warn('System notification record note:', notifErr);
      }

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraftSavedAt(null);
      } catch (e) {}

      setSubmittedApp(newApplicationRecord);
      setShowSuccessModal(true);
      toast.success('Scholarship Application Submitted Successfully! 🎉');
    } catch (error: any) {
      toast.error('Failed to submit application. Please verify all form fields.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (activeApp && !showSuccessModal) {
    return (
      <div className={`min-h-screen font-sans selection:bg-primary/20 flex flex-col justify-between transition-colors duration-200 bg-[var(--surface-2)] text-[var(--ink)]`}>
        <PublicHeader />

        <main className="max-w-3xl mx-auto w-full px-4 py-12 space-y-6 animate-in fade-in duration-300">
          <Card className={`p-8 rounded-[var(--gs-radius)] border shadow-[var(--shadow)] space-y-6 bg-[var(--surface)] border-[var(--line)]`}>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center font-bold shrink-0 border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] shadow-[var(--shadow-sm)]">
                <Lock className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <Badge variant="primary" className="bg-[var(--warn-soft)] text-[var(--warn)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] font-bold text-xs">
                  Active Application on File
                </Badge>
                <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">
                  Existing Scholarship Application Active
                </h1>
              </div>
            </div>

            <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
              In accordance with the <strong>Quezon City Scholarship Program (QCSP) Committee Governance & Ordinances</strong>, an applicant may only apply to and hold <strong>one (1) active scholarship program</strong> at a time.
            </p>

            <div className={`p-5 rounded-[var(--gs-radius)] border space-y-3 bg-[var(--surface-2)] border-[var(--line)]`}>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Active Program</span>
                <span className="text-xs font-bold text-[var(--ink)] text-right">
                  {activeApp.program_name || activeApp.scholarshipTitle || 'Quezon City Scholarship Program (QCSP)'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Reference ID</span>
                <span className="font-mono font-bold text-xs text-[var(--brand)] ">
                  {activeApp.id || 'QCSP-2026-ACTIVE'}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Application Status</span>
                <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] capitalize font-bold text-xs">
                  {activeApp.status || 'Under Review'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--ink-soft)] font-semibold">Submission Date</span>
                <span className="text-xs font-bold text-[var(--ink)] ">
                  {activeApp.submissionDate || activeApp.submitted_at?.split('T')[0] || new Date().toISOString().split('T')[0]}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/dashboard')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="w-full sm:w-auto font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] text-sm px-6 cursor-pointer"
              >
                Track My Application →
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/dashboard')}
                className="w-full sm:w-auto font-bold text-sm"
              >
                Go to Scholar Dashboard
              </Button>
            </div>
          </Card>
        </main>

        <PublicFooter />
      </div>
    );
  }

  if (!isCheckingPortal && portalSettings?.isOpen === false && user?.role === 'student') {
    return (
      <div className={`min-h-screen font-sans selection:bg-primary/20 flex flex-col justify-between transition-colors duration-200 bg-[var(--surface-2)] text-[var(--ink)]`}>
        <PublicHeader />

        <main className="max-w-3xl mx-auto w-full px-4 py-12 space-y-6 animate-in fade-in duration-300">
          <Card className={`p-8 rounded-[var(--gs-radius)] border shadow-[var(--shadow)] space-y-6 text-center bg-[var(--surface)] border-[var(--line)]`}>
            <div className="h-16 w-16 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center mx-auto shadow-sm">
              <AlertCircle className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <Badge variant="warning" size="md">
                Application Intake Closed
              </Badge>
              <h1 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                Application Intake Is Currently Closed
              </h1>
              <p className="text-xs sm:text-sm text-[var(--ink-soft)] leading-relaxed max-w-lg mx-auto">
                {portalSettings.closedMessage ||
                  'The Quezon City Scholarship Application Portal is currently closed for new candidate submissions.'}
              </p>
            </div>

            {portalSettings.nextCycleOpening && (
              <div className={`p-4 rounded-[var(--gs-radius)] border text-xs inline-block text-left w-full max-w-md bg-[var(--warn-soft)] border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-[var(--ink)]`}>
                <div className="flex items-center gap-2 font-bold mb-1">
                  <Clock className="h-4 w-4 text-[var(--warn)]" />
                  <span>Upcoming Application Cycle</span>
                </div>
                <p className="text-[var(--ink-soft)] ">
                  Target Opening: <strong>{portalSettings.nextCycleOpening}</strong> ({portalSettings.academicYear} • {portalSettings.term})
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={() => navigate('/scholar-prog-available')}
                className="w-full sm:w-auto font-bold bg-[var(--brand)] text-white"
              >
                Browse Scholarships Catalog
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/messages')}
                className="w-full sm:w-auto font-bold"
              >
                Contact Helpdesk
              </Button>
            </div>
          </Card>
        </main>

        <PublicFooter />
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans selection:bg-primary/20 flex flex-col justify-between transition-colors duration-200 bg-[var(--surface-2)] text-[var(--ink)]`}>
      <PublicHeader />

      <PublicPageHero
        back={{ to: '/scholar-prog-available', label: 'Scholarship Programs' }}
        current={selectedProgram.title}
        eyebrow="Scholarship application"
        title={<>Application Form: {selectedProgram.title}</>}
        description={<>Tailored requirements application wizard for <strong>{selectedProgram.categoryTitle}</strong>.</>}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {!isOnline && (
          <div className="p-4 rounded-[var(--gs-radius)] bg-amber-500/15 border-2 border-amber-500 text-[var(--ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[var(--shadow-sm)] animate-pulse">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[var(--warn)] text-white rounded-[var(--gs-radius-sm)] shadow-xs">
                <WifiOff className="h-5 w-5 animate-bounce" />
              </div>
              <div>
                <div className="font-bold text-sm flex items-center gap-2">
                  <span>OFFLINE MODE ACTIVE</span>
                  <span className="text-[0.72rem] uppercase bg-amber-200 text-[var(--ink)] px-2 py-0.5 rounded-full font-bold">
                    Zero Data Loss Protection
                  </span>
                </div>
                <div className="text-xs text-[var(--warn)] mt-0.5">
                  You have temporarily lost your internet connection. All filled information and attachments are safely held in local storage. You can continue filling out your form — all your data will stay intact when your internet comes back.
                </div>
              </div>
            </div>
            {draftSavedAt && (
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="text-[11px] font-bold bg-[var(--warn-soft)] px-3 py-1.5 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] whitespace-nowrap text-[var(--ink)] ">
                  Held safely on device ({draftSavedAt})
                </span>
                <button
                  type="button"
                  onClick={handleClearDraft}
                  className="text-[11px] text-[var(--danger)] hover:underline cursor-pointer font-bold px-2 py-1"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        )}

        <div className={`p-4 sm:p-6 rounded-[var(--gs-radius)] border shadow-sm space-y-4 bg-[var(--surface)] border-[var(--line)]`}>
          <div className="flex items-center justify-between text-xs font-bold pb-2 border-b border-[var(--line-soft)] ">
            <span className="text-[var(--brand)] font-bold uppercase tracking-wider text-[11px]">
              Step {currentStep} of 4: {steps[currentStep - 1].title}
            </span>
            <span className="bg-[var(--brand-soft)] text-[var(--brand-dark)] px-2.5 py-0.5 rounded-full border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] font-bold">
              {Math.round((currentStep / 4) * 100)}% Completed
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-4 relative">
            {steps.map((step) => {
              const StepIcon = step.icon;
              const isCompleted = currentStep > step.id;
              const isActive = currentStep === step.id;

              return (
                <div
                  key={step.id}
                  onClick={() => {
                    if (step.id < currentStep) setCurrentStep(step.id);
                  }}
                  className={`flex flex-col items-center text-center space-y-2 transition-all ${
 isActive
 ? 'opacity-100'
                      : isCompleted
                      ? 'opacity-90 hover:opacity-100 cursor-pointer'
                      : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`h-10 w-10 sm:h-12 sm:w-12 rounded-[var(--gs-radius)] flex items-center justify-center font-bold text-sm transition-all shadow-sm ${
 isCompleted
 ? 'bg-[var(--ok)] text-white shadow-emerald-600/20'
                        : isActive
                        ? 'bg-[var(--brand)] text-white ring-4 ring-blue-100  shadow-blue-600/30 scale-105'
                        : 'bg-[var(--surface-3)]  text-[var(--ink-soft)] border border-[var(--line)] '
                    }`}
                  >
                    {isCompleted ? <Check className="h-5 w-5 stroke-[3]" /> : <StepIcon className="h-5 w-5" />}
                  </div>
                  <div>
                    <p
                      className={`text-[11px] sm:text-xs font-bold leading-snug ${
 isActive ? 'text-[var(--brand)] ' : 'text-[var(--ink)] '
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="text-[0.72rem] text-[var(--ink-soft)] hidden sm:block font-medium mt-0.5">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>


        {pendingDraft && (
          <div className={`p-4 sm:p-5 rounded-[var(--gs-radius)] border flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--heading)]`}>
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-[var(--brand)] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs">Unfinished Application Draft Found</p>
                <p className="text-[11px] text-[var(--ink-soft)] mt-0.5">
                  You have an unsaved draft saved on this device from {pendingDraft.savedAt || 'a previous session'}. Would you like to resume your saved progress or start fresh?
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDiscardDraft}
                className="font-bold text-[11px] h-8"
              >
                Start Fresh
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleApplyDraft}
                className="bg-[var(--brand)] hover:bg-[var(--brand-dark)] font-bold text-[11px] h-8 text-white"
              >
                Resume Draft
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
          {currentStep === 1 && (
            <div className={`p-6 sm:p-8 rounded-[var(--gs-radius)] border shadow-sm space-y-6 animate-in fade-in duration-300 bg-[var(--surface)] border-[var(--line)]`}>
              <div className="border-b border-[var(--line-soft)] pb-4">
                <div className="flex items-center gap-2">
                  <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[0.72rem] font-bold">
                    Step 1
                  </Badge>
                  <h2 className="text-xl font-bold text-[var(--ink)] ">Basic Information</h2>
                </div>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Please provide your personal, contact, and Quezon City residency details.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[var(--brand)] uppercase tracking-wider">1. Personal Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">First Name *</label>
                    <input
                      {...register('firstName')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. Maria"
                    />
                    {errors.firstName && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.firstName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Middle Name</label>
                    <input
                      {...register('middleName')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. Santos"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Last Name *</label>
                    <input
                      {...register('lastName')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. Dela Cruz"
                    />
                    {errors.lastName && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.lastName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Suffix</label>
                    <input
                      {...register('suffix')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. Jr., III"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Date of Birth *</label>
                    <input
                      type="date"
                      {...register('dateOfBirth')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    />
                    {errors.dateOfBirth && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.dateOfBirth.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Gender *</label>
                    <select
                      {...register('gender')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select Gender --</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    {errors.gender && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.gender.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Civil Status *</label>
                    <select
                      {...register('civilStatus')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select Civil Status --</option>
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Widowed">Widowed</option>
                      <option value="Separated">Separated</option>
                    </select>
                    {errors.civilStatus && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.civilStatus.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Nationality *</label>
                    <input
                      {...register('nationality')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="Filipino"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-[var(--line-soft)] ">
                <h3 className="text-xs font-bold text-[var(--brand)] uppercase tracking-wider">
                  2. Contact & QC Residency Address
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Email Address *</label>
                    <input
                      type="email"
                      {...register('email')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="applicant@email.com"
                    />
                    {errors.email && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <Controller
                      name="mobileNumber"
                      control={control}
                      render={({ field }) => (
                        <PhoneInput
                          id="mobileNumber"
                          label="Mobile Number"
                          required
                          value={field.value}
                          onChange={(val) => field.onChange(val)}
                          error={errors.mobileNumber?.message}
                          helperText="Limits to 10 digits after +63 (e.g. +63 9XX XXX XXXX)"
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">City / LGU Jurisdiction</label>
                    <div className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs font-medium select-none bg-[var(--surface-3)] border-[var(--line)] text-[var(--ink)]`}>
                      Quezon City
                    </div>
                    <input type="hidden" {...register('city')} value="Quezon City" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Quezon City District *</label>
                    <select
                      {...register('district')}
                      onChange={(e) => {
                        const newDistrict = e.target.value;
                        setValue('district', newDistrict, { shouldValidate: true });
                        if (newDistrict) {
                          clearErrors('district');
                        }
                        const currentBarangay = watch('barangay');
                        const validBarangays = getBarangaysByDistrict(newDistrict);
                        if (!validBarangays.includes(currentBarangay)) {
                          setValue('barangay', '', { shouldValidate: true });
                        }
                      }}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select QC District --</option>
                      {QC_DISTRICTS_DATA.map((dist) => (
                        <option key={dist.district} value={dist.district}>
                          {dist.district} ({dist.barangays.length} Barangays)
                        </option>
                      ))}
                    </select>
                    {errors.district && !watch('district') && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.district.message}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold">Quezon City Barangay *</label>
                      {selectedDistrict && (
                        <span className="text-[0.72rem] text-[var(--brand)] font-bold">
                          {availableBarangays.length} in {selectedDistrict}
                        </span>
                      )}
                    </div>
                    <select
                      {...register('barangay')}
                      disabled={!selectedDistrict}
                      onChange={(e) => {
                        const val = e.target.value;
                        setValue('barangay', val, { shouldValidate: true });
                        if (val) {
                          clearErrors('barangay');
                        }
                      }}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">
                        {!selectedDistrict
                          ? '-- Select District First --'
                          : '-- Select QC Barangay --'}
                      </option>
                      {availableBarangays.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                    {errors.barangay && !watch('barangay') && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.barangay.message}</p>
                    )}
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold mb-1">House / Unit No., Street Address *</label>
                    <input
                      {...register('address')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. Unit 4B, 123 Kalayaan Avenue / Street name"
                    />
                    {errors.address && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.address.message}</p>
                    )}
                  </div>
                  <div className="md:col-span-3 p-3 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius-sm)] flex items-center gap-2 text-[11px] text-[var(--heading)] ">
                    <ShieldCheck className="h-4 w-4 text-[var(--brand)] shrink-0" />
                    <span>
                      <strong>QCSP Residency Policy:</strong> Applications are strictly reserved for bona fide Quezon City residents. Proof of residency (QCitizen ID or QC Barangay Certificate) must be uploaded in Step 4.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className={`p-6 sm:p-8 rounded-[var(--gs-radius)] border shadow-sm space-y-6 animate-in fade-in duration-300 bg-[var(--surface)] border-[var(--line)]`}>
              <div className="border-b border-[var(--line-soft)] pb-4">
                <div className="flex items-center gap-2">
                  <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[0.72rem] font-bold">
                    Step 2
                  </Badge>
                  <h2 className="text-xl font-bold text-[var(--ink)] ">Academic Information</h2>
                </div>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Provide your current school enrollment, course/strand, year level, and Cumulative GWA.
                </p>
              </div>

              <div className="p-3.5 bg-[var(--brand-soft)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius)] flex items-center gap-3 text-xs text-[var(--heading)] ">
                <Info className="h-5 w-5 text-[var(--brand)] shrink-0" />
                <span>
                  Academic threshold for <strong>{selectedProgram.title}</strong>: <strong>{selectedProgram.minGwaText}</strong>.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Student ID Number / LRN *</label>
                  <input
                    {...register('studentId')}
                    className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    placeholder="e.g. 2023-10492 / LRN"
                  />
                  {errors.studentId && (
                    <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.studentId.message}</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold mb-1">
                    School / University / Training Center *
                  </label>
                  <select
                    {...register('school')}
                    onChange={(e) => {
                      const selected = e.target.value;
                      setValue('school', selected, { shouldValidate: true });
                      if (selected) {
                        clearErrors('school');
                      }
                      const autoType = getInstitutionTypeBySchool(selected);
                      if (autoType) {
                        setValue('schoolType', autoType as any, { shouldValidate: true });
                        clearErrors('schoolType');
                      } else if (selected.includes('Other')) {
                        setValue('schoolType', '' as any, { shouldValidate: true });
                      }
                    }}
                    className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                  >
                    <option value="">-- Select School / University --</option>
                    {QC_SCHOOLS.map((sch) => (
                      <option key={sch} value={sch}>
                        {sch}
                      </option>
                    ))}
                  </select>
                  {errors.school && !watch('school') && (
                    <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.school.message}</p>
                  )}
                </div>

                {watch('school')?.includes('Other') && (
                  <div className="md:col-span-3 p-4 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] space-y-3 animate-in fade-in">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)] ">
                      <AlertTriangle className="h-4 w-4 text-[var(--warn)]" />
                      <span>🏫 School Validation Exception Flow Triggered</span>
                    </div>
                    <p className="text-[11px] text-[var(--warn)] ">
                      Your institution is not currently listed in the pre-accredited DepEd/CHED database. Please input your school's exact details below and attach a <strong>Certificate of Enrollment / Transcript</strong> in Step 4. Your application will be routed to the <strong>Special Eligibility Review Queue</strong>.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">Official School / Institution Name *</label>
                        <input
                          {...register('unlistedSchoolName')}
                          className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-amber-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                          placeholder="e.g. Quezon City Polytechnic Institute"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Campus / Institution Address *</label>
                        <input
                          {...register('unlistedSchoolAddress')}
                          className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-amber-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                          placeholder="e.g. Commonwealth Avenue, Quezon City"
                        />
                      </div>
                    </div>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold mb-1">School Institution Type *</label>
                  {!isUnlistedSchool && selectedSchool ? (
                    <div>
                      <div className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs font-medium select-none bg-[var(--surface-3)] border-[var(--line)] text-[var(--ink)]`}>
                        {watch('schoolType') === 'Public' && 'Public Institution'}
                        {watch('schoolType') === 'SUC' && 'State University / College (SUC)'}
                        {watch('schoolType') === 'LUC' && 'Local University / College (LUC)'}
                        {watch('schoolType') === 'Private' && 'Private Institution'}
                        {!watch('schoolType') && '—'}
                      </div>
                      <input type="hidden" {...register('schoolType')} />
                    </div>
                  ) : (
                    <select
                      {...register('schoolType')}
                      disabled={!selectedSchool}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setValue('schoolType', val, { shouldValidate: true });
                        if (val) clearErrors('schoolType');
                      }}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">
                        {!selectedSchool ? '-- Select School First --' : '-- Select Institution Type --'}
                      </option>
                      <option value="Public">Public Institution</option>
                      <option value="SUC">State University / College (SUC)</option>
                      <option value="LUC">Local University / College (LUC)</option>
                      <option value="Private">Private Institution</option>
                    </select>
                  )}
                  {errors.schoolType && !watch('schoolType') && (
                    <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.schoolType.message}</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold mb-1">
                    Beneficiary Department / College *
                  </label>
                  <select
                    {...register('department')}
                    className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                  >
                    <option value="">-- Select College / Department --</option>
                    {INSTALLED_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  {errors.department && (
                    <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.department.message}</p>
                  )}
                </div>
                <div className={watch('course')?.includes('Other') ? 'md:col-span-3 space-y-3' : ''}>
                  <div>
                    <label className="block text-xs font-bold mb-1">Course / Academic Strand *</label>
                    <select
                      {...register('course')}
                      onChange={(e) => {
                        const newCourse = e.target.value;
                        setValue('course', newCourse, { shouldValidate: true });
                        if (newCourse) clearErrors('course');

                        const allowedYears = getYearLevelsForCourse(newCourse, selectedProgram?.categoryId);
                        const currentYear = watch('yearLevel');
                        if (currentYear && !allowedYears.some((lvl) => lvl.value === currentYear)) {
                          setValue('yearLevel', '' as any, { shouldValidate: true });
                        }
                      }}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select Course / Academic Strand --</option>
                      {ACADEMIC_COURSES_BY_CATEGORY.map((group) => (
                        <optgroup key={group.category} label={group.category}>
                          {group.courses.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    {errors.course && !watch('course') && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.course.message}</p>
                    )}
                  </div>

                  {watch('course')?.includes('Other') && (
                    <div className="p-3.5 bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] rounded-[var(--gs-radius)] space-y-1.5 animate-in fade-in">
                      <label className="block text-xs font-bold text-[var(--ink)] ">
                        Specify Complete Course / Academic Strand Title *
                      </label>
                      <input
                        {...register('unlistedCourseName')}
                        className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-amber-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                        placeholder="e.g. B.S. Artificial Intelligence, B.S. Marine Biology, etc."
                      />
                      <p className="text-[0.72rem] text-[var(--warn)] ">
                        *Your custom course title will be saved directly and displayed on administrative review and monitoring reports.
                      </p>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold">Current Year / Grade Level *</label>
                    {selectedCourse && (
                      <span className="text-[0.72rem] text-[var(--brand)] font-bold">
                        {availableYearLevels.length} Level{availableYearLevels.length === 1 ? '' : 's'} Applicable
                      </span>
                    )}
                  </div>
                  <select
                    {...register('yearLevel')}
                    disabled={!selectedCourse}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setValue('yearLevel', val, { shouldValidate: true });
                      if (val) clearErrors('yearLevel');
                    }}
                    className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                  >
                    <option value="">
                      {!selectedCourse ? '-- Select Course First --' : '-- Select Year / Grade Level --'}
                    </option>
                    {availableYearLevels.map((lvl) => (
                      <option key={lvl.value} value={lvl.value}>
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                  {errors.yearLevel && !watch('yearLevel') && (
                    <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.yearLevel.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    Cumulative GWA (or % Equivalent) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('gwa', { valueAsNumber: true })}
                    className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    placeholder={selectedProgram.categoryId === 'shs' ? 'e.g. 91.5' : 'e.g. 1.50'}
                  />
                  {errors.gwa && <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.gwa.message}</p>}
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className={`p-6 sm:p-8 rounded-[var(--gs-radius)] border shadow-sm space-y-6 animate-in fade-in duration-300 bg-[var(--surface)] border-[var(--line)]`}>
              <div className="border-b border-[var(--line-soft)] pb-4">
                <div className="flex items-center gap-2">
                  <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[0.72rem] font-bold">
                    Step 3
                  </Badge>
                  <h2 className="text-xl font-bold text-[var(--ink)] ">Financial Information & Payout Channel</h2>
                </div>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Specify household financial status, vulnerable sector verification, and preferred stipend disbursal account.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[var(--brand)] uppercase tracking-wider">
                  1. Household Financial Profile
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Gross Annual Household Income (₱) *
                    </label>
                    <input
                      type="number"
                      {...register('annualIncome', { valueAsNumber: true })}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. 120000"
                    />
                    {errors.annualIncome && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.annualIncome.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Income Bracket *</label>
                    <select
                      {...register('incomeBracket')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select Income Bracket --</option>
                      <option value="Low">Low Income (Below ₱250,000/yr)</option>
                      <option value="Middle">Middle Income (₱250,000 - ₱500,000/yr)</option>
                      <option value="High">Above ₱500,000/yr</option>
                    </select>
                    {errors.incomeBracket && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.incomeBracket.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Primary Financial Support Source *</label>
                    <select
                      {...register('financialSupport')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select Support Source --</option>
                      <option value="Parents">Parents / Legal Guardian</option>
                      <option value="Self">Self-Supporting / Working Student</option>
                      <option value="Other">Other Relatives / Sponsor</option>
                    </select>
                    {errors.financialSupport && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.financialSupport.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Number of Siblings</label>
                    <input
                      type="number"
                      {...register('numberOfSiblings', { valueAsNumber: true })}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-[var(--gs-radius)] border space-y-2 text-xs bg-[var(--surface-2)] border-[var(--line)] ">
                  <span className="font-bold text-[var(--ink)] block mb-1">
                    Special Sector Inclusions (Check if applicable):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" {...register('is4Ps')} className="rounded text-[var(--brand)]" />
                      <span>4Ps Beneficiary Household</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" {...register('isSoloParent')} className="rounded text-[var(--brand)]" />
                      <span>Solo Parent / Dependent</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" {...register('isPWD')} className="rounded text-[var(--brand)]" />
                      <span>Person with Disability (PWD)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" {...register('isKasambahayOrToda')} className="rounded text-[var(--brand)]" />
                      <span>Kasambahay / TODA Dependent</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" {...register('isIndigenous')} className="rounded text-[var(--brand)]" />
                      <span>Indigenous Peoples (IP) / ALS Grad</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-[var(--line-soft)] ">
                <h3 className="text-xs font-bold text-[var(--brand)] uppercase tracking-wider">
                  2. Stipend Disbursal Account
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Disbursement Channel *</label>
                    <select
                      {...register('disbursementChannel')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                    >
                      <option value="">-- Select Disbursement Channel --</option>
                      <option value="Landbank ATM / Cash Card">Landbank ATM / Cash Card</option>
                      <option value="GCash E-Wallet">GCash E-Wallet</option>
                      <option value="Maya E-Wallet">Maya E-Wallet</option>
                      <option value="City Hall Cashier Pickup">City Hall Cashier Pickup</option>
                    </select>
                    {errors.disbursementChannel && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.disbursementChannel.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Account Holder Full Name *</label>
                    <input
                      {...register('accountName')}
                      className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                      placeholder="e.g. Maria S. Dela Cruz"
                    />
                    {errors.accountName && (
                      <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.accountName.message}</p>
                    )}
                  </div>
                  <div>
                    {watch('disbursementChannel') === 'GCash E-Wallet' || watch('disbursementChannel') === 'Maya E-Wallet' ? (
                      <Controller
                        name="accountNumber"
                        control={control}
                        render={({ field }) => (
                          <PhoneInput
                            id="accountNumber"
                            label={`${watch('disbursementChannel')} Mobile Number`}
                            required
                            value={field.value}
                            onChange={(val) => field.onChange(val)}
                            error={errors.accountNumber?.message}
                            helperText="Limits to 10 digits after +63"
                          />
                        )}
                      />
                    ) : (
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          {watch('disbursementChannel') === 'Landbank ATM / Cash Card'
                            ? 'Landbank Account / Card Number *'
                            : watch('disbursementChannel') === 'City Hall Cashier Pickup'
                            ? 'Claiming Valid ID Number *'
                            : 'Account / Card Number *'}
                        </label>
                        <input
                          {...register('accountNumber')}
                          className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]`}
                          placeholder={
                            watch('disbursementChannel') === 'Landbank ATM / Cash Card'
                              ? 'e.g. 10 to 12-digit Account No.'
                              : watch('disbursementChannel') === 'City Hall Cashier Pickup'
                              ? 'e.g. Student ID or QC Citizen ID No.'
                              : 'e.g. 1234-5678-90'
                          }
                        />
                        {errors.accountNumber && (
                          <p className="text-[var(--danger)] text-[11px] mt-1 font-semibold">{errors.accountNumber.message}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className={`p-6 sm:p-8 rounded-[var(--gs-radius)] border shadow-sm space-y-6 animate-in fade-in duration-300 bg-[var(--surface)] border-[var(--line)]`}>
              <div className="border-b border-[var(--line-soft)] pb-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary" className="bg-[var(--brand-soft)] text-[var(--brand-dark)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[0.72rem] font-bold">
                      Step 4
                    </Badge>
                    <h2 className="text-xl font-bold text-[var(--ink)] ">
                      Documentary Requirements ({selectedProgram.shortTitle})
                    </h2>
                  </div>
                  <Badge variant="primary" className="bg-[var(--ok-soft)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)] font-bold text-xs">
                    {activeRequiredDocs.filter((d) => Boolean(uploadedDocs[d.id])).length} of {activeRequiredDocs.length} Attached
                  </Badge>
                </div>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Upload the required documentary attachments specifically mandatory for <strong>{selectedProgram.title}</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {activeRequiredDocs.map((docSpec) => {
                  const isUploaded = Boolean(uploadedDocs[docSpec.id]);
                  const uploadedMeta = uploadedDocs[docSpec.id];
                  const docCheck = docVerify.checks[docSpec.id];
                  const wrongFile = isBlocking(docCheck);
                  const hasError = Boolean(uploadErrors[docSpec.id]) || wrongFile;

                  if (docSpec.id === 'voc_video_doc') {
                    const isVideoAttached = videoMode === 'link' ? Boolean(videoUrl.trim()) : Boolean(uploadedMeta);
                    return (
                      <div
                        key={docSpec.id}
                        className={`md:col-span-2 p-5 rounded-[var(--gs-radius)] border transition-all space-y-3 ${
 hasError
 ? 'border-red-400 bg-[var(--danger-soft)] '
                            : isVideoAttached
                            ? 'border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--ok-soft)] '
                            : 'border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] bg-[var(--brand-soft)]'
                        }`}
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                            <Video className="h-4 w-4 text-[var(--brand)]" /> {docSpec.label}
                          </span>
                          <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[var(--gs-radius-sm)] border border-[var(--line)] text-xs shadow-2xs">
                            <button
                              type="button"
                              onClick={() => setVideoMode('link')}
                              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
 videoMode === 'link' ? 'bg-[var(--brand)] text-white shadow-xs' : 'text-[var(--ink-soft)] '
                              }`}
                            >
                              Option A: Video Link URL
                            </button>
                            <button
                              type="button"
                              onClick={() => setVideoMode('file')}
                              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
 videoMode === 'file' ? 'bg-[var(--brand)] text-white shadow-xs' : 'text-[var(--ink-soft)] '
                              }`}
                            >
                              Option B: Upload File
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-[var(--ink-soft)] ">{docSpec.description}</p>

                        {videoMode === 'link' ? (
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-center gap-2">
                              <input
                                type="url"
                                value={videoUrl}
                                onChange={(e) => {
                                  setVideoUrl(e.target.value);
                                  setUploadErrors((prev) => {
                                    const copy = { ...prev };
                                    delete copy[docSpec.id];
                                    return copy;
                                  });
                                }}
                                className={`w-full p-2.5 border rounded-[var(--gs-radius-sm)] text-xs outline-none focus:ring-2 focus:ring-blue-500 ${
 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]'
                                }`}
                                placeholder="https://drive.google.com/file/d/... or https://youtube.com/watch?v=..."
                              />
                              {videoUrl.trim() && (
                                <Badge variant="success" className="bg-[var(--ok-soft)] text-[var(--ok)] text-[0.72rem] font-bold shrink-0 border-[color-mix(in_srgb,var(--ok)_30%,transparent)]">
                                  ✓ Link Set
                                </Badge>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2 pt-1">
                            <input
                              ref={(el) => { fileInputRefs.current[docSpec.id] = el; }}
                              type="file"
                              accept="video/mp4,video/quicktime,video/webm"
                              className="hidden"
                              onChange={(e) => handleFileUpload(docSpec.id, e.target.files?.[0], docSpec.label)}
                            />
                            {uploadedMeta ? (
                              <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] flex items-center justify-between gap-2 shadow-2xs">
                                <div className="flex items-center gap-2 truncate">
                                  <Video className="h-5 w-5 text-[var(--brand)] shrink-0" />
                                  <div className="truncate">
                                    <p className="text-xs font-bold truncate">{uploadedMeta.name}</p>
                                    <p className="text-[0.72rem] text-[var(--ink-soft)]">{uploadedMeta.size} • {uploadedMeta.uploadedAt}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => fileInputRefs.current[docSpec.id]?.click()}
                                    className="text-[11px] font-bold text-[var(--brand)] p-1.5 h-auto"
                                  >
                                    Replace
                                  </Button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDoc(docSpec.id)}
                                    className="p-1.5 text-[var(--ink-soft)] hover:text-[var(--danger)] rounded-lg"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div
                                onClick={() => fileInputRefs.current[docSpec.id]?.click()}
                                className="p-5 border-2 border-dashed border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] rounded-[var(--gs-radius-sm)] text-center cursor-pointer hover:bg-[var(--brand-soft)] "
                              >
                                <Video className="h-6 w-6 text-[var(--brand)] mx-auto mb-1" />
                                <p className="text-xs font-bold text-[var(--heading)] ">Click to upload video presentation</p>
                                <p className="text-[0.72rem] text-[var(--ink-soft)]">MP4, MOV, WEBM up to 50MB</p>
                              </div>
                            )}
                          </div>
                        )}

                        {hasError && (
                          <p className="text-[var(--danger)] text-[11px] font-bold flex items-center gap-1">
                            <AlertCircle className="h-3.5 w-3.5" /> {uploadErrors[docSpec.id]}
                          </p>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={docSpec.id}
                      className={`p-4 rounded-[var(--gs-radius)] border transition-all space-y-3 ${
 hasError
 ? 'border-red-400 bg-[var(--danger-soft)] '
                          : isUploaded
                          ? 'border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--ok-soft)] '
                          : 'border-[var(--line)] bg-[var(--surface-2)] hover:border-blue-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-[var(--brand)]" /> {docSpec.label}
                        </span>
                        {isUploaded && wrongFile ? (
                          <Badge variant="destructive" className="text-[0.7rem] bg-[var(--danger-soft)] text-[var(--danger)] border-none font-bold">
                            Wrong file
                          </Badge>
                        ) : isUploaded && docCheck?.state === 'checking' ? (
                          <Badge variant="outline" className="text-[0.7rem] font-bold">
                            Checking…
                          </Badge>
                        ) : isUploaded ? (
                          <Badge variant="success" className="text-[0.7rem] bg-[var(--ok-soft)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)] font-bold">
                            ✓ Attached
                          </Badge>
                        ) : docSpec.isRequired ? (
                          <Badge variant="primary" className="text-[0.7rem] bg-[var(--brand-soft)] text-[var(--brand-dark)] border-none font-bold">
                            Required
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[0.7rem] font-bold">
                            Optional
                          </Badge>
                        )}
                      </div>

                      <p className="text-[11px] text-[var(--ink-soft)] leading-relaxed">
                        {docSpec.description}
                      </p>

                      <input
                        ref={(el) => { fileInputRefs.current[docSpec.id] = el; }}
                        type="file"
                        accept={docSpec.accept || '.pdf,.jpg,.jpeg,.png'}
                        className="hidden"
                        onChange={(e) => handleFileUpload(docSpec.id, e.target.files?.[0], docSpec.label)}
                      />

                      {isUploaded && uploadedMeta ? (
                        <div className="p-3 bg-[var(--surface)] rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] flex items-center justify-between gap-2 shadow-2xs">
                          <div className="flex items-center gap-2 truncate">
                            <FileText className="h-5 w-5 text-[var(--ok)] shrink-0" />
                            <div className="truncate">
                              <p className="text-xs font-bold text-[var(--ink)] truncate">{uploadedMeta.name}</p>
                              <p className="text-[0.72rem] text-[var(--ink-soft)] font-semibold">{uploadedMeta.size} • {uploadedMeta.uploadedAt}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => fileInputRefs.current[docSpec.id]?.click()}
                              className="text-[11px] font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] p-1.5 h-auto"
                            >
                              Replace
                            </Button>
                            <button
                              type="button"
                              onClick={() => handleRemoveDoc(docSpec.id)}
                              className="p-1.5 text-[var(--ink-soft)] hover:text-[var(--danger)] rounded-lg hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                              title="Remove file"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => fileInputRefs.current[docSpec.id]?.click()}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleFileUpload(docSpec.id, e.dataTransfer.files?.[0], docSpec.label);
                          }}
                          className="p-4 border-2 border-dashed border-[var(--line)] hover:border-[var(--brand)] rounded-[var(--gs-radius-sm)] text-center cursor-pointer transition-all hover:bg-[var(--brand-soft)] group"
                        >
                          <UploadCloud className="h-6 w-6 text-[var(--ink-soft)] group-hover:text-[var(--brand)] mx-auto mb-1 transition-colors" />
                          <p className="text-xs font-bold text-[var(--ink)] group-hover:text-[var(--brand)]">
                            Click to upload or drag file here
                          </p>
                          <p className="text-[0.72rem] text-[var(--ink-soft)] mt-0.5">PDF, PNG, JPG up to 10MB</p>
                        </div>
                      )}

                      {isUploaded && uploadedMeta && (
                        <DocumentVerifyStatus
                          check={docCheck}
                          onReplace={() => fileInputRefs.current[docSpec.id]?.click()}
                          onOverride={() => {
                            docVerify.override(docSpec.id);
                            setUploadErrors((prev) => {
                              const copy = { ...prev };
                              delete copy[docSpec.id];
                              return copy;
                            });
                          }}
                          onRetry={() => checkUploadedDoc(docSpec.id, uploadedMeta)}
                        />
                      )}

                      {uploadErrors[docSpec.id] && (
                        <p className="text-[var(--danger)] text-[11px] font-bold flex items-center gap-1">
                          <AlertCircle className="h-3.5 w-3.5" /> {uploadErrors[docSpec.id]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={`p-4 rounded-[var(--gs-radius)] border space-y-2 bg-[var(--surface-2)] border-[var(--line)]`}>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('termsAccepted')}
                    className="mt-0.5 rounded text-[var(--brand)] focus:ring-blue-500 h-4 w-4 cursor-pointer"
                  />
                  <span className="text-xs text-[var(--ink)] font-medium leading-relaxed">
                    I hereby certify that all information and attached documents submitted for <strong>{selectedProgram.title}</strong> are authentic, complete, and true. I understand that submitting false credentials will lead to immediate disqualification and that only <strong>one active scholarship application</strong> is permitted per applicant under QCSP rules. *
                  </span>
                </label>
                {errors.termsAccepted && (
                  <p className="text-[var(--danger)] text-[11px] font-semibold">{errors.termsAccepted.message}</p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[var(--line)] ">
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handlePrevStep}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                className="font-bold text-xs cursor-pointer"
              >
                Previous Step
              </Button>
            ) : (
              <Link to="/scholar-prog-available">
                <Button type="button" variant="outline" size="md" className="font-bold text-xs cursor-pointer">
                  Cancel & Return
                </Button>
              </Link>
            )}

            {currentStep < 4 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleNextStep}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="font-bold text-xs bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/30 px-6 cursor-pointer"
              >
                Next Step: {steps[currentStep].title} →
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={isSubmitting}
                variant="primary"
                size="md"
                className="font-bold text-xs bg-[var(--ok)] hover:bg-[color-mix(in_srgb,var(--ok)_85%,black)] text-white shadow-[var(--shadow)] shadow-emerald-600/30 px-8 cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 animate-spin" /> Submitting Application...
                  </span>
                ) : (
                  `Submit Application for ${selectedProgram.shortTitle} 🎉`
                )}
              </Button>
            )}
          </div>
        </form>
      </main>

      {showSuccessModal && submittedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className={`rounded-[var(--gs-radius)] border max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-[var(--shadow-lg)] animate-in zoom-in-95 duration-200 bg-[var(--surface)] border-[var(--line)]`}>
            <div className="text-center space-y-2">
              <div className="h-16 w-16 bg-[var(--ok-soft)] text-[var(--ok)] rounded-[var(--gs-radius)] flex items-center justify-center mx-auto shadow-[var(--shadow-sm)] shadow-emerald-500/20 ring-8 ring-emerald-50 ">
                <CheckCircle2 className="h-9 w-9 stroke-[2.5]" />
              </div>
              <Badge variant="success" className="bg-[var(--ok-soft)] text-[var(--ok)] border-[color-mix(in_srgb,var(--ok)_30%,transparent)] font-bold text-xs px-3 py-1">
                Application Successfully Filed
              </Badge>
              <h2 className="font-heading font-bold text-2xl text-[var(--ink)] ">
                Application Submitted!
              </h2>
              <p className="text-xs text-[var(--ink-soft)] ">
                Your application and all {selectedProgram.requiredDocuments.length} mandatory requirements for <strong>{submittedApp.scholarshipTitle}</strong> have been registered into the GovServe QCYDO Portal.
              </p>
            </div>

            <div className={`p-4 rounded-[var(--gs-radius)] border space-y-3 text-xs bg-[var(--surface-2)] border-[var(--line)]`}>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-[var(--ink-soft)] font-semibold">Reference ID</span>
                <span className="font-mono font-bold text-[var(--brand-dark)] bg-[var(--brand-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] ">
                  {submittedApp.id}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-[var(--ink-soft)] font-semibold">Scholarship Program</span>
                <span className="font-bold text-[var(--ink)] text-right">{submittedApp.scholarshipTitle}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-[var(--ink-soft)] font-semibold">Grant Package</span>
                <span className="font-bold text-[var(--ok)] text-xs sm:text-sm">{selectedProgram.totalMax}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-[var(--line)] ">
                <span className="text-[var(--ink-soft)] font-semibold">Requirements Attached</span>
                <span className="font-bold text-[var(--ok)] bg-[var(--ok-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] ">
                  {selectedProgram.requiredDocuments.length} of {selectedProgram.requiredDocuments.length} Attached & Verified
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--ink-soft)] font-semibold">Live Evaluation Stage</span>
                <span className="font-bold text-[var(--warn)] bg-[var(--warn-soft)] px-2 py-0.5 rounded-md border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] ">
                  Under Screening Committee Review
                </span>
              </div>
            </div>

            <div className={`p-4 rounded-[var(--gs-radius)] border space-y-2 text-xs bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))]`}>
              <div className="flex items-center gap-2 text-[var(--heading)] font-bold">
                <Clock className="h-4 w-4 text-[var(--brand)] " />
                <span>Expected Verification Timeline:</span>
              </div>
              <div className={`flex items-center justify-between font-mono font-bold text-xs p-2.5 rounded-[var(--gs-radius-sm)] border bg-[var(--surface)] border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] text-[var(--heading)]`}>
                <span>7–10 Business Days</span>
                <Badge variant="primary" size="sm" className="text-[0.72rem]">
                  Estimated: {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </Badge>
              </div>
              <p className="text-[11px] text-[var(--ink-soft)] leading-relaxed">
                The QCYDO Screening Committee will verify your credentials and documentary attachments within 7 to 10 working days.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => navigate('/applications')}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="w-full font-bold text-sm bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow)] shadow-blue-600/30 py-3.5 cursor-pointer"
              >
                View Application Progress Tracker →
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => navigate('/documents')}
                  leftIcon={<UploadCloud className="h-4 w-4" />}
                  className="font-bold text-xs cursor-pointer"
                >
                  Document Vault
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => navigate('/dashboard')}
                  className="font-bold text-xs text-[var(--ink-soft)] cursor-pointer"
                >
                  Scholar Dashboard
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
};

export default ApplicationForm;