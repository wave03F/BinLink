'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Briefcase, ArrowLeft, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!token) {
      setError('Invalid or missing reset token. Please request a new reset link.');
      return;
    }

    setIsLoading(true);

    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setSuccess(true);
    } catch (err: any) {
      const message = err?.response?.data?.error?.message || 'Failed to reset password. The link may have expired.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left Panel: Branding */}
      <div className="md:w-5/12 lg:w-[45%] bg-[hsl(var(--sidebar-bg))] text-white flex flex-col justify-between p-8 md:p-12 lg:p-16 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 100% 100%, hsl(0 0% 40%) 0%, transparent 50%)' }}
        />

        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
            <Briefcase className="h-5 w-5 text-white" />
          </div>
          <span className="text-[32px] font-bold tracking-tight text-white">BizLink</span>
        </div>

        <div className="flex flex-col gap-8 relative z-10 my-16 md:my-0">
          <h1 className="text-[40px] lg:text-[48px] font-bold text-white leading-tight tracking-[-0.02em]">
            Set new password
          </h1>
          <p className="text-base text-white/50 max-w-md leading-relaxed">
            Choose a strong password to secure your account.
          </p>
        </div>

        <div className="hidden md:block" />
      </div>

      {/* Right Panel: Form */}
      <div className="flex-1 bg-[hsl(var(--content-bg))] flex flex-col">
        <div className="flex-1 flex flex-col justify-center items-center p-8 md:p-12 lg:p-16">
          <div className="w-full max-w-[400px] flex flex-col gap-8">
            {success ? (
              /* Success State */
              <div className="flex flex-col items-center text-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[24px] font-semibold text-foreground">Password reset successful</h2>
                  <p className="text-[14px] text-muted-foreground leading-5">
                    Your password has been updated. You can now sign in with your new password.
                  </p>
                </div>
                <button
                  onClick={() => router.push('/login')}
                  className="mt-4 w-full h-11 flex items-center justify-center rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-[14px] font-medium transition-colors shadow-sm"
                >
                  Go to sign in
                </button>
              </div>
            ) : (
              /* Form State */
              <>
                <div className="flex flex-col gap-2 text-center md:text-left">
                  <h2 className="text-[32px] font-semibold text-foreground leading-[40px] tracking-[-0.01em]">
                    Reset password
                  </h2>
                  <p className="text-[14px] text-muted-foreground leading-5">
                    Enter your new password below.
                  </p>
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                    <p className="text-[14px] text-red-600">{error}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                  <div className="flex flex-col gap-4">
                    {/* New Password */}
                    <div className="flex flex-col gap-2">
                      <label htmlFor="password" className="text-[14px] font-medium text-foreground leading-5">
                        New password
                      </label>
                      <div className="relative">
                        <input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          className="w-full h-11 px-4 pr-11 rounded-lg bg-surface border border-border focus:border-foreground focus:ring-1 focus:ring-foreground outline-none transition-all text-[14px] text-foreground placeholder:text-muted-foreground"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="flex flex-col gap-2">
                      <label htmlFor="confirmPassword" className="text-[14px] font-medium text-foreground leading-5">
                        Confirm new password
                      </label>
                      <input
                        id="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        className="w-full h-11 px-4 rounded-lg bg-surface border border-border focus:border-foreground focus:ring-1 focus:ring-foreground outline-none transition-all text-[14px] text-foreground placeholder:text-muted-foreground"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11 flex items-center justify-center rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-[14px] font-medium transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      'Reset password'
                    )}
                  </button>
                </form>

                <div className="text-center">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 text-[14px] font-medium text-foreground hover:text-foreground/70 transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to sign in
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--content-bg))]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
