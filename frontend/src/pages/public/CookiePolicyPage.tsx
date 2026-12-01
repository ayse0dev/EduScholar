import React from 'react';
import { ShieldCheck, Info, Settings } from 'lucide-react';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { useLanguage } from '../../context/LanguageContext';

import { PublicHeader } from '../../components/public/PublicHeader';
import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const CookiePolicyPage: React.FC = () => {
  const { isTagalog } = useLanguage();

  return (
    <div className={`min-h-screen font-sans transition-colors duration-200 bg-[var(--surface-2)] text-[var(--ink)] gs-particle-page`}>
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <PublicHeader />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight">
            {isTagalog ? 'Patakaran sa Cookie at Local Storage' : 'Cookie & Browser Storage Policy'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-soft)] font-medium">
            Quezon City Local Government Unit | Updated: September 11, 2026
          </p>
        </div>

        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-bold font-heading text-[var(--warn)] flex items-center gap-2">
              <Info className="h-5 w-5" />
              1. What Are Cookies & Local Storage?
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              Cookies and local browser storage are small text files placed on your device when visiting EduScholar. They allow the platform to remember your active session, language preference (English/Tagalog), and theme mode (Dark/Light) without requiring re-authentication on every page.
            </p>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--warn)] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              2. Categories of Storage We Use
            </h2>
            <div className="space-y-4">
              <div className={`p-4 rounded-[var(--gs-radius)] border bg-[var(--surface-2)] border-[var(--line)]`}>
                <h3 className="font-bold text-sm text-[var(--ink)] ">Strictly Necessary Cookies (Essential)</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Required for user authentication, JSON Web Tokens (JWT), 2FA session tokens, and security CSRF protection. Cannot be disabled.
                </p>
              </div>
              <div className={`p-4 rounded-[var(--gs-radius)] border bg-[var(--surface-2)] border-[var(--line)]`}>
                <h3 className="font-bold text-sm text-[var(--ink)] ">Preference Cookies (Functional)</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  Remembers your chosen language (`qc_lang`), visual theme preference (`qc_theme`), and notification drawer state.
                </p>
              </div>
              <div className={`p-4 rounded-[var(--gs-radius)] border bg-[var(--surface-2)] border-[var(--line)]`}>
                <h3 className="font-bold text-sm text-[var(--ink)] ">No Advertising / No Third-Party Tracking</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-1">
                  EduScholar does <strong>NOT</strong> place third-party advertising cookies, behavioral tracking scripts, or sell user data to ad networks.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold font-heading text-[var(--warn)] flex items-center gap-2">
              <Settings className="h-5 w-5" />
              3. How to Control Your Cookie Settings
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-soft)] ">
              You can clear or block cookies at any time through your web browser settings (Chrome, Edge, Firefox, Safari). Note that clearing essential authentication cookies will sign you out of your EduScholar dashboard.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default CookiePolicyPage;
