import {
  LayoutDashboard,
  GraduationCap,
  DollarSign,
  CheckSquare,
  Star,
  HandCoins,
  Briefcase,
  FileText,
  Building2,
  Users,
  ShieldCheck,
  BarChart3,
  Layers,
  HelpCircle,
  CalendarDays,
  Clock,
  UserCheck,
  BookOpen,
  ShieldAlert,
  Database,
  Sliders,
  AlertTriangle,
  KeyRound,
  Activity,
  FileCode,
  HardDrive,
  UserRound,
  MessagesSquare,
  Wallet,
  Scale,
  ReceiptText,
} from 'lucide-react';
import type { NavItem } from './types';

type Role = 'student' | 'admin' | 'supervisor' | 'school_coordinator' | 'treasury' | 'system_admin';
const ALL: Role[] = ['student', 'admin', 'supervisor', 'school_coordinator', 'treasury', 'system_admin'];

type RoleItem = NavItem & { roles: Role[] };

/**
 * Every rail destination and who sees it. Same routes and role rules as the previous sidebar; grouped and
 * ordered GOVSERVE-style. Order matters: on a phone the first four visible items form the bottom bar.
 */
const ITEMS: RoleItem[] = [
  { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, roles: ALL },

  // Student: campus aid
  { to: '/scholarships', label: 'Scholarship programs', short: 'Scholarships', icon: GraduationCap, group: 'Campus aid', roles: ['student'] },
  { to: '/applications', label: 'My applications', short: 'Applications', icon: CheckSquare, group: 'Campus aid', roles: ['student'] },
  { to: '/bursaries', label: 'Bursary & need-based aid', short: 'Bursaries', icon: HandCoins, group: 'Campus aid', roles: ['student'] },
  { to: '/work-study', label: 'Work-study opportunities', short: 'Work-study', icon: Clock, group: 'Campus aid', roles: ['student'] },
  { to: '/documents', label: 'Document vault', short: 'Documents', icon: FileText, group: 'Campus aid', roles: ['student'] },

  // Admin (QCYDO)
  { to: '/admin/scholarships', label: 'Scholarship programs', short: 'Programs', icon: GraduationCap, group: 'Programs', roles: ['admin', 'system_admin'] },
  { to: '/admin/bursaries', label: 'Bursary management', short: 'Bursaries', icon: HandCoins, group: 'Programs', roles: ['admin', 'system_admin'] },
  { to: '/admin/work-study', label: 'Work-study management', short: 'Work-study', icon: Briefcase, group: 'Programs', roles: ['admin', 'system_admin'] },
  { to: '/admin/school-aid-distribution', label: 'School aid distribution', short: 'Aid', icon: DollarSign, group: 'Programs', roles: ['admin', 'system_admin'] },
  { to: '/admin/student-registry', label: 'Student registry', short: 'Registry', icon: ShieldCheck, group: 'Records', roles: ['admin', 'system_admin'] },
  { to: '/admin/partner-schools', label: 'Partner schools', short: 'Schools', icon: Building2, group: 'Records', roles: ['admin', 'system_admin'] },
  { to: '/admin/education-reports', label: 'Education monitoring reports', short: 'Reports', icon: BarChart3, group: 'Records', roles: ['admin', 'system_admin'] },

  // Supervisor
  { to: '/supervisor/evaluations', label: 'Evaluations', icon: Star, group: 'Supervision', roles: ['supervisor'] },
  { to: '/supervisor/enrollment-verification', label: 'Enrollment verification', short: 'Enrollment', icon: UserCheck, group: 'Supervision', roles: ['supervisor'] },
  { to: '/supervisor/assigned-students', label: 'My assigned students', short: 'Students', icon: Users, group: 'Supervision', roles: ['supervisor'] },

  // School coordinator
  { to: '/school/endorsements', label: 'Review endorsements', short: 'Endorse', icon: UserCheck, group: 'School portal', roles: ['school_coordinator'] },
  { to: '/school/batch-verification', label: 'Batch verification', short: 'Verify', icon: CheckSquare, group: 'School portal', roles: ['school_coordinator'] },
  { to: '/school/academic-monitoring', label: 'Academic monitoring', short: 'Academic', icon: BookOpen, group: 'School portal', roles: ['school_coordinator'] },
  { to: '/admin/partner-schools', label: 'Partner schools', short: 'Schools', icon: Building2, group: 'School portal', roles: ['school_coordinator'] },

  // Treasury
  { to: '/treasury/payouts', label: 'Payout ledger', short: 'Payouts', icon: Wallet, group: 'Treasury', roles: ['treasury'] },
  { to: '/treasury/payroll', label: 'Payroll authorization', short: 'Payroll', icon: CheckSquare, group: 'Treasury', roles: ['treasury'] },
  { to: '/treasury/budget', label: 'Budget management', short: 'Budget', icon: Scale, group: 'Treasury', roles: ['treasury'] },
  { to: '/treasury/reconciliation', label: 'Reconciliation', short: 'Reconcile', icon: ReceiptText, group: 'Treasury', roles: ['treasury'] },

  // System administration
  { to: '/admin/users', label: 'User management', short: 'Users', icon: Users, group: 'Administration', roles: ['admin', 'system_admin'] },
  { to: '/admin/super-admin', label: 'Super admin settings', icon: ShieldCheck, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/roles-permissions', label: 'Roles & permissions', icon: KeyRound, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/system-config', label: 'System configuration', icon: Sliders, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/master-student-db', label: 'Master student database', icon: Database, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/employers', label: 'Employer management', icon: Building2, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/fund-pools', label: 'Fund pools', icon: DollarSign, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/workflows', label: 'System workflows', icon: Layers, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/api-integrations', label: 'API integrations', icon: FileCode, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/system-logs', label: 'Audit & system logs', icon: Activity, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/database', label: 'Database admin', icon: HardDrive, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/maintenance', label: 'Maintenance mode', icon: AlertTriangle, group: 'Administration', roles: ['system_admin'] },
  { to: '/admin/security', label: 'Security management', icon: ShieldAlert, group: 'Administration', roles: ['system_admin'] },

  // Everyone
  { to: '/messages', label: 'Messages & live support', short: 'Messages', icon: MessagesSquare, group: 'Account', roles: ALL },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, group: 'Account', roles: ALL },
  { to: '/profile-management', label: 'My profile & account', short: 'Profile', icon: UserRound, group: 'Account', roles: ALL },
  { to: '/contact', label: 'Help desk & support', short: 'Help', icon: HelpCircle, group: 'Account', roles: ALL },
];

