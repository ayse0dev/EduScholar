import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  KeyRound,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import * as authApi from '../../api/auth';
import { AuthBrandPanel } from '../../components/shared/AuthBrandPanel';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { PasswordStrengthIndicator } from '../../components/common/PasswordStrengthIndicator';
import { validateStandardPassword } from '../../utils/passwordValidation';
import type { UserRole } from '../../types';

interface LoginPageProps {
  defaultView?: 'credentials' | 'forgot-password' | 'must-reset-password' | 'set-new-password';
}

export function LoginPage({ defaultView }: LoginPageProps = {}) {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const registeredParam = searchParams.get('registered') === 'true';
  const emailParam = searchParams.get('email') || '';
  const tokenParam = searchParams.get('token') || '';
  const viewParam = searchParams.get('view');

  const [stage, setStage] = useState<
    'credentials' | 'otp' | 'must-reset-password' | 'forgot-password' | 'forgot-success' | 'set-new-password' | 'reset-success'
  >(() => {
    if (tokenParam || viewParam === 'reset-password' || viewParam === 'set-new-password') {
      return 'set-new-password';
    }
    if (defaultView) return defaultView;
    if (viewParam === 'forgot-password') return 'forgot-password';
    return 'credentials';
  });
  
  const [email, setEmail] = useState(emailParam || '');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [policyReason, setPolicyReason] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetError, setResetError] = useState('');

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [countdown, setCountdown] = useState<number>(60);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);

  const [lockoutRemaining, setLockoutRemaining] = useState<number>(() => {
    const cleanEmail = (emailParam || '').toLowerCase().trim();
    if (!cleanEmail) return 0;
    const stored = localStorage.getItem(`eduscholar_lockout_${cleanEmail}`);
    if (stored) {
      const remaining = Math.ceil((Number(stored) - Date.now()) / 1000);
      return remaining > 0 ? remaining : 0;
    }
    return 0;
  });

  const { loginRequest, verifyOtp, resendOtp, updateLegacyPassword, resetPassword, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const timer = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          const cleanEmail = email.toLowerCase().trim();
          if (cleanEmail) localStorage.removeItem(`eduscholar_lockout_${cleanEmail}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutRemaining, email]);

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
      handleEmailChange(emailParam);
    }
  }, [emailParam]);

  useEffect(() => {
    const tokenInUrl = searchParams.get('token');
    const viewInUrl = searchParams.get('view');
    if (tokenInUrl || viewInUrl === 'reset-password' || viewInUrl === 'set-new-password') {
      setStage('set-new-password');
    } else if (viewInUrl === 'forgot-password' || defaultView === 'forgot-password') {
      setStage('forgot-password');
    }
  }, [searchParams, defaultView]);

  useEffect(() => {
    let timer: any;
    if (stage === 'otp' && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [stage, countdown]);

  const handleEmailChange = (newEmail: string) => {
    setEmail(newEmail);
    const emailLower = newEmail.toLowerCase().trim();

    if (emailLower) {
      const stored = localStorage.getItem(`eduscholar_lockout_${emailLower}`);
      if (stored) {
        const rem = Math.ceil((Number(stored) - Date.now()) / 1000);
        if (rem > 0) {
          setLockoutRemaining(rem);
        } else {
          localStorage.removeItem(`eduscholar_lockout_${emailLower}`);
          setLockoutRemaining(0);
        }
      } else {
        setLockoutRemaining(0);
      }
    } else {
      setLockoutRemaining(0);
    }

    if (emailLower.includes('sysadmin') || emailLower === 'support.edu2026@gmail.com' || emailLower.includes('admin') || emailLower.startsWith('admin@')) {
      setSelectedRole('admin');
    } else if (emailLower === 'sv.edu2026@gmail.com' || emailLower.includes('supervisor') || emailLower.startsWith('supervisor@') || emailLower.startsWith('sv.')) {
      setSelectedRole('supervisor');
    } else if (emailLower === 'sr.edu2026@gmail.com' || emailLower.includes('school') || emailLower.startsWith('school@') || emailLower.startsWith('sr.')) {
      setSelectedRole('school_coordinator');
    } else if (emailLower === 'treasury.edu2026@gmail.com' || emailLower.includes('treasury') || emailLower.startsWith('treasury@')) {
      setSelectedRole('treasury');
    } else {
      setSelectedRole('student');
    }
  };

  const getRoleFromEmail = (targetEmail: string): UserRole => {
    const emailLower = targetEmail.toLowerCase().trim();
    if (emailLower.includes('sysadmin') || emailLower === 'support.edu2026@gmail.com' || emailLower.includes('admin') || emailLower.startsWith('admin@')) return 'admin';
    if (emailLower === 'sv.edu2026@gmail.com' || emailLower.includes('supervisor') || emailLower.startsWith('supervisor@') || emailLower.startsWith('sv.')) return 'supervisor';
    if (emailLower === 'sr.edu2026@gmail.com' || emailLower.includes('school') || emailLower.startsWith('school@') || emailLower.startsWith('sr.')) return 'school_coordinator';
    if (emailLower === 'treasury.edu2026@gmail.com' || emailLower.includes('treasury') || emailLower.startsWith('treasury@')) return 'treasury';
    return selectedRole || 'student';
  };

  const navigateAfterLogin = (roleToUse: UserRole) => {
    if (redirectParam && redirectParam !== '/login' && redirectParam !== '/') {
      navigate(redirectParam, { replace: true });
    } else if (roleToUse === 'student') {
      navigate('/education-scholarship', { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutRemaining > 0) {
      setError(`Account is temporarily locked. Please wait ${lockoutRemaining}s before trying again.`);
      return;
    }
    if (!email || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    setError('');
    setIsLoading(true);

    try {
      const result = await loginRequest(email, password);

      const cleanEmail = email.toLowerCase().trim();
      localStorage.removeItem(`eduscholar_lockout_${cleanEmail}`);
      setLockoutRemaining(0);

      if (result.requirePasswordReset || result.mustResetPassword) {
        setStage('must-reset-password');
        setPolicyReason(result.reason || 'Password must be at least 12 characters and include uppercase, lowercase, numeric, and symbol characters.');
        setResetError('');
        setNewPassword('');
        setConfirmPassword('');
        toast.info(result.message || 'Security Policy Update: Please create a new password meeting the updated security standard.', {
          duration: 7000,
        });
        return;
      }

      if (result.requireOtp === false && result.token && result.user) {
        navigateAfterLogin((result.user.role as UserRole) || getRoleFromEmail(email));
        return;
      }

      setStage('otp');
      setOtpDigits(['', '', '', '', '', '']);
      setCountdown(60);
      setCanResend(false);
      toast.success(`Security Verification Code dispatched to ${email}!`, {
        description: `Please check your email inbox (and spam folder) for the 6-digit verification code.`,
        duration: 7000,
      });
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    } catch (err: any) {
      if (err?.response?.status === 423 || err?.message?.includes('locked') || err?.response?.data?.isLocked) {
        const remSecs = err?.response?.data?.remainingSeconds || 120;
        const lockedUntil = Date.now() + remSecs * 1000;
        const clean = email.toLowerCase().trim();
        if (clean) localStorage.setItem(`eduscholar_lockout_${clean}`, String(lockedUntil));
        setLockoutRemaining(remSecs);
        setError(err?.response?.data?.message || 'Too many failed login attempts (3 attempts reached). Your account is temporarily locked for 2 minutes.');
        toast.error('Account Temporarily Locked', {
          description: '3 failed attempts reached. Please wait 2 minutes before attempting again.',
          duration: 7000,
        });
        return;
      }

      const isUnverified = err.message?.includes('verify') || err.message?.includes('verification') || err.message?.includes('not yet authorized') || err.message?.includes('authorize') || err?.response?.data?.requireEmailVerification;
      if (isUnverified) {
        setError('Your account is not verified yet. Please click the verification button in the email we sent you before signing in.');
        toast.error('Email not verified yet.', {
          action: {
            label: 'Verify Email',
            onClick: () => navigate(`/verify-email?email=${encodeURIComponent(email)}`),
          },
        });
        return;
      }
      const roleToUse = getRoleFromEmail(email);
      const isDemoAccount = email.includes('student@') || email.includes('admin@') || email.includes('demo');
      if (isDemoAccount && (err.message?.includes('connect') || err.message?.includes('Network Error'))) {
        await login(email, password, roleToUse);
        toast.info('Signed in using demo offline mode.');
        navigateAfterLogin(roleToUse);
        return;
      }
      setError(err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLegacyPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (!newPassword) {
      setResetError('Please enter a new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match. Please ensure both fields are identical.');
      return;
    }

    const validation = validateStandardPassword(newPassword, { email });
    if (!validation.isValid) {
      setResetError('Password must satisfy all standard security requirements (min 12 characters, uppercase, lowercase, numeric digit, and symbol).');
      return;
    }

    setIsLoading(true);
    try {
      await updateLegacyPassword(email, password, newPassword);
      const roleToUse = getRoleFromEmail(email);
      navigateAfterLogin(roleToUse);
    } catch (err: any) {
      setResetError(err.message || 'Failed to update password. Please check security requirements.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTokenResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    const tokenToUse = tokenParam || searchParams.get('token') || '';
    const emailToUse = email || searchParams.get('email') || '';

    if (!tokenToUse) {
      setResetError('Password reset token is missing. Please request a fresh reset link.');
      return;
    }

    if (!newPassword) {
      setResetError('Please enter your new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match. Please re-enter.');
      return;
    }

    const validation = validateStandardPassword(newPassword, { email: emailToUse });
    if (!validation.isValid) {
      setResetError('Password must satisfy all standard security requirements (min 12 characters, uppercase, lowercase, number, symbol).');
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword(tokenToUse, newPassword, emailToUse);
      setStage('reset-success');
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset password. The link may be expired.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    if (value.length > 1) {
      const cleanDigits = value.replace(/\D/g, '').slice(0, 6).split('');
      if (cleanDigits.length > 0) {
        const nextOtp = [...otpDigits];
        cleanDigits.forEach((digit, i) => {
          if (i < 6) nextOtp[i] = digit;
        });
        setOtpDigits(nextOtp);
        const nextFocusIndex = Math.min(cleanDigits.length, 5);
        otpInputRefs.current[nextFocusIndex]?.focus();
        return;
      }
    }

    const digit = value.replace(/\D/g, '').slice(-1);
    const nextOtp = [...otpDigits];
    nextOtp[index] = digit;
    setOtpDigits(nextOtp);

    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const nextOtp = [...otpDigits];
    pasted.split('').forEach((char, i) => {
      if (i < 6) nextOtp[i] = char;
    });
    setOtpDigits(nextOtp);
    const nextFocusIndex = Math.min(pasted.length, 5);
    otpInputRefs.current[nextFocusIndex]?.focus();
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your registered email address.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      await authApi.forgotPassword(email.toLowerCase().trim());
      toast.success('Password reset link has been dispatched to your email.');
      setStage('forgot-success');
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Failed to send reset link. Please verify your email.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutRemaining > 0) {
      setError(`Account is temporarily locked. Please wait ${lockoutRemaining}s before trying again.`);
      return;
    }
    const fullOtp = otpDigits.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter all 6 digits of the verification code.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const roleToUse = getRoleFromEmail(email);
      await verifyOtp(email, fullOtp, roleToUse);

      const cleanEmail = email.toLowerCase().trim();
      localStorage.removeItem(`eduscholar_lockout_${cleanEmail}`);
      setLockoutRemaining(0);

      toast.success(`Verification successful! Welcome back.`);
      navigateAfterLogin(roleToUse);
    } catch (err: any) {
      if (err?.response?.status === 423 || err?.message?.includes('locked') || err?.response?.data?.isLocked) {
        const remSecs = err?.response?.data?.remainingSeconds || 120;
        const lockedUntil = Date.now() + remSecs * 1000;
        const clean = email.toLowerCase().trim();
        if (clean) localStorage.setItem(`eduscholar_lockout_${clean}`, String(lockedUntil));
        setLockoutRemaining(remSecs);
        setError(err?.response?.data?.message || 'Too many invalid verification code attempts (3 attempts reached). Account temporarily locked for 2 minutes.');
        toast.error('Account Temporarily Locked', {
          description: '3 failed attempts reached. Please wait 2 minutes.',
          duration: 7000,
        });
        return;
      }
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend || isResending || lockoutRemaining > 0) return;
    setIsResending(true);
    setError('');
    try {
      const res = await resendOtp(email, 'login');
      if (res.success) {
        setCountdown(60);
        setCanResend(false);
        setOtpDigits(['', '', '', '', '', '']);
        otpInputRefs.current[0]?.focus();
      }
    } catch (err: any) {
      if (err?.response?.status === 423 || err?.response?.data?.isLocked) {
        const remSecs = err?.response?.data?.remainingSeconds || 120;
        setLockoutRemaining(remSecs);
      }
      setError(err.message || 'Failed to resend verification code.');
    } finally {
      setIsResending(false);
    }
  };

  const maskEmail = (str: string) => {
    const [namePart, domainPart] = str.split('@');
    if (!domainPart) return str;
    if (namePart.length <= 2) return `${namePart[0]}*@${domainPart}`;
    return `${namePart[0]}${'*'.repeat(Math.max(namePart.length - 2, 2))}${namePart[namePart.length - 1]}@${domainPart}`;
  };

  return (
    <div className="auth-split">
      <AuthBrandPanel />
      
      <div className="auth-pane flex-col items-center justify-center-safe">
        
        <div className="w-full max-w-[400px] mb-3 flex items-center justify-between">
          <Link
            to="/"
            className="btn btn-ghost btn-sm group"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--ink-soft)] group-hover:text-[var(--brand)] transition-colors" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="auth-card w-full max-w-[400px] space-y-6">
          
          {registeredParam && stage === 'credentials' && (
            <div className="p-3.5 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] bg-[var(--ok-soft)] text-[var(--ok)] text-xs flex items-start gap-2.5 shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-[var(--ok)] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Account created successfully!</p>
                <p className="text-[var(--ok)] text-[11px] mt-0.5">
                  Please enter your password to receive and verify your one-time email code.
                </p>
              </div>
            </div>
          )}

          {stage === 'credentials' && (
            <>
              <div className="space-y-1">
                <h2 className="text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-[var(--heading)]">Welcome Back</h2>
                <p className="text-xs text-[var(--ink-soft)]">
                  Sign in to access your student portal or coordinator workspace
                </p>
              </div>

              {lockoutRemaining > 0 && (
                <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] text-rose-800 flex items-start gap-3 shadow-xs animate-pulse">
                  <ShieldAlert className="h-5 w-5 text-[var(--danger)] shrink-0 mt-0.5" />
                  <div className="space-y-1 text-left">
                    <p className="font-bold text-xs">Account Temporarily Locked</p>
                    <p className="text-[11px] text-[var(--danger)] leading-relaxed">
                      3 consecutive failed login attempts detected. For security, account login is locked. Please wait:
                    </p>
                    <p className="font-mono font-bold text-sm text-[var(--danger)]">
                      {Math.floor(lockoutRemaining / 60)}:{String(lockoutRemaining % 60).padStart(2, '0')}
                    </p>
                  </div>
                </div>
              )}

              {error && !lockoutRemaining && (
                <div className="p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)] space-y-1.5">
                  <p>{error}</p>
                  {(error.includes('verified') || error.includes('authorized') || error.includes('verification')) && (
                    <button
                      type="button"
                      onClick={() => navigate(`/verify-email?email=${encodeURIComponent(email)}`)}
                      className="text-xs font-bold underline text-rose-800 hover:text-[var(--ink)] cursor-pointer block pt-1"
                    >
                      Click here to Verify Email / Resend Link →
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleCredentialsSubmit} className="space-y-4" autoComplete="off" data-lpignore="true" data-form-type="other">
                
                <div className="space-y-1.5">
                  <label htmlFor="email" className="block text-sm font-semibold text-[var(--ink)]">
                    Email Address
                  </label>
                  <Input
                    id="email"
                    name="login_email"
                    type="email"
                    value={email}
                    disabled={lockoutRemaining > 0}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder="Enter your email address"
                    autoComplete="off"
                    data-lpignore="true"
                    leftIcon={<Mail className="h-4 w-4 text-[var(--ink-soft)]" />}
                    className="disabled:opacity-60 disabled:cursor-not-allowed"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="block text-sm font-semibold text-[var(--ink)]">
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={lockoutRemaining > 0}
                      onClick={() => {
                        setStage('forgot-password');
                        setError('');
                      }}
                      className="text-[11px] font-bold text-[var(--brand)] hover:text-blue-750 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      name="login_password"
                      type={show ? 'text' : 'password'}
                      value={password}
                      disabled={lockoutRemaining > 0}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-form-type="other"
                      leftIcon={<Lock className="h-4 w-4 text-[var(--ink-soft)]" />}
                      className="pr-11 disabled:opacity-60 disabled:cursor-not-allowed"
                      required
                    />
                    <button
                      type="button"
                      disabled={lockoutRemaining > 0}
                      onClick={() => setShow(!show)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--ink-soft)] transition-all cursor-pointer disabled:opacity-50"
                      title={show ? 'Hide Password' : 'Show Password'}
                    >
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {selectedRole !== 'student' && (
                  <div className="p-3 rounded-[var(--gs-radius-sm)] bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] flex items-start gap-2.5 text-[11px] text-[var(--ink)] font-semibold leading-relaxed">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--warn)] mt-0.5" />
                    <span>
                      Administrative Security Policy: Password auto-saving, browser credential storage, and "Remember Me" are strictly disabled for <strong>{selectedRole.toUpperCase().replace('_', ' ')}</strong> accounts.
                    </span>
                  </div>
                )}

                <div className="pt-2">
                  <Button
                    type="submit"
                    isLoading={isLoading}
                    disabled={lockoutRemaining > 0}
                    className="h-12 w-full cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>{lockoutRemaining > 0 ? `Locked (${Math.floor(lockoutRemaining / 60)}:${String(lockoutRemaining % 60).padStart(2, '0')})` : 'Sign In to Account'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </>
          )}

          {stage === 'forgot-password' && (
            <>
              <div className="space-y-1">
                <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] shadow-xs mb-2">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h2 className="text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-[var(--heading)]">Reset Password</h2>
                <p className="text-xs text-[var(--ink-soft)]">
                  Enter your account email and we will send a password reset link to your inbox.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)]">
                  {error}
                </div>
              )}

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="forgot_email" className="block text-sm font-semibold text-[var(--ink)]">
                    Registered Email Address
                  </label>
                  <Input
                    id="forgot_email"
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder="e.g. yourname@example.com"
                    leftIcon={<Mail className="h-4 w-4 text-[var(--ink-soft)]" />}
                    className=""
                    required
                    autoFocus
                  />
                </div>

                <div className="pt-2 space-y-3">
                  <Button
                    type="submit"
                    isLoading={isLoading}
                    className="h-12 w-full cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Send Password Reset Link</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setStage('credentials');
                      setError('');
                    }}
                    className="w-full text-center text-xs font-bold text-[var(--ink-soft)] hover:text-[var(--ink)] hover:underline cursor-pointer py-1 block"
                  >
                    ← Return to Sign In
                  </button>
                </div>
              </form>
            </>
          )}

          {stage === 'forgot-success' && (
            <div className="space-y-5 text-center py-2">
              <div className="h-14 w-14 rounded-full bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center mx-auto border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] shadow-xs">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-[var(--heading)]">Check Your Email</h2>
                <p className="text-xs text-[var(--ink-soft)] max-w-xs mx-auto leading-relaxed">
                  We've dispatched a password reset link to <strong className="text-[var(--ink)]">{email}</strong>. Please check your inbox (and spam folder) to set your new password.
                </p>
              </div>

              <div className="pt-3">
                <Button
                  type="button"
                  onClick={() => {
                    setStage('credentials');
                    setError('');
                  }}
                  className="h-12 w-full cursor-pointer"
                >
                  ← Return to Sign In
                </Button>
              </div>
            </div>
          )}

          {stage === 'otp' && (
            <>
              <div className="space-y-2 text-center">
                <div className="h-12 w-12 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center mx-auto border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] shadow-xs">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-[var(--heading)]">Enter Verification Code</h2>
                <p className="text-xs text-[var(--ink-soft)] max-w-xs mx-auto">
                  We sent a 6-digit OTP code to <strong className="text-[var(--ink)]">{maskEmail(email)}</strong>
                </p>
              </div>

              {lockoutRemaining > 0 && (
                <div className="p-4 rounded-[var(--gs-radius)] bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] text-rose-800 flex items-start gap-3 shadow-xs animate-pulse">
                  <ShieldAlert className="h-5 w-5 text-[var(--danger)] shrink-0 mt-0.5" />
                  <div className="space-y-1 text-left">
                    <p className="font-bold text-xs">Account Temporarily Locked</p>
                    <p className="text-[11px] text-[var(--danger)] leading-relaxed">
                      3 consecutive failed attempts detected. Verification is temporarily suspended. Please wait:
                    </p>
                    <p className="font-mono font-bold text-sm text-[var(--danger)]">
                      {Math.floor(lockoutRemaining / 60)}:{String(lockoutRemaining % 60).padStart(2, '0')}
                    </p>
                  </div>
                </div>
              )}

              {error && !lockoutRemaining && (
                <div className="p-3 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)] text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleOtpSubmit} className="space-y-6">
                
                <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={idx === 0 ? 6 : 1}
                      value={digit}
                      disabled={lockoutRemaining > 0}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={idx === 0 ? handleOtpPaste : undefined}
                      className="h-12 w-11 sm:w-12 text-center text-xl font-bold rounded-[var(--gs-radius-sm)] border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] focus:bg-[var(--surface)] focus:border-[var(--brand)] focus:ring-4 focus:ring-blue-500/15 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      autoComplete="one-time-code"
                      autoFocus={idx === 0}
                    />
                  ))}
                </div>

                <div className="flex flex-col items-center gap-2 text-xs">
                  <div className="text-[var(--ink-soft)]">
                    {countdown > 0 ? (
                      <span>Resend code in <strong className="text-[var(--ink-soft)]">{countdown}s</strong></span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={isResending || lockoutRemaining > 0}
                        className="inline-flex items-center gap-1.5 font-bold text-[var(--brand)] hover:text-blue-750 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`} />
                        <span>Resend verification code</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setStage('forgot-password');
                      setError('');
                    }}
                    className="text-[var(--brand)] hover:text-blue-750 text-xs font-bold hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStage('credentials');
                      setError('');
                    }}
                    className="text-[var(--ink-soft)] hover:text-[var(--ink-soft)] text-[11px] hover:underline cursor-pointer"
                  >
                    ← Use a different email address
                  </button>
                </div>

                <Button
                  type="submit"
                  isLoading={isLoading}
                  disabled={lockoutRemaining > 0}
                  className="h-12 w-full cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{lockoutRemaining > 0 ? `Locked (${Math.floor(lockoutRemaining / 60)}:${String(lockoutRemaining % 60).padStart(2, '0')})` : 'Verify & Sign In'}</span>
                </Button>
              </form>
            </>
          )}

          {stage === 'must-reset-password' && (
            <>
              <div className="space-y-1.5">
                <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] shadow-xs mb-1">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--warn-soft)] text-[var(--warn)] text-[0.72rem] font-bold uppercase tracking-wider">
                  <Sparkles className="h-3 w-3" />
                  <span>Security Standard Update</span>
                </div>
                <h2 className="text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-[var(--heading)]">Create New Password</h2>
                <p className="text-xs text-[var(--ink-soft)] leading-relaxed">
                  Your account was created before our enhanced password security policy was enforced. Please create a new password meeting the updated standard to secure your profile and proceed.
                </p>
                {policyReason && (
                  <div className="mt-1 p-2.5 rounded-[var(--gs-radius-sm)] bg-[var(--warn-soft)] border border-[color-mix(in_srgb,var(--warn)_30%,transparent)] text-[11px] font-medium text-[var(--ink)] flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-[var(--warn)] shrink-0 mt-0.5" />
                    <span>{policyReason}</span>
                  </div>
                )}
              </div>

              {resetError && (
                <div className="p-3.5 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)] space-y-1">
                  <p>{resetError}</p>
                </div>
              )}

              <form onSubmit={handleLegacyPasswordSubmit} className="space-y-4">
                
                <div className="space-y-1.5">
                  <label htmlFor="new_password" className="block text-sm font-semibold text-[var(--ink)]">
                    New Standard Password
                  </label>
                  <div className="relative">
                    <Input
                      id="new_password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new strong password"
                      leftIcon={<Lock className="h-4 w-4 text-[var(--ink-soft)]" />}
                      className="pr-11"
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--ink-soft)] transition-all cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <PasswordStrengthIndicator
                  password={newPassword}
                  userContext={{ name: email.split('@')[0], email }}
                  showChecklist={true}
                />

                <div className="space-y-1.5">
                  <label htmlFor="confirm_password" className="block text-sm font-semibold text-[var(--ink)]">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Input
                      id="confirm_password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      leftIcon={<Lock className="h-4 w-4 text-[var(--ink-soft)]" />}
                      className="pr-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--ink-soft)] transition-all cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 space-y-2.5">
                  <Button
                    type="submit"
                    isLoading={isLoading}
                    className="h-12 w-full cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Update Password & Sign In</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setStage('credentials');
                      setResetError('');
                      setPassword('');
                    }}
                    className="w-full text-center text-xs font-bold text-[var(--ink-soft)] hover:text-[var(--ink)] hover:underline cursor-pointer py-1 block"
                  >
                    ← Cancel & Return to Sign In
                  </button>
                </div>
              </form>
            </>
          )}

          {stage === 'set-new-password' && (
            <>
              <div className="space-y-1.5">
                <div className="h-11 w-11 rounded-[var(--gs-radius)] bg-[var(--brand-soft)] text-[var(--brand)] flex items-center justify-center border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] shadow-xs mb-1">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--ok-soft)] text-[var(--ok)] text-[0.72rem] font-bold uppercase tracking-wider">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Identity Verified</span>
                </div>
                <h2 className="text-[1.6rem] leading-tight font-bold tracking-[-0.02em] text-[var(--heading)]">Set New Password</h2>
                <p className="text-xs text-[var(--ink-soft)]">
                  {email || searchParams.get('email') ? (
                    <>Creating new password for <strong className="text-[var(--ink)]">{email || searchParams.get('email')}</strong>.</>
                  ) : (
                    'Enter your new password below to update your account credentials.'
                  )}
                </p>
              </div>

              {resetError && (
                <div className="p-3.5 rounded-[var(--gs-radius-sm)] border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] text-xs font-semibold text-[var(--danger)] space-y-1.5">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p>{resetError}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setStage('forgot-password');
                          setResetError('');
                        }}
                        className="text-rose-800 underline font-bold mt-1 inline-block"
                      >
                        Request a fresh reset link →
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleTokenResetSubmit} className="space-y-4">
                
                <div className="space-y-1.5">
                  <label htmlFor="token_new_password" className="block text-sm font-semibold text-[var(--ink)]">
                    New Standard Password
                  </label>
                  <div className="relative">
                    <Input
                      id="token_new_password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new strong password"
                      leftIcon={<Lock className="h-4 w-4 text-[var(--ink-soft)]" />}
                      className="pr-11"
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--ink-soft)] transition-all cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <PasswordStrengthIndicator
                  password={newPassword}
                  userContext={{ email: email || searchParams.get('email') || '' }}
                  showChecklist={true}
                />

                <div className="space-y-1.5">
                  <label htmlFor="token_confirm_password" className="block text-sm font-semibold text-[var(--ink)]">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Input
                      id="token_confirm_password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      leftIcon={<Lock className="h-4 w-4 text-[var(--ink-soft)]" />}
                      className="pr-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--ink-soft)] hover:text-[var(--ink-soft)] transition-all cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 space-y-2.5">
                  <Button
                    type="submit"
                    isLoading={isLoading}
                    className="h-12 w-full cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Save New Password & Sign In</span>
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setStage('credentials');
                      setResetError('');
                    }}
                    className="w-full text-center text-xs font-bold text-[var(--ink-soft)] hover:text-[var(--ink)] hover:underline cursor-pointer py-1 block"
                  >
                    ← Return to Sign In
                  </button>
                </div>
              </form>
            </>
          )}

          {stage === 'reset-success' && (
            <div className="text-center space-y-5 py-3 animate-in fade-in">
              <div className="h-16 w-16 rounded-[var(--gs-radius)] bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center mx-auto border border-[color-mix(in_srgb,var(--ok)_30%,transparent)] shadow-[var(--shadow-sm)]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div className="space-y-2">
                <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">
                  Password Reset Complete!
                </h2>
                <p className="text-xs text-[var(--ink-soft)] leading-relaxed max-w-sm mx-auto">
                  Your account password has been successfully updated in our system to the new standard security format.
                </p>
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  onClick={() => {
                    setStage('credentials');
                    setPassword('');
                    setError('');
                  }}
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="h-12 w-full cursor-pointer"
                >
                  Proceed to Sign In
                </Button>
              </div>
            </div>
          )}

        </div>

        {stage === 'credentials' && (
          <div className="text-center text-xs text-[var(--ink-soft)] mt-4">
            Don't have an account yet?{' '}
            <Link
              to={redirectParam ? `/signup?redirect=${encodeURIComponent(redirectParam)}` : '/signup'}
              className="font-bold text-[var(--brand)] hover:text-[var(--brand-dark)] hover:underline"
            >
              Create Account
            </Link>
          </div>
        )}

      </div>
    </div>
  );
}

