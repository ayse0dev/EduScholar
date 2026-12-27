import type { TranslationDictionary } from './domTranslator';

export type Language = 'en' | 'tl' | 'ceb' | 'ilo' | 'hil' | 'war' | 'pam' | 'bik';

export interface LanguageInfo {
  code: Language;
  name: string;
  native: string;
  htmlLang: string;
  machine: boolean;
  switchedToast?: string;
  load?: () => Promise<{ default: TranslationDictionary }>;
}

export const LANGUAGES: LanguageInfo[] = [
  { code: 'en', name: 'English', native: 'English', htmlLang: 'en', machine: false, switchedToast: 'Switched system language to English' },
  {
    code: 'tl',
    name: 'Filipino',
    native: 'Tagalog',
    htmlLang: 'tl-PH',
    machine: false,
    switchedToast: 'Pinalitan ang wika ng sistema sa Tagalog',
    load: () => import('./tl'),
  },
  {
    code: 'ceb',
    name: 'Cebuano',
    native: 'Sinugboanon / Bisaya',
    htmlLang: 'ceb',
    machine: true,
    load: () => import('./ceb'),
  },
  {
    code: 'ilo',
    name: 'Ilocano',
    native: 'Ilokano',
    htmlLang: 'ilo',
    machine: true,
    load: () => import('./ilo'),
  },
  {
    code: 'hil',
    name: 'Hiligaynon',
    native: 'Ilonggo',
    htmlLang: 'hil',
    machine: true,
    load: () => import('./hil'),
  },
  {
    code: 'war',
    name: 'Waray',
    native: 'Winaray',
    htmlLang: 'war',
    machine: true,
    load: () => import('./war'),
  },
  {
    code: 'pam',
    name: 'Kapampangan',
    native: 'Kapampangan',
    htmlLang: 'pam',
    machine: true,
    load: () => import('./pam'),
  },
  {
    code: 'bik',
    name: 'Bikol',
    native: 'Bikol Naga',
    htmlLang: 'bcl',
    machine: true,
    load: () => import('./bik'),
  },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);

export function languageInfo(code: Language): LanguageInfo {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGE_CODES as string[]).includes(value);
}

export const MACHINE_NOTE = 'AI-translated. For official requirements, amounts and deadlines, check the English or Filipino version.';