const TAGALOG: Record<string, string> = {
  Dashboard: 'Dashboard',
  'Campus aid': 'Tulong pang-campus',
  'My applications': 'Aking mga aplikasyon',
  'Document vault': 'Vault ng dokumento',
  'Messages & live support': 'Mga mensahe at suporta',
  Calendar: 'Kalendaryo',
  'Help desk & support': 'Tulong at suporta',
  'My profile & account': 'Aking profile at account',
  'Batch verification': 'Batch na beripikasyon',
  'Academic monitoring': 'Akademikong pagsubaybay',
  'Partner schools': 'Katuwang na paaralan',
  Account: 'Account',
};

const PORTAL_TITLES: Record<Role, string> = {
  student: 'EduScholar · Student portal',
  admin: 'EduScholar · Admin (QCYDO)',
  system_admin: 'EduScholar · System admin',
  supervisor: 'EduScholar · Supervisor',
  school_coordinator: 'EduScholar · School portal',
  treasury: 'EduScholar · Treasury',
};

/** Rail items for a role, de-duplicated by route, optionally in Filipino. */
export function navItemsFor(role: string | undefined, tagalog = false): NavItem[] {
  const r = (role ?? 'student') as Role;
  const seen = new Set<string>();
  const out: NavItem[] = [];
  for (const { roles, ...item } of ITEMS) {
    if (!roles.includes(r) || seen.has(item.to)) continue;
    seen.add(item.to);
    out.push(
      tagalog
        ? { ...item, label: TAGALOG[item.label] ?? item.label, group: item.group && (TAGALOG[item.group] ?? item.group) }
        : item
    );
  }
  return out;
}

export function portalTitleFor(role: string | undefined): string {
  return PORTAL_TITLES[(role ?? 'student') as Role] ?? 'EduScholar';
}
