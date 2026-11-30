export interface TranslationDictionary {
  exact: Record<string, string>;
  patterns: [string, string][];
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const SKIP_SELECTOR = '[translate="no"], .notranslate, script, style, noscript, textarea, code, pre, [contenteditable="true"]';

let exact: Map<string, string> = new Map();
let patterns: { re: RegExp; to: string }[] = [];
let observer: MutationObserver | null = null;

const sourceText = new WeakMap<Text, string>();
const appliedText = new WeakMap<Text, string>();
const sourceAttr = new WeakMap<Element, Map<string, string>>();
const appliedAttr = new WeakMap<Element, Map<string, string>>();

const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function compile(dict: TranslationDictionary) {
  exact = new Map(Object.entries(dict.exact));
  patterns = dict.patterns.map(([from, to]) => ({
    re: new RegExp('^' + escapeRe(from).replace(/\\\{(\d+)\\\}/g, '(.+?)') + '$'),
    to,
  }));
}

function translateString(value: string): string | null {
  const key = normalize(value);
  if (!key) return null;
  let out = exact.get(key);
  if (out === undefined) {
    for (const p of patterns) {
      const m = key.match(p.re);
      if (m) {
        out = p.to.replace(/\{(\d+)\}/g, (_, i) => m[Number(i) + 1] ?? '');
        break;
      }
    }
  }
  if (out === undefined || out === key) return null;
  const lead = value.match(/^\s*/)?.[0] ?? '';
  const trail = value.match(/\s*$/)?.[0] ?? '';
  return lead + out + trail;
}

const skipped = (el: Element | null) => !el || el.closest(SKIP_SELECTOR) !== null;

function translateTextNode(node: Text) {
  const current = node.data;
  if (appliedText.get(node) === current) return;
  if (skipped(node.parentElement)) return;
  const next = translateString(current);
  if (next === null) {
    sourceText.delete(node);
    appliedText.delete(node);
    return;
  }
  sourceText.set(node, current);
  appliedText.set(node, next);
  node.data = next;
}

function translateAttribute(el: Element, name: string) {
  const current = el.getAttribute(name);
  if (current === null) return;
  const applied = appliedAttr.get(el);
  if (applied?.get(name) === current) return;
  if (skipped(el)) return;
  const next = translateString(current);
  if (next === null) return;
  if (!sourceAttr.has(el)) sourceAttr.set(el, new Map());
  if (!appliedAttr.has(el)) appliedAttr.set(el, new Map());
  sourceAttr.get(el)!.set(name, current);
  appliedAttr.get(el)!.set(name, next);
  el.setAttribute(name, next);
}

function translateTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  for (const a of ATTRS) if (el.hasAttribute(a)) translateAttribute(el, a);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = walker.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) translateTextNode(n as Text);
    else for (const a of ATTRS) if ((n as Element).hasAttribute(a)) translateAttribute(n as Element, a);
    n = walker.nextNode();
  }
}

function restoreTree(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = walker.currentNode;
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = n as Text;
      if (appliedText.get(t) === t.data) t.data = sourceText.get(t) ?? t.data;
      appliedText.delete(t);
      sourceText.delete(t);
    } else {
      const el = n as Element;
      const applied = appliedAttr.get(el);
      const source = sourceAttr.get(el);
      if (applied && source) {
        for (const [name, value] of applied) if (el.getAttribute(name) === value) el.setAttribute(name, source.get(name) ?? value);
      }
      appliedAttr.delete(el);
      sourceAttr.delete(el);
    }
    n = walker.nextNode();
  }
}

export function startTranslating(dict: TranslationDictionary) {
  stopTranslating(false);
  compile(dict);
  translateTree(document.body);
  observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') translateTextNode(m.target as Text);
      else if (m.type === 'attributes' && m.attributeName) translateAttribute(m.target as Element, m.attributeName);
      else m.addedNodes.forEach(translateTree);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

export function stopTranslating(restore = true) {
  observer?.disconnect();
  observer = null;
  if (restore) restoreTree(document.body);
}
