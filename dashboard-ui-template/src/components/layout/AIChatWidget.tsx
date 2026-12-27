import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Headphones, RotateCcw, Send, X } from 'lucide-react';
import { ParrotIcon } from './ParrotIcon';
import { PARROT_VOICES, isParrotLang, parrotLine, type ParrotLang } from './parrotLines';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { PublicLiveChatSupportModal } from '../public/PublicLiveChatSupportModal';
import { askAssistant, type AssistantTurn } from '../../api/assistant';

type Lang = 'en' | 'tl';

type Point = { x: number; y: number };

const LAUNCHER = 96;
const EDGE = 8;
const GAP = 12;
const POS_KEY = 'eduscholar_assistant_position';
const HUSH_KEY = 'eduscholar_assistant_hushed';
const CHAT_LANG_KEY = 'eduscholar_assistant_chat_lang';

const readChatLang = (): ParrotLang | null => {
  try {
    const v = sessionStorage.getItem(CHAT_LANG_KEY);
    return isParrotLang(v) ? v : null;
  } catch {
    return null;
  }
};
const CHATTER_FIRST = 4000;
const CHATTER_SHOW = 7000;
const CHATTER_GAP = 16000;

const readHushed = () => {
  try {
    return sessionStorage.getItem(HUSH_KEY) === '1';
  } catch {
    return false;
  }
};

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function TypedText({
  text,
  onDone,
  onTick,
  step = 1,
  interval = 32,
}: {
  text: string;
  onDone?: () => void;
  onTick?: () => void;
  step?: number;
  interval?: number;
}) {
  const [count, setCount] = useState(0);
  const doneRef = useRef(onDone);
  const tickRef = useRef(onTick);
  useEffect(() => {
    doneRef.current = onDone;
    tickRef.current = onTick;
  });
  useEffect(() => {
    let n = 0;
    const instant = prefersReducedMotion();
    const id = window.setInterval(() => {
      n = instant ? text.length : Math.min(text.length, n + step);
      setCount(n);
      tickRef.current?.();
      if (n >= text.length) {
        window.clearInterval(id);
        doneRef.current?.();
      }
    }, interval);
    return () => window.clearInterval(id);
  }, [text, step, interval]);
  return (
    <>
      <span aria-hidden="true">{text.slice(0, count)}</span>
      {count < text.length && <span className="parrot-caret" aria-hidden="true">▍</span>}
      <span className="sr-only">{text}</span>
    </>
  );
}

const readSavedPosition = (): Point | null => {
  try {
    const v = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    return v && Number.isFinite(v.x) && Number.isFinite(v.y) ? { x: v.x, y: v.y } : null;
  } catch {
    return null;
  }
};

const viewport = () => ({ w: window.innerWidth, h: window.innerHeight });

const clampToViewport = (p: Point, vp: { w: number; h: number }): Point => ({
  x: Math.min(Math.max(EDGE, p.x), Math.max(EDGE, vp.w - LAUNCHER - EDGE)),
  y: Math.min(Math.max(EDGE, p.y), Math.max(EDGE, vp.h - LAUNCHER - EDGE)),
});

interface ChatAction {
  label: string;
  to: string;
  studentOnly?: boolean;
}

interface BotMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  action?: ChatAction;
  suggestions?: string[];
}

interface Topic {
  id: string;
  keywords: string[];
  answer: Record<Lang, string>;
  action?: Record<Lang, ChatAction>;
  followUps: string[];
}

const UI = {
  en: {
    title: 'EduScholar Assistant',
    subtitle: 'Scholarships, bursaries and work-study',
    disclaimer: 'AI answers can be wrong. Check the E-Guide for official details.',
    welcome: 'Hi! I can answer questions about QC scholarships, bursaries, work-study, requirements, renewal and payouts. What would you like to know?',
    fallback: "Sorry, I don't have an answer for that yet. I can help with programs, grant amounts, requirements, application status, renewal and payouts. Try one of these, or ask a person through the Live Support Desk.",
    placeholder: 'Ask about scholarships...',
    human: 'Need a person?',
    live: 'Live Support Desk',
    reset: 'Start over',
    close: 'Close assistant',
    open: 'Open the EduScholar Assistant',
    dragHint: 'Drag to move',
    hush: 'Quiet, Kiko',
    lang: 'Switch to Tagalog',
    typing: 'Kiko is thinking…',
    talking: 'Kiko is replying…',
    you: 'You',
  },
  tl: {
    title: 'EduScholar Assistant',
    subtitle: 'Sagot tungkol sa iskolarship ng QC',
    disclaimer: 'Maaaring magkamali ang AI. Tingnan ang E-Guide para sa opisyal na detalye.',
    welcome: 'Kumusta! Makakatulong ako sa mga tanong tungkol sa iskolarship ng QC, bursary, work-study, mga kailangan, renewal at payout. Ano ang gusto mong malaman?',
    fallback: 'Paumanhin, wala pa akong sagot diyan. Makakatulong ako sa mga programa, halaga ng grant, mga kailangan, status ng aplikasyon, renewal at payout. Subukan ang isa sa mga ito, o magtanong sa tao sa Live Support Desk.',
    placeholder: 'Magtanong tungkol sa iskolarship...',
    human: 'Kailangan ng tao?',
    live: 'Live Support Desk',
    reset: 'Magsimula muli',
    close: 'Isara ang assistant',
    open: 'Buksan ang EduScholar Assistant',
    dragHint: 'I-drag para ilipat',
    hush: 'Tahimik muna, Kiko',
    lang: 'Switch to English',
    typing: 'Nag-iisip si Kiko…',
    talking: 'Sumasagot si Kiko…',
    you: 'Ikaw',
  },
};

