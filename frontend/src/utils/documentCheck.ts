export const DOC_CHECK_VERSION = 1;

export type DocKind = 'enrollment' | 'grades' | 'enrollment_grades' | 'residency' | 'indigency' | 'general';
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'info';
export type ReadMethod = 'pdf-text' | 'ocr' | 'ai' | 'none';
export type DocOutcome = 'clear' | 'review' | 'unreadable' | 'unsupported' | 'error' | 'wrong_document';

export interface DocCheckItem {
  key: string;
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface DocCheckResult {
  version: number;
  docId: string;
  fingerprint: string;
  checkedAt: string;
  method: ReadMethod;
  confidence: number | null;
  outcome: DocOutcome;
  items: DocCheckItem[];
  detectedType?: string;
  checkedBy?: string | number;
  studentOverride?: boolean;
  found: {
    gwa: number | null;
    schoolYears: string[];
    semester: string | null;
  };
}

export interface ApplicantFacts {
  name: string;
  school?: string;
  gwa?: number | null;
  barangay?: string;
}

export interface ReadOutput {
  text: string;
  method: ReadMethod;
  confidence: number | null;
}

const KIND_LABELS: Record<DocKind, string> = {
  enrollment: 'certificate of registration or enrolment',
  grades: 'grade report or transcript',
  enrollment_grades: 'registration form with grades',
  residency: 'proof of QC residency',
  indigency: 'certificate of indigency',
  general: 'supporting document',
};

const TYPE_KEYWORDS: Record<DocKind, RegExp | null> = {
  enrollment: /REGISTRATION|ENROLL?MENT|ENROLLED|ASSESSMENT|\bCOR\b|\bCOE\b/,
  grades: /GRADES?\b|\bGWA\b|AVERAGE|TRANSCRIPT|REPORT CARD|FORM 13[78]|\bUNITS\b|\bRATING\b/,
  enrollment_grades: /REGISTRATION|ENROLL?MENT|GRADES?\b|TRANSCRIPT|\bUNITS\b/,
  residency: /QUEZON CITY|QCITIZEN|BARANGAY|RESIDEN/,
  indigency: /INDIGEN|LOW[- ]INCOME|SOCIAL (WELFARE|SERVICES)/,
  general: null,
};

const NAME_SKIP = new Set(['JR', 'SR', 'II', 'III', 'IV', 'MR', 'MS', 'MRS']);
const SCHOOL_STOP = new Set(['OF', 'THE', 'AND', 'DE', 'LA', 'NG', 'SA', 'INC', 'FOR', 'IN']);
const SCHOOL_GENERIC = new Set([
  'UNIVERSITY', 'COLLEGE', 'COLLEGES', 'SCHOOL', 'HIGH', 'SENIOR', 'JUNIOR', 'NATIONAL', 'CITY', 'INSTITUTE',
  'ACADEMY', 'CAMPUS', 'PUBLIC', 'PRIVATE', 'STATE', 'INTEGRATED', 'MEMORIAL', 'SCIENCE', 'TECHNOLOGY',
  'QUEZON', 'PHILIPPINES', 'MAIN', 'BRANCH',
]);

export function docKindFor(docId: string): DocKind {
  const id = docId.toLowerCase();
  if (id === 'tertiary_cor_grades') return 'enrollment_grades';
  if (id.includes('residency')) return 'residency';
  if (id.includes('indigency')) return 'indigency';
  if (/grades|report_card|transcript/.test(id)) return 'grades';
  if (/(^|_)cor($|_)|coe|enrollment_cert/.test(id)) return 'enrollment';
  return 'general';
}

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[“”"’‘`]/g, "'")
    .replace(/[^\S\n]+/g, ' ');
}

function words(text: string): string[] {
  return normalize(text).split(/[^A-Z0-9]+/).filter(Boolean);
}

function editDistanceAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function hasWord(wordSet: Set<string>, wordList: string[], token: string): boolean {
  if (wordSet.has(token)) return true;
  if (token.length < 5) return false;
  return wordList.some((w) => w.length >= 4 && editDistanceAtMostOne(w, token));
}

export function currentSchoolYear(now: Date = new Date()): string {
  const year = now.getFullYear();
  const start = now.getMonth() >= 5 ? year : year - 1;
  return `${start}-${start + 1}`;
}

export function findSchoolYears(text: string): string[] {
  const found = new Set<string>();
  const re = /\b(20\d{2})\s*[-–—/]\s*(20\d{2}|\d{2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const start = Number(m[1]);
    const endRaw = m[2];
    const end = endRaw.length === 2 ? Math.floor(start / 100) * 100 + Number(endRaw) : Number(endRaw);
    if (end === start + 1) found.add(`${start}-${end}`);
  }
  return [...found];
}

export function findSemester(text: string): string | null {
  const t = normalize(text);
  if (/\b(1ST|FIRST)\s+(SEM(ESTER)?|TERM|TRIMESTER)\b/.test(t)) return '1st semester';
  if (/\b(2ND|SECOND)\s+(SEM(ESTER)?|TERM|TRIMESTER)\b/.test(t)) return '2nd semester';
  if (/\b(3RD|THIRD)\s+(TERM|TRIMESTER)\b/.test(t)) return '3rd term';
  if (/\bSUMMER\b|\bMID-?YEAR\b/.test(t)) return 'Summer / midyear';
  return null;
}

export function findGwa(text: string): number | null {
  const t = normalize(text);
  const label = /GENERAL\s+WEIGHTED\s+AVERAGE|GEN(?:ERAL|\.)?\s+AVE(?:RAGE|\.)?|WEIGHTED\s+AVERAGE|FINAL\s+AVERAGE|\bG\.?\s?W\.?\s?A\b\.?|\bGPA\b/g;
  let m: RegExpExecArray | null;
  while ((m = label.exec(t)) !== null) {
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 40);
    const num = /(?:^|[^\d.])(\d{1,3}(?:\.\d{1,4})?)(?![\d.])/.exec(after);
    if (!num) continue;
    let value = Number(num[1]);
    if (/^[1-5]$/.test(num[1])) {
      const split = /^[ ,]{1,2}(\d{2})(?!\d)/.exec(after.slice(num.index + num[0].length));
      if (split) value = Number(`${num[1]}.${split[1]}`);
    }
    if ((value >= 1 && value <= 5) || (value >= 60 && value <= 100)) return value;
  }
  return null;
}

export function findFailingMarks(text: string): string[] {
  const hits: string[] = [];
  for (const raw of normalize(text).split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/LEGEND|GRADING SYSTEM|EQUIVALENT|DESCRIPTION|PASSING/.test(line)) continue;
    if (/\b5\.00?\s*[-=:]?\s*(FAIL|FAILED|FAILURE)\b/.test(line)) continue;
    if (/\bINC\b\s*[-=:]?\s*INCOMPLETE|\bDRP?\b\s*[-=:]?\s*DROPPED/.test(line)) continue;
    const ranged = line.replace(/\d\.\d{1,2}\s*[-–]\s*5\.00?|5\.00?\s*[-–]\s*\d\.\d{1,2}/g, ' ');
    if (/(^|\s)5\.00?(?=\s|$)|\bINC\b|\bDRP\b|\bDROPPED\b|\bFAILED\b|\bUD\b/.test(ranged)) {
      hits.push(line.length > 70 ? `${line.slice(0, 67)}…` : line);
      if (hits.length >= 3) break;
    }
  }
  return hits;
}

