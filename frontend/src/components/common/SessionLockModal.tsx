import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Lock, ShieldAlert, LogOut, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

export const SessionLockModal: React.FC = () => {
  const { user, logout, isSessionLocked, unlockSession } = useAuth();
  const location = useLocation();

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isSessionLocked) return null;

  const publicAuthPaths = ['/login', '/register', '/forgot-password', '/verify-email'];
  if (publicAuthPaths.some((p) => location.pathname.startsWith(p))) {
    return null;
  }

  const cachedUser = user || (() => {
    try {
      return JSON.parse(localStorage.getItem('user_profile') || '{}');
    } catch {
      return {};
    }
  })();
  const displayName = cachedUser?.name || 'Authorized User';

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('Please enter your account password to unlock your session.');
      return;
    }
    setIsSubmitting(true);
    setError('');

    try {
      await unlockSession(password);
      setPassword('');
      setError('');
      toast.success('Session unlocked successfully! Welcome back.');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Incorrect password. Please verify and try again.';
      setError(msg);
      if (err?.response?.status === 423 || err?.response?.data?.isLocked) {
        toast.error('Account Temporarily Locked', {
          description: '3 failed attempts reached. Logging out for security...',
        });
        setTimeout(() => {
          logout();
        }, 1500);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300 select-none">
      <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--line)] rounded-[var(--gs-radius)] shadow-[var(--shadow-lg)] p-6 sm:p-8 text-center space-y-6 animate-in zoom-in-95 duration-300">
        <div className="mx-auto h-16 w-16 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] border border-[color-mix(in_srgb,var(--brand)_28%,var(--line))] flex items-center justify-center shadow-inner">
          <Lock className="h-8 w-8 animate-pulse" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-[var(--ink)] font-heading tracking-tight">
            Session Inactivity Lock
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ink-soft)] leading-relaxed">
            Hi <span className="font-bold text-[var(--ink)]">{displayName}</span>, your session was locked after 5 minutes of inactivity for security.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4 text-left">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[var(--ink)] uppercase tracking-wider flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[var(--brand)]" />
              Enter Account Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              autoFocus
              className="w-full px-4 py-3 text-sm rounded-[var(--gs-radius)] border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-[var(--danger)] flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full font-bold bg-[var(--brand)] hover:bg-[var(--brand-dark)] text-white shadow-[var(--shadow-sm)] shadow-blue-600/20 py-3 rounded-[var(--gs-radius)] text-sm"
          >
            Unlock Session
          </Button>
        </form>

        <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between">
          <span className="text-xs text-[var(--ink-soft)] font-medium">Not {displayName}?</span>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-bold text-[var(--danger)] hover:underline inline-flex items-center gap-1"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
