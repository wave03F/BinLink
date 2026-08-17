'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Briefcase, ArrowLeft, Mail, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.post('/auth/forgot-password', { email });
      setSubmitted(true);
    } catch (err: any) {
      // Always show success to prevent email enumeration
      setSubmitted(true);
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
            Reset your password
          </h1>
          <p className="text-base text-white/50 max-w-md leading-relaxed">
            Don&apos;t worry, we&apos;ll send you instructions to get back into your account.
          </p>
        </div>

        <div className="hidden md:block" />
      </div>

      {/* Right Panel: Form */}
      <div className="flex-1 bg-[hsl(var(--content-bg))] flex flex-col">
        <div className="flex-1 flex flex-col justify-center items-center p-8 md:p-12 lg:p-16">
          <div className="w-full max-w-[400px] flex flex-col gap-8">
            {submitted ? (
              /* Success State */
              <div className="flex flex-col items-center text-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[24px] font-semibold text-foreground">Check your email</h2>
                  <p className="text-[14px] text-muted-foreground leading-5">
                    If an account exists for <strong>{email}</strong>, we&apos;ve sent password reset instructions to that address.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="mt-4 flex items-center gap-2 text-[14px] font-medium text-foreground hover:text-foreground/70 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to sign in
                </Link>
              </div>
            ) : (
              /* Form State */
              <>
                <div className="flex flex-col gap-2 text-center md:text-left">
                  <h2 className="text-[32px] font-semibold text-foreground leading-[40px] tracking-[-0.01em]">
                    Forgot password?
                  </h2>
                  <p className="text-[14px] text-muted-foreground leading-5">
                    Enter your email address and we&apos;ll send you a link to reset your password.
                  </p>
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                    <p className="text-[14px] text-red-600">{error}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="email" className="text-[14px] font-medium text-foreground leading-5">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                        placeholder="you@company.com"
                        className="w-full h-11 pl-10 pr-4 rounded-lg bg-surface border border-border focus:border-foreground focus:ring-1 focus:ring-foreground outline-none transition-all text-[14px] text-foreground placeholder:text-muted-foreground"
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
                      'Send reset link'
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