const QUESTIONS: Record<string, Record<Lang, string>> = {
  programs: { en: 'Which scholarships can I apply for?', tl: 'Anong mga iskolarship ang pwede kong applyan?' },
  grants: { en: 'How much is the grant?', tl: 'Magkano ang grant?' },
  documents: { en: 'What documents do I need?', tl: 'Anong mga dokumento ang kailangan?' },
  status: { en: 'How do I check my application status?', tl: 'Paano tingnan ang status ng aplikasyon ko?' },
  renewal: { en: 'How do I renew my scholarship?', tl: 'Paano mag-renew ng iskolarship?' },
  eligibility: { en: 'Who is eligible?', tl: 'Sino ang kwalipikado?' },
  payouts: { en: 'When is the stipend released?', tl: 'Kailan ilalabas ang stipend?' },
  contact: { en: 'How do I contact the office?', tl: 'Paano makipag-ugnayan sa opisina?' },
  bursary: { en: 'What bursaries can I get?', tl: 'Anong bursary ang pwede sa akin?' },
  workstudy: { en: 'How does work-study work?', tl: 'Paano gumagana ang work-study?' },
};

const TOPICS: Topic[] = [
  {
    id: 'programs',
    keywords: ['program', 'apply', 'application form', 'which scholarship', 'what scholarship', 'track', 'category', 'categories', 'available', 'stem', 'mag-apply', 'applyan', 'anong mga iskolarship'],
    answer: {
      en: 'The Quezon City Scholarship Program has 5 categories: Senior High School, Tertiary (College), Postgraduate, Continuing Education & Vocational, and Filipino Language & Creative Writing. Each has its own tracks, like Academic, QC Excel, Athletic and Arts, Youth Leaders and Economic (need-based). Pick a track on the Programs page and press Apply now. You can have one active scholarship application at a time; bursaries and work-study are applied for separately.',
      tl: 'May 5 kategorya ang Quezon City Scholarship Program: Senior High School, Tertiary (Kolehiyo), Postgraduate, Continuing Education & Vocational, at Filipino Language & Creative Writing. Bawat isa ay may sariling track gaya ng Academic, QC Excel, Athletic and Arts, Youth Leaders at Economic (need-based). Pumili ng track sa Programs page at pindutin ang Apply now. Isang aktibong aplikasyon sa iskolarship lang ang pwede sa isang pagkakataon; hiwalay ang pag-apply sa bursary at work-study.',
    },
    action: { en: { label: 'View programs', to: '/scholar-prog-available' }, tl: { label: 'Tingnan ang mga programa', to: '/scholar-prog-available' } },
    followUps: ['eligibility', 'bursary', 'workstudy'],
  },
  {
    id: 'grants',
    keywords: ['grant', 'amount', 'how much', 'stipend', 'allowance', 'tuition', 'magkano', 'halaga', 'pera', 'benefit'],
    answer: {
      en: 'Maximum grants per school year (tuition + stipend):\n• Senior High School: PHP 20,000 + PHP 10,000\n• College, QC Excel: PHP 110,000 + PHP 50,000\n• College, Academic: PHP 80,000 + PHP 25,000\n• College, Athletic and Arts or Youth Leaders: PHP 55,000 + PHP 25,000\n• College, Economic: PHP 5,000 + PHP 5,000 per semester\n• Postgraduate: PHP 55,000 + PHP 50,000\nThe full matrix is in the E-Guide.',
      tl: 'Pinakamataas na grant bawat taon (tuition + stipend):\n• Senior High School: PHP 20,000 + PHP 10,000\n• Kolehiyo, QC Excel: PHP 110,000 + PHP 50,000\n• Kolehiyo, Academic: PHP 80,000 + PHP 25,000\n• Kolehiyo, Athletic and Arts o Youth Leaders: PHP 55,000 + PHP 25,000\n• Kolehiyo, Economic: PHP 5,000 + PHP 5,000 bawat semestre\n• Postgraduate: PHP 55,000 + PHP 50,000\nNasa E-Guide ang buong matrix.',
    },
    action: { en: { label: 'Open the grant matrix', to: '/scholar-eguide' }, tl: { label: 'Buksan ang grant matrix', to: '/scholar-eguide' } },
    followUps: ['payouts', 'programs'],
  },
  {
    id: 'documents',
    keywords: ['document', 'requirement', 'papers', 'upload', ' cor', 'report card', 'transcript', ' tor', 'form 137', 'kailangan', 'dokumento', 'verification'],
    answer: {
      en: 'Most tracks ask for: your report card or transcript showing your GWA, a Certificate of Enrollment or Registration (COR), and proof of QC residency (QCitizen ID or barangay clearance). Some tracks add their own, like award certificates, a coach or trainer endorsement, or a barangay certificate for need-based grants. Each track lists its exact documents on the Programs page.',
      tl: 'Karaniwang kailangan: report card o transcript na may GWA, Certificate of Enrollment o Registration (COR), at patunay ng paninirahan sa QC (QCitizen ID o barangay clearance). May dagdag ang ilang track gaya ng award certificate, endorsement ng coach o trainer, o barangay certificate para sa need-based. Nakalista sa Programs page ang eksaktong dokumento ng bawat track.',
    },
    action: { en: { label: 'Go to my documents', to: '/documents', studentOnly: true }, tl: { label: 'Pumunta sa aking mga dokumento', to: '/documents', studentOnly: true } },
    followUps: ['eligibility', 'status'],
  },
  {
    id: 'status',
    keywords: ['status', 'check', 'track my', 'tracking', 'approved', 'pending', 'result', 'update', 'nasaan', 'resulta'],
    answer: {
      en: 'Open Applications in the sidebar to see where your application is and what is still needed. You also get a portal notification and SMS when it moves to the next step.',
      tl: 'Buksan ang Applications sa sidebar para makita kung nasaan na ang aplikasyon mo at kung ano pa ang kulang. Makakatanggap ka rin ng notification at SMS kapag umusad ito.',
    },
    action: { en: { label: 'Open my applications', to: '/applications', studentOnly: true }, tl: { label: 'Buksan ang aking aplikasyon', to: '/applications', studentOnly: true } },
    followUps: ['documents', 'payouts'],
  },
  {
    id: 'renewal',
    keywords: ['renew', 'renewal', 'next semester', 'continue', 'mag-renew'],
    answer: {
      en: 'Senior High School scholars renew once a year; college and postgraduate scholars renew every semester. During the renewal window, upload your previous term grades (TOR or Form 137/138), your current COR and your new Statement of Account (SOA). If your GWA is slightly below the threshold for a valid reason, attach an appeal form.',
      tl: 'Isang beses kada taon nagre-renew ang Senior High School; bawat semestre naman ang kolehiyo at postgraduate. Sa renewal window, i-upload ang grades ng nakaraang term (TOR o Form 137/138), ang kasalukuyang COR at ang bagong Statement of Account (SOA). Kung bahagyang mababa ang GWA dahil sa valid na dahilan, maglakip ng appeal form.',
    },
    action: { en: { label: 'Go to renewal', to: '/renewal', studentOnly: true }, tl: { label: 'Pumunta sa renewal', to: '/renewal', studentOnly: true } },
    followUps: ['documents', 'payouts'],
  },
  {
    id: 'eligibility',
    keywords: ['eligible', 'eligibility', 'qualify', 'qualification', 'gwa', 'grade', 'average', 'resident', 'residency', 'who can', 'kwalipikado', 'pwede ba'],
    answer: {
      en: 'You need to be a bona fide Quezon City resident (1 to 3 years depending on the category) with a verified QCitizen ID, and meet the minimum GWA for your track: about 85% to 90% for Academic and QC Excel tracks, and a passing average for the need-based Economic track.',
      tl: 'Kailangang tunay kang residente ng Quezon City (1 hanggang 3 taon depende sa kategorya) na may verified na QCitizen ID, at maabot ang minimum na GWA ng iyong track: mga 85% hanggang 90% para sa Academic at QC Excel, at pasadong grado para sa need-based na Economic track.',
    },
    action: { en: { label: 'Read the policies', to: '/scholar-eguide' }, tl: { label: 'Basahin ang mga patakaran', to: '/scholar-eguide' } },
    followUps: ['programs', 'documents'],
  },
  {
    id: 'payouts',
    keywords: ['payout', 'release', 'released', 'disburse', 'disbursement', 'gcash', 'cash card', 'landbank', 'when will', 'kailan', 'ilalabas', 'bayad', 'sahod'],
    answer: {
      en: 'Tuition grants are paid straight to your school once you upload your Statement of Account (SOA). Living stipends are released each semester (once a year for Senior High School) to your registered GCash or QCitizen Cash Card, and you get a notice when they go out.',
      tl: 'Direktang ibinabayad sa paaralan ang tuition grant kapag na-upload mo na ang Statement of Account (SOA). Ang stipend ay inilalabas bawat semestre (isang beses kada taon para sa Senior High School) sa iyong rehistradong GCash o QCitizen Cash Card, at aabisuhan ka kapag naipadala na.',
    },
    followUps: ['grants', 'status'],
  },
  {
    id: 'bursary',
    keywords: ['bursary', 'bursaries', 'emergency aid', 'hardship', 'financial aid', 'calamity', 'indigency', 'solo parent', 'pwd', 'tulong pinansyal', 'emergency'],
    answer: {
      en: 'Bursaries are one-time, need-based aid for Quezon City students facing hardship, emergencies or special circumstances, such as PWD students or dependents of solo parents. They are based on need, not grades. Open the Bursaries page to see each award, who can apply and the documents to prepare, then apply from your student account with a short statement of need and your household income.',
      tl: 'Ang bursary ay minsanang tulong batay sa pangangailangan para sa mga estudyanteng taga-QC na dumaranas ng kahirapan, emergency o espesyal na sitwasyon, gaya ng PWD o anak ng solo parent. Batay ito sa pangangailangan, hindi sa grado. Buksan ang Bursaries page para makita ang bawat award, sino ang pwede at anong dokumento ang ihahanda, saka mag-apply gamit ang student account na may maikling paliwanag at kita ng pamilya.',
    },
    action: { en: { label: 'See bursaries', to: '/bursary-programs' }, tl: { label: 'Tingnan ang mga bursary', to: '/bursary-programs' } },
    followUps: ['workstudy', 'documents', 'programs'],
  },
  {
    id: 'workstudy',
    keywords: ['work-study', 'work study', 'workstudy', 'part-time', 'part time', 'campus job', 'student assistant', 'trabaho', ' earn', 'hourly'],
    answer: {
      en: 'Work-study gives you a paid part-time job in a campus office or city program, with weekly hours capped so it fits around your classes. Pick a position on the Work-study page and apply from your student account. Once hired, you log each shift in the portal, your supervisor approves it, and approved hours are paid at the job\'s hourly rate. You can hold work-study together with a scholarship or a bursary.',
      tl: 'Sa work-study, may bayad na part-time na trabaho ka sa opisina ng campus o programa ng lungsod, na may limitadong oras bawat linggo para hindi maapektuhan ang klase. Pumili ng posisyon sa Work-study page at mag-apply gamit ang student account. Kapag natanggap, itatala mo ang bawat shift sa portal, aaprubahan ito ng supervisor, at babayaran ang naaprubahang oras ayon sa hourly rate. Pwede itong kasabay ng iskolarship o bursary.',
    },
    action: { en: { label: 'See work-study jobs', to: '/work-study-programs' }, tl: { label: 'Tingnan ang work-study', to: '/work-study-programs' } },
    followUps: ['bursary', 'programs', 'payouts'],
  },
  {
    id: 'contact',
    keywords: ['contact', 'office', 'hotline', 'phone', 'call', 'address', 'where', 'human', 'person', 'agent', 'help desk', 'ticket', 'tawag', 'opisina', 'makipag-ugnayan'],
    answer: {
      en: 'The QC Youth Development Office is on the 4th Floor, Civic Center Building A, QC Hall Complex, Diliman. Call the QC Hotline 122 or (02) 8988-4242 loc. 8175, Monday to Friday, 8:00 AM to 5:00 PM. You can also file a ticket or use the Live Support Desk below.',
      tl: 'Nasa 4th Floor, Civic Center Building A, QC Hall Complex, Diliman ang QC Youth Development Office. Tumawag sa QC Hotline 122 o (02) 8988-4242 loc. 8175, Lunes hanggang Biyernes, 8:00 AM hanggang 5:00 PM. Pwede ka ring mag-file ng ticket o gamitin ang Live Support Desk sa ibaba.',
    },
    action: { en: { label: 'Open the help desk', to: '/contact' }, tl: { label: 'Buksan ang help desk', to: '/contact' } },
    followUps: ['status', 'programs'],
  },
];

