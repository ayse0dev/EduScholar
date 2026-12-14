export type ParrotLang = 'en' | 'tl' | 'ceb' | 'ilo' | 'hil' | 'war' | 'pam' | 'bik';

interface ParrotVoice {
  name: string;
  greetTitle: string;
  greetBody: string;
  lines: string[];
}

export const PARROT_VOICES: Record<ParrotLang, ParrotVoice> = {
  en: {
    name: 'English',
    greetTitle: 'Hi there! I am Kiko.',
    greetBody: 'Need help with scholarships? Click me to chat.',
    lines: [
      'Psst! Got scholarship questions? Ask me!',
      'Squawk! I know which documents you need.',
      'Did you know? College scholars renew every semester.',
      'Looking for a part-time job? Try work-study!',
      'Bursaries help with emergencies. Want to know more?',
      'No need to fall in line. Track your application online!',
      'Chat with me in Tagalog, Bisaya or your own dialect!',
    ],
  },
  tl: {
    name: 'Tagalog',
    greetTitle: 'Kumusta! Ako si Kiko.',
    greetBody: 'May tanong sa iskolarship? I-click ako para makipag-chat.',
    lines: [
      'Psst! May tanong ka sa iskolarship? Itanong mo sa akin!',
      'Squawk! Alam ko kung anong dokumento ang kailangan mo.',
      'Alam mo ba? Bawat semestre nagre-renew ang mga college scholar.',
      'Naghahanap ng part-time na trabaho? Subukan ang work-study!',
      'May bursary para sa mga emergency. Gusto mong malaman?',
      'Hindi na kailangang pumila. I-track online ang aplikasyon mo!',
      'Pwede mo akong kausapin sa Tagalog, Bisaya o kahit anong dialect!',
    ],
  },
  ceb: {
    name: 'Bisaya',
    greetTitle: 'Kumusta! Ako si Kiko.',
    greetBody: 'Naa kay pangutana? I-click ko para mag-chat ta.',
    lines: [
      'Maayong adlaw! Naa kay pangutana bahin sa scholarship? Pangutana lang nako!',
      'Psst! Kahibalo ko unsa nga mga dokumento ang kinahanglan nimo.',
      'Pwede ka mag-chat nako sa Bisaya, ha!',
      'Nangita ka ug part-time nga trabaho? Sulayi ang work-study!',
    ],
  },
  ilo: {
    name: 'Ilocano',
    greetTitle: 'Kumusta! Siak ni Kiko.',
    greetBody: 'Adda saludsodmo? I-click nak tapno agchat ta.',
    lines: [
      'Naimbag nga aldaw! Adda kadi saludsodmo maipapan iti scholarship?',
      'Psst! Ammok dagiti dokumento a kasapulam.',
      'Mabalinmo ti agsarita kaniak iti Ilocano!',
      'Agsapsapulka kadi iti part-time a trabaho? Padasem ti work-study!',
    ],
  },
  hil: {
    name: 'Hiligaynon',
    greetTitle: 'Kamusta! Ako si Kiko.',
    greetBody: 'May pamangkot ka? I-click ako para mag-chat kita.',
    lines: [
      'Maayong adlaw! May pamangkot ka bahin sa scholarship? Pamangkot lang sa akon!',
      'Psst! Kabalo ako kon ano nga mga dokumento ang kinahanglan mo.',
      'Puwede ka mag-chat sa akon sa Hiligaynon!',
      'Nagapangita ka sang part-time nga obra? Tilawi ang work-study!',
    ],
  },
  war: {
    name: 'Waray',
    greetTitle: 'Kumusta! Ako hi Kiko.',
    greetBody: 'May pakiana ka? I-click ako basi mag-chat kita.',
    lines: [
      'Maupay nga adlaw! May pakiana ka mahitungod han scholarship?',
      'Psst! Maaram ako kun ano nga mga dokumento an kinahanglan mo.',
      'Puydi ka makig-chat ha akon ha Waray!',
    ],
  },
  pam: {
    name: 'Kapampangan',
    greetTitle: 'Kumusta! Aku i Kiko.',
    greetBody: 'Atin kang kutang? I-click mu ku ban mag-chat tamu.',
    lines: [
      'Mayap a aldo! Atin kang kutang tungkul king scholarship?',
      'Psst! Balu ku nanu reng dokumentu a kailangan mu.',
      'Malyari kang makipag-chat kanaku king Kapampangan!',
    ],
  },
  bik: {
    name: 'Bikol',
    greetTitle: 'Kumusta! Ako si Kiko.',
    greetBody: 'May hapot ka? I-click ako tanganing mag-chat kita.',
    lines: [
      'Marhay na aldaw! May hapot ka manongod sa scholarship?',
      'Psst! Aram ko kun ano an mga dokumento na kaipuhan mo.',
      'Puwede kang makipag-chat sako sa Bikol!',
    ],
  },
};

const DIALECTS: ParrotLang[] = ['ceb', 'ilo', 'hil', 'war', 'pam', 'bik'];

export const isParrotLang = (v: unknown): v is ParrotLang =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(PARROT_VOICES, v);

export const parrotLine = (index: number, siteLang: 'en' | 'tl', chatLang: ParrotLang | null) => {
  if (chatLang) {
    const v = PARROT_VOICES[chatLang];
    return { lang: chatLang, text: v.lines[index % v.lines.length] };
  }
  if (index % 2 === 0) {
    const v = PARROT_VOICES[siteLang];
    return { lang: siteLang, text: v.lines[(index / 2) % v.lines.length] };
  }
  const turn = (index - 1) / 2;
  const lang = DIALECTS[turn % DIALECTS.length];
  const v = PARROT_VOICES[lang];
  return { lang, text: v.lines[Math.floor(turn / DIALECTS.length) % v.lines.length] };
};
