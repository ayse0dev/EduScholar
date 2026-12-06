// Generates machine-translated UI dictionaries (src/i18n/<code>.ts) for the
// regional Philippine languages, using the English strings the site shows and
// the reviewed Tagalog dictionary as a guide.
//
// Usage (from the frontend folder):
//   node scripts/translate-i18n.mjs            translate missing strings for all languages
//   node scripts/translate-i18n.mjs ceb ilo    only these languages
//
// Reads GEMINI_API_KEY from the environment or from ../backend/.env.
// Re-running only translates strings that are not in the file yet, so run it
// again after adding new English text to the site.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const I18N = path.join(SRC, 'i18n');

const LANGUAGES = {
  ceb: 'Cebuano (Sinugboanon / Bisaya)',
  ilo: 'Ilocano (Ilokano)',
  hil: 'Hiligaynon (Ilonggo)',
  war: 'Waray (Winaray)',
  pam: 'Kapampangan',
  bik: 'Central Bikol (Bikol Naga)',
};

const MODELS = ['gemini-flash-latest', 'gemini-3.5-flash', 'gemini-flash-lite-latest'];
const BATCH_SIZE = 80;
const CONCURRENCY = 4;

function loadKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const envPath = path.join(ROOT, '..', 'backend', '.env');
  if (fs.existsSync(envPath)) {
    const m = /^GEMINI_API_KEY=(.+)$/m.exec(fs.readFileSync(envPath, 'utf8'));
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('GEMINI_API_KEY not found in the environment or backend/.env');
}

function readDictionary(file) {
  if (!fs.existsSync(file)) return { exact: {}, patterns: [] };
  const text = fs.readFileSync(file, 'utf8');
  const start = text.indexOf('= {') + 2;
  const end = text.lastIndexOf('};') + 1;
  return JSON.parse(text.slice(start, end));
}