function nameCheck(applicantName: string, wordSet: Set<string>, wordList: string[]): DocCheckItem {
  const tokens = words(applicantName).filter((w) => w.length >= 2 && !NAME_SKIP.has(w));
  if (!tokens.length) {
    return { key: 'name', label: 'Applicant name', status: 'info', detail: 'No applicant name on the application to compare.' };
  }
  const matched = tokens.filter((tk) => hasWord(wordSet, wordList, tk));
  if (matched.length === tokens.length) {
    return { key: 'name', label: 'Applicant name', status: 'pass', detail: `Found “${tokens.join(' ')}” on the document.` };
  }
  if (matched.length > 0) {
    const missing = tokens.filter((tk) => !matched.includes(tk));
    return { key: 'name', label: 'Applicant name', status: 'warn', detail: `Only part of the name was found. Missing: ${missing.join(', ')}.` };
  }
  return { key: 'name', label: 'Applicant name', status: 'fail', detail: `“${tokens.join(' ')}” does not appear on the document.` };
}

function schoolCheck(school: string, wordSet: Set<string>, wordList: string[]): DocCheckItem | null {
  if (!school || /\bOTHER\b/i.test(school)) return null;
  const tokens = words(school.replace(/\([^)]*\)/g, ' ')).filter((w) => w.length >= 3 && !SCHOOL_STOP.has(w));
  const distinctive = tokens.filter((w) => !SCHOOL_GENERIC.has(w));
  const acronyms = new Set<string>();
  const paren = school.match(/\(([^)]+)\)/g) || [];
  paren.forEach((p) => words(p).forEach((w) => w.length >= 3 && acronyms.add(w)));
  const initials = words(school.replace(/\([^)]*\)/g, ''))
    .filter((w) => !SCHOOL_STOP.has(w))
    .map((w) => w[0])
    .join('');
  if (initials.length >= 3) acronyms.add(initials);

  const acronymHit = [...acronyms].find((a) => wordSet.has(a));
  const pool = distinctive.length ? distinctive : tokens;
  const hits = pool.filter((tk) => hasWord(wordSet, wordList, tk));
  const ratio = pool.length ? hits.length / pool.length : 0;

  if (acronymHit || ratio >= 0.6) {
    return { key: 'school', label: 'School', status: 'pass', detail: `Matches the declared school${acronymHit ? ` (${acronymHit})` : ''}.` };
  }
  return { key: 'school', label: 'School', status: 'warn', detail: `Could not find “${school}” on the document.` };
}

