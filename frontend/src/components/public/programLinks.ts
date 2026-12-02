import { Briefcase, GraduationCap, HandCoins, type LucideIcon } from 'lucide-react';

export interface ProgramLink {
  to: string;
  label: string;
  detail: string;
  icon: LucideIcon;
}

export const PROGRAM_PATHS = ['/scholar-prog-available', '/bursary-programs', '/work-study-programs'];

export function programLinks(L: (en: string, tl: string) => string): ProgramLink[] {
  return [
    { to: '/scholar-prog-available', label: L('Scholarships', 'Mga iskolarship'), detail: L('Grants for achievers and need-based tracks', 'Grant para sa mahuhusay at may pangangailangan'), icon: GraduationCap },
    { to: '/bursary-programs', label: L('Bursaries', 'Mga bursary'), detail: L('Need-based and emergency aid', 'Tulong batay sa pangangailangan at emergency'), icon: HandCoins },
    { to: '/work-study-programs', label: L('Work-study', 'Work-study'), detail: L('Paid part-time campus jobs', 'May bayad na part-time na trabaho'), icon: Briefcase },
  ];
}