function writeDictionary(file, code, dict) {
  const sorted = {
    exact: Object.fromEntries(Object.entries(dict.exact).sort(([a], [b]) => a.localeCompare(b))),
    patterns: [...dict.patterns].sort(([a], [b]) => a.localeCompare(b)),
  };
  const body = JSON.stringify(sorted, null, 1);
  fs.writeFileSync(
    file,
    `// Machine-translated by scripts/translate-i18n.mjs (${LANGUAGES[code]}). Re-run the script to add new strings.\n` +
      `import type { TranslationDictionary } from './domTranslator';\n\nconst ${code}: TranslationDictionary = ${body};\n\nexport default ${code};\n`
  );
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'i18n') walk(full, out);
    } else if (/\.(tsx?|jsx?)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const STR = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;
const unescape = (s) => s.replace(/\\(['"\\])/g, '$1');
const pick = (m, i) => unescape(m[i] ?? m[i + 1] ?? '');

function collectSources(tl) {
  const exact = new Map();
  const patterns = new Map();
  for (const [en, tag] of Object.entries(tl.exact)) exact.set(en, tag);
  for (const [en, tag] of tl.patterns) patterns.set(en, tag);

  const add = (en, tag = '') => {
    const key = en.replace(/\s+/g, ' ').trim();
    if (!key || !/[A-Za-z]{2}/.test(key) || key.includes('${')) return;
    if (!/[A-Z]/.test(key) && (/[-:/]/.test(key) || !key.includes(' '))) return;
    if (!exact.has(key)) exact.set(key, tag);
  };

  const ternary = new RegExp(String.raw`(?:isTagalog|isTl|tagalog|lang === 'tl'|language === 'tl')\s*\?\s*${STR}\s*:\s*${STR}`, 'g');
  const helper = new RegExp(String.raw`\bL\(\s*${STR}\s*,\s*${STR}\s*\)`, 'g');
  for (const file of walk(SRC)) {
    const code = fs.readFileSync(file, 'utf8');
    for (const m of code.matchAll(ternary)) add(pick(m, 3), pick(m, 1));
    for (const m of code.matchAll(helper)) add(pick(m, 1), pick(m, 3));
  }

  const ctx = fs.readFileSync(path.join(SRC, 'context', 'LanguageContext.tsx'), 'utf8');
  const enBlock = ctx.slice(ctx.indexOf('en: {'), ctx.indexOf('tl: {'));
  const tlBlock = ctx.slice(ctx.indexOf('tl: {'));
  const entries = (block) => {
    const map = new Map();
    for (const m of block.matchAll(new RegExp(String.raw`'([\w.]+)':\s*${STR}`, 'g'))) map.set(m[1], pick(m, 2));
    return map;
  };
  const tlCtx = entries(tlBlock);
  for (const [key, en] of entries(enBlock)) add(en, tlCtx.get(key) || '');

  const nav = fs.readFileSync(path.join(SRC, 'components', 'navigation', 'navItems.ts'), 'utf8');
  for (const m of nav.matchAll(new RegExp(String.raw`\b(?:label|short|group):\s*${STR}`, 'g'))) add(pick(m, 1));
  for (const m of nav.matchAll(new RegExp(String.raw`\n\s*(?:${STR}|(\w+)):\s*${STR},`, 'g'))) {
    const en = m[1] ?? m[2] ?? m[3];
    if (en) add(unescape(en), pick(m, 4));
  }

  return { exact, patterns };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const placeholders = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');

function prompt(code, items) {
  return `Translate user-interface text for EduScholar, the Quezon City (Philippines) government scholarship portal, into ${LANGUAGES[code]}.

Each item has the English text ("en") and the reviewed Tagalog translation ("tl", may be empty) as a guide to meaning and tone.

Rules:
- Return one translation per item, in the same order, as natural everyday ${LANGUAGES[code]} that a student from that region would read on a government website.
- Keep these unchanged: placeholders like {0} and {1}; names and acronyms (EduScholar, QCYDO, QCSP, QC, QCitizen ID, GCash, CHED, TESDA, DepEd, GWA, COR, SOA, TOR, SK, PWD, OTP, ID, PHP amounts, emails, URLs); numbers and dates.
- Words that Filipinos normally keep in English on government sites (e.g. scholarship, portal, dashboard, upload, status, email, password) may stay in English, the same way the Tagalog does.
- Keep leading and trailing punctuation, symbols, arrows and emoji exactly.
- Keep it about as short as the English; this is button and label text.
- If an item cannot be translated (a code, a name), return it unchanged.

Items:
${JSON.stringify(items.map(([en, tl]) => ({ en, tl })))}`;
}

async function callGemini(key, code, items) {
  let lastErr;
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 120000);
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt(code, items) }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
              responseSchema: { type: 'ARRAY', items: { type: 'STRING' } },
            },
          }),
          signal: controller.signal,
        }).finally(() => clearTimeout(timer));
        if (res.status === 429 || res.status >= 500) {
          lastErr = new Error(`${model} HTTP ${res.status}`);
          await sleep(res.status === 429 ? 30000 : 5000 * (attempt + 1));
          continue;
        }
        if (!res.ok) {
          lastErr = new Error(`${model} HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
          break;
        }
        const data = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
        const out = JSON.parse(text);
        if (!Array.isArray(out) || out.length !== items.length) throw new Error(`${model} returned ${out?.length} of ${items.length} items`);
        return out;
      } catch (err) {
        lastErr = err;
        await sleep(3000);
      }
    }
  }
  throw lastErr;
}

async function translateLanguage(key, code, sources) {
  const file = path.join(I18N, `${code}.ts`);
  const dict = readDictionary(file);
  const havePatterns = new Set(dict.patterns.map(([en]) => en));
  const todo = [
    ...[...sources.exact].filter(([en]) => !(en in dict.exact)).map(([en, tl]) => ({ kind: 'exact', en, tl })),
    ...[...sources.patterns].filter(([en]) => !havePatterns.has(en)).map(([en, tl]) => ({ kind: 'pattern', en, tl })),
  ];
  console.log(`[${code}] ${todo.length} strings to translate (${Object.keys(dict.exact).length} already done)`);
  if (!todo.length) return { code, added: 0, failed: 0 };

  const batches = [];
  for (let i = 0; i < todo.length; i += BATCH_SIZE) batches.push(todo.slice(i, i + BATCH_SIZE));
  let added = 0;
  let failed = 0;
  let next = 0;

  const worker = async () => {
    while (next < batches.length) {
      const index = next;
      next += 1;
      const batch = batches[index];
      try {
        const out = await callGemini(key, code, batch.map((b) => [b.en, b.tl]));
        batch.forEach((b, i) => {
          const value = String(out[i] ?? '').trim();
          if (!value || placeholders(value) !== placeholders(b.en)) {
            failed += 1;
            return;
          }
          if (b.kind === 'exact') dict.exact[b.en] = value;
          else dict.patterns.push([b.en, value]);
          added += 1;
        });
        writeDictionary(file, code, dict);
        console.log(`[${code}] batch ${index + 1}/${batches.length} done`);
      } catch (err) {
        failed += batch.length;
        console.warn(`[${code}] batch ${index + 1}/${batches.length} failed: ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  writeDictionary(file, code, dict);
  return { code, added, failed };
}

const key = loadKey();
const requested = process.argv.slice(2).filter((c) => c in LANGUAGES);
const codes = requested.length ? requested : Object.keys(LANGUAGES);
const sources = collectSources(readDictionary(path.join(I18N, 'tl.ts')));
console.log(`Found ${sources.exact.size} strings and ${sources.patterns.size} patterns to translate.`);

if (process.argv.includes('--dry')) {
  const tlKeys = new Set(Object.keys(readDictionary(path.join(I18N, 'tl.ts')).exact));
  const extra = [...sources.exact.keys()].filter((k) => !tlKeys.has(k));
  console.log(`${extra.length} strings found outside tl.ts, for example:`);
  extra.slice(0, 25).forEach((k) => console.log('  ' + JSON.stringify(k) + ' -> ' + JSON.stringify(sources.exact.get(k))));
  process.exit(0);
}
const limitArg = process.argv.find((a) => a.startsWith('--limit='));
if (limitArg) {
  const limit = Number(limitArg.split('=')[1]);
  sources.exact = new Map([...sources.exact].slice(0, limit));
  sources.patterns = new Map([...sources.patterns].slice(0, 3));
}

const results = [];
for (const code of codes) results.push(await translateLanguage(key, code, sources));
console.log('\nSummary:');
for (const r of results) console.log(`  ${r.code}: ${r.added} added, ${r.failed} left in English (re-run to retry)`);