function formatGrade(value: number): string {
  return value <= 5 ? value.toFixed(2) : String(value);
}

function gwaCheck(foundRaw: number | null, declaredRaw: number | null | undefined): DocCheckItem {
  const found = foundRaw === null ? null : formatGrade(foundRaw);
  const declared = declaredRaw === null || declaredRaw === undefined || !Number.isFinite(declaredRaw) ? null : formatGrade(declaredRaw);
  if (foundRaw === null) {
    return { key: 'gwa', label: 'GWA', status: 'warn', detail: 'No GWA or general average printed. Compute it from the grades.' };
  }
  if (declaredRaw === null || declaredRaw === undefined || declared === null) {
    return { key: 'gwa', label: 'GWA', status: 'info', detail: `Document shows ${found}. No GWA declared on the application.` };
  }
  const docPercent = foundRaw > 5;
  const declaredPercent = declaredRaw > 5;
  if (docPercent !== declaredPercent) {
    return { key: 'gwa', label: 'GWA', status: 'warn', detail: `Document shows ${found}, application says ${declared}. Different grading scales, so compare them by hand.` };
  }
  const tolerance = docPercent ? 0.5 : 0.05;
  if (Math.abs(foundRaw - declaredRaw) <= tolerance) {
    return { key: 'gwa', label: 'GWA', status: 'pass', detail: `Document shows ${found}, same as the application.` };
  }
  return { key: 'gwa', label: 'GWA', status: 'fail', detail: `Document shows ${found}, but the application says ${declared}.` };
}

