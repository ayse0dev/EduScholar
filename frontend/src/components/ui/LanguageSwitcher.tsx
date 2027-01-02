import React, { useEffect, useRef, useState } from 'react';
import { Check, Globe, Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { LANGUAGES, MACHINE_NOTE, languageInfo, type Language } from '../../i18n/languages';
import { cn } from '../../utils/cn';

interface LanguageSwitcherProps {
  className?: string;
  variant?: 'compact' | 'pill' | 'expanded' | 'segmented';
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ className, variant = 'compact' }) => {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const current = languageInfo(language);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    listRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (code: Language) => {
    setOpen(false);
    buttonRef.current?.focus();
    if (code !== language) setLanguage(code);
  };

  const onListKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const label = `Language: ${current.name}. Choose a language`;

  return (
    <div ref={rootRef} className="relative inline-flex" translate="no">
      {variant === 'segmented' ? (
        <div className={cn('language-switch inline-flex', className)} role="group" aria-label="Language">
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            title={label}
            aria-label={label}
            aria-haspopup="menu"
            aria-expanded={open}
            className="language-switch-more"
          >
            <Languages size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              if (language !== 'en') setLanguage('en');
            }}
            aria-pressed={language === 'en'}
            className={cn('language-switch-option', language === 'en' && 'is-active')}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              if (language !== 'tl') setLanguage('tl');
            }}
            aria-pressed={language === 'tl'}
            className={cn('language-switch-option', language === 'tl' && 'is-active')}
          >
            Filipino
          </button>
        </div>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={label}
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          className={cn(
            variant === 'compact' && cn('theme-toggle', language !== 'en' && 'is-tagalog'),
            variant !== 'compact' &&
              'inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-2)] cursor-pointer',
            className,
          )}
        >
          {variant === 'expanded' ? <Languages size={16} aria-hidden="true" /> : <Globe size={16} aria-hidden="true" />}
          {variant === 'pill' && <span className="uppercase">{current.code}</span>}
          {variant === 'expanded' && <span>{current.name}</span>}
        </button>
      )}

      {open && (
        <div
          ref={listRef}
          className="gs-pop notranslate"
          role="menu"
          aria-label="Choose a language"
          onKeyDown={onListKey}
          style={{ width: 'min(260px, calc(100vw - 1.5rem))' }}
        >
          <div className="gs-pop-head">
            <strong>Language / Wika</strong>
          </div>
          {LANGUAGES.map((lang) => {
            const selected = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                lang={lang.htmlLang}
                className="gs-pop-link"
                onClick={() => choose(lang.code)}
              >
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className={selected ? 'font-bold text-[var(--brand-dark)]' : ''}>{lang.name}</span>
                  {lang.native !== lang.name && <span className="text-[0.72rem] text-[var(--ink-soft)]">{lang.native}</span>}
                </span>
                {lang.machine && (
                  <span className="rounded-full bg-[var(--surface-3)] px-1.5 py-0.5 text-[0.62rem] font-bold text-[var(--ink-soft)]" title={MACHINE_NOTE}>
                    AI
                  </span>
                )}
                {selected && <Check size={15} aria-hidden="true" />}
              </button>
            );
          })}
          <p className="px-2 pt-2 text-[0.68rem] leading-snug text-[var(--ink-soft)] border-t border-[var(--line-soft)] mt-1">
            “AI” languages are machine-translated. For official requirements, amounts and deadlines, check English or Filipino.
          </p>
        </div>
      )}
    </div>
  );
};
