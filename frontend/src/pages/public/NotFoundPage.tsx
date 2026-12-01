import React from 'react';
import { ShieldAlert, Home, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';

import { InteractiveBackground } from '../../components/public/InteractiveBackground';
import { ScrollMotion } from '../../components/public/ScrollMotion';
import { AIChatWidget } from '../../components/layout/AIChatWidget';
export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[var(--surface-2)] flex items-center justify-center p-4 gs-particle-page">
      <InteractiveBackground />
      <ScrollMotion />
      <AIChatWidget />
      <div className="gs-particle-content max-w-md w-full text-center space-y-6 bg-[var(--surface)] p-8 rounded-[var(--gs-radius)] border border-[var(--line)] shadow-medium animate-in fade-in duration-300">
        <div className="h-16 w-16 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center mx-auto border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] shadow-xs">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <span className="font-mono text-xs font-bold text-[var(--danger)] uppercase tracking-widest">Error 404</span>
          <h1 className="m-0 text-[clamp(1.45rem,2.2vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--heading)]">Page Not Found</h1>
          <p className="mt-1.5 mb-0 text-[0.95rem] leading-relaxed text-[var(--ink-soft)] max-w-[70ch]">
            The requested financial aid portal page or document resource does not exist or has been relocated.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
          <Link to="/dashboard" className="w-full sm:w-auto">
            <Button variant="primary" size="md" leftIcon={<Home className="h-4 w-4" />} className="w-full font-bold shadow-[var(--shadow-sm)] shadow-blue-600/20">
              Go to Dashboard
            </Button>
          </Link>
          <Link to="/public" className="w-full sm:w-auto">
            <Button variant="outline" size="md" leftIcon={<Search className="h-4 w-4" />} className="w-full font-semibold">
              Public Services
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