export function analyseText(read: ReadOutput, docId: string, applicant: ApplicantFacts, now: Date = new Date()): Pick<DocCheckResult, 'outcome' | 'items' | 'found'> {
  const kind = docKindFor(docId);
  const text = read.text || '';
  const norm = normalize(text);
  const wordList = words(text);
  const wordSet = new Set(wordList);
  const letters = norm.replace(/[^A-Z]/g, '').length;
  const items: DocCheckItem[] = [];
  const found = { gwa: null as number | null, schoolYears: findSchoolYears(norm), semester: findSemester(norm) };

  const confidence = read.confidence ?? 100;
  if (letters < 30 || (read.method === 'ocr' && confidence < 45)) {
    items.push({
      key: 'readable',
      label: 'Readability',
      status: 'fail',
      detail: read.method === 'ocr'
        ? `Too blurry or not a text document (read confidence ${Math.round(confidence)}%). Check it by hand.`
        : 'This PDF has almost no readable text. Check it by hand.',
    });
    return { outcome: 'unreadable', items, found };
  }

  if (read.method === 'pdf-text') {
    items.push({ key: 'readable', label: 'Readability', status: 'pass', detail: 'Digital PDF, text read exactly.' });
  } else if (confidence >= 70) {
    items.push({ key: 'readable', label: 'Readability', status: 'pass', detail: `Scanned image read clearly (confidence ${Math.round(confidence)}%).` });
  } else {
    items.push({ key: 'readable', label: 'Readability', status: 'warn', detail: `Scan is hard to read (confidence ${Math.round(confidence)}%). Results below may be off.` });
  }

  const typeRe = TYPE_KEYWORDS[kind];
  if (typeRe) {
    items.push(typeRe.test(norm)
      ? { key: 'type', label: 'Document type', status: 'pass', detail: `Looks like a ${KIND_LABELS[kind]}.` }
      : { key: 'type', label: 'Document type', status: 'warn', detail: `Does not look like a ${KIND_LABELS[kind]}.` });
  }

  items.push(nameCheck(applicant.name, wordSet, wordList));

  if (kind === 'enrollment' || kind === 'enrollment_grades') {
    const current = currentSchoolYear(now);
    if (found.schoolYears.includes(current)) {
      items.push({ key: 'year', label: 'School year', status: 'pass', detail: `Current school year ${current}${found.semester ? `, ${found.semester}` : ''}.` });
    } else if (found.schoolYears.length) {
      items.push({ key: 'year', label: 'School year', status: 'fail', detail: `Shows ${found.schoolYears.join(', ')}, not the current ${current}.` });
    } else {
      items.push({ key: 'year', label: 'School year', status: 'warn', detail: `No school year found. Expected ${current}.` });
    }
  } else if (kind === 'grades' && (found.schoolYears.length || found.semester)) {
    items.push({
      key: 'year',
      label: 'Term covered',
      status: 'info',
      detail: [found.schoolYears.join(', '), found.semester].filter(Boolean).join(', '),
    });
  }

  if (kind === 'enrollment' || kind === 'grades' || kind === 'enrollment_grades') {
    const school = schoolCheck(applicant.school || '', wordSet, wordList);
    if (school) items.push(school);
  }

  if (kind === 'grades' || kind === 'enrollment_grades') {
    found.gwa = findGwa(norm);
    items.push(gwaCheck(found.gwa, applicant.gwa));
    const marks = findFailingMarks(text);
    items.push(marks.length
      ? { key: 'marks', label: 'Failing or incomplete marks', status: 'fail', detail: `Possible 5.0, INC or DRP: ${marks.join(' | ')}` }
      : { key: 'marks', label: 'Failing or incomplete marks', status: 'pass', detail: 'No 5.0, INC or DRP marks found.' });
  }

  if (kind === 'residency' || kind === 'indigency') {
    items.push(/QUEZON CITY|\bQC\b|QCITIZEN/.test(norm)
      ? { key: 'qc', label: 'Quezon City', status: 'pass', detail: 'Issued in or mentions Quezon City.' }
      : { key: 'qc', label: 'Quezon City', status: 'warn', detail: 'Quezon City is not mentioned.' });
    const barangay = (applicant.barangay || '').trim();
    if (barangay) {
      const tokens = words(barangay).filter((w) => w.length >= 3 && !['BARANGAY', 'BRGY'].includes(w));
      const ok = tokens.length > 0 && tokens.every((tk) => hasWord(wordSet, wordList, tk));
      items.push(ok
        ? { key: 'barangay', label: 'Barangay', status: 'pass', detail: `Mentions ${barangay}.` }
        : { key: 'barangay', label: 'Barangay', status: 'warn', detail: `Declared barangay “${barangay}” not found.` });
    }
  }

  const outcome: DocOutcome = items.some((i) => i.status === 'warn' || i.status === 'fail') ? 'review' : 'clear';
  return { outcome, items, found };
}

export function fingerprintOf(name: string, data: string): string {
  let h = 0x811c9dc5;
  const step = Math.max(1, Math.floor(data.length / 4096));
  for (let i = 0; i < data.length; i += step) {
    h ^= data.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${name.length}:${data.length}:${h.toString(16)}`;
}