const WELCOME_SUGGESTIONS = ['programs', 'bursary', 'workstudy', 'documents', 'status'];

const TAGALOG_WORDS = ['ako', 'ko', 'mo', 'ka', 'po', 'opo', 'ng', 'mga', 'ang', 'sa', 'ano', 'anong', 'paano', 'saan', 'kailan', 'sino', 'bakit', 'magkano', 'pwede', 'puwede', 'kailangan', 'yung', 'naman', 'lang', 'ba', 'kasi', 'hindi', 'wala', 'meron', 'may', 'gusto', 'kumusta', 'salamat', 'ito', 'iyan', 'nasaan', 'pano', 'pa', 'na', 'din', 'rin'];
const ENGLISH_WORDS = ['the', 'is', 'are', 'what', 'how', 'when', 'where', 'who', 'can', 'do', 'does', 'my', 'i', 'you', 'for', 'to', 'of', 'and', 'need', 'apply', 'please'];

const replyLangFor = (text: string, fallback: Lang): Lang => {
  const words = text.toLowerCase().match(/[a-zñ']+/g) || [];
  const tl = words.filter((w) => TAGALOG_WORDS.includes(w)).length;
  const en = words.filter((w) => ENGLISH_WORDS.includes(w)).length;
  if (tl >= 2 && tl >= en) return 'tl';
  if (en >= 2 && en > tl) return 'en';
  return fallback;
};

function matchTopic(text: string): Topic | null {
  const q = ` ${text.toLowerCase()} `;
  let best: Topic | null = null;
  let bestScore = 0;
  for (const topic of TOPICS) {
    const score = topic.keywords.reduce((n, k) => (q.includes(k) ? n + k.length : n), 0);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}

const now = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export const AIChatWidget: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const lang: Lang = language === 'tl' ? 'tl' : 'en';
  const t = UI[lang];
  const isStudent = user?.role === 'student';

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<Point | null>(readSavedPosition);
  const [anchor, setAnchor] = useState<Point | null>(null);
  const [vp, setVp] = useState(viewport);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [chatter, setChatter] = useState<number | null>(null);
  const [talking, setTalking] = useState(false);
  const [hushed, setHushed] = useState(readHushed);
  const chatterIndex = useRef(0);
  const [chatLang, setChatLang] = useState<ParrotLang | null>(readChatLang);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const [isLiveSupportOpen, setIsLiveSupportOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [typingId, setTypingId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replyTimer = useRef<number | undefined>(undefined);
  const conversationRef = useRef(0);
  const replySeq = useRef(0);
  const aiEnabledRef = useRef(true);
  const [aiUsed, setAiUsed] = useState(false);

  const [openedAt] = useState(now);
  const welcome: BotMessage = {
    id: 'welcome',
    sender: 'assistant',
    text: t.welcome,
    time: openedAt,
    suggestions: WELCOME_SUGGESTIONS.map((id) => QUESTIONS[id][lang]),
  };
  const thread = [welcome, ...messages];

  useEffect(() => {
    if (!isOpen) return;
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  useEffect(() => () => window.clearTimeout(replyTimer.current), []);

  useEffect(() => {
    const onResize = () => {
      setVp(viewport());
      const r = launcherRef.current?.getBoundingClientRect();
      if (r) setAnchor({ x: r.left, y: r.top });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (hushed || isOpen) return;
    let timer = 0;
    const speak = () => {
      const r = launcherRef.current?.getBoundingClientRect();
      if (r) setAnchor({ x: r.left, y: r.top });
      setVp(viewport());
      setChatter(chatterIndex.current);
      setTalking(true);
      chatterIndex.current += 1;
      timer = window.setTimeout(() => {
        setChatter(null);
        setTalking(false);
        timer = window.setTimeout(speak, CHATTER_GAP);
      }, CHATTER_SHOW);
    };
    timer = window.setTimeout(speak, CHATTER_FIRST);
    return () => {
      window.clearTimeout(timer);
      setChatter(null);
    };
  }, [hushed, isOpen]);

  const hush = () => {
    setHushed(true);
    setChatter(null);
    try {
      sessionStorage.setItem(HUSH_KEY, '1');
    } catch (err) {
      console.warn('[AIChatWidget] could not save quiet setting', err);
    }
  };

  const placed = position ? clampToViewport(position, vp) : null;
  const panelAnchor = placed ?? anchor;

  const facesLeft = panelAnchor ? panelAnchor.x + LAUNCHER / 2 > vp.w / 2 : true;
  const showGreeting = hovered && !isOpen && !dragging;
  const showChatter = chatter !== null && !showGreeting && !isOpen && !dragging;
  const spoken = chatter !== null ? parrotLine(chatter, lang, chatLang) : null;
  const greetVoice = PARROT_VOICES[chatLang ?? lang];

  const rememberChatLang = (next: ParrotLang) => {
    setChatLang(next);
    try {
      sessionStorage.setItem(CHAT_LANG_KEY, next);
    } catch (err) {
      console.warn('[AIChatWidget] could not save chat language', err);
    }
  };
  const greetAbove = panelAnchor ? panelAnchor.y > 110 : true;
  const greetingStyle: React.CSSProperties | undefined = panelAnchor
    ? {
        ...(facesLeft
          ? { right: Math.max(8, vp.w - panelAnchor.x - LAUNCHER + 10) }
          : { left: Math.max(8, panelAnchor.x + 10) }),
        ...(greetAbove
          ? { bottom: vp.h - panelAnchor.y + 6 }
          : { top: panelAnchor.y + LAUNCHER + 6 }),
      }
    : undefined;
  const greetingTail: React.CSSProperties = {
    [facesLeft ? 'right' : 'left']: 26,
    ...(greetAbove
      ? { bottom: -6.5, borderRightWidth: 1, borderBottomWidth: 1 }
      : { top: -6.5, borderLeftWidth: 1, borderTopWidth: 1 }),
  };

  const panelWidth = Math.min(400, vp.w - 2 * 16);
  const panelHeight = Math.max(320, Math.min(580, vp.h - LAUNCHER - GAP - 2 * 16));
  const panelStyle: React.CSSProperties | undefined = panelAnchor
    ? (() => {
        const right = panelAnchor.x + LAUNCHER / 2 > vp.w / 2;
        const below = panelAnchor.y + LAUNCHER / 2 < vp.h / 2;
        const left = right ? panelAnchor.x + LAUNCHER - panelWidth : panelAnchor.x;
        const top = below ? panelAnchor.y + LAUNCHER + GAP : panelAnchor.y - panelHeight - GAP;
        return {
          position: 'fixed',
          width: panelWidth,
          height: panelHeight,
          left: Math.min(Math.max(16, left), Math.max(16, vp.w - panelWidth - 16)),
          top: Math.min(Math.max(16, top), Math.max(16, vp.h - panelHeight - 16)),
          transformOrigin: `${right ? 'right' : 'left'} ${below ? 'top' : 'bottom'}`,
        };
      })()
    : undefined;

  const onLauncherPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    dragRef.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onLauncherPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) {
      if (e.pointerType === 'mouse' && !hovered) {
        measureLauncher();
        setHovered(true);
        setTalking(true);
      }
      return;
    }
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 5) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) setPosition(clampToViewport({ x: e.clientX - d.dx, y: e.clientY - d.dy }, viewport()));
  };

  const onLauncherPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !d.moved) return;
    const final = clampToViewport({ x: e.clientX - d.dx, y: e.clientY - d.dy }, viewport());
    setPosition(final);
    setDragging(false);
    justDragged.current = true;
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(final));
    } catch (err) {
      console.warn('[AIChatWidget] could not save position', err);
    }
  };

  const measureLauncher = () => {
    const r = launcherRef.current?.getBoundingClientRect();
    if (r) setAnchor({ x: r.left, y: r.top });
    setVp(viewport());
  };

  const onLauncherClick = () => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    measureLauncher();
    setHovered(false);
    setIsOpen((o) => !o);
  };

  const handleReset = () => {
    window.clearTimeout(replyTimer.current);
    conversationRef.current += 1;
    setIsTyping(false);
    setTypingId(null);
    setMessages([]);
  };

  const followReply = () => {
    const el = listRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 120) el.scrollTop = el.scrollHeight;
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || isTyping) return;
    const history: AssistantTurn[] = messages.map((m) => ({ sender: m.sender, text: m.text }));
    setTypingId(null);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text, time: now() }]);
    setInput('');
    setIsTyping(true);
    const conversation = conversationRef.current;

    const topic = matchTopic(text);
    const replyLang = replyLangFor(text, lang);
    const action = topic?.action?.[replyLang];
    const extras = {
      action: action && (!action.studentOnly || isStudent) ? action : undefined,
      suggestions: (topic ? topic.followUps : ['programs', 'grants', 'contact']).map((id) => QUESTIONS[id][replyLang]),
    };

    let replyText: string | null = null;
    if (aiEnabledRef.current) {
      try {
        const res = await askAssistant(text, history, language);
        if (res.success && res.reply) {
          replyText = res.reply;
          setAiUsed(true);
          if (isParrotLang(res.language)) rememberChatLang(res.language);
        } else if (res.code === 'AI_DISABLED') {
          aiEnabledRef.current = false;
        }
      } catch (err) {
        const status = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
        if (status?.status === 429) replyText = status.data?.message || t.fallback;
      }
    } else {
      await new Promise((r) => {
        replyTimer.current = window.setTimeout(r, 450);
      });
    }

    if (conversation !== conversationRef.current) return;
    if (replyText === null && replyLang !== lang) rememberChatLang(replyLang);
    replySeq.current += 1;
    const replyId = `a-${conversation}-${replySeq.current}`;
    setTypingId(replyId);
    setMessages((prev) => [
      ...prev,
      {
        id: replyId,
        sender: 'assistant',
        text: replyText ?? (topic ? topic.answer[replyLang] : UI[replyLang].fallback),
        time: now(),
        ...extras,
      },
    ]);
    setIsTyping(false);
  };

  const lastId = thread[thread.length - 1].id;
  const lastBotId = [...thread].reverse().find((m) => m.sender === 'assistant')?.id;
  const speaking = isTyping || typingId !== null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={onLauncherClick}
        onPointerDown={onLauncherPointerDown}
        onPointerMove={onLauncherPointerMove}
        onPointerUp={onLauncherPointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
          setDragging(false);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          measureLauncher();
          setHovered(true);
          setTalking(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => {
          measureLauncher();
          setHovered(true);
          setTalking(true);
        }}
        onBlur={() => setHovered(false)}
        aria-label={isOpen ? t.close : t.open}
        aria-expanded={isOpen}
        aria-describedby={showGreeting ? 'parrot-greeting' : undefined}
        data-dragging={dragging}
        style={placed ? { left: placed.x, top: placed.y } : undefined}
        className={`parrot-launcher fixed z-[43] touch-none select-none rounded-2xl bg-transparent border-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] ${
          placed ? '' : 'bottom-[var(--ai-dock-bottom,1.5rem)] right-3 sm:right-5'
        } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <span className="block h-[96px] w-[96px]" style={{ transform: facesLeft ? 'scaleX(-1)' : undefined }}>
          <ParrotIcon
            alive
            talking={(showGreeting || showChatter) && talking}
            className={`h-full w-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.28)] transition-transform duration-200 ${dragging ? 'scale-110 -rotate-12' : ''}`}
          />
        </span>
      </button>

      {showGreeting && greetingStyle && (
        <div
          id="parrot-greeting"
          role="status"
          style={greetingStyle}
          className="parrot-bubble fixed z-[44] pointer-events-none w-max max-w-[15rem] rounded-2xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] shadow-[var(--shadow-lg)] px-3.5 py-2.5"
        >
          <p className="m-0 text-sm font-bold text-[var(--heading)]">
            <TypedText key={`g-${chatLang ?? lang}`} text={greetVoice.greetTitle} onDone={() => setTalking(false)} />
          </p>
          <p className="m-0 mt-0.5 text-xs leading-snug text-[var(--ink-soft)]">{greetVoice.greetBody}</p>
          <span
            aria-hidden="true"
            className="absolute h-3 w-3 rotate-45 bg-[var(--surface)] border-[var(--line)]"
            style={greetingTail}
          />
        </div>
      )}

      {showChatter && greetingStyle && (
        <div
          style={greetingStyle}
          className="parrot-bubble parrot-chatter fixed z-[44] w-[16rem] max-w-[calc(100vw-1rem)] rounded-2xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] shadow-[var(--shadow-lg)] pl-3.5 pr-8 py-2.5"
        >
          <button
            type="button"
            onClick={onLauncherClick}
            className="block text-left bg-transparent border-0 p-0 m-0 text-sm leading-snug text-[var(--ink)] cursor-pointer hover:text-[var(--brand)]"
          >
            <TypedText key={`${spoken?.lang}-${chatter}`} text={spoken?.text ?? ''} onDone={() => setTalking(false)} />
            {spoken && spoken.lang !== lang && (
              <span className="mt-1 block text-[0.68rem] font-bold uppercase tracking-wider text-[var(--brand)]">{PARROT_VOICES[spoken.lang].name}</span>
            )}
          </button>
          <button
            type="button"
            onClick={hush}
            aria-label={t.hush}
            title={t.hush}
            className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full flex items-center justify-center bg-transparent border-0 text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <span
            aria-hidden="true"
            className="absolute h-3 w-3 rotate-45 bg-[var(--surface)] border-[var(--line)]"
            style={greetingTail}
          />
        </div>
      )}

      {isOpen && (
        <section
          role="dialog"
          aria-label={t.title}
          style={panelStyle}
          className={`z-[42] flex flex-col overflow-hidden rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-lg)] ${
            dragging ? '' : 'animate-in zoom-in-95 fade-in duration-200'
          } ${panelStyle ? '' : 'fixed bottom-[calc(var(--ai-dock-bottom,1.5rem)+4.25rem)] right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-[400px] h-[min(580px,calc(100dvh-var(--ai-dock-bottom,1.5rem)-5.5rem))]'}`}
        >
          <header className="flex items-center gap-3 px-4 py-3 border-b border-[var(--line)]">
            <span className="relative h-10 w-10 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0">
              <ParrotIcon className="h-8 w-8" alive talking={speaking} />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[var(--ok)] border-2 border-[var(--surface)]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="m-0 font-heading font-bold text-[0.95rem] text-[var(--heading)] leading-tight">{t.title}</h2>
              <p className="m-0 text-xs text-[var(--ink-soft)] truncate">{isTyping ? t.typing : typingId ? t.talking : t.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={toggleLanguage}
              title={t.lang}
              aria-label={t.lang}
              className="h-8 px-2.5 rounded-full border border-[var(--line)] text-xs font-bold text-[var(--ink-soft)] hover:text-[var(--brand-dark)] hover:border-[var(--brand)] transition-colors cursor-pointer"
            >
              {language.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title={t.reset}
              aria-label={t.reset}
              className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title={t.close}
              aria-label={t.close}
              className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[var(--surface-2)] text-sm" aria-live="polite">
            {thread.map((msg) => {
              const mine = msg.sender === 'user';
              const typingThis = msg.id === typingId;
              return (
                <div key={msg.id} className={`parrot-bubble flex gap-2.5 ${mine ? 'justify-end' : 'justify-start'}`}>
                  {!mine && (
                    <span className="h-7 w-7 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">
                      <ParrotIcon className="h-6 w-6" alive={msg.id === lastBotId && !isTyping} talking={typingThis} />
                    </span>
                  )}
                  <div className={`min-w-0 max-w-[85%] space-y-2 ${mine ? 'items-end flex flex-col' : ''}`}>
                    <div
                      className={`px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                        mine
                          ? 'rounded-[16px_16px_4px_16px] bg-[var(--brand)] text-[color:var(--on-brand)]'
                          : 'rounded-[4px_16px_16px_16px] bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)]'
                      }`}
                    >
                      <span className="sr-only">{mine ? `${t.you}: ` : `${t.title}: `}</span>
                      {typingThis ? (
                        <TypedText
                          text={msg.text}
                          step={Math.max(2, Math.ceil(msg.text.length / 140))}
                          interval={22}
                          onTick={followReply}
                          onDone={() => setTypingId((id) => (id === msg.id ? null : id))}
                        />
                      ) : (
                        msg.text
                      )}
                    </div>

                    {msg.action && !typingThis && (
                      <button
                        type="button"
                        onClick={() => navigate(msg.action!.to)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--brand)] text-[color:var(--on-brand)] text-xs font-bold hover:bg-[var(--brand-dark)] transition-colors cursor-pointer"
                      >
                        {msg.action.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}

                    {msg.suggestions && msg.id === lastId && !isTyping && !typingThis && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handleSend(s)}
                            className="px-3 py-1.5 rounded-full border border-[color-mix(in_srgb,var(--brand)_30%,var(--line))] bg-[var(--surface)] text-xs font-semibold text-[var(--brand-dark)] hover:bg-[var(--brand-soft)] transition-colors cursor-pointer text-left"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}

                    <span className={`block text-[0.7rem] text-[var(--ink-soft)] px-1 ${mine ? 'text-right' : ''}`}>{msg.time}</span>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="parrot-bubble flex gap-2.5 items-center" role="status" aria-label={t.typing}>
                <span className="h-7 w-7 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center shrink-0" aria-hidden="true">
                  <ParrotIcon className="h-6 w-6 parrot-thinking" alive />
                </span>
                <span className="inline-flex items-center gap-1 px-3.5 py-3 rounded-[4px_16px_16px_16px] bg-[var(--surface)] border border-[var(--line)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--ink-soft)] animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--ink-soft)] animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--ink-soft)] animate-bounce" />
                </span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 px-3 py-3 border-t border-[var(--line)]"
          >
            <label htmlFor="ai-chat-input" className="sr-only">
              {t.placeholder}
            </label>
            <input
              ref={inputRef}
              id="ai-chat-input"
              name="aiChatMessage"
              type="text"
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.placeholder}
              className="flex-1 min-w-0 h-11 px-4 text-sm rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] focus:bg-[var(--surface)] focus:outline-none focus:border-[var(--brand)] transition-colors"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send"
              className="h-11 w-11 rounded-full bg-[var(--brand)] text-[color:var(--on-brand)] flex items-center justify-center shrink-0 hover:bg-[var(--brand-dark)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
          {aiUsed && <p className="m-0 -mt-1.5 px-4 pb-2 text-[0.7rem] text-[var(--ink-soft)]">{t.disclaimer}</p>}

          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-[var(--line)] bg-[var(--surface-2)] text-xs">
            <span className="text-[var(--ink-soft)]">{t.human}</span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setIsLiveSupportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] cursor-pointer"
            >
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              {t.live}
            </button>
          </div>
        </section>
      )}

      <PublicLiveChatSupportModal isOpen={isLiveSupportOpen} onClose={() => setIsLiveSupportOpen(false)} />
    </>
  );
};
